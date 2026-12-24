/** M14: the map between the halls. The story is told there; what to bring is asked after it. */
import { type Page, expect, test } from '@playwright/test';
import { AUTO, button, hall, open } from './lib';

const at = async (page: Page, progress: number, more: Record<string, string> = {}): Promise<void> => {
  await page.addInitScript((kept) => {
    for (const [k, v] of Object.entries(kept)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
  }, { 'annwn.installed.v1': '1', 'annwn.opening.v1': '1', 'annwn.campaign.v1': String(progress), ...more });
  await page.goto('/');
};
const map = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('dialog', { name: 'The way down' });
const place = (page: Page, name: RegExp): ReturnType<Page['getByRole']> => map(page).getByRole('group', { name: 'The halls' }).getByRole('button', { name });
const picture = (page: Page): Promise<number> => page.locator('.scene-picture').evaluate((c: HTMLCanvasElement) => [...c.toDataURL()].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7));

test('a hall is told of on the map, and what to bring is asked after it', async ({ page }) => {
  await at(page, 2, { 'annwn.kept.v1': JSON.stringify({ quiet: [], common: [0], bad: [1] }) });
  await page.getByRole('button', { name: /^3\. The Pool/ }).click();
  await expect(map(page)).toContainText('Water has found the hall');
  await expect(map(page)).not.toContainText('the seventh step'); // it has been here before
  await expect(place(page, /^3\. The Pool$/)).toHaveAttribute('aria-current', 'true');
  await expect(place(page, /^1\. The Cairn\. Kept in a common year$/)).toBeEnabled();
  await expect(place(page, /^2\. The Seam\. Kept in a bad year$/)).toBeEnabled();
  await expect(place(page, /^4\. The Fair Court\. Not yet reached$/)).toBeDisabled();
  await expect(page.locator('.briefing-card')).toHaveCount(0);
  await button(page, 'Make ready').click();
  await expect(page.locator('.briefing-card')).toContainText('What sort of year is it?');
  await expect(page.locator('.briefing-card')).not.toContainText('Water has found the hall');
  await button(page, 'Descend').click();
  await expect(page.locator('.hud')).toContainText('The Pool');
});

test('another hall can be picked on it, by pointer or by keyboard, and the briefing goes back to it', async ({ page }) => {
  await at(page, 2);
  await page.getByRole('button', { name: /^3\. The Pool/ }).click();
  await place(page, /^1\. The Cairn/).click();
  await expect(map(page)).toContainText('The hall under the cairn');
  await page.keyboard.press('ArrowDown');
  await expect(map(page)).toContainText('This hall is poor');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  await expect(map(page).getByRole('heading')).toHaveText('The Pool'); // and no further than has been reached
  await page.keyboard.press('ArrowUp');
  await button(page, 'Make ready').press('Enter');
  await expect(page.locator('.briefing-card')).toContainText('The Seam');
  await button(page, 'Back to the map').press('Enter');
  await expect(map(page).getByRole('heading')).toHaveText('The Seam');
  await page.keyboard.press('ArrowUp');
  await button(page, 'Make ready').click();
  await button(page, 'Descend').click();
  await expect(page.locator('.hud')).toContainText('The Cairn');
});

test('after a win the steward goes down to the next hall, and one press does not wait for it', async ({ page }) => {
  await open(page, 'start=cairn');
  const d = await hall(page);
  Object.assign(d.state, { wave: 3, waveActive: true, pendingHeroes: [], nextWaveAt: null, time: 200 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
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
  await button(page, 'Next: The Seam').click();
  await expect(map(page)).toContainText('The Coblynau who cut it were paid by the yard.');
  await expect(place(page, /^1\. The Cairn\. Kept in a common year/)).toBeVisible();
  const before = await picture(page);
  await expect.poll(() => picture(page)).not.toBe(before);
  await page.keyboard.press('Enter');
  await expect(page.locator('.briefing-card')).toContainText('The Seam');
});

test('under reduced motion it is held, with the steward already there', async ({ page }) => {
  await at(page, 1);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /^2\. The Seam/ }).click();
  const before = await picture(page);
  await page.waitForTimeout(400);
  expect(await picture(page)).toBe(before);
});

for (const [name, viewport] of Object.entries({ upright: { width: 360, height: 640 }, 'on its side': { width: 640, height: 360 } }))
  test(`on a phone ${name}, every hall can be touched and the way on is on the screen`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await at(page, 4);
    await page.getByRole('button', { name: /^5\. The Hunt/ }).click();
    for (const b of await map(page).getByRole('button').all()) {
      const box = (await b.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(32);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    }
  });
