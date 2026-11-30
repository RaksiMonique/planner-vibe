import { expect, test } from './test';

const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * A project linked to a sub-goal supports the goal above it as well, and a
 * project lists the goals above the one it is linked to (instructions.md 5.3).
 */
test('a project linked to a sub-goal shows on the parent goal, and the parent on the project', async ({
  page,
}) => {
  test.slow();
  const parent = `Run a half marathon ${stamp}`;
  const child = `Build to 15 km ${stamp}`;
  const project = `Spring training block ${stamp}`;

  await page.goto('/projects');
  await page
    .getByRole('button', { name: /new project/i })
    .first()
    .click();
  const projectDialog = page.getByRole('dialog', { name: 'New project' });
  await projectDialog.getByLabel('Title').fill(project);
  await projectDialog.getByRole('button', { name: 'Create project' }).click();
  await expect(projectDialog).toBeHidden();

  // An annual goal, then a quarterly sub-goal from its page with the project ticked.
  await page.goto('/goals');
  await page
    .getByRole('button', { name: /new goal/i })
    .first()
    .click();
  const newGoal = page.getByRole('dialog', { name: 'New goal' });
  await newGoal.getByLabel('Title').fill(parent);
  await newGoal.getByRole('button', { name: 'Create goal' }).click();
  await expect(newGoal).toBeHidden();
  await page.getByRole('link', { name: parent }).first().click();
  await expect(page).toHaveURL(/\/goals\/[0-9a-f-]+$/);
  const parentUrl = page.url();

  await page.getByRole('button', { name: 'Add sub-goal' }).click();
  const subGoal = page.getByRole('dialog', { name: 'New goal' });
  await subGoal.getByLabel('Title').fill(child);
  // The sub-goal opens one horizon below its parent, already part of it.
  await expect(subGoal.getByLabel('Horizon')).toContainText('Quarterly');
  await expect(subGoal.getByLabel('Part of')).toContainText(parent);
  await subGoal.getByRole('checkbox', { name: project }).check();
  await subGoal.getByRole('button', { name: 'Create goal' }).click();
  await expect(subGoal).toBeHidden();

  // The parent lists the project through the sub-goal, with no unlink of its own.
  const row = page.locator('[data-slot="linked-project"]', { hasText: project });
  await expect(row).toBeVisible();
  await expect(row).toContainText(`through ${child}`);
  await expect(row.getByRole('button', { name: `Unlink ${project}` })).toHaveCount(0);

  // The project lists both goals, the parent through the sub-goal.
  await row.getByRole('link', { name: project }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+$/);
  const rows = page.locator('[data-slot="linked-goal"]');
  const unlinkChild = page.getByRole('button', { name: `Unlink ${child}` });
  await expect(unlinkChild).toBeVisible();
  const parentRow = rows.filter({ hasText: parent });
  await expect(parentRow).toContainText(`through ${child}`);
  await expect(page.getByRole('button', { name: `Unlink ${parent}` })).toHaveCount(0);
  await expect(rows).toHaveCount(2);

  // Unlinking the sub-goal takes the parent with it.
  await unlinkChild.click();
  await expect(rows).toHaveCount(0);
  await page.goto(parentUrl);
  await expect(page.getByText('No projects support this goal yet')).toBeVisible();
});
