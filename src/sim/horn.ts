/**
 * The horn. While it stands, the creatures that heed it gather round it and
 * fight only the mortals who come near it. Who heeds it is a matter of
 * temperament, so the rules for that live here too; ai.ts asks.
 */
import { HORN } from '../data/steward';
import { type Entity, isCreature } from './entities';
import { type GameState, addLog, emit, spend } from './game';
import { type GroundBlock, groundBlock } from './hand';
import { type Grid, type Vec, idx, isCorridor, isWalkable, neighbors4, sameTile, tileAt } from './grid';

export type HornResult = 'planted' | 'moved' | 'lifted' | 'poor' | 'hunt' | GroundBlock;

/** Plant the horn, move it (for nothing), or take it up by planting it where it stands. */
export function plantHorn(s: GameState, p: Vec): HornResult {
  if (s.horn && sameTile(s.horn, p)) {
    s.horn = null;
    return 'lifted';
  }
  if (s.hunt) return 'hunt';
  const why = groundBlock(s, p);
  if (why) return why;
  const moved = s.horn !== null;
  if (!s.horn && !spend(s, HORN.cost)) return 'poor';
  s.horn = { id: s.nextId++, x: p.x, y: p.y, since: s.time, paid: s.horn?.paid ?? HORN.seconds };
  emit(s, { kind: 'horn', x: p.x, y: p.y });
  return moved ? 'moved' : 'planted';
}

export function tickHorn(s: GameState, dt: number): void {
  if (!s.horn) return;
  s.horn.paid -= dt;
  if (s.horn.paid > 0) return;
  if (spend(s, HORN.cost)) {
    s.horn.paid += HORN.seconds;
    return;
  }
  s.horn = null;
  addLog(s, 'The horn stops in the middle of a note. There is no more silver in it.');
}

/** Hears the horn and will not come: the hungry eat first, the angry stay where they are. */
export const defiesHorn = (s: GameState, e: Entity): boolean => s.horn !== null && isCreature(e) && (e.mood === 'hungry' || e.mood === 'angry');

/** Will gather at the horn now. The Pwca takes its time. */
export const heedsHorn = (s: GameState, e: Entity): boolean =>
  s.horn !== null && !s.hunt && isCreature(e) && !defiesHorn(s, e) && !(e.kind === 'pwca' && s.time - s.horn.since < HORN.late);

/** Open tiles within `steps` of a tile, nearest first. */
function around(g: Grid, from: Vec, steps: number): Vec[] {
  const out: Vec[] = [{ x: from.x, y: from.y }];
  const seen = new Set([idx(g, from.x, from.y)]);
  let edge = out;
  for (let i = 0; i < steps; i++) {
    const next: Vec[] = [];
    for (const p of edge) {
      for (const n of neighbors4(g, p.x, p.y)) {
        if (seen.has(idx(g, n.x, n.y)) || !isWalkable(tileAt(g, n.x, n.y))) continue;
        seen.add(idx(g, n.x, n.y));
        next.push(n);
      }
    }
    out.push(...next);
    edge = next;
  }
  return out;
}

/** Where a creature stands when the horn calls it: a corridor for the Gwyllgi, a place of its own for the rest. */
export function hornPost(s: GameState, e: Entity, horn: Vec): Vec {
  if (e.kind === 'gwyllgi') {
    const corridor = around(s.grid, horn, HORN.corridor).find((p) => isCorridor(s.grid, p.x, p.y));
    if (corridor) return corridor;
  }
  const places = around(s.grid, horn, HORN.gather);
  return places[e.id % places.length] ?? horn;
}
