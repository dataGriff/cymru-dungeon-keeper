/** The way each Gate's mortals would come now, if nobody turned them aside. */
import { type GameState, heartOf } from './game';
import type { Vec } from './grid';
import { findPath } from './path';

/** Gate first, Heart last. What is rock on the way is what they would dig through. */
export function waysIn(s: GameState): Vec[][] {
  const heart = heartOf(s);
  return s.gates.map((g) => [{ x: g.x, y: g.y }, ...(findPath(s.grid, g, heart, 'hero') ?? [])]).filter((w) => w.length > 1);
}
