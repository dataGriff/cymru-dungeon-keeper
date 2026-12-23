/**
 * A steward that can play any map, scripted. It looks at the hall it is given:
 * a hall with no way to the Gate gets one, rooms go on the floor round the
 * Heart, seams nearby are dug, and engines go on the way the mortals will
 * walk. Every plan has the same opening, and then spends its gold on more
 * rooms, on engines, on both, or on nothing. It is not clever; that is the
 * point. measure.ts plays the campaign with it.
 */
import type { TradeKind } from '../data/bestiary';
import type { Plan } from '../data/cells';
import { DOORS, type DoorKind } from '../data/doors';
import { ENGINES, type EngineKind } from '../data/engines';
import type { Level } from '../data/levels';
import type { YearKey } from '../data/years';
import { poolsOf } from './arrivals';
import { speak } from './awen';
import { callWave } from './calling';
import { cauldronBlock, cauldronPlot } from './cauldron';
import { decide } from './cells';
import { ROOM_COST } from './economy';
import { gapAt, planDoor } from './doors';
import { planTrap } from './engines';
import { distBetween, isCreature, isHero, tileOf } from './entities';
import { type GameState, createGame, doorAt, emissary, heartOf, markDig, paintRoom, roomSize, trade, trapAt } from './game';
import { type Grid, type RoomTile, Tile, type Vec, isRock, isWalkable, neighbors4, regionsOf, tileAt, tilesOf } from './grid';
import { dropBlock, lift, setDown } from './hand';
import { tick } from './index';
import { findPath } from './path';

export type Buy = { room: RoomTile; tiles: number } | { engine: EngineKind } | { door: DoorKind } | { dig: 'water' };

/** Beds and food for the hounds, and somewhere to put the gold. Everyone starts with this. */
export const OPENING: readonly Buy[] = [
  { room: Tile.Lair, tiles: 4 },
  { room: Tile.Hatchery, tiles: 2 },
  { room: Tile.Treasury, tiles: 2 },
];

/** The same rooms for a poor hall: a vault and two beds first, which the Pwca will come for, and the seams pay for the rest. */
const POOR_OPENING: readonly Buy[] = [{ room: Tile.Treasury, tiles: 2 }, { room: Tile.Lair, tiles: 2 }, ...OPENING];

export const openingFor = (level: Level): readonly Buy[] => (level.startGold < 150 && level.allowed.includes('pwca') ? POOR_OPENING : OPENING);

/** Beds and gold enough for the Gwyllgi: the best rooms there are to buy next, so both plans below buy them. And any water nearby costs only the digging. */
const GWYLLGI: readonly Buy[] = [
  { dig: 'water' },
  { room: Tile.Treasury, tiles: 3 },
  { room: Tile.Lair, tiles: 6 },
];

/** Every spare coin on rooms: beds for the Afanc, a deeper vault, a larger larder. */
export const ROOMS_ONLY: readonly Buy[] = [...GWYLLGI, { room: Tile.Lair, tiles: 9 }, { room: Tile.Treasury, tiles: 6 }, { room: Tile.Hatchery, tiles: 3 }];

/** The hall both of those start from, and nothing more: what the gold is worth unspent. */
export const NOTHING_MORE: readonly Buy[] = GWYLLGI;

/** Engines and no more rooms. */
export const ENGINES_ONLY: readonly Buy[] = (['boulder', 'pit', 'hoard', 'boulder', 'pit', 'bell'] as const).map((engine) => ({ engine }));

/** The same gold on engines, once the Gwyllgi has been asked in. */
export const MIXED: readonly Buy[] = [...GWYLLGI, ...ENGINES_ONLY];

/** Engines first, and then the rooms: a steward who goes on spending. */
export const EVERYTHING: readonly Buy[] = [...MIXED, ...ROOMS_ONLY];

/** What a list of purchases comes to. Rooms count up to a size, so a later entry pays only for the difference. */
export function priceOf(plan: readonly Buy[]): number {
  const size = new Map<RoomTile, number>();
  let gold = 0;
  for (const b of plan) {
    if ('engine' in b) gold += ENGINES[b.engine].stats.cost;
    else if ('door' in b) gold += DOORS[b.door].stats.cost;
    else if ('dig' in b) continue;
    else {
      gold += Math.max(0, b.tiles - (size.get(b.room) ?? 0)) * ROOM_COST[b.room];
      size.set(b.room, Math.max(b.tiles, size.get(b.room) ?? 0));
    }
  }
  return gold;
}

