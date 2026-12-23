/**
 * What a creature becomes if it is kept alive: experience, five ranks, the
 * trait each kind picks up on the way, and the names they answer to. The
 * sim, the manual and the printed book all read from here.
 */
import type { BeastKind } from './bestiary';

export interface Rank {
  name: string;
  /** Experience at which it is reached. */
  xp: number;
  /** Multiplies the kind's vigour and blow. */
  vigour: number;
  blow: number;
}

export const RANKS: readonly Rank[] = [
  { name: 'Newcome', xp: 0, vigour: 1, blow: 1 },
  { name: 'Blooded', xp: 25, vigour: 1.1, blow: 1.1 },
  { name: 'Proven', xp: 70, vigour: 1.2, blow: 1.2 },
  { name: 'Veteran', xp: 150, vigour: 1.3, blow: 1.3 },
  { name: 'Old Hand', xp: 280, vigour: 1.4, blow: 1.4 },
];

/** The rank, as an index into RANKS, for some experience. */
export function rankAt(xp: number): number {
  let r = 0;
  while (r + 1 < RANKS.length && xp >= (RANKS[r + 1] as Rank).xp) r++;
  return r;
}

export const XP = {
  /** For each point of vigour taken off a mortal. */
  blow: 0.5,
  /** For being in the hall when a wave is cleared. */
  wave: 15,
} as const;

/** The rank that brings a trait. */
export const TRAIT_RANK = 3;

/** The kinds that earn ranks: the hall's fighters. */
export type FighterKind = 'cwn' | 'pwca' | 'gwyllgi' | 'ceffyl' | 'afanc';

export const TRAITS: Record<FighterKind, string> = {
  cwn: 'Runs a fifth faster than the pack.',
  pwca: 'Leaves your gold alone. Do not ask what changed.',
  gwyllgi: 'In a corridor, takes a quarter of a blow instead of half.',
  ceffyl: 'Comes round for the next blow in half the time.',
  afanc: 'Mortals have heard of it by name, and lose half as much nerve again.',
};
export const traitOf = (kind: BeastKind): string | null => (Object.hasOwn(TRAITS, kind) ? TRAITS[kind as FighterKind] : null);

export const TRAIT = {
  /** Multiplies a hound's pace. */
  cwn: 1.2,
  /** What is left of a blow to a Gwyllgi in a corridor. */
  gwyllgi: 0.25,
  /** Multiplies the time a Ceffyl Dŵr spends breaking off. */
  ceffyl: 0.5,
  /** Multiplies the nerve a mortal loses to the Afanc. */
  afanc: 1.5,
} as const;

export const SPARRING = {
  /** Gold for each bout, paid when it starts. */
  cost: 1,
  /** Seconds a bout lasts, and what it teaches. */
  seconds: 3,
  xp: 6,
  /** Sparring teaches nothing past this rank; the rest takes mortals. */
  upTo: 2,
  /** Nobody spars on the hall's last coins. */
  reserve: 20,
} as const;

/** How many may follow the steward to the next level. */
export const FOLLOWERS = 2;

/** Names by kind. Mortals and the emissary do not give theirs. */
export const NAMES: Partial<Record<BeastKind, readonly string[]>> = {
  coblyn: ['Dai', 'Ianto', 'Guto', 'Twm', 'Wil', 'Sioni', 'Nedw', 'Siencyn', 'Ifor', 'Huwcyn'],
  cwn: ['Drudwyn', 'Aned', 'Aethlem', 'Cafall', 'Glas', 'Eira', 'Taran', 'Mellten', 'Barrug', 'Niwl', 'Lludw', 'Gwynt', 'Rhew', 'Cenllysg', 'Seren', 'Lloer'],
  pwca: ['Huddyg', 'Mwgwd', 'Sibrwd', 'Cnaf', 'Dryw', 'Cysgod'],
  gwyllgi: ['Caddug', 'Muchudd', 'Hirnos', 'Carreg', 'Glo', 'Craig'],
  ceffyl: ['Ewyn', 'Rhaeadr', 'Morfa', 'Gwlith', 'Trochion'],
  afanc: ['Barfog', 'Dyfnder', 'Gorlif', 'Erchyll'],
};
