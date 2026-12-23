/**
 * Awen, and the words it pays for. It gathers by itself, faster while
 * mortals are in the hall, and cannot be bought.
 */
import { AWEN, DARK, HASTE, MEND_FRACTION, WORD_ORDER, WORD_STATS, type WordKind } from '../data/steward';
import type { Level } from '../data/levels';
import { type Entity, distBetween, isFair, isHero } from './entities';
import { type GameState, collapseTile, doorAt, emit, heartOf, heroCount, trapAt } from './game';
import { Tile, type Vec, inBounds, sameTile, tileAt } from './grid';

/** The words a level lets the steward speak: all of them, unless it says. */
export const wordsOf = (level: Level): readonly WordKind[] => level.words ?? WORD_ORDER;

/** Seconds until a word can be spoken again. */
export const wordWait = (s: GameState, word: WordKind): number => Math.max(0, (s.wordReady[word] ?? 0) - s.time);

export const hasted = (s: GameState): boolean => s.time < s.hasteUntil;

/** Why a word was not spoken. The last two are about the place it was spoken at. */
export type WordBlock = 'unknown' | 'waiting' | 'awen' | 'nobody' | 'occupied' | 'ground';

const mortalsNear = (s: GameState, p: Vec): Entity[] => s.entities.filter((e) => isHero(e) && distBetween(e, p) <= DARK.radius);

/** The worst hurt of the hall's own within reach of a tile. */
function worstHurt(s: GameState, p: Vec): Entity | null {
  let best: Entity | null = null;
  for (const e of s.entities) {
    if (isHero(e) || isFair(e) || e.hp >= e.maxHp || distBetween(e, p) > 1.5) continue;
    if (!best || e.hp / e.maxHp < best.hp / best.maxHp) best = e;
  }
  return best;
}

/** What stops the roof coming down on a tile. */
function fallBlock(s: GameState, p: Vec): WordBlock | null {
  if (!inBounds(s.grid, p.x, p.y) || tileAt(s.grid, p.x, p.y) !== Tile.Floor) return 'ground';
  const over = (o: Vec): boolean => Math.abs(o.x - p.x) < 1 && Math.abs(o.y - p.y) < 1;
  const taken = s.entities.some(over) || s.boulders.some(over) || s.drops.some((d) => sameTile(d, p)) || trapAt(s, p.x, p.y) || doorAt(s, p.x, p.y) || (s.horn && sameTile(s.horn, p));
  return taken ? 'occupied' : null;
}

/** Whether a word can be spoken at a tile now, and if not, why not. */
export function wordBlock(s: GameState, word: WordKind, at: Vec): WordBlock | null {
  if (!wordsOf(s.level).includes(word)) return 'unknown';
  if (wordWait(s, word) > 0) return 'waiting';
  if (s.awen < WORD_STATS[word].cost) return 'awen';
  if (word === 'mend') return worstHurt(s, at) ? null : 'nobody';
  if (word === 'dark') return mortalsNear(s, at).length > 0 ? null : 'nobody';
  if (word === 'fall') return fallBlock(s, at);
  return s.entities.some((e) => e.kind === 'coblyn') ? null : 'nobody';
}

/** Speak a word at a tile (Haste needs none). Returns why not, or null if it was spoken. */
export function speak(s: GameState, word: WordKind, at: Vec = heartOf(s)): WordBlock | null {
  const why = wordBlock(s, word, at);
  if (why || s.status !== 'playing') return why;
  s.awen -= WORD_STATS[word].cost;
  s.wordReady[word] = s.time + WORD_STATS[word].cooldown;
  let where = at;
  if (word === 'mend') {
    const e = worstHurt(s, at) as Entity;
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * MEND_FRACTION);
    where = { x: e.x, y: e.y };
  } else if (word === 'dark') {
    for (const e of mortalsNear(s, at)) e.morale = Math.max(0, e.morale - DARK.shock);
    s.darks.push({ x: at.x, y: at.y, until: s.time + DARK.seconds });
  } else if (word === 'haste') s.hasteUntil = s.time + HASTE.seconds;
  else collapseTile(s, at.x, at.y);
  emit(s, { kind: 'word', word, x: where.x, y: where.y });
  return null;
}

export function tickAwen(s: GameState, dt: number): void {
  s.awen = Math.min(AWEN.cap, s.awen + (heroCount(s) > 0 ? AWEN.battle : AWEN.rest) * dt);
  if (s.darks.length === 0) return;
  s.darks = s.darks.filter((d) => d.until > s.time);
  for (const e of s.entities) {
    if (isHero(e) && s.darks.some((d) => distBetween(e, d) <= DARK.radius)) e.morale = Math.max(0, e.morale - DARK.drain * dt);
  }
}
