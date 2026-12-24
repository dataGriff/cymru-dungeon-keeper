/** M11: mortals taken alive. */
import { describe, expect, it } from 'vitest';
import type { BeastKind } from '../data/bestiary';
import { CELLS, PLANS, RANSOM } from '../data/cells';
import { CAMPAIGN, THE_CAIRN, THE_POOL } from '../data/levels';
import { bedsOf, wageBill } from './arrivals';
import { type Prisoner, decide, lockUp, prisonerAt, refusesTo } from './cells';
import { type Entity, fullName, isCreature, isHero } from './entities';
import { type GameState, createGame, damage, looseGold, nextWave, paintRoom, payWages, spawn, textOf } from './game';
import { Tile, setTile } from './grid';
import { larder } from './hatchery';
import { tick } from './index';
import { fromJSON, toJSON } from './save';
import { veteransOf } from './veterans';

const QUIET = [{ at: 1e6, gate: 0, heroes: ['knight' as const] }, { at: 2e6, gate: 0, heroes: ['levy' as const] }, { at: 3e6, gate: 0, heroes: ['lord' as const] }, { at: 4e6, gate: 0, heroes: ['relic' as const] }];

/** The Cairn's chamber with a road to the Gate, two cells in the corner, and nobody about. */
function hall(cells = 2): GameState {
  const s = createGame(31, undefined, { ...THE_CAIRN, without: [], schedule: { name: 'none', waves: QUIET } });
  for (let x = 6; x < 23; x++) setTile(s.grid, x, 8, Tile.Floor);
  s.entities = [];
  s.arrivalTimer = s.payTimer = 1e6;
  for (let i = 0; i < cells; i++) setTile(s.grid, 1 + i, 10, Tile.Cells);
  return s;
}
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < seconds * 30 && !until(); i++) tick(s, 1 / 30);
};
const jail = (s: GameState, kind: BeastKind, x = 1): Prisoner => {
  const e = spawn(s, kind, { x, y: 10 });
  s.entities.splice(s.entities.indexOf(e), 1);
  lockUp(s, e, { x, y: 10 });
  return prisonerAt(s, { x, y: 10 })!;
};
const said = (s: GameState, text: string): boolean => s.log.some((l) => textOf(l).includes(text));

