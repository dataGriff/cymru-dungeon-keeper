/** One level of the table to a test file, so that they are played side by side. */
import { expect, it } from 'vitest';
import { levelById } from '../../data/levels';
import { type Row, STRATEGIES, STRATEGY_KEYS, type StrategyKey, measure, tableOf } from '../measure';

/** Games to a plan. `task balance N=40` plays more; the ranges are for this many. */
const GAMES = 12;
const n = Number(process.env.N ?? GAMES);
const seeds = Array.from({ length: n }, (_, i) => 700001 + i * 13);

/**
 * The share of games each plan should win, least and most. Twelve games are
 * few: a plan that wins half can come out anywhere from a quarter to three
 * quarters. So these are wide, and catch a level that has changed, not one
 * that has moved a little.
 */
export type Ranges = Record<StrategyKey, readonly [least: number, most: number]>;

export function playLevel(id: string, ranges: Ranges): void {
  const level = levelById(id);
  if (!level) throw new Error(`no level ${id}`);
  it(`${level.name} is as hard as it is meant to be`, () => {
    const rows = STRATEGY_KEYS.map((k): [StrategyKey, Row] => [k, measure(level, k, seeds)]);
    console.log(`${tableOf(level, rows)}\n`);
    const out = rows.flatMap(([k, r]) => {
      const [least, most] = ranges[k];
      const won = r.wins / r.games;
      return won < least || won > most ? [`${STRATEGIES[k].what}: won ${r.wins} of ${r.games}, should be ${least * 100}% to ${most * 100}%`] : [];
    });
    expect(out).toEqual([]);
  }, 60000 * Math.ceil(n / GAMES) * 3);
}
