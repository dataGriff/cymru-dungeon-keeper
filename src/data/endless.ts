/** Waves for as long as the hall stands, made from a seed. The same seed always sends the same mortals. */
import type { HeroKind } from './bestiary';
import { type Line, line, sayLine } from '../lang/say.ts';
import { mulberry32, randInt } from '../sim/rng.ts';
import { FIRST_WAVE_AT, WAVE_INTERVAL, type WaveSchedule, type WaveSpec } from './waves.ts';

export const ENDLESS = {
  /** What a wave has to spend: this, and this again for every wave. */
  purse: 2,
  more: 0.9,
  /** The most mortals in one wave. After that they get no more numerous, only harder. */
  crowd: 16,
  /** Each wave comes this much sooner after the last, down to the least there is, in seconds. */
  sooner: 1.5,
  least: 32,
  /** From this wave on, each has more vigour than the last. */
  hardyFrom: 9,
  hardy: 0.07,
  /** From this wave, every third comes through two Gates, if the hall has them. */
  bothFrom: 6,
  /** From this wave, every third has a raider with a name. */
  namedFrom: 8,
} as const;

/** What each costs a wave, the first wave he is in, and the most of him there can be. */
const COMERS: readonly { kind: HeroKind; cost: number; from: number; most: number }[] = [
  { kind: 'knight', cost: 1, from: 1, most: 6 },
  { kind: 'priest', cost: 1, from: 2, most: 3 },
  { kind: 'robber', cost: 1, from: 3, most: 3 },
  { kind: 'harper', cost: 1.5, from: 4, most: 2 },
  { kind: 'lord', cost: 2.5, from: 4, most: 2 },
  { kind: 'sapper', cost: 1.5, from: 5, most: 2 },
  { kind: 'relic', cost: 2.5, from: 6, most: 1 },
];
const NAMED: readonly HeroKind[] = ['amaethon', 'gwydion', 'hafgan'];
const NAMED_COST = 3;

/** Wave `n` of a seed, counting from 1. */
export function endlessWave(seed: number, n: number, gates: number): WaveSpec {
  const rng = mulberry32((seed ^ Math.imul(n, 0x9e3779b1)) >>> 0);
  rng(); // the first number of nearby seeds is much alike
  let purse = ENDLESS.purse + ENDLESS.more * n;
  const heroes: HeroKind[] = [];
  const add = (kind: HeroKind, cost: number): void => {
    heroes.push(kind);
    purse -= cost;
  };
  if (n >= ENDLESS.namedFrom && (n - ENDLESS.namedFrom) % 3 === 0) add(NAMED[((n - ENDLESS.namedFrom) / 3) % NAMED.length]!, NAMED_COST);
  add('knight', 1); // somebody has to go first
  // Most of it on whoever may come by now, and the change on levies.
  for (let spare = n === 1 ? 1 : 1.5; purse > spare && heroes.length < ENDLESS.crowd; ) {
    const who = COMERS.filter((c) => n >= c.from && c.cost <= purse && heroes.filter((k) => k === c.kind).length < c.most);
    if (who.length === 0) break;
    const c = who[randInt(rng, 0, who.length - 1)]!;
    add(c.kind, c.cost);
    spare += 0.1;
  }
  while (purse >= 0.5 && heroes.length < ENDLESS.crowd) add('levy', 0.5);
  const hardy = 1 + Math.max(0, n - ENDLESS.hardyFrom + 1) * ENDLESS.hardy;
  return {
    at: endlessTime(n),
    gate: randInt(rng, 0, Math.max(0, gates - 1)),
    heroes,
    ...(hardy > 1 ? { hardy } : {}),
    ...(gates > 1 && n >= ENDLESS.bothFrom && n % 3 === 0 ? { both: true as const } : {}),
  };
}

/** When wave `n` is due. */
export function endlessTime(n: number): number {
  let at = FIRST_WAVE_AT;
  for (let i = 2; i <= n; i++) at += Math.max(ENDLESS.least, WAVE_INTERVAL - ENDLESS.sooner * (i - 2));
  return at;
}

/** The waves themselves are drawn up as they are wanted (see `drawUp` in sim/game.ts). */
export const endlessSchedule = (seed: number): WaveSchedule => ({ name: 'Endless', waves: [], endless: seed });

/** What an endless hall is worth. */
export const SCORE = { wave: 100, second: 1, clean: 50, whole: 50 } as const;

/** Today's hall, everywhere: the date in Greenwich, read as a number. */
export const seedOfDay = (when: Date): number => when.getUTCFullYear() * 10000 + (when.getUTCMonth() + 1) * 100 + when.getUTCDate();

/** The day a seed is the hall of, or null for a seed that is only a number. */
export const dayOfSeed = (seed: number): string | null => {
  const day = dayLine(seed);
  return day && sayLine(day);
};
export function dayLine(seed: number): Line | null {
  const [y, m, d] = [Math.floor(seed / 10000), Math.floor(seed / 100) % 100, seed % 100];
  if (y < 2020 || y > 2199 || seedOfDay(new Date(Date.UTC(y, m - 1, d))) !== seed) return null;
  return line('date', { d, month: line(`months.${m as 1}`), y: String(y) });
}
