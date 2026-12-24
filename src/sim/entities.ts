import { APPETITE_RATE, PWCA, type Appetite, BESTIARY, type BeastKind } from '../data/bestiary';
import { type Line, line, sayLine } from '../lang/say';
import type { DoorKind } from '../data/doors';
import type { EngineKind } from '../data/engines';
import { RANKS, type Rank, TRAIT, TRAIT_RANK, rankAt } from '../data/veterans';
import type { Vec } from './grid';

export type Task =
  | 'idle'
  | 'wander'
  | 'dig'
  | 'gather'
  | 'carry'
  | 'flee'
  | 'toFood'
  | 'eat'
  | 'toBed'
  | 'sleep'
  | 'chase'
  | 'toHeart'
  | 'toHoard'
  | 'toBell'
  | 'toVault'
  | 'rob'
  | 'escape'
  | 'smash'
  | 'lulled'
  | 'felled'
  | 'downed'
  | 'toFallen'
  | 'toCauldron'
  | 'toDowned'
  | 'toCell'
  | 'toPrisoner'
  | 'unlock'
  | 'toQuarry'
  | 'snatch'
  | 'strike'
  | 'hold'
  | 'rally'
  | 'retreat'
  | 'leave'
  | 'toSpar'
  | 'spar'
  | 'build';

/** How a creature feels, derived each tick and shown as a glyph. */
export type Mood = 'content' | 'hungry' | 'tired' | 'angry' | 'afraid';

export interface Entity {
  id: number;
  kind: BeastKind;
  /** What it answers to; empty for mortals and the emissary. */
  name: string;
  /** Experience. Its rank follows from this (see data/veterans.ts). */
  xp: number;
  /** Tile coordinates; integers mean "centred on that tile". */
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hunger: number;
  sleep: number;
  task: Task;
  /** Remaining tiles to walk, each a tile centre. */
  path: Vec[];
  /** What the current task is about: a rock to dig, a drop, a hero, a bed. */
  target: Vec | null;
  targetId: number | null;
  /** Generic task timer (dig progress, meal, nap, idle pause). */
  timer: number;
  /** Seconds until the next swing. */
  cooldown: number;
  /** Seconds until the path is recomputed. */
  repath: number;
  /** Hit flash, seconds remaining. */
  flash: number;
  /** -1 faces left, 1 faces right. */
  facing: -1 | 1;
  /** Has this hero already landed a blow on the Heart (for the log)? */
  struckHeart: boolean;
  /** Gold in hand: a Coblyn carrying a pile to the Treasury, or a hero's loot. */
  carrying: number;
  /** Paydays missed in a row. */
  unpaid: number;
  /** Map version the current path was planned against. */
  pathVersion: number;
  /** Where the current path leads. */
  pathGoal: Vec | null;
  /** Position at the previous tick, for render interpolation. */
  px: number;
  py: number;
  mood: Mood;
  /** 0..100. Squabbles and missed paydays raise it; meals and naps lower it. */
  temper: number;
  /** Seconds the emissary will stay, or a creature's retreat timer. */
  stay: number;
  /** A mortal's nerve, 0..100. At zero he runs for the Gate. */
  morale: number;
  /** Seconds of slowed movement left (a pit). */
  slow: number;
  /** Seconds held fast (a snare). */
  held: number;
  /** Has this mortal already lost his nerve to the Afanc? */
  metAfanc: boolean;
  /** Seconds left of standing dazed after the steward's hand has set it down. */
  dazed: number;
  /** Seconds before the hand can lift it again. */
  settle: number;
  /** Has this mortal already filled his pockets at a false hoard? */
  fooled: boolean;
  /** Seconds before it tries again for a bed, a meal or work it found no way to. */
  noWay: number;
  /** Seconds before it tries again for a mortal it found no way to. */
  noFoe: number;
  /** Knows not to strike Hafgan when he is down. */
  wise: boolean;
  /** One of Gwydion's images: how many blows before a creature sees through it. 0 for anything that is really there. */
  image: number;
  /** When the Pwca last shut its eyes. */
  shutAt: number;
  /** Back from the dead, and without a voice. */
  silent: boolean;
  /** His purse is already on the floor. */
  robbed: boolean;
  /** A mortal who has come round to it, and serves the hall. */
  turned: boolean;
  /** Who is under Amaethon's arm, or over a Coblyn's shoulder. */
  captive: Entity | null;
}

/** A trap, planned or built. */
export interface Trap {
  id: number;
  kind: EngineKind;
  x: number;
  y: number;
  /** 0..1 of a Coblyn's building time done. */
  progress: number;
  built: boolean;
  /** Sprung, and waiting for a Coblyn to set it again. */
  spent: boolean;
  /** A false hoard with hands in it: sim time the paint is noticed. 0 until then. */
  until: number;
}

/** A door, planned or hung. */
export interface Door {
  id: number;
  kind: DoorKind;
  x: number;
  y: number;
  hp: number;
  /** 0..1 of the hanging or the mending done. */
  progress: number;
  built: boolean;
  /** Locked to the hall's own as well as to mortals. */
  locked: boolean;
  /** The corridor runs left to right through it, so it is seen edge on. */
  across: boolean;
}

/** The horn, planted. */
export interface Horn {
  /** New each time it is planted or moved, so creatures know to come again. */
  id: number;
  x: number;
  y: number;
  /** Sim time it was planted here. */
  since: number;
  /** Seconds left before it wants more gold. */
  paid: number;
}

/** A patch of darkness the steward has spoken. */
export interface Dark {
  x: number;
  y: number;
  /** Sim time it lifts. */
  until: number;
}

