import { expect, test, type Page } from "@playwright/test";

function todayKey(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function tomorrowKey(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function quickAdd(page: Page, title: string, date: string | null) {
  await page.getByRole("button", { name: /quick add/i }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Title").fill(title);
  await dialog.getByLabel("Planned date").fill(date ?? "");
  await dialog.getByRole("button", { name: "Add task" }).click();

  await expect(dialog).toBeHidden();
}

test.describe("task lifecycle", () => {
  test("captures, completes, and reopens a task", async ({ page }) => {
    const title = `E2E complete ${Date.now()}`;
    await page.goto("/today");
    await quickAdd(page, title, todayKey());

    const row = page.locator('[data-testid="task-row"]').filter({ hasText: title });
    await expect(row).toBeVisible();

    // Complete it.
    await row.getByRole("checkbox", { name: new RegExp(`complete ${title}`, "i") }).click();
    await expect(
      page.locator('[data-testid="task-row"]').filter({ hasText: title }),
    ).toHaveCount(0);
    await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();

    // Reopen it from the task register.
    await page.goto("/tasks?view=table");
    const tableRow = page.getByRole("row").filter({ hasText: title });
    await expect(tableRow).toBeVisible();
    await tableRow.getByRole("checkbox").click();
    await expect(tableRow.getByText("Planned")).toBeVisible();
  });

  test("edits a task through the dialog", async ({ page }) => {
    const title = `E2E edit ${Date.now()}`;
    await page.goto("/today");
    await quickAdd(page, title, todayKey());

    const row = page.locator('[data-testid="task-row"]').filter({ hasText: title });
    await row.getByRole("button", { name: title }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Title").fill(`${title} updated`);
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();

    await expect(
      page.locator('[data-testid="task-row"]').filter({ hasText: `${title} updated` }),
    ).toBeVisible();
  });

  test("validates required fields before saving", async ({ page }) => {
    await page.goto("/today");
    await page.getByRole("button", { name: /quick add/i }).first().click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title").fill("   ");
    await dialog.getByRole("button", { name: "Add task" }).click();

    await expect(dialog.getByRole("alert")).toContainText(/title is required/i);
    await expect(dialog).toBeVisible();
  });
});

test.describe("planning", () => {
  test("schedules a backlog task onto the selected day", async ({ page }) => {
    const title = `E2E schedule ${Date.now()}`;
    await page.goto("/today");
    await quickAdd(page, title, null);

    await page.goto(`/planner?date=${todayKey()}`);

    const backlogCard = page
      .locator('[data-testid="task-row"]')
      .filter({ hasText: title });
    await expect(backlogCard).toBeVisible();

    // Reschedule through the edit dialog, which is the keyboard-accessible path.
    await backlogCard.getByRole("button", { name: title }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Planned date").fill(todayKey());
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();

    await page.goto(`/today?date=${todayKey()}`);
    await expect(
      page.locator('[data-testid="task-row"]').filter({ hasText: title }),
    ).toBeVisible();
  });

  test("carries unfinished work forward on request", async ({ page }) => {
    const title = `E2E carry ${Date.now()}`;
    await page.goto("/today");
    await quickAdd(page, title, todayKey());

    await page.goto(`/planner?date=${tomorrowKey()}`);

    await page.getByRole("button", { name: /carry open tasks forward/i }).click();

    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toContainText(/move unfinished work/i);
    await confirm.getByRole("button", { name: /move tasks/i }).click();

    await expect(
      page.locator('[data-testid="task-row"]').filter({ hasText: title }),
    ).toBeVisible();

    // The task now sits on tomorrow and is flagged as carried.
    await expect(
      page
        .locator('[data-testid="task-row"]')
        .filter({ hasText: title })
        .getByText(/carried/i),
    ).toBeVisible();
  });
});

test.describe("daily log", () => {
  test("saves an entry and reloads it", async ({ page }) => {
    const focus = `E2E focus ${Date.now()}`;
    await page.goto(`/daily-log?date=${todayKey()}`);

    await page.getByLabel("Top focus").fill(focus);
    await page.getByLabel("Accomplishments").fill("- Verified the failover path");
    await page.getByRole("button", { name: /save now/i }).click();

    await expect(page.getByRole("status")).toContainText(/saved/i);

    await page.reload();
    await expect(page.getByLabel("Top focus")).toHaveValue(focus);
    await expect(page.getByLabel("Accomplishments")).toHaveValue(
      "- Verified the failover path",
    );
  });
});

test.describe("insights", () => {
  test("renders charts from seeded data", async ({ page }) => {
    await page.goto("/insights");
    await expect(
      page.getByRole("heading", { name: /weekly summary/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /planned vs recorded effort/i }),
    ).toBeVisible();
    await expect(page.locator("svg.recharts-surface").first()).toBeVisible();
  });
});
