import { expect, test } from './test';

const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * A study routine is a scheduled set of study tasks for a course: its steps
 * are ticked off on the days it comes round and start clean each time
 * (instructions.md 8.3).
 */
test('a course gets a daily study routine whose steps are ticked off on its page', async ({
  page,
}) => {
  test.slow();
  const course = `Hebrew vocabulary ${stamp}`;
  const routine = `Vocab drill ${stamp}`;

  await page.goto('/study');
  await page
    .getByRole('button', { name: /new course/i })
    .first()
    .click();
  await page.getByLabel('Title').fill(course);
  await page.getByRole('button', { name: 'Create course' }).click();
  await page.getByRole('link', { name: course, exact: true }).first().click();
  await expect(page).toHaveURL(/\/study\/courses\//);

  // From the course page the routine is a study routine for this course already.
  const schedule = page.locator('[data-slot="study-schedule"]');
  await schedule.getByRole('button', { name: 'Study routine' }).click();
  const dialog = page.getByRole('dialog', { name: 'New study routine' });
  await expect(dialog.getByLabel('Course or subject')).toHaveValue(/^course:/);
  await dialog.getByLabel('Name').fill(routine);
  await dialog.getByLabel('Step 1 title').fill('Review yesterday’s cards');
  await dialog.getByRole('button', { name: 'Add step' }).click();
  await dialog.getByLabel('Step 2 title').fill('Learn ten new words');
  await dialog.getByRole('button', { name: 'Create routine' }).click();
  await expect(dialog).toBeHidden();

  // Every day by default, so it is due today and its steps can be ticked here.
  const row = schedule.locator('[data-slot="study-routine"]', { hasText: routine });
  await expect(row).toContainText('Every day');
  const step = row.getByRole('checkbox', { name: `${routine}: Learn ten new words` });
  await step.click();
  await expect(step).toBeChecked();

  // The Study planner lists it with its course, and the Routines page files it under Study.
  await page.goto('/study');
  const all = page.locator('[data-slot="study-schedule"]');
  await expect(all.locator('[data-slot="study-routine"]', { hasText: routine })).toContainText(
    course
  );
  await page.goto('/routines');
  const card = page.locator('[data-slot="card"]', { hasText: routine }).last();
  await expect(card).toContainText(`Study · ${course}`);
});
