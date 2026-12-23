/**
 * Behaviours. Each is a few lines on purpose: workers dig and flee, creatures
 * eat, sleep, fight and wander, heroes walk to the Heart and hit what is near.
 */
import { writeOff } from './book';
import { poolsOf } from './arrivals';
import { AMAETHON, BESTIARY, GWYDION, HARPER, MEAL, PRAYER, RELIC_RADIUS, ROBBER, SAPPER, dislikes, isNamed } from '../data/bestiary';
import { CELLS } from '../data/cells';
import { BELL, ENGINES } from '../data/engines';
import { type RoomKey, isLarge } from '../data/rooms';
import { HASTE, HORN } from '../data/steward';
import { SPARRING, TRAIT } from '../data/veterans';
import { hasted } from './awen';
import { DIG_SECONDS } from './economy';
import { doorWants, strikeDoor, workOnDoor } from './doors';
import { armTrap, grabHoard, hearsBell, hoardFor, smashTrap, springTrap, wantsCoblyn } from './engines';
import {
  type Door,
  type Entity,
  type Horn,
  type Mood,
  type Trap,
  attackOf,
  distBetween,
  fullName,
  hasTrait,
  appetiteOf,
  unseen,
  hungerRate,
  isCreature,
  isFair,
  isHero,
  isThreat,
  isReal,
  nearest,
  rankOf,
  speedOf,
  tileOf,
} from './entities';
import {
  type GameState,
  addLog,
  damage,
  depositGold,
  digTile,
  dropGold,
  emit,
  heartOf,
  heroFlees,
  offendEmissary,
  removeEntity,
  slay,
  spend,
  standingDoor,
  strikeHeart,
  treasurySpace,
  vaultGold,
  tunnelTile,
} from './game';
import {
  Tile,
  type Vec,
  dist,
  inBounds,
  isCorridor,
  isMarked,
  isRock,
  isWalkable,
  markedTiles,
  neighbors4,
  regionsOf,
  sameTile,
  tileAt,
  tilesOf,
  regionSizeAt,
} from './grid';
import { cauldronTiles, nextBody, putDown, takeUp, tipIn, uneasy } from './cauldron';
import { dropCaptive, emptyCells, letOut, lockUp, nextToFetch, rescueFor, shoulder } from './cells';
import { eatAt, eggsAt, foundBare, fullNests } from './hatchery';
import { heedsHorn, hornPost } from './horn';
import { type Mover, dijkstra, findPath, pathTouches } from './path';
import { randInt, randRange } from './rng';
import { gainXp, learnFromBlow } from './veterans';

export const HUNGER_EAT = 18;
export const HUNGER_LEAVE = 40;
/** Temper gained each second in front of a bare Hatchery, before what wears off by itself. */
export const GRUMBLE = 1.5;
export const SLEEP_AT = 20;
export const SLEEP_RATE = 0.6;
export const EAT_SECONDS = 1.5;
export const EAT_HEAL = 6;
export const NAP_SECONDS = 2.5;
export const NAP_HEAL = 15;
export const SWING_SECONDS = 0.8;
export const HEART_STRIKE_SECONDS = 1;
export const REACH = 1.15;
export const TUNNEL_SPEED = 0.25;
export const PRIEST_HEAL_PER_SECOND = 1.2;
/** Temper at which a creature counts as angry. */
export const ANGRY_AT = 60;
/** Temper gained per second by each of two creatures squabbling in a shared room. */
export const SQUABBLE_RATE = 8;
export const SQUABBLE_LOG_GAP = 60;
/** Below this fraction of health, a creature with a mortal nearby is afraid. */
export const AFRAID_BELOW = 0.25;
/** An angry creature still fights; it stews instead of knitting its wounds. */
export const GWYLLGI_RANGE = 4;
export const CEFFYL_RETREAT = 1.0;
/** Morale lost per second walking a corridor, and gained near a priest. */
export const CORRIDOR_DREAD = 1.5;
export const PRIEST_COURAGE = 1;
export const AFANC_DREAD = 40;
export const PIT_SLOW = 0.4;
/** HP per second a creature knits back together when it is not fighting. */
export const REGEN = 0.5;

// ---------- movement ----------

/** Advance along the path. Returns true once there is nothing left to walk. */
export function walk(s: GameState, e: Entity, dt: number): boolean {
  const next = e.path[0];
  if (!next) return true;
  if (e.held > 0) return false;
  if (e.held === 0 && isHero(e) && isReal(e)) {
    // A door in the way comes down before he goes through it.
    const door = standingDoor(s, next.x, next.y);
    if (door && !sameTile(tileOf(e), door)) {
      if (next.x !== e.x) e.facing = next.x < e.x ? -1 : 1;
      if (e.cooldown <= 0) {
        e.cooldown = SWING_SECONDS;
        strikeDoor(s, door, e);
      }
      return false;
    }
  }
  const onRock = isRock(tileAt(s.grid, next.x, next.y));
  const stepLen = speedOf(e) * (onRock && e.kind !== 'sapper' ? TUNNEL_SPEED : 1) * (e.slow > 0 ? PIT_SLOW : 1) * dt;
  const dx = next.x - e.x;
  const dy = next.y - e.y;
  const d = Math.hypot(dx, dy);
  if (dx !== 0) e.facing = dx < 0 ? -1 : 1;
  if (d <= stepLen) {
    e.x = next.x;
    e.y = next.y;
    e.path.shift();
    if (!isReal(e)) {
      // No weight, no sound and no hole. It sweeps away the prints it crosses, so a trail is always just behind the one who made it.
      s.prints = s.prints.filter((p) => p.x !== next.x || p.y !== next.y);
      return e.path.length === 0;
    }
    if (e.kind === 'gwydion' && hidden(s)) s.prints.push({ x: next.x, y: next.y, t: s.time });
    if (onRock) tunnelTile(s, next.x, next.y);
    else if (isHero(e)) {
      let open = 0;
      for (const n of neighbors4(s.grid, next.x, next.y)) if (isWalkable(tileAt(s.grid, n.x, n.y))) open++;
      emit(s, { kind: 'step', x: next.x, y: next.y, open });
    }
  } else {
    e.x += (dx / d) * stepLen;
    e.y += (dy / d) * stepLen;
  }
  return e.path.length === 0;
}

