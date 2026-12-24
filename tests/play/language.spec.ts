/**
 * M13: every word can be changed. `long` is English with a circumflex on
 * every vowel of a word of four letters or more, and a quarter as long
 * again: a plain word on the page is one the language files do not have, and
 * a word cut off is one Welsh might not fit either.
 */
import { type Page, expect, test } from '@playwright/test';
import { NAMES } from '../../src/data/veterans';

/** Names, and what is only ever a name. */
const NAMED = new Set([...Object.values(NAMES).flat(), 'English', 'Cymraeg']);

/** Whatever on the page has a whole English word in it. */
const english = (page: Page, all = false): Promise<string[]> =>
  page.evaluate(([named, all]) => {
    const plain = (text: string): boolean => (text.match(/[\p{L}]{4,}/gu) ?? []).some((w) => /[aeiouwy]/.test(w) && !/[âêîôûŵŷ]/.test(w) && !(named as string[]).includes(w));
    const found = new Set<string>();
    const look = (what: string | null | undefined): void => {
      if (what && plain(what)) found.add(what.trim());
    };
    for (const e of document.body.querySelectorAll<HTMLElement>('*')) {
      if (e.closest('script, style, .profiler') || (!all && !e.checkVisibility())) continue;
      for (const a of ['title', 'aria-label', 'alt', 'placeholder']) look(e.getAttribute(a));
      for (const n of e.childNodes) if (n.nodeType === Node.TEXT_NODE) look(n.nodeValue);
    }
    return [...found];
  }, [[...NAMED], all] as const);

/** Whatever has words in it that run out past it, or past the side of the page. */
const cutOff = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const out: string[] = [];
    /** Clipped to nothing, itself or by what it is in: only a screen reader has it, on a phone. */
    const hidden = (e: Element | null): boolean => e !== null && (getComputedStyle(e).clipPath !== 'none' || hidden(e.parentElement));
    for (const e of document.body.querySelectorAll<HTMLElement>('button, summary, label, legend, h1, h2, h3, p, dt, dd, li, .hud-item, .tool-label, .tool-group-name, .notice-text')) {
      if (!e.checkVisibility() || e.closest('.sr-only') || !e.textContent) continue;
      const box = e.getBoundingClientRect();
      if (hidden(e)) continue;
      const past = e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline';
      const scrolls = e.closest('.toolbar, .manual-tabs, .desk, .hud');
      if (past || (!scrolls && (box.right > document.documentElement.clientWidth + 1 || box.left < -1))) out.push(`${e.className || e.tagName}: ${e.textContent.trim().slice(0, 60)}`);
    }
    return [...new Set(out)];
  });

const frames = (page: Page): Promise<unknown> => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
const installed = (page: Page): Promise<void> => page.addInitScript(() => {
    localStorage.setItem('annwn.installed.v1', '1');
    localStorage.setItem('annwn.opening.v1', '1');
    localStorage.setItem('annwn.home.v1', JSON.stringify({ verdict: 'keeper', marked: true, stolen: 1204, came: [{ kind: 'cwn', name: 'Bol' }], fell: ['Dai', 'Ned', 'Twm', 'Siw', 'Wil', 'Nan', 'Guto'].map((name) => ({ kind: 'gwyllgi', name })) }));
  });
