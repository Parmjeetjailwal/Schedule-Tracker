import { expect, test } from "@playwright/test";

test.describe("mobile layout", () => {
  test("shows bottom navigation instead of the sidebar", async ({ page }) => {
    await page.goto("/today");

    const navs = page.getByRole("navigation", { name: "Primary" });
    // Both navs exist in the DOM; only the bottom bar is visible at this width.
    await expect(navs.filter({ has: page.getByRole("link", { name: "Today" }) }).first()).toBeAttached();

    const visibleNav = page.locator("nav.fixed");
    await expect(visibleNav).toBeVisible();
    await expect(page.locator("nav.w-56")).toBeHidden();
  });

  test("moves between sections from the bottom bar", async ({ page }) => {
    await page.goto("/today");

    await page.locator("nav.fixed").getByRole("link", { name: "Tasks" }).click();
    await expect(page).toHaveURL(/\/tasks/);

    await page.locator("nav.fixed").getByRole("link", { name: "Planner" }).click();
    await expect(page).toHaveURL(/\/planner/);
  });

  test("reaches placeholder routes through the overflow menu", async ({ page }) => {
    await page.goto("/today");

    await page.getByRole("button", { name: /open navigation menu/i }).click();
    await page.getByRole("menuitem", { name: "Mail" }).click();

    await expect(page).toHaveURL(/\/mail/);
    await expect(page.getByText("Placeholder").first()).toBeVisible();
  });

  test("does not scroll horizontally on key routes", async ({ page }) => {
    for (const route of ["/today", "/planner", "/tasks", "/daily-log", "/insights"]) {
      await page.goto(route);
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflows, `${route} scrolls horizontally`).toBe(false);
    }
  });

  test("keeps the quick-add flow usable on a small screen", async ({ page }) => {
    await page.goto("/today");

    await page.getByRole("button", { name: /quick add/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    if (box && viewport) {
      expect(box.width).toBeLessThanOrEqual(viewport.width);
      expect(box.x).toBeGreaterThanOrEqual(0);
    }
  });
});
