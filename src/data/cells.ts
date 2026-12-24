/** What happens to mortals who are taken alive, and what the manual says of it. */
import type { HeroKind } from './bestiary';
import { worded } from '../lang/say.ts';

/** What may be done with a prisoner. */
export type Plan = 'ransom' | 'question' | 'persuade';
export const PLAN_ORDER: readonly Plan[] = ['ransom', 'question', 'persuade'];

export const PLANS: Record<Plan, { label: string; doing: string; seconds: number; text: string }> = {
  ransom: worded('plans.ransom', { seconds: 30 }),
  question: worded('plans.question', { seconds: 12 }),
  persuade: worded('plans.persuade', { seconds: 40 }),
};

/** What each is worth to somebody, on top of the purse he dropped. The raiders with names cannot be held. */
export const RANSOM: Partial<Record<HeroKind, number>> = { knight: 40, priest: 20, lord: 150, levy: 10, relic: 30, robber: 20, sapper: 25, harper: 25 };

/** Those who will not serve: one has a hall of his own, and the other has made his mind up. */
export const STUBBORN: readonly HeroKind[] = ['lord', 'relic'];

export const CELLS = {
  /** Seconds a beaten mortal lies on the floor before he dies of it. */
  down: 30,
  /** A Coblyn will not fetch him with another mortal this near. */
  clear: 4,
  /** Seconds between a prisoner's meals, and how long he lasts without one. */
  eats: 25,
  starves: 45,
  /** A creature this near a cell is guarding it. */
  guard: 3,
  /** How near a mortal must come to notice a cell nobody is guarding, and how long the lock takes him. */
  notice: 7,
  open: 3,
  /** How many knights come after a lord. A second one cost the Hunt more games than the ransom won. */
  party: 1,
  /** The day's pay of a mortal who serves. */
  wage: 6,
  /** Waves a prisoner knows about, past the next. */
  tells: 2,
} as const;

/** For those who come round to it and have to be called something. */
export const RECRUITS = ['Hywel', 'Rhys', 'Gruffudd', 'Madog', 'Tudur', 'Cadog', 'Einion', 'Llywarch', 'Meurig', 'Idwal'] as const;
