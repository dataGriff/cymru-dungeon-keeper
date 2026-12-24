/**
 * What the steward can do in person, beyond digging and building: the hand,
 * the horn, and words of power paid for in awen. Numbers and text live
 * together, and the sim, the toolbar, the manual panel, the printed manual
 * and the reference card all read them from here.
 */

import { worded } from '../lang/say.ts';

export const HAND = {
  /** Creatures it can hold at once. */
  size: 3,
  /** Seconds a creature stands dazed after being set down. */
  daze: 1,
  /** Seconds after being set down before it can be lifted again (the daze included). */
  settle: 4,
  /** Nothing is set down this close to a mortal, in tiles. */
  gap: 2,
} as const;

export const HORN = {
  /** Gold for each `seconds` it stands, the first paid when it is planted. */
  cost: 3,
  seconds: 5,
  /** Creatures at the horn fight mortals within this many tiles of it, and no others. */
  hold: 4,
  /** They gather within this many steps of it. */
  gather: 2,
  /** How far from it, in steps, the Gwyllgi will look for a corridor to stand in. */
  corridor: 4,
  /** Seconds before the Pwca can be bothered. */
  late: 4,
} as const;

export const AWEN = {
  cap: 100,
  start: 30,
  /** Gathered per second while the hall is quiet, and while mortals are in it. */
  rest: 0.8,
  battle: 2.5,
} as const;

export type WordKind = 'mend' | 'dark' | 'haste' | 'fall';
export const WORD_ORDER: readonly WordKind[] = ['mend', 'dark', 'haste', 'fall'];

export interface WordStats {
  /** Awen. */
  cost: number;
  /** Seconds before it can be spoken again. */
  cooldown: number;
}

export const WORD_STATS: Record<WordKind, WordStats> = {
  mend: { cost: 30, cooldown: 6 },
  dark: { cost: 35, cooldown: 12 },
  haste: { cost: 20, cooldown: 20 },
  fall: { cost: 40, cooldown: 10 },
};

/** Mend gives back this fraction of a creature's full vigour. */
export const MEND_FRACTION = 1 / 3;
export const DARK = {
  /** Tiles. */
  radius: 3,
  /** Nerve lost at once, then per second in the dark. */
  shock: 30,
  drain: 3,
  seconds: 8,
} as const;
export const HASTE = { seconds: 12, factor: 2 } as const;

/** The hand, the horn and the words, as the manual lists them. */
export type MeansKind = 'hand' | 'horn' | WordKind;
export const MEANS_ORDER: readonly MeansKind[] = ['hand', 'horn', ...WORD_ORDER];
export const isWord = (k: string): k is WordKind => (WORD_ORDER as readonly string[]).includes(k);

export interface MeansEntry {
  kind: MeansKind;
  /** The heading on its page. The words are named in Welsh. */
  name: string;
  /** The toolbar's label. */
  label: string;
  gloss: string;
  flavour: string;
  notes: readonly string[];
  /** The figures under the text, label and value. */
  figures: readonly (readonly [string, string])[];
  /** One line for the toolbar tooltip and the reference card. */
  short: string;
}

export const MEANS: Record<MeansKind, MeansEntry> = {
  hand: worded('means.hand', { kind: 'hand' }, HAND),
  horn: worded('means.horn', { kind: 'horn' }, HORN),
  mend: worded('means.mend', { kind: 'mend' }, { ...WORD_STATS.mend }),
  dark: worded('means.dark', { kind: 'dark' }, { ...WORD_STATS.dark, ...DARK }),
  haste: worded('means.haste', { kind: 'haste' }, { ...WORD_STATS.haste, ...HASTE }),
  fall: worded('means.fall', { kind: 'fall' }, { ...WORD_STATS.fall }),
};
