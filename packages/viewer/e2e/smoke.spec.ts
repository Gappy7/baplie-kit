import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SCREENSHOT_DIR ?? "test-results/screenshots";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

test("load the issues demo, see the bay plan, click a diagnostic, cell selected", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "See a BAPLIE stowage plan bay by bay." }),
  ).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/1-landing.png` });

  const t0 = Date.now();
  await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();
  const ms = Date.now() - t0;
  expect(ms, "issues demo interactive").toBeLessThan(4000);

  await expect(page.getByRole("heading", { name: "SYNTH FEEDER" })).toBeVisible();
  await expect(page.getByRole("button", { name: /6 errors/ })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/2-bay-plan.png` });

  const diag = page.locator('[data-testid="diagnostic"][data-rule="BPL-POS-003"]');
  // Error and warning groups are open by default.
  const position = await diag.getAttribute("data-position");
  await diag.click();
  await expect(page.getByTestId("selected-cell")).toHaveAttribute("data-position", position ?? "");
  await expect(page.getByTestId("inspector")).toContainText("BPL-POS-003");
  await expect(page.locator(`.unit[data-position="${position ?? ""}"]`).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // Hover a 20' cell (diagonal split) for the tooltip, away from the selection.
  // The fore triangle's box is shared with the aft one, so aim at the fore centroid.
  const box = await page.locator(".unit-fore").first().boundingBox();
  if (!box) throw new Error("no 20' cell in this bay");
  await page.mouse.move(box.x + box.width / 3, box.y + box.height / 3);
  await expect(page.getByTestId("cell-tooltip")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/3-diagnostic-selected-tooltip.png` });
  await page.mouse.move(5, 5);

  // The header chips filter the list: errors only, then back to everything.
  await page.getByRole("button", { name: /^\d+ errors$/ }).click();
  await expect(page.locator('[data-testid="diagnostic"]')).not.toHaveCount(0);
  await expect(page.locator(".dgroup:not(.sev-error)")).toHaveCount(0);
  await page.locator(".side").evaluate((el) => {
    for (const e of el.querySelectorAll("*")) e.scrollTop = 0;
    el.scrollTop = 0;
  });
  await page.screenshot({ path: `${SHOTS}/4-diagnostics-errors.png` });
  await page.getByRole("button", { name: /^\d+ errors$/ }).click();
  await expect(page.locator(".dgroup.sev-warning")).not.toHaveCount(0);

  await page.getByRole("tab", { name: "Table" }).click();
  await expect(page.locator(".trow-on")).toContainText(position ?? "");
  await page.screenshot({ path: `${SHOTS}/7-table.png` });

  // 100 % client-side: only same-origin requests.
  expect(requests.filter((u) => !u.startsWith("http://localhost"))).toEqual([]);
  expect(errors).toEqual([]);
});

test("clicking a diagnostic in another bay switches to that bay and highlights the cell", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await page.goto("./");
  await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();

  // 40' bay that a 3-digit position belongs to (01 and 03 are in 02, 05 and 07 in 06).
  const pairOf = (b: number) => (b % 2 === 0 ? b : b % 4 === 1 ? b + 1 : b - 1);
  const heading = page.locator("h2[data-bay]");
  const current = Number(await heading.getAttribute("data-bay"));
  const positions = await page
    .locator('[data-testid="diagnostic"][data-position]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("data-position") ?? ""));
  const target = positions.find((p) => p.length === 7 && pairOf(Number(p.slice(0, 3))) !== current);
  expect(target, "a diagnostic located in another bay").toBeDefined();

  await page
    .locator(`[data-testid="diagnostic"][data-position="${target ?? ""}"]`)
    .first()
    .click();
  await expect(heading).toHaveAttribute(
    "data-bay",
    String(pairOf(Number((target ?? "").slice(0, 3)))),
  );
  await expect(page.getByTestId("selected-cell")).toHaveAttribute("data-position", target ?? "");
  await expect(page.locator(`.unit[data-position="${target ?? ""}"]`).first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Hovering a cell shows its tooltip.
  await page.locator(".unit").first().hover();
  await expect(page.getByTestId("cell-tooltip")).toContainText("POL");
  expect(errors).toEqual([]);
});

test("the large demo becomes interactive quickly", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("./");
  const t0 = Date.now();
  await page.getByLabel("Demo").selectOption("large");
  await expect(page.getByTestId("bay-section")).toBeVisible();
  expect(Date.now() - t0, "large demo interactive").toBeLessThan(4000);
  await expect(page.getByRole("heading", { name: "SYNTH LARGE" })).toBeVisible();
  await page.locator("label.mode", { hasText: "Cargo type" }).click();
  await page.screenshot({ path: `${SHOTS}/5-large-cargo-type.png` });
  expect(errors).toEqual([]);
});

test("error states: empty file and a file that is not a BAPLIE", async ({ page }) => {
  await page.goto("./");
  const input = page.getByTestId("file-input").first();
  await input.setInputFiles({ name: "empty.edi", mimeType: "text/plain", buffer: Buffer.from("") });
  await expect(page.getByRole("alert")).toHaveAttribute("data-error-kind", "empty");
  await expect(page.getByRole("heading", { name: "This file is empty" })).toBeVisible();

  await page
    .getByTestId("file-input")
    .first()
    .setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello, this is not EDIFACT"),
    });
  await expect(page.getByRole("heading", { name: "This is not a BAPLIE file" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/6-error-not-baplie.png` });
  await expect(page.getByRole("button", { name: "Try the demo with issues" })).toBeVisible();
});

test("below 1280 px a desktop notice replaces the layout", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Best viewed on a desktop" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the demo with issues" })).toBeHidden();
});

test("the right column splits diagnostics and inspector with a keyboard-operable handle", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();
  const handle = page.getByRole("separator", { name: /Resize/ });
  const height = async () => (await page.locator(".side-top").boundingBox())?.height ?? Number.NaN;
  const before = await height();
  await handle.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  expect(await height()).toBeGreaterThan(before + 20);
  const box = await handle.boundingBox();
  if (!box) throw new Error("no handle");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y - 150, { steps: 5 });
  await page.mouse.up();
  expect(await height()).toBeLessThan(before);
});

test("the three.js chunk is fetched in the background, not before the first plan", async ({
  page,
}) => {
  const chunks: string[] = [];
  page.on("request", (r) => {
    if (/View3D/.test(r.url())) chunks.push(r.url());
  });
  await page.goto("./");
  await expect(page.getByRole("button", { name: "Try the demo with issues" })).toBeVisible();
  expect(chunks).toEqual([]);
  await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();
  await page.getByRole("tab", { name: "3D" }).click();
  await expect(page.getByTestId("view3d")).toHaveAttribute("data-ready", "true");
  expect(chunks.length).toBeGreaterThan(0);
});
