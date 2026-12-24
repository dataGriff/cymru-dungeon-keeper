/**
 * The title screen: the box front, "Press any key", an optional fake DOS
 * install on first run (skippable, can be turned off), and the credits.
 */
import { line, onLang, say, sayAs, worded } from '../lang/say';
import { el, tell } from './dom';
import { dayOfSeed, seedOfDay } from '../data/endless';
import { YEARS, type YearKey } from '../data/years';
import type { Slot } from './saves';

const INSTALLED_KEY = 'annwn.installed.v1';
const NO_INSTALL_KEY = 'annwn.noinstall';

/** Lines of text, in whatever language it is. */
const PAGES: { creditLines: string[]; install: string[] } = worded('title', {});

export type TitleChoice =
  /** `teach`: the first hall, with its lesson, whether or not it has been taken. */
  | { mode: 'campaign'; index: number; teach?: true }
  | { mode: 'sandbox'; seed: number }
  | { mode: 'editor' }
  | { mode: 'load'; slot: Slot };

export interface TitleMenu {
  /** Furthest campaign level reached, 0-based. */
  progress: number;
  levels: { name: string; lesson: string; kept: YearKey[]; tasks: boolean[] }[];
  /** What the steward has come to be called, for tasks done. */
  rank: (() => string) | null;
  /** The best games of a seed, in words, or nothing if it has not been played. */
  best(seed: number): string;
  /** The lesson in the first hall has been taken, or passed by, and can be asked for again. */
  taught: boolean;
  /** The other language, and how to change to it, if there is one to be had. */
  language: { name(): string; change(): void } | null;
  /** The sound switch has been pressed here: the theme cannot be heard without it. */
  onSound(): void;
  /** The opening has been asked for. */
  onOpening(): void;
  /** Arawn's coming home has been asked for. Null until there has been one. */
  onHome: (() => void) | null;
  /** The hall that was last being played, if it is not over: any key goes back to it. */
  autosave: (() => string) | null;
  /** The slots with a hall in them. */
  saves: { slot: Slot; text: () => string }[];
}

export interface TitleScreen {
  root: HTMLElement;
  setSound(on: boolean): void;
  /** Resolves with the player's choice once any install is done. */
  wait(): Promise<TitleChoice>;
}

const read = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string): void => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
};

