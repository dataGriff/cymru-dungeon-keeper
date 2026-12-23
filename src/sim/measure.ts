/** The campaign played by the scripted steward: how each plan does on each level. `task balance` prints it. */
import type { Level } from '../data/levels';
import { type YearKey, yearOf } from '../data/years';
import { isCreature, isHero } from './entities';
import { type Buy, ENGINES_ONLY, EVERYTHING, MIXED, NOTHING_MORE, type PlannerOptions, ROOMS_ONLY, playOut } from './planner';

interface Strategy {
  what: string;
  then: readonly Buy[];
  opts?: PlannerOptions;
}

/** Every plan has the same opening: beds, a larder and a vault. */
export const STRATEGIES = {
  opening: { what: 'The opening, then nothing', then: [] },
  neither: { what: "The Gwyllgi's rooms, then nothing", then: NOTHING_MORE },
  rooms: { what: 'More rooms', then: ROOMS_ONLY },
  engines: { what: 'Engines, no more rooms', then: ENGINES_ONLY },
  mixed: { what: "The Gwyllgi's rooms and engines", then: MIXED },
  person: { what: 'All of it, with the hand, Mend and trades', then: EVERYTHING, opts: { inPerson: true } },
  hasty: { what: 'The same, calling each wave early', then: EVERYTHING, opts: { inPerson: true, calls: true } },
} satisfies Record<string, Strategy>;
export type StrategyKey = keyof typeof STRATEGIES;
export const STRATEGY_KEYS = Object.keys(STRATEGIES) as StrategyKey[];

export interface Row {
  games: number;
  wins: number;
  /** The rest are averages of every game, won or lost. */
  heart: number;
  /** Creatures that died, left or were taken. */
  lost: number;
  gold: number;
  /** Share of the time with no mortal in the hall. */
  quiet: number;
}

export function measure(level: Level, strategy: StrategyKey, seeds: readonly number[], year: YearKey = 'common'): Row {
  const { then, opts }: Strategy = STRATEGIES[strategy];
  const sum = { wins: 0, heart: 0, lost: 0, gold: 0, quiet: 0 };
  for (const seed of seeds) {
    const seen = new Set<number>();
    let ticks = 0;
    let quiet = 0;
    const s = playOut(level, then, seed, { ...opts, year }, (now) => {
      ticks += 1;
      if (!now.entities.some(isHero)) quiet += 1;
      for (const e of now.entities) if (isCreature(e)) seen.add(e.id);
    });
    for (const e of [...s.entities, ...s.hand]) seen.delete(e.id);
    sum.wins += s.status === 'won' ? 1 : 0;
    sum.heart += Math.max(0, s.heartHp);
    sum.lost += seen.size;
    sum.gold += s.gold;
    sum.quiet += quiet / ticks;
  }
  const n = seeds.length;
  return { games: n, wins: sum.wins, heart: sum.heart / n, lost: sum.lost / n, gold: sum.gold / n, quiet: sum.quiet / n };
}

/** The table, in Markdown, so that it can go straight into docs/balance.md. */
export function tableOf(level: Level, rows: readonly (readonly [StrategyKey, Row])[], year: YearKey = 'common'): string {
  const line = ([k, r]: readonly [StrategyKey, Row]): string =>
    `| ${STRATEGIES[k].what} | ${r.wins} of ${r.games} (${Math.round((100 * r.wins) / r.games)}%) | ${r.heart.toFixed(0)} | ${r.lost.toFixed(1)} | ${r.gold.toFixed(0)} | ${(100 * r.quiet).toFixed(0)}% |`;
  return [`### ${level.name}${year === 'common' ? '' : `, ${yearOf(year).name.toLowerCase()}`}`, '', '| Plan | Won | Heart left | Creatures lost | Gold unspent | Quiet |', '| --- | --- | --- | --- | --- | --- |', ...rows.map(line)].join('\n');
}
