import {
  BESTIARY,
  BESTIARY_ORDER,
  GWYDION,
  HAFGAN,
  HERO_DROP,
  PWCA,
  type HeroKind,
  TRADES,
  type BeastKind,
  type TradeKind,
  isNamed,
  WARD_SECONDS,
} from '../data/bestiary';
import type { DoorKind } from '../data/doors';
import { EXPOSED, type EngineKind } from '../data/engines';
import { type Level, THE_CAIRN } from '../data/levels';
import { ROOMS, type RoomEntry } from '../data/rooms';
import { AWEN, type WordKind } from '../data/steward';
import { TRAIT } from '../data/veterans';
import { endlessWave } from '../data/endless';
import { BREATH, FIRST_WAVE_AT, WAVE_INTERVAL, type WaveSchedule } from '../data/waves';
import { type YearKey, goldIn, wavesIn, yearOf } from '../data/years';
import {
  GOLD_SEAM_PAYOUT,
  HEART_HP,
  FIRST_PAYDAY,
  PAY_INTERVAL,
  ROOM_COST,
  ROOM_TILE,
  TREASURY_BASE_CAPACITY,
  TREASURY_REGION_BONUS,
  UNPAID_TOLERANCE,
  sellPrice,
} from './economy';
import { type Boulder, type Dark, type Door, type Drop, type Entity, type Horn, type Trap, fullName, hasTrait, isCreature, isFair, isHero, spawnEntity } from './entities';
import {
  GATE_POS,
  type Grid,
  HEART_POS,
  PORTAL_POS,
  type RoomTile,
  Tile,
  type Vec,
  gatesOf,
  gridFromRows,
  inBounds,
  isCorridor,
  isMarked,
  isRock,
  isRoom,
  largestRegion,
  regionsOf,
  setMarked,
  setTile,
  tileAt,
  tilesOf,
} from './grid';
import { type Rng, mulberry32 } from './rng';
import { chooseArrival, tickBeds, wageBill, wageOf } from './arrivals';
import { type Book, closeWave, countHeads, newBook, writeOff } from './book';
import { type Brew, type Fallen, cauldronBlock, cauldronPlot, cauldronTiles, layOut, tickCauldron } from './cauldron';
import { type Prisoner, dropCaptive, partyToCome, rescueParty, takeDown, tickCells } from './cells';
import { type TaskState, tickTasks } from './tasks';
import { type Nest, tickHatchery } from './hatchery';
import { type Lesson, tickLesson } from './lesson';
import { type Veteran, learnFromWave, nameFor, welcome } from './veterans';
import { WAVE_STAGGER } from './waves';

export type Status = 'playing' | 'won' | 'lost';

/** What a line is about, for whoever wants only some of them. */
export type LogTopic = 'hall' | 'beasts' | 'mortals' | 'works';
export interface LogLine {
  t: number;
  text: string;
  /** Left out for the hall itself. */
  about?: LogTopic;
  /** Something is about to be lost, or has been. */
  urgent?: true;
  /** The tile it happened on. */
  at?: Vec;
}

/**
 * How much of a creature's manual page can be read. A page starts as a
 * silhouette with the gloss; seeing the creature in the hall unlocks the
 * text and stats; surviving a wave (or, for a mortal, being slain) unlocks
 * the field notes.
 */
export type PageState = 'unseen' | 'seen' | 'studied';
export type Pages = Record<BeastKind, PageState>;

export const freshPages = (): Pages =>
  Object.fromEntries(BESTIARY_ORDER.map((k) => [k, 'unseen'])) as Pages;

const PAGE_ORDER: readonly PageState[] = ['unseen', 'seen', 'studied'];
/** The best of two sets of unlocks: loading an old hall never makes the manual forget. */
export function mergePages(a: Pages, b: Pages): Pages {
  const out = freshPages();
  for (const k of BESTIARY_ORDER) {
    const [x, y] = [a[k] ?? 'unseen', b[k] ?? 'unseen'];
    out[k] = PAGE_ORDER.indexOf(x) >= PAGE_ORDER.indexOf(y) ? x : y;
  }
  return out;
}

/** Things that happened this tick that a renderer or mixer may want to react to. */
export type SimEvent =
  | { kind: 'dig'; x: number; y: number; gold: boolean }
  | { kind: 'heart' }
  /** `by` is whoever struck, or null for an engine. */
  | { kind: 'hit'; x: number; y: number; id: number; on: BeastKind; hero: boolean; amount: number; by: { id: number; kind: BeastKind; x: number; y: number } | null }
  | { kind: 'death'; x: number; y: number; hero: boolean }
  /** A raider with a name is at the Gate. */
  | { kind: 'named'; who: BeastKind }
  | { kind: 'bay'; x: number; y: number; id: number }
  | { kind: 'arrive'; beast: BeastKind }
  | { kind: 'wave'; n: number }
  | { kind: 'step'; x: number; y: number; open: number }
  | { kind: 'lift' | 'drop' | 'horn' | 'rank' | 'rob' | 'smash' | 'song' | 'fell' | 'whole' | 'snatch' | 'glamour' | 'jail'; x: number; y: number }
  | { kind: 'door'; what: 'key' | 'knock' | 'break'; door: DoorKind; x: number; y: number }
  | { kind: 'spring'; engine: EngineKind; x: number; y: number }
  | { kind: 'word'; word: WordKind; x: number; y: number };

export interface MapChange {
  x: number;
  y: number;
  version: number;
}

