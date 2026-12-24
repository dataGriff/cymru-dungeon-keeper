/** M10, creatures that learn, have names, and follow the steward down. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BESTIARY, type BeastKind } from '../data/bestiary';
import { THE_CAIRN, THE_FAIR_COURT, THE_SEAM } from '../data/levels';
import { FOLLOWERS, NAMES, RANKS, SPARRING, TRAIT, TRAITS, TRAIT_RANK, XP, rankAt } from '../data/veterans';
import { AFANC_DREAD, CEFFYL_RETREAT } from './ai';
import { type Entity, attackOf, fullName, rankOf, speedOf } from './entities';
import { type GameState, createGame, damage, paintRoom, spawn, textOf } from './game';
import { Tile, setTile } from './grid';
import { lift, setDown } from './hand';
import { tick } from './index';
import { fromJSON, toJSON } from './save';
import { gainXp, readVeterans, veteransOf } from './veterans';

const DT = 1 / 30;
const run = (s: GameState, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / DT); i++) tick(s, DT);
};
const FIGHTERS = Object.keys(TRAITS) as BeastKind[];

/** An empty hall opened out to x = 14, with a wave that never comes. */
function hall(seed = 5): GameState {
  const s = createGame(seed, undefined, { ...THE_FAIR_COURT, rows: THE_CAIRN.rows, width: 24, height: 16, schedule: { name: 'x', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] } });
  s.entities = [];
  for (let y = 6; y <= 10; y++) for (let x = 6; x <= 14; x++) setTile(s.grid, x, y, Tile.Floor);
  s.arrivalTimer = s.payTimer = 1e6;
  return s;
}
const put = (s: GameState, kind: BeastKind, x: number, y: number, xp = 0): Entity => {
  const e = spawn(s, kind, { x, y });
  gainXp(s, e, xp);
  return e;
};
const xpOf = (rank: number): number => RANKS[rank]!.xp;

describe('ranks', () => {
  it('there are five, each asking and giving more than the last', () => {
    expect(RANKS).toHaveLength(5);
    for (let i = 1; i < RANKS.length; i++) {
      const [a, b] = [RANKS[i - 1]!, RANKS[i]!];
      expect([b.xp > a.xp, b.vigour > a.vigour, b.blow > a.blow]).toEqual([true, true, true]);
      expect([rankAt(b.xp - 1), rankAt(b.xp)]).toEqual([i - 1, i]);
    }
    expect(rankAt(1e9)).toBe(4);
  });

  it('a new rank adds vigour and blow, heals by what it adds, and is announced by name', () => {
    const s = hall();
    const hound = put(s, 'cwn', 5, 10);
    hound.hp = 10;
    gainXp(s, hound, xpOf(1) - 1);
    expect([hound.maxHp, attackOf(hound)]).toEqual([34, 4]);
    gainXp(s, hound, 1);
    expect([hound.maxHp, hound.hp]).toEqual([37, 13]);
    expect(attackOf(hound)).toBeCloseTo(4.4);
    expect(textOf(s.log.at(-1))).toBe(`${fullName(hound)} is Blooded now.`);
    gainXp(s, hound, 1e6);
    expect(hound.maxHp).toBe(Math.round(34 * RANKS[4]!.vigour));
  });

  it('is learned by fighting mortals, for the vigour taken and no more', () => {
    const s = hall();
    const hound = put(s, 'cwn', 10, 8);
    const levy = put(s, 'levy', 11, 8);
    levy.hp = 3; // the blow is worth four
    tick(s, DT);
    expect(s.entities).not.toContain(levy);
    expect(hound.xp).toBeCloseTo(3 * XP.blow);
  });

  it('is learned by seeing a wave out; Coblynau and mortals learn nothing', () => {
    const s = hall();
    const [hound, coblyn] = [put(s, 'cwn', 5, 10), put(s, 'coblyn', 4, 10)];
    s.waveActive = true;
    s.wave = 0;
    tick(s, DT);
    expect([hound.xp, coblyn.xp]).toEqual([XP.wave, 0]);
    const knight = put(s, 'knight', 14, 8, 500);
    expect([knight.xp, rankOf(knight)]).toEqual([0, 0]);
  });

  it('one rank brings each kind its trait', () => {
    const s = hall();
    for (const kind of FIGHTERS) {
      const e = put(s, kind, 5, 10, xpOf(TRAIT_RANK) - 1);
      expect(textOf(s.log.at(-1))).not.toContain(TRAITS[kind as keyof typeof TRAITS]);
      gainXp(s, e, 1);
      expect(textOf(s.log.at(-1))).toContain(TRAITS[kind as keyof typeof TRAITS]);
    }
  });

  it('the traits do what they say', () => {
    const s = hall();
    const veteran = xpOf(TRAIT_RANK);
    expect(speedOf(put(s, 'cwn', 5, 10, veteran))).toBeCloseTo(BESTIARY.cwn.stats.speed * TRAIT.cwn);

    for (let x = 15; x <= 18; x++) setTile(s.grid, x, 8, Tile.Floor);
    const dog = put(s, 'gwyllgi', 17, 8, veteran);
    const before = dog.hp;
    damage(s, dog, 8);
    expect(before - dog.hp).toBeCloseTo(8 * TRAIT.gwyllgi);

    const p = hall();
    p.gold = p.purse = 100;
    put(p, 'pwca', 5, 10, veteran);
    run(p, 60);
    expect(p.gold).toBe(100);

    for (const [xp, retreat, nerve] of [[0, CEFFYL_RETREAT, 100 - AFANC_DREAD], [veteran, CEFFYL_RETREAT * TRAIT.ceffyl, 100 - AFANC_DREAD * TRAIT.afanc]] as const) {
      const w = hall();
      const horse = put(w, 'ceffyl', 10, 8, xp);
      put(w, 'knight', 11, 8);
      tick(w, DT);
      expect([horse.task, horse.stay]).toEqual(['retreat', retreat]);
      const a = hall();
      put(a, 'afanc', 8, 8, xp);
      const knight = put(a, 'knight', 11, 8);
      tick(a, DT);
      expect(knight.morale).toBeCloseTo(nerve, 0);
    }
  });
});

