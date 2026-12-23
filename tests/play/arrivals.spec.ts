import { expect, test } from '@playwright/test';
import { PORTAL_POS } from '../../src/sim/grid';
import { stage, tilePoint } from './lib';

test('the HUD counts beds, and the Portal says who is next or what they want', async ({ page }) => {
  await stage(page, [['cwn', 5, 7]], (s) => {
    const { w, tiles } = s.grid;
    for (const [x, y] of [[1, 9], [2, 9], [3, 9], [4, 9]] as const) tiles[y * w + x] = 3;
  });
  const beds = page.locator('.hud-cell', { hasText: '1/4' });
  await expect(beds).toHaveAttribute('title', '1 creature in 1 of 4 beds. 8 gold at the next payday.');
  await page.locator('canvas.board').hover({ position: await tilePoint(page, PORTAL_POS.x, PORTAL_POS.y) });
  await expect(page.locator('.tooltip')).toContainText('Coblyn is on its way');
});
