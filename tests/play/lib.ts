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
  const json = await page.evaluate((key) => {
    window.dispatchEvent(new Event('pagehide'));
    return localStorage.getItem(key);
  }, AUTO);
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
export async function finger(page: Page, context: BrowserContext): Promise<{ down(x: number, y: number): Promise<void>; move(x: number, y: number): Promise<void>; up(): Promise<void> }> {
  const cdp: CDPSession = await context.newCDPSession(page);
  const box = (await page.locator('canvas.board').boundingBox())!;
  const t = box.width / 24;
  const at = (x: number, y: number): { x: number; y: number }[] => [{ x: box.x + (x + 0.5) * t, y: box.y + (y + 0.5) * t }];
  return {
    down: async (x, y) => void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x, y) })),
    move: async (x, y) => void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x, y) })),
    up: async () => void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })),
  };
}
export const PHONE = { viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true };
