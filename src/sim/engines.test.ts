/** M10, engines worth their gold: spent frames, combinations, the bell and the false hoard. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BeastKind } from '../data/bestiary';
import { BELL, ENGINES, ENGINE_ORDER, EXPOSED, type EngineKind, HOARD, RESET_CLEAR } from '../data/engines';
import { THE_CAIRN } from '../data/levels';
import { type Entity, type Trap, distBetween } from './entities';
import { planTrap } from './engines';
import { type GameState, createGame, damage, emissary, spawn, takeEvents, trapAt, textOf } from './game';
import { Tile, setTile } from './grid';
import { tick } from './index';
import { MIXED, OPENING, ROOMS_ONLY, playOut, priceOf } from './planner';
import { fromJSON, toJSON } from './save';

const DT = 1 / 30;
const run = (s: GameState, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / DT); i++) tick(s, DT);
};

/** An empty hall with a straight corridor from the chamber to the Gate, and a wave that never comes. */
function hall(seed = 90): GameState {
  const s = createGame(seed, undefined, { name: 'x', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] });
  s.entities = [];
  s.arrivalTimer = s.payTimer = 1e6;
  for (let x = 6; x <= 22; x++) setTile(s.grid, x, 8, Tile.Floor);
  return s;
}
/** An engine already built. */
function armed(s: GameState, kind: EngineKind, x: number, y = 8): Trap {
  s.gold = s.purse = 500;
  expect(planTrap(s, x, y, kind)).toBe('planned');
  const t = trapAt(s, x, y)!;
  Object.assign(t, { built: true, progress: 1 });
  return t;
}
const put = (s: GameState, kind: BeastKind, x: number, y = 8): Entity => spawn(s, kind, { x, y });
const looks = (t: Trap): [boolean, boolean] => [t.built, t.spent];

describe('building and setting again', () => {
  it('an engine is planned for gold, built by a Coblyn, and cancelled with a refund until then', () => {
    const s = createGame(90);
    const gold = s.gold;
    expect(planTrap(s, 10, 2, 'pit')).toBe('blocked'); // rock
    expect(planTrap(s, -1, 2, 'pit')).toBe('blocked');
    expect(planTrap(s, 2, 7, 'pit')).toBe('planned');
    expect(s.gold).toBe(gold - ENGINES.pit.stats.cost);
    expect(planTrap(s, 2, 7, 'pit')).toBe('cancelled');
    expect(s.gold).toBe(gold);
    expect(planTrap(s, 2, 7, 'snare')).toBe('planned');
    run(s, 10);
    expect(looks(trapAt(s, 2, 7)!)).toEqual([true, false]);
    expect(planTrap(s, 2, 7, 'snare')).toBe('blocked');
    expect(s.log.some((l) => /finished the cold iron snare/.test(textOf(l)))).toBe(true);
    s.gold = s.purse = 5;
    expect(planTrap(s, 2, 8, 'bell')).toBe('poor');
  });

  it('a sprung engine stays as a spent frame until a Coblyn sets it again, for the fee', () => {
    const s = hall();
    const t = armed(s, 'pit', 12);
    const knight = put(s, 'knight', 13);
    run(s, 1);
    expect(looks(t)).toEqual([false, true]);
    expect(s.traps).toContain(t);
    s.entities = s.entities.filter((e) => e !== knight);
    put(s, 'coblyn', 9);
    s.gold = s.purse = 100;
    run(s, 8);
    expect(looks(t)).toEqual([true, false]);
    expect(s.gold).toBe(100 - ENGINES.pit.stats.reset);
    expect(ENGINE_ORDER.every((k) => ENGINES[k].stats.reset * 3 <= ENGINES[k].stats.cost)).toBe(true);
  });

  it('is left spent while the hall is broke or a mortal is near, and can be cleared away for nothing', () => {
    const s = hall();
    const t = armed(s, 'pit', 12);
    Object.assign(t, { built: false, spent: true, progress: 0 });
    put(s, 'coblyn', 10);
    s.gold = s.purse = ENGINES.pit.stats.reset - 1;
    run(s, 8);
    expect(looks(t)).toEqual([false, true]);
    s.gold = s.purse = 100;
    const knight = put(s, 'knight', 12 + RESET_CLEAR);
    knight.held = 1e6;
    knight.cooldown = 1e6;
    run(s, 8);
    expect(looks(t)).toEqual([false, true]);
    expect(planTrap(s, 12, 8, 'boulder')).toBe('cleared');
    expect([s.gold, trapAt(s, 12, 8)]).toEqual([100, undefined]);
  });
});