const key = (p: Vec): string => `${p.x},${p.y}`;

/** Open floor within `steps` of the Heart, nearest first. */
function nearHeart(s: GameState, steps: number): Vec[] {
  const heart = heartOf(s);
  const seen = new Set([key(heart)]);
  const out: Vec[] = [];
  let edge = [heart];
  for (let i = 0; i < steps; i++) {
    const next: Vec[] = [];
    for (const p of edge)
      for (const n of neighbors4(s.grid, p.x, p.y)) {
        if (seen.has(key(n)) || !isWalkable(tileAt(s.grid, n.x, n.y))) continue;
        seen.add(key(n));
        next.push(n);
      }
    out.push(...next);
    edge = next;
  }
  return out;
}

/** The next tile for a room: where it makes the largest one, or the free floor with most free floor round it. */
function siteFor(s: GameState, room: RoomTile, keepClear: ReadonlySet<string>): Vec | null {
  if (room === Tile.Cauldron) return nearHeart(s, 8).find((p) => cauldronBlock(s, p) === null && !cauldronPlot(p).some((q) => keepClear.has(key(q)))) ?? null;
  const free = nearHeart(s, 6).filter((p) => tileAt(s.grid, p.x, p.y) === Tile.Floor && !trapAt(s, p.x, p.y) && !keepClear.has(key(p)));
  const touching = (p: Vec, t: Tile): number => neighbors4(s.grid, p.x, p.y).filter((n) => tileAt(s.grid, n.x, n.y) === t).length;
  const regions = regionsOf(s.grid, room);
  const joined = (p: Vec): number => regions.filter((r) => r.some((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1)).reduce((n, r) => n + r.length, 1);
  const score = (p: Vec): number => joined(p) * 100 + touching(p, room) * 10 + (regions.length > 0 ? 0 : touching(p, Tile.Floor));
  return free.reduce<Vec | null>((a, b) => (a && score(a) >= score(b) ? a : b), null);
}

/** The way each Gate's mortals will come, Heart first, without the Heart and the Gate themselves. */
export function approaches(s: GameState): Vec[][] {
  const heart = heartOf(s);
  return s.gates.map((g) => (findPath(s.grid, g, heart, 'hero') ?? []).slice(0, -1).reverse());
}

/** How many tiles of open floor lie beyond `i` along the way, in a straight line. */
function straightRun(g: Grid, way: readonly Vec[], i: number): number {
  const [a, b] = [way[i], way[i + 1]];
  if (!a || !b) return 0;
  let n = 1;
  while (i + n + 1 < way.length) {
    const p = way[i + n + 1] as Vec;
    if (p.x !== a.x + (b.x - a.x) * (n + 1) || p.y !== a.y + (b.y - a.y) * (n + 1) || isRock(tileAt(g, p.x, p.y))) break;
    n += 1;
  }
  return n;
}

const BELL_STEPS = 11;
const DOOR_STEPS = 4;

/** Where on the mortals' way an engine would do most, or null. Steps are counted from the Heart. */
export function engineSite(s: GameState, kind: EngineKind, turn: number): Vec | null {
  const ways = approaches(s);
  const way = ways[turn % ways.length] ?? [];
  const open = (i: number): boolean => {
    const p = way[i];
    return p !== undefined && tileAt(s.grid, p.x, p.y) === Tile.Floor && !trapAt(s, p.x, p.y);
  };
  const boulder = way.findIndex((p) => trapAt(s, p.x, p.y)?.kind === 'boulder');
  if (kind === 'boulder') {
    let best = -1;
    let bestRun = 2;
    for (let i = 4; i < Math.min(way.length, 14); i++) {
      const run = Math.min(8, straightRun(s.grid, way, i));
      if (open(i) && run > bestRun) {
        best = i;
        bestRun = run;
      }
    }
    return way[best] ?? null;
  }
  // Pits lie at the far end of a boulder's run, and a bell beyond what the hounds can see; the rest within reach of the hall's teeth.
  const from = kind === 'pit' && boulder >= 0 ? boulder + Math.min(7, straightRun(s.grid, way, boulder)) : kind === 'bell' ? BELL_STEPS : 6;
  for (const i of [0, 1, -1, 2, -2, 3, 4, 5].map((d) => from + d)) if (i > 2 && open(i)) return way[i] as Vec;
  return null;
}

/** A gap on the mortals' way, outside the hall and inside its engines, or null. */
export function doorSite(s: GameState, turn: number): Vec | null {
  const ways = approaches(s);
  const way = ways[turn % ways.length] ?? [];
  return way.find((p, i) => i >= DOOR_STEPS && tileAt(s.grid, p.x, p.y) === Tile.Floor && gapAt(s.grid, p.x, p.y) !== null && !trapAt(s, p.x, p.y) && !doorAt(s, p.x, p.y)) ?? null;
}

/** Mark a tile, and the rock on the way to it. */
function digTo(s: GameState, to: Vec): void {
  for (const p of findPath(s.grid, heartOf(s), to, 'hero') ?? []) markDig(s, p.x, p.y, true);
  markDig(s, to.x, to.y, true);
}

function markSeams(s: GameState, within: number): void {
  const heart = heartOf(s);
  for (const seam of tilesOf(s.grid, Tile.Gold)) if (Math.hypot(seam.x - heart.x, seam.y - heart.y) <= within) digTo(s, seam);
}

/** The nearest tile of every Pool the hall cannot walk to yet. */
function markWater(s: GameState): void {
  const heart = heartOf(s);
  const have = poolsOf(s).length;
  const all = regionsOf(s.grid, Tile.Pool);
  if (all.length > have) for (const pool of all) digTo(s, pool.reduce((a, b) => (distBetween(b, heart) < distBetween(a, heart) ? b : a)));
}

/** A hall under the cairn, with no way out: more room by the Heart, and a corridor to the Gate with a bend at each end. */
function digOut(s: GameState): void {
  const heart = heartOf(s);
  for (const gate of s.gates) {
    if (findPath(s.grid, gate, heart, 'floor')) continue;
    const [dx, dy] = [Math.sign(gate.x - heart.x), Math.sign(gate.y - heart.y)];
    const wide = Math.abs(gate.x - heart.x) >= Math.abs(gate.y - heart.y);
    // Two tiles to one side of the straight way, so that nobody can see the Heart from the Gate.
    const at = (along: number, side: number): Vec => (wide ? { x: heart.x + dx * along, y: heart.y + side } : { x: heart.x + side, y: heart.y + dy * along });
    const far = (wide ? Math.abs(gate.x - heart.x) : Math.abs(gate.y - heart.y)) - 2;
    const end = wide ? gate.y - heart.y : gate.x - heart.x;
    const side = end >= 0 ? end + 2 : end - 2;
    for (let i = 3; i <= 6; i++) for (let j = -2; j <= 2; j++) markDig(s, at(i, j).x, at(i, j).y, true);
    for (let i = 3; i <= far; i++) markDig(s, at(i, side).x, at(i, side).y, true);
    for (let j = Math.min(side, end); j <= Math.max(side, end); j++) markDig(s, at(far, j).x, at(far, j).y, true);
  }
}

/** The nearest tile to `to` that the hand may set a creature down on, within five. */
function dropNear(s: GameState, to: Vec): Vec | null {
  let best: Vec | null = null;
  let bestD = 5;
  for (let y = 0; y < s.grid.h; y++)
    for (let x = 0; x < s.grid.w; x++) {
      const d = distBetween({ x, y }, to);
      if (d >= bestD || dropBlock(s, { x, y }) !== null) continue;
      bestD = d;
      best = { x, y };
    }
  return best;
}

/** What a steward does in person: carry the rested to the fight, mend the worst hurt, and deal with the emissary. */
function inPerson(s: GameState): void {
  const mortals = s.entities.filter(isHero);
  const near = (e: Vec, d: number): boolean => mortals.some((m) => distBetween(m, e) <= d);
  const hall = s.entities.filter(isCreature);
  const hurt = hall.find((e) => e.hp < e.maxHp * 0.4 && near(e, 2));
  if (hurt) speak(s, 'mend', tileOf(hurt));
  const fight = hall.find((e) => e.task === 'chase' && near(e, 1.5));
  const fresh = hall.find((e) => e.hp > e.maxHp * 0.5 && e.mood !== 'angry' && !near(e, 5));
  if (fight && fresh) lift(s, fresh);
  const spot = s.hand.length > 0 ? ((fight && dropNear(s, fight)) ?? dropNear(s, heartOf(s))) : null;
  if (spot) setDown(s, spot, true);
  if (!emissary(s)) return;
  const wounded = hall.filter((e) => e.hp < e.maxHp * 0.6).length;
  const want: TradeKind | null = s.nextWaveAt - s.time < 12 ? 'ward' : wounded >= 2 ? 'heal' : null;
  if (want) trade(s, want);
}

/** Engines go down in sets, one approach at a time, so that they work together. */
const SET = 3;

/** Gold kept back once the opening is built. Holding back a whole payday's wages was tried, and did worse. */
const FLOAT = 40;

export interface Planner {
  (s: GameState): void;
  /** How many of the purchases after the opening have been made. */
  done(): number;
}

export interface PlannerOptions {
  /** What is done with anybody taken alive. */
  prisoners?: Plan;
  /** Use the hand, Mend and the emissary too. */
  inPerson?: boolean;
  /** Call every wave after the first as soon as it can be called. */
  calls?: boolean;
  /** How hard the hall is. */
  year?: YearKey;
}

/** Build the opening, then work through `then` in order as the gold comes in. */
export function createPlanner(then: readonly Buy[], opts: PlannerOptions = {}): Planner {
  const prisoners = opts.prisoners ?? 'ransom';
  let plan: readonly Buy[] = [];
  let opening = 0;
  let started = false;
  let next = 0;
  let engines = 0;
  let doors = 0;
  let lastAct = -Infinity;
  const act = (s: GameState): void => {
    if (s.status !== 'playing') return;
    if (!started) {
      started = true;
      opening = openingFor(s.level).length;
      plan = [...openingFor(s.level), ...then];
      digOut(s);
      markSeams(s, 9);
    }
    if (s.time - lastAct < 0.5) return;
    lastAct = s.time;
    if (opts.inPerson) inPerson(s);
    if (opts.calls && s.wave > 0) callWave(s);
    for (const p of s.prisoners) if (!p.plan && !decide(s, p.who.id, prisoners)) decide(s, p.who.id, 'ransom');
    const buy = plan[next];
    if (!buy) return;
    const spare = s.gold - (next >= opening ? FLOAT : 0);
    if ('engine' in buy) {
      if (spare < ENGINES[buy.engine].stats.cost) return;
      const at = engineSite(s, buy.engine, Math.floor(engines / SET));
      if (!at && s.time < 60) return; // the corridor may not be dug yet
      if (at && planTrap(s, at.x, at.y, buy.engine) !== 'planned') return;
      engines += 1;
      next += 1;
      return;
    }
    if ('door' in buy) {
      if (spare < DOORS[buy.door].stats.cost) return;
      const at = doorSite(s, doors);
      if (!at && s.time < 60) return;
      if (at && planDoor(s, at.x, at.y, buy.door) !== 'planned') return;
      doors += 1;
      next += 1;
      return;
    }
    if ('dig' in buy) {
      markWater(s);
      next += 1;
      return;
    }
    // What counts is the largest room, not how many tiles there are.
    if (roomSize(s, buy.room) >= buy.tiles) {
      next += 1;
      return;
    }
    if (spare < ROOM_COST[buy.room]) return;
    const near = new Set([...neighbors4(s.grid, heartOf(s).x, heartOf(s).y)].map(key));
    const at = siteFor(s, buy.room, near);
    if (at) paintRoom(s, at.x, at.y, buy.room);
  };
  return Object.assign(act, { done: () => Math.max(0, next - opening) });
}

/** Play a level to its end with a plan. */
export function playOut(level: Level, plan: readonly Buy[], seed: number, opts: PlannerOptions = {}, each: (s: GameState) => void = () => {}): GameState {
  const s = createGame(seed, undefined, level, [], opts.year);
  const steward = createPlanner(plan, opts);
  for (let i = 0; i < 30 * 400 && s.status === 'playing'; i++) {
    steward(s);
    tick(s, 1 / 30);
    each(s);
  }
  return s;
}
