/** M11: the Pair Dadeni gives back the dead, without their voices. */
import { describe, expect, it } from 'vitest';
import type { BeastKind } from '../data/bestiary';
import { CAULDRON } from '../data/cauldron';
import { CAMPAIGN, THE_CAIRN, THE_HUNT_RETURNS } from '../data/levels';
import { RANKS } from '../data/veterans';
import { bedsOf, wageOf } from './arrivals';
import { cauldronBlock, tipIn } from './cauldron';
import { type Entity, rankOf } from './entities';
import { type GameState, createGame, damage, looseGold, paintRoom, spawn, takeEvents, textOf } from './game';
import { Tile, setTile, tilesOf } from './grid';
import { tick } from './index';
import { fromJSON, toJSON } from './save';
import { gainXp, veteransOf } from './veterans';

/** The Cairn's chamber with a Cauldron in the corner, a road to the Gate, and nobody coming. */
function hall(pot = true): GameState {
  const s = createGame(31, undefined, { ...THE_CAIRN, without: [], schedule: { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
  for (let x = 6; x < 23; x++) setTile(s.grid, x, 8, Tile.Floor);
  s.entities = [];
  s.arrivalTimer = s.payTimer = 1e6;
  if (pot) for (const [x, y] of [[1, 9], [2, 9], [1, 10], [2, 10]] as const) setTile(s.grid, x, y, Tile.Cauldron);
  s.awen = 100;
  return s;
}
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < seconds * 30 && !until(); i++) tick(s, 1 / 30);
};
const said = (s: GameState, text: string): boolean => s.log.some((l) => textOf(l).includes(text));
/** One back from the dead, there and then. */
const returned = (s: GameState, kind: BeastKind, x: number, y: number): Entity => Object.assign(spawn(s, kind, { x, y }), { silent: true });

describe('building it', () => {
  it('is set down whole on two tiles by two, for one price, and there is only one', () => {
    const s = hall(false);
    s.gold = 500;
    expect(paintRoom(s, 1, 9, Tile.Cauldron)).toBe('built');
    expect([tilesOf(s.grid, Tile.Cauldron).length, s.gold]).toEqual([4, 380]);
    expect(cauldronBlock(s, { x: 4, y: 9 })).toBe('one');
    expect(paintRoom(s, 4, 9, Tile.Cauldron)).toBe('blocked');
    expect(s.gold).toBe(380);
    expect(paintRoom(s, 2, 10, Tile.Cauldron)).toBe('sold'); // by any corner
    expect([tilesOf(s.grid, Tile.Cauldron).length, s.gold + looseGold(s)]).toEqual([0, 440]);
  });

  it('needs clear floor under all of it', () => {
    const s = hall(false);
    s.gold = 500;
    setTile(s.grid, 2, 10, Tile.Lair);
    expect(paintRoom(s, 1, 9, Tile.Cauldron)).toBe('blocked');
    expect(s.gold).toBe(500);
  });

  it('is not to be had before the Fair Court', () => {
    expect(CAMPAIGN.map((l) => !l.without?.includes('cauldron'))).toEqual([false, false, false, true, true]);
  });
});

describe('the dead', () => {
  it('a Coblyn carries a hound to it, and it comes back whole, at its old rank, for awen', () => {
    const s = hall();
    spawn(s, 'coblyn', { x: 3, y: 9 });
    const dog = spawn(s, 'cwn', { x: 8, y: 8 });
    gainXp(s, dog, RANKS[2]!.xp);
    const [rank, vigour] = [rankOf(dog), dog.maxHp];
    damage(s, dog, 1000);
    expect([s.entities.includes(dog), s.fallen.length, s.corpses.length]).toEqual([false, 1, 0]);
    run(s, 20, () => s.brews.length > 0);
    expect(s.brews[0]?.who).toBe(dog);
    const before = s.awen;
    run(s, CAULDRON.seconds + 0.5);
    expect(s.entities.includes(dog)).toBe(true);
    expect([rankOf(dog), dog.maxHp, dog.hp, dog.silent]).toEqual([rank, vigour, vigour, true]);
    expect(s.awen).toBeLessThan(before);
    expect(said(s, 'says nothing about it')).toBe(true);
  });

  it('without a Cauldron, or too late, the dead stay dead', () => {
    const s = hall(false);
    damage(s, spawn(s, 'cwn', { x: 8, y: 8 }), 1000);
    expect([s.fallen.length, s.corpses.length]).toEqual([0, 1]);
    const t = hall();
    damage(t, spawn(t, 'cwn', { x: 8, y: 8 }), 1000);
    run(t, CAULDRON.cold + 0.2);
    expect(t.fallen).toEqual([]);
  });

  it('it waits for awen, and takes them one at a time', () => {
    const s = hall();
    s.awen = 0;
    const worker = spawn(s, 'coblyn', { x: 1, y: 7 });
    for (const x of [8, 9]) {
      const dog = spawn(s, 'cwn', { x, y: 8 });
      s.entities.splice(s.entities.indexOf(dog), 1);
      worker.captive = dog;
      tipIn(s, worker);
    }
    tick(s, 1 / 30);
    expect(s.brews.map((b) => b.lit)).toEqual([false, false]);
    s.awen = 100;
    run(s, 5);
    expect(s.brews.map((b) => b.lit)).toEqual([true, false]);
    expect(s.brews[1]?.left).toBe(CAULDRON.seconds);
  });

  it('nobody comes back twice', () => {
    const s = hall();
    damage(s, returned(s, 'cwn', 8, 8), 1000);
    expect([s.fallen.length, s.corpses.length]).toEqual([0, 1]);
  });

  it('kill the Coblyn who is carrying it and the body is on the floor again', () => {
    const s = hall();
    const worker = spawn(s, 'coblyn', { x: 3, y: 9 });
    damage(s, spawn(s, 'cwn', { x: 8, y: 8 }), 1000);
    run(s, 15, () => worker.captive !== null);
    damage(s, worker, 1000);
    expect(s.fallen).toHaveLength(1);
  });

  it('its bed is kept once it is on the fire, and not before', () => {
    const s = hall();
    const worker = spawn(s, 'coblyn', { x: 1, y: 7 });
    const dog = spawn(s, 'cwn', { x: 8, y: 8 });
    s.entities.splice(s.entities.indexOf(dog), 1);
    worker.captive = dog;
    expect(bedsOf(s).used).toBe(0);
    tipIn(s, worker);
    tick(s, 1 / 30);
    expect(bedsOf(s).used).toBe(1);
  });

  it('survives a save, in the pot and on the floor', () => {
    const s = hall();
    const worker = spawn(s, 'coblyn', { x: 1, y: 7 });
    worker.captive = spawn(s, 'cwn', { x: 8, y: 8 });
    s.entities.splice(1, 1);
    tipIn(s, worker);
    run(s, 10);
    const t = fromJSON(toJSON(s));
    run(t, CAULDRON.seconds);
    expect(t.entities.some((e) => e.kind === 'cwn' && e.silent)).toBe(true);
  });
});

describe('the returned', () => {
  it('do not bay, learn, draw pay or follow', () => {
    const s = hall();
    const [dead, quick] = [returned(s, 'cwn', 8, 8), spawn(s, 'cwn', { x: 8, y: 8 })];
    spawn(s, 'knight', { x: 11, y: 8 });
    run(s, 3);
    const bays = takeEvents(s).filter((e) => e.kind === 'bay').map((e) => ('id' in e ? e.id : 0));
    expect([bays.includes(quick.id), bays.includes(dead.id)]).toEqual([true, false]);
    expect([dead.xp, wageOf(s, dead)]).toEqual([0, 0]);
    dead.xp = 1000;
    expect(veteransOf(s)).toEqual([]);
  });

  it('are bad company in a Lair, but not to each other', () => {
    const temper = (a: boolean, b: boolean): number => {
      const s = hall(false);
      for (const x of [3, 4]) setTile(s.grid, x, 10, Tile.Lair);
      const [one, two] = [spawn(s, 'cwn', { x: 3, y: 10 }), spawn(s, 'cwn', { x: 4, y: 10 })];
      for (const e of [one, two]) Object.assign(e, { task: 'sleep', timer: 1e6, sleep: 50 });
      one.silent = a;
      two.silent = b;
      run(s, 5);
      return one.temper;
    };
    expect(temper(false, true)).toBeGreaterThan(0);
    expect(temper(true, true)).toBe(0);
    expect(temper(false, false)).toBe(0);
  });
});

it('the last level has one to give', () => {
  expect(THE_HUNT_RETURNS.without).toBeUndefined();
});
