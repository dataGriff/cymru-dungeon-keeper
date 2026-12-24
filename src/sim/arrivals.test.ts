import { describe, expect, it } from 'vitest';
import { CROWD, GUESTS, HALL, TERMS } from '../data/arrivals';
import { bedsOf, candidates, chooseArrival, portalSays, wageBill, wageOf } from './arrivals';
import { ARRIVAL_INTERVAL, countKind, createGame, damage, payWages, removeEntity, spawn, textOf } from './game';
import { ALL_DENIZENS, THE_CAIRN } from '../data/levels';
import { PORTAL_POS, type RoomTile, Tile, setTile } from './grid';
import { tick } from './index';

/** Lay `n` tiles of a room as one contiguous strip starting at (x0, y0), snaking right then down. */
function build(s: ReturnType<typeof createGame>, room: RoomTile, n: number, x0 = 6, y0 = 1): void {
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 6);
    const col = row % 2 === 0 ? i % 6 : 5 - (i % 6);
    setTile(s.grid, x0 + col, y0 + row, room);
  }
}

describe('arrival rules', () => {
  it('starts with three Coblynau and replaces them only below three', () => {
    const s = createGame(1);
    expect(countKind(s, 'coblyn')).toBe(3);
    expect(chooseArrival(s)).toBeNull();
    removeEntity(s, s.entities[0]!);
    expect(chooseArrival(s)).toBe('coblyn');
  });

  it('sends a Coblyn through the portal on the 7s check', () => {
    const s = createGame(2);
    removeEntity(s, s.entities[0]!);
    for (let t = 0; t < ARRIVAL_INTERVAL - 0.1; t += 0.1) tick(s, 0.1);
    expect(countKind(s, 'coblyn')).toBe(2);
    tick(s, 0.2);
    expect(countKind(s, 'coblyn')).toBe(3);
    const newest = s.entities.at(-1)!;
    expect({ x: newest.x, y: newest.y }).toEqual(PORTAL_POS);
    expect(textOf(s.log.at(-1))).toMatch(/Coblyn/);
  });

  it('Cŵn Annwn needs Lair ≥ 4 and Hatchery ≥ 2, three to every two tiles of Hatchery', () => {
    const s = createGame(3);
    build(s, Tile.Lair, 3);
    build(s, Tile.Hatchery, 2, 6, 5);
    expect(chooseArrival(s)).toBeNull();
    build(s, Tile.Lair, 4);
    expect(chooseArrival(s)).toBe('cwn');
    for (let i = 0; i < 3; i++) spawn(s, 'cwn', PORTAL_POS);
    expect(chooseArrival(s)).toBeNull();
  });

  it('Pwca needs Lair ≥ 2 and Treasury ≥ 2, one to every two tiles of Treasury', () => {
    const s = createGame(4, undefined, { ...THE_CAIRN, allowed: ALL_DENIZENS });
    build(s, Tile.Lair, 2);
    build(s, Tile.Treasury, 1, 6, 5);
    expect(chooseArrival(s)).toBeNull();
    build(s, Tile.Treasury, 2, 6, 5);
    expect(chooseArrival(s)).toBe('pwca');
    spawn(s, 'pwca', PORTAL_POS);
    expect(chooseArrival(s)).toBeNull();
    build(s, Tile.Treasury, 4, 6, 5);
    expect(chooseArrival(s)).toBe('pwca');
  });

  it('Afanc needs Lair ≥ 9, Treasury ≥ 4 and 300 gold, only one ever', () => {
    const s = createGame(5, undefined, { ...THE_CAIRN, allowed: ALL_DENIZENS });
    build(s, Tile.Lair, 9);
    build(s, Tile.Treasury, 4, 6, 5);
    spawn(s, 'pwca', PORTAL_POS);
    spawn(s, 'pwca', PORTAL_POS);
    spawn(s, 'gwyllgi', PORTAL_POS);
    spawn(s, 'gwyllgi', PORTAL_POS);
    s.tegCooldown = 999; // the Fair Folk would otherwise notice 300 gold
    s.gold = 299;
    expect(chooseArrival(s)).toBeNull();
    s.gold = 300;
    expect(chooseArrival(s)).toBe('afanc');
    spawn(s, 'afanc', PORTAL_POS);
    expect(chooseArrival(s)).toBeNull();
  });

  it('counts the largest contiguous region, not scattered tiles', () => {
    const s = createGame(7);
    // Four Lair tiles that touch nothing: four regions of one.
    for (const [x, y] of [
      [6, 1],
      [8, 1],
      [6, 3],
      [8, 3],
    ] as const) {
      setTile(s.grid, x, y, Tile.Lair);
    }
    build(s, Tile.Hatchery, 2, 6, 5);
    expect(chooseArrival(s)).toBeNull();
    setTile(s.grid, 7, 1, Tile.Lair);
    setTile(s.grid, 9, 1, Tile.Lair);
    expect(chooseArrival(s)).toBe('cwn');
  });

  it('checks the rules in order: a missing Coblyn comes before a hound', () => {
    const s = createGame(6);
    build(s, Tile.Lair, 4);
    build(s, Tile.Hatchery, 2, 6, 5);
    removeEntity(s, s.entities[0]!);
    expect(chooseArrival(s)).toBe('coblyn');
  });
});

