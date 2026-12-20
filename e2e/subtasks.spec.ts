import { expect, test } from './test';

const stamp = Date.now().toString(36);

/** A new task can carry subtasks typed one per line (instructions.md 5.4). */
test('a new task is created with its subtasks and they show under it', async ({ page }) => {
  test.slow();
  const title = `Plan the reunion ${stamp}`;
  await page.goto('/tasks?new=1');
  const sheet = page.getByRole('dialog', { name: 'New task' });
  await sheet.getByLabel('Title').fill(title);
  await sheet.getByLabel('Subtasks').fill(`Book the hall ${stamp}\n\nSend invitations ${stamp}\n`);
  await sheet.getByRole('button', { name: 'Add task' }).click();
  await expect(sheet).toBeHidden();

  const parentRow = page
    .locator('li')
    .filter({ has: page.getByRole('link', { name: title, exact: true }) })
    .first();
  await expect(parentRow.locator('[data-slot="subtasks"]')).toContainText(`Book the hall ${stamp}`);
  await expect(parentRow.locator('[data-slot="subtasks"]')).toContainText(
    `Send invitations ${stamp}`
  );

  // Opening the parent lists both; a subtask's own sheet names its parent
  // and can take subtasks of its own, which show indented under it.
  await page.getByRole('link', { name: title, exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Edit task' });
  await expect(edit.locator('[data-slot=sheet-subtasks]')).toContainText(`Book the hall ${stamp}`);
  await expect(edit.getByLabel('Add subtasks')).toBeVisible();
  await edit
    .locator('[data-slot=sheet-subtasks] li', { hasText: `Book the hall ${stamp}` })
    .getByRole('link', { name: 'Open' })
    .click();
  const child = page.getByRole('dialog', { name: 'Edit subtask' });
  await expect(child).toBeVisible();
  await expect(child.getByText('Part of')).toBeVisible();
  await expect(child.getByRole('link', { name: title })).toBeVisible();
  await child.getByLabel('Add subtasks').fill(`Pay the deposit ${stamp}`);
  await child.getByRole('button', { name: 'Save changes' }).click();
  await expect(child).toBeHidden();
  await expect(edit).toBeVisible();
  await expect(edit.getByLabel('Title')).toHaveValue(title);

  // In the list the grandchild sits under its subtask, under the task.
  await page.goto('/tasks');
  const hallRow = parentRow
    .locator('[data-slot="subtasks"] > li')
    .filter({ has: page.getByRole('link', { name: `Book the hall ${stamp}`, exact: true }) });
  await expect(hallRow.locator('[data-slot="subtasks"]')).toContainText(`Pay the deposit ${stamp}`);

  // The grandchild's sheet names the subtask, and closing it returns there.
  await page.getByRole('link', { name: `Pay the deposit ${stamp}`, exact: true }).click();
  const grandchild = page.getByRole('dialog', { name: 'Edit subtask' });
  await expect(grandchild.getByRole('link', { name: `Book the hall ${stamp}` })).toBeVisible();
  await grandchild.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog', { name: 'Edit subtask' }).getByLabel('Title')).toHaveValue(
    `Book the hall ${stamp}`
  );
});

test('saving a subtask from the sheet returns to the parent task', async ({ page }) => {
  const title = `Pack for the trip ${stamp}`;
  await page.goto('/tasks?new=1');
  const sheet = page.getByRole('dialog', { name: 'New task' });
  await sheet.getByLabel('Title').fill(title);
  await sheet.getByRole('button', { name: 'Add task' }).click();
  await expect(sheet).toBeHidden();

  await page.getByRole('link', { name: title, exact: true }).click();
  const edit = page.getByRole('dialog', { name: 'Edit task' });
  await expect(edit.getByLabel('Title')).toHaveValue(title);
  await edit.getByRole('link', { name: 'Add subtask' }).click();
  const child = page.getByRole('dialog', { name: 'New subtask' });
  await child.getByLabel('Title').fill(`Passport ${stamp}`);
  await child.getByRole('button', { name: 'Add task' }).click();
  await expect(child).toBeHidden();

  // Back on the parent, with the new subtask listed.
  await expect(edit).toBeVisible();
  await expect(edit.getByLabel('Title')).toHaveValue(title);
  await expect(edit.locator('[data-slot=sheet-subtasks]')).toContainText(`Passport ${stamp}`);
});