describe('taking a mortal alive', () => {
  it('a beaten knight lies where he fell and a Coblyn carries him to a cell', () => {
    const s = hall();
    spawn(s, 'coblyn', { x: 3, y: 9 });
    const e = spawn(s, 'knight', { x: 8, y: 8 });
    e.carrying = 7;
    damage(s, e, 1000);
    expect([e.task, s.slain, looseGold(s)]).toEqual(['downed', 0, 37]);
    run(s, 15, () => s.prisoners.length > 0);
    expect(s.prisoners[0]).toMatchObject({ x: expect.any(Number), y: 10, plan: null, who: e });
    expect(s.entities.includes(e)).toBe(false);
    expect([s.taken, s.slain]).toEqual([1, 0]);
  });

  it('without a free cell he dies as he always did', () => {
    for (const cells of [0, 1]) {
      const s = hall(cells);
      spawn(s, 'coblyn', { x: 3, y: 9 });
      if (cells) jail(s, 'levy');
      damage(s, spawn(s, 'knight', { x: 8, y: 8 }), 1000);
      expect(s.slain).toBe(1);
    }
  });

  it('his purse is spilled once, however often he is beaten', () => {
    const s = hall();
    spawn(s, 'coblyn', { x: 3, y: 9 }).dazed = 1e6;
    const e = spawn(s, 'knight', { x: 8, y: 8 });
    damage(s, e, 1000);
    damage(s, e, 1000);
    expect([s.slain, looseGold(s)]).toEqual([1, 30]);
  });

  it('a Coblyn waits until the fighting has moved off', () => {
    const s = hall();
    const worker = spawn(s, 'coblyn', { x: 3, y: 9 });
    const e = spawn(s, 'knight', { x: 8, y: 8 });
    const other = Object.assign(spawn(s, 'knight', { x: 10, y: 8 }), { dazed: 1e6 });
    damage(s, e, 1000);
    run(s, 3);
    expect(worker.task).not.toBe('toDowned');
    s.entities.splice(s.entities.indexOf(other), 1);
    run(s, 3);
    expect(worker.task === 'toDowned' || worker.captive === e).toBe(true);
  });

  it('two beaten mortals do not wait for the same cell', () => {
    const s = hall(1);
    spawn(s, 'coblyn', { x: 3, y: 9 });
    const [a, b] = [spawn(s, 'knight', { x: 8, y: 8 }), spawn(s, 'knight', { x: 9, y: 8 })];
    damage(s, a, 1000);
    damage(s, b, 1000);
    expect([a.task, s.entities.includes(b), s.slain]).toEqual(['downed', false, 1]);
  });

  it('he dies if nobody comes for him, and nobody fights him meanwhile', () => {
    const s = hall();
    const worker = spawn(s, 'coblyn', { x: 3, y: 9 });
    worker.dazed = 1e6;
    const dog = spawn(s, 'cwn', { x: 9, y: 8 });
    const e = spawn(s, 'knight', { x: 8, y: 8 });
    damage(s, e, 1000);
    run(s, CELLS.down - 1);
    expect([e.task, dog.task === 'chase']).toEqual(['downed', false]);
    run(s, 1.5);
    expect([s.slain, s.entities.includes(e)]).toEqual([1, false]);
  });

  it('the others lose heart when he goes down, and once only', () => {
    const s = hall();
    spawn(s, 'coblyn', { x: 3, y: 9 }).dazed = 1e6;
    const [e, friend, levy] = [spawn(s, 'levy', { x: 8, y: 8 }), spawn(s, 'knight', { x: 9, y: 8 }), spawn(s, 'levy', { x: 18, y: 8 })];
    const before = friend.morale;
    damage(s, e, 1000);
    expect([friend.morale, levy.morale]).toEqual([before - 25, 0]);
    damage(s, e, 1000);
    expect(s.slain).toBe(1);
    expect(friend.morale).toBe(before - 25);
  });

  it('a raider with a name cannot be held', () => {
    const s = hall();
    spawn(s, 'coblyn', { x: 3, y: 9 });
    damage(s, spawn(s, 'gwydion', { x: 8, y: 8 }), 1000);
    expect(s.slain).toBe(1);
  });

  it('kill the Coblyn who has him, and he is loose', () => {
    const s = hall();
    const worker = spawn(s, 'coblyn', { x: 3, y: 9 });
    const e = spawn(s, 'knight', { x: 8, y: 8 });
    damage(s, e, 1000);
    run(s, 15, () => worker.captive !== null);
    expect(worker.captive).toBe(e);
    damage(s, worker, 1000);
    expect(s.entities.includes(e)).toBe(true);
    expect(e.hp).toBe(Math.round(e.maxHp / 2));
  });
});

describe('what to do with him', () => {
  it('ransom: his family pays, and he is gone', () => {
    const s = hall();
    s.gold = 0;
    s.purse = 0;
    const p = jail(s, 'knight');
    expect(decide(s, p.who.id, 'ransom')).toBe(true);
    run(s, PLANS.ransom.seconds + 0.2);
    expect(s.prisoners).toEqual([]);
    // There is no vault, so it is on the floor of the cell.
    expect(s.gold + looseGold(s)).toBe(RANSOM.knight);
  });

  it('question: the two waves after the next are known, and he is still there', () => {
    const s = hall();
    const p = jail(s, 'levy');
    decide(s, p.who.id, 'question');
    run(s, PLANS.question.seconds + 0.2);
    expect(s.known).toBe(3);
    expect(s.prisoners).toHaveLength(1);
    expect(refusesTo(s, p, 'question')).not.toBe('');
    expect(decide(s, p.who.id, 'question')).toBe(false);
  });

  it('persuade: he serves the hall, with a name, a bed, a wage and an appetite', () => {
    const s = hall();
    setTile(s.grid, 5, 6, Tile.Lair);
    const p = jail(s, 'knight');
    decide(s, p.who.id, 'persuade');
    run(s, PLANS.persuade.seconds + 0.2);
    const e = s.entities[0] as Entity;
    expect([isHero(e), isCreature(e), e.turned]).toEqual([false, true, true]);
    expect(fullName(e)).toMatch(/^\w+ the Mortal Knight$/);
    expect(bedsOf(s)).toMatchObject({ used: 1, freeDry: 0 });
    expect(wageBill(s)).toBe(CELLS.wage);
    s.gold = 50;
    payWages(s);
    expect(s.gold).toBe(50 - CELLS.wage);
    run(s, 5);
    expect(e.hunger).toBeGreaterThan(1);
    e.xp = 1000;
    expect(veteransOf(s)).toEqual([]); // he will not go down another level for anybody
  });

  it('he fights for the hall, and mortals fight him', () => {
    const s = hall();
    const mine = Object.assign(spawn(s, 'knight', { x: 8, y: 8 }), { turned: true });
    const theirs = spawn(s, 'knight', { x: 10, y: 8 });
    run(s, 6);
    expect(theirs.hp).toBeLessThan(theirs.maxHp);
    expect(mine.hp).toBeLessThan(mine.maxHp);
  });

  it('a lord and a man of God will not be talked round', () => {
    const s = hall();
    expect(decide(s, jail(s, 'lord').who.id, 'persuade')).toBe(false);
    expect(decide(s, jail(s, 'relic', 2).who.id, 'persuade')).toBe(false);
  });

  it('deciding the same thing twice calls it off', () => {
    const s = hall();
    const p = jail(s, 'knight');
    decide(s, p.who.id, 'ransom');
    decide(s, p.who.id, 'ransom');
    expect(p.plan).toBeNull();
  });

  it('four cells together do it in two thirds of the time', () => {
    const [few, many] = [hall(3), hall(4)];
    for (const s of [few, many]) decide(s, jail(s, 'knight').who.id, 'ransom');
    expect([few.prisoners[0]!.left, many.prisoners[0]!.left]).toEqual([30, 20]);
  });
});

