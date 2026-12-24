/**
 * Playing the built game through the browser, for the things that cost
 * players gold or progress: touch gestures, the restart dialog, saves,
 * sound settings and keyboard-only play. State is read from the autosave,
 * which the page writes when it is hidden.
 */
import { readFileSync } from 'node:fs';
import { type Page, expect, test } from '@playwright/test';
import type { SaveData } from '../../src/sim/save';
import { AUTO, PHONE, SLOT1, button, finger, hall, open, openHallMenu, plant, slot, tilePoint } from './lib';

const PROGRESS = 'annwn.campaign.v1';
const Tile = { Floor: 2 };

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
});

const wait = async (page: Page): Promise<number> => Number(/(\d+)s/.exec(await page.locator('.hud-status').innerText())?.[1]);

test.describe('touch', () => {
  test.use(PHONE);

  const gold = (page: Page): Promise<string> => page.locator('.hud-text').first().innerText();

  test('with a room tool: a long press on floor does nothing, a tap builds, a long press then sells', async ({ page, context }) => {
    await open(page);
    await page.keyboard.press('l');
    const f = await finger(page, context);
    await f.down(5, 10);
    await page.waitForTimeout(700);
    expect(await gold(page)).toBe('150');
    await f.up();
    expect(await gold(page)).toBe('150');
    await f.down(5, 10);
    await f.up();
    await expect(page.locator('.hud-text').first()).toHaveText('135');
    await f.down(5, 10);
    await page.waitForTimeout(700);
    await f.up();
    await expect(page.locator('.hud-text').first()).toHaveText('142');
    expect((await hall(page)).state.grid.tiles[10 * 24 + 5]).toBe(Tile.Floor);
  });

  test('with a room tool: a drag builds from the tile it started on', async ({ page, context }) => {
    await open(page);
    await page.keyboard.press('l');
    const f = await finger(page, context);
    await f.down(3, 10);
    for (const x of [3.5, 4, 4.5, 5]) await f.move(x, 10);
    await f.up();
    await expect(page.locator('.hud-text').first()).toHaveText('105');
  });

  test('with Dig: a tap marks, a long press unmarks, a drag marks a line', async ({ page, context }) => {
    await open(page);
    const f = await finger(page, context);
    const marked = async (): Promise<number[]> => (await hall(page)).state.grid.marked.flatMap((m, i) => (m ? [i] : []));
    // Far from the Coblynau, so nothing is dug while we look.
    await f.down(12, 2);
    await f.up();
    expect(await marked()).toEqual([2 * 24 + 12]);
    await f.down(12, 2);
    await page.waitForTimeout(700);
    await f.up();
    expect(await marked()).toEqual([]);
    await f.down(12, 2);
    for (const x of [12.5, 13, 13.5, 14]) await f.move(x, 2);
    await f.up();
    expect(await marked()).toEqual([60, 61, 62]);
  });
});

test.describe('the restart dialog', () => {
  for (const [how, leave] of [
    ['Keep going', (page: Page) => button(page, 'Keep going').click()],
    ['Escape', (page: Page) => page.keyboard.press('Escape')],
  ] as const) {
    test(`holds the hall, and ${how} sets it running again`, async ({ page }) => {
      await open(page);
      await page.keyboard.press('r');
      const before = await wait(page);
      await page.waitForTimeout(1600);
      expect(await wait(page)).toBe(before);
      await leave(page);
      await expect(page.locator('.overlay')).toBeHidden();
      await expect.poll(() => wait(page)).toBeLessThan(before);
    });

    test(`from a paused hall, ${how} goes back to the pause`, async ({ page }) => {
      await open(page);
      await page.keyboard.press('Space');
      await page.keyboard.press('r');
      await expect(page.locator('.overlay-title')).toHaveText('Give up the keys?');
      await leave(page);
      await expect(page.locator('.overlay-title')).toHaveText('The hall holds its breath.');
      const before = await wait(page);
      await page.waitForTimeout(1300);
      expect(await wait(page)).toBe(before);
    });
  }
});

