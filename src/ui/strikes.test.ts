import { describe, expect, it } from 'vitest';
import { BESTIARY, type BeastKind } from '../data/bestiary';
import { panOf, strikerOf, struckOf } from './strikes';

describe('what a blow sounds like', () => {
  it('depends on who strikes and on what is struck', () => {
    const kinds = Object.keys(BESTIARY) as BeastKind[];
    expect(new Set([null, ...kinds].map((k) => strikerOf(k))).size).toBe(5);
    expect(new Set(kinds.map(struckOf)).size).toBe(4);
    expect([strikerOf('cwn'), struckOf('knight')]).toEqual(['teeth', 'mail']);
    expect([strikerOf('levy'), struckOf('levy')]).toEqual(['wood', 'cloth']);
  });
  it('comes from where it is across the board', () => {
    expect(panOf(0, 24)).toBeLessThan(-0.7);
    expect(panOf(11.5, 24)).toBeCloseTo(0);
    expect(panOf(23, 24)).toBeGreaterThan(0.7);
    expect(Math.abs(panOf(99, 24))).toBeLessThanOrEqual(0.8);
  });
});
