import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("login visual system remains consistent", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(245, 246, 247)",
  );
  await expect(page.getByRole("button", { name: "Masuk" })).toHaveCSS(
    "background-color",
    "rgb(23, 59, 50)",
  );
  await expect(page).toHaveScreenshot("login-desktop.png", {
    animations: "disabled",
  });
});

test("login visual system remains responsive", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
  await expect(page).toHaveScreenshot("login-mobile.png", {
    animations: "disabled",
  });
});

test("login accessibility has no serious violations", async ({ page }) => {
  await page.goto("/login");
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (violation) =>
      violation.impact === "critical" || violation.impact === "serious",
  );
  expect(serious).toEqual([]);
});
