/** M10, what the steward does in person, played through the browser: the hand, the horn and the words, by mouse, touch and keyboard. */
import { type Page, expect, test } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, PHONE, button, finger, hall, open, tilePoint } from './lib';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('annwn.installed.v1', '1'));
});

type Ent = SaveData['state']['entities'][number];

/**
 * The Cairn, stopped: nobody hungry, no wave due, and only who is asked
 * for. Paused, so creatures are where the test put them; the hand, the horn
 * and the words all work in a paused hall. They start dazed for ever, so
 * the moment before the pause changes nothing. The board is under the pause
 * card, so it is put aside.
 */
async function stage(page: Page, who: [Ent['kind'], number, number, Partial<Ent>?][], edit: (s: SaveData['state']) => void = () => undefined): Promise<void> {
  await open(page);
  const d = await hall(page);
  const like = d.state.entities[0] as Ent;
  d.state.entities = who.map(([kind, x, y, more], i) => ({ ...like, id: 900 + i, kind, x, y, px: x, py: y, name: '', hp: 30, maxHp: 34, task: 'idle', path: [], target: null, targetId: null, dazed: 1e6, ...more }));
  d.state.nextId = 950;
  d.state.nextWaveAt = 1e6;
  edit(d.state);
  await page.evaluate(([k, v]) => {
    localStorage.setItem(k as string, v as string);
    const set = Storage.prototype.setItem;
    // The page writes the old hall over it on the way out; not this once.
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key !== k) set.call(this, key, value);
    };
  }, [AUTO, JSON.stringify(d)]);
  await page.goto('/');
  await page.getByRole('button', { name: /^Continue/ }).or(page.locator('.title-press')).first().waitFor();
  await page.keyboard.press('x');
  await expect(page.locator('.title')).toHaveCount(0);
  await expect(page.locator('.hud')).toContainText('The Cairn');
  await page.addStyleTag({ content: '.board-wrap .overlay { display: none !important; }' });
  await page.keyboard.press('Space');
  await expect(button(page, 'Resume, key Space')).toBeVisible();
}

const where = async (page: Page, kind: string): Promise<number[][]> => (await hall(page)).state.entities.filter((e) => e.kind === kind).map((e) => [Math.round(e.x), Math.round(e.y)]);
const inHand = async (page: Page): Promise<string[]> => (await hall(page)).state.hand.map((e) => e.kind);
const voice = (page: Page): ReturnType<Page['locator']> => page.locator('.play > [aria-live]');
const count = (page: Page): ReturnType<Page['locator']> => page.locator('.tool-cost--count');

