/**
 * The engines at work: planning them, springing them, and what follows. A
 * sprung engine stays where it is as a spent frame until a Coblyn sets it
 * again; ai.ts sends the Coblyn.
 */
import { BESTIARY } from '../data/bestiary';
import { BELL, ENGINES, type EngineKind, HOARD, RESET_CLEAR } from '../data/engines';
import { type Boulder, type Entity, type Trap, distBetween, isCreature, isFair, isHero, isThreat, isReal } from './entities';
import { type GameState, addLog, damage, doorAt, emit, offendEmissary, refund, spend, standingDoor, trapAt } from './game';
import { Tile, type Vec, inBounds, isWalkable, tileAt } from './grid';

export type TrapResult = 'planned' | 'cancelled' | 'cleared' | 'poor' | 'blocked';

/**
 * Plan an engine on a floor tile, paying for it; a Coblyn builds it. Planning
 * on an unbuilt one cancels it and refunds; on a spent one, clears it away
 * for nothing. An armed engine cannot be moved.
 */
export function planTrap(s: GameState, x: number, y: number, kind: EngineKind): TrapResult {
  if (!inBounds(s.grid, x, y)) return 'blocked';
  const existing = trapAt(s, x, y);
  if (existing) {
    if (existing.built) return 'blocked';
    s.traps.splice(s.traps.indexOf(existing), 1);
    if (existing.spent) return 'cleared';
    refund(s, ENGINES[existing.kind].stats.cost);
    return 'cancelled';
  }
  if (tileAt(s.grid, x, y) !== Tile.Floor || doorAt(s, x, y)) return 'blocked';
  if (!spend(s, ENGINES[kind].stats.cost)) return 'poor';
  s.traps.push({ id: s.nextId++, kind, x, y, progress: 0, built: false, spent: false, until: 0 });
  return 'planned';
}

/** Is there work here for a Coblyn: a planned engine, or a spent one that is quiet enough and can be paid for? */
export const wantsCoblyn = (s: GameState, t: Trap): boolean =>
  !t.built && (!t.spent || (s.gold >= ENGINES[t.kind].stats.reset && !s.entities.some((e) => isThreat(e) && distBetween(e, t) <= RESET_CLEAR)));

/** A Coblyn has finished with it. A spent engine is paid for now, and stays spent if the gold has gone. */
export function armTrap(s: GameState, t: Trap): void {
  if (t.spent && !spend(s, ENGINES[t.kind].stats.reset)) {
    t.progress = 0;
    return;
  }
  const name = ENGINES[t.kind].name.toLowerCase();
  addLog(s, t.spent ? `The ${name} is set again.` : `The Coblynau have finished the ${name}. It is now a surprise.`, { about: 'works', at: t });
  if (!t.spent) s.book.engines += 1;
  Object.assign(t, { progress: 1, built: true, spent: false, until: 0 } satisfies Partial<Trap>);
}

function spendTrap(s: GameState, t: Trap): void {
  Object.assign(t, { progress: 0, built: false, spent: true, until: 0 } satisfies Partial<Trap>);
  emit(s, { kind: 'spring', engine: t.kind, x: t.x, y: t.y });
}

/** A sapper takes an engine to pieces without setting it off. */
export function smashTrap(s: GameState, t: Trap): void {
  Object.assign(t, { progress: 0, built: false, spent: true, until: 0 } satisfies Partial<Trap>);
  emit(s, { kind: 'smash', x: t.x, y: t.y });
  addLog(s, `The sapper has had the ${ENGINES[t.kind].name.toLowerCase()} to pieces. It wants setting again.`, { about: 'works', urgent: true, at: t });
}

/** Down to the waist: hurt first, then slowed, so the pit's own blow is an ordinary one. */
function intoPit(s: GameState, e: Entity): void {
  damage(s, e, ENGINES.pit.stats.damage);
  e.slow = ENGINES.pit.stats.effect;
}

/** A mortal (or the emissary) sets foot on an armed engine. */
export function springTrap(s: GameState, t: Trap, e: Entity): void {
  const st = ENGINES[t.kind].stats;
  const who = BESTIARY[e.kind].name;
  if (t.kind === 'pit') {
    spendTrap(s, t);
    addLog(s, `The ${who} goes into the pit to the waist, and comes out slower.`, { about: 'mortals', at: t });
    intoPit(s, e);
  } else if (t.kind === 'snare') {
    spendTrap(s, t);
    if (isFair(e)) {
      offendEmissary(s, e, 'struck');
      return;
    }
    e.held = st.effect;
    addLog(s, `Cold iron closes on the ${who}'s ankle. ${st.effect} seconds is a long time.`, { about: 'mortals', at: t });
  } else if (t.kind === 'bell') {
    spendTrap(s, t);
    s.alarm = { x: t.x, y: t.y, until: s.time + st.effect };
    for (const o of s.entities) {
      if (isHero(o) && distBetween(o, t) <= BELL.dread) o.morale = Math.max(0, o.morale - BELL.nerve);
      if (isCreature(o) && o.task === 'sleep' && hearsBell(s, o)) Object.assign(o, { task: 'idle', timer: 0 } satisfies Partial<Entity>);
    }
    addLog(s, `The ${who} has rung himself in. The hall is up, and coming.`, { about: 'mortals', urgent: true, at: t });
  }
}

// ---------- the bell ----------

