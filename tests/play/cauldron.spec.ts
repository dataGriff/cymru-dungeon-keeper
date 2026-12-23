import { expect, test } from '@playwright/test';
import { THE_CAIRN } from '../../src/data/levels';
import { button, stage, tilePoint } from './lib';

test('the Cauldron is set down whole, says why when it cannot be, and gives back the dead', async ({ page }) => {
  await stage(page, [['coblyn', 4, 7, { dazed: 0 }]], (s, d) => {
    d.level = { ...THE_CAIRN, without: [] };
    s.gold = 300;
    s.awen = 100;
    const who = { ...s.entities[0]!, id: 940, kind: 'cwn' as const, name: 'Nedw' };
    s.fallen = [{ who, x: 4, y: 8, left: 60 }];
  });
  const board = page.locator('canvas.board');
  const tip = page.locator('.tooltip');
  await page.keyboard.press('v');
  await expect(page.locator('.manual')).toContainText('The Second Branch of the Mabinogi');
  await board.hover({ position: await tilePoint(page, 5, 10) });
  await expect(tip).toContainText('it needs two tiles by two of clear floor');
  await board.click({ position: await tilePoint(page, 1, 9) });
  await board.hover({ position: await tilePoint(page, 2, 10) });
  await expect(tip).toHaveText('The Cauldron · cold, 25 awen for each');
  await board.hover({ position: await tilePoint(page, 4, 8) });
  await expect(tip).toContainText('Nedw the Cŵn Annwn, dead.');
  await button(page, 'Resume, key Space').click();
  await page.keyboard.press('3');
  await expect(page.locator('.log')).toContainText('Nedw the Cŵn Annwn climbs out of the Cauldron', { timeout: 20_000 });
});