describe('pit, snare and boulder', () => {
  it('a pit hurts and slows the first mortal to step in, and none of your own', () => {
    const s = hall();
    armed(s, 'pit', 12);
    const knight = put(s, 'knight', 14);
    run(s, 2);
    expect(knight.hp).toBe(knight.maxHp - ENGINES.pit.stats.damage);
    expect(knight.slow).toBeGreaterThan(0);
    const mine = armed(s, 'pit', 7);
    const hound = put(s, 'cwn', 7);
    Object.assign(hound, { task: 'sleep', timer: 999 });
    tick(s, DT);
    expect([hound.hp, mine.built]).toEqual([hound.maxHp, true]);
  });

  it('a snare holds one mortal, does him no harm, and sends the emissary away', () => {
    const s = hall();
    armed(s, 'snare', 12);
    const knight = put(s, 'knight', 13);
    run(s, 1);
    const x = knight.x;
    run(s, 4);
    expect([knight.x, knight.hp]).toEqual([x, knight.maxHp]);
    run(s, 3);
    expect(knight.x).toBeLessThan(x);
    const f = hall();
    const t = armed(f, 'snare', 12);
    put(f, 'teg', 12).stay = 60;
    tick(f, DT);
    expect([emissary(f), t.spent]).toEqual([undefined, true]);
  });

  it('every blow is worth half as much again on a mortal who is held or slowed, and on nobody else', () => {
    const s = hall();
    const hurt = (e: Entity): number => {
      const before = e.hp;
      damage(s, e, 4);
      return before - e.hp;
    };
    const [knight, hound] = [put(s, 'knight', 14), put(s, 'cwn', 5)];
    expect(hurt(knight)).toBe(4);
    knight.held = 1;
    expect(hurt(knight)).toBe(4 * EXPOSED);
    Object.assign(knight, { held: 0, slow: 1 });
    expect(hurt(knight)).toBe(4 * EXPOSED);
    hound.slow = 1;
    expect(hurt(hound)).toBe(4);
  });

  it('a boulder rolls at the first mortal in line, hits each in its way once, and passes your own', () => {
    const s = hall();
    const t = armed(s, 'boulder', 8);
    const men = [put(s, 'knight', 13), put(s, 'knight', 14)];
    for (const m of men) m.cooldown = 999;
    const hound = put(s, 'cwn', 10);
    hound.dazed = 999; // standing in the way, and taking no part
    run(s, 0.1);
    expect([s.boulders.length, t.spent]).toEqual([1, true]);
    run(s, 1.4);
    for (const m of men) expect(m.maxHp - m.hp).toBe(ENGINES.boulder.stats.damage);
    expect(hound.hp).toBe(hound.maxHp);
    run(s, 1);
    expect(s.boulders).toHaveLength(0);
  });

  it('a boulder does not roll for a mortal around a corner', () => {
    const s = hall();
    for (let y = 8; y <= 12; y++) setTile(s.grid, 12, y, Tile.Floor);
    armed(s, 'boulder', 8);
    put(s, 'knight', 12, 12);
    tick(s, DT);
    expect(s.boulders).toHaveLength(0);
  });

  it.each([['armed', true], ['already broken', false]])('a boulder knocks everyone it hits into a pit further along that is %s', (_, built) => {
    const s = hall();
    armed(s, 'boulder', 8);
    const pit = armed(s, 'pit', 15);
    if (!built) Object.assign(pit, { built: false, spent: true, progress: 0 });
    const men = [put(s, 'knight', 12), put(s, 'knight', 13)];
    run(s, 1.5);
    for (const m of men) {
      expect(m.maxHp - m.hp).toBeGreaterThanOrEqual(ENGINES.boulder.stats.damage + ENGINES.pit.stats.damage);
      expect(m.slow).toBeGreaterThan(0);
      expect(Math.abs(m.x - 15)).toBeLessThan(0.7);
    }
    expect(looks(pit)).toEqual([false, true]);
    expect(s.log.some((l) => /puts 2 mortals in the pit/.test(textOf(l)))).toBe(true);
  });

  it('a pit that is only planned, or behind the mortal, catches nobody', () => {
    for (const [x, built] of [[15, false], [10, true]] as const) {
      const s = hall();
      armed(s, 'boulder', 8);
      const pit = armed(s, 'pit', x);
      if (!built) Object.assign(pit, { built: false, progress: 0 });
      const knight = put(s, 'knight', 13);
      run(s, 1.2);
      expect(knight.maxHp - knight.hp).toBe(ENGINES.boulder.stats.damage);
      expect(pit.spent).toBe(false);
    }
  });
});

describe('the passing bell', () => {
  it('wakes the hall and brings it running, the hungry and the angry too, and frightens whoever hears it', () => {
    const s = hall();
    const t = armed(s, 'bell', 16);
    const [sleeper, angry, far] = [put(s, 'cwn', 5), put(s, 'gwyllgi', 5, 9), put(s, 'cwn', 1, 10)];
    Object.assign(sleeper, { task: 'sleep', timer: 999, sleep: 0 });
    Object.assign(angry, { unpaid: 1, hunger: 25 });
    const [first, second] = [put(s, 'knight', 17), put(s, 'knight', 21)];
    first.held = 0;
    second.held = 1e6;
    while (!t.spent) tick(s, DT);
    expect(sleeper.task).not.toBe('sleep');
    expect(s.alarm).toMatchObject({ x: 16, y: 8 });
    for (const m of [first, second]) expect(m.morale).toBeLessThanOrEqual(100 - BELL.nerve);
    expect(distBetween(far, { x: 16, y: 8 })).toBeGreaterThan(BELL.range);
    run(s, 0.5);
    expect([sleeper.task, angry.task]).toEqual(['toBell', 'toBell']);
    expect(far.task).not.toBe('toBell');
    s.entities = s.entities.filter((e) => e !== first && e !== second);
    run(s, ENGINES.bell.stats.effect);
    expect(s.alarm).toBeNull();
    expect(sleeper.task).not.toBe('toBell');
  });
});

