/**
 * Everything the player reads comes from here. A message has a key, and the
 * words for it are in src/lang/en and src/lang/cy; nothing else in the game
 * joins words together. docs/welsh.md explains it to whoever is translating.
 *
 * A message is a whole sentence with places in it for values, `{gold}`, or a
 * choice between sentences by one of them. A value can itself be a message, a
 * creature's name say, and a sentence can ask for a form of it, `{who:soft}`,
 * so that a word can change after the word before it.
 */
import { cy } from './cy.ts';
import { en } from './en.ts';

/** A choice by a value: a number, by `=3` or by the language's own plurals; or a name, by its gender. `other` if nothing fits. */
export interface Choice {
  by: string;
  other: string;
  [when: string]: string;
}
export type Message = string | Choice;

type Paths<T> = { [K in keyof T & (string | number)]: T[K] extends string | { by: string } ? `${K}` : T[K] extends readonly unknown[] ? never : `${K}.${Paths<T[K]>}` }[keyof T & (string | number)];
export type Key = Paths<typeof en>;
export interface Line {
  key: Key;
  v?: Values;
}
export type Value = string | number | Line;
export type Values = Readonly<Record<string, Value>>;

/** `long` is English with every hat on and a quarter as long again, to see what will not fit. It is only for looking. */
export type Lang = 'en' | 'cy' | 'long';
/** What each calls itself. */
export const LANG_NAMES: Record<Lang, string> = { en: 'English', cy: 'Cymraeg', long: 'Hîr' };
export const WORDS: Record<Lang, object> = { en, cy, long: en };
/** The locale for its plurals and for the page. */
export const LOCALE: Record<Lang, 'en' | 'cy'> = { en: 'en', cy: 'cy', long: 'en' };

let now: Lang = 'en';
const listeners = new Set<() => void>();
/** Counts the changes, so that what was kept from before one is not used after it. */
let turn = 0;
const plurals = { en: new Intl.PluralRules('en'), cy: new Intl.PluralRules('cy') };

export const lang = (): Lang => now;
export function setLang(to: Lang): void {
  if (to === now) return;
  now = to;
  turn += 1;
  for (const f of listeners) f();
}
/** Called whenever the language changes, and not before. */
export const onLang = (f: () => void): void => void listeners.add(f);

function walk(words: object, key: string): unknown {
  let at: unknown = words;
  for (const step of key.split('.')) at = at && typeof at === 'object' ? (at as Record<string, unknown>)[step] : undefined;
  return at;
}
/** What is written for a key, and in which language: English, for whatever has not been translated. */
function find(key: string): { is: unknown; in: Lang } {
  const is = walk(WORDS[now], key);
  return is === undefined ? { is: walk(en, key), in: now === 'long' ? 'long' : 'en' } : { is, in: now };
}

const HATS: Record<string, string> = { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û', w: 'ŵ', y: 'ŷ' };
const stretch = (text: string): string => text.replace(/[A-Za-z]{4,}/g, (w) => w.replace(/[aeiouwy]/g, (c) => HATS[c] as string) + 'ŵŷ'.slice(0, Math.round(w.length / 4)));

const isLine = (v: Value | undefined): v is Line => typeof v === 'object';
/** `m`, `f`, or nothing: a name's own, or that of what it is the name of. */
function genderOf(v: Value | undefined): string {
  if (!isLine(v)) return '';
  const own = find(`${v.key}:gender`).is;
  if (typeof own === 'string') return own;
  return Object.values(v.v ?? {}).map(genderOf).find(Boolean) ?? '';
}

function choose(c: Choice, v: Values, from: Lang): string {
  const by = v[c.by];
  if (typeof by !== 'number') return c[genderOf(by)] ?? c.other;
  return c[`=${by}`] ?? c[plurals[LOCALE[from]].select(by)] ?? c.other;
}

function put(v: Value | undefined, form: string | undefined): string {
  if (typeof v === 'number') {
    const { is, in: from } = find(`numbers.${form ?? ''}.${v}`);
    return typeof is === 'string' ? write(is, {}, from) : String(v);
  }
  if (!isLine(v)) return v ?? '';
  if (form) {
    const formed = find(`${v.key}:${form}`);
    if (formed.is !== undefined) return write(formed.is as Message, v.v ?? {}, formed.in);
  }
  return say(v.key, v.v);
}

function write(m: Message, v: Values, from: Lang): string {
  const text = typeof m === 'string' ? m : choose(m, v, from);
  const parts = text.split(/\{(\w+)(?::(\w+))?\}/);
  let out = '';
  for (let i = 0; i < parts.length; i += 3) {
    out += from === 'long' ? stretch(parts[i] as string) : parts[i];
    if (i + 1 < parts.length) out += put(v[parts[i + 1] as string], parts[i + 2]);
  }
  return out;
}

/** The words for a message, now. */
export function say(key: Key, v: Values = {}): string {
  const { is, in: from } = find(key);
  return is === undefined ? key : write(is as Message, v, from);
}
export const sayLine = (l: Line): string => say(l.key, l.v);
/** A name in one of its forms, when it is not in a sentence of its own. */
export const sayAs = (l: Line, form: string): string => put(l, form);
export const line = (key: Key, v?: Values): Line => (v ? { key, v } : { key });

const isMessage = (m: unknown): m is Message => typeof m === 'string' || (typeof m === 'object' && m !== null && 'by' in m);
function writeAll(path: string, v: Values): unknown {
  const { is, in: from } = find(path);
  const all = (m: unknown): unknown => (isMessage(m) ? write(m, v, from) : Array.isArray(m) ? m.map(all) : m && typeof m === 'object' ? Object.fromEntries(Object.entries(m).map(([k, x]) => [k, all(x)])) : m);
  return all(is);
}

/**
 * Data with its words in place. `bare` is everything about it that is not
 * words, and each thing written under `path` can be read off the result, in
 * whatever language it is by then.
 */
export function worded<T extends object>(path: string, bare: Partial<NoInfer<T>>, v: Values = {}): T {
  const out = { ...bare } as T;
  const kept = new Map<string, { turn: number; is: unknown }>();
  for (const k of Object.keys(walk(en, path) as object)) {
    if (k.includes(':')) continue;
    Object.defineProperty(out, k, {
      enumerable: true,
      configurable: true,
      get: () => {
        let had = kept.get(k);
        if (had?.turn !== turn) kept.set(k, (had = { turn, is: writeAll(`${path}.${k}`, v) }));
        return had.is;
      },
    });
  }
  return out;
}
