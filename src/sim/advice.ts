/** What is about to lose the hall, said while there is still something to be done about it. */
import { candidates, portalLine } from './arrivals';
import { say } from '../lang/say';
import { callBlock, callPay } from './calling';
import { ROOM_COST, sellPrice } from './economy';
import { isCreature, isHero } from './entities';
import { type GameState, finalWave, treasuryCapacity } from './game';
import { type RoomTile, Tile, isRoom } from './grid';

export type AdviceKey = 'novault' | 'nobody';
export interface Advice {
  key: AdviceKey;
  text: string;
}

/** Seconds a new steward has to find it out for themselves. */
const SETTLE = 12;
/** How near a wave has to be before an empty hall is worth remarking on. */
const NEAR = 20;

/** What selling every room would raise. */
function resale(s: GameState): number {
  let gold = 0;
  for (const t of s.grid.tiles) if (isRoom(t as Tile) && t !== Tile.Cauldron) gold += sellPrice(t as RoomTile);
  return gold;
}

/** The most pressing thing, or null. Each names the trouble and one thing that mends it. */
export function adviceFor(s: GameState): Advice | null {
  if (s.status !== 'playing' || s.hunt || s.time < SETTLE) return null;
  const vault = ROOM_COST[Tile.Treasury];
  if (treasuryCapacity(s.grid) === 0 && s.gold < vault) {
    if (s.gold + resale(s) >= vault) return { key: 'novault', text: say('advice.sell', { vault }) };
    if (callBlock(s) === null && s.gold + callPay(s) >= vault) return { key: 'novault', text: say('advice.call', { vault, gold: callPay(s) }) };
    return { key: 'novault', text: say('advice.restart', { vault }) };
  }
  const near = s.entities.some(isHero) || (s.wave < finalWave(s) && s.nextWaveAt - s.time < NEAR);
  if (near && ![...s.entities, ...s.hand].some(isCreature) && candidates(s).length === 0) {
    return { key: 'nobody', text: say('advice.nobody', { says: portalLine(s) }) };
  }
  return null;
}
