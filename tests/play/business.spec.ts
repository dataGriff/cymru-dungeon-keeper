/** M10, mortals with business of their own: the wave preview says what each is after, and the briefing introduces them. */
import { expect, test } from '@playwright/test';
import { open } from './lib';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('annwn.installed.v1', '1'));
});

test('the wave preview shows who is coming, how many, and what each is after', async ({ page }) => {
  await open(page, 'start=hunt-returns');
  const preview = page.locator('.hud-preview');
  await expect(preview).toHaveAttribute('aria-label', 'Next wave: 2 Mortal Knight, after the Heart; 3 Cwrw-drunk Levy, after the Heart');
  await expect(preview.locator('.hud-comer')).toHaveCount(2);
  await expect(preview.locator('.hud-comer').first()).toContainText('×2');
  await expect(preview.locator('.hud-comer').first().locator('canvas')).toHaveCount(2);
});