export function createTitleScreen(artUrl: string, menu: TitleMenu): TitleScreen {
  let choice: TitleChoice = menu.autosave ? { mode: 'load', slot: 'auto' } : { mode: 'campaign', index: menu.progress };
  const art = el('img', { className: 'title-art' });
  art.src = artUrl;
  const { autosave } = menu;
  const describeArt = (): void => void (art.alt = say('title.art'));
  describeArt();
  onLang(describeArt);
  const press = el('p', { className: 'title-press', text: () => (autosave ? say('title.pressHall', { hall: autosave() }) : menu.progress > 0 ? say('title.pressLevel', { n: menu.progress + 1 }) : say('title.press')) });
  const creditsBtn = el('button', { className: 'btn btn--ghost btn--small', text: () => say('title.credits') });
  const soundBtn = el('button', { className: 'btn btn--ghost btn--small', text: () => say('title.sound.off') });
  soundBtn.dataset['titleSound'] = '';
  soundBtn.addEventListener('click', () => {
    menu.onSound();
    soundBtn.blur(); // as below
  });
  const openingBtn = el('button', { className: 'btn btn--ghost btn--small', text: () => say('opening.label') });
  openingBtn.addEventListener('click', () => menu.onOpening());
  const { onHome } = menu;
  const homeBtn = onHome && el('button', { className: 'btn btn--ghost btn--small', text: () => say('home.label') });
  homeBtn?.addEventListener('click', () => onHome?.());
  const { language } = menu;
  const languageBtn = language && el('button', { className: 'btn btn--ghost btn--small', text: () => language.name() });
  languageBtn?.addEventListener('click', () => {
    language?.change();
    languageBtn.blur();
  });
  // The menu: pick a level, a sandbox seed, the editor, or the saved game.
  const levelButtons = menu.levels.map((l, i) => {
    const locked = i > menu.progress;
    const b = el('button', { className: 'btn btn--level', title: () => (locked ? say('title.locked') : l.lesson) }, [() => say('title.level', { n: i + 1, name: l.name })]);
    b.disabled = locked;
    if (l.kept.length > 0) {
      const kept = (): string => say('title.kept', { years: YEARS.filter((y) => l.kept.includes(y.key)).map((y) => sayAs(line(`years.${y.key}.name`), 'within')).join(', ') });
      const pips = el('span', { className: 'kept', title: kept }, YEARS.map((y) => el('span', { className: `kept-pip${l.kept.includes(y.key) ? ' is-kept' : ''}` })));
      b.append(pips, el('span', { className: 'sr-only', text: () => `. ${kept()}` }));
    }
    const done = l.tasks.filter(Boolean).length;
    if (done > 0) {
      const said = (): string => say('title.tasks', { n: done, of: l.tasks.length });
      const marks = el('span', { className: 'kept kept--tasks', title: said }, l.tasks.map((d) => el('span', { className: `kept-pip${d ? ' is-kept' : ''}` })));
      b.append(marks, el('span', { className: 'sr-only', text: () => `. ${said()}` }));
    }
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      choice = { mode: 'campaign', index: i };
      pick();
    });
    return b;
  });
  if (menu.taught) {
    const again = el('button', { className: 'btn btn--level', text: () => say('title.teach'), title: () => say('title.teachTip') });
    again.addEventListener('click', (ev) => {
      ev.stopPropagation();
      choice = { mode: 'campaign', index: 0, teach: true };
      pick();
    });
    levelButtons.push(again);
  }
  const seedInput = el('input', { label: () => say('title.seedLabel') });
  seedInput.type = 'number';
  seedInput.value = String(Math.floor(Math.random() * 100000));
  const sandboxBtn = el('button', { className: 'btn btn--level', text: () => say('title.sandbox') });
  sandboxBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    choice = { mode: 'sandbox', seed: seedOf() };
    pick();
  });
  const seedOf = (): number => Math.abs(Math.trunc(Number(seedInput.value))) >>> 0 || 1;
  const best = el('p', { className: 'title-best' });
  best.setAttribute('aria-live', 'polite');
  const showBest = (): void => {
    best.textContent = menu.best(seedOf());
  };
  showBest();
  seedInput.addEventListener('input', showBest);
  onLang(showBest);
  const today = seedOfDay(new Date());
  const dayBtn = el('button', { className: 'btn btn--level', text: () => say('title.today'), title: () => [say('title.todayTip', { day: dayOfSeed(today) ?? '' }), menu.best(today)].filter(Boolean).join(' ') });
  dayBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    choice = { mode: 'sandbox', seed: seedOfDay(new Date()) };
    pick();
  });
  const editorBtn = el('button', { className: 'btn btn--level', text: () => say('title.editor') });
  editorBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    choice = { mode: 'editor' };
    pick();
  });
  const loadButton = (label: () => string, slot: Slot): HTMLButtonElement => {
    const b = el('button', { className: 'btn btn--level', text: label });
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      choice = { mode: 'load', slot };
      pick();
    });
    return b;
  };
  const saveButtons = menu.saves.map(({ slot, text }) => loadButton(() => say('title.save', { n: slot, what: text() }), slot));
  if (autosave) saveButtons.unshift(loadButton(() => say('title.continue', { hall: autosave() }), 'auto'));
  const menuEl = el('div', { className: 'title-menu' }, [
    el('div', { className: 'title-menu-group', text: () => say('title.campaign') }, levelButtons),
    el('div', { className: 'title-menu-group', text: () => say('title.free') }, [el('span', { className: 'title-seed' }, [() => say('title.seed'), seedInput]), sandboxBtn, best, dayBtn, editorBtn]),
    ...(saveButtons.length > 0 ? [el('div', { className: 'title-menu-group title-menu-wide', text: () => say('title.saves') }, saveButtons)] : []),
  ]);
  let pick: () => void = () => {};
  const noInstall = el('input');
  noInstall.type = 'checkbox';
  noInstall.checked = read(NO_INSTALL_KEY) === '1';
  noInstall.addEventListener('change', () => write(NO_INSTALL_KEY, noInstall.checked ? '1' : '0'));
  const options = el('label', { className: 'title-option' }, [noInstall, () => say('title.skipInstall')]);
  const credits = el('div', { className: 'title-credits hidden' }, [
    el('h2', { text: () => say('title.credits') }),
    ...PAGES.creditLines.map((_, i) => el('p', { text: () => PAGES.creditLines[i] ?? '' })),
    el('p', { className: 'title-credits-foot', text: () => say('title.closeCredits') }),
  ]);
  const install = el('pre', { className: 'title-install hidden' });
  const card = el('div', { className: 'title-card' }, [art, press, ...(menu.rank ? [el('p', { className: 'title-rank', text: menu.rank })] : []), menuEl, el('div', { className: 'title-row' }, [openingBtn, ...(homeBtn ? [homeBtn] : []), creditsBtn, soundBtn, ...(languageBtn ? [languageBtn] : []), options]), credits, install]);
  const root = el('div', { className: 'title', label: () => say('title.label') }, [card]);
  root.setAttribute('role', 'dialog');

  let showingCredits = false;
  creditsBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    showingCredits = !showingCredits;
    credits.classList.toggle('hidden', !showingCredits);
    creditsBtn.blur(); // so Enter/Space go to "any key", not back to this button
  });

  /** Any key or click (not on the controls) counts; the menu buttons count through pick(). */
  const anyKey = (): Promise<void> =>
    new Promise((resolve) => {
      pick = () => {
        window.removeEventListener('keydown', done);
        root.removeEventListener('pointerdown', done);
        resolve();
      };
      const done = (ev: Event): void => {
        if (ev instanceof KeyboardEvent && (ev.key === 'Tab' || ev.key === 'Shift' || ev.key === 'Control' || ev.key === 'Alt' || ev.key === 'Meta')) return;
        if (ev instanceof KeyboardEvent && (ev.target instanceof HTMLButtonElement || ev.target instanceof HTMLInputElement)) return;
        if (ev instanceof MouseEvent && (ev.target as HTMLElement).closest('.title-row, .title-credits, .title-menu')) return;
        if (showingCredits) {
          showingCredits = false;
          credits.classList.add('hidden');
          return;
        }
        window.removeEventListener('keydown', done);
        root.removeEventListener('pointerdown', done);
        resolve();
      };
      window.addEventListener('keydown', done);
      root.addEventListener('pointerdown', done);
    });

  /** Three seconds of a progress bar from another decade. Any key skips it. */
  const fakeInstall = (): Promise<void> =>
    new Promise((resolve) => {
      press.classList.add('hidden');
      art.classList.add('hidden');
      install.classList.remove('hidden');
      let i = 0;
      let bar = 0;
      let finished = false;
      const finish = (): void => {
        if (finished) return;
        finished = true;
        window.clearInterval(timer);
        window.removeEventListener('keydown', finish);
        root.removeEventListener('pointerdown', finish);
        write(INSTALLED_KEY, '1');
        resolve();
      };
      const timer = window.setInterval(() => {
        if (i < PAGES.install.length) {
          install.textContent += `${PAGES.install[i]}\n`;
          i += 1;
          return;
        }
        bar += 1;
        const blocks = Math.min(20, bar);
        const lines = install.textContent?.split('\n') ?? [];
        lines[lines.length - 2] = `[${'█'.repeat(blocks)}${'░'.repeat(20 - blocks)}] ${blocks * 5}%`;
        install.textContent = lines.join('\n');
        if (bar >= 20) finish();
      }, 3000 / (PAGES.install.length + 20));
      window.addEventListener('keydown', finish);
      root.addEventListener('pointerdown', finish);
    });

  return {
    root,
    setSound(on) {
      tell(soundBtn, 'text', () => say(on ? 'title.sound.on' : 'title.sound.off'));
    },
    async wait() {
      const firstRun = read(INSTALLED_KEY) !== '1' && read(NO_INSTALL_KEY) !== '1';
      if (firstRun) {
        await fakeInstall();
        install.classList.add('hidden');
        art.classList.remove('hidden');
        // The key that skipped the install is not also the one that leaves the title. Nothing asks for a key until one will be heard.
        await new Promise((r) => setTimeout(r, 150));
        press.classList.remove('hidden');
      }
      await anyKey();
      root.classList.add('title-leaving');
      await new Promise((r) => setTimeout(r, 350));
      root.remove();
      return choice;
    },
  };
}