export interface GameState {
  grid: Grid;
  rng: Rng;
  time: number;
  /** Gold the steward can spend: the purse plus what the Treasury holds. */
  gold: number;
  /** The starting coin, which needs no vault. Spending draws on it first. */
  purse: number;
  heartHp: number;
  status: Status;
  entities: Entity[];
  /** Creatures in the steward's hand, in the order they were lifted. They are not in `entities`. */
  hand: Entity[];
  /** The horn, while it is planted. */
  horn: Horn | null;
  /** What the steward's words are paid for with, 0..100. */
  awen: number;
  /** Sim time each word can be spoken again. */
  wordReady: Partial<Record<WordKind, number>>;
  /** Sim time the Coblynau stop hurrying. */
  hasteUntil: number;
  darks: Dark[];
  /** Loose gold on the floor, waiting for a Coblyn (or a thief). */
  drops: Drop[];
  /** The level being played (its schedule is also kept on `schedule`). */
  level: Level;
  /** How hard it is. See data/years.ts. */
  year: YearKey;
  /** The level's waves, as that year has them. */
  schedule: WaveSchedule;
  /** Every Gate on the map; wave specs index into it. */
  gates: Vec[];
  /** Waves that have been announced so far. */
  wave: number;
  /** When the next wave is announced, or Infinity after the last. */
  nextWaveAt: number;
  /** Sim time until which the hall is left in peace after a wave. */
  graceUntil: number;
  /** How far behind its time the latest wave came, in seconds. */
  late: number;
  /** How long the first wave was kept back for a lesson; the rest keep their distance from it. */
  held: number;
  /** The first hall being taught, or null. See lesson.ts. */
  lesson: Lesson | null;
  /** Heroes still queued to step through the Gate for the current wave. */
  pendingHeroes: HeroKind[];
  /** Which Gate the pending heroes use. */
  pendingGate: number;
  /** Mortals slain and mortals who lost their nerve and left. */
  slain: number;
  fled: number;
  traps: Trap[];
  doors: Door[];
  boulders: Boulder[];
  /** The passing bell, while it tolls: where, and until when. */
  alarm: { x: number; y: number; until: number } | null;
  spawnTimer: number;
  arrivalTimer: number;
  payTimer: number;
  log: LogLine[];
  nextId: number;
  /** Bumped on every tile change; entities compare it to decide whether to re-plan. */
  mapVersion: number;
  /** Recent tile changes, newest last, so a path can tell whether it was affected. */
  mapChanges: MapChange[];
  /** Bestiary unlock progress; the UI persists it. */
  pages: Pages;
  /** A wave has been announced and not yet cleared. */
  waveActive: boolean;
  /** No mortal passes the Gate before this sim time. */
  wardUntil: number;
  /** Seconds before the Fair Folk will consider another visit. */
  tegCooldown: number;
  /** Hatchery tiles that are not full. */
  nests: Nest[];
  prisoners: Prisoner[];
  /** The hall's own dead, while there is a Cauldron to take them to, and those already in it. */
  fallen: Fallen[];
  brews: Brew[];
  /** Mortals taken alive. */
  taken: number;
  /** What is written down for the end. */
  book: Book;
  /** What has been said of each of the level's tasks, so that it is said once. */
  taskSaid: TaskState[];
  /** Waves up to this one have been told of by somebody who should know. */
  known: number;
  /** When the steward was last told that the Hatchery was bare. */
  bareAt: number;
  /** When the hall last said that a mortal was near the Heart. */
  nearAt: number;
  /** Seconds the hall has been short of beds. */
  bedless: number;
  /** Sim time of the last squabble log line, so the log is not spammed. */
  squabbleLogAt: number;
  /** Where rock was recently dug or tunnelled, for the renderer's rubble. */
  rubble: { x: number; y: number; t: number }[];
  /** Footprints: Gwydion's, while he is hidden among his images. */
  prints: { x: number; y: number; t: number }[];
  /** The recently fallen, for the renderer's dead frames. */
  corpses: { kind: BeastKind; x: number; y: number; facing: -1 | 1; t: number }[];
  /** Events since the consumer last drained them (see takeEvents). */
  events: SimEvent[];
  /** Who followed the steward down from the last level; they come again if the hall is started over. */
  brought: Veteran[];
  /** The seed this hall was dug with. */
  seed: number;
  /** The Hunt has returned: the hounds are Arawn's and the mortals are prey. */
  hunt: boolean;
}

export const ARRIVAL_INTERVAL = 7;
export const MAX_LOG = 200;
export const MAX_MAP_CHANGES = 64;

/** The last wave there is; in an endless hall, the last that has been drawn up, which is never the last. */
export const finalWave = (s: GameState): number => s.schedule.waves.length;
/** How far ahead endless waves are drawn up: further than any prisoner can tell of. */
const AHEAD = 8;
export function drawUp(s: GameState): void {
  const { waves, endless } = s.schedule;
  if (endless === undefined) return;
  const written = s.level.schedule.waves;
  const after = written.length === 0 ? 0 : written.at(-1)!.at + WAVE_INTERVAL - FIRST_WAVE_AT;
  while (waves.length < s.wave + AHEAD) {
    const w = endlessWave(endless, waves.length - written.length + 1, s.gates.length);
    waves.push({ ...w, at: w.at + after });
  }
}

/**
 * A new hall. The default level is the Cairn; a schedule may be passed on
 * its own for tests. Pages carry bestiary unlocks across games, and
 * `brought` are the creatures that come along from the last level.
 */