test('nothing on the title, the briefing, the hall or its menus is written anywhere else', async ({ page }) => {
  await installed(page);
  await page.goto('/?lang=long');
  await page.locator('.title').waitFor();
  expect(await english(page, true)).toEqual([]);
  expect(await cutOff(page)).toEqual([]);
  await page.locator('.title-menu .btn--level').nth(0).click();
  await page.locator('.map').waitFor();
  expect(await english(page)).toEqual([]);
  expect(await cutOff(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.locator('.briefing-card').waitFor();
  expect(await english(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.locator('.briefing-card').waitFor({ state: 'detached' });
  await frames(page);
  expect(await english(page, true)).toEqual([]);
  expect(await cutOff(page)).toEqual([]);
});

test('nor in the middle of a wave, paused, or when asked to start again', async ({ page }) => {
  await installed(page);
  await page.goto('/?start=hunt-returns&still=50&lang=long');
  await page.locator('canvas.board').waitFor();
  await frames(page);
  expect(await english(page, true)).toEqual([]);
  await page.locator('.log-more').click();
  for (const tab of await page.locator('.manual [role=tab]').all()) {
    await tab.click();
    expect(await english(page)).toEqual([]);
  }
  await page.locator('canvas.board').focus();
  for (const key of ['c', 'Enter', 'm', 'ArrowLeft', 'ArrowDown', '.', 'z']) {
    await page.keyboard.press(key);
    await frames(page);
    expect(await english(page, true)).toEqual([]);
  }
  await page.keyboard.press(' ');
  expect(await english(page, true)).toEqual([]);
  await page.keyboard.press('r');
  expect(await english(page, true)).toEqual([]);
});

test('nor in the editor', async ({ page }) => {
  await installed(page);
  await page.goto('/?lang=long');
  await page.locator('.title-menu .btn--level').last().click();
  await page.locator('.editor').waitFor();
  await page.locator('.editor-waves select').first().selectOption({ index: 1 });
  expect(await english(page, true)).toEqual([]);
  expect(await cutOff(page)).toEqual([]);
});

for (const [name, viewport] of Object.entries({ desktop: { width: 1280, height: 900 }, phone: { width: 360, height: 800 }, 'phone-landscape': { width: 800, height: 360 } })) {
  for (const lang of ['long', 'cy']) {
    test(`the words fit, ${lang}, ${name}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce', ...(name === 'desktop' ? {} : { hasTouch: true, isMobile: true }) });
      const page = await context.newPage();
      await installed(page);
      await page.goto(`/?start=hunt-returns&still=50&lang=${lang}`);
      await page.locator('canvas.board').waitFor();
      await page.evaluate(() => document.fonts.ready);
      await frames(page);
      expect(await cutOff(page)).toEqual([]);
      await context.close();
    });
  }
}

test('the Welsh fits on the title, in the briefing and in the editor', async ({ page }) => {
  await installed(page);
  await page.goto('/?lang=cy');
  await page.locator('.title').waitFor();
  await page.evaluate(() => document.fonts.ready);
  expect(await cutOff(page)).toEqual([]);
  await page.locator('.title-menu .btn--level').nth(0).click();
  await page.locator('.map').waitFor();
  expect(await cutOff(page)).toEqual([]);
  await page.keyboard.press('Enter');
  await page.locator('.briefing-card').waitFor();
  expect(await cutOff(page)).toEqual([]);
  await page.goto('/?lang=cy');
  await page.locator('.title-menu .btn--level').last().click();
  await page.locator('.editor').waitFor();
  await frames(page);
  expect(await cutOff(page)).toEqual([]);
});

for (const lang of ['long', 'cy']) {
  for (const [name, nth, shots] of [['the opening', 0, 5], ['the homecoming', 1, 4]] as const)
  test(`${name} is in the language files, and fits, ${lang}`, async ({ page }) => {
    await installed(page);
    for (const size of [{ width: 1280, height: 800 }, { width: 360, height: 640 }, { width: 640, height: 360 }]) {
      await page.setViewportSize(size);
      await page.goto(`/?lang=${lang}`);
      await page.locator('.title-row button').nth(nth).click();
      await page.locator('.scene').waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (let i = 0; i < shots; i++) {
        if (lang === 'long') expect(await english(page)).toEqual([]);
        expect(await cutOff(page)).toEqual([]);
        // All of it is on the screen at once: picture, words and buttons.
        const [picture, row] = [await page.locator('.scene-picture').boundingBox(), await page.locator('.scene-row').boundingBox()];
        expect(picture!.y).toBeGreaterThanOrEqual(0);
        expect(picture!.x).toBeGreaterThanOrEqual(0);
        expect(row!.y + row!.height).toBeLessThanOrEqual(size.height);
        await page.keyboard.press('ArrowRight');
      }
      await expect(page.locator('.scene')).toHaveCount(0);
    }
  });
}

test('the language is changed in Settings, there and then, and is remembered', async ({ page }) => {
  await installed(page);
  await page.goto('/?start=cairn&lang=long');
  await page.locator('canvas.board').waitFor();
  await page.evaluate(() => Object.assign(window, { same: true }));
  await page.locator('.settings summary').click();
  const first = page.locator('.log-latest');
  const [log, tab] = [await first.textContent(), await page.locator('.manual [role=tab]').first().textContent()];
  await page.locator('.settings select').first().selectOption('en');
  await expect(page.locator('.settings summary')).toHaveText('Settings');
  await frames(page);
  expect(await first.textContent()).not.toBe(log);
  expect(await page.locator('.manual [role=tab]').first().textContent()).not.toBe(tab);
  // Nothing is left of the other one, and it was not a reload.
  expect(await page.evaluate(() => [...document.body.innerText.matchAll(/\p{L}+/gu)].map((m) => m[0]).filter((w) => /ŵŷ?$/.test(w)))).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { same?: boolean }).same)).toBe(true);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('annwn.settings.v1') ?? '{}').language)).toBe('en');
});

test('Welsh is the language of the page when it is chosen, and is not offered before it is ready', async ({ page }) => {
  await installed(page);
  await page.goto('/?start=cairn&lang=cy');
  await expect(page.locator('html')).toHaveAttribute('lang', 'cy');
  const { REVIEWED_BY } = await import('../../src/lang/cy');
  await page.goto('/?start=cairn');
  await expect(page.locator('html')).toHaveAttribute('lang', REVIEWED_BY ? 'cy' : 'en');
  await expect(page.locator('.settings select')).toHaveCount(REVIEWED_BY ? 4 : 3);
});

test('every face has every Welsh letter', async ({ page }) => {
  await page.goto('/styleguide.html');
  await page.locator('body[data-ready]').waitFor();
  const { type } = await import('../../src/design/tokens');
  const faces = [...new Set(Object.values(type.family).map((stack) => (stack as string).split(',')[0] as string))];
  const missing = await page.evaluate(async (faces) => {
    const letters = [...'aeiouwy'].flatMap((c) => ['\u0302', '\u0301', '\u0300', '\u0308'].map((mark) => (c + mark).normalize('NFC'))).flatMap((c) => [c, c.toUpperCase()]);
    const g = document.createElement('canvas').getContext('2d')!;
    const drawn = (face: string, style: string, or: string, c: string): string => {
      g.canvas.width = g.canvas.height = 64;
      g.font = `${style} 40px ${face}, ${or}`;
      g.fillText(c, 8, 48);
      return g.canvas.toDataURL();
    };
    const out: string[] = [];
    for (const face of faces) {
      for (const style of ['normal', 'italic']) {
        await document.fonts.load(`${style} 40px ${face}`, letters.join(''));
        // If the face has the letter, it does not matter what it would fall back to.
        for (const c of letters) if (drawn(face, style, 'serif', c) !== drawn(face, style, 'monospace', c)) out.push(`${face} ${style} ${c}`);
      }
    }
    return out;
  }, faces);
  expect(missing).toEqual([]);
});
