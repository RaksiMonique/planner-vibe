import { expect, test } from './test';

/**
 * Every start-and-end date pair follows the same rule: choosing a start fills
 * an empty end with the same day, so the end's picker opens there rather
 * than on today, and a set end keeps its distance when the start moves.
 */
test('a project due date follows its start date', async ({ page }) => {
  await page.goto('/projects');
  await page
    .getByRole('button', { name: /new project/i })
    .first()
    .click();
  const dialog = page.getByRole('dialog', { name: 'New project' });
  const start = dialog.getByLabel('Start date');
  const due = dialog.getByLabel('Due date');
  await expect(due).toHaveValue('');
  await start.fill('2027-03-01');
  await expect(due).toHaveValue('2027-03-01');
  await due.fill('2027-03-15');
  await start.fill('2027-03-08');
  await expect(due).toHaveValue('2027-03-22');
});

test('a shift pattern end follows its start and means open-ended while they match', async ({
  page,
}) => {
  await page.goto('/work/calendar');
  await page
    .getByRole('button', { name: /new pattern/i })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  const start = dialog.getByLabel('Starts on');
  const end = dialog.getByLabel('Ends on');
  await start.fill('2027-04-05');
  await expect(end).toHaveValue('2027-04-05');
  await expect(dialog.getByText(/same as the start, to keep going/)).toBeVisible();
});
