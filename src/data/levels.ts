/**
 * Levels are data: a map drawn in ASCII, the starting purse, which denizens
 * may answer the portal, the wave schedule, and how the level is won.
 *
 * Map legend:  # rock   * gold seam   . floor   H Heart   P Portal   G Gate
 *              L Lair   F Hatchery    T Treasury   W Pool   S Sparring Floor   C Cells   K Cauldron
 * A level may also set goldFraction to sprinkle seams into plain rock.
 */
import { type Ending, PLAIN } from './endings.ts';
import { type Task, taskErrors } from './tasks.ts';
import type { RoomKey } from './rooms';
import type { BeastKind, HeroKind } from './bestiary';
import { WORD_ORDER, type WordKind, isWord } from './steward';
import { CAIRN, SIEGE, type WaveSchedule, waveComposition, waveTime } from './waves';

export type WinCondition =
  /** Clear every wave on the schedule. */
  | { kind: 'waves' }
  /** Hold the Heart until the Hunt returns at `at` seconds; then the hounds do the rest. */
  | { kind: 'hunt'; at: number };

export interface Level {
  id: string;
  name: string;
  /** One paragraph, in the manual's voice, shown before the level. */
  briefing: string;
  /** The new idea this level teaches, for the level select. */
  lesson: string;
  width: number;
  height: number;
  rows: string[];
  startGold: number;
  /** Fraction of plain rock that becomes gold seam (0 for hand-placed seams only). */
  goldFraction: number;
  /** Denizens the portal may send. Coblynau always come. */
  allowed: BeastKind[];
  /** Rooms the steward may not build here yet. */
  without?: readonly RoomKey[];
  /** Words of power the steward may speak here; all of them if left out. */
  words?: readonly WordKind[];
  schedule: WaveSchedule;
  /** Who else is in every wave but the first in a bad year (see years.ts). */
  worse?: readonly HeroKind[];
  win: WinCondition;
  /** Asked for besides, up to three (see tasks.ts). */
  tasks?: readonly Task[];
  /** What is said at the end. A hall without its own gets the plain words in endings.ts. */
  ending?: { won: Ending; lost: Ending };
}

export const LEGEND = {
  '#': 'rock',
  '*': 'gold',
  '.': 'floor',
  H: 'heart',
  P: 'portal',
  G: 'gate',
  L: 'lair',
  F: 'hatchery',
  T: 'treasury',
  W: 'pool',
  S: 'sparring',
  C: 'cells',
  K: 'cauldron',
} as const;
export type LegendChar = keyof typeof LEGEND;

/** Build a rows array of solid rock with a 5x5 chamber, like the POC's start layout. */
function cairnRows(w: number, h: number): string[] {
  const rows = Array.from({ length: h }, () => '#'.repeat(w).split(''));
  const hx = 3;
  const hy = 8;
  for (let y = hy - 2; y <= hy + 2; y++) for (let x = hx - 2; x <= hx + 2; x++) (rows[y] as string[])[x] = '.';
  (rows[hy] as string[])[hx] = 'H';
  (rows[hy - 2] as string[])[hx - 2] = 'P';
  (rows[8] as string[])[w - 1] = 'G';
  (rows[8] as string[])[w - 2] = '.';
  return rows.map((r) => r.join(''));
}

/** Errors in a level definition, empty if it is sound. Run at build time by the tests. */
export function validateLevel(level: Level): string[] {
  const errors: string[] = [];
  if (!level.id || !/^[a-z0-9-]+$/.test(level.id)) errors.push('id must be kebab-case');
  if (level.rows.length !== level.height) errors.push(`height ${level.height} but ${level.rows.length} rows`);
  let hearts = 0;
  let portals = 0;
  let gates = 0;
  level.rows.forEach((row, y) => {
    if (row.length !== level.width) errors.push(`row ${y} has ${row.length} chars, width is ${level.width}`);
    for (const ch of row) {
      if (!(ch in LEGEND)) errors.push(`row ${y}: unknown tile '${ch}'`);
      if (ch === 'H') hearts++;
      if (ch === 'P') portals++;
      if (ch === 'G') gates++;
    }
  });
  if (hearts !== 1) errors.push(`exactly one Heart required, found ${hearts}`);
  if (portals < 1) errors.push('a Portal is required');
  if (gates < 1) errors.push('at least one Gate is required');
  if (level.startGold < 0) errors.push('startGold must not be negative');
  if (level.goldFraction < 0 || level.goldFraction > 1) errors.push('goldFraction must be 0..1');
  if (level.schedule.waves.length === 0 && level.win.kind === 'waves') errors.push('a waves win needs at least one wave');
  level.schedule.waves.forEach((w, i) => {
    if (w.gate >= gates) errors.push(`wave ${i + 1} uses gate ${w.gate} but there are ${gates}`);
    if (i > 0 && w.at <= (level.schedule.waves[i - 1]?.at ?? 0)) errors.push(`wave ${i + 1} is not after wave ${i}`);
  });
  if (level.win.kind === 'hunt' && level.win.at <= 0) errors.push('hunt time must be positive');
  for (const w of level.words ?? []) if (!isWord(w)) errors.push(`unknown word '${String(w)}'`);
  errors.push(...taskErrors(level.tasks));
  if (!level.briefing) errors.push('briefing is required');
  return errors;
}

