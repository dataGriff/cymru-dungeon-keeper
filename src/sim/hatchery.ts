/** Eggs: laid by the tile, eaten by the room, and sometimes gone. */
import { MEAL } from '../data/bestiary';
import { EGGS } from '../data/rooms';
import { type Entity, appetiteOf, distBetween, fullName, isCreature } from './entities';
import { type GameState, addLog } from './game';
import { Tile, type Vec, regionsOf, tileAt, tilesOf } from './grid';

/** A tile that has been eaten from. One that has not is full, and is not kept here. */
export interface Nest extends Vec {
  /** Eggs, and the part of the next one. */
  eggs: number;
}

const nestAt = (s: GameState, p: Vec): Nest | undefined => s.nests.find((n) => n.x === p.x && n.y === p.y);

/** Whole eggs on a Hatchery tile. */
export const eggsAt = (s: GameState, p: Vec): number => (tileAt(s.grid, p.x, p.y) === Tile.Hatchery ? Math.floor(nestAt(s, p)?.eggs ?? EGGS.tile) : 0);

/** Eggs in the hall, and the most there could be. */
export function larder(s: GameState): { eggs: number; most: number } {
  const tiles = tilesOf(s.grid, Tile.Hatchery);
  return { eggs: tiles.reduce((n, p) => n + eggsAt(s, p), 0), most: tiles.length * EGGS.tile };
}

/** Hatchery tiles with something in them, the nearest first. */
export function fullNests(s: GameState, e: Entity): Vec[] {
  return tilesOf(s.grid, Tile.Hatchery)
    .filter((p) => eggsAt(s, p) > 0)
    .sort((a, b) => distBetween(e, a) - distBetween(e, b));
}

/** Eat from the tile it stands on, and then from the rest of that room. Returns what part of a meal it was. */
export function eatAt(s: GameState, e: Entity, at: Vec): number {
  const { eggs: want } = MEAL[appetiteOf(e)];
  if (want === 0) return 1;
  const room = regionsOf(s.grid, Tile.Hatchery).find((r) => r.some((p) => p.x === at.x && p.y === at.y)) ?? [];
  let got = 0;
  for (const p of [...room].sort((a, b) => distBetween(at, a) - distBetween(at, b))) {
    const take = Math.min(want - got, eggsAt(s, p));
    if (take <= 0) continue;
    const nest = nestAt(s, p);
    if (nest) nest.eggs -= take;
    else s.nests.push({ x: p.x, y: p.y, eggs: EGGS.tile - take });
    got += take;
  }
  if (got > 0 && !e.silent && larder(s).eggs === 0) addLog(s, `${fullName(e)} has had the last egg in the hall.`, { about: 'beasts', urgent: true, at: e });
  return got / want;
}

/** One egg from wherever there is one, for somebody who cannot come and get it. */
export function takeEgg(s: GameState): boolean {
  const p = tilesOf(s.grid, Tile.Hatchery).find((t) => eggsAt(s, t) > 0);
  if (!p) return false;
  const nest = nestAt(s, p);
  if (nest) nest.eggs -= 1;
  else s.nests.push({ x: p.x, y: p.y, eggs: EGGS.tile - 1 });
  return true;
}

/** Seconds between one warning that the hall is hungry and the next. */
const WARN_EVERY = 25;
const BARE_SAYS = { bare: 'the Hatchery is bare', none: 'there is no Hatchery', shut: 'it cannot get to the Hatchery' } as const;

/** Something is hungry and there is nothing for it, or no way to it. Say so while there is time to do something about it. */
export function foundBare(s: GameState, e: Entity, seconds: number, why: 'bare' | 'none' | 'shut'): void {
  if (e.silent || s.time < s.bareAt + WARN_EVERY) return;
  s.bareAt = s.time;
  const others = s.entities.filter((o) => o !== e && isCreature(o) && o.mood === 'hungry').length;
  addLog(s, `${fullName(e)}${others > 0 ? ` and ${others} more are` : ' is'} hungry, and ${BARE_SAYS[why]}. ${Math.max(1, Math.ceil(seconds))}s before it leaves.`, { about: 'beasts', urgent: true, at: e });
}

export function tickHatchery(s: GameState, dt: number): void {
  if (s.nests.length === 0) return;
  const size = new Map<string, number>();
  for (const room of regionsOf(s.grid, Tile.Hatchery)) for (const p of room) size.set(`${p.x},${p.y}`, room.length);
  for (const n of s.nests) n.eggs += ((1 + EGGS.sooner * ((size.get(`${n.x},${n.y}`) ?? 1) - 1)) * dt) / EGGS.seconds;
  // Full again, or sold from under the eggs.
  s.nests = s.nests.filter((n) => n.eggs < EGGS.tile && size.has(`${n.x},${n.y}`));
}
