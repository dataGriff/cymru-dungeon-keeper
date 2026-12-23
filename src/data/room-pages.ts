/** Manual pages for the two rooms that need explaining. The rest are explained by the creatures who sleep in them. */
import { CAULDRON } from './cauldron.ts';
import { CELLS, CELLS_TEXT } from './cells.ts';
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
  cells: {
    name: 'The Cells',
    gloss: 'Straw, a bucket and a good lock.',
    flavour: CELLS_TEXT,
    notes: [
      'Four cells together do everything in two thirds of the time.',
      'Lords and the bearers of relics will not be persuaded. The raiders with names cannot be held.',
      'A persuaded mortal stays with this hall. He will not follow you to the next.',
    ],
    figures: [
      ['Cost', '20g a tile'],
      ['Holds', 'One a tile'],
      ['Eats', `Every ${CELLS.eats}s`],
    ],
  },
  cauldron: {
    name: 'The Cauldron',
    gloss: 'Y Pair Dadeni, the cauldron of rebirth.',
    flavour:
      'It stands on four tiles and there is only the one. Put a dead man in it today and tomorrow he will fight as well as he ever did, except that he will not be able to speak. The Coblynau carry the hall\'s fallen to it if they are quick. It is warmed by breath and not by wood, so it takes awen, and it takes them one at a time. What climbs out knows its work and its old bed. The others find that they would sooner sleep somewhere else.',
    notes: [
      `A body is no use after ${CAULDRON.cold} seconds. The Coblynau see to the engines and the gold first.`,
      'The returned keep the rank they died with and never earn another. They do not bay, complain or draw pay, and they stay when you go.',
      'Give them a Lair of their own. It works once: nobody comes back twice.',
    ],
    figures: [
      ['Cost', '120g'],
      ['Awen', `${CAULDRON.awen} each`],
      ['Takes', `${CAULDRON.seconds}s each`],
    ],
    source:
      'The Second Branch of the Mabinogi. Bendigeidfran gives the cauldron to Matholwch, king of Ireland, to make up for an insult to his horses. When the two fall out over Branwen, the Irish use it to put their dead back in the field every night. Efnysien, whose insult it was, hides among the bodies, is thrown in alive, and stretches himself until it breaks in four, and his heart with it. The breath is from another cauldron, the one in the poem Preiddeu Annwn, which nine maidens keep warm with theirs.',
  },
};
