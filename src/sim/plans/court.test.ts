import { describe, expect, it } from 'vitest';
import { THE_FAIR_COURT } from '../../data/levels';
import { MIXED, ROOMS_ONLY, playOut } from '../planner';

// One level to a file, so that the three are played side by side. docs/balance.md has the longer runs.
describe('engines are worth their gold', () => {
  it('a hall with engines keeps the level about as well, or better, than the same gold spent on rooms alone', () => {
    const seeds = Array.from({ length: 16 }, (_, i) => 500 + i * 13);
    const wins = (plan: typeof MIXED): number => seeds.filter((seed) => playOut(THE_FAIR_COURT, plan, seed).status === 'won').length;
    const [mixed, rooms] = [wins(MIXED), wins(ROOMS_ONLY)];
    console.log(`${THE_FAIR_COURT.name}: mixed ${mixed}/${seeds.length}, rooms only ${rooms}/${seeds.length}`);
    // The gap here is ten points in 240 seeds: too small to see in this many, so this only catches engines getting worse.
    expect(mixed).toBeGreaterThanOrEqual(seeds.length * 0.7);
    expect(mixed).toBeGreaterThanOrEqual(rooms - 2);
  }, 120000);
});
