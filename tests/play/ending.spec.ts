import { expect, test, type Page } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, PHONE, button, hall, open, turns } from './lib';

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
  // He comes home first, and then there is the account of it.
  await page.getByRole('dialog', { name: 'Arawn comes home' }).waitFor();
  await page.keyboard.press('Escape');
  const card = page.getByRole('dialog', { name: 'Arawn is home.' });
  await expect(card).toContainText('The keeper of Annwn');
  await expect(card).toContainText('one blow, and no more');
  await expect(card).toContainText('Gold earned812');
  await expect(card.getByRole('list', { name: 'Creatures lost' })).toContainText('Mellt the Cŵn Annwn, slain');
  await expect(button(page, 'Back to the title')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.title-press')).toBeVisible();
});

const HOME = JSON.stringify({ verdict: 'keeper', marked: true, stolen: 0, came: [{ kind: 'cwn', name: 'Mellt' }], fell: [{ kind: 'cwn', name: 'Taran' }] });
const line = (page: Page): ReturnType<Page['locator']> => page.locator('.scene-line');

test('Arawn comes home to what happened, and it can be seen again from the title', async ({ page }) => {
  await end(page, 'hunt-returns', (s) => {
    const mellt = s.entities.find((e) => e.kind === 'cwn') ?? Object.assign(s.entities.find((e) => e.kind === 'coblyn')!, { kind: 'cwn' });
    Object.assign(mellt, { name: 'Mellt', xp: 200 });
    Object.assign(s, { time: 291, hunt: true, wave: 5, heartHp: 90, brought: [{ kind: 'cwn', name: 'Mellt', xp: 150 }] });
    Object.assign(s.book, { gone: ['Taran', 'Aned'].map((name, id) => ({ id: 900 + id, name, kind: 'cwn', how: 'slain' })), stolen: 40, king: true });
  });
  const told = async (last: string): Promise<void> => {
    await expect(line(page)).toContainText('horns on the stair');
    await button(page, 'Next').click();
    await expect(line(page)).toContainText('hardly marked');
    await expect(line(page)).toContainText('He asks where 40 gold has gone');
    await button(page, 'Next').click();
    await expect(line(page)).toContainText('Mellt the Cŵn Annwn came down the last stair with you');
    await expect(line(page)).toContainText('by name: Taran, Aned.');
    await button(page, 'Next').click();
    await expect(line(page)).toContainText('He leaves you the keys');
    await expect(page.locator('.scene-picture')).toHaveAttribute('aria-label', /come over to your lantern/);
    await button(page, last).click();
  };
  await told('The account');
  await expect(page.getByRole('dialog', { name: 'Arawn is home.' })).toContainText('The keeper of Annwn');
  await button(page, 'Back to the title').click();
  await button(page, 'Arawn comes home').click();
  await told('Close');
  await expect(page.locator('.title-press')).toBeVisible();
});

test('nothing in either scene flashes', async ({ page }) => {
  const calm = async (shots: number): Promise<void> => {
    for (let i = 0; i < shots; i++) {
      expect(await turns(page)).toBeLessThanOrEqual(7);
      await page.keyboard.press('ArrowRight');
    }
  };
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await end(page, 'hunt-returns', (s) => Object.assign(s, { heartHp: 0 }));
  await calm(2);
  await page.evaluate((h) => localStorage.setItem('annwn.home.v1', h), HOME);
  await page.goto('/');
  await button(page, 'Arawn comes home').click();
  await calm(4);
});

test('the title does not offer an ending nobody has come to', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('annwn.campaign.v1', '4'));
  await page.goto('/');
  await expect(button(page, 'The opening')).toBeVisible();
  await expect(button(page, 'Arawn comes home')).toHaveCount(0);
});

test('a last hall that is lost has its own scene, once, and then the account and another try', async ({ page }) => {
  await end(page, 'hunt-returns', (s) => {
    Object.assign(s, { heartHp: 0, wave: 2 });
  });
  await expect(line(page)).toContainText('a hall with no light in it');
  await page.keyboard.press('Enter');
  await expect(line(page)).toContainText('It has been out before');
  await page.keyboard.press('Enter');
  await expect(page.locator('.overlay--end')).toBeVisible();
  await button(page, 'Take up the keys again').click();
  await expect(page.locator('.overlay--end')).toBeHidden();
  await expect(page.locator('.hud-status')).toContainText('Next wave');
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
