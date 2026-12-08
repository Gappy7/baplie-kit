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
  await page.goto("/");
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
  await page.screenshot({ path: `${SHOTS}/3-diagnostic-selected.png` });

  await page.getByRole("tab", { name: "Table" }).click();
  await expect(page.locator(".trow-on")).toContainText(position ?? "");
  await page.screenshot({ path: `${SHOTS}/4-table.png` });

  // 100 % client-side: only same-origin requests.
  expect(requests.filter((u) => !u.startsWith("http://localhost"))).toEqual([]);
  expect(errors).toEqual([]);
});

test("the large demo becomes interactive quickly", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Best viewed on a desktop" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the demo with issues" })).toBeHidden();
});