export function createGame(seed = Date.now() & 0xffffffff, pages: Pages = freshPages(), levelOrSchedule: Level | WaveSchedule = THE_CAIRN, brought: readonly Veteran[] = [], year: YearKey = 'common'): GameState {
  const level: Level = 'rows' in levelOrSchedule ? levelOrSchedule : { ...THE_CAIRN, schedule: levelOrSchedule };
  const written = wavesIn(level, year);
  const schedule = { ...written, waves: [...written.waves] }; // endless ones are added to
  const gold = goldIn(level, year);
  const rng = mulberry32(seed);
  const grid = gridFromRows(level.rows, level.goldFraction, rng);
  const s: GameState = {
    grid,
    gates: gatesOf(grid),
    level,
    schedule,
    rng,
    seed,
    brought: [...brought],
    hunt: false,
    time: 0,
    year,
    gold,
    purse: gold,
    heartHp: HEART_HP,
    status: 'playing',
    entities: [],
    hand: [],
    horn: null,
    awen: AWEN.start,
    wordReady: {},
    hasteUntil: 0,
    darks: [],
    drops: [],
    wave: 0,
    nextWaveAt: Infinity,
    graceUntil: 0,
    late: 0,
    held: 0,
    lesson: null,
    pendingHeroes: [],
    pendingGate: 0,
    slain: 0,
    fled: 0,
    traps: [],
    doors: [],
    boulders: [],
    alarm: null,
    spawnTimer: 0,
    arrivalTimer: ARRIVAL_INTERVAL,
    payTimer: FIRST_PAYDAY,
    log: [],
    nextId: 1,
    mapVersion: 0,
    mapChanges: [],
    pages: { ...pages },
    waveActive: false,
    wardUntil: 0,
    tegCooldown: 0,
    nests: [],
    prisoners: [],
    fallen: [],
    brews: [],
    taken: 0,
    book: newBook(),
    taskSaid: [],
    known: 0,
    bareAt: -1e6,
    nearAt: -1e6,
    bedless: 0,
    squabbleLogAt: -Infinity,
    rubble: [],
    prints: [],
    corpses: [],
    events: [],
  };
  drawUp(s);
  s.nextWaveAt = s.schedule.waves[0]?.at ?? Infinity;
  // Three Coblynau are already at work when the steward takes the keys: on floor near the Heart.
  const heart = tilesOf(grid, Tile.Heart)[0] ?? HEART_POS;
  const spots = tilesOf(grid, Tile.Floor)
    .map((p) => ({ p, d: Math.hypot(p.x - heart.x, p.y - heart.y) }))
    .sort((a, b) => a.d - b.d)
    .map((x) => x.p);
  for (let i = 0; i < 3; i++) spawn(s, 'coblyn', spots[Math.min(spots.length - 1, i * 2)] ?? heart);
  addLog(s, 'Arawn rides with the Hunt. The hall is yours to keep until he returns.');
  welcome(s, brought, [spots[Math.min(spots.length - 1, 1)] ?? heart, spots[Math.min(spots.length - 1, 3)] ?? heart]);
  return s;
}

/** Where the Heart stands on this map. */
export const heartOf = (s: GameState): Vec => tilesOf(s.grid, Tile.Heart)[0] ?? HEART_POS;
/** Where the Portal is on this map. */
export const portalOf = (s: GameState): Vec => tilesOf(s.grid, Tile.Portal)[0] ?? PORTAL_POS;

export function addLog(s: GameState, text: string, { about, urgent, at }: { about?: LogTopic; urgent?: boolean; at?: Vec | undefined } = {}): void {
  s.log.push({ t: s.time, text, ...(about ? { about } : {}), ...(urgent ? { urgent: true } : {}), ...(at ? { at: { x: Math.round(at.x), y: Math.round(at.y) } } : {}) });
  if (s.log.length > MAX_LOG) s.log.shift();
}

export function spawn(s: GameState, kind: BeastKind, at: Vec): Entity {
  const e = spawnEntity(s.nextId++, kind, at);
  e.name = nameFor(s, kind, e.id);
  s.entities.push(e);
  if (s.pages[kind] === 'unseen') {
    s.pages[kind] = 'seen';
    addLog(s, `The manual's page on the ${BESTIARY[kind].name} is legible now.`);
  }
  return e;
}

/** Unlock a page's field notes. */
export function studyPage(s: GameState, kind: BeastKind): void {
  if (s.pages[kind] === 'studied') return;
  s.pages[kind] = 'studied';
  addLog(s, `Field notes on the ${BESTIARY[kind].name} have been added to the manual.`);
}

export function removeEntity(s: GameState, e: Entity): void {
  const i = s.entities.indexOf(e);
  if (i >= 0) s.entities.splice(i, 1);
}

export function heroCount(s: GameState): number {
  return s.entities.filter(isHero).length;
}

/** How many of a kind the hall has, counting any in the steward's hand or under Amaethon's arm: the Portal does not replace those. */
export function countKind(s: GameState, kind: BeastKind): number {
  return s.entities.filter((e) => e.kind === kind || e.captive?.kind === kind).length + s.hand.filter((e) => e.kind === kind).length;
}

export const MAX_EVENTS = 64;

export function emit(s: GameState, ev: SimEvent): void {
  s.events.push(ev);
  if (s.events.length > MAX_EVENTS) s.events.shift();
}

/** Hand over and clear the pending events. */
export function takeEvents(s: GameState): SimEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}

export const RUBBLE_SECONDS = 4;
export const CORPSE_SECONDS = 6;
export const PRINT_SECONDS = 4;

/** Record a tile change so cached paths near it can be re-planned. */
export function touchMap(s: GameState, x: number, y: number): void {
  s.mapVersion += 1;
  s.mapChanges.push({ x, y, version: s.mapVersion });
  if (s.mapChanges.length > MAX_MAP_CHANGES) s.mapChanges.shift();
}

// ---------- gold ----------

/**
 * Gold the Treasury can hold. Each tile holds 50; tiles in a region of
 * four or more hold 10 more per extra tile in the region, capped at 100.
 */
export function treasuryCapacity(g: Grid): number {
  let cap = 0;
  for (const region of regionsOf(g, Tile.Treasury)) {
    const perTile = Math.min(100, TREASURY_BASE_CAPACITY + Math.max(0, region.length - 3) * TREASURY_REGION_BONUS);
    cap += perTile * region.length;
  }
  return cap;
}

/** Gold sitting in the Treasury: everything that is not the purse. */
export const vaultGold = (s: GameState): number => Math.max(0, s.gold - Math.min(s.purse, s.gold));

/** Gold the Treasury could still take. The purse does not need a vault. */
export function treasurySpace(s: GameState): number {
  return Math.max(0, treasuryCapacity(s.grid) - vaultGold(s));
}

/** Pay out of the purse first, then the vault. Returns false if the hall cannot afford it. */
export function spend(s: GameState, amount: number): boolean {
  if (s.gold < amount) return false;
  const purse = Math.min(s.purse, s.gold);
  s.gold -= amount;
  s.purse = Math.max(0, purse - amount);
  return true;
}

