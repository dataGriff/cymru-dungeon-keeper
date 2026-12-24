/** Manual pages for the two rooms that need explaining. The rest are explained by the creatures who sleep in them. */
import { CAULDRON } from './cauldron.ts';
import { CELLS } from './cells.ts';
import { worded } from '../lang/say.ts';
import type { RoomKey } from './rooms';

export type PagedRoom = Extract<RoomKey, 'cells' | 'cauldron'>;
export const PAGED_ROOMS: readonly PagedRoom[] = ['cells', 'cauldron'];
export const isPagedRoom = (k: string): k is PagedRoom => (PAGED_ROOMS as readonly string[]).includes(k);

export interface RoomPage {
  name: string;
  gloss: string;
  flavour: string;
  notes: readonly string[];
  figures: readonly (readonly [string, string])[];
  /** Where the story comes from. */
  source?: string;
}

export const ROOM_PAGES: Record<PagedRoom, RoomPage> = {
  cells: worded('roomPages.cells', {}, { eats: CELLS.eats }),
  cauldron: worded('roomPages.cauldron', {}, CAULDRON),
};
