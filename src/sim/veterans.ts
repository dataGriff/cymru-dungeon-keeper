/** Experience, names and the creatures that follow the steward from one hall to the next. */
import { BESTIARY, type BeastKind } from '../data/bestiary';
import { FOLLOWERS, NAMES, RANKS, type Rank, TRAIT_RANK, XP, rankAt, traitOf, TRAITS, type FighterKind, RANK_KEYS } from '../data/veterans';
import { type Line, line } from '../lang/say';
import { type Entity, isCreature, rankOf, whoIs } from './entities';
import { type GameState, addLog, emit, spawn } from './game';
import type { Vec } from './grid';

/** What is kept of a creature between halls. */
export interface Veteran {
  kind: BeastKind;
  name: string;
  xp: number;
}

const rankLine = (rank: number): Line => line(`ranks.${RANK_KEYS[rank]!}.name`);

/** Full vigour at its present rank. */
const vigourOf = (e: Entity): number => Math.round(BESTIARY[e.kind].stats.hp * (RANKS[rankOf(e)] as Rank).vigour);

/** A creature learns something. A new rank adds vigour and heals by as much as it adds. */
export function gainXp(s: GameState, e: Entity, xp: number): void {
  if (!isCreature(e) || e.silent || xp <= 0) return;
  const before = rankOf(e);
  e.xp += xp;
  const after = rankOf(e);
  if (after === before) return;
  const more = vigourOf(e) - e.maxHp;
  e.maxHp += more;
  e.hp += more;
  emit(s, { kind: 'rank', x: e.x, y: e.y });
  const who = whoIs(e);
  const rank = rankLine(after);
  const learns = before < TRAIT_RANK && after >= TRAIT_RANK && Object.hasOwn(TRAITS, e.kind);
  addLog(s, learns ? line('log.learned', { who, rank, trait: line(`traits.${e.kind as FighterKind}`) }) : line('log.ranked', { who, rank }), { about: 'beasts', at: e });
}

/** Blows teach by what they took off, not by what was swung. */
export const learnFromBlow = (s: GameState, e: Entity, taken: number): void => gainXp(s, e, taken * XP.blow);

export function learnFromWave(s: GameState): void {
  for (const e of s.entities) gainXp(s, e, XP.wave);
}

/** Who has something to show for it, the most experienced first. */
export function veteransOf(s: GameState): Veteran[] {
  return [...s.entities, ...s.hand]
    .filter((e) => isCreature(e) && !e.turned && !e.silent && rankOf(e) >= 1)
    .sort((a, b) => b.xp - a.xp || a.id - b.id)
    .map(({ kind, name, xp }) => ({ kind, name, xp }));
}

/** Creatures from the last hall take their places in this one, whole and fed. */
export function welcome(s: GameState, veterans: readonly Veteran[], spots: readonly Vec[]): void {
  veterans.slice(0, FOLLOWERS).forEach((v, i) => {
    const e = spawn(s, v.kind, spots[i % spots.length] as Vec);
    e.name = v.name;
    e.xp = v.xp;
    e.maxHp = e.hp = vigourOf(e);
    e.hunger = e.sleep = -FED; // time to dig them a Hatchery and a Lair
    addLog(s, line('log.followed', { who: whoIs(e), rank: rankLine(rankOf(e)) }), { about: 'beasts', at: e });
  });
}
const FED = 30;

/** Read back a list of veterans that may have been written by anything. */
export function readVeterans(raw: unknown): Veteran[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((v: Partial<Veteran> | null) =>
    v && typeof v.kind === 'string' && traitOf(v.kind) !== null && typeof v.name === 'string' && typeof v.xp === 'number' && rankAt(v.xp) >= 1
      ? [{ kind: v.kind, name: v.name.slice(0, 24), xp: v.xp }]
      : [],
  );
}

/**
 * A name nobody of that kind in the hall is using, or '' for those who do
 * not give one. Chosen from the seed and the id, not the hall's dice, so
 * naming a creature changes nothing else.
 */
export function nameFor(s: Pick<GameState, 'seed' | 'entities' | 'hand'>, kind: BeastKind, id: number): string {
  const names = NAMES[kind];
  if (!names) return '';
  const from = (Math.imul(s.seed ^ (id * 7919), 2654435761) >>> 0) % names.length;
  const taken = new Set([...s.entities, ...s.hand].filter((e) => e.kind === kind && e.id !== id).map((e) => e.name));
  for (let i = 0; i < names.length; i++) {
    const name = names[(from + i) % names.length] as string;
    if (!taken.has(name)) return name;
  }
  return names[from] as string;
}
