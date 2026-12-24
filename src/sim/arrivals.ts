/** Who comes through the Portal, where they sleep, and what they cost by the head. */
import { CROWD, GUESTS, type Guest, HALL, TERMS } from '../data/arrivals';
import { BESTIARY, type BeastKind } from '../data/bestiary';
import { type Line, line, sayLine } from '../lang/say';
import { CELLS } from '../data/cells';
import type { RoomKey } from '../data/rooms';
import { ROOM_TILE } from './economy';
import { type Entity, isCreature, isWorker, whoIs } from './entities';
import { type GameState, TEG_VAULT_THRESHOLD, addLog, countKind, removeEntity, roomSize, vaultGold } from './game';
import { Tile, type Vec, idx, regionsOf, tilesOf } from './grid';
import { writeOff } from './book';
import { hallReach } from './hand';

const roomLine = (key: RoomKey): Line => line(`rooms.${key}.name`);

/** Creatures of the hall's own, in the hand, over a ploughman's shoulder or on the fire included. The dead waiting their turn have no bed. */
const kept = (s: GameState): Entity[] => [...s.entities, ...s.hand, ...s.entities.flatMap((e) => (e.captive && !isWorker(e) ? [e.captive] : [])), ...s.brews.filter((b) => b.lit).map((b) => b.who)].filter(isCreature);

/** The Pools the hall can walk to, largest first. Water under the rock that nobody has dug to is not the hall's yet. */
export function poolsOf(s: GameState): Vec[][] {
  const pools = regionsOf(s.grid, Tile.Pool);
  if (pools.length === 0) return pools;
  const reach = hallReach(s);
  return pools.filter(([p]) => p && reach[idx(s.grid, p.x, p.y)]);
}
const sizeOf = (s: GameState, room: RoomKey): number => (room === 'pool' ? (poolsOf(s)[0]?.length ?? 0) : roomSize(s, ROOM_TILE[room]));

export interface Beds {
  used: number;
  /** Of the beds there are, how many a dry creature, and a wet one, could still have. */
  freeDry: number;
  freeWet: number;
  all: number;
}

/** Wet beasts fill the Pool first and then take beds in the Lair. Nobody else will sleep in a Pool. */
export function bedsOf(s: GameState): Beds {
  const lair = Math.min(HALL.mostBeds, tilesOf(s.grid, Tile.Lair).length);
  const pool = Math.min(HALL.mostBeds - lair, poolsOf(s).flat().length);
  let [dry, wet] = [0, 0];
  for (const e of kept(s)) {
    const terms = e.turned ? { beds: 1, wet: false } : TERMS[e.kind as Guest];
    if (terms.wet) wet += terms.beds;
    else dry += terms.beds;
  }
  const inLair = dry + Math.max(0, wet - pool);
  const freeDry = lair - inLair;
  return { used: dry + wet, freeDry, freeWet: freeDry + Math.max(0, pool - wet), all: lair + pool };
}

/** How many of a kind the rooms would draw, beds aside. */
export function placesFor(s: GameState, kind: Guest): number {
  const t = TERMS[kind];
  for (const [room, n] of Object.entries(t.rooms)) if (sizeOf(s, room as RoomKey) < n) return 0;
  if (s.gold < (t.gold ?? 0)) return 0;
  const n = Math.floor((sizeOf(s, t.comesFor) * t.many) / t.tiles);
  return t.only ? Math.min(1, n) : n;
}

/** Everyone who would come now, and how likely each is against the rest: the places still open for it. */
export function candidates(s: GameState): { kind: BeastKind; weight: number }[] {
  const beds = bedsOf(s);
  const out: { kind: BeastKind; weight: number }[] = [];
  for (const kind of GUESTS) {
    if (!s.level.allowed.includes(kind)) continue;
    const { wet, beds: needs } = TERMS[kind];
    if ((wet ? beds.freeWet : beds.freeDry) < needs) continue;
    const weight = placesFor(s, kind) - countKind(s, kind);
    if (weight > 0) out.push({ kind, weight });
  }
  // The emissary does not stay, and wants no bed.
  if (s.level.allowed.includes('teg') && vaultGold(s) >= TEG_VAULT_THRESHOLD && s.tegCooldown <= 0 && countKind(s, 'teg') < 1) out.push({ kind: 'teg', weight: 1 });
  return out;
}