describe('names', () => {
  it('every one of the hall has a name of its kind that no other is using; mortals and the emissary give none', () => {
    const s = hall();
    for (const kind of ['cwn', 'cwn', 'cwn', 'coblyn', 'coblyn', 'coblyn', 'pwca', 'pwca', 'gwyllgi', 'gwyllgi', 'ceffyl', 'afanc'] as const) {
      const e = put(s, kind, 5, 10);
      expect(NAMES[kind]).toContain(e.name);
    }
    const names = s.entities.map((e) => `${e.kind} ${e.name}`);
    expect(new Set(names).size).toBe(names.length);
    lift(s, s.entities[0]!);
    const held = s.hand[0]!;
    for (let i = 0; i < 10; i++) expect(put(s, 'cwn', 5, 10).name).not.toBe(held.name);
    for (const kind of ['teg', 'knight', 'levy'] as const) expect(put(s, kind, 14, 8).name).toBe('');
  });

  it('the log speaks of the fallen by name', () => {
    const s = hall();
    const hound = put(s, 'cwn', 5, 10);
    damage(s, hound, 999);
    expect(textOf(s.log.at(-1))).toBe(`The hall is quieter. ${hound.name} the Cŵn Annwn has been slain.`);
  });
});

describe('the Sparring Floor', () => {
  const floor = (n: number): GameState => {
    const s = hall();
    s.gold = s.purse = 500;
    for (let i = 0; i < n; i++) paintRoom(s, 8 + i, 10, Tile.Sparring);
    s.gold = s.purse = 200;
    return s;
  };

  it('takes an idle creature as far as the middle rank, for gold, and no further', () => {
    const s = floor(1);
    const dog = put(s, 'gwyllgi', 6, 10);
    dog.sleep = dog.hunger = -1000;
    run(s, 60);
    expect(SPARRING.upTo).toBe(2);
    expect(rankOf(dog)).toBe(SPARRING.upTo);
    const bouts = Math.ceil(xpOf(2) / SPARRING.xp);
    expect(dog.xp).toBe(bouts * SPARRING.xp);
    expect(s.gold).toBe(200 - bouts * SPARRING.cost);
    expect(dog.task).not.toBe('spar');
  });

  it('holds one creature to a tile', () => {
    const s = floor(2);
    const pack = [3, 4, 5].map((x) => put(s, 'cwn', x, 10));
    for (const e of pack) e.sleep = e.hunger = -1000;
    run(s, 6);
    const at = pack.filter((e) => e.task === 'spar').map((e) => `${e.x},${e.y}`);
    expect(at.sort()).toEqual(['8,10', '9,10']);
  });

  it('is left for a fight, for a meal, and when the gold is low or the floor is sold', () => {
    const start = (): [GameState, Entity] => {
      const s = floor(1);
      const hound = put(s, 'cwn', 7, 10);
      hound.sleep = hound.hunger = -1000;
      run(s, 2);
      expect(hound.task).toBe('spar');
      return [s, hound];
    };
    const [a, fighter] = start();
    put(a, 'knight', 12, 10);
    tick(a, DT);
    expect(fighter.task).toBe('chase');

    const [b, eater] = start();
    paintRoom(b, 5, 6, Tile.Hatchery);
    eater.hunger = 30;
    run(b, 0.1);
    expect(eater.task).toBe('toFood');

    const [c, poor] = start();
    c.gold = c.purse = SPARRING.reserve;
    run(c, SPARRING.seconds + 0.2);
    expect(poor.task).not.toBe('spar');
    expect(c.gold).toBe(SPARRING.reserve);

    const [d, evicted] = start();
    paintRoom(d, 8, 10, Tile.Sparring);
    run(d, 0.1);
    expect(evicted.task).not.toBe('spar');
  });
});

