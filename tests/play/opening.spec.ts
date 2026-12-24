/** M14: the opening. Seen once, before the first hall, and whenever it is asked for. */
import { type Page, expect, test } from '@playwright/test';

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('annwn.installed.v1', '1')));

const line = (page: Page): ReturnType<Page['locator']> => page.locator('.scene-line');
const cairn = (page: Page): Promise<void> => page.getByRole('button', { name: /^1\. The Cairn/ }).click();
/** What is on the picture now, as a number that changes if it does. */
const picture = (page: Page): Promise<number> => page.locator('.scene-picture').evaluate((c: HTMLCanvasElement) => [...c.toDataURL()].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7));

test('a new player sees it before the first hall, and not again', async ({ page }) => {
  await page.goto('/');
  await cairn(page);
  await expect(page.getByRole('dialog', { name: 'The opening' })).toBeVisible();
  await expect(line(page)).toContainText('Arawn is king there');
  await expect(page.locator('.briefing-card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(line(page)).toContainText('the Hunt');
  await page.locator('.scene-picture').click();
  await expect(line(page)).toContainText('left the keys');
  await page.keyboard.press('Enter');
  await expect(line(page)).toContainText('very quiet');
  await page.keyboard.press('x');
  await expect(line(page)).toContainText('boots on the stair');
  await expect(page.getByRole('button', { name: 'Skip (Esc)' })).toBeHidden();
  await page.getByRole('button', { name: 'Go down' }).click();
  await expect(page.locator('.map')).toContainText('The door is under the third stone');

  await page.reload();
  await cairn(page);
  await expect(page.locator('.map')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'The opening' })).toHaveCount(0);
});

test('one key leaves all of it, and the key does nothing else', async ({ page }) => {
  await page.goto('/');
  await cairn(page);
  await page.locator('.scene').waitFor();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'The opening' })).toHaveCount(0);
  await expect(page.locator('.map')).toBeVisible();
});

test('it is not in the way of a later hall, or of a player who was here before it', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('annwn.campaign.v1', '2'));
  await page.goto('/');
  await cairn(page);
  await expect(page.locator('.map')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'The opening' })).toHaveCount(0);
});

test('the title shows it again, and is still there afterwards', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'The opening' }).click();
  await page.locator('.scene').waitFor();
  for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'The opening' })).toHaveCount(0);
  await expect(page.locator('.title-press')).toBeVisible();
  // Any key still leaves the title, and goes where it did.
  await page.keyboard.press('Enter');
  await expect(page.locator('.map')).toBeVisible();
});

test('it moves, and goes on by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'The opening' }).click();
  const before = await picture(page);
  await expect.poll(() => picture(page)).not.toBe(before);
  await expect(line(page)).toContainText('the Hunt', { timeout: 15_000 });
});

test('under reduced motion each picture is held, and waits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'The opening' }).click();
  for (let i = 0; i < 5; i++) {
    const before = await picture(page);
    await page.waitForTimeout(400);
    expect(await picture(page)).toBe(before);
    await expect(page.locator('.scene-picture')).toHaveAttribute('aria-label', /\w{4,}/);
    await page.keyboard.press('ArrowRight');
  }
  await expect(page.getByRole('dialog', { name: 'The opening' })).toHaveCount(0);
});

test('nothing in it flashes: no picture is much lighter or darker than it was a moment ago more than three times a second', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('button', { name: 'The opening' }).click();
  for (let i = 0; i < 5; i++) {
    const worst = await page.locator('.scene-picture').evaluate(async (c: HTMLCanvasElement) => {
      const ctx = c.getContext('2d')!;
      const light: number[] = [];
      for (const end = performance.now() + 2500; performance.now() < end; ) {
        await new Promise(requestAnimationFrame);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let sum = 0;
        for (let p = 0; p < d.length; p += 4) sum += 0.2126 * d[p]! + 0.7152 * d[p + 1]! + 0.0722 * d[p + 2]!;
        light.push(sum / (d.length / 4) / 255);
      }
      // Turns, from lighter to darker and back, of a twentieth of the whole range or more.
      let turns = 0;
      let from = light[0]!;
      let way = 0;
      for (const l of light) {
        if (Math.abs(l - from) >= 0.05 && Math.sign(l - from) !== way) {
          way = Math.sign(l - from);
          turns++;
        }
        if (Math.sign(l - from) === way) from = l;
      }
      return turns;
    });
    expect(worst).toBeLessThanOrEqual(7);
    await page.keyboard.press('ArrowRight');
  }
});
