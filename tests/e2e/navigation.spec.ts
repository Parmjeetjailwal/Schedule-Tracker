import { expect, test } from "@playwright/test";

const ROUTES = [
  { path: "/today", heading: "Day signal" },
  { path: "/planner", heading: "Week strip" },
  { path: "/tasks", heading: "Register summary" },
  { path: "/mail", heading: "Scope" },
  { path: "/meetings", heading: "Scope" },
  { path: "/daily-log", heading: "Log entry" },
  { path: "/insights", heading: "Weekly summary" },
  { path: "/settings", heading: "Preferences" },
];

test.describe("navigation", () => {
  test("redirects the root URL to the default view", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/today/);
  });

  test("every route renders its primary panel", async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route.path);
      await expect(
        page.getByRole("heading", { name: route.heading, exact: false }).first(),
      ).toBeVisible();
    }
  });

  test("the sidebar moves between sections", async ({ page }) => {
    await page.goto("/today");
    const nav = page.getByRole("navigation", { name: "Primary" });

    await nav.getByRole("link", { name: "Planner" }).click();
    await expect(page).toHaveURL(/\/planner/);

    await nav.getByRole("link", { name: "Insights" }).click();
    await expect(page).toHaveURL(/\/insights/);

    await expect(
      nav.getByRole("link", { name: "Insights" }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("placeholder routes state their scope and stay static", async ({ page }) => {
    await page.goto("/mail");
    await expect(page.getByText("Placeholder").first()).toBeVisible();
    await expect(
      page.getByText(/does not connect to a mail provider/i),
    ).toBeVisible();

    await page.goto("/meetings");
    await expect(page.getByText("Placeholder").first()).toBeVisible();
    await expect(page.getByText(/no calendar is queried/i)).toBeVisible();
  });

  test("no page scrolls horizontally", async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route.path);
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflows, `${route.path} scrolls horizontally`).toBe(false);
    }
  });
});
