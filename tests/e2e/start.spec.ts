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
  await expect(page.getByTestId("seed-info")).toContainText("Seed 42");
  await page.screenshot({ path: "tests/out/start-after-click.png" });

  expect(consoleErrors).toEqual([]);
});
