import { describe, expect, it } from 'vitest';
import type { SimEvent } from '../sim/game';
import { Blows, FLASH_GAP } from './blows';

const hit = (more: Partial<Extract<SimEvent, { kind: 'hit' }>> = {}): SimEvent => ({ kind: 'hit', x: 5, y: 5, id: 2, on: 'knight', hero: true, amount: 4, by: { id: 1, kind: 'cwn', x: 4, y: 5 }, ...more });
const pair = [{ id: 1, x: 4, y: 5, hp: 20 }, { id: 2, x: 5, y: 5, hp: 20 }];

describe('the weight behind a blow', () => {
  it('throws the striker at whoever is struck, and them back, by whole pixels, and both return', () => {
    const b = new Blows();
    b.react([hit()], pair);
    b.tick(0.04);
    expect(b.offset(1).x).toBeGreaterThan(1);
    expect(b.offset(2).x).toBeGreaterThan(1);
    expect(b.offset(1).y).toBe(0);
    for (let i = 0; i < 20; i++) {
      for (const id of [1, 2]) expect(Number.isInteger(b.offset(id).x)).toBe(true);
      b.tick(0.02);
    }
    expect([b.offset(1), b.offset(2)]).toEqual([{ x: 0, y: 0 }, { x: 0, y: 0 }]);
  });

  it('moves nothing with reduced motion', () => {
    const b = new Blows();
    b.still = true;
    b.react([hit(), { kind: 'heart' }], pair);
    b.slow(1);
    for (let i = 0; i < 20; i++) {
      expect(b.tick(0.02)).toBe(0.02);
      expect([b.offset(1), b.offset(2), b.shake()]).toEqual(Array(3).fill({ x: 0, y: 0 }));
    }
  });

  it('flashes no more than three times in any second, however fast the blows', () => {
    const b = new Blows();
    const starts: Record<'heart' | 'figure', number[]> = { heart: [], figure: [] };
    const was = { heart: 0, figure: 0 };
    for (let i = 0; i < 300; i++) {
      b.react([hit(), { kind: 'heart' }], pair);
      const now = { heart: b.heartFlash(), figure: b.flashOf(2) };
      for (const k of ['heart', 'figure'] as const) if (now[k] > was[k]) starts[k].push(i / 60);
      Object.assign(was, now);
      b.tick(1 / 60);
    }
    for (const list of Object.values(starts)) {
      expect(list.length).toBeGreaterThan(5);
      for (let i = 1; i < list.length; i++) expect(list[i]! - list[i - 1]!).toBeGreaterThanOrEqual(FLASH_GAP - 1e-6);
      for (const t of list) expect(list.filter((o) => o >= t && o < t + 1).length).toBeLessThanOrEqual(3);
    }
  });

  it('gives numbers only when asked, to the struck and the mended, and not for resting', () => {
    const b = new Blows();
    b.react([hit()], pair);
    expect(b.shown()).toEqual([]);
    b.numbers = true;
    b.react([hit({ amount: 4.4 }), hit({ id: 1, hero: false, amount: 0.2 })], pair);
    b.react([], [{ ...pair[0]!, hp: 20.3 }, { ...pair[1]!, hp: 26 }]);
    expect(b.shown().map((n) => [n.text, n.kind])).toEqual([['4', 'harm'], ['1', 'hurt'], ['+6', 'heal']]);
    b.tick(2);
    expect(b.shown()).toEqual([]);
  });

  it('runs at a quarter speed for the last kill, and then as before', () => {
    const b = new Blows();
    b.slow(1);
    expect(b.tick(0.5)).toBeCloseTo(0.125);
    expect(b.tick(0.5)).toBeCloseTo(0.125);
    expect(b.tick(0.5)).toBe(0.5);
  });

  it('forgets one hall in the next', () => {
    const b = new Blows();
    b.numbers = true;
    b.react([hit(), { kind: 'heart' }], pair, { a: 1 });
    b.react([], [{ ...pair[0]!, hp: 34 }], { b: 1 });
    expect(b.shown()).toEqual([]);
    b.tick(0.03);
    expect(b.shake()).toEqual({ x: 0, y: 0 });
  });
});