const COBLYNAU = 3;

/** Who, if anyone, steps through the Portal at this check. A missing Coblyn is always first; the hall's dice settle the rest. */
export function chooseArrival(s: GameState): BeastKind | null {
  if (countKind(s, 'coblyn') < COBLYNAU) return 'coblyn';
  const who = candidates(s);
  if (who.length < 2) return who[0]?.kind ?? null;
  let roll = s.rng() * who.reduce((sum, w) => sum + w.weight, 0);
  for (const { kind, weight } of who) {
    roll -= weight;
    if (roll < 0) return kind;
  }
  return (who.at(-1) as { kind: BeastKind }).kind;
}

/** What stands between a kind and the Portal, or null if nothing does. */
function lacking(s: GameState, kind: Guest): Line | null {
  const who = line(`beasts.${kind}.name`);
  const t = TERMS[kind];
  const beds = bedsOf(s);
  const short = Object.entries(t.rooms).filter(([room, n]) => sizeOf(s, room as RoomKey) < n);
  const [one, two] = short.map(([room, n]) => ({ room: roomLine(room as RoomKey), n }));
  if (one && two) return line('portal.rooms', { who, one: one.room, n: one.n, two: two.room, m: two.n });
  if (one) return line('portal.room', { who, one: one.room, n: one.n });
  if (s.gold < (t.gold ?? 0)) return line('portal.gold', { who, gold: t.gold ?? 0 });
  if (t.only && countKind(s, kind) > 0) return line('portal.only', { who });
  if (placesFor(s, kind) <= countKind(s, kind)) return line('portal.larger', { who, room: roomLine(t.comesFor) });
  const free = t.wet ? beds.freeWet : beds.freeDry;
  return free < t.beds ? line('portal.beds', { who, n: t.beds }) : null;
}

/** What the Portal has to say to a steward who looks at it: who may come next, or what they are waiting for. */
export const portalSays = (s: GameState): string => sayLine(portalLine(s));
export function portalLine(s: GameState): Line {
  if (countKind(s, 'coblyn') < COBLYNAU) return line('portal.coblyn');
  const next = candidates(s).sort((a, b) => b.weight - a.weight);
  if (next.length > 0) return line('portal.next', { who: next.map((w) => line(`beasts.${w.kind}.name`)).reduce((a, b) => line('lists.or', { a, b })) });
  const guests = GUESTS.filter((k) => s.level.allowed.includes(k));
  const beds = bedsOf(s);
  if (beds.all > 0 && beds.freeDry < 1 && guests.some((k) => placesFor(s, k) > countKind(s, k))) return line('portal.noBeds');
  const wants = guests.filter((k) => !(TERMS[k].only && countKind(s, k) > 0)).map((k) => lacking(s, k));
  return wants[0] ?? line('portal.nobody');
}

/** What a wage has come to in a hall of this size. */
export function wageOf(s: GameState, e: Pick<Entity, 'kind' | 'turned' | 'silent'>): number {
  if (e.silent) return 0; // it has not asked
  return Math.round((e.turned ? CELLS.wage : BESTIARY[e.kind].stats.wage) * (1 + CROWD.each * Math.max(0, kept(s).length - CROWD.over)));
}
export const wageBill = (s: GameState): number => s.entities.filter(isCreature).reduce((sum, e) => sum + wageOf(s, e), 0);

/** Too few beds, for too long, and the newest goes. */
export function tickBeds(s: GameState, dt: number): void {
  const { freeDry } = bedsOf(s);
  if (freeDry >= 0 || s.hunt) {
    s.bedless = 0;
    return;
  }
  if (s.bedless === 0) addLog(s, line('log.noBed', { n: -freeDry }), { about: 'beasts', urgent: true });
  s.bedless += dt;
  if (s.bedless < HALL.patience) return;
  const newest = s.entities.filter(isCreature).reduce<Entity | null>((a, b) => (a && a.id > b.id ? a : b), null);
  s.bedless = HALL.patience - HALL.again;
  if (!newest) return;
  removeEntity(s, newest);
  writeOff(s, newest, 'homeless');
  addLog(s, line('log.homeless', { who: whoIs(newest) }), { about: 'beasts', urgent: true });
}
