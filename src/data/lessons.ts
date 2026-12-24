/** The first hall, taught by doing. The sim decides when each step is done (src/sim/lesson.ts). */
import { say, worded } from '../lang/say.ts';

export type LessonKey = 'dig' | 'lair' | 'hatchery' | 'treasury' | 'mortal' | 'hand' | 'done';

export const LESSON: readonly { key: LessonKey; readonly text: string }[] = (['dig', 'lair', 'hatchery', 'treasury', 'mortal', 'hand', 'done'] as const).map((key) => ({ key, get text() { return say(`lessons.${key}`); } }));

/** Said in place of a step while there is only waiting to do. */
export const WAITING: Record<'gold' | 'hounds' | 'set', string> = worded('waiting', {});

export const TEACHING = {
  /** How many hounds the first wave waits for. */
  hounds: 2,
  /** How near the first wave may come before it waits, in seconds. */
  hold: 15,
  /** How long the last word stays up, in seconds. */
  farewell: 12,
} as const;
