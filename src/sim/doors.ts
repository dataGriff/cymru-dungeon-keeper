/**
 * Doors at work. A door stands on a floor tile and is written into the
 * grid's `bars`, which is all that pathfinding knows of it: what it costs a
 * mortal to come through, and whether it is locked to everyone else.
 */
import { SAPPER } from '../data/bestiary';
import { DOOR, DOORS, type DoorKind } from '../data/doors';
import { line } from '../lang/say';
import { RESET_CLEAR } from '../data/engines';
import { type Door, type Entity, attackOf, distBetween, isHero, isThreat } from './entities';
import { type GameState, addLog, doorAt, emit, refund, spend, touchMap, trapAt } from './game';
import { type Grid, LOCKED, Tile, idx, inBounds, isWalkable, tileAt } from './grid';

export type DoorResult = 'planned' | 'cancelled' | 'locked' | 'unlocked' | 'poor' | 'blocked' | 'gap';

const open = (g: Grid, x: number, y: number): boolean => inBounds(g, x, y) && isWalkable(tileAt(g, x, y));

/** Which way a corridor runs through a one-tile gap, or null if the tile is not in one. */
export function gapAt(g: Grid, x: number, y: number): 'across' | 'down' | null {
  const [w, e, n, s] = [open(g, x - 1, y), open(g, x + 1, y), open(g, x, y - 1), open(g, x, y + 1)];
  if (w && e && !n && !s) return 'across';
  if (n && s && !w && !e) return 'down';
  return null;
}

/** Write a door into the grid, or take it out. Only a change that opens or shuts the way makes anyone think again. */
function bar(s: GameState, x: number, y: number, d: Door | null, rethink: boolean): void {
  s.grid.bars[idx(s.grid, x, y)] = d?.built ? Math.max(1, Math.ceil(d.hp / DOOR.perStep)) | (d.locked ? LOCKED : 0) : 0;
  if (rethink) touchMap(s, x, y);
}

/** Put the doors of a loaded hall back into its grid. */
export function hangDoors(s: GameState): void {
  s.grid.bars.fill(0);
  for (const d of s.doors) bar(s, d.x, d.y, d, false);
}

/** Whoever of the hall's own was on the way through a door that has just been locked thinks again. */
function turnBack(s: GameState, d: Door): void {
  for (const e of s.entities) {
    if (isHero(e) || !e.path.some((p) => p.x === d.x && p.y === d.y)) continue;
    // Halfway onto the tile already: let it finish the step.
    const first = e.path[0];
    const path = first && first.x === d.x && first.y === d.y && distBetween(e, d) < 1 ? [first] : [];
    Object.assign(e, { task: path.length > 0 ? 'wander' : 'idle', path, pathGoal: null, target: null, targetId: null, timer: 0 } satisfies Partial<Entity>);
  }
}

/** What is wrong with a tile for a door, or null. A tile with a door on it already is always worth a click. */
export function doorBlock(s: GameState, x: number, y: number): 'blocked' | 'gap' | null {
  if (!inBounds(s.grid, x, y)) return 'blocked';
  if (doorAt(s, x, y)) return null;
  if (tileAt(s.grid, x, y) !== Tile.Floor || trapAt(s, x, y)) return 'blocked';
  return gapAt(s.grid, x, y) ? null : 'gap';
}

/**
 * Plan a door in a gap, paying for it; a Coblyn hangs it. On an unhung one,
 * cancel it for its price; on one that is hung, turn the key.
 */
export function planDoor(s: GameState, x: number, y: number, kind: DoorKind): DoorResult {
  const why = doorBlock(s, x, y);
  if (why) return why;
  const d = doorAt(s, x, y);
  if (d?.built) {
    d.locked = !d.locked;
    bar(s, x, y, d, true);
    if (d.locked) turnBack(s, d);
    emit(s, { kind: 'door', what: 'key', door: d.kind, x, y });
    return d.locked ? 'locked' : 'unlocked';
  }
  if (d) {
    s.doors.splice(s.doors.indexOf(d), 1);
    refund(s, DOORS[d.kind].stats.cost);
    return 'cancelled';
  }
  if (!spend(s, DOORS[kind].stats.cost)) return 'poor';
  s.doors.push({ id: s.nextId++, kind, x, y, hp: DOORS[kind].stats.hp, progress: 0, built: false, locked: false, across: gapAt(s.grid, x, y) === 'across' });
  return 'planned';
}

/** Take a door down for part of its price, less for a battered one. An unhung one is cancelled. Returns the gold, or null if there is no door. */
export function sellDoor(s: GameState, x: number, y: number): number | null {
  const d = doorAt(s, x, y);
  if (!d) return null;
  const { cost, hp } = DOORS[d.kind].stats;
  const gold = d.built ? Math.floor((cost * DOOR.sell * d.hp) / hp) : cost;
  s.doors.splice(s.doors.indexOf(d), 1);
  refund(s, gold);
  if (d.built) bar(s, x, y, null, true);
  return gold;
}

/** What the Coblynau want for making it whole. */
export const mendCost = (d: Door): number => Math.ceil((DOORS[d.kind].stats.cost * DOOR.mend * (DOORS[d.kind].stats.hp - d.hp)) / DOORS[d.kind].stats.hp);

/** Is there work here for a Coblyn: a door to hang, or a battered one that is quiet enough and can be paid for? */
export function doorWants(s: GameState, d: Door): boolean {
  if (!d.built) return true;
  return d.hp < DOORS[d.kind].stats.hp && s.gold >= mendCost(d) && !s.entities.some((e) => isThreat(e) && distBetween(e, d) <= RESET_CLEAR);
}

/** A Coblyn puts `dt` seconds into a door. Returns true once there is no more to do. */
export function workOnDoor(s: GameState, d: Door, dt: number): boolean {
  const { hp, build } = DOORS[d.kind].stats;
  // A mended door takes as long as the part of it that is missing.
  d.progress += dt / (build * (d.built ? Math.max(0.2, 1 - d.hp / hp) : 1));
  if (d.progress < 1) return false;
  d.progress = 0;
  if (!d.built) {
    d.built = true;
    bar(s, d.x, d.y, d, true);
    addLog(s, line('log.doorHung', { it: line(`doors.${d.kind}.name`) }), { about: 'works', at: d });
  } else if (spend(s, mendCost(d))) {
    d.hp = hp;
    bar(s, d.x, d.y, d, false);
    addLog(s, line('log.doorMended', { it: line(`doors.${d.kind}.name`) }), { about: 'works', at: d });
  }
  return true;
}

/** A mortal lays into a door in his way. */
export function strikeDoor(s: GameState, d: Door, e: Entity): void {
  if (d.hp === DOORS[d.kind].stats.hp) addLog(s, line('log.doorStruck', { it: line(`doors.${d.kind}.name`) }), { about: 'works', urgent: true, at: d });
  hurtDoor(s, d, e.kind === 'sapper' ? SAPPER.door : Math.max(DOOR.shove, attackOf(e)));
}

export function hurtDoor(s: GameState, d: Door, amount: number): void {
  d.hp -= amount;
  d.progress = 0;
  const gone = d.hp <= 0;
  emit(s, { kind: 'door', what: gone ? 'break' : 'knock', door: d.kind, x: d.x, y: d.y });
  if (gone) {
    s.doors.splice(s.doors.indexOf(d), 1);
    addLog(s, line('log.doorDown', { it: line(`doors.${d.kind}.name`) }), { about: 'works', urgent: true, at: d });
  }
  bar(s, d.x, d.y, gone ? null : d, gone);
}
