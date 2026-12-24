/** What a blow sounds like: what is doing the striking, and what it lands on. */
import type { BeastKind } from '../data/bestiary';

export type Striker = 'steel' | 'wood' | 'teeth' | 'hoof' | 'stone';
export type Struck = 'mail' | 'cloth' | 'hide' | 'wet';

const STRIKER: Partial<Record<BeastKind, Striker>> = {
  coblyn: 'steel', cwn: 'teeth', pwca: 'hoof', gwyllgi: 'teeth', ceffyl: 'hoof', afanc: 'teeth',
  knight: 'steel', lord: 'steel', hafgan: 'steel', sapper: 'steel', robber: 'steel',
};
const STRUCK: Partial<Record<BeastKind, Struck>> = {
  knight: 'mail', lord: 'mail', hafgan: 'mail', relic: 'mail',
  cwn: 'hide', pwca: 'hide', gwyllgi: 'hide', ceffyl: 'wet', afanc: 'wet',
};

/** An engine strikes with stone, and nobody else does. Whoever is not listed has a stick, or a coat. */
export const strikerOf = (by: BeastKind | null): Striker => (by === null ? 'stone' : STRIKER[by] ?? 'wood');
export const struckOf = (on: BeastKind): Struck => STRUCK[on] ?? 'cloth';

/** Where on a pair of speakers a tile is, from -1 to 1. Never hard over: a hall has walls. */
export const panOf = (x: number, width: number): number => Math.max(-1, Math.min(1, ((x + 0.5) / width) * 2 - 1)) * 0.8;
