import { expect, test } from "@playwright/test";

test("setup wizard creates the owner and login works", async ({ page }) => {
  await page.goto("/setup");
  await expect(page.getByText("Database tersedia")).toBeVisible();

  await page.getByLabel("Nama owner").fill("Owner E2E");
  await page.getByLabel("Email").fill("owner-e2e@example.test");
  await page.getByLabel("Password").fill("E2E-password-123");
  await page.getByLabel("Nama bisnis").fill("PETORA E2E");
  await page.getByRole("button", { name: "Selesaikan setup" }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("Ringkasan operasional")).toBeVisible();
  await expect(page).toHaveScreenshot("admin-desktop.png", {
    animations: "disabled",
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page).toHaveScreenshot("admin-mobile.png", {
    animations: "disabled",
  });

  await page.goto("/setup");
  await expect(page).toHaveURL(/\/login$/);

  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner-e2e@example.test");
  await page.getByLabel("Password").fill("E2E-password-123");
  await page.getByRole("button", { name: "Masuk" }).click();

  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("Ringkasan operasional")).toBeVisible();
});
