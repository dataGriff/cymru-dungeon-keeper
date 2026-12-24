import { REVIEWED_BY } from '../lang/cy';
import { LOCALE, type Lang, lang, say, setLang } from '../lang/say';

/**
 * Player settings that persist: motion, flicker, text size, integer scaling,
 * the theme.
 * Applied as data attributes and CSS variables on <html>, so the stylesheet
 * and the renderer both read them.
 */
export interface Settings {
  /** Disable animations (page turns, blinking). Also follows prefers-reduced-motion. */
  reducedMotion: boolean;
  /** Steady torches. */
  noFlicker: boolean;
  /** Root text size as a percentage. */
  textScale: 100 | 125 | 150;
  /** Board scale: 0 fits the column; 1..4 are exact integer multiples. */
  scale: 0 | 1 | 2 | 3 | 4;
  /** Colour-blind safe health bars (blue for the hall, orange for mortals, patterned). */
  safeColours: boolean;
  /** Numbers over whoever is struck or mended. */
  numbers: boolean;
  /** The look (see src/design/themes.ts). The Hunt's is earned, by tasks. */
  theme: 'hall' | 'contrast' | 'hunt';
  language: Lang;
}

const KEY = 'annwn.settings.v1';

export const DEFAULTS: Settings = {
  reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  noFlicker: false,
  textScale: 100,
  scale: 0,
  safeColours: false,
  numbers: false,
  theme: 'hall',
  language: 'en',
};

/** ?lang=cy looks at Welsh before it is offered, and ?lang=long finds what will not fit. */
const asked = new URLSearchParams(location.search).get('lang');
const forced = asked === 'cy' || asked === 'long' ? asked : null;
/** The languages to choose from. Welsh is not one until somebody who speaks it has put their name to it. */
export const LANGUAGES: readonly Lang[] = forced ? ['en', forced] : REVIEWED_BY ? ['en', 'cy'] : ['en'];

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    const had = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    return { ...DEFAULTS, ...had, ...(forced ? { language: forced } : {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/** Push the settings into the document. */
export function applySettings(s: Settings): void {
  const root = document.documentElement;
  root.dataset['reducedMotion'] = String(s.reducedMotion);
  root.dataset['safeColours'] = String(s.safeColours);
  root.style.fontSize = `${s.textScale}%`;
  root.style.setProperty('--board-scale', String(s.scale));
  setLang(LANGUAGES.includes(s.language) ? s.language : 'en');
  root.lang = LOCALE[lang()];
  document.title = say('title.game');
}
