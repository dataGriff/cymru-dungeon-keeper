/** Calling the next wave down before its time. Arawn pays for the time saved. */
import { BREATH } from '../data/waves';
import { type GameState, addLog, finalWave, heroCount, huntAt, refund } from './game';

/** Why the next wave cannot be called now, or null. `soon` is one that is as good as here. */
export type CallBlock = 'none' | 'busy' | 'breath' | 'soon';

/** What calling now would pay. */
export const callPay = (s: GameState): number => Math.max(0, Math.floor((s.nextWaveAt - s.time) * BREATH.call));

/** Is there a wave still to come? */
export const waveToCome = (s: GameState): boolean => s.wave < finalWave(s) && s.nextWaveAt < huntAt(s) && !s.hunt;

export function callBlock(s: GameState): CallBlock | null {
  if (s.status !== 'playing' || !waveToCome(s)) return 'none';
  if (s.waveActive || heroCount(s) > 0) return 'busy';
  if (s.time < s.graceUntil) return 'breath';
  return callPay(s) < 1 ? 'soon' : null;
}

export function callWave(s: GameState): CallBlock | null {
  const block = callBlock(s);
  if (block) return block;
  const gold = callPay(s);
  s.book.earned += gold;
  s.book.called += 1;
  refund(s, gold); // in hand, whether or not there is a vault
  s.nextWaveAt = s.time;
  addLog(s, `You call up the stair, and they come. Arawn pays ${gold} gold for the time saved.`, { about: 'mortals' });
  return null;
}
