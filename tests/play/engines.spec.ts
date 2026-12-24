/** M10, the engines: planning them by key, telling a spent one from an armed one, and room for them all on a phone. */
import { expect, test } from '@playwright/test';
import { hall, open, stage, tilePoint } from './lib';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
});

test('the bell and the false hoard are planned with K and O, and open their pages', async ({ page }) => {
  // Nobody about, so that no Coblyn is standing on the tile when it is read.
  await stage(page, []);
  const board = page.locator('canvas.board');
  for (const [key, name, x] of [['k', 'Passing bell', 4], ['o', 'False hoard', 5]] as const) {
    await page.keyboard.press(key);
    await expect(page.locator('.manual')).toContainText(name);
    await expect(page.locator('.manual')).toContainText('Set again');
    await board.click({ position: await tilePoint(page, x, 9) });
    await board.hover({ position: await tilePoint(page, x + 0.2, 9) });
    await expect(page.locator('.tooltip')).toContainText(`${name}, planned`);
  }
  await expect(page.locator('.hud-text').first()).toHaveText('100');
  // The same click again thinks better of it.
  await board.click({ position: await tilePoint(page, 5, 9) });
  await expect(page.locator('.hud-text').first()).toHaveText('125');
  expect((await hall(page)).state.gold).toBe(125);
});

for (const width of [360, 390, 700, 1180]) {
  test(`every tool is on the screen at ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const cut = await page.locator('.toolbar button').evaluateAll((all) => all.filter((b) => b.getBoundingClientRect().right > document.documentElement.clientWidth).map((b) => b.textContent));
    expect(cut).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}