/** Give gold back. It goes in the purse: coin in hand needs no vault. */
export function refund(s: GameState, amount: number): void {
  s.purse = Math.min(s.purse, s.gold) + amount;
  s.gold += amount;
}

export function dropGold(s: GameState, at: Vec, gold: number): void {
  if (gold <= 0) return;
  const existing = s.drops.find((d) => d.x === at.x && d.y === at.y);
  if (existing) existing.gold += gold;
  else s.drops.push({ x: at.x, y: at.y, gold });
}

/** Loose gold lying on the floor. */
export const looseGold = (s: GameState): number => s.drops.reduce((n, d) => n + d.gold, 0);

/** Bank carried gold. Returns what did not fit, which stays in hand. */
export function depositGold(s: GameState, amount: number): number {
  const take = Math.min(amount, treasurySpace(s));
  s.gold += take;
  s.book.earned += take;
  return amount - take;
}

// ---------- steward actions ----------

/** Mark or unmark a rock tile for digging. Returns true if the tile changed. */
export function markDig(s: GameState, x: number, y: number, on: boolean): boolean {
  if (!inBounds(s.grid, x, y) || !isRock(tileAt(s.grid, x, y))) return false;
  if (isMarked(s.grid, x, y) === on) return false;
  setMarked(s.grid, x, y, on);
  return true;
}

export type PaintResult = 'built' | 'sold' | 'poor' | 'blocked';

/**
 * Paint a room onto Floor (paying its cost), or click the same room again to
 * sell it back for half. Other tiles, and floor with a trap planned or built
 * on it, are left alone. Selling a Treasury tile the hall can no longer afford to lose spills the excess on the floor.
 */
export function paintRoom(s: GameState, x: number, y: number, room: RoomTile): PaintResult {
  if (!inBounds(s.grid, x, y)) return 'blocked';
  const t = tileAt(s.grid, x, y);
  if (t === room) {
    for (const p of room === Tile.Cauldron ? cauldronTiles(s) : [{ x, y }]) {
      setTile(s.grid, p.x, p.y, Tile.Floor);
      touchMap(s, p.x, p.y);
    }
    const over = Math.max(0, vaultGold(s) - treasuryCapacity(s.grid));
    if (over > 0) {
      s.gold -= over;
      s.book.earned -= over; // it was, and will be again when somebody picks it up
      dropGold(s, { x, y }, over);
      addLog(s, `${over} gold spills from the broken vault. Someone should pick that up.`, { about: 'works', urgent: true, at: { x, y } });
    }
    refund(s, sellPrice(room));
    return 'sold';
  }
  // A trap or a door keeps its tile: a room over it would hide it, not remove it.
  if (t !== Tile.Floor || trapAt(s, x, y) || doorAt(s, x, y)) return 'blocked';
  if (!roomsOf(s.level).some((r) => ROOM_TILE[r.key] === room)) return 'blocked';
  const plot = room === Tile.Cauldron ? cauldronPlot({ x, y }) : [{ x, y }];
  if (room === Tile.Cauldron && cauldronBlock(s, { x, y })) return 'blocked';
  if (!spend(s, ROOM_COST[room])) return 'poor';
  for (const p of plot) {
    setTile(s.grid, p.x, p.y, room);
    touchMap(s, p.x, p.y);
  }
  return 'built';
}

/** A worker finishes digging a tile: rock becomes Floor; a gold seam leaves a pile. */
export function digTile(s: GameState, x: number, y: number): number {
  const t = tileAt(s.grid, x, y);
  if (!isRock(t)) return 0;
  const pay = t === Tile.Gold ? GOLD_SEAM_PAYOUT : 0;
  setTile(s.grid, x, y, Tile.Floor);
  setMarked(s.grid, x, y, false);
  touchMap(s, x, y);
  leaveRubble(s, x, y);
  emit(s, { kind: 'dig', x, y, gold: pay > 0 });
  dropGold(s, { x, y }, pay);
  return pay;
}

/** A hero finishes tunnelling through a tile: it becomes Floor, unpaid. */
export function tunnelTile(s: GameState, x: number, y: number): void {
  if (isRock(tileAt(s.grid, x, y))) {
    setTile(s.grid, x, y, Tile.Floor);
    setMarked(s.grid, x, y, false);
    touchMap(s, x, y);
    leaveRubble(s, x, y);
  }
}

/** The roof comes down on a floor tile and it is rock again. Anyone whose way led through it thinks again. */
export function collapseTile(s: GameState, x: number, y: number): void {
  setTile(s.grid, x, y, Tile.Rock);
  touchMap(s, x, y);
  for (const e of s.entities) {
    if (!e.path.some((p) => p.x === x && p.y === y)) continue;
    Object.assign(e, { task: 'idle', path: [], pathGoal: null, target: null, targetId: null, timer: 0 } satisfies Partial<Entity>);
  }
}

function leaveRubble(s: GameState, x: number, y: number): void {
  s.rubble.push({ x, y, t: s.time });
  if (s.rubble.length > 32) s.rubble.shift();
}

/** The rooms this level lets the steward build. */
export const roomsOf = (level: Level): RoomEntry[] => ROOMS.filter((r) => !level.without?.includes(r.key));

/** Largest contiguous region of a room. Arrival rules read this, not raw tile counts. */
export const roomSize = (s: GameState, room: RoomTile): number => largestRegion(s.grid, room);
export const hasRoom = (t: Tile): t is RoomTile => isRoom(t);

// ---------- damage and death ----------