test.describe('mouse', () => {
  test('click lifts, click sets down, right-click sets everyone down; the board stays put', async ({ page }) => {
    await stage(page, [['cwn', 2, 10], ['pwca', 4, 10], ['coblyn', 5, 7]]);
    const board = page.locator('canvas.board');
    const top = (await board.boundingBox())!.y;
    await page.keyboard.press('g');
    await board.click({ position: await tilePoint(page, 2, 10) });
    await board.click({ position: await tilePoint(page, 4, 10) });
    await expect(count(page)).toContainText('2/3');
    expect(await inHand(page)).toEqual(['cwn', 'pwca']);
    await board.click({ position: await tilePoint(page, 5, 9) });
    expect(await where(page, 'pwca')).toEqual([[5, 9]]);
    await board.click({ position: await tilePoint(page, 5, 7) });
    expect(await inHand(page)).toEqual(['cwn', 'coblyn']);
    expect((await board.boundingBox())!.y).toBe(top);
    await board.click({ position: await tilePoint(page, 2, 7), button: 'right' });
    expect(await inHand(page)).toEqual([]);
    expect([await where(page, 'cwn'), await where(page, 'coblyn')]).toEqual([[[2, 7]], [[2, 7]]]);
  });

  test('drag and drop carries a creature; one just set down says why it will not be lifted', async ({ page }) => {
    await stage(page, [['cwn', 2, 10]]);
    const board = page.locator('canvas.board');
    const box = (await board.boundingBox())!;
    const from = await tilePoint(page, 2, 10);
    const to = await tilePoint(page, 5, 7);
    await page.keyboard.press('g');
    await page.mouse.move(box.x + from.x, box.y + from.y);
    await page.mouse.down();
    await page.mouse.move(box.x + to.x, box.y + to.y, { steps: 6 });
    await page.mouse.up();
    expect(await where(page, 'cwn')).toEqual([[5, 7]]);
    await board.click({ position: to });
    await expect(page.locator('.tooltip')).toHaveText('Still finding its feet.');
    expect(await inHand(page)).toEqual([]);
  });

  test('a creature is not set down on rock or beside a mortal, and the tooltip says why', async ({ page }) => {
    await stage(page, [['cwn', 1, 10], ['knight', 5, 7]]);
    const board = page.locator('canvas.board');
    await page.keyboard.press('g');
    await board.click({ position: await tilePoint(page, 1, 10) });
    await board.hover({ position: await tilePoint(page, 4, 7) });
    await expect(page.locator('.tooltip')).toHaveText('Floor · Too close to a mortal.');
    await board.click({ position: await tilePoint(page, 4, 7) });
    await expect(page.locator('.tooltip')).toHaveText('Too close to a mortal.');
    await board.click({ position: await tilePoint(page, 12, 3) });
    await expect(page.locator('.tooltip')).toHaveText('Only floor or a room will do.');
    expect(await inHand(page)).toEqual(['cwn']);
  });

  test('the horn is planted, moved and taken up, and the first gold is paid once', async ({ page }) => {
    await stage(page, []);
    const board = page.locator('canvas.board');
    const horn = async (): Promise<unknown> => (await hall(page)).state.horn;
    await page.keyboard.press('n');
    await expect(page.locator('.manual-name')).toHaveText('The Horn');
    await board.click({ position: await tilePoint(page, 5, 9) });
    expect(await horn()).toMatchObject({ x: 5, y: 9 });
    await board.click({ position: await tilePoint(page, 4, 10) });
    expect(await horn()).toMatchObject({ x: 4, y: 10 });
    await expect(page.locator('.hud-text').first()).toHaveText('147');
    await board.click({ position: await tilePoint(page, 12, 3), button: 'right' });
    expect(await horn()).toBeNull();
  });

  test('a word is spoken once, then the last tool comes back; the button counts down', async ({ page }) => {
    await stage(page, [['cwn', 2, 10, { hp: 10 }]], (s) => (s.awen = 100));
    const board = page.locator('canvas.board');
    await page.keyboard.press('l');
    await page.keyboard.press('q');
    const mend = page.getByRole('button', { name: /^Mend/ });
    await expect(mend).toHaveAttribute('aria-pressed', 'true');
    await board.click({ position: await tilePoint(page, 5, 7) });
    await expect(page.locator('.tooltip')).toHaveText('Nobody hurt here.');
    await expect(page.locator('.hud-awen')).toContainText('100');
    await board.click({ position: await tilePoint(page, 2, 10) });
    await expect(page.locator('.hud-awen')).toContainText('70');
    expect((await hall(page)).state.entities[0]!.hp).toBeCloseTo(10 + 34 / 3);
    await expect(page.getByRole('button', { name: /^Lair/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(mend).toContainText('6s');
    // The Cairn teaches one word: the others are neither shown nor spoken.
    await expect(page.getByRole('button', { name: /^(Dark|Haste|Fall)/ })).toHaveCount(0);
    await page.keyboard.press('e');
    await expect(page.locator('.hud-awen')).toContainText('70');
  });
});

test.describe('touch', () => {
  test.use(PHONE);

  test('tap lifts and sets down, a drag carries, a long press sets everyone down', async ({ page, context }) => {
    await stage(page, [['cwn', 2, 10], ['pwca', 4, 10], ['coblyn', 5, 7]]);
    await page.keyboard.press('g');
    const f = await finger(page, context);
    const tap = async (x: number, y: number): Promise<void> => {
      await f.down(x, y);
      await f.up();
    };
    await tap(2, 10);
    await expect(count(page)).toContainText('1/3');
    await tap(5, 10);
    expect(await where(page, 'cwn')).toEqual([[5, 10]]);
    await f.down(4, 10);
    for (const [x, y] of [[3.5, 9.7], [3, 9.5], [2, 9]] as const) await f.move(x, y);
    await f.up();
    expect(await where(page, 'pwca')).toEqual([[2, 9]]);
    await tap(5, 7);
    await expect(count(page)).toContainText('1/3');
    // Held down on a creature that is staying where it is: it means the hand, not the creature.
    await f.down(5, 10);
    await page.waitForTimeout(700);
    await f.up();
    expect(await inHand(page)).toEqual([]);
    expect(await where(page, 'coblyn')).toEqual([[5, 10]]);
  });
});

test('keyboard only: find a creature, lift it, set it down, plant the horn, mend', async ({ page }) => {
  await stage(page, [['cwn', 2, 10, { hp: 10, name: 'Drudwyn' }], ['knight', 1, 7]], (s) => (s.awen = 100));
  await page.keyboard.press('g');
  await page.keyboard.press('c');
  await expect(page.locator('canvas.board')).toBeFocused();
  await expect(voice(page)).toHaveText('Drudwyn the Cŵn Annwn · Newcome · 10/34 · dazed. Column 3, row 11.');
  await page.keyboard.press('q');
  await page.keyboard.press('Enter');
  await expect(voice(page)).toHaveText('Iachâd. Mend spoken.');
  await page.keyboard.press('Enter');
  await expect(voice(page)).toHaveText('Drudwyn the Cŵn Annwn in hand.');
  await expect(page.locator('.manual-name')).toHaveText('Cŵn Annwn');
  // Beside the knight, then to the bottom-right corner of the chamber.
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await expect(voice(page)).toContainText('Too close to a mortal.');
  await page.keyboard.press('Enter');
  await expect(voice(page)).toHaveText('Too close to a mortal.');
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(voice(page)).toContainText('Column 6, row 11.');
  await page.keyboard.press('Backspace');
  await expect(voice(page)).toHaveText('Drudwyn the Cŵn Annwn set down.');
  expect(await where(page, 'cwn')).toEqual([[5, 10]]);
  await page.keyboard.press('Backspace');
  await expect(voice(page)).toHaveText('Nothing in hand.');
  await page.keyboard.press('n');
  await page.keyboard.press('Enter');
  await expect(voice(page)).toHaveText('The horn is planted.');
  await page.keyboard.press('m');
  await expect(voice(page)).toContainText('Mortal Knight');
});

test('the briefing introduces the word a level teaches', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('annwn.campaign.v1', '1'));
  await page.reload();
  await page.locator('.title').getByRole('button', { name: /The Seam/ }).first().click();
  await expect(page.locator('.briefing-word')).toHaveCount(1);
  await expect(page.locator('.briefing-word')).toHaveText('Brys, a word of power. Coblynau work twice as fast for 12 seconds. Key E, paid for in awen.');
});
