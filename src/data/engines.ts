/**
 * Engines of the Hall: what a Coblyn can build in a corridor and what it
 * does to whoever comes down it. The sim, the toolbar, the manual panel, the
 * printed manual and the reference card all read prices and text from here.
 */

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

const more = `${Math.round((EXPOSED - 1) * 100)}%`;

export const ENGINES: Record<EngineKind, EngineEntry> = {
  pit: {
    name: 'Pit',
    gloss: 'A hole with opinions.',
    flavour:
      'Dug by the Coblynau in an evening and covered with a lattice of lath and loose earth. A mortal who steps on it goes down to the waist, loses his dignity and some blood, and climbs out slower than he went in. The lattice only fools people once. The hole goes on being a hole.',
    notes: [
      `Hurts and slows. A slowed mortal takes ${more} more from every blow.`,
      'A boulder knocks mortals into any pit further along its run, even a broken one.',
      'Your own creatures know where it is. Mortals do not.',
    ],
    figures: [['Blow', String(stats.pit.damage)], ['Slow', `${stats.pit.effect}s`]],
    short: `${stats.pit.damage} damage and slows for ${stats.pit.effect}s.`,
    stats: stats.pit,
  },
  boulder: {
    name: 'Boulder',
    gloss: 'A round stone with somewhere to be.',
    flavour:
      'Rolled into place at the top of a straight corridor and held by a wedge the Coblynau know how to kick. When a mortal comes down the corridor the wedge goes and so does the stone. It does not stop for anyone. It also does not turn corners, which is worth remembering when laying corridors.',
    notes: [
      `Needs a straight run of floor; it rolls up to ${stats.boulder.effect} tiles.`,
      'Hits everything mortal in its path once. Your creatures step aside; the mortals do not.',
      'Dig a pit five or six tiles down the run, and it will put them in it.',
    ],
    figures: [['Blow', String(stats.boulder.damage)], ['Reach', `${stats.boulder.effect} tiles`]],
    short: `${stats.boulder.damage} damage, rolls ${stats.boulder.effect} tiles down a straight corridor, and knocks mortals into a pit on the way.`,
    stats: stats.boulder,
  },
  snare: {
    name: 'Cold iron snare',
    gloss: 'Iron, and cold, and waiting.',
    flavour:
      "Fair Folk cannot abide cold iron and neither, it turns out, can a knight's ankle. The snare holds for a count of six, and in the hall six seconds is a long time to stand still. Lay it where the hounds can reach and they will do the rest. Do not lay it where the emissary walks.",
    notes: [
      `Holds one mortal fast. A held mortal takes ${more} more from every blow.`,
      'It does no harm by itself. It wants company.',
      'The emissary will not forgive one.',
    ],
    figures: [['Hold', `${stats.snare.effect}s`]],
    short: `Holds one mortal for ${stats.snare.effect}s; offends the Fair Folk.`,
    stats: stats.snare,
  },
  bell: {
    name: 'Passing bell',
    gloss: 'It tolls. You know the rest.',
    flavour:
      'Stolen from a chapel that had stopped using it, and hung on a cord across the corridor at the height of a shin. A mortal who trips the cord rings himself in. Everything in the hall with teeth hears it, gets out of bed, and comes to see who has died, or is about to.',
    notes: [
      `Wakes every creature within ${BELL.range} tiles and brings it running.`,
      `It is rung for the dying. Mortals within ${BELL.dread} tiles lose some of their nerve.`,
      'Unlike the horn, nobody refuses it: the hungry and the angry come too.',
    ],
    figures: [['Heard', `${BELL.range} tiles`], ['Tolls', `${stats.bell.effect}s`]],
    short: `Wakes creatures within ${BELL.range} tiles and brings them running; mortals within ${BELL.dread} lose nerve.`,
    stats: stats.bell,
  },
  hoard: {
    name: 'False hoard',
    gloss: 'All that glisters.',
    flavour:
      'A crate, a cloth, and forty lead slugs painted by a Coblyn with a real gift for it. Mortals who came down the stair for the glory of the thing will remember an errand when they see it. They fill both hands. It takes them a while to bite one, and longer to agree on whose idea it was.',
    notes: [
      `Draws knights, lords and levies who pass within ${HOARD.range} tiles and holds them there with their hands full.`,
      'Priests are above such things, and the bearer has his hands full already.',
      'Nobody falls for it twice. Put it at the end of a boulder’s run.',
    ],
    figures: [['Seen', `${HOARD.range} tiles`], ['Hold', `${stats.hoard.effect}s`]],
    short: `Draws knights, lords and levies within ${HOARD.range} tiles and holds them for ${stats.hoard.effect}s, once each.`,
    stats: stats.hoard,
  },
};

export const ENGINE_ORDER: readonly EngineKind[] = ['pit', 'boulder', 'snare', 'bell', 'hoard'];
export const MANUAL_ENGINES_FIRST_PAGE = 31;
