/** M12: the first hall, taught by doing. */
import { describe, expect, it } from 'vitest';
import { LESSON, type LessonKey, TEACHING, WAITING } from '../data/lessons';
import { THE_CAIRN } from '../data/levels';
import { type GameState, countKind, createGame, markDig, paintRoom, vaultGold } from './game';
import { Tile, isRock, tileAt } from './grid';
import { lift, setDown } from './hand';
import { tick } from './index';
import { beginLesson, endLesson, heldBack, lessonFor, lessonKey } from './lesson';
import { fromJSON, toJSON } from './save';

const DT = 1 / 30;
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < Math.round(seconds / DT) && s.status === 'playing' && !until(); i++) tick(s, DT);
};
const taught = (seed: number): GameState => {
  const s = createGame(seed, undefined, THE_CAIRN);
  beginLesson(s);
  return s;
};
const ROOM: Partial<Record<LessonKey, Tile.Lair | Tile.Hatchery | Tile.Treasury>> = { lair: Tile.Lair, hatchery: Tile.Hatchery, treasury: Tile.Treasury };
/** Do exactly what is pointed at, and nothing else. */
function obey(s: GameState): void {
  const view = lessonFor(s);
  if (!view) return;
  if (view.key === 'dig') for (const p of view.at) markDig(s, p.x, p.y, true);
  const room = ROOM[view.key];
  if (room) for (const p of view.at) if (!isRock(tileAt(s.grid, p.x, p.y))) paintRoom(s, p.x, p.y, room);
}
const upTo = (s: GameState, key: LessonKey): void => run(s, 200, () => {
  if (lessonKey(s) === key) return true;
  obey(s);
  return false;
});

describe('the lesson', () => {
  it('goes through every step, in order, for a steward who does as it says', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = taught(seed);
      const seen: LessonKey[] = [];
      run(s, 400, () => {
        const view = lessonFor(s);
        if (view && seen.at(-1) !== view.key) seen.push(view.key);
        obey(s);
        if (view?.key === 'hand' && s.hand.length === 0) {
          const e = s.entities.find((c) => c.kind === 'cwn');
          if (e && lift(s, e) === null) setDown(s, { x: 2, y: 7 });
        }
        return s.lesson === null;
      });
      expect(seen, `seed ${seed}`).toEqual(LESSON.map((l) => l.key));
      expect(s.status, `seed ${seed}`).toBe('playing');
    }
  });

  it('points at gold and the rock before it, then at open floor side by side', () => {
    const s = taught(2);
    const way = lessonFor(s)!.at;
    expect(tileAt(s.grid, way.at(-1)!.x, way.at(-1)!.y)).toBe(Tile.Gold);
    expect(way.every((p) => isRock(tileAt(s.grid, p.x, p.y)))).toBe(true);
    markDig(s, way.at(-1)!.x, way.at(-1)!.y, true);
    tick(s, DT);
    // The seam alone is no use if there is rock before it.
    expect(lessonKey(s)).toBe(way.length > 1 ? 'dig' : 'lair');
    if (lessonKey(s) === 'dig') obey(s);
    tick(s, DT);
    expect(lessonKey(s)).toBe('lair');
    expect(lessonFor(s)!.at).toHaveLength(4);
    const [a] = lessonFor(s)!.at;
    paintRoom(s, a!.x, a!.y, Tile.Lair);
    expect(lessonFor(s)!.at).toHaveLength(3);
  });

  it('waits for the steward, however long, and keeps the first wave back until the hounds are in', () => {
    const s = taught(3);
    run(s, 300);
    expect([lessonKey(s), s.wave, heldBack(s)]).toEqual(['dig', 0, true]);
    expect(s.nextWaveAt - s.time).toBeCloseTo(TEACHING.hold, 1);
    upTo(s, 'mortal');
    expect(countKind(s, 'cwn') < TEACHING.hounds ? lessonFor(s)!.text : WAITING.hounds).toBe(WAITING.hounds);
    run(s, 120, () => s.wave === 1);
    expect(countKind(s, 'cwn')).toBeGreaterThanOrEqual(TEACHING.hounds);
    // The rest of the waves are as far behind it as they always were.
    const [first, second] = THE_CAIRN.schedule.waves;
    expect(s.nextWaveAt - s.time).toBeCloseTo(second!.at - first!.at, 0);
  });

  it('says what it is waiting for once the vault is laid', () => {
    const s = taught(4);
    upTo(s, 'treasury');
    expect(vaultGold(s)).toBe(0);
    const [p] = lessonFor(s)!.at;
    paintRoom(s, p!.x, p!.y, Tile.Treasury);
    expect(lessonFor(s)!.text).toBe(WAITING.gold);
  });

  it('passes over what has been done already', () => {
    const s = taught(5);
    for (const [x, y] of [[1, 9], [2, 9], [1, 10], [2, 10]] as const) paintRoom(s, x, y, Tile.Lair);
    const coblyn = s.entities.find((e) => e.kind === 'coblyn')!;
    expect(lift(s, coblyn)).toBeNull();
    expect(setDown(s, { x: 4, y: 7 })).toBeNull();
    obey(s);
    tick(s, DT);
    expect(lessonKey(s)).toBe('hatchery');
    expect(s.lesson!.handed).toBe(true);
  });

  it('can be dropped at once, and then the wave comes', () => {
    const s = taught(6);
    run(s, 100);
    endLesson(s);
    expect([lessonFor(s), heldBack(s)]).toEqual([null, false]);
    run(s, TEACHING.hold + 1);
    expect(s.wave).toBe(1);
  });

  it('a hall with no lesson is not touched by any of this, and one saved in the middle goes on', () => {
    const s = createGame(7, undefined, THE_CAIRN);
    run(s, 5);
    expect([s.lesson, s.held, lessonFor(s)]).toEqual([null, 0, null]);
    const a = taught(7);
    run(a, 80);
    const b = fromJSON(toJSON(a));
    expect(b.lesson).toEqual(a.lesson);
    for (const x of [a, b]) run(x, 10);
    expect([b.held, b.nextWaveAt]).toEqual([a.held, a.nextWaveAt]);
  });
});
