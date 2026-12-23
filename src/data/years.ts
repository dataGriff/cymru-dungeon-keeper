/** How hard a campaign hall is: the sort of year it is in. Nothing here changes what a blow does. */
import { BESTIARY, type HeroKind } from './bestiary';
import type { Level } from './levels';
import type { WaveSchedule, WaveSpec } from './waves';

export type YearKey = 'quiet' | 'common' | 'bad';

export interface Year {
  key: YearKey;
  name: string;
  /** Added to the gold the level starts with. */
  gold: number;
  /** The least time between the hall going quiet and the next wave, in seconds. */
  grace: number;
  /** What every wave's time is multiplied by. */
  pace: number;
}

export const YEARS: readonly Year[] = [
  { key: 'quiet', name: 'A quiet year', gold: 50, grace: 35, pace: 1 },
  { key: 'common', name: 'A common year', gold: 0, grace: 20, pace: 1 },
  { key: 'bad', name: 'A bad year', gold: -10, grace: 12, pace: 0.8 },
];
export const yearOf = (key: YearKey): Year => YEARS.find((y) => y.key === key) ?? YEARS[1]!;
export const isYear = (v: unknown): v is YearKey => YEARS.some((y) => y.key === v);

type Hall = Pick<Level, 'startGold' | 'schedule' | 'worse'>;
/** Who else is in every wave but the first in a bad year, unless the level says otherwise. */
const WORSE: readonly HeroKind[] = ['knight', 'harper'];
const worseIn = (level: Hall): readonly HeroKind[] => level.worse ?? WORSE;

/** Exactly what it does to this hall, for the menu. */
export function yearText(level: Hall, key: YearKey): string {
  const y = yearOf(key);
  const gold = `Start with ${goldIn(level, key)} gold.`;
  const grace = `${y.grace} seconds of peace after a wave.`;
  if (key === 'common') return `${gold} ${grace} The waves as they were written.`;
  if (key === 'quiet') {
    const harpers = level.schedule.waves.slice(1).some((w) => w.heroes.includes('harper'));
    return `${gold} ${grace} ${harpers ? 'Every wave but the first is short of a Harper, or of a Knight if it has no Harper.' : 'Every wave but the first is a Knight short.'}`;
  }
  return `${gold} ${grace} Waves come a fifth sooner, and every one but the first has another ${worseIn(level).map((k) => BESTIARY[k].name).join(' and another ')}.`;
}

export const goldIn = (level: Hall, key: YearKey): number => Math.max(0, level.startGold + yearOf(key).gold);

function short(w: WaveSpec): WaveSpec {
  const harper = w.heroes.indexOf('harper');
  const who = harper < 0 ? w.heroes.indexOf('knight') : harper;
  return { ...w, heroes: w.heroes.filter((_, i) => i !== who) };
}

/** A level's waves as that year has them. */
export function wavesIn(level: Hall, key: YearKey): WaveSchedule {
  const { schedule } = level;
  if (key === 'common') return schedule;
  const { pace } = yearOf(key);
  return {
    ...schedule,
    waves: schedule.waves.map((w, i) => {
      const paced = { ...w, at: w.at * pace };
      if (i === 0) return paced;
      return key === 'quiet' ? short(paced) : { ...paced, heroes: [...w.heroes, ...worseIn(level)] };
    }),
  };
}
