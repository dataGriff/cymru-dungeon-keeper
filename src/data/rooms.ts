/**
 * The rooms a steward can paint, in toolbar order, with what they cost and
 * what the manual says about them. The sim's ROOM_COST is derived from this.
 */
export type RoomKey = 'lair' | 'hatchery' | 'treasury' | 'pool' | 'sparring' | 'cells' | 'cauldron';

export interface RoomEntry {
  key: RoomKey;
  name: string;
  cost: number;
  /** Bought and sold all at once, for one price, and not by the tile. */
  whole?: true;
  text: string;
  /** From this many tiles together it is a large one, and does more. */
  large: { tiles: number; text: string };
}

export const ROOMS: readonly RoomEntry[] = [
  {
    key: 'lair',
    name: 'Lair',
    cost: 15,
    text: 'Straw on stone where the hall’s creatures sleep off their wounds; nothing arrives through the portal without a bed waiting, and creatures that dislike each other want beds in different rooms.',
    large: { tiles: 8, text: 'A Lair of 8 or more: a sleep mends twice as much.' },
  },
  {
    key: 'hatchery',
    name: 'Hatchery',
    cost: 25,
    text: 'A warm pit of eggs that the creatures eat from when hunger takes them; a hall without one is a hall that empties itself back through the portal.',
    large: { tiles: 4, text: 'Four eggs to a tile and another in twelve seconds, sooner in a larger room; one is a meal. A Hatchery of 4 or more: a meal mends twice as much.' },
  },
  {
    key: 'treasury',
    name: 'Treasury',
    cost: 30,
    text: 'The vault the Coblynau carry gold into, fifty a tile and more in a large room; gold left on the floor is merely gold a mortal has not yet pocketed.',
    large: { tiles: 4, text: 'A Treasury of 4 or more: each tile holds more, up to a hundred.' },
  },
  {
    key: 'pool',
    name: 'Pool',
    cost: 40,
    text: 'Cold water in a cut stone basin for the beasts that came out of lakes; the Afanc and the Ceffyl Dŵr both want it, and would rather not share.',
    large: { tiles: 4, text: 'A Pool of 4 or more: a sleep in it mends twice as much.' },
  },
  {
    key: 'sparring',
    name: 'Sparring Floor',
    cost: 10,
    text: 'Sand, a chalk ring and a straw man in a knight’s hat. Creatures with nothing better to do practise here, one to a tile, at a gold piece a bout. It teaches them as far as Proven and no further; the straw man does not hit back.',
    large: { tiles: 4, text: 'A Sparring Floor of 4 or more: each bout teaches half as much again.' },
  },
  {
    key: 'cells',
    name: 'Cells',
    cost: 20,
    text: 'Straw, a bucket and a good lock. With one free, the Coblynau bring in beaten mortals alive, one to a tile, to be ransomed, questioned or talked round.',
    large: { tiles: 4, text: 'Cells of 4 or more: every one of those takes a third less time.' },
  },
  {
    key: 'cauldron',
    name: 'Cauldron',
    cost: 120,
    whole: true,
    text: 'The Pair Dadeni. The hall\'s dead are carried to it, and for awen it gives them back, whole and without a voice.',
    large: { tiles: Infinity, text: 'It is all of a piece, two tiles by two, and there is one to a hall.' },
  },
];

export const roomCost = (key: RoomKey): number => {
  const room = ROOMS.find((r) => r.key === key);
  if (!room) throw new Error(`unknown room ${key}`);
  return room.cost;
};

/** The eggs in a Hatchery: how many a tile holds, how long one takes to come back, and how much sooner for each other tile in the room. */
export const EGGS = { tile: 4, seconds: 12, sooner: 0.15 } as const;

/** Whether a room of this many tiles together is a large one. */
export const isLarge = (key: RoomKey, tiles: number): boolean => tiles >= (ROOMS.find((r) => r.key === key)?.large.tiles ?? Infinity);
