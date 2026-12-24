/**
 * Every creature's text and stats live here, in one typed object.
 * The manual panel, the sim and the printable manual (later) all read from it.
 */

import { worded } from '../lang/say.ts';

export type BeastKind =
  | 'coblyn'
  | 'cwn'
  | 'pwca'
  | 'gwyllgi'
  | 'ceffyl'
  | 'afanc'
  | 'teg'
  | 'knight'
  | 'priest'
  | 'lord'
  | 'levy'
  | 'relic'
  | 'robber'
  | 'sapper'
  | 'harper'
  | 'amaethon'
  | 'gwydion'
  | 'hafgan';

export type Appetite = 'none' | 'low' | 'high' | 'ruinous';
/** The hall's own, the mortals who come for the Heart, or the Fair Folk who come for terms. */
export type Allegiance = 'hall' | 'mortal' | 'fair';

export interface BeastEntry {
  kind: BeastKind;
  /** Display name, e.g. "Cŵn Annwn". */
  name: string;
  /** Italic one-line gloss under the name. */
  gloss: string;
  /** Flavour paragraph. */
  flavour: string;
  /** "Field notes" bullets. */
  notes: readonly string[];
  /** For those out of a story: what the story says, and where the manual has changed it. */
  source?: string;
  stats: {
    /** Vigour: hit points. */
    hp: number;
    /** Blow: damage per swing. */
    attack: number;
    /** Pace: tiles per second. */
    speed: number;
    /** Wage: shown in the manual; the POC does not charge it. */
    wage: number;
    appetite: Appetite;
    allegiance: Allegiance;
  };
}

/** Hunger-rate multiplier per appetite. */
/** Eggs to a meal, and how far past full it leaves the eater. The Afanc eats seldom, and then eats everything. */
export const MEAL: Record<Appetite, { eggs: number; sates: number }> = {
  none: { eggs: 0, sates: 0 },
  low: { eggs: 1, sates: 0 },
  high: { eggs: 1, sates: 0 },
  ruinous: { eggs: 8, sates: 60 },
};
/** The Pwca shuts its eyes when it is struck: how long nobody can find it, and how long from one time to the next. */
export const PWCA = { shut: 2.5, again: 10.5 } as const;

export const APPETITE_RATE: Record<Appetite, number> = {
  none: 0,
  low: 0.5,
  high: 0.9,
  ruinous: 1.3,
};

