import { expect, test, type Page } from '@playwright/test';
import { PHONE, button, finger, hall } from './lib';

/** M12: the first hall teaches itself, by pointer, by touch and by keyboard. */
async function begin(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
  await page.goto('/');
  await page.locator('.title-press').waitFor();
  await page.keyboard.press('x');
  await button(page, 'Make ready').click();
  await page.getByRole('button', { name: 'Descend' }).click();
  await expect(says(page)).toContainText('The rock that glints is gold');
}
const says = (page: Page): ReturnType<Page['locator']> => page.locator('.notice-text');
/** What the arrow is on, as the screen reader hears it. */
async function place(page: Page): Promise<{ x: number; y: number }> {
  const m = /column (\d+), row (\d+)/.exec((await says(page).textContent()) ?? '');
  return { x: Number(m![1]) - 1, y: Number(m![2]) - 1 };
}
/** The rock from the hall's side to the seam: along the row, then the column. */
function way(to: { x: number; y: number }): { x: number; y: number }[] {
  const from = { x: Math.min(5, Math.max(1, to.x)), y: Math.min(10, Math.max(6, to.y)) };
  const out = [];
  for (let x = from.x; x !== to.x; x += Math.sign(to.x - x)) out.push({ x, y: from.y });
  for (let y = from.y; y !== to.y; y += Math.sign(to.y - y)) out.push({ x: to.x, y });
  return [...out, to].filter((p) => p.x > 5 || p.y > 10 || p.y < 6 || p.x < 1);
}
const BEDS = [[1, 9], [2, 9], [1, 10], [2, 10]] as const;
const EGGS = [[4, 9], [5, 9]] as const;

test('with a pointer: each step waits, points at its tool, and gives way to the next', async ({ page }) => {
  await begin(page);
  const box = (await page.locator('canvas.board').boundingBox())!;
  const t = box.width / 24;
  const click = (x: number, y: number): Promise<void> => page.mouse.click(box.x + (x + 0.5) * t, box.y + (y + 0.5) * t);
  for (const p of way(await place(page))) await click(p.x, p.y);
  await expect(says(page)).toContainText('Lay four tiles of Lair');
  await expect(page.locator('.is-wanted')).toHaveText(/Lair/);
  await page.locator('.is-wanted').click();
  await expect(page.locator('.is-wanted')).toHaveCount(0);
  for (const [x, y] of BEDS) await click(x, y);
  await expect(says(page)).toContainText('two tiles of Hatchery');
  await page.locator('.is-wanted').click();
  for (const [x, y] of EGGS) await click(x, y);
  await expect(says(page)).toContainText('Lay a Treasury');
  await page.locator('.is-wanted').click();
  await click(4, 7);
  await expect(says(page)).toContainText(/vault is ready|asked to wait/);
});

test('with the keyboard: the board opens on the first tile, and the words say where', async ({ page }) => {
  await begin(page);
  await expect(page.getByRole('status').filter({ hasText: 'Key D. The nearest gold is at column' })).toHaveCount(1);
  const at = { x: 0, y: 0 };
  const go = async (x: number, y: number): Promise<void> => {
    for (; at.x !== x; at.x += Math.sign(x - at.x)) await page.keyboard.press(x > at.x ? 'ArrowRight' : 'ArrowLeft');
    for (; at.y !== y; at.y += Math.sign(y - at.y)) await page.keyboard.press(y > at.y ? 'ArrowDown' : 'ArrowUp');
    await page.keyboard.press('Enter');
  };
  const to = way(await place(page));
  await page.locator('canvas.board').focus();
  // Far enough left and up to be in the corner, wherever it opened.
  for (let i = 0; i < 24; i++) await page.keyboard.press('ArrowLeft');
  for (let i = 0; i < 16; i++) await page.keyboard.press('ArrowUp');
  for (const p of to) await go(p.x, p.y);
  await expect(says(page)).toContainText('Lay four tiles of Lair');
  await page.keyboard.press('l');
  for (const [x, y] of BEDS) await go(x, y);
  await expect(says(page)).toContainText('two tiles of Hatchery');
});

test('it can be passed by, does not come back, and can be asked for again', async ({ page }) => {
  await begin(page);
  await button(page, 'I know all this').press('Enter');
  await expect(says(page)).toHaveText('');
  await expect(page.locator('canvas.board')).toBeFocused();
  expect((await hall(page)).state.lesson).toBeNull();
  await page.evaluate(() => {
    localStorage.removeItem('annwn.autosave.v1');
    Storage.prototype.setItem = () => undefined; // nothing kept on the way out
  });
  await page.goto('/');
  await button(page, '1. The Cairn').click();
  await button(page, 'Make ready').click();
  await button(page, 'Descend').click();
  await expect(page.locator('.hud-status')).toContainText('Next wave');
  await expect(says(page)).toHaveText('');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => undefined;
  });
  await page.goto('/');
  await button(page, 'Teach me again').click();
  await button(page, 'Make ready').click();
  await button(page, 'Descend').click();
  await expect(says(page)).toContainText('The rock that glints is gold');
});

test.describe('on a phone', () => {
  test.use(PHONE);
  test('with a finger: the words are above the board and not over it', async ({ page, context }) => {
    await begin(page);
    const board = (await page.locator('.board-wrap').boundingBox())!;
    const words = (await page.locator('.notice').boundingBox())!;
    expect(words.y + words.height).toBeLessThanOrEqual(board.y);
    expect(words.x + words.width).toBeLessThanOrEqual(412);
    const f = await finger(page, context);
    for (const p of way(await place(page))) {
      await f.down(p.x, p.y);
      await f.up();
    }
    await expect(says(page)).toContainText('Lay four tiles of Lair');
  });
});