export const ALL_DENIZENS: BeastKind[] = ['cwn', 'pwca', 'gwyllgi', 'ceffyl', 'afanc', 'teg'];

export const THE_CAIRN: Level = {
  id: 'cairn',
  name: 'The Cairn',
  briefing:
    'The hall under the cairn is small, dry, and dug by better stewards than you. Arawn has ridden out with the Hunt and left the keys on the Heart. Three waves of mortals have heard. Dig, build a Lair and a Hatchery for the hounds, keep the Heart, and read the manual.',
  lesson: 'Hounds first. Then gold. Then a dog for the corridor.',
  width: 24,
  height: 16,
  rows: cairnRows(24, 16),
  startGold: 150,
  goldFraction: 0.09,
  allowed: ['cwn', 'gwyllgi', 'teg'],
  without: ['cells', 'cauldron'],
  words: ['mend'],
  schedule: CAIRN,
  tasks: [{ kind: 'heart', n: 100 }, { kind: 'losses', n: 0 }, { kind: 'called', n: 2 }],
  win: { kind: 'waves' },
  ending: {
    won: {
      title: 'The hall stands.',
      text: 'The third wave has broken on the hounds and the stair is quiet. It was a small war in a small hall, and both are still yours. When Arawn sends to ask, say that the fires are lit.',
    },
    lost: {
      title: 'The Heart is struck.',
      text: 'It was a small hall under a small hill, and a few farmers and a knight have put it out. The manual has known better stewards do worse on their first night, and has the goodness not to say who.',
    },
  },
};

export const THE_SEAM: Level = {
  id: 'seam',
  name: 'The Seam',
  briefing:
    'This hall is poor. The rock here was worked out by the old Coblynau and what is left is thin, so every coin must be carried to a vault before it is yours, and the mortals know the way to a pile as well as you do. Build the Treasury early and keep it near the Heart. A Pwca will come for it, which is a compliment of a sort, and so will a man with a sack, which is not.',
  lesson: 'Gold is only gold in a vault, and a Pwca counts it too.',
  width: 24,
  height: 16,
  rows: [
    '########################',
    '########################',
    '###**###################',
    '###..###########*#######',
    '###..#######............',
    '#P....###########.#####G',
    '#.....####*######.#####.',
    '#..H...........##.......',
    '#.....####*#####.#######',
    '#.....####*#####.#######',
    '###.....########.#######',
    '####*###########.#######',
    '####*###########.#######',
    '################........',
    '########################',
    '########################',
  ],
  startGold: 90,
  goldFraction: 0,
  allowed: ['cwn', 'pwca', 'gwyllgi', 'teg'],
  without: ['cells', 'cauldron'],
  words: ['mend', 'haste'],
  schedule: {
    name: 'The Seam',
    waves: [
      { at: 50, gate: 0, heroes: ['knight', 'levy', 'levy'] },
      { at: 110, gate: 0, heroes: ['knight', 'priest', 'robber', 'levy', 'levy'] },
      { at: 170, gate: 0, heroes: ['knight', 'knight', 'priest', 'robber', 'levy', 'levy', 'levy'] },
    ],
  },
  tasks: [{ kind: 'vault' }, { kind: 'hoard', n: 100 }, { kind: 'bare' }],
  win: { kind: 'waves' },
  ending: {
    won: {
      title: 'Every coin counted.',
      text: 'The last of them is gone, and what is in the vault is yours, less what the Pwca counted for itself. The old Coblynau said there was nothing left here worth digging. Somebody should tell them.',
    },
    lost: {
      title: 'The lamps go out.',
      text: 'There was never much gold in this rock, and now there is nobody to dig it. The mortals had expected more, and have said so to each other all the way up the stair.',
    },
  },
};

