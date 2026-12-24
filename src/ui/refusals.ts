/** What the hall says when the steward's hand, horn or word is refused. One place, so the tooltip, the click and the screen reader agree. */
import { HAND, type WordKind } from '../data/steward';
import { worded } from '../lang/say';
import type { WordBlock } from '../sim/awen';
import type { cauldronBlock } from '../sim/cauldron';
import type { DoorResult } from '../sim/doors';
import type { DropBlock, LiftBlock } from '../sim/hand';
import type { HornResult } from '../sim/horn';

export const LIFT_SAYS: Record<LiftBlock, string> = worded('refusals.lift', {}, { n: HAND.size });
export const DROP_SAYS: Record<DropBlock, string> = worded('refusals.drop', {});
export const HORN_SAYS: Record<HornResult, string> = worded('refusals.horn', {});
export const DOOR_SAYS: Record<DoorResult, string> = worded('refusals.door', {});
/** `mend`, `dark` and `haste` find nobody for different reasons. */
export const NOBODY_SAYS: Record<WordKind, string> = worded('refusals.nobody', { fall: '' });
export const WORD_SAYS: Record<Exclude<WordBlock, 'nobody'>, string> = worded('refusals.word', {});
export const CAULDRON_SAYS: Record<NonNullable<ReturnType<typeof cauldronBlock>>, string> = worded('refusals.cauldron', {});
