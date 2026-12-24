/** Shared by the browser tests: opening a hall, reading its state, and putting a finger or pointer on a tile. */
import { type BrowserContext, type CDPSession, type Page, expect } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';

export const AUTO = 'annwn.autosave.v1';
export const SLOT1 = 'annwn.save.v1';

export async function open(page: Page, query = 'start=cairn'): Promise<void> {
  await page.goto(`/?${query}`);
  await expect(page.locator('.hud-status')).toContainText(/Next wave|Mortals/);
}

/** The hall as it is now, by way of the autosave. */
export async function hall(page: Page): Promise<SaveData> {
  let json: string | null = null;
  // Nothing is kept of a hall that has not yet had its first moment.
  await expect
    .poll(async () => {
      json = await page.evaluate((key) => {
        window.dispatchEvent(new Event('pagehide'));
        return localStorage.getItem(key);
      }, AUTO);
      return json;
    })
    .not.toBeNull();
  return JSON.parse(json ?? 'null') as SaveData;
}

/** A save to start from: today's hall in the slot, changed by `edit`. */
export async function plant(page: Page, key: string, edit: (d: SaveData) => void): Promise<void> {
  const data = await hall(page);
  edit(data);
  await page.evaluate(([k, v]) => localStorage.setItem(k as string, v as string), [key, JSON.stringify(data)]);
}

export const button = (page: Page, name: string): ReturnType<Page['getByRole']> => page.getByRole('button', { name, exact: true });
export const slot = (page: Page, name: string): ReturnType<Page['getByRole']> => page.getByRole('group', { name, exact: true });
export const openHallMenu = (page: Page): Promise<void> => page.locator('summary', { hasText: 'Hall' }).click();

export async function tilePoint(page: Page, x: number, y: number): Promise<{ x: number; y: number }> {
  const box = (await page.locator('canvas.board').boundingBox())!;
  const t = box.width / 24;
  return { x: (x + 0.5) * t, y: (y + 0.5) * t };
}

/** A finger on the board, in tiles. */
export async function finger(page: Page, context: BrowserContext): Promise<{ down(x: number, y: number): Promise<void>; move(x: number, y: number): Promise<void>; up(): Promise<void>; two(a: readonly [number, number], b: readonly [number, number], type?: 'touchStart' | 'touchMove'): Promise<void> }> {
  const cdp: CDPSession = await context.newCDPSession(page);
  const box = (await page.locator('canvas.board').boundingBox())!;
  const t = box.width / 24;
  const at = (x: number, y: number): { x: number; y: number }[] => [{ x: box.x + (x + 0.5) * t, y: box.y + (y + 0.5) * t }];
  return {
    down: async (x, y) => void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x, y) })),
    move: async (x, y) => void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x, y) })),
    /** Two at once, in CSS pixels from the middle of the window the board is seen through. */
    two: async (a, b, type = 'touchMove') => {
      const w = (await page.locator('.board-wrap').boundingBox())!;
      const touchPoints = [a, b].map(([x, y], id) => ({ id, x: w.x + w.width / 2 + x, y: w.y + w.height / 2 + y }));
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    },
    up: async () => void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })),
  };
}
export const PHONE = { viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true };

type Ent = SaveData['state']['entities'][number];

/**
 * The Cairn, stopped: nobody hungry, no wave due, and only who is asked
 * for. Paused, so creatures are where the test put them; the hand, the horn
 * and the words all work in a paused hall. They start dazed for ever, so
 * the moment before the pause changes nothing. The board is under the pause
 * card, so it is put aside.
 */
export async function stage(page: Page, who: [Ent['kind'], number, number, Partial<Ent>?][], edit: (s: SaveData['state'], d: SaveData) => void = () => undefined): Promise<void> {
  await open(page);
  const d = await hall(page);
  const like = d.state.entities[0] as Ent;
  d.state.entities = who.map(([kind, x, y, more], i) => ({ ...like, id: 900 + i, kind, x, y, px: x, py: y, name: '', hp: 30, maxHp: 34, task: 'idle', path: [], target: null, targetId: null, dazed: 1e6, ...more }));
  d.state.nextId = 950;
  d.state.nextWaveAt = 1e6;
  edit(d.state, d);
  await page.evaluate(([k, v]) => {
    localStorage.setItem(k as string, v as string);
    localStorage.setItem('annwn.installed.v1', '1'); // three seconds of a progress bar, on a first visit
    localStorage.setItem('annwn.opening.v1', '1');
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