describe('from one level to the next', () => {
  it('those with a rank may come, the most experienced first, from the hall or the hand', () => {
    const s = hall();
    const [a, b, c] = [put(s, 'cwn', 3, 10, 30), put(s, 'gwyllgi', 4, 10, 200), put(s, 'pwca', 5, 10, 80)];
    put(s, 'cwn', 6, 10, 5);
    put(s, 'coblyn', 6, 10);
    lift(s, c);
    expect(veteransOf(s).map((v) => v.name)).toEqual([b.name, c.name, a.name]);
  });

  it('two at most arrive, with their names, ranks and full vigour, and come again if the hall is started over', () => {
    const from = [{ kind: 'gwyllgi', name: 'Caddug', xp: 200 }, { kind: 'cwn', name: 'Taran', xp: 80 }, { kind: 'cwn', name: 'Eira', xp: 70 }] as const;
    const s = createGame(3, undefined, THE_SEAM, from);
    const came = s.entities.filter((e) => e.kind !== 'coblyn');
    expect(FOLLOWERS).toBe(2);
    expect(came.map((e) => [e.name, e.xp])).toEqual([['Caddug', 200], ['Taran', 80]]);
    for (const e of came) expect([e.hp, e.maxHp]).toEqual([e.maxHp, Math.round(BESTIARY[e.kind].stats.hp * RANKS[rankOf(e)]!.vigour)]);
    expect(s.log.some((l) => textOf(l) === 'Caddug the Gwyllgi, Veteran, has followed you down.')).toBe(true);
    const again = createGame(4, undefined, THE_SEAM, fromJSON(toJSON(s)).brought);
    expect(again.entities.filter((e) => e.kind !== 'coblyn').map((e) => e.name)).toEqual(['Caddug', 'Taran']);
  });

  it('a list kept in the browser is read with suspicion', () => {
    const good = { kind: 'cwn', name: 'Taran', xp: 80 };
    expect(readVeterans([good, null, 3, { ...good, kind: 'knight' }, { ...good, kind: 'toString' }, { ...good, xp: 'lots' }, { ...good, xp: 1 }, { kind: 'cwn' }])).toEqual([good]);
    for (const bad of [null, undefined, 'x', {}, 7]) expect(readVeterans(bad)).toEqual([]);
  });
});

describe('saves', () => {
  it('an older save loads with everyone at the first rank, and with names', () => {
    const s = fromJSON(readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8'));
    const hall = s.entities.filter((e) => NAMES[e.kind]);
    expect(hall.length).toBeGreaterThan(0);
    for (const e of hall) expect([rankOf(e), NAMES[e.kind]!.includes(e.name)]).toEqual([0, true]);
    expect(s.brought).toEqual([]);
    run(s, 2);
  });

  it('ranks, names and a bout under way are kept, and the hall plays on exactly the same', () => {
    const start = (): GameState => {
      const s = hall(9);
      s.gold = s.purse = 200;
      paintRoom(s, 8, 10, Tile.Sparring);
      put(s, 'cwn', 5, 10, 40);
      put(s, 'gwyllgi', 6, 9, 160);
      return s;
    };
    const strip = (s: GameState): unknown => ({ ...JSON.parse(toJSON(s)), savedAt: 0 });
    const straight = start();
    run(straight, 20);
    const first = start();
    run(first, 3);
    expect(first.entities.some((e) => e.task === 'spar')).toBe(true);
    const second = fromJSON(toJSON(first));
    run(second, 17);
    expect(strip(second)).toEqual(strip(straight));
  });

  it('a creature set down keeps its rank', () => {
    const s = hall();
    const hound = put(s, 'cwn', 5, 10, 100);
    lift(s, hound);
    setDown(s, { x: 8, y: 8 });
    expect([hound.xp, hound.maxHp]).toEqual([100, 41]);
  });
});
