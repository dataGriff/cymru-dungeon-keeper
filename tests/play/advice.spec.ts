import { expect, test } from '@playwright/test';
import { stage } from './lib';

/** M12: a hall that has spent itself into a corner is told so over the board, and the words change when it is mended. */
test('a hall with no vault and no gold for one is told what to do about it', async ({ page }) => {
  await stage(page, [['coblyn', 2, 9]], (s) => {
    s.time = 20;
    s.gold = s.purse = 15;
    s.waveActive = false;
    s.nextWaveAt = 60;
  });
  const notice = page.locator('.notice');
  await expect(notice).toBeVisible();
  await expect(notice).toContainText('Gold wants a vault');
  await expect(notice.getByRole('status')).toContainText('Gold wants a vault');
  // Arawn pays for the time saved, and that is enough for a Treasury.
  await page.keyboard.press('y');
  await expect(notice).not.toContainText('Gold wants a vault');
  await expect(notice).toContainText('nobody to fight for this hall'); // which is the next thing wrong
});
