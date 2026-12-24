/**
 * The game and the style guide, pixel for pixel. The game runs in ?still
 * mode (seed 1, the sim run to a fixed moment, a fixed clock, no motion);
 * the style guide renders once on a fixed clock.
 */
import { type Page, expect, test } from '@playwright/test';
import { REVIEWED_BY } from '../../src/lang/cy';

/** A fresh profile: the installer has run, nothing else remembered. */
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
});

async function openGame(page: Page, query: string): Promise<void> {
  await page.goto(`/?${query}`);
  await page.locator('canvas.board').waitFor();
  // Not every Chromium build has a hyphenation dictionary, so words are kept whole here.
  await page.addStyleTag({ content: '* { hyphens: manual !important; }' });
  await page.evaluate(() => document.fonts.ready);
  // A few frames, so the board, HUD and manual have drawn the held moment.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
}

const small = {
  phone: { width: 360, height: 800 },
  'phone-landscape': { width: 800, height: 360 },
  tablet: { width: 820, height: 1180 },
  'tablet-landscape': { width: 1180, height: 820 },
};

test.describe('the game', () => {
  test('the whole page at the start of the Cairn', async ({ page }) => {
    await openGame(page, 'start=cairn&still=0');
    await expect(page).toHaveScreenshot('game-start.png', { fullPage: true });
  });

  for (const theme of ['hall', 'contrast', 'hunt']) {
    test(`the board mid-wave, ${theme}`, async ({ page }) => {
      await openGame(page, `start=cairn&still=50&theme=${theme}`);
      await expect(page.locator('.board-wrap')).toHaveScreenshot(`board-wave-${theme}.png`);
      await expect(page.locator('.hud')).toHaveScreenshot(`hud-${theme}.png`);
    });
  }

  for (const [name, viewport] of Object.entries(small)) {
    test(`a ${name}, at 2x`, async ({ browser }) => {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
      const page = await context.newPage();
      await openGame(page, 'start=hunt-returns&still=50');
      await expect(page).toHaveScreenshot(`game-${name}.png`);
      await context.close();
    });
  }

  test('the manual laid over the hall, on a phone', async ({ browser }) => {
    const context = await browser.newContext({ viewport: small.phone, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
  });
    const page = await context.newPage();
    await openGame(page, 'start=cairn&still=0');
    await page.getByRole('button', { name: 'Manual', exact: true }).tap();
    await expect(page).toHaveScreenshot('manual-phone.png');
    await context.close();
  });
});

test('Arawn comes home, each picture held', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1000, height: 720 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.home.v1', JSON.stringify({ verdict: 'keeper', marked: true, stolen: 0, came: [{ kind: 'gwyllgi', name: 'Cadno' }, { kind: 'cwn', name: 'Mellt' }], fell: [{ kind: 'cwn', name: 'Taran' }, { kind: 'cwn', name: 'Aned' }] }));
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'Arawn comes home' }).click();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => performance.getEntriesByName(new URL('sprites.png', location.href).href).length > 0);
  for (const name of ['horns', 'heart', 'names', 'verdict']) {
    await expect(page.locator('.scene')).toHaveScreenshot(`home-${name}.png`);
    await page.getByRole('button', { name: /^(Next|Close)$/ }).click();
  }
  await context.close();
});

test('the opening, each picture held', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1000, height: 720 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => localStorage.setItem('annwn.installed.v1', '1'));
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'The opening' }).click();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => performance.getEntriesByName(new URL('sprites.png', location.href).href).length > 0);
  for (const name of ['hall', 'hunt', 'keys', 'quiet', 'stair']) {
    await expect(page.locator('.scene')).toHaveScreenshot(`opening-${name}.png`);
    await page.getByRole('button', { name: /^(Next|Close)$/ }).click();
  }
  await context.close();
});

for (const [name, viewport] of Object.entries({ desktop: { width: 1100, height: 800 }, phone: small.phone, 'phone-landscape': small['phone-landscape'] })) {
  test(`the map between the halls, ${name}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, deviceScaleFactor: name === 'desktop' ? 1 : 2, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      localStorage.setItem('annwn.installed.v1', '1');
      localStorage.setItem('annwn.campaign.v1', '3');
    });
    const page = await context.newPage();
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => performance.getEntriesByName(new URL('sprites.png', location.href).href).length > 0);
    await page.getByRole('button', { name: /^4\. The Fair Court/ }).click();
    await page.locator('.map').waitFor();
    await expect(page.locator('.map')).toHaveScreenshot(`map-${name}.png`);
    await context.close();
  });
}

/** English again, a quarter longer and with every hat on; and Welsh itself, once there is some to show. */
test.describe('in another language', () => {
  for (const lang of ['long', ...(REVIEWED_BY ? ['cy'] : [])]) {
    test(`the title, the hall and a phone, ${lang}`, async ({ page }) => {
      await page.goto(`/?lang=${lang}`);
      await page.locator('.title input[type=number]').fill('1'); // otherwise it is any number
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.title').first()).toHaveScreenshot(`title-${lang}.png`);
      await openGame(page, `start=cairn&still=50&lang=${lang}`);
      await expect(page).toHaveScreenshot(`game-${lang}.png`, { fullPage: true });
      await page.setViewportSize(small.phone);
      await openGame(page, `start=cairn&still=50&lang=${lang}`);
      await expect(page).toHaveScreenshot(`game-phone-${lang}.png`);
    });
  }
});

test.describe('the style guide', () => {
  const sections = ['colour', 'type', 'buttons', 'hud', 'manual', 'scene', 'figures', 'tiles', 'pixels'];
  for (const theme of ['hall', 'contrast', 'hunt']) {
    test(`every section, ${theme}`, async ({ page }) => {
      await page.goto(`/styleguide.html?theme=${theme}`);
      await page.locator('body[data-ready]').waitFor();
      const which = theme === 'hall' ? sections : ['colour', 'buttons', 'scene'];
      for (const id of which) await expect(page.locator(`#${id}`)).toHaveScreenshot(`styleguide-${theme}-${id}.png`);
    });
  }
});
