import { expect, test, type Page } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, PHONE, button, hall, open } from './lib';

/** M13: a sandbox where the waves do not stop, a hall of the day, and a score. */
async function title(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
  await page.goto('/');
}

/** Lose the hall in play, some way on. */
async function lose(page: Page, wave: number): Promise<void> {
  const d: SaveData = await hall(page);
  Object.assign(d.state, { time: 492, wave, waveActive: true, pendingHeroes: ['knight'], wardUntil: 1e6, nextWaveAt: 1e6, heartHp: 0 });
  await page.evaluate(([k, v]) => {
    localStorage.setItem(k as string, v as string);
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key !== k) set.call(this, key, value);
    };
  }, [AUTO, JSON.stringify(d)]);
  await page.goto('/');
  await page.getByRole('button', { name: /^Continue/ }).click();
}

test('the hall of the day is scored, copied, and remembered under its seed', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.install({ time: new Date('2026-12-23T12:00:00Z') });
  await title(page);
  await button(page, 'Hall of the day').click();
  await expect(page.locator('.briefing-card')).toContainText('The Hall of 23 December 2026');
  await button(page, 'Descend').click();
  await expect(page.locator('.hud')).toContainText('Wave 0');
  await expect(page.locator('.hud')).not.toContainText('Wave 0/');
  await page.clock.runFor(1000);
  await lose(page, 9);
  await page.clock.runFor(1000);
  const card = page.getByRole('dialog', { name: 'They did not stop.' });
  await expect(card).toContainText('1,292 points');
  await expect(card.getByRole('list', { name: 'The best of this seed' })).toContainText('1,292 points, 8 waves, 8 min 12 s, this time');
  await button(page, 'Copy the result').click();
  await expect(card.getByRole('status')).toHaveText('Copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Hall of the day, 23 December 2026\n1,292 points · 8 waves · 8 min 12 s\nSeed 20261223');
  await page.goto('/');
  await page.getByLabel('Sandbox seed').fill('20261223');
  await expect(page.locator('.title-best')).toHaveText('Best so far: 1,292 points, 8 waves, 8 min 12 s.');
  await page.getByLabel('Sandbox seed').fill('5');
  await expect(page.locator('.title-best')).toBeHidden();
});

test('the editor has waves of its own, or ones that do not stop', async ({ page }) => {
  await title(page);
  await button(page, 'Editor').click();
  await page.getByLabel('Waves', { exact: true }).selectOption('Waves of my own');
  await expect(page.locator('.wave-row')).toHaveCount(3);
  await button(page, 'Remove wave 3').click();
  await button(page, 'Remove wave 2').click();
  await page.getByLabel('Wave 1: seconds').fill('30');
  await page.getByLabel('Wave 1: add a mortal').selectOption('Cantref Lord');
  await button(page, 'Validate & play').click();
  await button(page, 'Descend').click();
  await expect(page.locator('.hud')).toContainText('Wave 0/1');
  const d = await hall(page);
  expect(typeof d.level === 'object' && d.level.schedule.waves).toEqual([{ at: 30, gate: 0, heroes: ['knight', 'levy', 'levy', 'lord'] }]);
});

test.describe('on a phone', () => {
  test.use(PHONE);
  test('the widest halls are no wider than the screen', async ({ page }) => {
    for (const level of ['cairn', 'pool', 'hunt-returns']) {
      await open(page, `start=${level}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), level).toBeLessThanOrEqual(412);
    }
  });
});
