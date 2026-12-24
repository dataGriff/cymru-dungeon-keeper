import { expect, test } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, PHONE, button, hall, open } from './lib';

/** M12: what a hall is asked for besides being kept. */
test('tasks are given at the briefing, followed in play, reported, and remembered on the level select', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
  await page.goto('/');
  await page.getByRole('button', { name: /^1\. The Cairn/ }).click();
  await button(page, 'Make ready').click();
  const brief = page.locator('.briefing-card');
  await expect(brief.locator('.task')).toHaveCount(3);
  await expect(brief).toContainText('The Heart is never struck.');
  await button(page, 'Descend').click();
  const menu = page.locator('.tasks-menu');
  await expect(menu.locator('summary')).toHaveText('Tasks 2/3');
  await menu.locator('summary').click();
  await expect(menu.locator('.task').nth(2)).toContainText('Not yet');

  // The end of the same hall, with a creature lost on the way.
  const d: SaveData = await hall(page);
  Object.assign(d.state, { time: 200, wave: 3, waveActive: false, lesson: null });
  d.state.entities = d.state.entities.filter((e) => e.kind === 'coblyn');
  Object.assign(d.state.book, { called: 2, gone: [{ id: 1, name: 'Mellt', kind: 'cwn', how: 'slain' }] });
  await page.evaluate(([k, v]) => {
    localStorage.setItem(k as string, v as string);
    localStorage.setItem('annwn.tasks.v1', JSON.stringify({ 1: ['vault', 'bare'] }));
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key !== k) set.call(this, key, value);
    };
  }, [AUTO, JSON.stringify(d)]);
  await page.goto('/');
  await page.getByRole('button', { name: /^Continue/ }).click();
  const card = page.getByRole('dialog', { name: 'The hall stands.' });
  await expect(card.locator('.task--done')).toHaveCount(2);
  await expect(card.locator('.task--lost')).toContainText('No creature of the hall is lost.');
  await expect(card).toContainText('You are Steward of the Lower Hall.');
  await page.goto('/');
  await expect(page.locator('.title-rank')).toHaveText('Steward of the Lower Hall');
  await expect(page.getByRole('button', { name: /^1\. The Cairn.*2 of 3 tasks done/ })).toBeVisible();
});

test('six tasks put the light of the Hunt among the themes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('annwn.tasks.v1', JSON.stringify({ 0: ['heart-100', 'losses-0', 'called-2'], 1: ['vault', 'hoard-100', 'bare'] })));
  await open(page, 'start=cairn');
  await page.getByText('Settings', { exact: true }).click();
  await page.getByLabel('Theme').selectOption('hunt');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'hunt');
});

test('the editor asks for them too', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
  await page.goto('/');
  await button(page, 'Editor').click();
  await page.getByLabel('Task 1').selectOption({ label: 'Nobody gets a hand into the Treasury.' });
  await button(page, 'Validate & play').click();
  await expect(page.locator('.briefing-card .task')).toHaveText('Nobody gets a hand into the Treasury.');
});

test.describe('on a phone', () => {
  test.use(PHONE);
  test('every desk menu opens on the screen', async ({ page }) => {
    await open(page, 'start=pool');
    for (const menu of await page.locator('.desk-menu').all()) {
      await menu.locator('summary').click();
      const box = (await menu.locator('.desk-panel').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(412);
    }
  });
});
