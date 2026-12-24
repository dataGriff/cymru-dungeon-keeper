/**
 * Engines of the Hall: what a Coblyn can build in a corridor and what it
 * does to whoever comes down it. The sim, the toolbar, the manual panel, the
 * printed manual and the reference card all read prices and text from here.
 */

import { worded } from '../lang/say.ts';

export type EngineKind = 'pit' | 'boulder' | 'snare' | 'bell' | 'hoard';

export interface EngineStats {
  cost: number;
  /** Gold a Coblyn needs to set it again once it has been sprung. */
  reset: number;
  /** Seconds of a Coblyn's time to build it, and to set it again. */
  build: number;
  /** Vigour taken off a mortal (pit, boulder). */
  damage: number;
  /** Seconds of slow (pit), hold (snare, hoard) or alarm (bell); tiles of travel (boulder). */
  effect: number;
}

/** Nobody sets an engine again with a mortal this close to it, in tiles. */
export const RESET_CLEAR = 5;
/** Every blow does this much more to a mortal who is held or slowed. */
export const EXPOSED = 1.5;

export const BELL = {
  /** Creatures within this many tiles hear it. */
  range: 14,
  /** They come at this much more than their usual pace. */
  haste: 1.4,
  /** Mortals within `dread` tiles of it lose this much nerve, of a hundred: it is rung for the dying. */
  dread: 7,
  nerve: 30,
} as const;

export const HOARD = {
  /** Mortals within this many tiles see it shine. */
  range: 6,
  /** Seconds it fools people for, from the first hand laid on it. */
  open: 4,
} as const;

const stats: Record<EngineKind, EngineStats> = {
  pit: { cost: 15, reset: 3, build: 3, damage: 10, effect: 4 },
  boulder: { cost: 40, reset: 10, build: 5, damage: 14, effect: 8 },
  snare: { cost: 15, reset: 3, build: 3, damage: 0, effect: 6 },
  bell: { cost: 25, reset: 5, build: 2, damage: 0, effect: 10 },
  hoard: { cost: 25, reset: 5, build: 3, damage: 0, effect: 4 },
};

export interface EngineEntry {
  name: string;
  gloss: string;
  flavour: string;
  notes: readonly string[];
  /** What is particular to it, for the manual's table. */
  figures: readonly (readonly [string, string])[];
  /** One line, for the reference card. */
  short: string;
  stats: EngineStats;
}

const more = Math.round((EXPOSED - 1) * 100);

export const ENGINES: Record<EngineKind, EngineEntry> = {
  pit: worded('engines.pit', {
    stats: stats.pit,
  }, { ...stats.pit, more }),
  boulder: worded('engines.boulder', {
    stats: stats.boulder,
  }, { ...stats.boulder, more }),
  snare: worded('engines.snare', {
    stats: stats.snare,
  }, { ...stats.snare, more }),
  bell: worded('engines.bell', {
    stats: stats.bell,
  }, { ...stats.bell, more, ...BELL }),
  hoard: worded('engines.hoard', {
    stats: stats.hoard,
  }, { ...stats.hoard, more, ...HOARD }),
};

export const ENGINE_ORDER: readonly EngineKind[] = ['pit', 'boulder', 'snare', 'bell', 'hoard'];
