import { afterEach, describe, expect, it } from 'vitest';
import { BESTIARY } from '../data/bestiary';
import { CAMPAIGN } from '../data/levels';
import { taskText } from '../data/tasks';
import { spawnEntity, whoIs } from '../sim/entities';
import { addLog, createGame, textOf } from '../sim/game';
import { generateSandbox } from '../sim/sandbox';
import { fromJSON, toJSON } from '../sim/save';
import { REVIEWED_BY, cy } from './cy';
import { en } from './en';
import { WORDS, line, onLang, say, setLang } from './say';

const real = WORDS.cy;
/** Not Welsh to be shipped: only enough of it, by the grammar books, to see that the forms work. */
const TRIAL = {
  names: { full: '{name} {kind:the}' },
  beasts: {
    pwca: { name: 'Pwca', 'name:the': 'y Pwca', 'name:soft': 'Bwca', 'name:gender': 'm' },
    ceffyl: { name: 'Ceffyl Dŵr', 'name:the': 'y Ceffyl Dŵr', 'name:nasal': 'Ngheffyl Dŵr', 'name:gender': 'm' },
    coblyn: { name: 'Coblyn', 'name:gender': 'f' },
  },
  log: {
    noBed: { by: 'n', zero: 'dim', one: 'un', two: 'dau', few: 'tri', many: 'chwech', other: '{n} gwely' },
    slain: 'gan {who:soft}',
    unfed: { by: 'who', m: 'ef: {who}', f: 'hi: {who}', other: '?' },
  },
};
afterEach(() => {
  setLang('en');
  WORDS.cy = real;
});
const inTrial = (): void => {
  WORDS.cy = TRIAL;
  setLang('cy');
};

describe('putting a message into words', () => {
  it('asks a name for the form the sentence needs, and takes it as it is if there is none', () => {
    inTrial();
    expect(say('log.slain', { who: line('beasts.pwca.name') })).toBe('gan Bwca');
    expect(say('log.slain', { who: line('beasts.ceffyl.name') })).toBe('gan Ceffyl Dŵr');
    expect(say('names.full', { name: 'Ewyn', kind: line('beasts.ceffyl.name') })).toBe('Ewyn y Ceffyl Dŵr');
  });

  it('has all six of the Welsh plurals', () => {
    inTrial();
    expect([0, 1, 2, 3, 6, 9].map((n) => say('log.noBed', { n }))).toEqual(['dim', 'un', 'dau', 'tri', 'chwech', '9 gwely']);
  });

  it('chooses by gender, of a kind or of somebody by name', () => {
    inTrial();
    const dai = { ...spawnEntity(1, 'coblyn', { x: 0, y: 0 }), name: 'Dai' };
    expect(say('log.unfed', { who: line('beasts.pwca.name') })).toBe('ef: Pwca');
    expect(say('log.unfed', { who: whoIs(dai) })).toMatch(/^hi: Dai/);
    expect(say('log.unfed', { who: line('beasts.afanc.name') })).toBe('? '.trim());
  });

  it('says in English what has not been translated, and by the English plurals', () => {
    inTrial();
    expect(say('log.quiet')).toBe(en.log.quiet);
    expect(taskText({ kind: 'taken', n: 2 })).toBe('Two mortals are taken alive.');
    expect(BESTIARY.pwca.gloss).toBe(en.beasts.pwca.gloss);
  });

  it('changes at once, data and log and all, and says that it has', () => {
    const s = createGame(1);
    const sandbox = generateSandbox(20261223);
    addLog(s, line('log.slain', { who: line('beasts.pwca.name') }));
    let told = 0;
    onLang(() => told++);
    const before = [textOf(s.log.at(-1)), BESTIARY.cwn.name, CAMPAIGN[0]!.name, sandbox.name];
    expect(before).toEqual(['The hall is quieter. Pwca has been slain.', 'Cŵn Annwn', 'The Cairn', 'The Hall of 23 December 2026']);
    setLang('long');
    expect(told).toBe(1);
    const after = [textOf(s.log.at(-1)), BESTIARY.cwn.name, CAMPAIGN[0]!.name, sandbox.name];
    after.forEach((a, i) => expect(a).not.toBe(before[i]));
    setLang('en');
    expect([textOf(s.log.at(-1)), BESTIARY.cwn.name, CAMPAIGN[0]!.name, sandbox.name]).toEqual(before);
  });

  it('puts a saved hall into whatever language it is opened in, and can still read a log that was saved as words', () => {
    const s = createGame(1, undefined, generateSandbox(5));
    s.log.push({ t: 1, text: 'From before.' });
    const json = toJSON(s);
    setLang('long');
    const back = fromJSON(json);
    expect(textOf(back.log[0])).toBe(textOf(s.log[0]));
    expect(textOf(back.log[0])).toMatch(/[âêîôûŵŷ]/);
    expect(textOf(back.log.at(-1))).toBe('From before.');
    expect(back.level.name).not.toBe('Sandbox 5');
  });
});