describe('keeping him', () => {
  it('he eats an egg every so often, and starves without', () => {
    const s = hall();
    setTile(s.grid, 5, 6, Tile.Hatchery);
    jail(s, 'levy');
    run(s, CELLS.eats + 0.2);
    expect(larder(s).eggs).toBe(3);
    setTile(s.grid, 5, 6, Tile.Floor);
    run(s, CELLS.eats + 1);
    expect(said(s, 'nothing to feed')).toBe(true);
    run(s, CELLS.starves + 1);
    expect([s.prisoners.length, s.slain]).toEqual([0, 1]);
  });

  it('a mortal who passes an unguarded cell lets him out', () => {
    const s = hall();
    const p = jail(s, 'levy');
    spawn(s, 'knight', { x: 6, y: 8 });
    run(s, 12, () => s.prisoners.length === 0);
    expect(s.prisoners).toEqual([]);
    expect(s.entities.includes(p.who)).toBe(true);
    expect(s.heartHp).toBe(100); // he went there first
  });

  it('but not one that a creature is guarding', () => {
    const s = hall();
    jail(s, 'levy');
    spawn(s, 'cwn', { x: 1, y: 9 }).dazed = 1e6;
    const knight = Object.assign(spawn(s, 'priest', { x: 6, y: 8 }), { hp: 1e6, maxHp: 1e6 });
    run(s, 12, () => knight.task === 'unlock');
    expect(s.prisoners).toHaveLength(1);
  });

  it('one more knight comes for a lord with the next wave, once, and the HUD can say so', () => {
    const s = hall();
    jail(s, 'lord');
    expect(nextWave(s)).toEqual(['knight', 'knight']);
    s.time = 1e6;
    tick(s, 1 / 30);
    expect(s.pendingHeroes.length + s.entities.filter(isHero).length).toBe(2);
    expect(said(s, 'wants his lord back')).toBe(true);
    expect(nextWave(s)).toEqual(['levy']);
  });

  it('sell the cell from round him and he is out', () => {
    const s = hall();
    const p = jail(s, 'knight');
    paintRoom(s, 1, 10, Tile.Cells);
    tick(s, 1 / 30);
    expect(s.entities.includes(p.who)).toBe(true);
  });

  it('is all still so after a save', () => {
    const s = hall();
    const p = jail(s, 'knight');
    decide(s, p.who.id, 'ransom');
    run(s, 10);
    const t = fromJSON(toJSON(s));
    run(t, PLANS.ransom.seconds - 9.5);
    expect(t.prisoners).toEqual([]);
    expect(t.gold + looseGold(t)).toBeGreaterThan(s.gold);
  });
});

it('the Cells are not to be had on the first two levels', () => {
  expect(CAMPAIGN.map((l) => !l.without?.includes('cells'))).toEqual([false, false, true, true, true]);
  const at = (level: typeof THE_CAIRN): string => {
    const s = createGame(1, undefined, level);
    s.gold = 100;
    const i = s.grid.tiles.indexOf(Tile.Floor);
    return paintRoom(s, i % s.grid.w, Math.floor(i / s.grid.w), Tile.Cells);
  };
  expect([at(THE_CAIRN), at(THE_POOL)]).toEqual(['blocked', 'built']);
});