/** `by` is whoever of the hall struck the blow; an engine has nobody. */
export function damage(s: GameState, target: Entity, amount: number, by: Entity | null = null): void {
  if (target.kind === 'lord') s.book.lords[target.id] = s.book.lords[target.id] !== false && by?.kind === 'cwn';
  if (target.image > 0) {
    strikeImage(s, target);
    return;
  }
  // The Gwyllgi holds the road: half damage while it stands in a corridor.
  if (target.kind === 'gwyllgi' && isCorridor(s.grid, Math.round(target.x), Math.round(target.y))) amount *= hasTrait(target) ? TRAIT.gwyllgi : 0.5;
  if (isHero(target) && (target.held > 0 || target.slow > 0)) amount *= EXPOSED;
  target.hp -= amount;
  target.flash = 0.25;
  if (target.kind === 'pwca' && s.time - target.shutAt >= PWCA.again) target.shutAt = s.time;
  // A blow breaks the harper's hold, and it is wide awake after.
  if (target.task === 'lulled') Object.assign(target, { task: 'idle', timer: 0, sleep: 0 } satisfies Partial<Entity>);
  emit(s, { kind: 'hit', x: target.x, y: target.y, id: target.id, on: target.kind, hero: isHero(target), amount, by: by && { id: by.id, kind: by.kind, x: by.x, y: by.y } });
  if (isFair(target)) {
    offendEmissary(s, target, 'struck');
    return;
  }
  if (target.kind === 'gwydion' && dispel(s)) {
    target.stay = GWYDION.again;
    addLog(s, 'That one was there. The others go out like candles, and Gwydion is standing in the hall with his staff.', { about: 'mortals' });
  }
  if (target.kind === 'hafgan') {
    if (target.task === 'felled') {
      Object.assign(target, { hp: target.maxHp, task: 'idle', timer: 0 } satisfies Partial<Entity>);
      emit(s, { kind: 'whole', x: target.x, y: target.y });
      addLog(s, 'Somebody has struck him again. Hafgan gets up, and he is whole.', { about: 'mortals', urgent: true, at: target });
      return;
    }
    if (target.hp <= 0) {
      Object.assign(target, { hp: 1, task: 'felled', timer: HAFGAN.down, path: [], pathGoal: null, targetId: null } satisfies Partial<Entity>);
      emit(s, { kind: 'fell', x: target.x, y: target.y });
      addLog(s, `Hafgan is down, and asks to be finished. Do not. Keep everyone off him for ${HAFGAN.down} seconds.`, { about: 'mortals', urgent: true, at: target });
      return;
    }
  }
  if (target.hp <= 0) slay(s, target);
}

/** A blow lands on nothing. After a few of those the creature has seen through it. */
function strikeImage(s: GameState, e: Entity): void {
  e.image -= 1;
  e.flash = 0.25;
  emit(s, { kind: 'glamour', x: e.x, y: e.y });
  if (e.image > 0) return;
  removeEntity(s, e);
}

/** Gwydion's images go out. True if there were any. */
export function dispel(s: GameState): boolean {
  const images = s.entities.filter((e) => e.image > 0);
  for (const e of images) {
    emit(s, { kind: 'glamour', x: e.x, y: e.y });
    removeEntity(s, e);
  }
  return images.length > 0;
}

/** Dead, and this time he stays so. */
export function slay(s: GameState, target: Entity): void {
  if (takeDown(s, target)) {
    loseHeart(s, target);
    return;
  }
  removeEntity(s, target);
  const at = { x: Math.round(target.x), y: Math.round(target.y) };
  const kept = layOut(s, target);
  if (!kept) s.corpses.push({ kind: target.kind, x: at.x, y: at.y, facing: target.facing, t: s.time });
  if (s.corpses.length > 24) s.corpses.shift();
  emit(s, { kind: 'death', x: at.x, y: at.y, hero: isHero(target) });
  if (isHero(target)) {
    const kind = target.kind as HeroKind;
    studyPage(s, kind);
    s.slain += 1;
    if (kind === 'hafgan') s.book.king = true;
    if (s.book.lords[target.id]) s.book.hounded += 1;
    if (target.captive) letGo(s, target);
    const gold = spillPurse(s, target);
    addLog(s, DEATH_LOG[kind](gold), { about: 'mortals', at: target });
    // One who has lain there twenty seconds already has been grieved for.
    if (target.task !== 'downed') loseHeart(s, target);
  } else {
    dropGold(s, at, target.carrying);
    dropCaptive(s, target);
    writeOff(s, target, 'slain');
    addLog(s, `The hall is quieter. ${fullName(target)} has been slain.${kept ? ' There is the Cauldron, if a Coblyn is quick.' : ''}`, { about: 'beasts', urgent: true, at: target });
  }
}

/** His purse, once, and whatever he has picked up since. */
export function spillPurse(s: GameState, e: Entity): number {
  const gold = (e.robbed ? 0 : HERO_DROP[e.kind as HeroKind]) + e.carrying;
  dropGold(s, { x: Math.round(e.x), y: Math.round(e.y) }, gold);
  e.robbed = true;
  e.carrying = 0;
  return gold;
}

/** What the others make of seeing him go down. */
function loseHeart(s: GameState, fallen: Entity): void {
  // The levy's nerve goes with the first of them to fall.
  if (fallen.kind === 'levy') {
    for (const o of s.entities) if (o.kind === 'levy') o.morale = 0;
  }
  // Allies who saw it lose heart.
  for (const o of s.entities) {
    if (isHero(o) && Math.hypot(o.x - fallen.x, o.y - fallen.y) <= 6) o.morale = Math.max(0, o.morale - 25);
  }
}

/** Whoever Amaethon was carrying is put down where he fell, unhurt. */
function letGo(s: GameState, e: Entity): void {
  const back = e.captive as Entity;
  e.captive = null;
  const at = { x: Math.round(e.x), y: Math.round(e.y) };
  Object.assign(back, { x: at.x, y: at.y, px: at.x, py: at.y, task: 'idle', path: [], pathGoal: null, target: null, targetId: null, dazed: 1 } satisfies Partial<Entity>);
  s.entities.push(back);
  addLog(s, `${fullName(back)} shakes itself and is back in the hall.`, { about: 'beasts' });
}

