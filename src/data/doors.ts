/**
 * Doors: what the steward can hang in a one-tile gap. The sim, the toolbar,
 * the manual panel, the printed manual and the reference card all read
 * prices and text from here.
 */

import { worded } from '../lang/say.ts';

export type DoorKind = 'oak' | 'iron';

export interface DoorStats {
  cost: number;
  hp: number;
  /** Seconds of a Coblyn's time to hang it, and to mend it from nothing. */
  build: number;
}

export const DOOR = {
  /** Strength a mortal expects to knock off a door in the time it takes to walk a tile. It decides whether he breaks it or goes round. */
  perStep: 3,
  /** A mortal who does not fight still has a shoulder. */
  shove: 1,
  /** Mending a door from nothing costs this share of its price, and less in proportion. */
  mend: 0.5,
  /** Selling a whole one returns this share of its price. */
  sell: 0.5,
} as const;

export interface DoorEntry {
  name: string;
  label: string;
  gloss: string;
  flavour: string;
  notes: readonly string[];
  /** One line, for the reference card. */
  short: string;
  stats: DoorStats;
}

const stats: Record<DoorKind, DoorStats> = {
  oak: { cost: 10, hp: 20, build: 3 },
  iron: { cost: 30, hp: 75, build: 5 },
};

export const DOORS: Record<DoorKind, DoorEntry> = {
  oak: worded('doors.oak', {
    stats: stats.oak,
  }, { ...stats.oak }),
  iron: worded('doors.iron', {
    stats: stats.iron,
  }, { ...stats.iron }),
};

export const DOOR_ORDER: readonly DoorKind[] = ['oak', 'iron'];
export const isDoor = (k: string): k is DoorKind => k in DOORS;
