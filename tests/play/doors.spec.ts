/** M10, doors: planned by key in a gap, refused elsewhere, locked by a second click and sold by a right-click. */
import { expect, test } from '@playwright/test';
import { finger, hall, PHONE, stage, tilePoint } from './lib';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
});

/** A corridor out of the chamber along row 8. */
const corridor = (s: { grid: { w: number; tiles: number[] } }): void => {
  for (let y = 7; y <= 9; y++) for (let x = 6; x <= 12; x++) s.grid.tiles[y * s.grid.w + x] = y === 8 ? 2 : 0;
};

test('an oak door is planned with J, and refused where there is no gap', async ({ page }) => {
  await stage(page, [], corridor);
  const board = page.locator('canvas.board');
  await page.keyboard.press('j');
  await expect(page.locator('.manual')).toContainText('Oak door');
  await expect(page.locator('.manual')).toContainText('Strength');
  await board.click({ position: await tilePoint(page, 4, 10) });
  await expect(page.locator('.tooltip')).toHaveText('A door wants a gap one tile wide.');
  await expect(page.locator('.hud-text').first()).toHaveText('150');
  await board.click({ position: await tilePoint(page, 8, 8) });
  await expect(page.locator('.hud-text').first()).toHaveText('140');
  await board.click({ position: await tilePoint(page, 8, 8) });
  await expect(page.locator('.hud-text').first()).toHaveText('150');
});

const hungDoor = (s: { doors: object[] }): void => {
  s.doors = [{ id: 700, kind: 'iron', x: 8, y: 8, hp: 75, progress: 0, built: true, locked: false, across: true }];
};

test('a hung door is locked and unlocked by a click, and sold by a right-click', async ({ page }) => {
  await stage(page, [], (s) => {
    corridor(s);
    hungDoor(s);
  });
  const board = page.locator('canvas.board');
  const at = await tilePoint(page, 8, 8);
  await page.keyboard.press('u');
  await board.click({ position: at });
  expect((await hall(page)).state.doors[0]?.locked).toBe(true);
  await board.hover({ position: await tilePoint(page, 8.2, 8) });
  await expect(page.locator('.tooltip')).toHaveText('Floor · Iron-bound door, 75/75, locked · click to unlock, right-click to sell');
  await board.click({ position: at });
  expect((await hall(page)).state.doors[0]?.locked).toBe(false);
  await board.click({ position: at, button: 'right' });
  expect((await hall(page)).state.doors).toEqual([]);
  await expect(page.locator('.hud-text').first()).toHaveText('165');
});

test.describe('touch', () => {
  test.use(PHONE);
  test('a tap turns the key and a long press sells', async ({ page, context }) => {
    await stage(page, [], (s) => {
      corridor(s);
      hungDoor(s);
    });
    await page.getByRole('button', { name: /Iron/ }).tap();
    const f = await finger(page, context);
    await f.down(8, 8);
    await f.up();
    expect((await hall(page)).state.doors[0]?.locked).toBe(true);
    await f.down(8, 8);
    await page.waitForTimeout(600);
    await f.up();
    expect((await hall(page)).state.doors).toEqual([]);
  });
});
