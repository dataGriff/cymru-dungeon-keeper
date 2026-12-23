/** The Pair Dadeni: the hall's dead are carried to it, and come back without their voices. */
import { CAULDRON } from '../data/cauldron';
import { strikeOut } from './book';
import { type Entity, distBetween, fullName, isCreature, isThreat } from './entities';
import { type GameState, addLog, doorAt, emit, trapAt } from './game';
import { Tile, type Vec, inBounds, tileAt, tilesOf } from './grid';

/** One of the hall's own, dead, and not yet cold. */
export interface Fallen extends Vec {
  who: Entity;
  /** Seconds until it is no use carrying him anywhere. */
  left: number;
}

/** One who has been put in. Only the first is being seen to. */
export interface Brew {
  who: Entity;
  left: number;
  /** The awen for it has been spent. */
  lit: boolean;
}

const at = (e: Vec): Vec => ({ x: Math.round(e.x), y: Math.round(e.y) });

/** Its tiles, or none if there is no Cauldron in the hall. */
export const cauldronTiles = (s: GameState): Vec[] => tilesOf(s.grid, Tile.Cauldron);

/** The four tiles it would stand on, with `p` the top left. */
export const cauldronPlot = (p: Vec): Vec[] => [p, { x: p.x + 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x + 1, y: p.y + 1 }];

/** Why it cannot be set down here, or null. */
export function cauldronBlock(s: GameState, p: Vec): 'one' | 'space' | null {
  if (cauldronTiles(s).length > 0) return 'one';
  const clear = (q: Vec): boolean => inBounds(s.grid, q.x, q.y) && tileAt(s.grid, q.x, q.y) === Tile.Floor && !trapAt(s, q.x, q.y) && !doorAt(s, q.x, q.y);
  return cauldronPlot(p).every(clear) ? null : 'space';
}

/** Leave a body where it fell, if there is anywhere to take it. False if this one is simply dead. */
export function layOut(s: GameState, e: Entity): boolean {
  if (!isCreature(e) || e.silent || e.image > 0 || cauldronTiles(s).length === 0) return false;
  s.fallen.push({ ...at(e), who: Object.assign(e, { carrying: 0 }), left: CAULDRON.cold });
  return true;
}

/** Bodies nobody else is seeing to, the nearest first. */
export function nextBody(s: GameState, e: Entity): Fallen[] {
  if (cauldronTiles(s).length === 0) return [];
  const quiet = (f: Fallen): boolean => !s.entities.some((m) => isThreat(m) && distBetween(m, f) <= CAULDRON.clear);
  return s.fallen.filter((f) => quiet(f) && !s.entities.some((c) => c !== e && c.task === 'toFallen' && c.targetId === f.who.id)).sort((a, b) => distBetween(e, a) - distBetween(e, b));
}

export function takeUp(s: GameState, e: Entity, body: Fallen): void {
  s.fallen = s.fallen.filter((f) => f !== body);
  e.captive = body.who;
}

/** Put down where the bearer is, for somebody else to pick up. */
export function putDown(s: GameState, e: Entity): void {
  if (!e.captive) return;
  s.fallen.push({ ...at(e), who: e.captive, left: CAULDRON.cold / 2 });
  e.captive = null;
}

export function tipIn(s: GameState, e: Entity): void {
  if (!e.captive) return;
  s.brews.push({ who: e.captive, left: CAULDRON.seconds, lit: false });
  addLog(s, `${fullName(e.captive)} goes into the Cauldron.`, { about: 'beasts', at: e });
  e.captive = null;
}

function rise(s: GameState, who: Entity, p: Vec): void {
  Object.assign(who, {
    x: p.x, y: p.y, px: p.x, py: p.y,
    hp: who.maxHp, silent: true, hunger: 0, sleep: 0, unpaid: 0, temper: 0, mood: 'content', dazed: 1, held: 0, slow: 0, flash: 0,
    task: 'idle', timer: 0, path: [], pathGoal: null, target: null, targetId: null,
  } satisfies Partial<Entity>);
  s.entities.push(who);
  strikeOut(s, who);
  emit(s, { kind: 'whole', x: p.x, y: p.y });
  addLog(s, `${fullName(who)} climbs out of the Cauldron as good as ever, and says nothing about it.`, { about: 'beasts', at: who });
}

export function tickCauldron(s: GameState, dt: number): void {
  for (const f of s.fallen) f.left -= dt;
  s.fallen = s.fallen.filter((f) => f.left > 0);
  const first = s.brews[0];
  if (!first) return;
  const [tile] = cauldronTiles(s);
  if (!tile) {
    s.brews = [];
    addLog(s, 'The Cauldron has gone, and whoever was in it.', { about: 'beasts', urgent: true });
    return;
  }
  if (!first.lit) {
    if (s.awen < CAULDRON.awen) return;
    s.awen -= CAULDRON.awen;
    first.lit = true;
  }
  first.left -= dt;
  if (first.left > 0) return;
  s.brews.shift();
  rise(s, first.who, tile);
}

/** Nobody bears a grudge against the dead, but nobody will lie down next to one. */
export const uneasy = (a: Entity, b: Entity): boolean => a.silent !== b.silent;