export const BESTIARY: Record<BeastKind, BeastEntry> = {
  coblyn: worded('beasts.coblyn', {
    kind: 'coblyn',
    stats: { hp: 12, attack: 1, speed: 3.2, wage: 0, appetite: 'none', allegiance: 'hall' },
  }),
  cwn: worded('beasts.cwn', {
    kind: 'cwn',
    stats: { hp: 34, attack: 4, speed: 2.6, wage: 8, appetite: 'high', allegiance: 'hall' },
  }),
  pwca: worded('beasts.pwca', {
    kind: 'pwca',
    stats: { hp: 18, attack: 3, speed: 3.6, wage: 4, appetite: 'low', allegiance: 'hall' },
  }),
  afanc: worded('beasts.afanc', {
    kind: 'afanc',
    stats: { hp: 90, attack: 9, speed: 1.3, wage: 30, appetite: 'ruinous', allegiance: 'hall' },
  }),
  gwyllgi: worded('beasts.gwyllgi', {
    kind: 'gwyllgi',
    stats: { hp: 50, attack: 5, speed: 2.0, wage: 12, appetite: 'high', allegiance: 'hall' },
  }),
  ceffyl: worded('beasts.ceffyl', {
    kind: 'ceffyl',
    stats: { hp: 40, attack: 6, speed: 4.0, wage: 15, appetite: 'high', allegiance: 'hall' },
  }),
  teg: worded('beasts.teg', {
    kind: 'teg',
    stats: { hp: 20, attack: 0, speed: 2.4, wage: 0, appetite: 'none', allegiance: 'fair' },
  }),
  knight: worded('beasts.knight', {
    kind: 'knight',
    stats: { hp: 40, attack: 5, speed: 1.9, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  priest: worded('beasts.priest', {
    kind: 'priest',
    stats: { hp: 22, attack: 3, speed: 2.2, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  lord: worded('beasts.lord', {
    kind: 'lord',
    stats: { hp: 70, attack: 7, speed: 1.6, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  levy: worded('beasts.levy', {
    kind: 'levy',
    stats: { hp: 16, attack: 2, speed: 2.4, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  relic: worded('beasts.relic', {
    kind: 'relic',
    stats: { hp: 30, attack: 0, speed: 1.8, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  robber: worded('beasts.robber', {
    kind: 'robber',
    stats: { hp: 24, attack: 2, speed: 2.5, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  sapper: worded('beasts.sapper', {
    kind: 'sapper',
    stats: { hp: 28, attack: 4, speed: 1.5, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  harper: worded('beasts.harper', {
    kind: 'harper',
    stats: { hp: 20, attack: 0, speed: 2, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  amaethon: worded('beasts.amaethon', {
    kind: 'amaethon',
    stats: { hp: 70, attack: 0, speed: 2, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  gwydion: worded('beasts.gwydion', {
    kind: 'gwydion',
    stats: { hp: 60, attack: 4, speed: 1.6, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
  hafgan: worded('beasts.hafgan', {
    kind: 'hafgan',
    stats: { hp: 90, attack: 8, speed: 1.5, wage: 0, appetite: 'none', allegiance: 'mortal' },
  }),
};

/** Manual page order: the tabs, left to right. */
export const BESTIARY_ORDER: readonly BeastKind[] = [
  'coblyn',
  'cwn',
  'pwca',
  'gwyllgi',
  'ceffyl',
  'afanc',
  'teg',
  'knight',
  'priest',
  'lord',
  'levy',
  'relic',
  'robber',
  'sapper',
  'harper',
  'amaethon',
  'gwydion',
  'hafgan',
];

/** Mortal kinds, for wave schedules. */
export type HeroKind = 'knight' | 'priest' | 'lord' | 'levy' | 'relic' | 'robber' | 'sapper' | 'harper' | 'amaethon' | 'gwydion' | 'hafgan';

/** The running header starts at this page and increments per entry. */
export const MANUAL_FIRST_PAGE = 14;

/**
 * Who cannot stand whom. Two creatures that dislike each other squabble when
 * they share a Lair or Pool region: mood suffers, never HP. Symmetric.
 */
export const DISLIKES: readonly (readonly [BeastKind, BeastKind])[] = [
  ['cwn', 'pwca'],
  ['afanc', 'ceffyl'],
];

export const dislikes = (a: BeastKind, b: BeastKind): boolean =>
  DISLIKES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** The emissary's terms. */
export type TradeKind = 'heal' | 'ward';
export const TRADES: Record<TradeKind, { cost: number; label: string; text: string }> = {
  heal: worded('trades.heal', { cost: 40 }),
  ward: worded('trades.ward', { cost: 60 }),
};
export const WARD_SECONDS = 30;

/** Gold a dead hero leaves on the floor. */
export const HERO_DROP: Record<HeroKind, number> = { knight: 30, priest: 12, lord: 60, levy: 6, relic: 20, robber: 15, sapper: 18, harper: 15, amaethon: 30, gwydion: 40, hafgan: 80 };

/** How far the relic's hush reaches: no creature inside it will fight. */
export const RELIC_RADIUS = 2.5;
/** How long the bearer prays at the Heart, and what each second of it does. */
export const PRAYER = { seconds: 15, hurt: 1 } as const;

/** The tomb-robber: how much he carries, and how long he is at the vault. */
export const ROBBER = { sack: 60, seconds: 1.5 } as const;

/** The sapper: how far he looks for engines and doors, how long an engine takes him, and what he does to a door. */
export const SAPPER = { range: 3, seconds: 2, door: 12 } as const;

/** The harper: how far he is heard, the nerve he holds others to, and how tired a creature must be (of the 20 that sends it to bed). */
export const HARPER = { range: 4, nerve: 40, tired: 12, seconds: 5 } as const;

/** The raiders the stories have names for. They come once each, are announced a wave ahead, and do not lose their nerve. */
export const NAMED = ['amaethon', 'gwydion', 'hafgan'] as const satisfies readonly HeroKind[];
export const isNamed = (kind: BeastKind): boolean => (NAMED as readonly BeastKind[]).includes(kind);

/** Hafgan, felled: how long he must be left alone. */
export const HAFGAN = { down: 6 } as const;

/** Amaethon: how near another creature must be to stop him, how long the taking is, and how long he looks round an empty hall. */
export const AMAETHON = { company: 2, seconds: 1.2, wait: 10 } as const;

/** Gwydion's glamour: images, blows before one is seen through, seconds between them on the road, and seconds before he can do it again. */
export const GWYDION = { images: 3, blows: 3, apart: 1.2, again: 15 } as const;