describe('the false hoard', () => {
  it('draws knights, lords and levies out of their way and holds them there, once each', () => {
    const s = hall();
    for (let y = 9; y <= 11; y++) setTile(s.grid, 13, y, Tile.Floor);
    const t = armed(s, 'hoard', 13, 11);
    const greedy = (['knight', 'lord', 'levy'] as const).map((k) => put(s, k, 15));
    const others = [put(s, 'priest', 15), put(s, 'relic', 15)];
    run(s, 4);
    for (const e of greedy) {
      expect(e.fooled).toBe(true);
      expect(distBetween(e, t)).toBeLessThanOrEqual(1);
    }
    for (const e of others) expect([e.fooled, e.y]).toEqual([false, 8]);
    run(s, HOARD.open + ENGINES.hoard.stats.effect);
    expect(looks(t)).toEqual([false, true]);
    // Set again in their faces, it fools none of them.
    Object.assign(t, { built: true, spent: false, progress: 1 });
    for (const e of greedy) Object.assign(e, { x: 15, y: 8, path: [], held: 0 });
    run(s, 3);
    expect([t.until, t.built]).toEqual([0, true]);
  });

  it('is not seen from further off, nor worth tunnelling to', () => {
    const s = hall();
    armed(s, 'hoard', 13, 8);
    const knight = put(s, 'knight', 13 + HOARD.range + 1);
    tick(s, DT);
    expect(knight.task).toBe('toHeart');
    const w = hall();
    setTile(w.grid, 13, 11, Tile.Floor);
    armed(w, 'hoard', 13, 11);
    const other = put(w, 'knight', 14);
    run(w, 1);
    expect(other.task).toBe('toHeart');
  });
});

describe('engines and the rest of the hall', () => {
  it('each springing is an event of its own, for the sound and the sparks', () => {
    const s = hall();
    armed(s, 'snare', 12);
    put(s, 'knight', 12);
    tick(s, DT);
    expect(takeEvents(s)).toContainEqual({ kind: 'spring', engine: 'snare', x: 12, y: 8 });
  });

  it('a hall saved with a boulder pushing mortals, a bell tolling and a hoard in hand plays on exactly the same', () => {
    const start = (): GameState => {
      const s = hall(7);
      armed(s, 'boulder', 8);
      armed(s, 'pit', 15);
      armed(s, 'bell', 17);
      armed(s, 'hoard', 16);
      put(s, 'gwyllgi', 5, 9);
      put(s, 'coblyn', 4, 10);
      for (const [k, x] of [['knight', 17], ['levy', 14], ['knight', 13]] as const) put(s, k, x);
      return s;
    };
    const strip = (s: GameState): unknown => ({ ...JSON.parse(toJSON(s)), savedAt: 0 });
    const straight = start();
    run(straight, 20);
    const first = start();
    const busy = (): boolean => (first.boulders[0]?.pushed.length ?? 0) > 0 && first.alarm !== null && first.traps.some((t) => t.until > 0);
    let ticks = 0;
    while (!busy() && ticks < 300) {
      tick(first, DT);
      ticks += 1;
    }
    expect(busy()).toBe(true);
    const second = fromJSON(toJSON(first));
    for (let i = ticks; i < 600; i++) tick(second, DT);
    expect(strip(second)).toEqual(strip(straight));
  });

  it('an older save loads, its engines armed or planned as they were', () => {
    const raw = JSON.parse(readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8')) as { state: { traps: unknown[]; boulders: unknown[] } };
    raw.state.traps = [{ id: 900, kind: 'pit', x: 2, y: 7, progress: 1, built: true }, { id: 901, kind: 'snare', x: 2, y: 9, progress: 0, built: false }];
    raw.state.boulders = [{ x: 4, y: 8, dx: 1, dy: 0, travelled: 1 }];
    const s = fromJSON(JSON.stringify(raw));
    expect(s.traps.map((t) => [t.built, t.spent, t.until])).toEqual([[true, false, 0], [false, false, 0]]);
    expect(s.alarm).toBeNull();
    run(s, 2);
  });
});

describe('the scripted planner', () => {
  it('its two plans cost the same, so that src/sim/plans compares like with like', () => {
    const after = (plan: typeof MIXED): number => priceOf([...OPENING, ...plan]) - priceOf(OPENING);
    expect([after(MIXED), after(ROOMS_ONLY)]).toEqual([220, 220]);
  });

  it('plays a level to its end and lays the engines it was asked for', () => {
    const s = playOut(THE_CAIRN, MIXED, 500);
    expect(s.status).toBe('won');
    expect(new Set(s.traps.map((t) => t.kind))).toEqual(new Set(['boulder', 'pit', 'hoard', 'bell']));
  });
});
