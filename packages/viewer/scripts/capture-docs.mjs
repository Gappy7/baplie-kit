// Regenerates docs/assets: README screenshots and the hero GIF.
//   pnpm --filter viewer docs:assets
// Needs Playwright's Chromium; the GIF also needs ffmpeg (without it only PNGs are written).
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const viewer = join(root, "packages", "viewer");
const out = join(root, "docs", "assets");
const port = 4175;
const url = `http://localhost:${port}/`;
mkdirSync(out, { recursive: true });

const run = (cmd, args, cwd) => spawnSync(cmd, args, { cwd, encoding: "utf8" });
const ffmpeg = run("ffmpeg", ["-version"], root).status === 0;
if (!ffmpeg) console.warn("ffmpeg not found: writing PNGs only, no hero GIF");

// --- CLI output, rendered as a terminal window (ANSI -> HTML) ---------------------------------
const cli = run(
  "node",
  ["packages/cli/dist/bin.js", "validate", "fixtures/demo/feeder-1000teu-issues.edi", "--color"],
  root,
);
const colors = {
  1: "font-weight:700",
  2: "opacity:.6",
  31: "color:#ff7b72",
  33: "color:#e3b341",
  36: "color:#79c0ff",
  39: "",
  22: "",
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
let open = 0;
const ESC = String.fromCharCode(27);
const html = esc(cli.stdout).replace(new RegExp(`${ESC}\\[(\\d+)m`, "g"), (_, c) => {
  const close = "</span>".repeat(open);
  open = 0;
  const st = colors[c];
  if (c === "39" || c === "22" || !st) return close;
  open = 1;
  return `${close}<span style="${st}">`;
});
const terminal = `<body style="margin:0;background:#fff;padding:28px"><div style="width:1180px;border-radius:10px;background:#0d1117;color:#e6edf3;box-shadow:0 8px 30px #0004;overflow:hidden;font:14px/1.5 'IBM Plex Mono',ui-monospace,Menlo,monospace"><div style="background:#161b22;padding:10px 14px;color:#8b949e">$ npx baplie-kit validate feeder-1000teu-issues.edi</div><pre style="margin:0;padding:14px 18px;white-space:pre-wrap">${html}</pre></div></body>`;

// --- the built viewer, served as in production ------------------------------------------------
const build = run("pnpm", ["exec", "vite", "build", "--logLevel", "error"], viewer);
if (build.status !== 0) throw new Error(build.stderr);
const server = spawn("pnpm", ["exec", "vite", "preview", "--port", String(port), "--strictPort"], {
  cwd: viewer,
  stdio: "ignore",
});
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(url)).ok) break;
  } catch {}
  await new Promise((r) => setTimeout(r, 200));
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const videoDir = mkdtempSync(join(tmpdir(), "baplie-video-"));
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: ffmpeg ? { dir: videoDir, size: { width: 1440, height: 900 } } : undefined,
});
const page = await ctx.newPage();
const pause = (ms) => page.waitForTimeout(ms);
try {
  await page.goto(url);
  await pause(800);
  await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await page.getByTestId("bay-section").waitFor();
  await pause(1200);

  // 2D: walk the bays.
  for (const key of ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft"]) {
    await page.keyboard.press("PageDown");
    await pause(500);
  }
  await page.keyboard.press("Home");
  await pause(700);

  // Click a diagnostic: the bay and the unit are selected.
  const diag = page.locator('[data-testid="diagnostic"][data-rule="BPL-POS-003"]');
  await diag.click();
  await page.getByTestId("selected-cell").waitFor();
  await pause(1500);
  await page.screenshot({ path: join(out, "bay-plan-2d.png") });
  await page.locator(".side").screenshot({ path: join(out, "diagnostics-inspector.png") });

  // 3D: the camera flies to the same unit; then another one.
  await page.getByRole("tab", { name: "3D" }).click();
  await page.getByTestId("view3d").and(page.locator('[data-ready="true"]')).waitFor();
  await pause(1500);
  await page.getByRole("button", { name: "Overview" }).click();
  await pause(1500);
  await page.screenshot({ path: join(out, "vessel-3d.png") });
  await page.locator('[data-testid="diagnostic"][data-rule="BPL-WGT-002"]').click();
  await pause(3500);
  await page.locator('[data-testid="diagnostic"][data-rule="BPL-RFR-002"]').click();
  await pause(3500);

  // CLI screenshot, on its own page.
  const term = await (
    await browser.newContext({ viewport: { width: 1240, height: 100 } })
  ).newPage();
  await term.setContent(terminal);
  await term
    .locator("div")
    .first()
    .screenshot({ path: join(out, "cli-output.png") });
  await term.close();
} finally {
  await ctx.close();
  await browser.close();
  server.kill();
}

if (ffmpeg) {
  const webm = readdirSync(videoDir).find((f) => f.endsWith(".webm"));
  const src = join(videoDir, webm);
  const palette = join(videoDir, "palette.png");
  const vf = "fps=8,scale=900:-1:flags=lanczos";
  run("ffmpeg", ["-y", "-i", src, "-vf", `${vf},palettegen=max_colors=96`, palette], root);
  const r = run(
    "ffmpeg",
    [
      "-y",
      "-i",
      src,
      "-i",
      palette,
      "-lavfi",
      `${vf}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4`,
      join(out, "hero.gif"),
    ],
    root,
  );
  if (r.status !== 0) throw new Error(r.stderr);
  console.log(`hero.gif ${(statSync(join(out, "hero.gif")).size / 1e6).toFixed(2)} MB`);
}
rmSync(videoDir, { recursive: true, force: true });
