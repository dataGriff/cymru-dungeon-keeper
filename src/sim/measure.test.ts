import { describe, expect, it } from 'vitest';
import { CAMPAIGN, THE_CAIRN } from '../data/levels';
import { heartOf, createGame } from './game';
import { Tile, setTile, tilesOf } from './grid';
import { tick } from './index';
import { STRATEGIES, STRATEGY_KEYS, measure, tableOf } from './measure';
import { createPlanner } from './planner';
import { findPath } from './path';
import { levelFromGrid } from './sandbox';

describe('the scripted steward on any map', () => {
  it('digs a way to a Gate that has none, whichever side of the Heart it is on', () => {
    // The Cairn as it is, back to front, and on its side.
    const cairn = createGame(1, undefined, THE_CAIRN).grid;
    const turned = [(x: number, y: number) => [x, y], (x: number, y: number) => [cairn.w - 1 - x, y], (x: number, y: number) => [y, x]].map((to, i) => {
      const s = createGame(1, undefined, THE_CAIRN);
      const [w, h] = i === 2 ? [cairn.h, cairn.w] : [cairn.w, cairn.h];
      s.grid = { ...s.grid, w, h, tiles: new Uint8Array(w * h), marked: new Uint8Array(w * h), bars: new Uint8Array(w * h) };
      for (let y = 0; y < cairn.h; y++)
        for (let x = 0; x < cairn.w; x++) {
          const [a, b] = to(x, y) as [number, number];
          setTile(s.grid, a, b, cairn.tiles[y * cairn.w + x] as Tile);
        }
      return levelFromGrid(s.grid, { ...THE_CAIRN, id: `turned-${i}`, schedule: { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
    });
    for (const level of turned) {
      const s = createGame(5, undefined, level);
      const [gate] = s.gates;
      expect(findPath(s.grid, gate!, heartOf(s), 'floor'), level.id).toBeNull();
      const steward = createPlanner([]);
      for (let i = 0; i < 30 * 150 && !findPath(s.grid, gate!, heartOf(s), 'floor'); i++) {
        steward(s);
        tick(s, 1 / 30);
      }
      expect(findPath(s.grid, gate!, heartOf(s), 'floor'), level.id).not.toBeNull();
      expect(tilesOf(s.grid, Tile.Lair).length, level.id).toBe(4);
    }
  });

  it('there are at least four plans, and the first does nothing after its opening', () => {
    expect(STRATEGY_KEYS.length).toBeGreaterThanOrEqual(4);
    expect(STRATEGIES.opening.then).toEqual([]);
  });

  it('measures a plan, the same way each time, and prints it as a row', () => {
    const row = measure(THE_CAIRN, 'person', [700001]);
    expect(row).toEqual(measure(THE_CAIRN, 'person', [700001]));
    expect(row.games).toBe(1);
    expect(row.quiet).toBeGreaterThan(0.2);
    expect(row.quiet).toBeLessThan(0.95);
    const table = tableOf(CAMPAIGN[0]!, [['person', row]]).split('\n');
    expect(table[0]).toBe('### The Cairn');
    expect(table).toHaveLength(5);
    expect(table[4]).toContain(`${row.wins} of 1`);
  }, 20000);
});
