import { expect, test } from '@playwright/test';
import { hall, stage } from './lib';

/** M12: the next wave is called down from the HUD, by pointer or by Y, and pays for the time it saves. */
test('the next wave can be called early, once, and says what it pays', async ({ page }) => {
  await stage(page, [['coblyn', 2, 9]], (s) => {
    s.time = 10;
    s.wave = 0;
    s.gold = 50;
    s.waveActive = false;
    s.nextWaveAt = 60;
  });
  const call = page.locator('.hud-call');
  await expect(call).toHaveText(/Call them now \+2\dg/);
  await expect(call).toBeEnabled();
  await call.click();
  await page.keyboard.press('Space'); // the hall was stopped
  await expect(call).toBeHidden();
  await expect(page.locator('.hud-status')).toContainText('Mortals in the hall');
  await expect(page.locator('.log')).toContainText('Arawn pays');
  expect((await hall(page)).state.wave).toBe(1);
});

test('not in the breath after a wave, and Y does the same as the button', async ({ page }) => {
  await stage(page, [['coblyn', 2, 9]], (s) => {
    s.time = 50;
    s.wave = 1;
    s.waveActive = false;
    s.graceUntil = 53;
    s.nextWaveAt = 95;
  });
  const call = page.locator('.hud-call');
  await expect(call).toHaveText('A breath first');
  await expect(call).toBeDisabled();
  await page.keyboard.press('y');
  await page.keyboard.press('Space');
  await expect(page.locator('.hud-status')).toContainText('Next wave');
  await expect(call).toBeEnabled({ timeout: 8000 });
  await page.keyboard.press('y');
  await expect(page.locator('.hud-status')).toContainText('Mortals in the hall');
});
