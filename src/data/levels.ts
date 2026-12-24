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
import { worded } from '../lang/say.ts';
import type { BeastKind, HeroKind } from './bestiary';
import { WORD_ORDER, type WordKind, isWord } from './steward';
import { CAIRN, HERO_ROLES, SIEGE, type WaveSchedule } from './waves';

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
  const { endless } = level.schedule;
  if (endless !== undefined && !(Number.isSafeInteger(endless) && endless >= 0)) errors.push('the seed of an endless schedule must be a whole number');
  if (level.schedule.waves.length === 0 && endless === undefined && level.win.kind === 'waves') errors.push('a waves win needs at least one wave');
  level.schedule.waves.forEach((w, i) => {
    if (w.heroes.length === 0) errors.push(`wave ${i + 1} has nobody in it`);
    for (const k of w.heroes) if (!(k in HERO_ROLES)) errors.push(`wave ${i + 1}: unknown mortal '${String(k)}'`);
    if (!(w.at > 0)) errors.push(`wave ${i + 1} needs a time`);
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

export const THE_CAIRN: Level = worded('levels.cairn', {
  id: 'cairn',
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
});

export const THE_SEAM: Level = worded('levels.seam', {
  id: 'seam',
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
    name: 'seam',
    waves: [
      { at: 50, gate: 0, heroes: ['knight', 'levy', 'levy'] },
      { at: 110, gate: 0, heroes: ['knight', 'priest', 'robber', 'levy', 'levy'] },
      { at: 170, gate: 0, heroes: ['knight', 'knight', 'priest', 'robber', 'levy', 'levy', 'levy'] },
    ],
  },
  tasks: [{ kind: 'vault' }, { kind: 'hoard', n: 100 }, { kind: 'bare' }],
  win: { kind: 'waves' },
});

export const THE_POOL: Level = worded('levels.pool', {
  id: 'pool',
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
    name: 'pool',
    waves: [
      { at: 45, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy', 'levy'] },
      { at: 105, gate: 1, heroes: ['knight', 'knight', 'priest', 'sapper', 'levy', 'levy', 'levy'] },
      { at: 165, gate: 0, heroes: ['lord', 'priest', 'knight', 'knight', 'robber', 'levy', 'levy', 'levy'] },
      { at: 225, gate: 1, heroes: ['lord', 'knight', 'knight', 'knight', 'sapper', 'amaethon', 'priest', 'levy', 'levy', 'levy'] },
    ],
  },
  tasks: [{ kind: 'company', n: 4 }, { kind: 'taken', n: 2 }, { kind: 'hounds' }],
  win: { kind: 'waves' },
});

export const THE_FAIR_COURT: Level = worded('levels.court', {
  id: 'fair-court',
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
    name: 'court',
    waves: [
      { at: 45, gate: 0, heroes: ['knight', 'knight', 'levy', 'levy'] },
      { at: 100, gate: 1, heroes: ['knight', 'priest', 'relic', 'levy', 'levy'] },
      { at: 155, gate: 0, heroes: ['lord', 'knight', 'harper', 'sapper'] },
      { at: 215, gate: 1, heroes: ['lord', 'knight', 'harper', 'priest', 'relic', 'robber', 'gwydion'] },
    ],
  },
  tasks: [{ kind: 'terms' }, { kind: 'shrine' }, { kind: 'losses', n: 3 }],
  win: { kind: 'waves' },
});

export const THE_HUNT_RETURNS: Level = worded('levels.hunt', {
  id: 'hunt-returns',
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
    name: 'hunt',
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
});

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
export const SIEGE_LEVEL: Level = worded('levels.siege', { ...THE_POOL, id: 'siege', schedule: SIEGE, words: WORD_ORDER, ending: PLAIN, tasks: [] });
