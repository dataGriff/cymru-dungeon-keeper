/**
 * The rooms a steward can paint, in toolbar order, with what they cost and
 * what the manual says about them. The sim's ROOM_COST is derived from this.
 */
import { worded } from '../lang/say.ts';

export type RoomKey = 'lair' | 'hatchery' | 'treasury' | 'pool' | 'sparring' | 'cells' | 'cauldron';

export interface RoomEntry {
  key: RoomKey;
  name: string;
  cost: number;
  /** Bought and sold all at once, for one price, and not by the tile. */
  whole?: true;
  text: string;
  /** From this many tiles together it is a large one, and does more. */
  tiles: number;
  large: string;
}

export const ROOMS: readonly RoomEntry[] = [
  worded('rooms.lair', {
    key: 'lair',
    cost: 15,
    tiles: 8,
  }),
  worded('rooms.hatchery', {
    key: 'hatchery',
    cost: 25,
    tiles: 4,
  }),
  worded('rooms.treasury', {
    key: 'treasury',
    cost: 30,
    tiles: 4,
  }),
  worded('rooms.pool', {
    key: 'pool',
    cost: 40,
    tiles: 4,
  }),
  worded('rooms.sparring', {
    key: 'sparring',
    cost: 10,
    tiles: 4,
  }),
  worded('rooms.cells', {
    key: 'cells',
    cost: 20,
    tiles: 4,
  }),
  worded('rooms.cauldron', {
    key: 'cauldron',
    cost: 120,
    whole: true,
    tiles: Infinity,
  }),
];

export const roomCost = (key: RoomKey): number => {
  const room = ROOMS.find((r) => r.key === key);
  if (!room) throw new Error(`unknown room ${key}`);
  return room.cost;
};

/** The eggs in a Hatchery: how many a tile holds, how long one takes to come back, and how much sooner for each other tile in the room. */
export const EGGS = { tile: 4, seconds: 12, sooner: 0.15 } as const;

/** Whether a room of this many tiles together is a large one. */
export const isLarge = (key: RoomKey, tiles: number): boolean => tiles >= (ROOMS.find((r) => r.key === key)?.tiles ?? Infinity);
