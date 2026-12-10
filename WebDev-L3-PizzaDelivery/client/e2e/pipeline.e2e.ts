import { expect, test } from "@playwright/test";

test("adds an available pizza and keeps it in the cart after a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add The Classic to cart", exact: true }).click();
  await page.getByRole("link", { name: "Cart, 1 pizza", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Your cart", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The Classic", exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "The Classic", exact: true })).toBeVisible();
});

test("requires sign-in for the admin page and inventory API", async ({ page, request }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Admin sign in", exact: true })).toBeVisible();

  const inventory = await request.get("/api/admin/inventory");
  expect(inventory.status()).toBe(401);
});