test.describe('saves', () => {
  test('three slots: save, load and delete, asking before anything is lost', async ({ page }) => {
    await open(page);
    await openHallMenu(page);
    const two = slot(page, 'Slot 2');
    await expect(two).toContainText('empty');
    await two.getByRole('button', { name: 'Save' }).click();
    await expect(two).toContainText('The Cairn · wave 0 of 3 · 0:');
    // Saving over it asks first.
    await two.getByRole('button', { name: 'Save' }).click();
    await expect(two.getByRole('button', { name: 'Sure?' })).toBeVisible();
    await expect(page.locator('.save-note')).toHaveText('Press again to save over Slot 2.');
    // Going elsewhere takes the question back.
    await two.getByRole('button', { name: 'Load' }).focus();
    await expect(two.getByRole('button', { name: 'Save' })).toBeVisible();
    await expect(page.locator('.save-note')).toHaveText('');
    // Loading leaves the hall in play, so it asks too; pausing first shows the pause is cleared.
    await two.getByRole('button', { name: 'Load' }).click();
    await two.getByRole('button', { name: 'Sure?' }).click();
    await expect(page.locator('.save-note')).toHaveText('Loaded The Cairn.');
    await two.getByRole('button', { name: 'Delete' }).click();
    await expect(two).toContainText('The Cairn');
    await two.getByRole('button', { name: 'Sure?' }).click();
    await expect(two).toContainText('empty');
    await expect(two.getByRole('button', { name: 'Load' })).toBeDisabled();
  });

  test('a load clears the pause, button and all', async ({ page }) => {
    await open(page);
    await openHallMenu(page);
    await slot(page, 'Slot 1').getByRole('button', { name: 'Save' }).click();
    await page.keyboard.press('p'); // leave the button, so Space pauses rather than presses
    await page.locator('canvas.board').focus();
    await page.keyboard.press('Space');
    await expect(button(page, 'Resume, key Space')).toBeVisible();
    await slot(page, 'Slot 1').getByRole('button', { name: 'Load' }).click();
    await slot(page, 'Slot 1').getByRole('button', { name: 'Sure?' }).click();
    await expect(button(page, 'Pause, key Space')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.overlay')).toBeHidden();
  });

  test('winning a loaded level credits that level, not the one it was loaded from', async ({ page }) => {
    await open(page, 'start=seam');
    // The Seam with every wave come and gone: won on the next tick.
    await plant(page, SLOT1, (d) => (d.state.wave = 3));
    await open(page, 'start=cairn');
    await openHallMenu(page);
    await slot(page, 'Slot 1').getByRole('button', { name: 'Load' }).click();
    const sure = slot(page, 'Slot 1').getByRole('button', { name: 'Sure?' });
    if (await sure.isVisible()) await sure.click();
    await expect(button(page, 'Next: The Pool')).toBeVisible();
    expect(await page.evaluate((k) => localStorage.getItem(k), PROGRESS)).toBe('2');
  });

  test('winning a loaded hall that is not a campaign level changes no progress', async ({ page }) => {
    await open(page);
    // The Cairn's map as an editor would save it: the whole level, borrowed id and all.
    await plant(page, SLOT1, (d) => {
      d.level = { id: 'cairn', name: 'My Cairn', briefing: 'x', lesson: 'x', width: 24, height: 16, rows: [], startGold: 0, goldFraction: 0, allowed: [], schedule: { name: 'x', waves: [] }, win: { kind: 'waves' } };
      d.level.rows = Array.from({ length: 16 }, (_, y) => (y === 8 ? `P.H${'.'.repeat(20)}G` : '#'.repeat(24)));
    });
    await page.goto('/');
    await page.getByRole('button', { name: /^1\. My Cairn/ }).click();
    await expect(page.locator('.overlay-title')).toHaveText('The hall stands.');
    await expect(page.getByRole('button', { name: /^Next:/ })).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), PROGRESS)).toBeNull();
  });

  test('a save from before autosave is still in slot 1', async ({ page }) => {
    const old = readFileSync('src/sim/fixtures/save-v1.json', 'utf8');
    await page.goto('/');
    await page.evaluate(([k, v]) => localStorage.setItem(k as string, v as string), [SLOT1, old]);
    await page.reload();
    await page.getByRole('button', { name: /^1\. The Cairn · wave 1 of 3 · 0:49/ }).click();
    await expect(page.locator('.hud')).toContainText('Wave 1/3');
  });

  test('back to the title from the pause saves first, and any key continues', async ({ page }) => {
    await open(page);
    await page.keyboard.press('l');
    await page.locator('canvas.board').click({ position: await tilePoint(page, 5, 10) });
    await page.keyboard.press('Space');
    await button(page, 'Back to the title').click();
    await expect(page.locator('.title-press')).toHaveText('Press any key · continue The Cairn, wave 0 of 3');
    expect(new URL(page.url()).search).toBe('');
    await page.keyboard.press('x');
    await expect(page.locator('.title')).toHaveCount(0);
    await expect(page.locator('.hud-text').first()).toHaveText('135');
  });

  test('if the browser will not save, leaving asks again rather than losing the hall', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new Error('full');
      };
    });
    await page.keyboard.press('Space');
    await button(page, 'Back to the title').click();
    await button(page, 'Could not save. Leave anyway?').click();
    await expect(page.locator('.title')).toBeVisible();
  });

  test('a cleared wave is kept; a hall that is over is not', async ({ page }) => {
    await open(page);
    // Wave 1 is announced and its last mortal is gone: cleared on the next tick.
    await plant(page, SLOT1, (d) => {
      d.state.wave = 1;
      d.state.waveActive = true;
      d.state.nextWaveAt = 95;
      d.state.time = 60;
    });
    await page.evaluate((k) => localStorage.removeItem(k), AUTO);
    await openHallMenu(page);
    const one = slot(page, 'Slot 1');
    await one.getByRole('button', { name: 'Load' }).click();
    await one.getByRole('button', { name: 'Sure?' }).click();
    await expect.poll(() => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? 'null') as SaveData | null)?.state.wave, AUTO)).toBe(1);
    // The same hall with its Heart gone: lost, and there is nothing left to continue.
    await plant(page, SLOT1, (d) => (d.state.heartHp = 0));
    await one.getByRole('button', { name: 'Load' }).click();
    await one.getByRole('button', { name: 'Sure?' }).click();
    await expect(page.locator('.overlay-title')).toHaveText('The Heart is struck.');
    expect(await page.evaluate((k) => localStorage.getItem(k), AUTO)).toBeNull();
  });
});

