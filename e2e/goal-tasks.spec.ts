import { expect, test } from './test';

const stamp = Date.now().toString(36);

/**
 * A goal's page can add a task of its own: the task sheet opens in place,
 * preset to the goal and its segment, and the new task shows under
 * "Tasks working towards this goal" without leaving the page.
 */
test('a task can be added from a goal page and stays linked to that goal', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const goalTitle = `Speak basic Italian ${stamp}${isMobile ? ' (phone)' : ''}`;
  const taskTitle = `Book a tutor ${stamp}`;

  await page.goto('/goals');
  await page
    .getByRole('button', { name: /new goal/i })
    .first()
    .click();
  const newGoal = page.getByRole('dialog', { name: 'New goal' });
  await newGoal.getByLabel('Title').fill(goalTitle);
  await newGoal.getByRole('button', { name: 'Create goal' }).click();
  await expect(newGoal).toBeHidden();
  // The goals page is large; its refresh after saving stalls under parallel load.
  await page.getByRole('link', { name: goalTitle }).first().click({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/goals\/[0-9a-f-]+$/);
  const goalUrl = page.url();

  const tasksCard = page.locator('[data-slot="card"]', {
    hasText: 'Tasks working towards this goal',
  });
  await expect(tasksCard.getByText('No tasks linked yet')).toBeVisible();
  await tasksCard.getByRole('link', { name: 'New task' }).click();

  const sheet = page.getByRole('dialog', { name: 'New task' });
  await expect(sheet.locator('#task-goal option:checked')).toContainText(goalTitle);
  await expect(sheet.getByText('Follows the project.')).toBeHidden();
  await sheet.getByLabel('Title').fill(taskTitle);
  await sheet.getByRole('button', { name: 'Add task' }).click();
  await expect(sheet).toBeHidden();

  // Still on the goal page, parameter gone, task listed.
  await expect(page).toHaveURL(goalUrl);
  await expect(tasksCard.getByText(taskTitle)).toBeVisible({ timeout: 30_000 });

  // Closing without saving also returns to the plain goal page.
  await tasksCard.getByRole('link', { name: 'New task' }).click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(goalUrl);
});