describe('the language files', () => {
  /** Every message, by its key: a choice as all the sentences in it. */
  const messages = (words: unknown, path = ''): [string, string[]][] =>
    typeof words === 'string'
      ? [[path, [words]]]
      : words && typeof words === 'object' && 'by' in words
        ? [[path, Object.entries(words).filter(([k]) => k !== 'by').map(([, v]) => v as string)]]
        : Object.entries(words ?? {}).flatMap(([k, v]) => messages(v, path ? `${path}.${k}` : k));
  const holes = (text: string): string[] => [...text.matchAll(/\{(\w+)/g)].map((m) => m[1] as string);
  const english = new Map(messages(en));

  it('leave no stray braces, and nothing empty', () => {
    for (const [key, all] of [...english, ...messages(cy)]) {
      for (const text of all) {
        // The installer leaves a line between things.
        if (!key.startsWith('title.install.')) expect(text.trim(), key).not.toBe('');
        expect(text.replace(/\{\w+(:\w+)?\}/g, ''), key).not.toMatch(/[{}$]/);
      }
    }
  });

  it('say nothing in Welsh that is not said in English, or with a value there is not', () => {
    for (const [key, all] of messages(cy)) {
      const said = english.get(key.replace(/:\w+$/, ''));
      expect(said, key).toBeDefined();
      const by = (key.split('.').reduce<unknown>((w, k) => (w as Record<string, unknown>)?.[k], cy) as { by?: string }).by;
      for (const hole of [...all.flatMap(holes), ...(by ? [by] : [])]) expect(said!.flatMap(holes), `${key}: {${hole}}`).toContain(hole);
    }
  });

  it('say "’r" in Welsh after a vowel and "y" after anything else', () => {
    const clashes = messages(cy).flatMap(([key, all]) => all.filter((text) => /[aeiouwyâêîôûŵŷ] \{\w+:the\}/i.test(text) || /(^|[^aeiouwyâêîôûŵŷ])\{\w+:r\}/i.test(text)).map((text) => `${key}: ${text}`));
    expect(clashes).toEqual([]);
    setLang('cy');
    const dai = line('names.full', { name: 'Dai', kind: line('beasts.coblyn.name') });
    expect([line('beasts.pwca.name'), line('beasts.cwn.name'), dai].map((who) => say('log.atGate', { who }))).toEqual(['Mae’r Pwca wrth y Porth.', 'Mae un o Gŵn Annwn wrth y Porth.', 'Mae Dai y Coblyn wrth y Porth.']);
  });

  it('do not offer Welsh until all of it is there and somebody has put their name to it', () => {
    const missing = [...english.keys()].filter((k) => !new Map(messages(cy)).has(k));
    if (REVIEWED_BY) expect(missing).toEqual([]);
  });
});
