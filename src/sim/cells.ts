/** The Cells: mortals taken alive, what is done with them, and who comes to let them out. */
import { BESTIARY, type HeroKind, isNamed } from '../data/bestiary';
import { CELLS, PLANS, type Plan, RANSOM, RECRUITS, STUBBORN } from '../data/cells';
import { putDown } from './cauldron';
import { type Entity, distBetween, isCreature, isHero, isThreat } from './entities';
import { type GameState, addLog, depositGold, dropGold, emit, removeEntity, spillPurse, studyPage } from './game';
import { isLarge } from '../data/rooms';
import { Tile, type Vec, regionSizeAt, tileAt, tilesOf } from './grid';
import { takeEgg } from './hatchery';

export interface Prisoner extends Vec {
  who: Entity;
  plan: Plan | null;
  /** Seconds until the plan comes to something. */
  left: number;
  /** Seconds since he last ate. */
  hungry: number;
  /** He has said what he knows. */
  asked: boolean;
  /** Has a party been sent for him? */
  sought: boolean;
}

const nameOf = (e: Entity): string => BESTIARY[e.kind].name;
const at = (e: Vec): Vec => ({ x: Math.round(e.x), y: Math.round(e.y) });
const down = (e: Entity): boolean => e.task === 'downed';

export const prisonerAt = (s: GameState, p: Vec): Prisoner | undefined => s.prisoners.find((o) => o.x === p.x && o.y === p.y);

/** Cells with nobody in them, whoever may be on the way to one. */
export const emptyCells = (s: GameState): Vec[] => tilesOf(s.grid, Tile.Cells).filter((p) => !prisonerAt(s, p));

/** Cells that nobody is in, or on the floor or a Coblyn's back waiting for. */
function cellsToSpare(s: GameState): number {
  const bound = [...s.entities, ...s.hand].filter((e) => down(e) || (e.captive && isHero(e.captive))).length;
  return emptyCells(s).length - bound;
}

/** Beaten, and there is a cell for him: he lies where he fell and is not dead yet. False if he is to die after all. */
export function takeDown(s: GameState, e: Entity): boolean {
  if (!isHero(e) || isNamed(e.kind) || e.image > 0 || down(e) || cellsToSpare(s) < 1) return false;
  if (!s.entities.some((o) => o.kind === 'coblyn')) return false;
  spillPurse(s, e);
  Object.assign(e, { hp: 1, task: 'downed', timer: CELLS.down, path: [], pathGoal: null, target: null, targetId: null, held: 0, slow: 0 } satisfies Partial<Entity>);
  emit(s, { kind: 'fell', x: e.x, y: e.y });
  addLog(s, `The ${nameOf(e)} is beaten, and there is a cell for him, if a Coblyn is quick.`, { about: 'mortals', at: e });
  return true;
}

/** Into the cell he goes. */
export function lockUp(s: GameState, who: Entity, cell: Vec): void {
  Object.assign(who, { x: cell.x, y: cell.y, px: cell.x, py: cell.y, task: 'idle', timer: 0 } satisfies Partial<Entity>);
  s.prisoners.push({ x: cell.x, y: cell.y, who, plan: null, left: 0, hungry: 0, asked: false, sought: false });
  s.taken += 1;
  studyPage(s, who.kind);
  emit(s, { kind: 'jail', x: cell.x, y: cell.y });
  addLog(s, `The ${nameOf(who)} is in the cells. Ransom him, question him or talk him round.`, { about: 'mortals' });
}

/** Back on his feet, and not pleased. */
export function setLoose(s: GameState, who: Entity, from: Vec, why: string): void {
  Object.assign(who, { x: from.x, y: from.y, px: from.x, py: from.y, hp: Math.round(who.maxHp / 2), morale: 100, task: 'idle', timer: 0, path: [], pathGoal: null, target: null, targetId: null } satisfies Partial<Entity>);
  s.entities.push(who);
  s.waveActive = true;
  addLog(s, why);
}

/** Decide what is to be done with a prisoner. Asking for the same thing again calls it off. */
export function decide(s: GameState, id: number, plan: Plan): boolean {
  const p = s.prisoners.find((o) => o.who.id === id);
  if (!p || s.status !== 'playing' || refusesTo(s, p, plan)) return false;
  p.plan = p.plan === plan ? null : plan;
  p.left = p.plan ? secondsFor(s, p, plan) : 0;
  return true;
}

/** Large cells are run by people who do nothing else, and everything goes quicker. */
export const secondsFor = (s: GameState, p: Vec, plan: Plan): number => PLANS[plan].seconds * (isLarge('cells', regionSizeAt(s.grid, p.x, p.y, Tile.Cells)) ? 2 / 3 : 1);

/** Why a plan is no use with this one, or ''. */
export function refusesTo(s: GameState, p: Prisoner, plan: Plan): string {
  if (plan === 'persuade' && STUBBORN.includes(p.who.kind as HeroKind)) return 'He will not hear of it.';
  if (plan === 'question' && p.asked) return 'He has told you what he knows.';
  if (plan === 'question' && s.wave + 1 >= s.schedule.waves.length) return 'There is nobody left to come.';
  return '';
}

export const guarded = (s: GameState, p: Vec): boolean => s.entities.some((e) => isCreature(e) && distBetween(e, p) <= CELLS.guard);
export const holdsLord = (s: GameState): boolean => s.prisoners.some((p) => p.who.kind === 'lord');

