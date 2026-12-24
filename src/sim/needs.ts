/** What somebody in the hall is doing, how it is, and what would mend it: read off the sim, and changing nothing. */
import { dislikes } from '../data/bestiary';
import { say } from '../lang/say';
import { ANGRY_AT, HUNGER_EAT, HUNGER_LEAVE, SLEEP_AT, restTile } from './ai';
import { bedsOf, wageBill, wageOf } from './arrivals';
import { uneasy } from './cauldron';
import { ROOM_COST } from './economy';
import { type Entity, isCreature, tileOf, whoIs } from './entities';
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

const part = (n: number, most: number): number => Math.max(0, Math.min(1, n / most));

/** Why it has nothing to eat, or '' if it can get to something. */
function noFood(s: GameState, e: Entity): string {
  const nests = tilesOf(s.grid, Tile.Hatchery);
  if (nests.length === 0) return say('mend.noHatchery', { gold: ROOM_COST[Tile.Hatchery] });
  if (larder(s).eggs === 0) return say('mend.noEggs');
  return nests.some((p) => findPath(s.grid, tileOf(e), p, 'floor')) ? '' : say('mend.noWayToFood');
}

function noBed(s: GameState, e: Entity): string {
  const bed = restTile(s, e);
  if (!bed) return say('mend.noLair', { gold: ROOM_COST[Tile.Lair] });
  return findPath(s.grid, tileOf(e), bed, 'floor') ? '' : say('mend.noWayToBed');
}

/** Who shares its room and is the worse for it. */
function badCompany(s: GameState, e: Entity): Entity | undefined {
  const here = tileOf(e);
  const room = [Tile.Lair, Tile.Pool].flatMap((t) => regionsOf(s.grid, t)).find((r) => r.some((p) => p.x === here.x && p.y === here.y));
  return room && s.entities.filter((o) => o !== e && isCreature(o) && (dislikes(e.kind, o.kind) || uneasy(e, o))).find((o) => room.some((p) => p.x === tileOf(o).x && p.y === tileOf(o).y));
}

function mending(s: GameState, e: Entity): string[] {
  const out: string[] = [];
  if (e.mood === 'afraid') out.push(say('mend.afraid'));
  if (e.unpaid > 0) out.push(say('mend.unpaid', { gold: wageBill(s) }));
  if (e.hunger > HUNGER_EAT) out.push(noFood(s, e) || say('mend.food'));
  const foe = badCompany(s, e);
  if (foe) out.push(say('mend.company', { who: whoIs(foe) }));
  else if (e.temper >= ANGRY_AT) out.push(say('mend.temper'));
  if (e.sleep > SLEEP_AT) out.push(noBed(s, e) || say('mend.bed'));
  if (bedsOf(s).freeDry < 0) out.push(say('mend.fewBeds'));
  if (out.length === 0 && e.hp < e.maxHp / 2) out.push(say('mend.hurt'));
  return out;
}

export function needsOf(s: GameState, e: Entity): Needs {
  const inHand = s.hand.includes(e);
  const doing = say(inHand ? 'doing.inHand' : e.dazed > 0 ? 'doing.dazed' : e.held > 0 ? 'doing.held' : `doing.${e.task}`);
  if (!isCreature(e)) return { doing, wants: null, pay: '', mend: [] };
  const gold = wageOf(s, e);
  const n = Math.max(0, Math.ceil(s.payTimer));
  return {
    doing,
    wants: { hunger: part(e.hunger, HUNGER_LEAVE), tired: part(e.sleep, SLEEP_AT * 2), temper: part(e.temper, 100) },
    pay: gold === 0 ? say('pay.none') : e.unpaid > 0 ? say('pay.missed', { gold, n, missed: e.unpaid }) : say('pay.due', { gold, n }),
    mend: inHand ? [] : mending(s, e),
  };
}