test('the mixer and the sound switch are remembered; sound waits for a click', async ({ page }) => {
  await open(page);
  await page.locator('summary', { hasText: 'Mixer' }).click();
  await page.getByLabel('Master volume').fill('0.25');
  await page.getByLabel('Music volume').fill('0.1');
  await page.locator('[data-sound]').click();
  await open(page);
  await expect(page.getByLabel('Master volume')).toHaveValue('0.25');
  await expect(page.getByLabel('Music volume')).toHaveValue('0.1');
  await expect(page.locator('[data-sound]')).toHaveAttribute('aria-label', 'Sound: off');
  await page.locator('.masthead').click();
  await expect(page.locator('[data-sound]')).toHaveAttribute('aria-label', 'Sound: on');
  // The Sound button as the first click turns it on once, not on and off again.
  await open(page);
  await page.locator('[data-sound]').click();
  await expect(page.locator('[data-sound]')).toHaveAttribute('aria-label', 'Sound: on');
  await page.locator('[data-sound]').click();
  await open(page);
  await page.locator('.masthead').click();
  await expect(page.locator('[data-sound]')).toHaveAttribute('aria-label', 'Sound: off');
});

test('the sound can be started from the title, where the theme is, and is still on in the hall', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
  await page.goto('/');
  const title = page.getByRole('dialog', { name: 'Title screen' });
  await title.getByRole('button', { name: 'Sound: off' }).click();
  await expect(title.getByRole('button', { name: 'Sound: on' })).toBeVisible();
  await expect(page.locator('.title-press')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.title')).toHaveCount(0);
  await expect(page.locator('[data-sound]')).toHaveAttribute('aria-label', 'Sound: on');
});

test('a trap says what it is, and that a room cannot go over it', async ({ page }) => {
  await open(page);
  const at = await tilePoint(page, 5, 10);
  await page.keyboard.press('i');
  await page.locator('canvas.board').click({ position: at });
  await expect(page.locator('.hud-text').first()).toHaveText('135');
  await page.keyboard.press('l');
  await page.locator('canvas.board').click({ position: at });
  await page.mouse.move(0, 0);
  await page.locator('canvas.board').hover({ position: at });
  await expect(page.locator('.tooltip')).toHaveText(/^Floor · Pit, (planned|armed) · a room cannot go over it$|^Coblyn/);
  await expect(page.locator('.hud-text').first()).toHaveText('135');
});
