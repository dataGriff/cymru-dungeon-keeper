/**
 * What brings each creature through the Portal, and what it costs to keep a
 * great many. The sim, the manual on screen and the printed one all read this.
 */
import type { BeastKind } from './bestiary';
import type { RoomKey } from './rooms';
import { worded } from '../lang/say.ts';

export type Guest = Extract<BeastKind, 'cwn' | 'pwca' | 'gwyllgi' | 'ceffyl' | 'afanc'>;

export interface Terms {
  /** The largest room of each sort must be at least this big before the first one comes. */
  rooms: Partial<Record<RoomKey, number>>;
  /** Gold in hand. */
  gold?: number;
  /** The room it comes for: so many for every so many tiles of it. */
  comesFor: RoomKey;
  many: number;
  tiles: number;
  /** There is only one of it. */
  only?: true;
  /** Beds it takes. */
  beds: number;
  /** It sleeps in the Pool while there is room, and in the Lair when there is not. */
  wet?: true;
  /** The same, in words. */
  text: string;
}

export const GUESTS: readonly Guest[] = ['cwn', 'pwca', 'gwyllgi', 'ceffyl', 'afanc'];

export const TERMS: Record<Guest, Terms> = {
  cwn: worded('terms.cwn', { rooms: { lair: 4, hatchery: 2 }, comesFor: 'hatchery', many: 3, tiles: 2, beds: 1, }),
  pwca: worded('terms.pwca', { rooms: { lair: 2, treasury: 2 }, comesFor: 'treasury', many: 1, tiles: 2, beds: 1, }),
  gwyllgi: worded('terms.gwyllgi', { rooms: { lair: 6, treasury: 3 }, comesFor: 'treasury', many: 2, tiles: 3, beds: 1, }),
  ceffyl: worded('terms.ceffyl', { rooms: { lair: 4, pool: 3 }, comesFor: 'pool', many: 1, tiles: 3, beds: 1, wet: true, }),
  afanc: worded('terms.afanc', { rooms: { lair: 9, treasury: 4 }, gold: 300, comesFor: 'lair', many: 1, tiles: 9, only: true, beds: 3, wet: true, }),
};

export const HALL = {
  /** The most beds that count, however many are laid. The sim is only promised to keep up with this many (docs/performance.md). */
  mostBeds: 40,
  /** Seconds a hall may be short of beds before somebody goes, and between one going and the next. */
  patience: 90,
  again: 30,
} as const;

/** Every creature past the sixth puts everybody's wage up by a tenth. */
export const CROWD = { over: 6, each: 0.1 } as const;