const atCentre = (e: Entity): boolean => e.x === Math.round(e.x) && e.y === Math.round(e.y);

/** Has a tile near this entity's path changed since the path was planned? */
function pathAffected(s: GameState, e: Entity): boolean {
  if (e.pathVersion === s.mapVersion) return false;
  const changes = s.mapChanges.filter((c) => c.version > e.pathVersion);
  if (changes.length < s.mapVersion - e.pathVersion) return true; // history truncated: be safe
  const here = tileOf(e);
  return changes.some((c) => pathTouches(e.path, here, c));
}

/**
 * Plan a path to `goal`, keeping the tile currently being entered if
 * mid-step. A path already leading to the same goal is reused unless the
 * map changed next to it. Returns false when the goal is unreachable.
 */
export function setPath(s: GameState, e: Entity, goal: Vec, mover: Mover): boolean {
  if (e.path.length > 0 && e.pathGoal && sameTile(e.pathGoal, goal) && !pathAffected(s, e)) return true;
  const first = e.path[0];
  const anchor = first && !atCentre(e) ? first : tileOf(e);
  // The Afanc does not see the point of a lock.
  const p = findPath(s.grid, anchor, goal, mover === 'floor' && e.kind === 'afanc' ? 'heavy' : mover);
  e.pathGoal = goal;
  e.pathVersion = s.mapVersion;
  if (!p) {
    e.path = [];
    return false;
  }
  e.path = anchor === first ? [anchor, ...p] : p;
  return true;
}

/** Plan a path that stops on the tile before `goal`. A path already leading there is not cut twice, and nobody is left between tiles. */
function approach(s: GameState, e: Entity, goal: Vec, mover: Mover): void {
  if (!setPath(s, e, goal, mover)) return;
  const last = e.path[e.path.length - 1];
  if (last && sameTile(last, goal)) e.path.pop();
  if (e.path.length === 0 && !atCentre(e)) e.path = [tileOf(e)];
}

function idle(e: Entity, pause: number): void {
  e.task = 'idle';
  e.path = [];
  e.pathGoal = null;
  e.target = null;
  e.targetId = null;
  e.timer = pause;
}

export function wander(s: GameState, e: Entity, dt: number): void {
  if (e.task === 'wander') {
    if (walk(s, e, dt)) idle(e, randRange(s.rng, 0.4, 1.8));
    return;
  }
  if (e.task !== 'idle') idle(e, randRange(s.rng, 0.2, 0.8));
  e.timer -= dt;
  if (e.timer > 0) return;
  const here = tileOf(e);
  for (let i = 0; i < 6; i++) {
    const to = { x: here.x + randInt(s.rng, -3, 3), y: here.y + randInt(s.rng, -3, 3) };
    if (!inBounds(s.grid, to.x, to.y) || !isWalkable(tileAt(s.grid, to.x, to.y))) continue;
    if (setPath(s, e, to, 'floor')) {
      e.task = 'wander';
      return;
    }
  }
  e.timer = 0.5;
}

/** Step to whichever neighbouring tile is furthest from `threat`. */
export function flee(s: GameState, e: Entity, threat: Vec, dt: number): void {
  // Whoever has only now taken fright drops where he was going at once.
  if (!['flee', 'retreat', 'hold'].includes(e.task)) e.repath = 0;
  e.task = 'flee';
  if (e.path.length === 0 || e.repath <= 0) {
    e.repath = 0.3;
    const here = tileOf(e);
    let best: Vec | null = null;
    let bestD = dist(here, threat);
    for (const n of neighbors4(s.grid, here.x, here.y)) {
      // Nobody runs into a door he has to break, or one that is locked.
      const door = standingDoor(s, n.x, n.y);
      if (!isWalkable(tileAt(s.grid, n.x, n.y)) || (door && ((door.locked && e.kind !== 'afanc') || isHero(e)))) continue;
      const d = dist(n, threat);
      if (d > bestD) {
        bestD = d;
        best = n;
      }
    }
    e.path = best ? [best] : [];
  }
  walk(s, e, dt);
}

/** Close on `foe` and swing when in reach. False if there is no way to him, and then it stops trying for a while. */
export function engage(s: GameState, e: Entity, foe: Entity, dt: number, mover: Mover): boolean {
  if (e.task !== 'chase' || e.targetId !== foe.id) {
    if (e.task !== 'chase' && (e.kind === 'cwn' || e.kind === 'gwyllgi') && !e.silent) emit(s, { kind: 'bay', x: e.x, y: e.y, id: e.id });
    e.task = 'chase';
    e.targetId = foe.id;
    e.repath = 0;
  }
  if (distBetween(e, foe) <= REACH) {
    e.path = [];
    if (foe.x !== e.x) e.facing = foe.x < e.x ? -1 : 1;
    if (e.cooldown <= 0) {
      e.cooldown = SWING_SECONDS;
      const before = foe.hp;
      const real = isReal(foe);
      const down = foe.task === 'felled';
      damage(s, foe, attackOf(e), e);
      // Whoever strikes the blow that fells Hafgan, or the one that raises him, has learned not to strike the next.
      if (foe.kind === 'hafgan' && (foe.task === 'felled') !== down) e.wise = true;
      if (isHero(foe) && real) learnFromBlow(s, e, before - Math.max(0, foe.hp));
    }
    return true;
  }
  if (e.path.length === 0 || e.repath <= 0) {
    e.repath = 0.35;
    if (!setPath(s, e, tileOf(foe), mover)) {
      idle(e, 0.3);
      e.noFoe = 1;
      return false;
    }
  }
  walk(s, e, dt);
  return true;
}

const nearestTile = (s: GameState, e: Entity, t: Tile): Vec | null => nearestOf(e, tilesOf(s.grid, t));

