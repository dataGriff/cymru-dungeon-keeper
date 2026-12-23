/** What an endless hall is worth, and how to tell somebody about it. */
import { SCORE, dayOfSeed } from '../data/endless';
import { inWords } from './book';
import type { GameState } from './game';

export interface Score {
  total: number;
  lines: { what: string; is: string }[];
}

/** Waves the hall has seen the back of. */
export const weathered = (s: GameState): number => s.wave - (s.waveActive ? 1 : 0);

/** Null for a hall that has an end: that is kept or it is not. */
export function scoreOf(s: GameState): Score | null {
  if (s.schedule.endless === undefined) return null;
  const { clean, whole } = s.book;
  const parts: [string, number][] = [
    [`${weathered(s)} waves weathered`, weathered(s) * SCORE.wave],
    [`${inWords(s.time)} kept`, Math.floor(s.time) * SCORE.second],
    [`${clean} with the Heart untouched`, clean * SCORE.clean],
    [`${whole} with nobody lost`, whole * SCORE.whole],
  ];
  return { total: parts.reduce((n, [, p]) => n + p, 0), lines: parts.map(([what, p]) => ({ what, is: inFigures(p) })) };
}

export const inFigures = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/** A result, short enough to paste anywhere. */
export function shareText(s: GameState): string {
  const score = scoreOf(s);
  const seed = s.schedule.endless ?? s.seed;
  const day = dayOfSeed(seed);
  const hall = s.level.id !== `sandbox-${seed}` ? s.level.name : day ? `Hall of the day, ${day}` : 'Sandbox';
  return `Steward of Annwn · ${hall}\n${inFigures(score?.total ?? 0)} points · ${weathered(s)} waves · ${inWords(s.time)}\nSeed ${seed}`;
}
