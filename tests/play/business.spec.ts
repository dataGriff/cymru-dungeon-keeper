/** M10, mortals with business of their own: the wave preview says what each is after, and the briefing introduces them. */
import { expect, test } from '@playwright/test';
import { open, stage, tilePoint } from './lib';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
});

test('the wave preview shows who is coming, how many, and what each is after', async ({ page }) => {
  await open(page, 'start=hunt-returns');
  const preview = page.locator('.hud-preview');
  await expect(preview).toHaveAttribute('aria-label', 'Next wave: 2 Mortal Knight, after the Heart; 3 Cwrw-drunk Levy, after the Heart');
  await expect(preview.locator('.hud-comer')).toHaveCount(2);
  await expect(preview.locator('.hud-comer').first()).toContainText('×2');
  await expect(preview.locator('.hud-comer').first().locator('canvas')).toHaveCount(2);
});

test('among four gilded beasts, only the one that leaves footprints is Gwydion, and the tooltip says so too', async ({ page }) => {
  await stage(page, [['gwydion', 3, 10, { image: 3 }], ['gwydion', 5, 7]], (s) => {
    s.pages.gwydion = 'studied';
  });
  const board = page.locator('canvas.board');
  await board.hover({ position: await tilePoint(page, 3, 10) });
  await expect(page.locator('.tooltip')).toHaveText('A beast bridled in gold · leaves no footprints');
  await board.hover({ position: await tilePoint(page, 5, 7) });
  await expect(page.locator('.tooltip')).toHaveText('A beast bridled in gold · leaves footprints');
  await page.getByRole('tab', { name: 'Gwydion fab Dôn' }).click();
  await expect(page.locator('.manual-story')).toContainText('the footprints are ours');
  await page.getByRole('tab', { name: 'Mortal Knight' }).click();
  await expect(page.locator('.manual-story')).toBeHidden();
});