function nearestOf(e: Entity, tiles: readonly Vec[]): Vec | null {
  let best: Vec | null = null;
  let bestD = Infinity;
  for (const v of tiles) {
    const d = distBetween(e, v);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

/** Walk to a tile for a task. Returns true once standing on it. If there is no way there, `noWay` says how long until it is worth asking again. */
function seekTile(s: GameState, e: Entity, to: Vec, task: Entity['task'], dt: number): boolean {
  if (e.task !== task || !e.target || e.target.x !== to.x || e.target.y !== to.y) {
    e.task = task;
    e.target = to;
    if (!setPath(s, e, to, 'floor')) {
      idle(e, 1);
      e.noWay = 1.5;
      return false;
    }
  }
  return walk(s, e, dt) && e.x === to.x && e.y === to.y;
}

function deriveMood(e: Entity, threatened: boolean): Mood {
  if (threatened && e.hp < e.maxHp * AFRAID_BELOW) return 'afraid';
  if (e.unpaid > 0 || e.temper >= ANGRY_AT) return 'angry';
  if (e.hunger > HUNGER_EAT) return 'hungry';
  if (e.sleep > SLEEP_AT) return 'tired';
  return 'content';
}

/** Two creatures that dislike each other, standing in the same Lair or Pool region, squabble. */
function squabble(s: GameState, e: Entity, dt: number): void {
  const here = tileOf(e);
  const t = tileAt(s.grid, here.x, here.y);
  if (t !== Tile.Lair && t !== Tile.Pool) return;
  const region = regionsOf(s.grid, t).find((r) => r.some((p) => sameTile(p, here)));
  if (!region) return;
  for (const o of s.entities) {
    if (o === e || !isCreature(o) || !(dislikes(e.kind, o.kind) || uneasy(e, o))) continue;
    const ot = tileOf(o);
    if (!region.some((p) => sameTile(p, ot))) continue;
    e.temper = Math.min(100, e.temper + SQUABBLE_RATE * dt);
    if (s.time - s.squabbleLogAt >= SQUABBLE_LOG_GAP) {
      s.squabbleLogAt = s.time;
      const room = t === Tile.Lair ? 'Lair' : 'Pool';
      const [quick, dead] = e.silent ? [o, e] : [e, o];
      addLog(s, uneasy(e, o) ? `${fullName(quick)} does not care to share a ${room} with ${fullName(dead)}, who has been dead. Build them separate rooms.` : `Growling in the ${room}: ${fullName(e)} and ${fullName(o)} are not getting on. Build them separate rooms.`, { about: 'beasts', at: e });
    }
  }
}

// ---------- Coblyn ----------

function claimedDrop(s: GameState, drop: Vec, self: Entity): boolean {
  return s.entities.some((o) => o !== self && o.task === 'gather' && o.target?.x === drop.x && o.target?.y === drop.y);
}

function claimed(s: GameState, rock: Vec, self: Entity): boolean {
  return s.entities.some((o) => o !== self && o.task === 'dig' && o.target?.x === rock.x && o.target?.y === rock.y);
}

/** `id` is an engine's or a door's. */
function claimedTrap(s: GameState, id: number, self: Entity): boolean {
  return s.entities.some((o) => o !== self && o.task === 'build' && o.targetId === id);
}

/** An engine to build or set again, else a beaten mortal to fetch, else the nearest pile (if the Treasury has room for it), else one of the hall's dead, else the nearest unclaimed marked rock. */
function findWork(s: GameState, e: Entity): boolean {
  const here = tileOf(e);
  const field = dijkstra(s.grid, here, 'worker');
  const steps = (p: Vec): number => field.dist[p.y * s.grid.w + p.x] as number;
  /** A locked door has no way onto it, but there may be one up to it. */
  const canReach = (p: Vec): boolean => steps(p) < Infinity || (standingDoor(s, p.x, p.y) !== undefined && neighbors4(s.grid, p.x, p.y).some((n) => steps(n) < Infinity));
  let bestTrap: Trap | Door | null = null;
  let bestTrapD = Infinity;
  for (const t of [...s.traps.filter((t) => wantsCoblyn(s, t)), ...s.doors.filter((d) => doorWants(s, d))]) {
    if (claimedTrap(s, t.id, e)) continue;
    const d = distBetween(here, t);
    if (d < bestTrapD && canReach(t)) {
      bestTrapD = d;
      bestTrap = t;
    }
  }
  if (bestTrap && setPath(s, e, bestTrap, 'floor')) {
    if (standingDoor(s, bestTrap.x, bestTrap.y)) e.path.pop(); // mend it from this side
    e.task = 'build';
    e.target = { x: bestTrap.x, y: bestTrap.y };
    e.targetId = bestTrap.id;
    return true;
  }
  // The engines come first. After them, gold will wait and a beaten mortal will not.
  for (const who of nextToFetch(s, e)) {
    const p = tileOf(who);
    if (steps(p) === Infinity || !setPath(s, e, p, 'floor')) continue;
    Object.assign(e, { task: 'toDowned', target: p, targetId: who.id } satisfies Partial<Entity>);
    return true;
  }
  let bestDrop: Vec | null = null;
  let bestD = Infinity;
  if (treasurySpace(s) > 0) {
    for (const d of s.drops) {
      const dd = distBetween(here, d);
      if (dd < bestD && !claimedDrop(s, d, e) && steps(d) < Infinity) {
        bestD = dd;
        bestDrop = d;
      }
    }
  }
  if (bestDrop && setPath(s, e, bestDrop, 'floor')) {
    e.task = 'gather';
    e.target = bestDrop;
    return true;
  }
  // The hall's own dead last a minute, so they come after the gold.
  for (const body of nextBody(s, e)) {
    if (steps(body) === Infinity || !setPath(s, e, body, 'floor')) continue;
    Object.assign(e, { task: 'toFallen', target: { x: body.x, y: body.y }, targetId: body.who.id } satisfies Partial<Entity>);
    return true;
  }
  let bestRock: Vec | null = null;
  bestD = Infinity;
  for (const rock of markedTiles(s.grid)) {
    if (claimed(s, rock, e)) continue;
    for (const n of neighbors4(s.grid, rock.x, rock.y)) {
      const d = steps(n) + 1;
      if (d < bestD) {
        bestD = d;
        bestRock = rock;
      }
    }
  }
  if (!bestRock || !setPath(s, e, bestRock, 'worker')) return false;
  e.path.pop(); // stop adjacent to the rock rather than on it
  e.task = 'dig';
  e.target = bestRock;
  e.timer = 0;
  return true;
}

export function updateWorker(s: GameState, e: Entity, dt: number): void {
  const threat = nearest(e, s.entities, 2.5, isThreat);
  if (threat) {
    flee(s, e, threat, dt);
    return;
  }
  if (e.task === 'flee') idle(e, 0);
  if (e.task === 'dig' && e.target) {
    const { x, y } = e.target;
    if (!isMarked(s.grid, x, y)) idle(e, 0);
    else if (walk(s, e, dt)) {
      e.timer += dt;
      if (e.timer >= DIG_SECONDS) {
        digTile(s, x, y);
        idle(e, 0);
      }
    }
    return;
  }
  if (e.task === 'gather' && e.target) {
    const t = e.target;
    const drop = s.drops.find((d) => d.x === t.x && d.y === t.y);
    if (!drop) idle(e, 0);
    else if (walk(s, e, dt)) {
      e.carrying += drop.gold;
      s.drops.splice(s.drops.indexOf(drop), 1);
      idle(e, 0);
    }
    return;
  }
  if (e.task === 'build') {
    const door = s.doors.find((d) => d.id === e.targetId);
    if (door) {
      if (!doorWants(s, door) || (walk(s, e, dt) && workOnDoor(s, door, dt))) idle(e, 0);
      return;
    }
    const trap = s.traps.find((t) => t.id === e.targetId);
    if (!trap || !wantsCoblyn(s, trap)) idle(e, 0);
    else if (walk(s, e, dt)) {
      trap.progress += dt / ENGINES[trap.kind].stats.build;
      if (trap.progress >= 1) {
        armTrap(s, trap);
        idle(e, 0);
      }
    }
    return;
  }
  if (e.captive && isHero(e.captive)) {
    const cell = emptyCells(s).sort((a, b) => distBetween(e, a) - distBetween(e, b))[0];
    if (!cell) dropCaptive(s, e);
    else if (seekTile(s, e, cell, 'toCell', dt)) {
      lockUp(s, e.captive, cell);
      e.captive = null;
      idle(e, 0.3);
    }
    return;
  }
  if (e.captive) {
    const pot = cauldronTiles(s).sort((a, b) => distBetween(e, a) - distBetween(e, b))[0];
    if (!pot) putDown(s, e);
    else if (seekTile(s, e, pot, 'toCauldron', dt)) {
      tipIn(s, e);
      idle(e, 0.3);
    }
    return;
  }
  if (e.task === 'toFallen') {
    const body = s.fallen.find((f) => f.who.id === e.targetId);
    if (!body) idle(e, 0);
    else if (walk(s, e, dt)) {
      takeUp(s, e, body);
      idle(e, 0);
    }
    return;
  }
  if (e.task === 'toDowned') {
    const who = s.entities.find((o) => o.id === e.targetId && o.task === 'downed');
    if (!who) idle(e, 0);
    else if (walk(s, e, dt)) {
      shoulder(s, e, who);
      idle(e, 0);
    }
    return;
  }
  if (e.carrying > 0 && e.noWay <= 0) {
    carryToTreasury(s, e, dt);
    return;
  }
  if (findWork(s, e)) return;
  wander(s, e, dt);
}

/** Walk the gold in hand to the nearest Treasury tile and bank it; drop it if there is no room. */
function carryToTreasury(s: GameState, e: Entity, dt: number): void {
  const vault = treasurySpace(s) > 0 ? nearestTile(s, e, Tile.Treasury) : null;
  if (!vault) {
    dropGold(s, tileOf(e), e.carrying);
    e.carrying = 0;
    idle(e, 0.5);
    return;
  }
  if (seekTile(s, e, vault, 'carry', dt)) {
    e.carrying = depositGold(s, e.carrying);
    if (e.carrying > 0) {
      dropGold(s, tileOf(e), e.carrying);
      e.carrying = 0;
    }
    idle(e, 0.2);
  }
}

// ---------- Cŵn Annwn, Pwca, Gwyllgi, Ceffyl Dŵr, Afanc ----------

const ROOM_AT: Partial<Record<Tile, RoomKey>> = { [Tile.Lair]: 'lair', [Tile.Hatchery]: 'hatchery', [Tile.Pool]: 'pool', [Tile.Sparring]: 'sparring' };

/** Whether it is standing in a large room, which does more for it. */
function inLarge(s: GameState, e: Entity): boolean {
  const { x, y } = tileOf(e);
  const tile = tileAt(s.grid, x, y);
  const key = ROOM_AT[tile];
  return key !== undefined && isLarge(key, regionSizeAt(s.grid, x, y, tile));
}

/** Where this creature would rather rest: the Pool for the water-beasts, else a Lair. */
export function restTile(s: GameState, e: Entity): Vec | null {
  if (e.kind === 'afanc' || e.kind === 'ceffyl') {
    const pool = nearestOf(e, poolsOf(s).flat());
    if (pool) return pool;
  }
  return nearestTile(s, e, Tile.Lair);
}

/** Go to the horn and stand by it. False if there is no way there. */
function rally(s: GameState, e: Entity, horn: Horn, dt: number): boolean {
  if (e.task !== 'rally' || e.targetId !== horn.id) {
    if (e.repath > 0) return false;
    const post = hornPost(s, e, horn);
    if (!setPath(s, e, post, 'floor')) {
      e.repath = 1; // cut off: look again in a while
      return false;
    }
    e.task = 'rally';
    e.target = post;
    e.targetId = horn.id;
  }
  walk(s, e, dt);
  return true;
}

/** Run to where the bell was rung. False if there is no way there, or nobody there on arrival. */
function answerBell(s: GameState, e: Entity, dt: number): boolean {
  if (!s.alarm) return false;
  if (e.task !== 'toBell') {
    if (e.repath > 0 || !setPath(s, e, { x: s.alarm.x, y: s.alarm.y }, 'floor')) {
      e.repath = Math.max(e.repath, 0.5);
      return false;
    }
    e.task = 'toBell';
  }
  return !walk(s, e, dt * BELL.haste);
}

/** Practise on a Sparring Floor, one creature to a tile. False if there is nothing to do there. */
function spar(s: GameState, e: Entity, dt: number): boolean {
  const at = e.task === 'toSpar' || e.task === 'spar' ? e.target : null;
  const stop = (): false => {
    if (at) idle(e, 0.3);
    return false;
  };
  if (rankOf(e) >= SPARRING.upTo || e.mood !== 'content') return stop();
  if (at && tileAt(s.grid, at.x, at.y) !== Tile.Sparring) return stop();
  if (e.task === 'spar') {
    e.timer -= dt;
    if (e.timer > 0) return true;
    gainXp(s, e, SPARRING.xp * (inLarge(s, e) ? 1.5 : 1));
    if (rankOf(e) >= SPARRING.upTo) return stop();
  }
  // The next bout, or the way to the first one, needs paying for.
  if (s.gold < SPARRING.reserve + SPARRING.cost) return stop();
  if (e.task === 'toSpar') {
    if (!walk(s, e, dt)) return true;
    if (!at || e.x !== at.x || e.y !== at.y) return stop();
  } else if (e.task !== 'spar') {
    if (e.repath > 0) return false;
    const taken = s.entities.filter((o) => o !== e && (o.task === 'toSpar' || o.task === 'spar')).map((o) => o.target);
    const free = tilesOf(s.grid, Tile.Sparring)
      .filter((p) => !taken.some((o) => o?.x === p.x && o.y === p.y))
      .sort((a, b) => distBetween(e, a) - distBetween(e, b))[0];
    if (!free || !setPath(s, e, free, 'floor')) {
      e.repath = 1; // full, or cut off: look again in a while
      return false;
    }
    e.task = 'toSpar';
    e.target = free;
    e.targetId = null;
    return true;
  }
  spend(s, SPARRING.cost);
  e.task = 'spar';
  e.timer = SPARRING.seconds;
  return true;
}

/** The harper's song puts a tired creature down where it stands. A nap, or a blow, and it does not hear him again for a while. */
function lulled(s: GameState, e: Entity, dt: number): boolean {
  const song = nearest(e, s.entities, HARPER.range, (o) => o.kind === 'harper' && isThreat(o));
  if (e.task === 'lulled') {
    e.timer -= dt;
    if (song && e.timer > 0) return true;
    if (e.timer <= 0) e.sleep = 0;
    idle(e, 0);
    return false;
  }
  if (!song || e.sleep < HARPER.tired || hearsBell(s, e)) return false;
  idle(e, HARPER.seconds);
  e.task = 'lulled';
  addLog(s, `${fullName(e)} lies down to listen, and is asleep.`, { about: 'beasts', at: e });
  return true;
}

export function updateCreature(s: GameState, e: Entity, dt: number): void {
  if (e.task !== 'sleep') {
    e.hunger += hungerRate(e) * dt;
    e.sleep += SLEEP_RATE * dt;
  }
  e.temper = Math.max(0, e.temper - 0.5 * dt);
  if (e.task !== 'chase' && e.task !== 'retreat' && e.mood !== 'angry' && e.hp < e.maxHp) {
    e.hp = Math.min(e.maxHp, e.hp + REGEN * dt);
  }
  squabble(s, e, dt);
  if (e.kind === 'pwca' && !hasTrait(e) && s.gold > 0 && s.rng() < dt / 12) spend(s, 1);
  if (e.kind === 'pwca') {
    const mark = nearest(e, s.entities, 2, isFair);
    if (mark && s.rng() < dt / 6) offendEmissary(s, mark, 'robbed');
  }

  const threat = nearest(e, s.entities, 4, isThreat);
  e.mood = deriveMood(e, threat !== null);

  // Fear beats everything except the Gwyllgi's stubbornness.
  if (e.mood === 'afraid' && threat && e.kind !== 'gwyllgi') {
    flee(s, e, threat, dt);
    return;
  }
  // The Pwca with its eyes shut is somewhere else, until it opens them.
  if (unseen(s, e) && threat && !heedsHorn(s, e)) {
    flee(s, e, threat, dt);
    return;
  }
  // The Ceffyl Dŵr breaks off after a blow, then comes round again.
  if (e.task === 'retreat') {
    e.stay -= dt;
    const foe = s.entities.find((o) => o.id === e.targetId);
    if (e.stay > 0 && foe) {
      flee(s, e, foe, dt);
      e.task = 'retreat';
      return;
    }
    idle(e, 0);
  }

  // The relic's hush: nothing near the bearer can bring itself to bite. Creatures back away from it.
  const relic = nearest(e, s.entities, RELIC_RADIUS, (o) => o.kind === 'relic' && isThreat(o));
  if (relic) {
    flee(s, e, relic, dt);
    e.task = 'hold';
    return;
  }
  if (lulled(s, e, dt)) return;
  const range = e.kind === 'gwyllgi' ? GWYLLGI_RANGE : 7;
  const horn = heedsHorn(s, e) ? s.horn : null;
  const foe = nearest(
    e,
    s.entities,
    range,
    (o) => isThreat(o) && !(o.task === 'felled' && e.wise) && !(e.kind === 'pwca' && o.kind === 'knight' && e.hp <= 10) && (!horn || distBetween(o, horn) <= HORN.hold) && (e.noFoe <= 0 || distBetween(e, o) <= REACH),
  );
  const hpBefore = foe?.hp ?? 0;
  if (foe && engage(s, e, foe, dt, 'floor')) {
    if (e.kind === 'ceffyl' && foe.hp < hpBefore) {
      e.task = 'retreat';
      e.targetId = foe.id;
      e.stay = CEFFYL_RETREAT * (hasTrait(e) ? TRAIT.ceffyl : 1);
      e.path = [];
      e.pathGoal = null;
    }
    return;
  }
  if (e.task === 'chase' || e.task === 'hold' || (e.task === 'rally' && !horn)) idle(e, 0);
  if (horn && rally(s, e, horn, dt)) return;
  if (hearsBell(s, e) && answerBell(s, e, dt)) return;
  if (e.task === 'toBell') idle(e, 0);

  if (e.task === 'eat') {
    e.timer -= dt;
    if (e.timer <= 0) {
      // Short commons mend and please by as much as there was, and it will be back.
      const part = eatAt(s, e, tileOf(e));
      const { sates } = MEAL[appetiteOf(e)];
      if (part > 0) e.hunger = (1 - part) * HUNGER_EAT - part * sates;
      e.hp = Math.min(e.maxHp, e.hp + part * EAT_HEAL * (inLarge(s, e) ? 2 : 1));
      e.temper = Math.max(0, e.temper - part * 20);
      idle(e, 0.3);
    }
    return;
  }
  if (e.task === 'sleep') {
    e.timer -= dt;
    if (e.timer <= 0) {
      e.sleep = 0;
      e.hp = Math.min(e.maxHp, e.hp + NAP_HEAL * (inLarge(s, e) ? 2 : 1));
      e.temper = Math.max(0, e.temper - 30);
      idle(e, 0.3);
    }
    return;
  }
  if (e.hunger > HUNGER_EAT) {
    const going = e.task === 'toFood' && e.target && eggsAt(s, e.target) > 0 ? e.target : null;
    const food = going ?? fullNests(s, e)[0] ?? null;
    // With nothing to eat it goes and stands in the Hatchery, and gets no better tempered.
    const wait = food ? null : nearestTile(s, e, Tile.Hatchery);
    let shut = e.noWay > 0;
    if (!shut && (food ?? wait)) {
      const there = seekTile(s, e, (food ?? wait) as Vec, 'toFood', dt);
      if (there && food) {
        e.task = 'eat';
        e.timer = EAT_SECONDS;
      }
      shut = e.noWay > 0;
      if (wait) {
        e.temper += GRUMBLE * dt;
      }
    }
    if (!food || shut) foundBare(s, e, (HUNGER_LEAVE - e.hunger) / hungerRate(e), food ? 'shut' : wait ? 'bare' : 'none');
    if ((food ?? wait) && !shut && (food || e.hunger <= HUNGER_LEAVE)) return;
    if (e.hunger > HUNGER_LEAVE && (shut || !food)) {
      removeEntity(s, e);
      writeOff(s, e, 'unfed');
      addLog(s, `Unfed, ${fullName(e)} has left for the hunt. It will not return.`, { about: 'beasts', urgent: true, at: e });
      return;
    }
  }
  if (e.sleep > SLEEP_AT) {
    const bed = e.noWay > 0 ? null : restTile(s, e);
    if (bed) {
      if (seekTile(s, e, bed, 'toBed', dt)) {
        e.task = 'sleep';
        e.timer = NAP_SECONDS;
      }
      return;
    }
  }
  if (spar(s, e, dt)) return;
  wander(s, e, dt);
}

// ---------- Tylwyth Teg emissary ----------

export function updateEmissary(s: GameState, e: Entity, dt: number): void {
  const iron = s.traps.find((t) => t.kind === 'snare' && t.built && t.x === e.x && t.y === e.y);
  if (iron) {
    springTrap(s, iron, e);
    return;
  }
  e.stay -= dt;
  if (e.stay <= 0) {
    removeEntity(s, e);
    s.tegCooldown = 120;
    addLog(s, 'The emissary bows, and is not there. The terms, it says, stand until next time.', { about: 'beasts', at: e });
    return;
  }
  const threat = nearest(e, s.entities, 4, isThreat);
  if (threat) {
    flee(s, e, threat, dt);
    return;
  }
  if (e.task === 'flee') idle(e, 0);
  wander(s, e, dt);
}

// ---------- Mortal Knight, Hedge-Priest ----------

/** A mortal standing on loose gold pockets it. */
function loot(s: GameState, e: Entity): void {
  if (!atCentre(e)) return;
  const i = s.drops.findIndex((d) => d.x === e.x && d.y === e.y);
  if (i < 0) return;
  const drop = s.drops[i] as { gold: number };
  e.carrying += drop.gold;
  s.drops.splice(i, 1);
  addLog(s, `The ${BESTIARY[e.kind].name} pockets ${drop.gold} gold from the floor. The manual did warn you.`, { about: 'mortals', urgent: true, at: e });
}

/** A mortal standing on a built trap springs it. */
function traps(s: GameState, e: Entity): void {
  if (!atCentre(e)) return;
  const trap = s.traps.find((t) => t.built && t.kind !== 'boulder' && t.kind !== 'hoard' && t.x === e.x && t.y === e.y);
  if (trap) springTrap(s, trap, e);
}

/** Nerve: allies falling, the Afanc, and dark corridors wear it down; a priest keeps it up. */
function morale(s: GameState, e: Entity, dt: number): void {
  if (isNamed(e.kind)) return; // people do not tell stories about the other sort
  const here = tileOf(e);
  if (isCorridor(s.grid, here.x, here.y)) e.morale -= CORRIDOR_DREAD * dt;
  const afanc = e.metAfanc ? null : nearest(e, s.entities, 4, (o) => o.kind === 'afanc');
  if (afanc) {
    e.metAfanc = true;
    e.morale -= AFANC_DREAD * (hasTrait(afanc) ? TRAIT.afanc : 1);
  }
  if (e.kind !== 'priest' && nearest(e, s.entities, 2.5, (o) => o.kind === 'priest' && isThreat(o))) e.morale += PRIEST_COURAGE * dt;
  // The harper holds everyone near him to it, until the Hunt comes.
  if (e.kind !== 'harper' && e.morale < HARPER.nerve && !s.hunt && nearest(e, s.entities, HARPER.range, (o) => o.kind === 'harper' && isThreat(o))) e.morale = HARPER.nerve;
  e.morale = Math.max(0, Math.min(100, e.morale));
}

/** Run for the nearest Gate. True once he is through it. */
function leave(s: GameState, e: Entity, task: 'flee' | 'escape', why: string, dt: number): void {
  let gate = s.gates[0] ?? heartOf(s);
  let best = Infinity;
  for (const g of s.gates) {
    const d = distBetween(e, g);
    if (d < best) {
      best = d;
      gate = g;
    }
  }
  if (e.task !== task) {
    e.task = task;
    e.path = [];
    e.pathGoal = null;
    addLog(s, why);
  }
  if (distBetween(e, gate) <= 0.2) {
    heroFlees(s, e);
    return;
  }
  if (e.path.length === 0 || e.repath <= 0) {
    e.repath = 1;
    setPath(s, e, gate, moverOf(e));
  }
  walk(s, e, dt);
}

const moverOf = (e: Entity): Mover => (e.kind === 'sapper' ? 'sapper' : 'hero');

/** The tomb-robber: to the vault, a sackful, and out. False when there is nothing in it for him. */
function rob(s: GameState, e: Entity, dt: number): boolean {
  if (e.task === 'escape' || e.carrying >= ROBBER.sack) {
    leave(s, e, 'escape', `The tomb-robber has ${e.carrying} gold in his sack and is running for the Gate.`, dt);
    return true;
  }
  const vault = vaultGold(s) > 0 ? nearestTile(s, e, Tile.Treasury) : null;
  if (!vault) return false;
  if (e.task === 'rob' || (e.x === vault.x && e.y === vault.y)) {
    if (e.task !== 'rob') {
      e.task = 'rob';
      e.path = [];
      e.pathGoal = null;
      e.timer = ROBBER.seconds;
    }
    e.timer -= dt;
    if (e.timer > 0) return true;
    const take = Math.min(ROBBER.sack - e.carrying, vaultGold(s));
    s.gold -= take;
    s.book.lifted += take;
    e.carrying += take;
    emit(s, { kind: 'rob', x: e.x, y: e.y });
    leave(s, e, 'escape', `The tomb-robber has ${e.carrying} gold in his sack and is running for the Gate.`, dt);
    return true;
  }
  if (e.task !== 'toVault' || e.path.length === 0 || e.repath <= 0) {
    e.task = 'toVault';
    e.repath = 1.5;
    setPath(s, e, vault, 'hero');
  }
  walk(s, e, dt);
  return true;
}

/** The sapper turns aside for a door or an engine, and takes it to pieces. */
function sap(s: GameState, e: Entity, dt: number): boolean {
  let prey: Trap | Door | null = null;
  let best: number = SAPPER.range;
  for (const o of [...s.traps, ...s.doors]) {
    const d = distBetween(e, o);
    if (o.built && d <= best) {
      best = d;
      prey = o;
    }
  }
  if (!prey) return false;
  if (best > REACH) {
    if (e.task !== 'smash' || e.path.length === 0 || e.repath <= 0) {
      e.repath = 1.5;
      approach(s, e, { x: prey.x, y: prey.y }, 'sapper');
    }
    e.task = 'smash';
    e.targetId = null;
    walk(s, e, dt);
    return true;
  }
  if (e.task !== 'smash' || e.targetId !== prey.id) {
    e.task = 'smash';
    e.targetId = prey.id;
    e.path = [];
    e.pathGoal = null;
    e.timer = SAPPER.seconds;
  }
  if (prey.x !== e.x) e.facing = prey.x < e.x ? -1 : 1;
  if ('locked' in prey) {
    if (e.cooldown <= 0) {
      e.cooldown = SWING_SECONDS;
      strikeDoor(s, prey, e);
    }
    return true;
  }
  e.timer -= dt;
  if (e.timer <= 0) smashTrap(s, prey);
  return true;
}

/** The harper plays, and keeps two tiles behind whoever is nearest. With nobody left to play for he goes home. */
function harp(s: GameState, e: Entity, dt: number): void {
  if (e.cooldown <= 0) {
    e.cooldown = 3;
    emit(s, { kind: 'song', x: e.x, y: e.y });
  }
  const company = nearest(e, s.entities, Infinity, (o) => isThreat(o) && !['harper', 'robber', 'sapper', 'relic'].includes(o.kind) && o.task !== 'flee');
  if (!company) {
    if (s.pendingHeroes.length > 0) return;
    leave(s, e, 'escape', 'The harper looks round, finds nobody left to play for, and goes home.', dt);
    return;
  }
  e.task = 'toHeart';
  if (distBetween(e, company) <= 2) {
    e.path = [];
    e.pathGoal = null;
    return;
  }
  if (e.path.length === 0 || e.repath <= 0) {
    e.repath = 0.6;
    setPath(s, e, tileOf(company), 'hero');
  }
  walk(s, e, dt);
}

/** Score a creature as a rival for the Cantref Lord: the biggest, hardest thing in sight. */
const rivalScore = (o: Entity): number => o.maxHp * attackOf(o) + o.hp;

/** Is Gwydion among his images at present? */
export const hidden = (s: GameState): boolean => s.entities.some((e) => !isReal(e));

/**
 * Gwydion makes three more of himself, and all four set off one behind
 * another in no particular order. True while this one is waiting its turn.
 */
function glamour(s: GameState, e: Entity, dt: number): boolean {
  if (isReal(e)) {
    e.stay -= dt;
    if (e.stay <= 0 && !hidden(s)) {
      e.stay = GWYDION.again;
      const mine = randInt(s.rng, 0, GWYDION.images);
      for (let slot = 0; slot <= GWYDION.images; slot++) {
        const who = slot === mine ? e : { ...structuredClone(e), id: s.nextId++, image: GWYDION.blows };
        Object.assign(who, { timer: slot * GWYDION.apart, path: [], pathGoal: null, task: 'idle' } satisfies Partial<Entity>);
        if (who !== e) s.entities.push(who);
      }
      emit(s, { kind: 'glamour', x: e.x, y: e.y });
      addLog(s, 'Gwydion says something in the back of his throat, and there are four beasts on the road where there was one man.', { about: 'mortals', at: e });
    }
  }
  e.timer -= dt;
  return e.timer > 0;
}

/** Nobody else of the hall's within two tiles: Amaethon will not reach into a crowd. */
const alone = (s: GameState, o: Entity): boolean => !s.entities.some((x) => x !== o && isCreature(x) && distBetween(x, o) <= AMAETHON.company);
const isDog = (e: Entity): boolean => e.kind === 'cwn' || e.kind === 'gwyllgi';

/** Amaethon walks up to a creature, dogs first, puts it under his arm if it is alone, and goes. */
function reive(s: GameState, e: Entity, dt: number): void {
  if (e.captive) {
    leave(s, e, 'escape', `Amaethon has ${fullName(e.captive)} under his arm and is making for the Gate.`, dt);
    return;
  }
  const by = (o: Entity): number => distBetween(e, o) + (isDog(o) ? 0 : 1000) + (alone(s, o) ? 0 : 100);
  const quarry = s.entities.filter(isCreature).sort((a, b) => by(a) - by(b))[0];
  if (!quarry) {
    e.stay += dt;
    if (e.stay > AMAETHON.wait) leave(s, e, 'escape', 'Amaethon finds nothing worth the carrying, and goes back to his field.', dt);
    return;
  }
  e.stay = 0;
  if (distBetween(e, quarry) > REACH) {
    if (e.task !== 'toQuarry' || e.targetId !== quarry.id || e.path.length === 0 || e.repath <= 0) {
      Object.assign(e, { task: 'toQuarry', targetId: quarry.id, repath: 0.4 } satisfies Partial<Entity>);
      setPath(s, e, tileOf(quarry), 'hero');
    }
    walk(s, e, dt);
    return;
  }
  if (e.task !== 'snatch' || e.targetId !== quarry.id) Object.assign(e, { task: 'snatch', targetId: quarry.id, path: [], pathGoal: null, timer: AMAETHON.seconds } satisfies Partial<Entity>);
  if (quarry.x !== e.x) e.facing = quarry.x < e.x ? -1 : 1;
  if (!alone(s, quarry)) {
    e.timer = AMAETHON.seconds;
    return;
  }
  e.timer -= dt;
  if (e.timer > 0) return;
  removeEntity(s, quarry);
  e.captive = quarry;
  emit(s, { kind: 'snatch', x: quarry.x, y: quarry.y });
}

/** How near the Cantref Lord comes to a sleeping rival, in tiles. */
const LORD_WAITS = 2;

export function updateHero(s: GameState, e: Entity, dt: number): void {
  if (e.task === 'felled' || e.task === 'downed') {
    e.timer -= dt;
    if (e.timer <= 0) slay(s, e);
    return;
  }
  if (isReal(e)) {
    loot(s, e);
    traps(s, e);
    if (!s.entities.includes(e)) return;
  }
  morale(s, e, dt);
  if (e.morale <= 0) {
    // He leaves with whatever is in hand.
    leave(s, e, 'flee', `The ${BESTIARY[e.kind].name}'s nerve goes. He is running for the Gate.`, dt);
    return;
  }
  if (e.kind === 'priest') {
    const knight = nearest(e, s.entities, 2.5, (o) => isThreat(o) && (o.kind === 'knight' || o.kind === 'lord' || o.kind === 'levy'));
    if (knight) knight.hp = Math.min(knight.maxHp, knight.hp + PRIEST_HEAL_PER_SECOND * dt);
    const afanc = nearest(e, s.entities, 3, (o) => o.kind === 'afanc');
    if (afanc) {
      flee(s, e, afanc, dt);
      return;
    }
  }
  if (e.kind === 'amaethon') {
    reive(s, e, dt);
    return;
  }
  if (e.kind === 'gwydion' && glamour(s, e, dt)) return;
  if (e.kind === 'harper') {
    harp(s, e, dt);
    return;
  }
  if (attackOf(e) > 0 && e.kind !== 'robber' && e.kind !== 'gwydion') {
    // The lord picks a rival; everyone else hits whatever is near.
    let foe: Entity | null = null;
    if (e.kind === 'lord') {
      let best = -Infinity;
      for (const o of s.entities) {
        if (!isCreature(o) || unseen(s, o) || distBetween(e, o) > 8) continue;
        const score = rivalScore(o);
        if (score > best) {
          best = score;
          foe = o;
        }
      }
      // He came down here for a fight, not a murder: he stands and waits for a sleeper to wake.
      if (foe && (foe.task === 'sleep' || foe.task === 'lulled') && distBetween(e, foe) <= LORD_WAITS) {
        idle(e, 0);
        if (foe.x !== e.x) e.facing = foe.x < e.x ? -1 : 1;
        return;
      }
    } else {
      foe = nearest(e, s.entities, e.kind === 'sapper' ? REACH : 3, (o) => !isHero(o) && !unseen(s, o) && !(e.kind === 'priest' && o.kind === 'afanc'));
    }
    if (foe) {
      engage(s, e, foe, dt, moverOf(e));
      return;
    }
  }
  const hoard = hoardFor(s, e);
  if (hoard) {
    if (distBetween(e, hoard) <= 1) {
      grabHoard(s, hoard, e);
      idle(e, 0);
      return;
    }
    if (setPath(s, e, { x: hoard.x, y: hoard.y }, 'open')) {
      e.task = 'toHoard';
      walk(s, e, dt);
      return;
    }
  }
  const friend = rescueFor(s, e);
  if (friend) {
    if (distBetween(e, friend) > REACH) {
      if (e.task !== 'toPrisoner' || e.path.length === 0 || e.repath <= 0) {
        e.task = 'toPrisoner';
        e.repath = 1.5;
        setPath(s, e, { x: friend.x, y: friend.y }, 'hero');
      }
      walk(s, e, dt);
      return;
    }
    if (e.task !== 'unlock') Object.assign(e, { task: 'unlock', timer: CELLS.open, path: [], pathGoal: null } satisfies Partial<Entity>);
    e.timer -= dt;
    if (e.timer <= 0) {
      letOut(s, friend, e);
      idle(e, 0);
    }
    return;
  }
  if (e.kind === 'relic' && e.stay >= PRAYER.seconds) {
    leave(s, e, 'escape', 'The bearer gets up, dusts his knees, and goes home satisfied.', dt);
    return;
  }
  if (e.kind === 'robber' && rob(s, e, dt)) return;
  if (e.kind === 'sapper' && sap(s, e, dt)) return;
  const heart = heartOf(s);
  if (distBetween(e, heart) <= REACH) {
    e.task = 'strike';
    e.path = [];
    if (e.kind === 'relic') {
      e.stay += dt;
      if (e.cooldown > 0) return;
      e.cooldown = 1;
      strikeHeart(s, e, PRAYER.hurt);
      return;
    }
    if (e.cooldown <= 0 && attackOf(e) > 0) {
      e.cooldown = HEART_STRIKE_SECONDS;
      if (!isReal(e)) return;
      strikeHeart(s, e);
    }
    return;
  }
  if (e.task !== 'toHeart' || e.path.length === 0 || e.repath <= 0) {
    e.task = 'toHeart';
    e.repath = 1.5;
    approach(s, e, heart, moverOf(e));
  }
  walk(s, e, dt);
}

/** Dispatch by allegiance and trade. */
export function updateEntity(s: GameState, e: Entity, dt: number): void {
  if (e.dazed > 0) return;
  if (isHero(e)) updateHero(s, e, dt);
  else if (e.kind === 'coblyn') updateWorker(s, e, hasted(s) ? dt * HASTE.factor : dt);
  else if (isFair(e)) updateEmissary(s, e, dt);
  else updateCreature(s, e, dt);
}
