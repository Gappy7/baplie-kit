import { expect, type Locator, type Page, test } from "@playwright/test";

const SHOTS = process.env.SCREENSHOT_DIR ?? "test-results/screenshots";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

async function open3d(page: Page, demo?: string) {
  await page.goto("./");
  if (demo) await page.getByLabel("Demo").selectOption(demo);
  else await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();
  const tab = page.getByRole("tab", { name: "3D" });
  // The tab enables once its chunk has loaded.
  await expect(tab).not.toHaveAttribute("aria-disabled", "true");
  await tab.click();
  const state = page.getByTestId("view3d");
  await expect(state).toHaveAttribute("data-ready", "true");
  await expect(page.locator(".view3d-stage canvas")).toBeVisible();
  return state;
}

type Mat = { transparent: boolean; opacity: number; depthWrite: boolean };
/** Materials as three.js holds them (reported through the status element). */
async function materials(state: Locator): Promise<Record<string, Mat>> {
  return JSON.parse((await state.getAttribute("data-materials")) ?? "{}");
}
const containers = (m: Record<string, Mat>) => Object.entries(m).filter(([k]) => k !== "hull");

const settle = (page: Page) => page.waitForTimeout(1500);

test("3D tab loads on the issues demo and a diagnostic click selects the unit", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const state = await open3d(page);
  await expect(state).toHaveAttribute("data-shown", /^[1-9]\d*$/);
  // Nothing selected: no ghosting, opaque hull.
  await expect(state).toHaveAttribute("data-ghost", "false");
  await expect(state).toHaveAttribute("data-xray", "false");
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/8-3d-issues-overview.png` });

  // BPL-POS-004 is planted in the hold (tier 08), which is what makes the hull see-through.
  const diag = page.locator('[data-testid="diagnostic"][data-rule="BPL-POS-004"]');
  const position = (await diag.getAttribute("data-position")) ?? "";
  await diag.click();
  await expect(state).toHaveAttribute("data-selected-position", position);
  await expect(page.getByTestId("inspector")).toContainText("BPL-POS-004");
  // The selection ghosts the others, and a hold unit makes the hull see-through.
  await expect(state).toHaveAttribute("data-ghost", "true");
  await expect(state).toHaveAttribute("data-xray", "true");
  // ...and the container materials really are ghosted: ~6 % opacity, no depth writes.
  await expect
    .poll(async () =>
      containers(await materials(state)).every(
        ([, m]) => m.opacity === 0.06 && m.transparent && !m.depthWrite,
      ),
    )
    .toBe(true);
  expect(containers(await materials(state)).length).toBeGreaterThan(0);
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/9-3d-focused-unit-ghosted.png` });
  await page.getByLabel("Ghost other units").uncheck();
  await expect(state).toHaveAttribute("data-ghost", "false");
  await expect
    .poll(async () =>
      containers(await materials(state)).every(([, m]) => m.opacity === 1 && m.depthWrite),
    )
    .toBe(true);
  await page.getByLabel("Ghost other units").check();
  await expect(state).toHaveAttribute("data-ghost", "true");
  await expect
    .poll(async () => containers(await materials(state)).every(([, m]) => m.opacity === 0.06))
    .toBe(true);
  // Resizing keeps the view alive (the preset is refitted).
  await page.setViewportSize({ width: 1300, height: 760 });
  await expect(state).toHaveAttribute("data-selected-position", position);

  // The selection is linked: the bay plan shows the same cell.
  await page.getByRole("tab", { name: "Bay plan" }).click();
  await expect(page.getByTestId("selected-cell")).toHaveAttribute("data-position", position);
  expect(errors).toEqual([]);
});

