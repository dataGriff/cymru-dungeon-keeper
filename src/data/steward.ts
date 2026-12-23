/**
 * What the steward can do in person, beyond digging and building: the hand,
 * the horn, and words of power paid for in awen. Numbers and text live
 * together, and the sim, the toolbar, the manual panel, the printed manual
 * and the reference card all read them from here.
 */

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

const wordFigures = (k: WordKind, ...more: (readonly [string, string])[]): readonly (readonly [string, string])[] => [
  ['Awen', String(WORD_STATS[k].cost)],
  ['Rest', `${WORD_STATS[k].cooldown}s`],
  ...more,
];

export const MEANS: Record<MeansKind, MeansEntry> = {
  hand: {
    kind: 'hand',
    name: 'The Hand',
    label: 'Hand',
    gloss: 'Yours. Arawn left you the use of it.',
    flavour:
      'A steward may pick up anything that sleeps under this roof, out of its bed, its dinner or the middle of a fight, and put it down where it is wanted. Nobody enjoys it. They arrive with their ears ringing and stand about for a moment wondering which way they were facing, and a mortal who is quick can make something of that.',
    notes: [
      'Holds three. The last one lifted is the first set down; right-click sets them all down together.',
      'Only onto floor or a room the hall can walk to, and never within two tiles of a mortal.',
      'A creature in the hand does not eat, heal or draw pay, and cannot be hit. Set down, it is dazed for a second and will not be lifted again for four.',
    ],
    figures: [
      ['Holds', '3'],
      ['Daze', `${HAND.daze}s`],
      ['Again', `${HAND.settle}s`],
      ['Cost', 'None'],
    ],
    short: 'Lift a creature, even out of a fight, and set it down. Holds three. Not within two tiles of a mortal.',
  },
  horn: {
    kind: 'horn',
    name: 'The Horn',
    label: 'Horn',
    gloss: 'One long note, and everything with teeth looks up.',
    flavour:
      "It is not Arawn's horn; he took that one. It is the one that hung behind it, and the hounds are polite enough not to say so. Plant it in the floor and it goes on sounding by itself, and what hears it will come and stand near it and fight there, and nowhere else, until you take it up again. It is bound in silver and the silver wears.",
    notes: [
      `${HORN.cost} gold for every ${HORN.seconds} seconds it stands. Take it up when the stair is quiet.`,
      'A creature on its way to the horn will not stop to fight. That makes it a way out as well as a way in.',
      'The Gwyllgi will stand in a corridor if there is one near. The Pwca comes when it is ready. The hungry eat first, and the angry do not come at all.',
    ],
    figures: [
      ['Cost', `${HORN.cost}g / ${HORN.seconds}s`],
      ['Holds', `${HORN.hold} tiles`],
    ],
    short: `Creatures gather at it and fight only there. ${HORN.cost} gold every ${HORN.seconds} seconds.`,
  },
  mend: {
    kind: 'mend',
    name: 'Iachâd',
    label: 'Mend',
    gloss: 'Healing. Said quietly, close to the ear.',
    flavour:
      'The first word any steward is trusted with, because it is hard to do harm with it. The wound closes from the inside, which is a peculiar thing to watch, and the creature gives you a look as if you had been the one to open it.',
    notes: ['Gives one creature back a third of its full vigour, in a fight or out of it.', 'Speak it near a crowd and it finds the worst hurt.'],
    figures: wordFigures('mend', ['Mends', 'A third']),
    short: 'One creature gets a third of its vigour back.',
  },
  dark: {
    kind: 'dark',
    name: 'Tywyllwch',
    label: 'Dark',
    gloss: 'Darkness. Torches take it personally.',
    flavour:
      'Every light the mortals carry goes out at once, and so does every light the hall had been showing them out of courtesy. They are brave men, on the whole, but they were brave at the top of the stair, where they could see their own feet.',
    notes: [
      `Shakes every mortal within ${DARK.radius} tiles at once, and goes on shaking any who stay in it for ${DARK.seconds} seconds.`,
      'It breaks nerve, not bones. Use it when their friends have already begun to fall.',
      'The Heart keeps its own light.',
    ],
    figures: wordFigures('dark', ['Reach', `${DARK.radius} tiles`], ['Lasts', `${DARK.seconds}s`]),
    short: `Puts out the lights around mortals within ${DARK.radius} tiles and shakes their nerve.`,
  },
  haste: {
    kind: 'haste',
    name: 'Brys',
    label: 'Haste',
    gloss: 'Hurry. The Coblynau know the word and resent it.',
    flavour:
      'There is no polite form. Every Coblyn in the hall hears it at once, says something in the old tongue about the steward’s mother, and then digs, carries and builds as though the roof were coming down, which in their experience it generally is.',
    notes: [`Coblynau walk, dig and build at twice the pace for ${HASTE.seconds} seconds.`, 'It needs no aiming. They also run away twice as fast.'],
    figures: wordFigures('haste', ['Lasts', `${HASTE.seconds}s`]),
    short: `Coblynau work twice as fast for ${HASTE.seconds} seconds.`,
  },
  fall: {
    kind: 'fall',
    name: 'Cwymp',
    label: 'Fall',
    gloss: 'A fall of rock. Stand somewhere else.',
    flavour:
      'The roof has been wanting to do this for years. One tile of it comes down and is a wall again, as solid as the day before the Coblynau got at it. Mortals will dig through in their own time, or go round by a way you like better. The Coblynau will want to know whether you mean them to dig it all out again.',
    notes: [
      'Turns one tile of open floor back into rock. Dig it out again whenever you like.',
      'It will not fall on anything: not a creature, a mortal, a room, an engine, gold or the horn.',
      'Mortals tunnel at a quarter pace, and weigh the digging against the walk.',
    ],
    figures: wordFigures('fall', ['Size', '1 tile']),
    short: 'One empty floor tile becomes rock again.',
  },
};

export const MANUAL_MEANS_FIRST_PAGE = 38;
