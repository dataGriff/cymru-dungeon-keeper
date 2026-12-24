import { expect, test } from '@playwright/test';
import { button, hall } from './lib';

/** M12: how hard it is, chosen at the briefing, changed between halls, and remembered. */
test('the sort of year is chosen at the briefing, says what it does, and is remembered by hall', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
    if (!localStorage.getItem('annwn.campaign.v1')) localStorage.setItem('annwn.campaign.v1', '2');
  });
  await page.goto('/');
  // Halls kept before there were years were kept in common ones.
  await expect(page.getByRole('button', { name: /^2\. The Seam.*Kept in a common year/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^3\. The Pool/ })).not.toContainText('Kept');
  await page.getByRole('button', { name: /^2\. The Seam/ }).click();
  await button(page, 'Make ready').click();
  await expect(page.getByRole('radio', { name: 'A common year' })).toBeChecked();
  await expect(page.locator('.briefing-year-text')).toContainText('Start with 90 gold');
  await page.getByRole('radio', { name: 'A bad year' }).focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.briefing-year-text')).toContainText('Start with 80 gold. 12 seconds of peace');
  await button(page, 'Descend').click();
  await expect(page.locator('.hud')).toContainText('The Seam, a bad year');
  expect((await hall(page)).state).toMatchObject({ year: 'bad', gold: 80 });

  // Keep the hall, and go on to the next in another sort of year.
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('annwn.autosave.v1')!);
    Object.assign(d.state, { wave: 3, waveActive: true, pendingHeroes: [], nextWaveAt: null, time: 200, entities: d.state.entities });
    localStorage.setItem('annwn.autosave.v1', JSON.stringify(d));
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k !== 'annwn.autosave.v1') set.call(this, k, v);
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: /^Continue/ }).click();
  await page.getByRole('button', { name: 'Next: The Pool' }).click();
  await button(page, 'Make ready').click();
  await expect(page.getByRole('radio', { name: 'A bad year' })).toBeChecked();
  await page.getByRole('radio', { name: 'A quiet year' }).check();
  await button(page, 'Descend').click();
  await expect(page.locator('.hud')).toContainText('The Pool, a quiet year');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => undefined;
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^2\. The Seam.*Kept in a common year, a bad year/ })).toBeVisible();
});
