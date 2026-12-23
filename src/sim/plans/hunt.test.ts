import { describe, expect, it } from 'vitest';
import { THE_HUNT_RETURNS } from '../../data/levels';
import { MIXED, ROOMS_ONLY, playOut } from '../planner';

// One level to a file, so that the three are played side by side. docs/balance.md has the longer runs.
describe('engines are worth their gold', () => {
  it('rooms and engines win more often than the same gold spent on rooms alone', () => {
    const seeds = Array.from({ length: 16 }, (_, i) => 500 + i * 13);
    const wins = (plan: typeof MIXED): number => seeds.filter((seed) => playOut(THE_HUNT_RETURNS, plan, seed).status === 'won').length;
    const [mixed, rooms] = [wins(MIXED), wins(ROOMS_ONLY)];
    console.log(`${THE_HUNT_RETURNS.name}: mixed ${mixed}/${seeds.length}, rooms only ${rooms}/${seeds.length}`);
    expect(mixed).toBeGreaterThan(rooms);
  }, 120000);
});
