/** What the hall says when the steward's hand, horn or word is refused. One place, so the tooltip, the click and the screen reader agree. */
import { HAND } from '../data/steward';
import type { WordBlock } from '../sim/awen';
import type { DropBlock, LiftBlock } from '../sim/hand';
import type { HornResult } from '../sim/horn';

const GROUND = { ground: 'Only floor or a room will do.', unreachable: 'The hall cannot walk there.' } as const;

export const LIFT_SAYS: Record<LiftBlock, string> = {
  mortal: 'Not yours to lift.',
  settling: 'Still finding its feet.',
  full: `The hand holds ${HAND.size}.`,
};

export const DROP_SAYS: Record<DropBlock, string> = {
  ...GROUND,
  empty: 'Nothing in hand.',
  near: 'Too close to a mortal.',
};

export const HORN_SAYS: Record<HornResult, string> = {
  ...GROUND,
  planted: 'The horn is planted.',
  moved: 'The horn is moved.',
  lifted: 'The horn is taken up.',
  poor: 'Not enough gold for the horn.',
  hunt: 'Arawn has brought his own.',
};

/** `mend`, `dark` and `haste` find nobody for different reasons. */
export const NOBODY_SAYS = { mend: 'Nobody hurt here.', dark: 'No mortals here.', haste: 'No Coblynau to hurry.', fall: '' } as const;

export const WORD_SAYS: Record<Exclude<WordBlock, 'nobody'>, string> = {
  unknown: 'You have not learned that word yet.',
  waiting: 'That word is still resting.',
  awen: 'Not enough awen.',
  occupied: 'Something is in the way.',
  ground: 'Only open floor will take it.',
};