test("the camera flies to the unit (centre of the view), which can then be hovered and clicked", async ({
  page,
}) => {
  const state = await open3d(page);
  await page.locator('[data-testid="diagnostic"][data-rule="BPL-POS-003"]').click();
  await settle(page);
  const box = await page.locator(".view3d-stage canvas").boundingBox();
  if (!box) throw new Error("no canvas");
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx - 3, cy);
  await page.mouse.move(cx, cy);
  await expect(page.getByTestId("cell-tooltip")).toBeVisible();
  await expect(state).not.toHaveAttribute("data-hovered-position", "");
  // Select another unit by clicking in the scene: the table is linked to it.
  await page.mouse.click(cx, cy);
  const sel = (await state.getAttribute("data-selected-position")) ?? "";
  expect(sel).not.toBe("");
  await page.getByRole("tab", { name: "Table" }).click();
  await expect(page.locator(".trow-on")).toContainText(sel);
});

test("deck, hold and diagnostics toggles change what is drawn; presets do not break the view", async ({
  page,
}) => {
  const errors = trackErrors(page);
  const state = await open3d(page);
  const shown = async () => Number(await state.getAttribute("data-shown"));
  const all = await shown();
  await page.getByLabel("Deck", { exact: true }).uncheck();
  await expect.poll(shown).toBeLessThan(all);
  await page.getByLabel("Hold", { exact: true }).uncheck();
  await expect.poll(shown).toBe(0);
  await page.getByLabel("Deck", { exact: true }).check();
  await page.getByLabel("Hold", { exact: true }).check();
  await expect.poll(shown).toBe(all);
  await page.getByLabel("Only units with diagnostics").check();
  await expect.poll(shown).toBeLessThan(all / 4);
  await expect.poll(shown).toBeGreaterThan(0);
  await page.getByLabel("Only units with diagnostics").uncheck();
  for (const name of ["Side", "Top", "From aft", "Bay focus", "Overview"])
    await page.getByRole("button", { name, exact: true }).click();
  await page.locator("label.mode", { hasText: "Cargo type" }).click();
  await settle(page);
  expect(errors).toEqual([]);
});

test("the hull stays opaque after x-ray, colour-mode and view changes", async ({ page }) => {
  const state = await open3d(page);
  const hull = async () => (await materials(state)).hull;
  await expect.poll(hull).toMatchObject({ opacity: 1, depthWrite: true });
  await page.getByLabel("X-ray hull").check();
  await expect.poll(hull).toMatchObject({ opacity: 0.2, depthWrite: false });
  await page.getByLabel("X-ray hull").uncheck();
  await expect.poll(hull).toMatchObject({ transparent: true, opacity: 1, depthWrite: true });
  await page.locator("label.mode", { hasText: "Cargo type" }).click();
  await page.getByRole("button", { name: "From aft", exact: true }).click();
  await expect.poll(hull).toMatchObject({ transparent: true, opacity: 1, depthWrite: true });
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/10-3d-cargo-type-from-aft.png` });
});

test("the large demo renders in 3D", async ({ page }) => {
  const errors = trackErrors(page);
  const state = await open3d(page, "large");
  await expect(state).toHaveAttribute("data-shown", /^1\d{4}$/);
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/11-3d-large-overview.png` });
  await page.getByRole("button", { name: "Side", exact: true }).click();
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/12-3d-large-side.png` });
  // Port-of-discharge colours with the hull see-through: the blocks of bays, hold and deck.
  await page.locator("label.mode", { hasText: "Port of discharge" }).click();
  await page.getByLabel("X-ray hull").check();
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/14-3d-large-side-pod-xray.png` });
  expect(errors).toEqual([]);
});

test("without WebGL the 3D tab explains it and the rest of the app works", async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string) {
      if (type.startsWith("webgl") || type === "experimental-webgl") return null;
      return (orig as (...a: unknown[]) => unknown).apply(this, arguments as never);
    } as typeof orig;
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Try the demo with issues" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();
  const tab = page.getByRole("tab", { name: "3D" });
  await expect(tab).not.toHaveAttribute("aria-disabled", "true");
  await tab.click();
  await expect(page.getByTestId("view3d-unavailable")).toContainText("no WebGL");
  await page.screenshot({ path: `${SHOTS}/13-3d-no-webgl.png` });
  await page.getByRole("tab", { name: "Table" }).click();
  await expect(page.locator(".trow").first()).toBeVisible();
  await page.getByRole("tab", { name: "Bay plan" }).click();
  await expect(page.getByTestId("bay-section")).toBeVisible();
});
