import { describe, expect, it } from 'vitest';
import { THE_CAIRN } from '../../data/levels';
import { MIXED, ROOMS_ONLY, playOut } from '../planner';

// One level to a file, so that the three are played side by side. docs/balance.md has the longer runs.
describe('engines are worth their gold', () => {
  it('a hall with engines keeps the level at least as well as the same gold spent on rooms alone', () => {
    const seeds = Array.from({ length: 24 }, (_, i) => 500 + i * 13);
    const wins = (plan: typeof MIXED): number => seeds.filter((seed) => playOut(THE_CAIRN, plan, seed).status === 'won').length;
    const [mixed, rooms] = [wins(MIXED), wins(ROOMS_ONLY)];
    console.log(`${THE_CAIRN.name}: mixed ${mixed}/${seeds.length}, rooms only ${rooms}/${seeds.length}`);
    expect(mixed).toBeGreaterThanOrEqual(seeds.length * 0.9);
    expect(mixed).toBeGreaterThanOrEqual(rooms);
  }, 120000);
});
