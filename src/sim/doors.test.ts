/** M10, doors: hung in a gap, open to the hall, shut to mortals, and weighed against the other ways in. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BeastKind } from '../data/bestiary';
import { DOOR, DOORS, type DoorKind } from '../data/doors';
import { speak } from './awen';
import { doorWants, mendCost, planDoor, sellDoor } from './doors';
import { planTrap } from './engines';
import { type Door, type Entity, attackOf, tileOf } from './entities';
import { type GameState, createGame, doorAt, paintRoom, spawn, trapAt, textOf } from './game';
import { Tile, setTile, tileAt } from './grid';
import { tick } from './index';
import { ROCK_COST, findPath, pathCost } from './path';
import { fromJSON, toJSON } from './save';

const DT = 1 / 30;
const run = (s: GameState, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / DT); i++) tick(s, DT);
};
/** An empty hall, a corridor from the chamber (x 1..5) to the Gate along y = 8, no waves and no arrivals. */
function hall(seed = 90): GameState {
  const s = createGame(seed, undefined, { name: 'x', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] });
  s.entities = [];
  s.arrivalTimer = s.payTimer = 1e6;
  for (let y = 0; y < s.grid.h; y++) for (let x = 6; x < s.grid.w - 1; x++) setTile(s.grid, x, y, y === 8 ? Tile.Floor : Tile.Rock);
  s.gold = s.purse = 500;
  return s;
}
/** A second corridor along y = `row`, joined to the first at x = 6 and x = 20. */
function loop(s: GameState, row: number): void {
  for (let x = 7; x <= 19; x++) setTile(s.grid, x, row, Tile.Floor);
  for (let y = 8; y <= row; y++) for (const x of [7, 19]) setTile(s.grid, x, y, Tile.Floor);
}
function hung(s: GameState, kind: DoorKind, x: number, y = 8): Door {
  expect(planDoor(s, x, y, kind)).toBe('planned');
  const c = spawn(s, 'coblyn', { x: x - 1, y });
  run(s, DOORS[kind].stats.build + 1.5);
  s.entities = s.entities.filter((e) => e !== c);
  const d = doorAt(s, x, y)!;
  expect(d.built).toBe(true);
  return d;
}
const put = (s: GameState, kind: BeastKind, x: number, y = 8): Entity => spawn(s, kind, { x, y });

describe('hanging a door', () => {
  it('goes only in a one-tile gap, on bare floor, and is paid for at once', () => {
    const s = hall();
    expect(planDoor(s, 3, 9, 'oak')).toBe('gap'); // the open chamber
    expect(planDoor(s, 12, 7, 'oak')).toBe('blocked'); // rock
    expect(planDoor(s, -1, 0, 'oak')).toBe('blocked');
    expect(planDoor(s, 12, 8, 'oak')).toBe('planned');
    expect(s.gold).toBe(500 - DOORS.oak.stats.cost);
    expect(planTrap(s, 12, 8, 'pit')).toBe('blocked');
    expect(paintRoom(s, 12, 8, Tile.Lair)).toBe('blocked');
    s.level = { ...s.level, words: ['fall'] };
    s.awen = 100;
    expect(speak(s, 'fall', { x: 12, y: 8 })).toBe('occupied');
    planTrap(s, 14, 8, 'pit');
    expect(trapAt(s, 14, 8)).toBeDefined();
    expect(planDoor(s, 14, 8, 'oak')).toBe('blocked');
    expect(planDoor(s, 12, 8, 'iron')).toBe('cancelled');
    expect(s.gold).toBe(500 - 15); // the pit
    s.gold = s.purse = 5;
    expect(planDoor(s, 12, 8, 'oak')).toBe('poor');
  });

  it('knows which way its corridor runs', () => {
    const s = hall();
    for (let y = 9; y <= 12; y++) setTile(s.grid, 12, y, Tile.Floor);
    planDoor(s, 10, 8, 'oak');
    planDoor(s, 12, 11, 'oak');
    expect(s.doors.map((d) => d.across)).toEqual([true, false]);
    expect(planDoor(s, 12, 8, 'oak')).toBe('gap'); // a junction
  });

  it('is in nobody’s way until a Coblyn has hung it', () => {
    const s = hall();
    planDoor(s, 12, 8, 'iron');
    expect(pathCost(s.grid, { x: 20, y: 8 }, { x: 6, y: 8 }, 'hero')).toBe(14);
    hungBy(s);
    expect(doorAt(s, 12, 8)?.built).toBe(true);
    expect(pathCost(s.grid, { x: 13, y: 8 }, { x: 12, y: 8 }, 'hero')).toBe(1 + Math.ceil(DOORS.iron.stats.hp / DOOR.perStep));
  });
});
const hungBy = (s: GameState): void => {
  put(s, 'coblyn', 10);
  run(s, 8);
};