export const THE_POOL: Level = {
  id: 'pool',
  name: 'The Pool',
  briefing:
    'Water has found the hall: two black pools, cold enough to take the skin off a hand, and something has been composing its grievances at the bottom of the deeper one. Dig to the water and the Afanc will consider you; lay a third Pool tile and the Ceffyl Dŵr will consider the Afanc. The lord of the cantref above has come to see about the noise, and he has hired a miner who does not care for corridors. And somebody has seen a big man with mud on his boots, asking what sort of dogs you keep.',
  lesson: 'The water-beasts, and what they think of each other.',
  width: 32,
  height: 20,
  rows: [
    '################################',
    '################################',
    '####WW##########################',
    '#####################*##########',
    '#########*####################G#',
    '##P.....######################.#',
    '##......######*###############.#',
    '##..H.......###.....##########.#',
    '##......######.....###.....#...#',
    '##......####*......###.#######.#',
    '#######.##########.##..#..##...#',
    '#######.##########.##.....#....#',
    '#######......#####.##..##......#',
    '############.#####.#######.#####',
    '####WW######.............*.#####',
    '##############################G#',
    '##############################.#',
    '##############################.#',
    '################################',
    '################################',
  ],
  startGold: 180,
  goldFraction: 0.05,
  allowed: ALL_DENIZENS,
  without: ['cauldron'],
  words: ['mend', 'dark', 'haste'],
  schedule: {
    name: 'The Pool',
    waves: [
      { at: 45, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy', 'levy'] },
      { at: 105, gate: 1, heroes: ['knight', 'knight', 'priest', 'sapper', 'levy', 'levy', 'levy'] },
      { at: 165, gate: 0, heroes: ['lord', 'priest', 'knight', 'knight', 'robber', 'levy', 'levy', 'levy'] },
      { at: 225, gate: 1, heroes: ['lord', 'knight', 'knight', 'knight', 'sapper', 'amaethon', 'priest', 'levy', 'levy', 'levy'] },
    ],
  },
  tasks: [{ kind: 'company', n: 4 }, { kind: 'taken', n: 2 }, { kind: 'hounds' }],
  win: { kind: 'waves' },
  ending: {
    won: {
      title: 'The water is still.',
      text: 'The lord of the cantref came about the noise, and there is no more noise. Whatever is at the bottom of the deeper pool has asked that it be kept that way.',
    },
    lost: {
      title: 'The water keeps it.',
      text: 'Steel found the Heart, and the pools have come up over the floor to cover what is left. The Afanc is composing something about it, and it does not come out of it badly.',
    },
  },
};

export const THE_FAIR_COURT: Level = {
  id: 'fair-court',
  name: 'The Fair Court',
  briefing:
    'The Tylwyth Teg have taken an interest, which is never free. Their emissary will come whenever the vault is worth a visit, and it will sell you a ward on the Gate or a blessing on the hall at prices it considers fair. The mortals, meanwhile, have found a saint, or part of one. Nothing of yours will fight near the box he is carried in. There is a harper with them too, and tired hounds are fond of music. Kill the bearer first, from outside the circle, see that everyone has slept, and do not let the Pwca near the emissary.',
  lesson: 'Terms with the Fair Folk; the hush of a relic.',
  width: 32,
  height: 20,
  rows: [
    '################################',
    '################################',
    '#####################*##########',
    '######*#########################',
    '#P......#####*################G#',
    '#.......######################.#',
    '#..H....#######.........#.....##',
    '#.......#######.#######.#.######',
    '#.......#######.#######.#.######',
    '####.##########.#######...######',
    '####.###*######.################',
    '####............################',
    '################.###############',
    '################.###*###########',
    '################.##########*####',
    '################...............G',
    '#####WWW########################',
    '#####WWW###########*############',
    '################################',
    '################################',
  ],
  startGold: 200,
  // Another knight here only gives the rest somebody to run after.
  worse: ['relic', 'harper'],
  goldFraction: 0.05,
  allowed: ALL_DENIZENS,
  schedule: {
    name: 'The Fair Court',
    waves: [
      { at: 45, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy'] },
      { at: 100, gate: 1, heroes: ['knight', 'priest', 'relic', 'levy', 'levy'] },
      { at: 155, gate: 0, heroes: ['lord', 'knight', 'harper', 'sapper'] },
      { at: 215, gate: 1, heroes: ['lord', 'knight', 'harper', 'priest', 'relic', 'robber', 'gwydion'] },
    ],
  },
  tasks: [{ kind: 'terms' }, { kind: 'shrine' }, { kind: 'losses', n: 3 }],
  win: { kind: 'waves' },
  ending: {
    won: {
      title: 'The terms are met.',
      text: 'The box and the harp have both stopped, and the cantref is out of lords for this year. The Fair Folk thought it very well done, and will say so for ever, which is the difficulty with them.',
    },
    lost: {
      title: 'The Court rises.',
      text: 'The Heart went out in the middle of a verse. The Fair Folk had left some time before, as they do, and taken the good weather with them.',
    },
  },
};

export const THE_HUNT_RETURNS: Level = {
  id: 'hunt-returns',
  name: 'The Hunt Returns',
  briefing:
    'Word has come down the stair ahead of the mortals: Arawn is riding home, and the Hunt with him, and they will be at the Gate in a little under five minutes. Every lord with a grudge and a priest with a relic has heard the same and means to be at the Heart first, and so does the one king in Annwn who is not Arawn. You do not have to win. You have to hold. When the horns sound, get out of the way of the hounds.',
  lesson: 'Hold until the horns.',
  width: 32,
  height: 20,
  rows: [
    '################################',
    '################################',
    '##########*#####################',
    '####*#########*###############G#',
    '#P........####################.#',
    '#.........#######*############.#',
    '#....H.........##..............#',
    '#.........#####.#.######.#######',
    '#.........#####.#.######.#######',
    '####.##########.#.####*#.#######',
    '####.######*###...####...#######',
    '####.##########.######.#########',
    '####.......###........#.########',
    '##########.###########.#....####',
    '#####WWW##.............#.#.#####',
    '#####WWW##############.#.#.#####',
    '######################...#.....G',
    '##############*#################',
    '################################',
    '################################',
  ],
  startGold: 220,
  goldFraction: 0.06,
  allowed: ALL_DENIZENS,
  schedule: {
    name: 'The Hunt Returns',
    waves: [
      { at: 40, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy', 'levy'] },
      { at: 90, gate: 1, heroes: ['knight', 'knight', 'knight', 'priest', 'relic', 'levy', 'levy'] },
      { at: 140, gate: 0, heroes: ['lord', 'priest', 'knight', 'knight', 'knight', 'sapper', 'robber', 'harper'] },
      { at: 190, gate: 1, heroes: ['lord', 'lord', 'priest', 'harper', 'relic', 'knight', 'knight', 'knight', 'knight'] },
      { at: 240, gate: 0, heroes: ['hafgan', 'lord', 'knight', 'knight', 'knight', 'knight', 'sapper', 'priest', 'harper', 'relic', 'robber'] },
    ],
  },
  tasks: [{ kind: 'king' }, { kind: 'heart', n: 80 }, { kind: 'taken', n: 3 }],
  win: { kind: 'hunt', at: 285 },
  ending: {
    won: {
      title: 'Arawn is home.',
      text: 'The horns stop. The last of the mortals is somewhere up the stair with the hounds behind him, and Arawn, lord of Annwn, comes down with the frost still on him and looks round his hall.',
    },
    lost: {
      title: 'He came home to this.',
      text: 'The horns were already on the road when the Heart went out. Arawn stood at the Gate for a while, and then took the hounds round by another hill.',
    },
  },
};

export const CAMPAIGN: readonly Level[] = [THE_CAIRN, THE_SEAM, THE_POOL, THE_FAIR_COURT, THE_HUNT_RETURNS];

export const levelById = (id: string): Level | undefined => CAMPAIGN.find((l) => l.id === id);

/**
 * Where a level stands in the campaign, or null for any other hall. Compared
 * by identity, so an editor hall that happens to be called "Cairn" earns no
 * campaign progress. Saves of campaign levels load the level itself.
 */
export function campaignIndexOf(level: Level): number | null {
  const i = CAMPAIGN.indexOf(level);
  return i < 0 ? null : i;
}

/** A siege on the Pool map, for free play. */
export const SIEGE_LEVEL: Level = { ...THE_POOL, id: 'siege', name: 'The Siege', schedule: SIEGE, briefing: 'Free play on the Pool. Two Gates, lords, and the bearer.', lesson: 'Everything at once.', words: WORD_ORDER, ending: PLAIN, tasks: [] };

/** The waves a sandbox keeps throwing: the classic shape, growing, forever. */
export function endlessSchedule(waves = 12): WaveSchedule {
  return {
    name: 'Endless',
    waves: Array.from({ length: waves }, (_, i) => {
      const n = i + 1;
      const heroes = [...waveComposition(Math.min(n, 4))];
      if (n >= 3) heroes.push('levy', 'levy');
      if (n >= 5) heroes.push('lord');
      if (n >= 6 && n % 2 === 0) heroes.push('relic');
      return { at: waveTime(n), gate: i % 2, heroes };
    }),
  };
}
