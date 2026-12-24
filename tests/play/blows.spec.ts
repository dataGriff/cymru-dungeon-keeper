/** M13: the weight behind a blow, and the moment given to the last one. */
import { type Page, expect, test } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, hall, open } from './lib';

type Ent = SaveData['state']['entities'][number];

/** The last mortal of the last wave, with one blow left in him, and a hound beside him. */
async function lastOne(page: Page): Promise<void> {
  await open(page);
  const d = await hall(page);
  const like = d.state.entities[0] as Ent;
  const at = (id: number, kind: Ent['kind'], x: number, hp: number): Ent => ({ ...like, id, kind, x, y: 7, px: x, py: 7, hp, maxHp: 40, task: 'idle', path: [], target: null, targetId: null, dazed: 0 });
  d.state.entities = [at(900, 'cwn', 3, 40), at(901, 'levy', 4, 1)];
  Object.assign(d.state, { nextId: 950, wave: 3, waveActive: true, pendingHeroes: [], arrivalTimer: 1e6 });
  await page.evaluate(([k, v]) => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
    localStorage.setItem('annwn.settings.v1', JSON.stringify({ numbers: true }));
    localStorage.setItem(k as string, v as string);
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key !== k) set.call(this, key, value);
    };
  }, [AUTO, JSON.stringify(d)]);
  await page.goto('/');
  // When the hall was won, and when the account of it was put up, by the page's own clock.
  await page.evaluate(() => {
    const w = window as unknown as { killed: number; told: number };
    new MutationObserver(() => {
      if (!w.killed && document.querySelector('.hud-status')?.textContent?.match(/Mortals in the hall: 0|kept|quiet|won/i)) w.killed = performance.now();
      if (!w.told && document.querySelector('.overlay--end:not(.hidden)')) w.told = performance.now();
      if (!w.killed && /levy/i.test(document.querySelector('.log-latest')?.textContent ?? '')) w.killed = performance.now();
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  await page.getByRole('button', { name: /^Continue/ }).click();
  await expect(page.locator('.overlay--end')).toBeVisible();
}
const waited = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { killed: number; told: number }).told - (window as unknown as { killed: number }).killed);

test('with reduced motion the account of a hall comes at once', async ({ page }) => {
  await lastOne(page);
  expect(await waited(page)).toBeLessThan(300);
});

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });
  test('the last kill is given a moment, and then the account', async ({ page }) => {
    await lastOne(page);
    expect(await waited(page)).toBeGreaterThan(900);
    expect(await waited(page)).toBeLessThan(3000);
  });
});

test('numbers on blows are off until they are asked for, and are remembered', async ({ page }) => {
  await open(page);
  await page.locator('summary', { hasText: 'Settings' }).click();
  const box = page.getByLabel('Numbers on blows and mending');
  await expect(box).not.toBeChecked();
  await box.check();
  await open(page);
  await page.locator('summary', { hasText: 'Settings' }).click();
  await expect(box).toBeChecked();
});

test('what was chosen in the settings is on the board from the first hall, not only once it is changed', async ({ page }) => {
  await open(page);
  await page.evaluate(() => localStorage.setItem('annwn.settings.v1', JSON.stringify({ safeColours: true })));
  const d = await hall(page);
  const [e] = d.state.entities;
  Object.assign(e as Ent, { hp: 5, maxHp: 10 });
  await page.evaluate(([k, v]) => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
    localStorage.setItem(k as string, v as string);
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key !== k) set.call(this, key, value);
    };
  }, [AUTO, JSON.stringify(d)]);
  await page.goto('/');
  await page.getByRole('button', { name: /^Continue/ }).click();
  // The hall's safe blue, #4aa3ff or near it, is nowhere on the board otherwise.
  const blue = (): Promise<number> => page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.board')!;
    const p = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if ((p[i + 2] as number) > 200 && (p[i] as number) < 120 && (p[i + 1] as number) > 120) n++;
    return n;
  });
  await expect.poll(blue).toBeGreaterThan(10);
});
