/**
 * The steward's hand. A creature it holds is out of the hall altogether: it
 * leaves `entities` for `hand`, so nothing that happens to entities (hunger,
 * wounds, wages, a mortal's sword) can happen to it.
 */
import { HAND } from '../data/steward';
import { type Entity, isHero, isThreat } from './entities';
import { type GameState, emit, heartOf, removeEntity } from './game';
import { type Grid, Tile, type Vec, idx, inBounds, isRoom, isWalkable, neighbors4, tileAt, tilesOf, reachOf } from './grid';

/** Why a creature stays where it is. */
export type LiftBlock = 'mortal' | 'settling' | 'full';

export function liftBlock(s: GameState, e: Entity): LiftBlock | null {
  if (isHero(e)) return 'mortal';
  if (e.settle > 0) return 'settling';
  if (s.hand.length >= HAND.size) return 'full';
  return null;
}

/** Pick a creature up, out of whatever it was doing. */
export function lift(s: GameState, e: Entity): LiftBlock | null {
  const why = liftBlock(s, e);
  if (why || s.status !== 'playing' || !s.entities.includes(e)) return why;
  removeEntity(s, e);
  Object.assign(e, { task: 'idle', path: [], pathGoal: null, target: null, targetId: null, timer: 0, stay: e.kind === 'teg' ? e.stay : 0, flash: 0 } satisfies Partial<Entity>);
  s.hand.push(e);
  emit(s, { kind: 'lift', x: e.x, y: e.y });
  return null;
}

/** Tiles the hall can walk to: joined by open ground to the Portal or to the Heart's side. 1 where it can. */
export function hallReach(s: GameState): Readonly<Uint8Array> {
  const g: Grid = s.grid;
  const known = reachOf.get(g);
  if (known) return known;
  const seen = new Uint8Array(g.w * g.h);
  const heart = heartOf(s);
  const stack = [...tilesOf(g, Tile.Portal), ...neighbors4(g, heart.x, heart.y).filter((p) => isWalkable(tileAt(g, p.x, p.y)))];
  for (const p of stack) seen[idx(g, p.x, p.y)] = 1;
  while (stack.length > 0) {
    const p = stack.pop() as Vec;
    for (const n of neighbors4(g, p.x, p.y)) {
      const i = idx(g, n.x, n.y);
      if (seen[i] || !isWalkable(tileAt(g, n.x, n.y))) continue;
      seen[i] = 1;
      stack.push(n);
    }
  }
  reachOf.set(g, seen);
  return seen;
}

/** Why something of the hall's cannot be put on a tile. */
export type GroundBlock = 'ground' | 'unreachable';
/** Floor or a room, that the hall can walk to. */
export function groundBlock(s: GameState, p: Vec): GroundBlock | null {
  if (!inBounds(s.grid, p.x, p.y)) return 'ground';
  const t = tileAt(s.grid, p.x, p.y);
  if (t !== Tile.Floor && !isRoom(t)) return 'ground';
  return hallReach(s)[idx(s.grid, p.x, p.y)] ? null : 'unreachable';
}

export type DropBlock = 'empty' | GroundBlock | 'near';

export function dropBlock(s: GameState, p: Vec): DropBlock | null {
  if (s.hand.length === 0) return 'empty';
  const why = groundBlock(s, p);
  if (why) return why;
  return s.entities.some((e) => isThreat(e) && Math.hypot(e.x - p.x, e.y - p.y) <= HAND.gap) ? 'near' : null;
}

/** Set down the last creature lifted, or with `all` everything in the hand. */
export function setDown(s: GameState, p: Vec, all = false): DropBlock | null {
  const why = dropBlock(s, p);
  if (why || s.status !== 'playing') return why;
  for (let n = all ? s.hand.length : 1; n > 0; n--) {
    const e = s.hand.pop() as Entity;
    Object.assign(e, { x: p.x, y: p.y, px: p.x, py: p.y, dazed: HAND.daze, settle: HAND.settle } satisfies Partial<Entity>);
    s.entities.push(e);
  }
  emit(s, { kind: 'drop', x: p.x, y: p.y });
  return null;
}