describe('a hall that grows', () => {
  const ALL = { ...THE_CAIRN, allowed: ALL_DENIZENS };
  /** A hall with a good deal of everything, and gold to pay for it. */
  const great = (seed: number, lair = 18): ReturnType<typeof createGame> => {
    const s = createGame(seed, undefined, { ...ALL, schedule: { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
    build(s, Tile.Lair, lair, 6, 0);
    build(s, Tile.Treasury, 6, 12, 0);
    build(s, Tile.Hatchery, 6, 12, 2);
    build(s, Tile.Pool, 3, 12, 4);
    for (let x = 1; x < 12; x++) for (const y of [4, 5]) setTile(s.grid, x, y, Tile.Floor); // and a way to the water
    s.gold = 2000;
    s.tegCooldown = 1e6;
    return s;
  };
  const fill = (s: ReturnType<typeof createGame>): string[] => {
    const came: string[] = [];
    for (let k = chooseArrival(s); k; k = chooseArrival(s)) came.push(spawn(s, k, PORTAL_POS).kind);
    return came;
  };

  it('has as many creatures as it has beds, whatever the rooms would draw', () => {
    for (const lair of [6, 9, 12, 15]) {
      const s = great(1, lair);
      s.level = { ...s.level, allowed: ['cwn', 'pwca', 'gwyllgi'] };
      expect(fill(s)).toHaveLength(lair);
    }
  });

  it('nothing comes without a bed, and one bed brings one creature', () => {
    const s = createGame(1);
    build(s, Tile.Lair, 4);
    build(s, Tile.Hatchery, 4, 6, 5);
    fill(s);
    expect(countKind(s, 'cwn')).toBe(4);
    expect(portalSays(s)).toContain('without a bed');
    setTile(s.grid, 10, 1, Tile.Lair);
    expect(fill(s)).toEqual(['cwn']);
  });

  it('wet beasts sleep in the Pool and leave the Lair to the rest', () => {
    const s = great(2, 9);
    spawn(s, 'ceffyl', PORTAL_POS);
    expect(bedsOf(s)).toMatchObject({ used: 1, freeDry: 9, freeWet: 11, all: 12 });
    spawn(s, 'afanc', PORTAL_POS); // three beds, and the Pool has two left
    expect(bedsOf(s)).toMatchObject({ used: 4, freeDry: 8, freeWet: 8 });
  });

  it('two halls with the same rooms fill differently, and one seed fills the same way twice', () => {
    const halls = Array.from({ length: 8 }, (_, seed) => fill(great(seed, 9)).join());
    expect(new Set(halls).size).toBeGreaterThan(4);
    expect(fill(great(3, 9)).join()).toBe(halls[3]);
  });

  it('the likeliest is the one with most room left for it', () => {
    const s = great(4);
    const hounds = (): number => candidates(s).find((c) => c.kind === 'cwn')?.weight ?? 0;
    expect(hounds()).toBe(9);
    spawn(s, 'cwn', PORTAL_POS);
    expect(hounds()).toBe(8);
    setTile(s.grid, 18, 2, Tile.Hatchery);
    setTile(s.grid, 18, 3, Tile.Hatchery);
    expect(hounds()).toBe(11);
  });

  it('there is only ever one Afanc', () => {
    expect(fill(great(5)).filter((k) => k === 'afanc')).toHaveLength(1);
  });

  it('wages go up with the numbers past the sixth, for everybody', () => {
    const s = great(6);
    for (let i = 0; i < CROWD.over; i++) spawn(s, 'cwn', PORTAL_POS);
    expect([wageOf(s, s.entities.at(-1)!), wageBill(s)]).toEqual([8, 48]);
    for (let i = 0; i < 6; i++) spawn(s, 'cwn', PORTAL_POS);
    expect([wageOf(s, s.entities.at(-1)!), wageBill(s)]).toEqual([13, 156]);
    payWages(s);
    expect(s.gold).toBe(1844);
  });

  it('warns when there are fewer beds than creatures, and the newest goes if nothing is done', () => {
    const s = great(7, 4);
    for (let y = 0; y < 5; y++) for (const x of [12, 13, 14, 15, 16, 17]) setTile(s.grid, x, y, Tile.Floor);
    build(s, Tile.Hatchery, 2, 12, 2);
    const hounds = [1, 2, 3, 4, 5].map(() => spawn(s, 'cwn', PORTAL_POS));
    s.payTimer = 1e6;
    const wait = (seconds: number): void => {
      for (let t = 0; t < seconds; t += 0.1) {
        for (const e of s.entities) e.hunger = 0;
        tick(s, 0.1);
      }
    };
    wait(HALL.patience - 1);
    expect(s.log.some((l) => textOf(l).includes('no bed'))).toBe(true);
    expect(countKind(s, 'cwn')).toBe(5);
    wait(3);
    expect(s.entities.includes(hounds[4]!)).toBe(false);
    expect(countKind(s, 'cwn')).toBe(4);
    tick(s, 0.1);
    expect(s.bedless).toBe(0);
  });

  it('the Portal says what it is waiting for', () => {
    const s = createGame(8);
    expect(portalSays(s)).toBe('Cŵn Annwn wants a Lair of 4 and a Hatchery of 2');
    build(s, Tile.Lair, 6);
    build(s, Tile.Hatchery, 2, 6, 5);
    expect(portalSays(s)).toBe('next: Cŵn Annwn');
    for (let i = 0; i < 3; i++) spawn(s, 'cwn', PORTAL_POS);
    expect(portalSays(s)).toBe('Cŵn Annwn wants a larger Hatchery');
    removeEntity(s, s.entities[0]!);
    expect(portalSays(s)).toBe('a Coblyn is on its way');
  });

  it('the words on the page say the same as the numbers', () => {
    const count = ['nobody', 'One', 'Two', 'Three'];
    const tiles: Record<number, string> = { 2: 'two', 3: 'three' };
    for (const k of GUESTS) {
      const t = TERMS[k];
      for (const [room, n] of Object.entries(t.rooms)) expect(t.text.toLowerCase()).toContain(`${room} of ${n}`);
      if (t.gold) expect(t.text).toContain(`${t.gold} gold`);
      if (!t.only) expect(t.text.toLowerCase()).toContain(`${count[t.many]} to every ${tiles[t.tiles]} tiles of ${t.comesFor}`.toLowerCase());
    }
  });
});

describe('large rooms', () => {
  /** What a hound at half vigour has after one meal, or one sleep, in a room of this many tiles. */
  const after = (room: RoomTile, tiles: number, need: 'hunger' | 'sleep'): number => {
    const s = createGame(9, undefined, { ...THE_CAIRN, schedule: { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
    s.entities = [];
    s.arrivalTimer = s.payTimer = 1e6;
    for (let i = 0; i < tiles; i++) setTile(s.grid, 1 + (i % 5), 6 + Math.floor(i / 5), room);
    const e = spawn(s, 'cwn', { x: 1, y: 6 });
    e[need] = 1000;
    damage(s, e, 33);
    for (let t = 0; t < 6 && e[need] >= 1000; t += 0.05) tick(s, 0.05);
    return Math.round(e.hp);
  };

  it('a sleep in a Lair of eight, and a meal from a Hatchery of four, mend twice as much', () => {
    expect(after(Tile.Lair, 8, 'sleep') - after(Tile.Lair, 7, 'sleep')).toBe(15);
    expect(after(Tile.Hatchery, 4, 'hunger') - after(Tile.Hatchery, 3, 'hunger')).toBe(6);
  });
});