const DEATH_LOG: Record<HeroKind, (gold: number) => string> = {
  knight: (g) => `The knight's plume is in the dirt. ${g} gold spills from his purse.`,
  priest: (g) => `The hedge-priest has stopped talking. ${g} gold found in his sandal.`,
  lord: (g) => `The Cantref Lord is down, and a hundred farms are suddenly for sale. ${g} gold in his purse.`,
  levy: (g) => `A levy falls, and the rest remember their farms. ${g} gold and a billhook.`,
  robber: (g) => `The tomb-robber is down, and the sack with him. ${g} gold rolls out of it.`,
  sapper: (g) => `The sapper is down. It is very quiet in the rock. ${g} gold and a good pick.`,
  harper: (g) => `The harp hits the floor in the wrong key, and the hall wakes up. ${g} gold.`,
  hafgan: (g) => `Nobody touches him, and Hafgan dies of the one blow, as he was always going to. ${g} gold. Annwn has one king.`,
  amaethon: (g) => `Amaethon is down, a long way from his plough. ${g} gold.`,
  gwydion: (g) => `Gwydion falls, and there is only the one of him. ${g} gold, some of which is toadstools.`,
  relic: (g) => `The reliquary bearer drops, and the box with him. The hush lifts. ${g} gold.`,
};

/** A mortal whose nerve is gone reaches the Gate and leaves with what he carries. */
export function heroFlees(s: GameState, e: Entity): void {
  removeEntity(s, e);
  if (e.image > 0) return;
  if (e.kind === 'gwydion') dispel(s);
  s.fled += 1;
  s.book.stolen += e.carrying;
  if (e.captive) {
    writeOff(s, e.captive, 'taken');
    addLog(s, `Amaethon is gone up the stair with ${fullName(e.captive)} under his arm. There has been a war about less.`, { about: 'beasts', urgent: true, at: e });
    return;
  }
  addLog(s, `The ${BESTIARY[e.kind].name} has had enough and is gone up the stair${e.carrying > 0 ? ` with ${e.carrying} of your gold` : ''}.`, { about: 'mortals', at: e });
}

export function strikeHeart(s: GameState, e: Entity, blow = BESTIARY[e.kind].stats.attack): void {
  const was = s.heartHp;
  s.heartHp = Math.max(0, was - blow);
  const kind = e.kind as HeroKind;
  s.book.struck[kind] = (s.book.struck[kind] ?? 0) + was - s.heartHp;
  emit(s, { kind: 'heart' });
  if (!e.struckHeart) {
    e.struckHeart = true;
    addLog(s, e.kind === 'relic' ? 'The bearer has knelt down by the Heart and begun to pray, and it does not like it.' : `Steel on the Heart. The ${BESTIARY[e.kind].name} has reached it, and the hall shudders.`, { about: 'mortals', urgent: true, at: heartOf(s) });
  }
}

// ---------- the Fair Folk ----------

export const TEG_STAY = 60;
export const TEG_COOLDOWN = 120;
export const TEG_VAULT_THRESHOLD = 150;

export const emissary = (s: GameState): Entity | undefined => s.entities.find(isFair);

/** The emissary leaves at once, and remembers. */
export function offendEmissary(s: GameState, e: Entity, how: 'struck' | 'robbed'): void {
  removeEntity(s, e);
  s.tegCooldown = TEG_COOLDOWN * 2;
  s.book.offended += 1;
  addLog(
    s,
    how === 'struck'
      ? 'The emissary is struck, and is simply not there any more. A note has been made.'
      : "The Pwca has lifted something from the emissary's sleeve. The emissary leaves without a word, which is worse.",
  );
}

/** Buy one of the emissary's terms. Needs an emissary present and the gold. */
export function trade(s: GameState, kind: TradeKind): boolean {
  if (!emissary(s) || !spend(s, TRADES[kind].cost)) return false;
  s.book.trades += 1;
  if (kind === 'heal') {
    for (const e of s.entities) if (!isHero(e)) e.hp = e.maxHp;
    addLog(s, 'The emissary says a word in a language with no vowels, and every wound in the hall closes.');
  } else {
    s.wardUntil = s.time + WARD_SECONDS;
    addLog(s, `The emissary hangs something small on the Gate. Nothing mortal will pass it for ${WARD_SECONDS} seconds.`);
  }
  return true;
}

export const warded = (s: GameState): boolean => s.time < s.wardUntil;

// ---------- arrivals ----------

export const ARRIVAL_LOG: Record<BeastKind, string> = {
  coblyn: 'A tapping behind the seam. A Coblyn has come up through the portal.',
  cwn: 'Baying, then silence. A Cŵn Annwn has slunk in from the portal.',
  pwca: 'Two lamp-yellow eyes open in the dark. A Pwca has taken up residence.',
  gwyllgi: 'Something the size of a calf has lain down across the corridor. The Gwyllgi is here.',
  ceffyl: 'The Pool goes still, then empties itself upward. A Ceffyl Dŵr shakes the water off.',
  afanc: 'The floor shakes and the walls reconsider. The Afanc has arrived.',
  teg: 'A courtesy at the portal. An emissary of the Tylwyth Teg has terms, if the steward has a minute.',
  knight: 'Boots on the stair. A Mortal Knight is in the hall.',
  priest: 'A psalm, badly sung. A Hedge-Priest is in the hall.',
  lord: 'A banner, and a man who expects the banner to be enough. The Cantref Lord is in the hall.',
  levy: 'Singing on the stair. The levy is in the hall, and has not yet noticed.',
  robber: 'Soft shoes on the stair, and an empty sack. A Tomb-robber is in the hall.',
  sapper: 'Someone is knocking on the rock and listening. A Sapper is in the hall.',
  harper: 'Three notes on the stair, and the hounds lie down. A Harper is in the hall.',
  hafgan: 'A king of Annwn, and not yours. Hafgan is in the hall.',
  amaethon: 'A farmer, looking over the stock. Amaethon fab Dôn is in the hall.',
  gwydion: 'Hooves on the stair, and paws, and only one pair of feet. Gwydion is in the hall.',
  relic: 'A silence walks in. The reliquary bearer is in the hall.',
};

