/** M10, creatures with names and ranks: in the tooltip, on their page, and on the way to the next level. */
import { expect, test } from '@playwright/test';
import { AUTO, hall, open, plant, stage, tilePoint } from './lib';

const ROSTER = 'annwn.veterans.v1';

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
});

test('a creature is shown by name and rank, in the tooltip and on its page', async ({ page }) => {
  await open(page);
  const names = (await hall(page)).state.entities.map((e) => e.name);
  expect(names.every((n) => n.length > 1)).toBe(true);
  await expect(page.locator('.manual-roll').first()).toHaveText(`In the hall. ${names.join(' · ')}`);
  await page.keyboard.press('c');
  await expect(page.locator('.tooltip')).toContainText(`${names[0]} the Coblyn · 12/12`);
});

test('the Sparring Floor is painted with A, and says what it is', async ({ page }) => {
  await stage(page, []);
  await page.keyboard.press('a');
  await page.locator('canvas.board').click({ position: await tilePoint(page, 5, 9) });
  await page.locator('canvas.board').hover({ position: await tilePoint(page, 5.2, 9) });
  await expect(page.locator('.tooltip')).toHaveText('Sparring Floor · region of 1');
  await expect(page.locator('.hud-text').first()).toHaveText('140');
});

test('after a win, two veterans chosen in the briefing arrive in the next level, and again after a restart', async ({ page }) => {
  await open(page);
  // A Cairn about to be won: every wave come and gone, and three creatures with something to show for it.
  await plant(page, 'test.won', (d) => {
    const like = d.state.entities[0]!;
    const cwn = (id: number, name: string, xp: number): typeof like => ({ ...like, id, kind: 'cwn', name, xp, hp: 34, maxHp: 34 });
    d.state.entities.push(cwn(801, 'Drudwyn', 160), cwn(802, 'Aned', 75), cwn(803, 'Glas', 30), cwn(804, 'Eira', 0));
    d.state.wave = 3;
    d.state.time = 200;
    d.state.nextWaveAt = null as unknown as number;
  });
  await page.evaluate((key) => {
    localStorage.setItem(key, localStorage.getItem('test.won')!);
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k !== key) set.call(this, k, v);
    };
  }, AUTO);
  await page.goto('/');
  await page.locator('.title').waitFor();
  await page.keyboard.press('x');
  await page.getByRole('button', { name: /^Next: The Seam/ }).click();
  await page.getByRole('button', { name: 'Make ready' }).click();

  const box = (name: string): ReturnType<typeof page.getByRole> => page.getByRole('checkbox', { name });
  await expect(page.getByRole('checkbox')).toHaveCount(3); // Eira has no rank
  await expect(box('Drudwyn the Cŵn Annwn, Veteran')).toBeChecked();
  await expect(box('Aned the Cŵn Annwn, Proven')).toBeChecked();
  await expect(box('Glas the Cŵn Annwn, Blooded')).toBeDisabled();
  await box('Aned the Cŵn Annwn, Proven').focus();
  await page.keyboard.press('Space');
  await expect(box('Aned the Cŵn Annwn, Proven')).not.toBeChecked();
  await box('Glas the Cŵn Annwn, Blooded').check();
  await expect(box('Aned the Cŵn Annwn, Proven')).toBeDisabled();
  await page.keyboard.press('Enter');

  const came = async (): Promise<string[]> => {
    const { level, state } = await hall(page);
    return [String(level), ...state.entities.filter((e) => e.kind === 'cwn').map((e) => `${e.name} ${e.xp}`)];
  };
  await expect(page.locator('.hud')).toContainText('The Seam');
  await page.waitForTimeout(100);
  expect(await came()).toEqual(['seam', 'Drudwyn 160', 'Glas 30']);
  await page.keyboard.press('r');
  await page.getByRole('button', { name: /Give up|Start again|Restart/ }).last().click();
  await page.waitForTimeout(100);
  expect(await came()).toEqual(['seam', 'Drudwyn 160', 'Glas 30']);
});

test('a spoiled roster does not stop a level from starting', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => {
    localStorage.setItem('annwn.campaign.v1', '1');
    localStorage.setItem(key, '{"1":[{"kind":"toString","name":"x","xp":99},7,null]}');
  }, ROSTER);
  await page.reload();
  await page.locator('.title').getByRole('button', { name: /The Seam/ }).first().click();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Make ready' }).click();
  await page.getByRole('button', { name: 'Descend' }).click();
  await expect(page.locator('.hud')).toContainText('The Seam');
});
