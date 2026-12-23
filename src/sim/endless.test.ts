/** M13: waves that do not stop, and what a hall that stood up to them is worth. */
import { describe, expect, it } from 'vitest';
import { BESTIARY } from '../data/bestiary';
import { ENDLESS, SCORE, dayOfSeed, endlessSchedule, endlessTime, endlessWave, seedOfDay } from '../data/endless';
import { type Level, THE_CAIRN, validateLevel } from '../data/levels';
import { FIRST_WAVE_AT } from '../data/waves';
import { reportOn } from './book';
import { callWave } from './calling';
import { isHero } from './entities';
import { type GameState, createGame, drawUp, finalWave, slay, spawn, strikeHeart } from './game';
import { gridFromRows } from './grid';
import { tick } from './index';
import { mulberry32 } from './rng';
import { generateSandbox, levelFromGrid, parseLevel } from './sandbox';
import { describeSave, fromJSON, toJSON } from './save';
import { inFigures, scoreOf, shareText, weathered } from './score';

const DT = 1 / 30;
const SEEDS = Array.from({ length: 12 }, (_, i) => 20261200 + i);
/** Let waves come and go, with everybody who comes down struck dead. */
function weather(s: GameState, waves: number): void {
  for (let i = 0; i < 30 * 4000 && s.wave < waves + 1 && s.status === 'playing'; i++) {
    tick(s, DT);
    for (const e of [...s.entities]) if (isHero(e)) slay(s, e);
    if (s.wave === waves && !s.waveActive) return;
    if (!s.waveActive) s.nextWaveAt = Math.min(s.nextWaveAt, s.time + 1); // the quiet between them is not what is being tested
  }
}

describe('endless waves', () => {
  it('are the same for a seed, and another for another', () => {
    const list = (seed: number): string => JSON.stringify(Array.from({ length: 20 }, (_, i) => endlessWave(seed, i + 1, 2)));
    expect(list(7)).toBe(list(7));
    expect(new Set(SEEDS.map(list)).size).toBe(SEEDS.length);
  });

  it('start small, and get harder in more ways than number', () => {
    for (const seed of SEEDS) {
      const w = (n: number): ReturnType<typeof endlessWave> => endlessWave(seed, n, 2);
      expect(w(1).heroes.length).toBeLessThanOrEqual(4);
      expect(w(1).heroes.every((k) => k === 'knight' || k === 'levy')).toBe(true);
      expect(new Set(w(1).heroes).size).toBeLessThan(new Set([...w(9).heroes, ...w(10).heroes]).size);
      for (let n = 1; n <= 60; n++) {
        expect(w(n).heroes.length).toBeLessThanOrEqual(ENDLESS.crowd);
        expect(w(n).heroes.length).toBeGreaterThan(1);
        expect(w(n).gate).toBeLessThan(2);
      }
      expect(w(ENDLESS.namedFrom).heroes[0]).toBe('amaethon');
      expect([w(5).hardy, w(5).both]).toEqual([undefined, undefined]);
      expect(w(30).hardy!).toBeGreaterThan(w(12).hardy!);
      expect(w(12).both).toBe(true);
      expect(endlessWave(seed, 12, 1).both).toBeUndefined();
    }
    const gap = (n: number): number => endlessTime(n + 1) - endlessTime(n);
    expect(endlessTime(1)).toBe(FIRST_WAVE_AT);
    expect(gap(8)).toBeLessThan(gap(1));
    expect(gap(80)).toBe(ENDLESS.least);
  });

  it('do not stop, and leave the level as it was written', () => {
    const level = generateSandbox(42);
    const s = createGame(42, undefined, level);
    weather(s, 30);
    expect([s.status, s.wave]).toEqual(['playing', 30]);
    expect(finalWave(s)).toBeGreaterThan(s.wave);
    expect(level.schedule.waves).toEqual([]);
  });

  it('come through two Gates, and with more vigour, when they are due to', () => {
    const s = createGame(42, undefined, generateSandbox(42));
    s.wave = 11;
    drawUp(s);
    s.nextWaveAt = 0;
    const from = new Set<number>();
    const seen = new Set<number>();
    for (let i = 0; i < 30 * 30; i++) {
      tick(s, DT);
      for (const e of s.entities) {
        if (!isHero(e) || seen.has(e.id)) continue;
        seen.add(e.id);
        from.add(e.y);
        expect(e.maxHp).toBe(Math.round(BESTIARY[e.kind].stats.hp * s.schedule.waves[11]!.hardy!));
      }
    }
    expect(from.size).toBeGreaterThan(1);
  });

  it('go on from the same place in a save', () => {
    const s = createGame(42, undefined, generateSandbox(42));
    weather(s, 9);
    const again = fromJSON(toJSON(s));
    expect(again.schedule.waves.slice(0, 12)).toEqual(s.schedule.waves.slice(0, 12));
    for (let i = 0; i < 30 * 90; i++) {
      tick(s, DT);
      tick(again, DT);
    }
    expect(toJSON(again).replace(/"savedAt":\d+/, '')).toBe(toJSON(s).replace(/"savedAt":\d+/, ''));
    expect(describeSave(toJSON(s))).toMatchObject({ waves: null });
    expect(describeSave(toJSON(createGame(1)))).toMatchObject({ waves: 3 });
  });

  it('can follow waves of the level’s own', () => {
    const drawn = gridFromRows(THE_CAIRN.rows, 0, mulberry32(1));
    const meta = { ...THE_CAIRN, schedule: { ...THE_CAIRN.schedule, endless: 5 } };
    const s = createGame(1, undefined, parseLevel(JSON.stringify(levelFromGrid(drawn, meta))));
    expect(s.schedule.waves.slice(0, 3)).toEqual(THE_CAIRN.schedule.waves);
    expect(s.schedule.waves[3]!.at).toBeGreaterThan(THE_CAIRN.schedule.waves[2]!.at);
    expect(s.schedule.waves[3]!.heroes).toEqual(endlessWave(5, 1, 1).heroes);
  });

  it('a schedule out of a file has to make sense', () => {
    const wrong = (schedule: Level['schedule']): string[] => validateLevel({ ...THE_CAIRN, schedule });
    expect(wrong(endlessSchedule(3))).toEqual([]);
    expect(wrong(endlessSchedule(-1))).toHaveLength(1);
    expect(wrong({ name: 'x', waves: [] })).toHaveLength(1);
    expect(wrong({ name: 'x', waves: [{ at: 10, gate: 0, heroes: [] }] })).toEqual(['wave 1 has nobody in it']);
    expect(wrong({ name: 'x', waves: [{ at: 10, gate: 0, heroes: ['bard' as 'levy'] }] })).toEqual(["wave 1: unknown mortal 'bard'"]);
    expect(wrong({ name: 'x', waves: [{ at: 0, gate: 0, heroes: ['levy'] }] })).toEqual(['wave 1 needs a time']);
  });
});