function tickArrivals(s: GameState, dt: number): void {
  s.arrivalTimer -= dt;
  if (s.arrivalTimer > 0) return;
  s.arrivalTimer += ARRIVAL_INTERVAL;
  const kind = chooseArrival(s);
  if (!kind) return;
  const e = spawn(s, kind, portalOf(s));
  if (kind === 'teg') e.stay = TEG_STAY;
  emit(s, { kind: 'arrive', beast: kind });
  addLog(s, ARRIVAL_LOG[kind] + (e.name ? ` It answers to ${e.name}.` : ''), { about: 'beasts', at: portalOf(s) });
}

// ---------- wages ----------

/**
 * Payday. Every creature draws its wage from the Treasury. One missed
 * payday makes a creature angry; a second and it leaves.
 */
export function payWages(s: GameState): void {
  let paid = 0;
  let owed = 0;
  // Settled before anybody is paid, so that nobody's leaving changes it for the next in line.
  const wages = new Map(s.entities.filter(isCreature).map((e) => [e, wageOf(s, e)]));
  for (const e of [...s.entities]) {
    if (!isCreature(e)) continue;
    const wage = wages.get(e) ?? 0;
    if (wage <= 0) continue;
    if (spend(s, wage)) {
      paid += wage;
      e.unpaid = 0;
      continue;
    }
    owed += wage;
    e.unpaid += 1;
    if (e.unpaid >= UNPAID_TOLERANCE) {
      removeEntity(s, e);
      writeOff(s, e, 'unpaid');
      addLog(s, `Twice unpaid, ${fullName(e)} has gone to find a hall that keeps its word.`, { about: 'beasts', urgent: true, at: e });
    }
  }
  if (paid === 0 && owed === 0) return;
  addLog(
    s,
    owed > 0
      ? `Payday. ${paid} gold paid; ${owed} owed, and the unpaid are muttering.`
      : `Payday. ${paid} gold paid to the hall's denizens.`,
    { about: 'beasts', urgent: owed > 0 },
  );
}

/** How long before payday the hall says that it cannot be met. */
export const PAY_WARNING = 20;

function warnOfPayday(s: GameState): void {
  const bill = wageBill(s);
  if (bill > s.gold) addLog(s, `Payday in ${PAY_WARNING}s. The wages come to ${bill} gold, and there is ${s.gold}.`, { about: 'beasts', urgent: true });
}

/** How near the Heart a mortal gets before the hall says so, in tiles, and how long before it says so again. */
const NEAR_HEART = { tiles: 6, every: 30 };

/** While there is still somebody to send. Gwydion is not named, since that would give him away. */
function warnOfHeart(s: GameState): void {
  if (s.hunt || s.time < s.nearAt + NEAR_HEART.every) return;
  const heart = heartOf(s);
  const e = s.entities.find((o) => isHero(o) && o.task === 'toHeart' && o.kind !== 'gwydion' && !o.struckHeart && Math.hypot(o.x - heart.x, o.y - heart.y) <= NEAR_HEART.tiles);
  if (!e) return;
  s.nearAt = s.time;
  addLog(s, `The ${BESTIARY[e.kind].name} is ${Math.max(1, Math.round(Math.hypot(e.x - heart.x, e.y - heart.y)))} tiles from the Heart.`, { about: 'mortals', urgent: true, at: e });
}

function tickWages(s: GameState, dt: number): void {
  const before = s.payTimer;
  s.payTimer -= dt;
  if (before > PAY_WARNING && s.payTimer <= PAY_WARNING) warnOfPayday(s);
  if (s.payTimer > 0) return;
  s.payTimer += PAY_INTERVAL;
  payWages(s);
}

// ---------- waves ----------

/** The next wave's composition, for the HUD preview; empty after the last. */
export const nextWave = (s: GameState): HeroKind[] => {
  const spec = s.schedule.waves[s.wave];
  return spec ? [...spec.heroes, ...partyToCome(s)] : [];
};

/** A raider with a name is announced a wave ahead, and the whole of his page can be read from then. */
function announce(s: GameState): void {
  for (const kind of nextWave(s)) {
    if (!isNamed(kind)) continue;
    addLog(s, `Word on the stair: ${BESTIARY[kind].name} is coming with the next wave. Read his page.`, { about: 'mortals' });
    if (s.pages[kind] !== 'studied') s.pages[kind] = 'studied';
  }
}

/** How far behind its time the next wave is, or the last one was. */
const lateness = (s: GameState): number => {
  const spec = s.schedule.waves[s.wave];
  return spec ? Math.max(0, s.time - spec.at, s.nextWaveAt - spec.at) : s.late;
};

/** When Arawn is home. Never sooner than he said, and if the mortals are late then so is he: he has the same stair to come down. */
export const huntAt = (s: GameState): number => (s.level.win.kind === 'hunt' ? s.level.win.at + lateness(s) : Infinity);

function tickWaves(s: GameState, dt: number): void {
  const spec = s.schedule.waves[s.wave];
  // One that is due waits for the hall to be done with the last, but not for ever. Nobody comes after the Hunt.
  if (spec && !s.hunt && s.time >= s.nextWaveAt + (s.waveActive ? BREATH.patience : 0)) {
    s.late = lateness(s);
    s.wave += 1;
    drawUp(s);
    const next = s.schedule.waves[s.wave];
    // Called early, the rest come early too. Kept waiting, they make up the time.
    s.nextWaveAt = next ? Math.min(next.at + s.held, s.time + next.at - spec.at) : Infinity;
    s.pendingHeroes.push(...spec.heroes, ...rescueParty(s));
    s.pendingGate = Math.min(spec.gate, Math.max(0, s.gates.length - 1));
    s.spawnTimer = 0;
    s.waveActive = true;
    emit(s, { kind: 'wave', n: s.wave });
    const where = s.gates.length > 1 ? ` at the ${['west', 'east', 'third', 'fourth'][s.pendingGate] ?? ''} Gate`.replace('  ', ' ') : ' at the Gate';
    addLog(s, `Boots on the stair. Wave ${s.wave}: ${s.pendingHeroes.length} mortals${spec.both ? ', at two Gates' : where}.`, { about: 'mortals', urgent: true, at: s.gates[s.pendingGate] });
    if (spec.hardy) addLog(s, 'These have heard what became of the others, and have had their supper.', { about: 'mortals' });
    announce(s);
  }
  if (s.pendingHeroes.length > 0 && !warded(s)) {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      s.spawnTimer = WAVE_STAGGER;
      const kind = s.pendingHeroes.shift() as HeroKind;
      const wave = s.schedule.waves[s.wave - 1];
      const along = wave?.both ? s.pendingHeroes.length % 2 : 0;
      const gate = s.gates[(s.pendingGate + along) % Math.max(1, s.gates.length)] ?? GATE_POS;
      const e = spawn(s, kind, gate);
      if (wave?.hardy) e.maxHp = e.hp = Math.round(e.maxHp * wave.hardy);
      e.facing = gate.x > s.grid.w / 2 ? -1 : 1;
      if (isNamed(kind)) {
        emit(s, { kind: 'named', who: kind });
        addLog(s, `${BESTIARY[kind].name} is at the Gate.`, { about: 'mortals', urgent: true, at: gate });
      }
    }
  }
}

