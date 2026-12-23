/** M13: a creature picked out in the hall, the log opened to its full length, and the mortals' way in. */
import { type Page, expect, test } from '@playwright/test';
import { PHONE, button, open, stage, tilePoint } from './lib';

const card = (page: Page) => page.locator('.card');
const ways = (page: Page) => button(page, "The mortals' way in, key full stop");
const all = (page: Page) => page.getByRole('button', { name: 'All that the hall has said' });
/** Bone-coloured or red pixels on the board, as a number that changes when something is drawn on it. */
const drawn = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.board')!;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if ((d[i] as number) > 170 && (d[i + 1] as number) < 110 && (d[i + 2] as number) < 100) n++;
    return n;
  });

test('a creature that is picked out says what it is doing and what would mend it', async ({ page }) => {
  await stage(page, [['cwn', 3, 7, { hunger: 25, unpaid: 1, mood: 'angry', name: 'Bran' }]]);
  await page.locator('canvas.board').click({ position: await tilePoint(page, 3, 7) });
  await expect(card(page)).toContainText('Bran');
  await expect(card(page)).toContainText('Angry');
  await expect(card(page)).toContainText('Missed one payday');
  await expect(card(page)).toContainText('Lay a Hatchery');
  expect(Number(await page.getByRole('meter', { name: 'Hunger' }).getAttribute('aria-valuenow'))).toBeGreaterThan(50);
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
});

test('the log opens to its full length, can be sorted, and points out a place', async ({ page }) => {
  await stage(page, [], (s) => {
    s.log = Array.from({ length: 60 }, (_, i) => ({ t: i, text: `Line ${i}.` }));
    s.log.push({ t: 61, text: 'Axes on the oak door.', about: 'works', urgent: true, at: { x: 12, y: 5 } });
  });
  await expect(page.locator('.log-recent .log-line')).toHaveCount(3);
  await expect(page.locator('.log-recent .log-line--urgent')).toContainText('Urgent: Axes');
  await all(page).click();
  await expect(page.locator('.log-list .log-line')).toHaveCount(61);
  expect(await page.locator('.log-list').evaluate((l) => l.scrollHeight > l.clientHeight && l.scrollTop > 0)).toBe(true);
  await button(page, 'Urgent').click();
  await expect(page.locator('.log-list .log-line')).toHaveCount(1);
  await page.locator('.log-list .log-line--place').click();
  await expect(page.getByText('Axes on the oak door. Column 13, row 6.')).toBeAttached();
  await button(page, 'Creatures').click();
  await expect(page.getByText('Nothing of that sort has been said.')).toBeVisible();
  await all(page).click();
  await expect(page.locator('.log-list')).toBeHidden();
});

test('the way in is shown when asked for, and while an engine is being placed', async ({ page }) => {
  await stage(page, []);
  const without = await drawn(page);
  await page.keyboard.press('.');
  await expect(ways(page)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => drawn(page)).toBeGreaterThan(without + 200);
  await ways(page).click();
  await expect.poll(() => drawn(page)).toBeLessThan(without + 100);
  await page.keyboard.press('i');
  await expect.poll(() => drawn(page)).toBeGreaterThan(without + 200);
});

test.describe('on a phone', () => {
  test.use(PHONE);
  test('choosing a line shuts the log and moves the board to the place', async ({ page }) => {
    await stage(page, [], (s) => {
      s.log.push({ t: 1, text: 'Axes on the oak door.', about: 'works', urgent: true, at: { x: 21, y: 13 } });
    });
    const before = (await page.locator('canvas.board').boundingBox())!;
    await all(page).tap();
    await page.locator('.log-list .log-line--place').last().tap();
    await expect(page.locator('.log-list')).toBeHidden();
    const [b, w] = [(await page.locator('canvas.board').boundingBox())!, (await page.locator('.board-wrap').boundingBox())!];
    expect(b.x).toBeLessThan(before.x);
    const x = b.x + (21.5 * b.width) / 24;
    expect(x > w.x && x < w.x + w.width).toBe(true);
  });
  test('a creature is picked out with a tap, and its page is a tap away', async ({ page }) => {
    await open(page);
    await stage(page, [['cwn', 3, 7]]);
    await page.locator('canvas.board').tap({ position: await tilePoint(page, 3, 7) });
    await expect(card(page)).toBeVisible();
    await expect(page.locator('.manual')).toBeHidden();
    await button(page, 'Read its page').tap();
    await expect(page.locator('.manual')).toContainText('Cŵn Annwn');
  });
});