describe('the score', () => {
  it('is for waves, time, and how well the hall was kept', () => {
    const s = createGame(42, undefined, generateSandbox(42));
    weather(s, 1);
    expect(scoreOf(s)!.total).toBe(SCORE.wave + Math.floor(s.time) + SCORE.clean + SCORE.whole);
    strikeHeart(s, spawn(s, 'knight', { x: 5, y: 10 }), 5);
    slay(s, spawn(s, 'cwn', { x: 5, y: 10 }));
    weather(s, 2);
    expect(scoreOf(s)!.total).toBe(2 * SCORE.wave + Math.floor(s.time) + SCORE.clean + SCORE.whole);
    weather(s, 3); // the next is judged on its own
    expect([s.book.clean, s.book.whole]).toEqual([2, 2]);
    callWave(s);
    tick(s, DT);
    expect([s.wave - weathered(s), scoreOf(createGame(1))]).toEqual([s.waveActive ? 1 : 0, null]);
  });

  it('can be told to somebody else, with the seed', () => {
    const s = createGame(20261223, undefined, generateSandbox(20261223));
    Object.assign(s, { wave: 9, waveActive: true, time: 492, status: 'lost' });
    s.book.clean = 6;
    expect(shareText(s)).toBe('Steward of Annwn · Hall of the day, 23 December 2026\n1,592 points · 8 waves · 8 min 12 s\nSeed 20261223');
    expect(reportOn(s)!.title).toBe('They did not stop.');
    expect(shareText(createGame(7, undefined, generateSandbox(7)))).toContain('Sandbox\n');
    expect([5, 1592, 1234567].map(inFigures)).toEqual(['5', '1,592', '1,234,567']);
  });

  it('the hall of the day turns over at midnight in Greenwich', () => {
    expect(seedOfDay(new Date('2026-12-23T23:59:59Z'))).toBe(20261223);
    expect(seedOfDay(new Date('2026-12-24T00:00:00Z'))).toBe(20261224);
    expect([20261223, 20261323, 20260230, 42].map(dayOfSeed)).toEqual(['23 December 2026', null, null, null]);
    expect(generateSandbox(20261223).name).toBe('The Hall of 23 December 2026');
  });
});
