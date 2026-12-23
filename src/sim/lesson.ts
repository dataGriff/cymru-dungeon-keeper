/** Teaching the first hall: what to do next, where, and keeping the first wave back until the hounds are in. */
import { LESSON, type LessonKey, TEACHING, WAITING } from '../data/lessons';
import { distBetween, isHero, isWorker, tileOf } from './entities';
import { type GameState, countKind, heartOf, roomSize, treasuryCapacity, vaultGold } from './game';
import { type RoomTile, Tile, type Vec, dist, idx, isMarked, isRock, neighbors4, regionsOf, tileAt, tilesOf } from './grid';
import { hallReach, liftBlock } from './hand';

export interface Lesson {
  /** Which entry of LESSON. */
  step: number;
  /** When that step began. */
  since: number;
  /** Whether the Hand has already been used, before anybody was asked to. */
  handed: boolean;
}

export const beginLesson = (s: GameState): void => {
  s.lesson = { step: 0, since: s.time, handed: false };
};
export const endLesson = (s: GameState): void => {
  s.lesson = null;
};
export const lessonKey = (s: GameState): LessonKey | null => (s.lesson ? (LESSON[s.lesson.step]?.key ?? null) : null);

const waitingForHounds = (s: GameState): boolean => s.lesson !== null && s.wave === 0 && countKind(s, 'cwn') < TEACHING.hounds;
/** Whether the first wave is being kept back. */
export const heldBack = (s: GameState): boolean => waitingForHounds(s) && s.nextWaveAt - s.time <= TEACHING.hold + 0.1 && s.nextWaveAt > s.time;

/** Whether the Coblynau can get to gold through rock that is marked. */
function seamMarked(s: GameState): boolean {
  const g = s.grid;
  const reach = hallReach(s);
  const seen = new Uint8Array(g.w * g.h);
  const stack: Vec[] = [];
  const look = (p: Vec): void => {
    for (const n of neighbors4(g, p.x, p.y)) {
      const i = idx(g, n.x, n.y);
      if (seen[i] || !isMarked(g, n.x, n.y)) continue;
      seen[i] = 1;
      stack.push(n);
    }
  };
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (reach[idx(g, x, y)]) look({ x, y });
  while (stack.length > 0) {
    const p = stack.pop() as Vec;
    if (tileAt(g, p.x, p.y) === Tile.Gold) return true;
    look(p);
  }
  return false;
}

const DONE: Record<LessonKey, (s: GameState) => boolean> = {
  dig: (s) => s.drops.length > 0 || vaultGold(s) > 0 || seamMarked(s),
  lair: (s) => roomSize(s, Tile.Lair) >= 4,
  hatchery: (s) => roomSize(s, Tile.Hatchery) >= 2,
  treasury: (s) => vaultGold(s) > 0,
  mortal: (s) => s.slain + s.fled > 0 || (s.wave > 0 && !s.waveActive),
  hand: (s) => s.lesson?.handed === true,
  done: (s) => s.time - (s.lesson?.since ?? 0) >= TEACHING.farewell,
};

/** Before the waves are counted, each tick. */
export function tickLesson(s: GameState, dt: number): void {
  const l = s.lesson;
  if (!l) return;
  if (s.entities.some((e) => !isHero(e) && e.settle > 0)) l.handed = true;
  if (waitingForHounds(s) && s.nextWaveAt > s.time && s.nextWaveAt - s.time < TEACHING.hold) {
    s.nextWaveAt += dt;
    s.held += dt;
  }
  for (let key = lessonKey(s); key && DONE[key](s); key = lessonKey(s)) {
    if (key === 'done') {
      s.lesson = null;
      return;
    }
    l.step += 1;
    l.since = s.time;
  }
}

/** The rock between the hall and the nearest seam, the seam last, less what is already marked. */
function wayToGold(s: GameState): Vec[] {
  const g = s.grid;
  const reach = hallReach(s);
  const from = new Map<number, Vec | null>();
  let edge: Vec[] = [];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (!reach[idx(g, x, y)]) continue;
      from.set(idx(g, x, y), null);
      edge.push({ x, y });
    }
  }
  while (edge.length > 0) {
    const next: Vec[] = [];
    for (const p of edge) {
      for (const n of neighbors4(g, p.x, p.y)) {
        if (from.has(idx(g, n.x, n.y)) || !isRock(tileAt(g, n.x, n.y))) continue;
        from.set(idx(g, n.x, n.y), p);
        if (tileAt(g, n.x, n.y) !== Tile.Gold) {
          next.push(n);
          continue;
        }
        const way: Vec[] = [];
        for (let q: Vec | null = n; q && isRock(tileAt(g, q.x, q.y)); q = from.get(idx(g, q.x, q.y)) ?? null) way.unshift(q);
        return way.filter((q) => !isMarked(g, q.x, q.y));
      }
    }
    edge = next;
  }
  return [];
}

/** Where the rest of a room of `size` might go: against what there is of it, or on open floor clear of the Heart. */
function plotFor(s: GameState, room: RoomTile, size: number): Vec[] {
  const g = s.grid;
  const reach = hallReach(s);
  const heart = heartOf(s);
  const [had = []] = regionsOf(g, room);
  const free = tilesOf(g, Tile.Floor).filter((p) => reach[idx(g, p.x, p.y)]);
  const plot = [...had];
  while (plot.length < size) {
    const touching = (p: Vec, of: readonly Vec[]): number => of.filter((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1).length;
    const score = (p: Vec): number => (plot.length > 0 ? touching(p, plot) * 100 : 0) + touching(p, free) * 10 - (dist(p, heart) < 1.5 ? 60 : 0) - dist(p, heart);
    const open = free.filter((p) => !plot.includes(p) && (plot.length === 0 || touching(p, plot) > 0));
    const [best] = open.sort((a, b) => score(b) - score(a));
    if (!best) break;
    plot.push(best);
  }
  return plot.slice(had.length);
}

export interface LessonView {
  key: LessonKey;
  text: string;
  /** Tiles to point at. */
  at: Vec[];
}

/** What to say now, and what to point at. */
export function lessonFor(s: GameState): LessonView | null {
  const key = lessonKey(s);
  if (!key || s.status !== 'playing') return null;
  const text = LESSON[s.lesson!.step]!.text;
  switch (key) {
    case 'dig':
      return { key, text, at: wayToGold(s) };
    case 'lair':
      return { key, text, at: plotFor(s, Tile.Lair, 4) };
    case 'hatchery':
      return { key, text, at: plotFor(s, Tile.Hatchery, 2) };
    case 'treasury':
      if (treasuryCapacity(s.grid) === 0) return { key, text, at: plotFor(s, Tile.Treasury, 1) };
      return { key, text: WAITING.gold, at: s.drops.length > 0 || seamMarked(s) ? [] : wayToGold(s) };
    case 'mortal': {
      if (waitingForHounds(s)) return { key, text: WAITING.hounds, at: tilesOf(s.grid, Tile.Portal).slice(0, 1) };
      const heart = heartOf(s);
      const [near] = s.entities.filter(isHero).sort((a, b) => distBetween(a, heart) - distBetween(b, heart));
      return { key, text, at: [near ? tileOf(near) : s.gates[0]!] };
    }
    case 'hand': {
      if (s.hand.length > 0) return { key, text: WAITING.set, at: [] };
      const own = s.entities.filter((e) => !isHero(e) && liftBlock(s, e) === null);
      const who = own.find((e) => !isWorker(e)) ?? own[0];
      return { key, text, at: who ? [tileOf(who)] : [] };
    }
    case 'done':
      return { key, text, at: [] };
  }
}
