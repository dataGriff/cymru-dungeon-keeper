/** M13, on a phone: one screen, two fingers to move the board, one to paint, and a way to take it back. */
import { type Page, expect, test } from '@playwright/test';
import { PHONE, button, finger, hall, open, tilePoint } from './lib';

test.use(PHONE);

const board = async (page: Page): Promise<{ x: number; y: number; width: number; height: number }> => (await page.locator('canvas.board').boundingBox())!;
/** Device pixels to an art pixel. */
const scale = async (page: Page): Promise<number> => ((await board(page)).width * PHONE.deviceScaleFactor) / 336;
const undoButton = (page: Page) => button(page, 'Undo the last stroke, key Z');
const marks = async (page: Page): Promise<number> => (await hall(page)).state.grid.marked.filter(Boolean).length;

for (const [name, width, height] of [['upright', 412, 839], ['small', 360, 640], ['on its side', 839, 412], ['a small one on its side', 640, 360], ['a tablet', 820, 1180], ['a tablet on its side', 1180, 820]] as const) {
  test(`everything is on one screen: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, 'start=hunt-returns');
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([width, height]);
    const out = await page.locator('.hud, .board-wrap, .toolbar button, .desk .btn--menu').evaluateAll((all) =>
      all.filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5);
      }).map((b) => b.className));
    expect(out).toEqual([]);
    // Tiles a finger can find, and art on whole device pixels.
    expect((await board(page)).width / 24).toBeGreaterThanOrEqual(32);
    expect(Math.abs((await scale(page)) - Math.round(await scale(page)))).toBeLessThan(0.01);
    await button(page, 'Whole hall').tap();
    const [b, w] = [await board(page), (await page.locator('.board-wrap').boundingBox())!];
    expect(b.width <= w.width && b.height <= w.height).toBe(true);
  });
}

test('two fingers pinch the board and move it, and paint nothing', async ({ page, context }) => {
  await open(page);
  const f = await finger(page, context);
  const before = await board(page);
  await f.two([-40, 0], [40, 0], 'touchStart');
  await f.two([-70, 0], [70, 0]);
  await f.up();
  const nearer = await board(page);
  expect(nearer.width).toBeGreaterThan(before.width);
  expect(Math.abs((await scale(page)) - Math.round(await scale(page)))).toBeLessThan(0.01);
  await f.two([60, -40], [60, 40], 'touchStart');
  await f.two([-20, -40], [-20, 40]);
  await f.up();
  const moved = await board(page);
  expect(moved.width).toBeCloseTo(nearer.width, 1);
  expect(moved.x).toBeLessThan(nearer.x - 60);
  expect(await marks(page)).toBe(0);
});

test('a second finger soon after the first takes back what the first began', async ({ page, context }) => {
  await open(page);
  const f = await finger(page, context);
  await f.two([60, 60], [60, 60], 'touchStart');
  await f.up();
  const gold = (await hall(page)).state.gold;
  expect(gold).toBe(150);
  expect(await marks(page)).toBe(0);
});

test('one finger paints, and the stroke can be taken back whole', async ({ page, context }) => {
  await open(page);
  await button(page, 'Whole hall').tap(); // so the tiles are where they can all be reached
  await expect(undoButton(page)).toBeDisabled();
  const f = await finger(page, context);
  await f.down(7, 7);
  for (const x of [8, 9, 10]) await f.move(x, 7);
  await f.up();
  await expect.poll(() => marks(page)).toBe(4);
  await undoButton(page).tap();
  expect(await marks(page)).toBe(0);
  await expect(undoButton(page)).toBeDisabled();
});

test('a room built by mistake gives back all it cost', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Lair/ }).first().tap();
  const p = await tilePoint(page, 4, 9);
  await page.locator('canvas.board').tap({ position: p });
  await expect.poll(async () => (await hall(page)).state.gold).toBeLessThan(150);
  await page.keyboard.press('z');
  expect((await hall(page)).state.gold).toBe(150);
});

test('the manual opens over the board, and the hall waits while it is read', async ({ page }) => {
  await open(page);
  await expect(page.locator('.manual')).toBeHidden();
  await button(page, 'Manual').tap();
  await expect(page.locator('.manual')).toBeVisible();
  const at = (await hall(page)).state.time;
  await page.waitForTimeout(500);
  expect((await hall(page)).state.time - at).toBeLessThan(0.1);
  await button(page, 'Back to the hall').tap();
  await expect(page.locator('.manual')).toBeHidden();
  await expect.poll(async () => (await hall(page)).state.time).toBeGreaterThan(at + 0.2);
});

test('it can be installed, and played with no network', async ({ page, context }) => {
  await open(page);
  const manifest = (await (await page.request.get('/manifest.webmanifest')).json()) as { display: string; icons: { src: string }[] };
  expect(manifest.display).toBe('standalone');
  for (const i of manifest.icons) expect((await page.request.get(`/${i.src}`)).ok(), i.src).toBe(true);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await context.setOffline(true);
  await open(page, 'start=pool');
  await expect(page.locator('.hud')).toContainText('Wave 0/');
  expect(await page.evaluate(async () => (await fetch('sprites.png')).ok)).toBe(true);
});
