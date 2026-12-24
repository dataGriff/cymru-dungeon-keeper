/** M11: a Hatchery that can run out. */
import { describe, expect, it } from 'vitest';
import type { BeastKind } from '../data/bestiary';
import { THE_CAIRN } from '../data/levels';
import { EGGS } from '../data/rooms';
import { HUNGER_EAT, HUNGER_LEAVE } from './ai';
import type { Entity } from './entities';
import { type GameState, createGame, paintRoom, spawn, textOf } from './game';
import { Tile, setTile } from './grid';
import { eatAt, eggsAt, larder } from './hatchery';
import { tick } from './index';
import { fromJSON, toJSON } from './save';

/** A quiet Cairn with this many Hatchery tiles in a row along y = 9. */
function hall(tiles: number): GameState {
  const s = createGame(21, undefined, { ...THE_CAIRN, schedule: { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
  s.entities = [];
  s.arrivalTimer = s.payTimer = 1e6;
  for (let i = 0; i < tiles; i++) setTile(s.grid, 1 + i, 9, Tile.Hatchery);
  return s;
}
const hungry = (s: GameState, kind: BeastKind = 'cwn', x = 1): Entity => Object.assign(spawn(s, kind, { x, y: 9 }), { hunger: HUNGER_EAT + 0.1 });
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < seconds * 30 && !until(); i++) tick(s, 1 / 30);
};
const empty = (s: GameState, tiles: number): void => {
  s.nests = Array.from({ length: tiles }, (_, i) => ({ x: 1 + i, y: 9, eggs: 0 }));
};

describe('a Hatchery', () => {
  it('starts full, and a hound eats one egg of it', () => {
    const s = hall(2);
    expect(larder(s)).toEqual({ eggs: 8, most: 8 });
    const dog = hungry(s);
    run(s, 3, () => dog.hunger < 1);
    expect(dog.hunger).toBeLessThan(1);
    expect([eggsAt(s, { x: 1, y: 9 }), larder(s).eggs]).toEqual([3, 7]);
  });

  it('lays again over time, faster in a larger room, and no more than it holds', () => {
    const after = (tiles: number): number => {
      const s = hall(tiles);
      s.nests = [{ x: 1, y: 9, eggs: 0 }];
      let t = 0;
      for (; eggsAt(s, { x: 1, y: 9 }) < 1; t += 1 / 30) tick(s, 1 / 30);
      run(s, 60);
      expect(larder(s).eggs).toBe(tiles * EGGS.tile);
      expect(s.nests).toEqual([]);
      return t;
    };
    expect(after(1)).toBeCloseTo(EGGS.seconds, 0);
    expect(after(5)).toBeCloseTo(EGGS.seconds / 1.6, 0);
  });

  it('is eaten bare by the Afanc in one sitting, if it is a small one', () => {
    const s = hall(2);
    const beast = hungry(s, 'afanc');
    run(s, 3, () => beast.hunger < 0);
    expect(larder(s).eggs).toBe(0);
    expect(beast.hunger).toBeLessThan(-50);
    expect(textOf(s.log.at(-1))).toContain('last egg');
  });

  it('a second one is left alone at that sitting', () => {
    const s = hall(2);
    for (const x of [1, 2]) setTile(s.grid, x, 6, Tile.Hatchery);
    const beast = hungry(s, 'afanc');
    run(s, 3, () => beast.hunger < 0);
    expect(larder(s).eggs).toBe(8);
  });

  it('half a meal is half a meal', () => {
    const s = hall(1);
    const beast = hungry(s, 'afanc');
    expect(eatAt(s, beast, { x: 1, y: 9 })).toBe(0.5);
    expect(eatAt(s, beast, { x: 1, y: 9 })).toBe(0);
  });

  it('when bare, creatures wait and grumble, and the steward is told with time to act', () => {
    const s = hall(1);
    const dog = hungry(s);
    // Bare for good: whatever it lays is taken away.
    let told = -1;
    for (let i = 0; s.entities.includes(dog) && i < 3000; i++) {
      empty(s, 1);
      tick(s, 1 / 30);
      if (told < 0 && s.log.some((l) => textOf(l).includes('Hatchery is bare'))) told = s.time;
    }
    expect(told).toBeGreaterThanOrEqual(0);
    expect(s.time - told).toBeGreaterThan(15);
    expect(dog.temper).toBeGreaterThan(10);
    expect(textOf(s.log.at(-1))).toContain('left for the hunt');
    expect(dog.hunger).toBeGreaterThan(HUNGER_LEAVE);
  });

  it('a creature that is waiting eats the first egg there is', () => {
    const s = hall(1);
    empty(s, 1);
    const dog = hungry(s);
    run(s, EGGS.seconds + 3, () => dog.hunger < HUNGER_EAT);
    expect(s.time).toBeGreaterThan(EGGS.seconds - 1);
    expect(dog.hunger).toBeLessThan(HUNGER_EAT);
  });

  it('it goes past a bare tile to one with something in it', () => {
    const s = hall(1);
    setTile(s.grid, 4, 6, Tile.Hatchery);
    empty(s, 1);
    const dog = hungry(s);
    run(s, 6, () => dog.hunger < 1);
    expect(eggsAt(s, { x: 4, y: 6 })).toBe(EGGS.tile - 1);
  });

  it('is saved as it is, and selling a tile takes its eggs with it', () => {
    const s = hall(2);
    s.nests = [{ x: 1, y: 9, eggs: 1.5 }];
    const t = fromJSON(toJSON(s));
    expect(larder(t).eggs).toBe(5);
    paintRoom(t, 1, 9, Tile.Hatchery);
    tick(t, 1 / 30);
    expect([larder(t).most, t.nests.length]).toEqual([4, 0]);
  });
});
