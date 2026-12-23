/**
 * Doors: what the steward can hang in a one-tile gap. The sim, the toolbar,
 * the manual panel, the printed manual and the reference card all read
 * prices and text from here.
 */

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
  oak: {
    name: 'Oak door',
    label: 'Oak',
    gloss: 'It opens for friends.',
    flavour:
      'Hung in an afternoon by Coblynau who measured the gap by lying down in it. The creatures of the hall know the trick of the latch. Mortals do not, and have never once tried it, and go straight to the axe. What you have bought is the time it takes them, and the noise.',
    notes: [
      'Goes in a gap one tile wide, with rock on both sides.',
      'Mortals break it unless there is a shorter way. It buys a few seconds, and they stand still for them.',
      'Coblynau mend it for a little gold when no mortal is near.',
    ],
    short: `${stats.oak.hp} strength. Mortals will usually break it.`,
    stats: stats.oak,
  },
  iron: {
    name: 'Iron-bound door',
    label: 'Iron',
    gloss: 'It makes an argument for the other corridor.',
    flavour:
      'Oak again, under as much iron as the hinges will carry. A mortal looks at it, looks at his axe, and thinks about the rest of the hall. If there is another way he takes it. If there is only rock he takes that, slowly, and you have a new corridor where you did not want one.',
    notes: [
      'Mortals go round by another corridor if there is one, so it chooses where they walk.',
      'With no other way and rock beside it, they will tunnel past, and the hole stays.',
      'Lock a door with another click and the hall’s creatures stop at it too. One locked away from the Hatchery will not wait for ever.',
    ],
    short: `${stats.iron.hp} strength. Mortals go round it if they can, by corridor or by rock.`,
    stats: stats.iron,
  },
};

export const DOOR_ORDER: readonly DoorKind[] = ['oak', 'iron'];
export const isDoor = (k: string): k is DoorKind => k in DOORS;
/** They share the engines' section of the manual, after the last engine. */
export const MANUAL_DOORS_FIRST_PAGE = 36;