describe('who a door is open to', () => {
  it('the hall walks through one, and stops at one that is locked', () => {
    const s = hall();
    hung(s, 'oak', 10);
    const [from, to] = [{ x: 6, y: 8 }, { x: 14, y: 8 }];
    expect(findPath(s.grid, from, to, 'floor')).toHaveLength(8);
    expect(findPath(s.grid, from, to, 'open')).toBeNull();
    expect(planDoor(s, 10, 8, 'oak')).toBe('locked');
    expect(findPath(s.grid, from, to, 'floor')).toBeNull();
    expect(planDoor(s, 10, 8, 'iron')).toBe('unlocked'); // either door tool turns the key
    expect(findPath(s.grid, from, to, 'floor')).toHaveLength(8);
  });

  it('a creature on its way through turns back when the key is turned, and goes on when it is turned again', () => {
    const s = hall();
    hung(s, 'oak', 10);
    const hound = put(s, 'cwn', 7);
    const prey = put(s, 'knight', 12);
    prey.held = 1e6;
    run(s, 0.3);
    expect(hound.task).toBe('chase');
    planDoor(s, 10, 8, 'oak');
    run(s, 4);
    expect(hound.x).toBeLessThan(10);
    expect(hound.task).not.toBe('chase');
    expect(prey.hp).toBe(prey.maxHp);
    planDoor(s, 10, 8, 'oak');
    Object.assign(hound, { x: 8, y: 8, path: [], pathGoal: null });
    run(s, 3);
    expect(prey.hp).toBeLessThan(prey.maxHp);
  });

  it('a creature locked away from its food fights on for a while, then leaves', () => {
    const s = hall();
    for (const x of [18, 19]) setTile(s.grid, x, 8, Tile.Hatchery);
    hung(s, 'oak', 10);
    planDoor(s, 10, 8, 'oak');
    const hound = put(s, 'cwn', 4);
    hound.hunger = 20;
    run(s, 3);
    expect(s.entities).toContain(hound);
    const knight = put(s, 'knight', 6);
    run(s, 1.5);
    expect(knight.hp).toBeLessThan(knight.maxHp);
    s.entities = [hound];
    hound.hunger = 41;
    run(s, 3);
    expect(s.entities).not.toContain(hound);
    expect(s.log.some((l) => /Unfed/.test(textOf(l)))).toBe(true);
  });

  it('a boulder stops at a door, and does not see through one', () => {
    const s = hall();
    hung(s, 'oak', 12);
    planTrap(s, 9, 8, 'boulder');
    Object.assign(trapAt(s, 9, 8)!, { built: true, progress: 1 });
    put(s, 'knight', 14).held = 1e6;
    run(s, 0.5);
    expect(s.boulders).toHaveLength(0);
  });
});

