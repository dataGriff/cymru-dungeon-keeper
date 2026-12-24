/** M10, what the steward does in person: the hand, the horn and the words of power. */
import { chooseArrival } from './arrivals';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AWEN, DARK, HAND, HASTE, HORN, WORD_ORDER, WORD_STATS } from '../data/steward';
import { CAMPAIGN, THE_CAIRN, THE_FAIR_COURT, validateLevel } from '../data/levels';
import { speak, wordBlock, wordWait, wordsOf } from './awen';
import { DIG_SECONDS } from './economy';
import { type Entity, distBetween, isHero } from './entities';
import { planTrap } from './engines';
import { type GameState, countKind, createGame, damage, markDig, paintRoom, payWages, spawn, trapAt, textOf } from './game';
import { Tile, isCorridor, setTile, tileAt } from './grid';
import { dropBlock, lift, liftBlock, setDown } from './hand';
import { defiesHorn, plantHorn } from './horn';
import { tick } from './index';
import { fromJSON, toJSON } from './save';
import type { BeastKind } from '../data/bestiary';

const DT = 1 / 30;
const run = (s: GameState, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / DT); i++) tick(s, DT);
};

/** An empty hall with every word: a 5x5 chamber round the Heart (1..5, 6..10) opened out to x = 14, no waves for ages. */
function hall(seed = 5): GameState {
  const s = createGame(seed, undefined, { ...THE_FAIR_COURT, rows: THE_CAIRN.rows, width: 24, height: 16, schedule: { name: 'x', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
  s.entities = [];
  for (let y = 6; y <= 10; y++) for (let x = 6; x <= 14; x++) setTile(s.grid, x, y, Tile.Floor);
  s.arrivalTimer = 1e6;
  s.payTimer = 1e6;
  return s;
}
/** One that stays where it is put and does nothing unasked. */
const put = (s: GameState, kind: BeastKind, x: number, y: number): Entity => spawn(s, kind, { x, y });

describe('the hand', () => {
  it('lifts a creature out of a fight and out of a flight', () => {
    const s = hall();
    const hound = put(s, 'cwn', 10, 8);
    const coblyn = put(s, 'coblyn', 10, 9);
    const knight = put(s, 'knight', 11, 8);
    tick(s, DT);
    expect([hound.task, coblyn.task]).toEqual(['chase', 'flee']);
    expect(lift(s, hound)).toBeNull();
    expect(lift(s, coblyn)).toBeNull();
    expect(s.entities).toEqual([knight]);
    expect(s.hand).toEqual([hound, coblyn]);
  });

  it('holds three, refuses a fourth, and never a mortal', () => {
    const s = hall();
    const [a, b, c, d] = [1, 2, 3, 4].map((x) => put(s, 'pwca', x + 1, 10)) as [Entity, Entity, Entity, Entity];
    for (const e of [a, b, c]) expect(lift(s, e)).toBeNull();
    expect(lift(s, d)).toBe('full');
    expect(HAND.size).toBe(3);
    expect(lift(s, put(s, 'levy', 12, 8))).toBe('mortal');
    expect(s.hand).toEqual([a, b, c]);
  });

  it('sets down the last lifted first, or everyone at once', () => {
    const s = hall();
    const [a, b, c] = ['cwn', 'pwca', 'coblyn'].map((k, i) => put(s, k as BeastKind, 2 + i, 10)) as [Entity, Entity, Entity];
    for (const e of [a, b, c]) lift(s, e);
    expect(setDown(s, { x: 12, y: 7 })).toBeNull();
    expect(s.hand).toEqual([a, b]);
    expect([c.x, c.y, c.px, c.py]).toEqual([12, 7, 12, 7]);
    expect(setDown(s, { x: 4, y: 7 }, true)).toBeNull();
    expect(s.hand).toEqual([]);
    expect([a.x, b.x]).toEqual([4, 4]);
    expect(setDown(s, { x: 4, y: 7 })).toBe('empty');
  });

  it('only onto floor or a room the hall can reach, more than two tiles from a mortal', () => {
    const s = hall();
    lift(s, put(s, 'cwn', 2, 10));
    put(s, 'knight', 11, 8);
    setTile(s.grid, 20, 2, Tile.Floor); // a pocket nothing leads to
    expect(dropBlock(s, { x: 9, y: 8 })).toBe('near');
    expect(dropBlock(s, { x: 8, y: 8 })).toBeNull();
    expect(dropBlock(s, { x: 20, y: 2 })).toBe('unreachable');
    for (const p of [{ x: 18, y: 3 }, { x: 3, y: 8 }, { x: 1, y: 6 }, { x: 23, y: 8 }, { x: -1, y: 8 }]) expect(dropBlock(s, p)).toBe('ground');
    paintRoom(s, 5, 10, Tile.Lair);
    expect(dropBlock(s, { x: 5, y: 10 })).toBeNull();
    expect(setDown(s, { x: 9, y: 8 })).toBe('near');
    expect(s.hand).toHaveLength(1);
  });

  it('leaves it dazed for a second, and not to be lifted again for four', () => {
    const s = hall();
    const hound = put(s, 'cwn', 2, 10);
    lift(s, hound);
    setDown(s, { x: 8, y: 8 });
    put(s, 'knight', 11, 8).held = 100;
    run(s, HAND.daze - 0.1);
    expect([hound.x, hound.y]).toEqual([8, 8]);
    run(s, 0.3);
    expect(hound.task).toBe('chase');
    expect(liftBlock(s, hound)).toBe('settling');
    run(s, HAND.settle - HAND.daze - 0.1);
    expect(liftBlock(s, hound)).toBeNull();
  });

  it('a held creature does not hunger, heal, draw pay or get hurt, and the Portal does not replace it', () => {
    const s = hall();
    const hound = put(s, 'cwn', 2, 10);
    for (let i = 0; i < 3; i++) put(s, 'coblyn', 4, 10);
    Object.assign(hound, { hp: 10, hunger: 5 });
    lift(s, hound);
    lift(s, s.entities[0]!);
    put(s, 'knight', 3, 10);
    s.gold = s.purse = 0;
    payWages(s);
    run(s, 5);
    expect(hound).toMatchObject({ hp: 10, hunger: 5, unpaid: 0 });
    expect(countKind(s, 'cwn')).toBe(1);
    expect(countKind(s, 'coblyn')).toBe(3);
    expect(chooseArrival(s)).toBeNull();
  });
});

describe('the horn', () => {
  it('stands in one place: planting it again moves it for nothing, and planting it where it is takes it up', () => {
    const s = hall();
    s.gold = s.purse = 20;
    expect(plantHorn(s, { x: 8, y: 8 })).toBe('planted');
    expect(s.gold).toBe(20 - HORN.cost);
    expect(plantHorn(s, { x: 9, y: 8 })).toBe('moved');
    expect(s.horn).toMatchObject({ x: 9, y: 8 });
    expect(s.gold).toBe(20 - HORN.cost);
    expect(plantHorn(s, { x: 18, y: 3 })).toBe('ground');
    expect(plantHorn(s, { x: 9, y: 8 })).toBe('lifted');
    expect(s.horn).toBeNull();
  });

  it('wants gold every few seconds, and stops when there is none', () => {
    const s = hall();
    s.gold = s.purse = HORN.cost * 2;
    plantHorn(s, { x: 8, y: 8 });
    run(s, HORN.seconds + 0.1);
    expect(s.gold).toBe(0);
    expect(s.horn).not.toBeNull();
    run(s, HORN.seconds);
    expect(s.horn).toBeNull();
    expect(textOf(s.log.at(-1))).toMatch(/horn stops/);
    expect(plantHorn(s, { x: 8, y: 8 })).toBe('poor');
  });

  it('gathers creatures, who hold there, fight what comes and leave the rest alone', () => {
    const s = hall();
    const hounds = [put(s, 'cwn', 2, 10), put(s, 'cwn', 4, 10)];
    plantHorn(s, { x: 6, y: 8 });
    const knight = put(s, 'knight', 12, 8);
    knight.held = 1000; // in plain sight, out of the horn's reach
    run(s, 5);
    for (const h of hounds) {
      expect(h.task).toBe('rally');
      expect(distBetween(h, s.horn!)).toBeLessThanOrEqual(HORN.gather + 0.01);
    }
    Object.assign(knight, { x: 9, y: 8 });
    run(s, 0.1);
    expect(hounds.map((h) => h.task)).toEqual(['chase', 'chase']);
  });

  it('calls a creature away from a fight', () => {
    const s = hall();
    const hound = put(s, 'cwn', 12, 8);
    put(s, 'knight', 13, 8).held = 1000;
    run(s, 0.2);
    expect(hound.task).toBe('chase');
    plantHorn(s, { x: 5, y: 8 });
    run(s, 4);
    expect(hound.task).toBe('rally');
    expect(distBetween(hound, s.horn!)).toBeLessThanOrEqual(HORN.gather + 0.01);
  });

  it('temperament: the Gwyllgi takes the corridor, the Pwca is late, the hungry and the angry do not come', () => {
    const s = hall();
    for (let x = 15; x <= 18; x++) setTile(s.grid, x, 8, Tile.Floor);
    const dog = put(s, 'gwyllgi', 10, 8);
    const pwca = put(s, 'pwca', 5, 10);
    const hungry = put(s, 'cwn', 4, 10);
    const angry = put(s, 'cwn', 4, 7);
    hungry.hunger = 30;
    angry.temper = 100;
    tick(s, DT);
    plantHorn(s, { x: 14, y: 8 });
    run(s, HORN.late - 0.5);
    expect(pwca.task).not.toBe('rally');
    expect(isCorridor(s.grid, Math.round(dog.x), Math.round(dog.y))).toBe(true);
    expect(dog.task).toBe('rally');
    expect([hungry, angry].map((e) => defiesHorn(s, e))).toEqual([true, true]);
    expect([hungry, angry].map((e) => e.task === 'rally')).toEqual([false, false]);
    run(s, 1);
    expect(pwca.task).toBe('rally');
    expect(defiesHorn(s, pwca)).toBe(false);
  });

  it('creatures cut off from it carry on as they were', () => {
    const s = hall();
    setTile(s.grid, 20, 2, Tile.Floor);
    const hound = put(s, 'cwn', 20, 2);
    plantHorn(s, { x: 8, y: 8 });
    run(s, 3);
    expect(hound.task).not.toBe('rally');
    expect([hound.x, hound.y]).toEqual([20, 2]);
  });
});

describe('awen', () => {
  it('gathers slowly, faster while mortals are in the hall, up to a cap', () => {
    const s = hall();
    s.awen = 0;
    run(s, 10);
    expect(s.awen).toBeCloseTo(AWEN.rest * 10);
    put(s, 'knight', 14, 8).held = 1000;
    run(s, 10);
    expect(s.awen).toBeCloseTo((AWEN.rest + AWEN.battle) * 10);
    s.awen = AWEN.cap - 0.01;
    run(s, 1);
    expect(s.awen).toBe(AWEN.cap);
  });

  it('every word costs its awen, rests, and spends nothing when refused', () => {
    for (const word of WORD_ORDER) {
      const s = hall();
      s.awen = AWEN.cap;
      put(s, 'cwn', 5, 10).hp = 5;
      put(s, 'coblyn', 4, 10);
      put(s, 'knight', 8, 8).held = 1000;
      const at = word === 'mend' ? { x: 5, y: 10 } : word === 'fall' ? { x: 12, y: 7 } : { x: 8, y: 8 };
      expect(speak(s, word, at)).toBeNull();
      expect(s.awen).toBe(AWEN.cap - WORD_STATS[word].cost);
      expect(speak(s, word, at)).toBe('waiting');
      run(s, WORD_STATS[word].cooldown + 0.1);
      expect(wordWait(s, word)).toBe(0);
      s.awen = WORD_STATS[word].cost - 1;
      expect(speak(s, word, at)).toBe('awen');
      expect(s.awen).toBe(WORD_STATS[word].cost - 1);
    }
  });

  it('Mend finds the worst hurt nearby, in proportion, and never a mortal', () => {
    const s = hall();
    s.awen = AWEN.cap;
    const hound = put(s, 'cwn', 5, 10);
    const beast = put(s, 'afanc', 5, 10);
    put(s, 'knight', 12, 8).hp = 1;
    expect(speak(s, 'mend', { x: 5, y: 10 })).toBe('nobody');
    hound.hp = 20;
    beast.hp = 30;
    expect(speak(s, 'mend', { x: 5, y: 10 })).toBeNull();
    expect(beast.hp).toBeCloseTo(60);
    expect(hound.hp).toBe(20);
    s.wordReady = {};
    expect(speak(s, 'mend', { x: 12, y: 8 })).toBe('nobody');
  });

  it('Dark shakes the mortals in it at once and while it lasts, and no others', () => {
    const s = hall();
    s.awen = AWEN.cap;
    const [near, far] = [put(s, 'knight', 12, 7), put(s, 'knight', 7, 7)];
    near.held = far.held = 1000;
    expect(speak(s, 'dark', { x: 3, y: 10 })).toBe('nobody');
    expect(speak(s, 'dark', { x: 12, y: 8 })).toBeNull();
    expect([near.morale, far.morale]).toEqual([100 - DARK.shock, 100]);
    run(s, DARK.seconds + 2);
    expect(near.morale).toBeCloseTo(100 - DARK.shock - DARK.drain * DARK.seconds, 0);
    expect(far.morale).toBe(100);
    expect(s.darks).toEqual([]);
  });

  it('Haste digs a tile in half the time, and wears off', () => {
    const dug = (hurry: boolean): number => {
      const s = hall();
      s.awen = AWEN.cap;
      put(s, 'coblyn', 14, 7);
      markDig(s, 15, 7, true);
      if (hurry) expect(speak(s, 'haste')).toBeNull();
      let t = 0;
      while (tileAt(s.grid, 15, 7) !== Tile.Floor && t < 10) {
        tick(s, DT);
        t += DT;
      }
      return t;
    };
    expect(dug(false)).toBeGreaterThan(DIG_SECONDS);
    expect(dug(true)).toBeCloseTo(dug(false) / HASTE.factor, 0);
    const empty = hall();
    empty.awen = AWEN.cap;
    expect(speak(empty, 'haste')).toBe('nobody');
  });

  it('Fall makes floor rock again, and is refused on anything but empty floor', () => {
    const s = hall();
    s.awen = AWEN.cap;
    s.gold = s.purse = 500;
    paintRoom(s, 7, 7, Tile.Lair);
    planTrap(s, 8, 7, 'pit');
    s.drops.push({ x: 9, y: 7, gold: 5 });
    plantHorn(s, { x: 10, y: 7 });
    put(s, 'coblyn', 11, 7);
    put(s, 'knight', 13, 7).x = 13.4; // stepping from one tile to the next: on both
    expect([7, 1, 23, 3, 18].map((x) => wordBlock(s, 'fall', { x, y: x === 1 ? 6 : x === 7 ? 7 : 8 }))).toEqual(Array(5).fill('ground'));
    expect([8, 9, 10, 11, 13, 14].map((x) => wordBlock(s, 'fall', { x, y: 7 }))).toEqual(Array(6).fill('occupied'));
    expect(trapAt(s, 8, 7)).toBeDefined();
    expect(speak(s, 'fall', { x: 12, y: 10 })).toBeNull();
    expect(tileAt(s.grid, 12, 10)).toBe(Tile.Rock);
  });

  it('after a Fall, creatures walk round it and only mortals dig through', () => {
    const s = hall();
    s.awen = AWEN.cap;
    // A corridor one tile wide between two halves.
    for (let y = 6; y <= 10; y++) if (y !== 8) setTile(s.grid, 9, y, Tile.Rock);
    const hound = put(s, 'cwn', 5, 7);
    plantHorn(s, { x: 12, y: 8 });
    run(s, 0.5);
    expect(hound.path.some((p) => p.x === 9 && p.y === 8)).toBe(true);
    expect(speak(s, 'fall', { x: 9, y: 8 })).toBeNull();
    run(s, 6);
    expect(tileAt(s.grid, 9, 8)).toBe(Tile.Rock);
    expect(hound.x).toBeLessThan(9);
    s.entities = [];
    const knight = put(s, 'knight', 13, 8);
    run(s, 12);
    expect(knight.x).toBeLessThan(9);
  });

  it('words come one or two at a time through the campaign, and none is taken back', () => {
    let known: readonly string[] = [];
    for (const level of CAMPAIGN) {
      const words = wordsOf(level);
      expect(words).toEqual(expect.arrayContaining([...known]));
      expect(words.length - known.length).toBeLessThanOrEqual(2);
      known = words;
    }
    expect(known).toEqual(WORD_ORDER);
    expect(wordsOf(CAMPAIGN[0]!)).toHaveLength(1);
    const cairn = createGame(1);
    cairn.awen = AWEN.cap;
    expect(speak(cairn, 'fall', { x: 2, y: 10 })).toBe('unknown');
    expect(validateLevel({ ...THE_CAIRN, words: ['shout' as never] })).toEqual(["unknown word 'shout'"]);
  });
});

describe('saves and determinism', () => {
  /** Use all of it, at fixed moments, in a hall with a fight in it. */
  function play(s: GameState, from: number, to: number): void {
    for (let i = from; i < to; i++) {
      if (i === 30) lift(s, s.entities.find((e) => e.kind === 'cwn')!);
      if (i === 60) plantHorn(s, { x: 6, y: 8 });
      if (i === 150) setDown(s, { x: 5, y: 7 }, true);
      if (i === 200) speak(s, 'dark', { x: 10, y: 8 });
      if (i === 220) speak(s, 'haste');
      tick(s, DT);
    }
  }
  function start(): GameState {
    const s = hall(9);
    s.awen = AWEN.cap;
    for (const [k, x] of [['cwn', 5], ['cwn', 4], ['pwca', 2], ['coblyn', 2]] as const) put(s, k, x, 10);
    for (const x of [13, 14]) put(s, 'knight', x, 8);
    return s;
  }
  const strip = (s: GameState): unknown => ({ ...JSON.parse(toJSON(s)), savedAt: 0 });

  it('a hall saved with a creature in hand, the horn up and a word resting plays on exactly the same', () => {
    const straight = start();
    play(straight, 0, 600);
    for (const at of [100, 210, 230]) {
      const first = start();
      play(first, 0, at);
      if (at === 100) expect(first.hand).toHaveLength(1);
      const second = fromJSON(toJSON(first));
      play(second, at, 600);
      expect(strip(second)).toEqual(strip(straight));
    }
    expect(straight.entities.some(isHero) || straight.slain + straight.fled > 0).toBe(true);
  });

  it('a save from before the hand and the horn loads with neither, and its creatures can be lifted', () => {
    const s = fromJSON(readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8'));
    expect(s).toMatchObject({ hand: [], horn: null, awen: AWEN.start, darks: [] });
    const mine = s.entities.find((e) => !isHero(e))!;
    expect(lift(s, mine)).toBeNull();
    expect(setDown(s, { x: 5, y: 10 }, true)).toBeNull();
    damage(s, mine, 1);
    run(s, 2);
    expect(Number.isFinite(mine.settle)).toBe(true);
  });
});
