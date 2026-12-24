import { expect, test, type Page } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, PHONE, button, hall, open } from './lib';

/** M12: every hall ends in its own words, with an account of itself. */
async function end(page: Page, level: string, edit: (s: SaveData['state']) => void): Promise<void> {
  await open(page, `start=${level}`);
  const d = await hall(page);
  edit(d.state);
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
}

test('the campaign ends with a verdict and an account, and goes back to the title', async ({ page }) => {
  await end(page, 'hunt-returns', (s) => {
    Object.assign(s, { time: 291, hunt: true, wave: 5, slain: 31, fled: 9, heartHp: 90 });
    Object.assign(s.book, { gone: [{ id: 1, name: 'Mellt', kind: 'cwn', how: 'slain' }], earned: 812, king: true });
  });
  const card = page.getByRole('dialog', { name: 'Arawn is home.' });
  await expect(card).toContainText('The keeper of Annwn');
  await expect(card).toContainText('one blow, and no more');
  await expect(card).toContainText('Gold earned812');
  await expect(card.getByRole('list', { name: 'Creatures lost' })).toContainText('Mellt the Cŵn Annwn, slain');
  await expect(button(page, 'Back to the title')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.title-press')).toBeVisible();
});

test.describe('on a phone', () => {
  test.use(PHONE);
  test('a defeat says what went wrong and what to try, from the top, and can be tried again', async ({ page }) => {
    await end(page, 'seam', (s) => {
      Object.assign(s, { heartHp: 0, wave: 2, gold: 10 });
      Object.assign(s.book, { most: 5, stolen: 90 });
    });
    const card = page.getByRole('dialog', { name: 'The lamps go out.' });
    await expect(card.locator('.overlay-title')).toBeInViewport();
    await expect(card).toContainText('90 gold went up the stair');
    await expect(card).toContainText('Put a door on the way to the Treasury');
    const box = (await card.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(412);
    await button(page, 'Take up the keys again').click();
    await expect(card).toBeHidden();
    await expect(page.locator('.hud-status')).toContainText('Next wave');
  });
});