describe('mortals at a door', () => {
  it('stand and break it, each blow for what he hits with, and then walk through', () => {
    const s = hall();
    const d = hung(s, 'oak', 12);
    const knight = put(s, 'knight', 14);
    run(s, 1);
    expect(tileOf(knight)).toEqual({ x: 13, y: 8 });
    expect(d.hp).toBe(DOORS.oak.stats.hp - attackOf(knight));
    run(s, 6);
    expect(doorAt(s, 12, 8)).toBeUndefined();
    expect(s.grid.bars.every((b) => b === 0)).toBe(true);
    expect(knight.x).toBeLessThan(12);
    expect(s.log.map((l) => textOf(l)).join()).toMatch(/Axes on the oak door.*The oak door is down/s);
  });

  it('one who does not fight still has a shoulder, and one whose nerve has gone breaks his way out', () => {
    const s = hall();
    const d = hung(s, 'oak', 12);
    put(s, 'relic', 13);
    run(s, 2);
    expect(d.hp).toBeLessThan(DOORS.oak.stats.hp);
    const f = hall();
    hung(f, 'oak', 12);
    put(f, 'knight', 10).morale = 0;
    run(f, 16);
    expect(f.fled).toBe(1);
  });

  // Round by the loop is ten steps further: more than an oak door is worth, and less than an iron one.
  it.each([
    ['oak', 12, 8],
    ['iron', 12, 13],
  ] as const)('weigh it against the other corridor: %s', (kind, x, row) => {
    const s = hall();
    loop(s, 13);
    hung(s, kind, x);
    const path = findPath(s.grid, { x: 20, y: 8 }, { x: 6, y: 8 }, 'hero')!;
    expect(path.some((p) => p.x === x && p.y === row)).toBe(true);
  });

  it('weigh it against the rock beside it, at what rock costs today', () => {
    const s = hall();
    const [from, to] = [{ x: 13, y: 8 }, { x: 11, y: 8 }];
    hung(s, 'iron', 12);
    expect(ROCK_COST).toBe(4);
    expect(pathCost(s.grid, from, to, 'hero')).toBe(3 * ROCK_COST + 1); // round the hinge
    const knight = put(s, 'knight', 14);
    run(s, 12);
    expect(doorAt(s, 12, 8)?.hp).toBe(DOORS.iron.stats.hp);
    expect(tileAt(s.grid, 12, 7) === Tile.Floor || tileAt(s.grid, 12, 9) === Tile.Floor).toBe(true);
    expect(knight.x).toBeLessThan(12);
  });

  it('a door that is nearly down is worth finishing', () => {
    const s = hall();
    loop(s, 14);
    const d = hung(s, 'iron', 12);
    put(s, 'knight', 13);
    d.hp = 12;
    // Its strength reaches the grid with the next blow or the next load.
    const again = fromJSON(toJSON(s));
    expect(findPath(again.grid, { x: 20, y: 8 }, { x: 6, y: 8 }, 'hero')!.some((p) => p.x === 12 && p.y === 8)).toBe(true);
  });

  it('do not break one down for a false hoard', () => {
    const s = hall();
    hung(s, 'oak', 12);
    planTrap(s, 10, 8, 'hoard');
    Object.assign(trapAt(s, 10, 8)!, { built: true, progress: 1 });
    const knight = put(s, 'knight', 13);
    tick(s, DT);
    expect(knight.task).toBe('toHeart');
  });
});

describe('mending and selling', () => {
  it('a Coblyn mends a battered door for a share of its price, from his own side if it is locked, when it is quiet', () => {
    const s = hall();
    const d = hung(s, 'iron', 12);
    planDoor(s, 12, 8, 'iron');
    d.hp = 25;
    const fee = mendCost(d);
    expect(fee).toBe(Math.ceil((DOORS.iron.stats.cost * DOOR.mend * 2) / 3));
    s.gold = fee - 1;
    expect(doorWants(s, d)).toBe(false);
    s.gold = s.purse = 100;
    const knight = put(s, 'knight', 16);
    expect(doorWants(s, d)).toBe(false);
    s.entities = s.entities.filter((e) => e !== knight);
    const coblyn = put(s, 'coblyn', 9);
    run(s, 6);
    expect([d.hp, s.gold]).toEqual([DOORS.iron.stats.hp, 100 - fee]);
    expect(coblyn.y).toBeLessThanOrEqual(10);
    expect(findPath(s.grid, tileOf(coblyn), { x: 4, y: 8 }, 'floor')).not.toBeNull();
    expect(doorWants(s, d)).toBe(false);
  });

  it('sells for half, less if it is battered, and opens the way', () => {
    const s = hall();
    const d = hung(s, 'iron', 12);
    s.gold = s.purse = 0;
    d.hp = DOORS.iron.stats.hp / 3;
    expect(sellDoor(s, 12, 8)).toBe(5);
    expect(s.gold).toBe(5);
    expect(pathCost(s.grid, { x: 13, y: 8 }, { x: 11, y: 8 }, 'hero')).toBe(2);
    expect(sellDoor(s, 12, 8)).toBeNull();
    s.gold = s.purse = 30;
    planDoor(s, 12, 8, 'iron');
    expect(sellDoor(s, 12, 8)).toBe(30); // not hung yet: all of it
  });
});

describe('doors and saves', () => {
  it('a hall saved mid-siege plays on exactly the same, and an old save has no doors', () => {
    const start = (): GameState => {
      const s = hall(7);
      hung(s, 'oak', 10);
      hung(s, 'iron', 15);
      planDoor(s, 15, 8, 'oak');
      put(s, 'coblyn', 4, 9);
      put(s, 'gwyllgi', 5, 9);
      put(s, 'knight', 18);
      put(s, 'priest', 19);
      return s;
    };
    const strip = (s: GameState): unknown => ({ ...JSON.parse(toJSON(s)), savedAt: 0 });
    const straight = start();
    run(straight, 20);
    const first = start();
    run(first, 8);
    const second = fromJSON(toJSON(first));
    expect([...second.grid.bars]).toEqual([...first.grid.bars]);
    run(second, 12);
    expect(strip(second)).toEqual(strip(straight));
    const old = fromJSON(readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8'));
    expect(old.doors).toEqual([]);
  });
});