/** A boulder in flight. */
export interface Boulder {
  x: number;
  y: number;
  dx: number;
  dy: number;
  travelled: number;
  /** Ids of the mortals it has hit, and of those it is pushing towards a pit. */
  hit: number[];
  pushed: number[];
}

export interface Drop {
  x: number;
  y: number;
  gold: number;
}

export const isHero = (e: Entity): boolean => BESTIARY[e.kind].stats.allegiance === 'mortal' && !e.turned;
/** A mortal who is still a danger to anybody. */
export const isThreat = (e: Entity): boolean => isHero(e) && e.task !== 'downed';
/** Really there: not one of Gwydion's images. */
export const isReal = (e: Entity): boolean => e.image === 0;
export const isWorker = (e: Entity): boolean => e.kind === 'coblyn';
export const isFair = (e: Entity): boolean => BESTIARY[e.kind].stats.allegiance === 'fair';
/** The hall's fighting denizens: not workers, not mortals, not the Fair Folk. */
export const isCreature = (e: Entity): boolean => !isHero(e) && !isWorker(e) && !isFair(e);
/** Nobody can find the Pwca while its eyes are shut. */
export const unseen = (s: { time: number }, e: Entity): boolean => e.kind === 'pwca' && s.time - e.shutAt < PWCA.shut;
/** Mortals bring their own dinner, until they live here. */
export const appetiteOf = (e: Entity): Appetite => (e.turned ? 'low' : BESTIARY[e.kind].stats.appetite);
export const hungerRate = (e: Entity): number => APPETITE_RATE[appetiteOf(e)];
/** Index into RANKS. */
export const rankOf = (e: Entity): number => rankAt(e.xp);
/** Has it the rank that brings its kind's trait? */
export const hasTrait = (e: Entity): boolean => isCreature(e) && rankOf(e) >= TRAIT_RANK;
export const speedOf = (e: Entity): number => BESTIARY[e.kind].stats.speed * (e.kind === 'cwn' && hasTrait(e) ? TRAIT.cwn : 1);
export const attackOf = (e: Entity): number => BESTIARY[e.kind].stats.attack * (RANKS[rankOf(e)] as Rank).blow;
/** "Drudwyn the Cŵn Annwn", or "Mortal Knight" for those without a name. */
/** What it is, and who it is, for a message. */
export const kindOf = (e: Pick<Entity, 'kind'>): Line => line(`beasts.${e.kind}.name`);
export const whoIs = (e: Pick<Entity, 'kind' | 'name'>): Line => (e.name ? line('names.full', { name: e.name, kind: kindOf(e) }) : kindOf(e));
export const fullName = (e: Entity): string => sayLine(whoIs(e));

export function spawnEntity(id: number, kind: BeastKind, at: Vec): Entity {
  const { hp } = BESTIARY[kind].stats;
  return {
    id,
    kind,
    name: '',
    xp: 0,
    x: at.x,
    y: at.y,
    hp,
    maxHp: hp,
    hunger: 0,
    sleep: 0,
    task: 'idle',
    path: [],
    target: null,
    targetId: null,
    timer: 0,
    cooldown: 0,
    repath: 0,
    flash: 0,
    facing: 1,
    struckHeart: false,
    carrying: 0,
    unpaid: 0,
    pathVersion: -1,
    pathGoal: null,
    px: at.x,
    py: at.y,
    mood: 'content',
    temper: 0,
    stay: 0,
    morale: 100,
    slow: 0,
    held: 0,
    metAfanc: false,
    dazed: 0,
    settle: 0,
    fooled: false,
    noWay: 0,
    noFoe: 0,
    wise: false,
    image: 0,
    shutAt: -1000,
    silent: false,
    robbed: false,
    turned: false,
    captive: null,
  };
}

export const tileOf = (e: Entity): Vec => ({ x: Math.round(e.x), y: Math.round(e.y) });
export const distBetween = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Nearest entity satisfying `pred` within `range` tiles of `e`, or null. */
export function nearest(
  e: { x: number; y: number },
  list: readonly Entity[],
  range: number,
  pred: (o: Entity) => boolean,
): Entity | null {
  let best: Entity | null = null;
  let bestD = range;
  for (const o of list) {
    if (!pred(o)) continue;
    const d = distBetween(e, o);
    if (d <= bestD) {
      bestD = d;
      best = o;
    }
  }
  return best;
}

/** Whoever is standing on a tile, the one nearest its centre first, or null. */
export const entityOnTile = (list: readonly Entity[], tile: Vec): Entity | null =>
  nearest(
    tile,
    list.filter((e) => Math.round(e.x) === tile.x && Math.round(e.y) === tile.y),
    1,
    () => true,
  );

/**
 * The next of the hall's own (or of the mortals) after `currentId`, going
 * round. Fighters come before Coblynau, which come before the emissary, and
 * each group is in order of arrival. `back` goes the other way.
 */
export function nextEntity(list: readonly Entity[], currentId: number | null, side: 'hall' | 'mortals', back = false): Entity | null {
  const rank = (e: Entity): number => (isCreature(e) ? 0 : isWorker(e) ? 1 : 2);
  const ring = list.filter((e) => isHero(e) === (side === 'mortals')).sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  if (ring.length === 0) return null;
  const at = ring.findIndex((e) => e.id === currentId);
  if (at < 0) return (back ? ring[ring.length - 1] : ring[0]) ?? null;
  return ring[(at + (back ? ring.length - 1 : 1)) % ring.length] ?? null;
}
