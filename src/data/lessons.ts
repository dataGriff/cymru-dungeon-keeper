/** The first hall, taught by doing. The sim decides when each step is done (src/sim/lesson.ts). */
export type LessonKey = 'dig' | 'lair' | 'hatchery' | 'treasury' | 'mortal' | 'hand' | 'done';

export const LESSON: readonly { key: LessonKey; text: string }[] = [
  { key: 'dig', text: 'The rock that glints is gold. With the Dig tool, mark it, and any plain rock in the way. The Coblynau will see to the rest.' },
  { key: 'lair', text: 'Hounds will want a bed. Lay four tiles of Lair on the floor, side by side.' },
  { key: 'hatchery', text: 'And they will want feeding. Lay two tiles of Hatchery.' },
  { key: 'treasury', text: 'Gold on the floor belongs to nobody. Lay a Treasury, and the Coblynau will carry it home.' },
  { key: 'mortal', text: 'The hounds go to a fight by themselves. Here is one coming: watch the Gate.' },
  { key: 'hand', text: 'Take the Hand. Lift a creature, then set it down somewhere else in the hall. That is how the rested ones get to a fight.' },
  { key: 'done', text: 'That is most of it. The manual has the rest, and the Portal will say who it is waiting for.' },
];

/** Said in place of a step while there is only waiting to do. */
export const WAITING = {
  gold: 'The vault is ready. Now the Coblynau have only to dig some gold and remember where it is.',
  hounds: 'Beds and eggs: the hounds will come for those. The mortals have been asked to wait, this once.',
  set: 'Now set it down on any floor the hall can walk to.',
} as const;

export const TEACHING = {
  /** How many hounds the first wave waits for. */
  hounds: 2,
  /** How near the first wave may come before it waits, in seconds. */
  hold: 15,
  /** How long the last word stays up, in seconds. */
  farewell: 12,
} as const;
