import { expect, test } from "@playwright/test";

test("login page loads", async ({ page }) => {
  await page.goto("/login");

  await expect(
    page.getByRole("heading", { name: "Sign in to SupportDesk" }),
  ).toBeVisible();
  await expect(page.getByText("Demo mode: pick any account")).toBeVisible();
});