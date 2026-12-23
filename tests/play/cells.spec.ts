import { expect, test } from '@playwright/test';
import { button, stage, tilePoint } from './lib';

test('a prisoner is listed beside the manual, and does as he is told', async ({ page }) => {
  await stage(page, [['cwn', 2, 9]], (s) => {
    const who = { ...s.entities[0]!, id: 940, kind: 'knight' as const, x: 1, y: 10, dazed: 0 };
    s.grid.tiles[10 * s.grid.w + 1] = 11;
    s.prisoners = [{ x: 1, y: 10, who, plan: null, left: 0, hungry: 0, asked: false, sought: false }];
  });
  const cells = page.getByRole('group', { name: 'In the cells' });
  await expect(cells).toContainText('Mortal Knight. Nothing decided.');
  const ransom = cells.getByRole('button', { name: 'Ransom the Mortal Knight · 40g' });
  await ransom.click();
  await expect(ransom).toHaveAttribute('aria-pressed', 'true');
  await expect(cells).toContainText('The money is on its way, 30s.');
  await page.locator('canvas.board').hover({ position: await tilePoint(page, 1, 10) });
  await expect(page.locator('.tooltip')).toHaveText('Cells · region of 1 · Mortal Knight, ransomed in 30s');
  await button(page, 'Resume, key Space').click();
  await page.keyboard.press('3');
  await expect(cells).toBeHidden({ timeout: 20_000 });
  await expect(page.locator('.log')).toContainText('40 gold for the Mortal Knight');
});

test('the Cells are not offered until the Pool', async ({ page }) => {
  await page.goto('/?start=cairn');
  const tools = page.getByRole('toolbar');
  await expect(tools.getByRole('button', { name: /^Lair/ })).toBeVisible();
  await expect(tools.getByRole('button', { name: /^Cells/ })).toBeHidden();
  await page.goto('/?start=pool');
  await expect(tools.getByRole('button', { name: /^Cells/ })).toBeVisible();
});
