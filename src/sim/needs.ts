/** What somebody in the hall is doing, how it is, and what would mend it: read off the sim, and changing nothing. */
import { dislikes } from '../data/bestiary';
import { ANGRY_AT, HUNGER_EAT, HUNGER_LEAVE, SLEEP_AT, restTile } from './ai';
import { bedsOf, wageBill, wageOf } from './arrivals';
import { uneasy } from './cauldron';
import { ROOM_COST } from './economy';
import { type Entity, type Task, fullName, isCreature, tileOf } from './entities';
import type { GameState } from './game';
import { Tile, regionsOf, tilesOf } from './grid';
import { larder } from './hatchery';
import { findPath } from './path';

export interface Needs {
  doing: string;
  /** Each from 0, wanting nothing, to 1, the end of its patience. Null for whoever has no such wants. */
  wants: { hunger: number; tired: number; temper: number } | null;
  /** What it is paid and when, and what it has missed. */
  pay: string;
  /** What would do it good, the most pressing first. Empty if it is content. */
  mend: string[];
}

const DOING: Record<Task, string> = {
  idle: 'Standing about',
  wander: 'Having a look round',
  dig: 'Digging',
  gather: 'Going to pick up gold',
  carry: 'Carrying gold to the Treasury',
  flee: 'Running away',
  toFood: 'Going to eat',
  eat: 'Eating',
  toBed: 'Going to lie down',
  sleep: 'Asleep',
  chase: 'Fighting',
  toHeart: 'Making for the Heart',
  toHoard: 'Making for a hoard',
  toBell: 'Answering the bell',
  toVault: 'Making for the Treasury',
  rob: 'Robbing the Treasury',
  escape: 'Running for the Gate',
  smash: 'Breaking something',
  lulled: 'Asleep, to a harp',
  felled: 'Down, and asking to be finished',
  downed: 'Beaten, and waiting to be carried',
  toFallen: 'Going to fetch the dead',
  toCauldron: 'Carrying the dead to the Cauldron',
  toDowned: 'Going to fetch a prisoner',
  toCell: 'Carrying a prisoner to a cell',
  toPrisoner: 'Making for the cells',
  unlock: 'Breaking open a cell',
  toQuarry: 'After somebody in particular',
  snatch: 'Taking somebody away',
  strike: 'Striking the Heart',
  hold: 'Keeping its distance',
  rally: 'Answering the horn',
  retreat: 'Circling, to come in again',
  leave: 'Leaving',
  toSpar: 'Going to practise',
  spar: 'Practising',
  build: 'Building',
};

const part = (n: number, most: number): number => Math.max(0, Math.min(1, n / most));

/** Why it has nothing to eat, or '' if it can get to something. */
function noFood(s: GameState, e: Entity): string {
  const nests = tilesOf(s.grid, Tile.Hatchery);
  if (nests.length === 0) return `Lay a Hatchery, at ${ROOM_COST[Tile.Hatchery]} gold a tile.`;
  if (larder(s).eggs === 0) return 'The eggs are all eaten. Lay more Hatchery, or wait for them.';
  return nests.some((p) => findPath(s.grid, tileOf(e), p, 'floor')) ? '' : 'It cannot get to the Hatchery. Unlock a door, or dig it a way.';
}

function noBed(s: GameState, e: Entity): string {
  const bed = restTile(s, e);
  if (!bed) return `Lay a Lair, at ${ROOM_COST[Tile.Lair]} gold a tile.`;
  return findPath(s.grid, tileOf(e), bed, 'floor') ? '' : 'It cannot get to its bed. Unlock a door, or dig it a way.';
}

/** Who shares its room and is the worse for it. */
function badCompany(s: GameState, e: Entity): Entity | undefined {
  const here = tileOf(e);
  const room = [Tile.Lair, Tile.Pool].flatMap((t) => regionsOf(s.grid, t)).find((r) => r.some((p) => p.x === here.x && p.y === here.y));
  return room && s.entities.filter((o) => o !== e && isCreature(o) && (dislikes(e.kind, o.kind) || uneasy(e, o))).find((o) => room.some((p) => p.x === tileOf(o).x && p.y === tileOf(o).y));
}

function mending(s: GameState, e: Entity): string[] {
  const out: string[] = [];
  if (e.mood === 'afraid') out.push('It is hurt, and there is a mortal by it. Lift it out with the Hand, or send help.');
  if (e.unpaid > 0) out.push(`It was not paid. Have ${wageBill(s)} gold in the hall by payday, or it goes.`);
  if (e.hunger > HUNGER_EAT) out.push(noFood(s, e) || 'It is hungry, and there is food for it.');
  const foe = badCompany(s, e);
  if (foe) out.push(`It cannot abide ${fullName(foe)}. Build them separate rooms.`);
  else if (e.temper >= ANGRY_AT) out.push('A meal or a sleep will settle its temper.');
  if (e.sleep > SLEEP_AT) out.push(noBed(s, e) || 'It is tired, and there is a bed for it.');
  if (bedsOf(s).freeDry < 0) out.push('There are not beds enough for everybody. Lay more Lair.');
  if (out.length === 0 && e.hp < e.maxHp / 2) out.push('It is hurt. A meal, a sleep or time will mend it.');
  return out;
}

export function needsOf(s: GameState, e: Entity): Needs {
  const inHand = s.hand.includes(e);
  const doing = inHand ? 'In your hand' : e.dazed > 0 ? 'Finding its feet' : e.held > 0 ? 'Held fast' : DOING[e.task];
  if (!isCreature(e)) return { doing, wants: null, pay: '', mend: [] };
  const wage = wageOf(s, e);
  return {
    doing,
    wants: { hunger: part(e.hunger, HUNGER_LEAVE), tired: part(e.sleep, SLEEP_AT * 2), temper: part(e.temper, 100) },
    pay: wage === 0 ? 'Draws no wage' : `${wage} gold in ${Math.max(0, Math.ceil(s.payTimer))}s${e.unpaid > 0 ? `. Missed ${e.unpaid === 1 ? 'one payday' : `${e.unpaid} paydays`}` : ''}`,
    mend: inHand ? [] : mending(s, e),
  };
}

