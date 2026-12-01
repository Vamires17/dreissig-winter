import { expect, test } from "@playwright/test";

test("Startseite lädt, Partie startet mit Seed aus der Adresse", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(err.message));

  await page.goto("./?seed=42");
  await expect(page.getByTestId("title")).toHaveText("Dreißig Winter");
  await page.screenshot({ path: "tests/out/start.png" });

  await page.getByTestId("new-game").click();
  await expect(page.getByTestId("date")).toHaveText("1. Hälfte März 1635");
  await expect(page.getByTestId("map")).toBeVisible();
  await page.screenshot({ path: "tests/out/start-after-click.png" });

  expect(consoleErrors).toEqual([]);
});

test("Jeder Wert in der Leiste hat einen Tooltip", async ({ page }) => {
  await page.goto("./?seed=42");
  await page.getByTestId("new-game").click();
  for (const id of ["population", "food", "material", "firewood", "morale"]) {
    const value = page.getByTestId(`res-${id}`);
    await value.hover();
    await expect(page.locator(".tip:hover > .tip-box").first()).toBeVisible();
  }
});