const release = (s: GameState, p: Prisoner): void => {
  s.prisoners = s.prisoners.filter((o) => o !== p);
};

/** A mortal at the door of a cell gets it open. */
export function letOut(s: GameState, p: Prisoner, by: Entity): void {
  release(s, p);
  emit(s, { kind: 'jail', x: p.x, y: p.y });
  setLoose(s, p.who, p, `The ${nameOf(by)} has the cell open, and the ${nameOf(p.who)} is out.`);
}

/** Which prisoner a mortal would turn aside for: the nearest nobody is guarding. For a lord they come from anywhere. */
export function rescueFor(s: GameState, e: Entity): Prisoner | null {
  if (!['knight', 'lord', 'levy', 'priest'].includes(e.kind)) return null;
  let best: Prisoner | null = null;
  let bestD = Infinity;
  for (const p of s.prisoners) {
    const d = distBetween(e, p);
    if (d < bestD && d <= (p.who.kind === 'lord' ? Infinity : CELLS.notice) && !guarded(s, p)) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

/** The knight who comes after a lord, once for each. Called as a wave sets out. */
export function rescueParty(s: GameState): HeroKind[] {
  const lord = s.prisoners.find((p) => p.who.kind === 'lord' && !p.sought);
  if (!lord) return [];
  lord.sought = true;
  addLog(s, 'There is a knight with them who is not here for the Heart. He wants his lord back.', { about: 'mortals', urgent: true });
  return partyToCome(s, true);
}
export const partyToCome = (s: GameState, now = false): HeroKind[] => (now || s.prisoners.some((p) => p.who.kind === 'lord' && !p.sought) ? Array.from({ length: CELLS.party }, () => 'knight' as const) : []);

function finish(s: GameState, p: Prisoner): void {
  const { who } = p;
  if (p.plan === 'question') {
    p.asked = true;
    s.known = Math.max(s.known, Math.min(s.schedule.waves.length, s.wave + 1 + CELLS.tells));
    addLog(s, `The ${nameOf(who)} has talked. What comes after the next wave is written up with it.`, { about: 'mortals' });
  } else if (p.plan === 'ransom') {
    release(s, p);
    const gold = RANSOM[who.kind as HeroKind] ?? 0;
    dropGold(s, p, depositGold(s, gold));
    addLog(s, `${gold} gold for the ${nameOf(who)}, and he is led up the stair with a bag on his head.`, { about: 'mortals' });
  } else if (p.plan === 'persuade') {
    release(s, p);
    const taken = new Set([...s.entities, ...s.hand].map((e) => e.name));
    const from = who.id % RECRUITS.length;
    who.name = [...RECRUITS.slice(from), ...RECRUITS.slice(0, from)].find((n) => !taken.has(n)) ?? RECRUITS[0];
    Object.assign(who, { turned: true, hp: who.maxHp, hunger: 0, sleep: 0, task: 'idle', timer: 0, unpaid: 0, mood: 'content', temper: 0 } satisfies Partial<Entity>);
    s.entities.push(who);
    addLog(s, `${who.name} the ${nameOf(who)} says there is something to be said for it down here, and picks up his things. He is yours.`, { about: 'beasts' });
  }
  p.plan = null;
}

export function tickCells(s: GameState, dt: number): void {
  for (const p of [...s.prisoners]) {
    if (tileAt(s.grid, p.x, p.y) !== Tile.Cells) {
      release(s, p);
      setLoose(s, p.who, p, `You have sold the cell from round the ${nameOf(p.who)}. He is out.`);
      continue;
    }
    const before = p.hungry;
    p.hungry += dt;
    if (p.hungry >= CELLS.eats) {
      if (takeEgg(s)) p.hungry = 0;
      else if (before < CELLS.eats) addLog(s, `There is nothing to feed the ${nameOf(p.who)} in the cells.`, { about: 'mortals', urgent: true });
    }
    if (p.hungry >= CELLS.eats + CELLS.starves) {
      release(s, p);
      s.slain += 1;
      s.corpses.push({ kind: p.who.kind, x: p.x, y: p.y, facing: p.who.facing, t: s.time });
      addLog(s, `The ${nameOf(p.who)} has starved in the cells. Nobody will pay for him now.`, { about: 'mortals', urgent: true });
      continue;
    }
    if (!p.plan) continue;
    p.left -= dt;
    if (p.left <= 0) finish(s, p);
  }
}

/** A Coblyn is carrying somebody and is killed, or has nowhere to put him. */
export function dropCaptive(s: GameState, e: Entity): void {
  const who = e.captive;
  if (!who) return;
  if (!isHero(who)) {
    putDown(s, e);
    return;
  }
  e.captive = null;
  setLoose(s, who, at(e), `The ${nameOf(who)} has been dropped, and is up again.`);
}

/** The nearest beaten mortal no other Coblyn is seeing to. */
export function nextToFetch(s: GameState, e: Entity): Entity[] {
  if (emptyCells(s).length === 0) return [];
  return s.entities.filter((o) => down(o) && !s.entities.some((m) => isThreat(m) && distBetween(m, o) <= CELLS.clear) && !s.entities.some((c) => c !== e && c.task === 'toDowned' && c.targetId === o.id)).sort((a, b) => distBetween(e, a) - distBetween(e, b));
}

/** Pick him up. */
export function shoulder(s: GameState, e: Entity, who: Entity): void {
  removeEntity(s, who);
  e.captive = who;
}
