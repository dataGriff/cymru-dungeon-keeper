import { describe, expect, it } from 'vitest';
import { THE_HUNT_RETURNS } from '../../data/levels';
import { MIXED, NOTHING_MORE, ROOMS_ONLY, playOut } from '../planner';

// One level to a file, so that the three are played side by side. docs/balance.md has the longer runs.
describe('engines are worth their gold', () => {
  it('the last hall is kept more often with engines, or with more rooms, than with neither', () => {
    const seeds = Array.from({ length: 16 }, (_, i) => 500 + i * 13);
    const wins = (plan: typeof MIXED): number => seeds.filter((seed) => playOut(THE_HUNT_RETURNS, plan, seed).status === 'won').length;
    const [mixed, rooms, neither] = [wins(MIXED), wins(ROOMS_ONLY), wins(NOTHING_MORE)];
    console.log(`${THE_HUNT_RETURNS.name}: mixed ${mixed}/${seeds.length}, rooms only ${rooms}/${seeds.length}, neither ${neither}/${seeds.length}`);
    // Which of the two is better is too close to call in this many seeds: docs/balance.md.
    expect(mixed).toBeGreaterThan(neither);
    expect(rooms).toBeGreaterThan(neither);
  }, 120000);
});