export const hearsBell = (s: GameState, e: Entity): boolean => s.alarm !== null && s.time < s.alarm.until && isCreature(e) && distBetween(e, s.alarm) <= BELL.range;

// ---------- the false hoard ----------

const isGreedy = (e: Entity): boolean => e.kind === 'knight' || e.kind === 'levy' || e.kind === 'lord' || e.kind === 'robber';

/** The hoard that has caught this mortal's eye, if any. Nobody falls for one twice. */
export function hoardFor(s: GameState, e: Entity): Trap | null {
  if (e.fooled || !isGreedy(e)) return null;
  let best: Trap | null = null;
  let bestD: number = HOARD.range;
  for (const t of s.traps) {
    if (t.kind !== 'hoard' || !t.built) continue;
    const d = distBetween(e, t);
    if (d <= bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/** Both hands in it. The first one there starts the count; when it runs out the paint has been noticed. */
export function grabHoard(s: GameState, t: Trap, e: Entity): void {
  e.fooled = true;
  e.held = ENGINES.hoard.stats.effect;
  if (t.until > 0) return;
  t.until = s.time + HOARD.open;
  addLog(s, `The ${BESTIARY[e.kind].name} has found the hoard, and is filling his pockets with lead.`, { about: 'mortals', at: e });
}

// ---------- the boulder ----------

const DIRS: readonly Vec[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const BOULDER_SPEED = 5;

/** Clear ground for a boulder: a door of any kind stops it. */
const openAt = (s: GameState, x: number, y: number): boolean => inBounds(s.grid, x, y) && isWalkable(tileAt(s.grid, x, y)) && !standingDoor(s, x, y);

/** Kick the wedge if a mortal stands in a straight open line from it. */
function releaseBoulder(s: GameState, t: Trap): void {
  const range = ENGINES.boulder.stats.effect;
  for (const d of DIRS) {
    for (let i = 1; i <= range; i++) {
      const x = t.x + d.x * i;
      const y = t.y + d.y * i;
      if (!openAt(s, x, y)) break;
      if (!s.entities.some((e) => isHero(e) && isReal(e) && Math.round(e.x) === x && Math.round(e.y) === y)) continue;
      spendTrap(s, t);
      s.boulders.push({ x: t.x, y: t.y, dx: d.x, dy: d.y, travelled: 0, hit: [], pushed: [] });
      addLog(s, 'The wedge is kicked. The boulder has somewhere to be.', { about: 'works' });
      return;
    }
  }
}

/** The first pit still ahead of a boulder on its run, armed or broken. */
function pitAhead(s: GameState, b: Boulder): Trap | null {
  const left = ENGINES.boulder.stats.effect - b.travelled;
  for (let i = 0; i <= left; i++) {
    const x = Math.round(b.x) + b.dx * i;
    const y = Math.round(b.y) + b.dy * i;
    if (!openAt(s, x, y)) return null;
    const t = trapAt(s, x, y);
    if (t?.kind === 'pit' && (t.built || t.spent) && (x - b.x) * b.dx + (y - b.y) * b.dy >= 0) return t;
  }
  return null;
}

/** Roll one boulder on. It hits each mortal once, and pushes him along if there is a pit to put him in. */
function roll(s: GameState, b: Boulder, dt: number): void {
  const { effect: range, damage: blow } = ENGINES.boulder.stats;
  const step = BOULDER_SPEED * dt;
  b.x += b.dx * step;
  b.y += b.dy * step;
  b.travelled += step;
  for (const e of [...s.entities]) {
    if (!isHero(e) || !isReal(e) || b.hit.includes(e.id) || Math.abs(e.x - b.x) >= 0.6 || Math.abs(e.y - b.y) >= 0.6) continue;
    b.hit.push(e.id);
    damage(s, e, blow);
    if (s.entities.includes(e) && pitAhead(s, b)) b.pushed.push(e.id);
  }
  if (b.pushed.length > 0) {
    const pit = pitAhead(s, b);
    const there = pit !== null && (pit.x - b.x) * b.dx + (pit.y - b.y) * b.dy <= step;
    for (const e of s.entities.filter((o) => b.pushed.includes(o.id))) {
      Object.assign(e, { path: [], pathGoal: null, x: there ? pit.x : b.x, y: there ? pit.y : b.y } satisfies Partial<Entity>);
      if (there) intoPit(s, e);
      else e.held = Math.max(e.held, dt * 2);
    }
    if (there) {
      if (pit.built) spendTrap(s, pit);
      addLog(s, `The boulder puts ${b.pushed.length === 1 ? 'a mortal' : `${b.pushed.length} mortals`} in the pit and rolls on over the top.`, { about: 'mortals' });
    }
    if (there || !pit) b.pushed = [];
  }
  if (b.travelled >= range || !openAt(s, Math.round(b.x) + b.dx, Math.round(b.y) + b.dy)) s.boulders.splice(s.boulders.indexOf(b), 1);
}

export function tickEngines(s: GameState, dt: number): void {
  if (s.alarm && s.time >= s.alarm.until) s.alarm = null;
  for (const t of s.traps) {
    if (t.kind === 'boulder' && t.built) releaseBoulder(s, t);
    if (t.kind === 'hoard' && t.built && t.until > 0 && s.time >= t.until) spendTrap(s, t);
  }
  for (const b of [...s.boulders]) roll(s, b, dt);
}