export const HUNT_HOUNDS_PER_GATE = 4;

/**
 * The Hunt returns. Horns on the stair, the lights go cold, every mortal's
 * nerve breaks, and Arawn's own hounds come down through every Gate.
 */
function tickHunt(s: GameState): void {
  if (s.hunt || s.time < huntAt(s)) return;
  s.hunt = true;
  s.pendingHeroes = [];
  s.horn = null; // there is only one horn in the hall now, and it is not yours
  addLog(s, 'Horns on the stair. Not mortal horns.', { about: 'mortals', urgent: true });
  addLog(s, 'The torches go white. Arawn is home, and the Hunt is with him.');
  for (const e of s.entities) if (isHero(e)) e.morale = 0;
  for (const gate of s.gates) {
    for (let i = 0; i < HUNT_HOUNDS_PER_GATE; i++) {
      const hound = spawn(s, 'cwn', gate);
      hound.hunger = -1e9; // the Hunt's hounds want for nothing
      hound.sleep = -1e9;
    }
  }
  addLog(s, 'The hounds of Annwn pour down the stair. Stand aside and let them work.');
  emit(s, { kind: 'wave', n: finalWave(s) + 1 });
}

/** A wave is cleared when nothing mortal is left in the hall or on the stair. */
function checkWaveCleared(s: GameState): void {
  if (!s.waveActive || s.pendingHeroes.length > 0 || heroCount(s) > 0) return;
  s.waveActive = false;
  s.graceUntil = s.time + yearOf(s.year).grace;
  s.nextWaveAt = Math.max(s.nextWaveAt, s.graceUntil);
  for (const e of s.entities) if (isCreature(e)) studyPage(s, e.kind);
  learnFromWave(s);
  closeWave(s);
  if (s.wave < finalWave(s)) addLog(s, 'The stair is quiet again. The hall counts its wounds and its gold.');
  if (s.horn) addLog(s, 'The horn is still sounding, and still wants paying.');
}

function checkEnd(s: GameState): void {
  if (s.heartHp <= 0) {
    s.status = 'lost';
    return;
  }
  if (s.level.win.kind === 'hunt') {
    if (s.hunt && heroCount(s) === 0) s.status = 'won';
    return;
  }
  if (s.wave >= finalWave(s) && s.pendingHeroes.length === 0 && heroCount(s) === 0) s.status = 'won';
}

// ---------- engines of the hall ----------

export const trapAt = (s: GameState, x: number, y: number): Trap | undefined =>
  s.traps.find((t) => t.x === x && t.y === y);

export const doorAt = (s: GameState, x: number, y: number): Door | undefined =>
  s.doors.find((d) => d.x === x && d.y === y);
/** A door that is hung, and so in the way. */
export const standingDoor = (s: GameState, x: number, y: number): Door | undefined => {
  const d = s.grid.bars[y * s.grid.w + x] ? doorAt(s, x, y) : undefined;
  return d?.built ? d : undefined;
};

// ---------- the step ----------

export type EntityUpdater = (s: GameState, e: Entity, dt: number) => void;

/** Fixed-step sim tick. Behaviour is injected so this module stays small. */
export function step(s: GameState, dt: number, update: EntityUpdater): void {
  if (s.status !== 'playing') return;
  s.time += dt;
  s.tegCooldown = Math.max(0, s.tegCooldown - dt);
  while (s.rubble.length > 0 && s.time - (s.rubble[0] as { t: number }).t > RUBBLE_SECONDS) s.rubble.shift();
  while (s.prints.length > 0 && s.time - (s.prints[0] as { t: number }).t > PRINT_SECONDS) s.prints.shift();
  while (s.corpses.length > 0 && s.time - (s.corpses[0] as { t: number }).t > CORPSE_SECONDS) s.corpses.shift();
  tickArrivals(s, dt);
  tickHatchery(s, dt);
  tickCells(s, dt);
  tickCauldron(s, dt);
  tickBeds(s, dt);
  tickWages(s, dt);
  tickLesson(s, dt);
  tickWaves(s, dt);
  tickHunt(s);
  warnOfHeart(s);
  countHeads(s);
  tickTasks(s);
  for (const e of [...s.entities]) {
    if (!s.entities.includes(e)) continue;
    e.px = e.x;
    e.py = e.y;
    e.flash = Math.max(0, e.flash - dt);
    e.slow = Math.max(0, e.slow - dt);
    e.held = Math.max(0, e.held - dt);
    e.cooldown = Math.max(0, e.cooldown - dt);
    e.repath = Math.max(0, e.repath - dt);
    e.dazed = Math.max(0, e.dazed - dt);
    e.settle = Math.max(0, e.settle - dt);
    e.noWay = Math.max(0, e.noWay - dt);
    e.noFoe = Math.max(0, e.noFoe - dt);
    update(s, e, dt);
  }
  checkWaveCleared(s);
  checkEnd(s);
}

export { HEART_POS, PORTAL_POS, GATE_POS };
export type { Level };
