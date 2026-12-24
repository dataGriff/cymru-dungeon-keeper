/** How hard a campaign hall is: the sort of year it is in. Nothing here changes what a blow does. */
import type { HeroKind } from './bestiary';
import type { Level } from './levels';
import { line, say, worded } from '../lang/say.ts';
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
  worded('years.quiet', { key: 'quiet', gold: 50, grace: 35, pace: 1 }),
  worded('years.common', { key: 'common', gold: 0, grace: 20, pace: 1 }),
  worded('years.bad', { key: 'bad', gold: -10, grace: 12, pace: 0.8 }),
];
export const yearOf = (key: YearKey): Year => YEARS.find((y) => y.key === key) ?? YEARS[1]!;
export const isYear = (v: unknown): v is YearKey => YEARS.some((y) => y.key === v);

type Hall = Pick<Level, 'startGold' | 'schedule' | 'worse'>;
/** Who else is in every wave but the first in a bad year, unless the level says otherwise. */
const WORSE: readonly HeroKind[] = ['knight', 'harper'];
const worseIn = (level: Hall): readonly HeroKind[] => level.worse ?? WORSE;

/** Exactly what it does to this hall, for the menu. */
export function yearText(level: Hall, key: YearKey): string {
  const v = { gold: goldIn(level, key), grace: yearOf(key).grace };
  if (key === 'common') return say('years.common.does', v);
  if (key === 'quiet') return say(level.schedule.waves.slice(1).some((w) => w.heroes.includes('harper')) ? 'years.quiet.harpers' : 'years.quiet.knights', v);
  const [one, two] = worseIn(level).map((k) => line(`beasts.${k}.name`));
  return two ? say('years.bad.two', { ...v, one: one!, two }) : say('years.bad.one', { ...v, one: one! });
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
