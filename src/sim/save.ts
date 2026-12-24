/**
 * Save and load. The sim state (never the render) goes to a plain JSON
 * document with a version field; `migrate` upgrades older documents. The
 * RNG's internal state is saved so a resumed game continues exactly.
 */
import { say } from '../lang/say';
import { CAMPAIGN, type Level, levelById } from '../data/levels';
import { isYear } from '../data/years';
import { type Entity, spawnEntity } from './entities';
import { hangDoors } from './doors';
import { newBook } from './book';
import { type GameState, type Pages, createGame, drawUp } from './game';
import { type Grid } from './grid';
import { sandboxWords } from './sandbox';
import { mulberry32 } from './rng';
import { nameFor } from './veterans';

export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  savedAt: number;
  /** The level id, or the whole level for sandbox and editor maps. */
  level: string | Level;
  state: Omit<GameState, 'rng' | 'grid' | 'level' | 'schedule' | 'events'> & {
    rngState: number;
    grid: { w: number; h: number; tiles: number[]; marked: number[] };
  };
}

export function serialize(s: GameState): SaveData {
  const { rng, grid, level, schedule, events, ...rest } = s;
  void schedule;
  void events;
  const known = CAMPAIGN.find((l) => l.id === level.id && l === level);
  return {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    level: known ? level.id : level,
    state: {
      ...structuredClone(rest),
      rngState: rng.state,
      grid: { w: grid.w, h: grid.h, tiles: Array.from(grid.tiles), marked: Array.from(grid.marked) },
    },
  };
}

/** Upgrade an older document to the current version. Add a case per version bump. */
export function migrate(data: SaveData): SaveData {
  const out = { ...data };
  switch (out.version) {
    case SAVE_VERSION:
      return out;
    default:
      throw new Error(say('faults.version', { n: String(out.version) }));
  }
}

export function deserialize(raw: SaveData): GameState {
  const data = migrate(raw);
  const level = typeof data.level === 'string' ? levelById(data.level) : sandboxWords(data.level);
  if (!level) throw new Error(say('faults.level', { what: String(data.level) }));
  const { rngState, grid: g, ...rest } = data.state;
  const year = isYear(rest.year) ? rest.year : 'common';
  const base = createGame(rest.seed, rest.pages as Pages, level, [], year);
  const rng = mulberry32(0);
  rng.state = rngState;
  const grid: Grid = { w: g.w, h: g.h, tiles: Uint8Array.from(g.tiles), marked: Uint8Array.from(g.marked), bars: new Uint8Array(g.w * g.h) };
  // Fields added since a save was written get the value a new creature or hall starts with.
  const whole = (e: Entity): Entity => ({ ...spawnEntity(e.id, e.kind, e), ...structuredClone(e) });
  const s: GameState = {
    ...base,
    ...structuredClone(rest),
    rng,
    grid,
    level,
    year,
    schedule: base.schedule,
    events: [],
    entities: rest.entities.map(whole),
    hand: (rest.hand ?? []).map(whole),
    fallen: (rest.fallen ?? []).map((f) => ({ ...f, who: whole(f.who) })),
    brews: (rest.brews ?? []).map((b) => ({ ...b, who: whole(b.who) })),
    prisoners: (rest.prisoners ?? []).map((p) => ({ ...p, who: whole(p.who) })),
    traps: rest.traps.map((t) => ({ ...t, spent: t.spent ?? false, until: t.until ?? 0 })),
    doors: rest.doors ?? [],
    // JSON has no Infinity: there are no more waves to come.
    nextWaveAt: rest.nextWaveAt ?? Infinity,
    graceUntil: rest.graceUntil ?? 0,
    late: rest.late ?? 0,
    held: rest.held ?? 0,
    book: { ...newBook(), ...structuredClone(rest.book ?? {}) },
    taskSaid: rest.taskSaid ?? [],
    lesson: rest.lesson ?? null,
    boulders: rest.boulders.map((b) => ({ ...b, hit: b.hit ?? [], pushed: b.pushed ?? [] })),
  };
  drawUp(s);
  hangDoors(s);
  for (const e of [...s.entities, ...s.hand]) if (!e.name) e.name = nameFor(s, e.kind, e.id);
  return s;
}

export const toJSON = (s: GameState): string => JSON.stringify(serialize(s));
export const fromJSON = (json: string): GameState => deserialize(JSON.parse(json) as SaveData);

/** What a save slot shows before it is opened. */
export interface SaveSummary {
  /** The hall's name, and what it is known by. */
  level: string;
  id: string;
  /** With `id`, says which hall this is: a restart or another level has another seed. */
  seed: number;
  wave: number;
  /** Null if there is no end to them. */
  waves: number | null;
  /** Sim seconds played. */
  time: number;
  /** Wall-clock milliseconds. */
  savedAt: number;
}

/** Describe a save without building its hall. Throws if it is not a save this version can open. */
export function describeSave(json: string): SaveSummary {
  const data = migrate(JSON.parse(json) as SaveData);
  const level = typeof data.level === 'string' ? levelById(data.level) : sandboxWords(data.level);
  if (!level) throw new Error(say('faults.level', { what: String(data.level) }));
  return { level: level.name, id: level.id, seed: data.state.seed, wave: data.state.wave, waves: level.schedule.endless === undefined ? level.schedule.waves.length : null, time: data.state.time, savedAt: data.savedAt };
}
