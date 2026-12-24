/** M10, mortals with business of their own: the tomb-robber, the sapper and the harper. */
import { describe, expect, it } from 'vitest';
import { type BeastKind, HARPER, HERO_DROP, ROBBER } from '../data/bestiary';
import { ENGINES } from '../data/engines';
import { CAMPAIGN } from '../data/levels';
import { HERO_AFTER } from '../data/waves';
import { planDoor } from './doors';
import { planTrap } from './engines';
import { type Entity, spawnEntity } from './entities';
import { type GameState, createGame, damage, dropGold, heartOf, looseGold, spawn, vaultGold, textOf } from './game';
import { Tile, setTile, tileAt } from './grid';
import { pathCost } from './path';
import { tick } from './index';

/** The Cairn with a corridor dug along row 8 to the Gate, nobody in it, and no waves. */
function hall(): GameState {
  const s = createGame(3, undefined, { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] });
  for (let y = 0; y < s.grid.h; y++) for (let x = 0; x < s.grid.w; x++) if (tileAt(s.grid, x, y) === Tile.Gold) setTile(s.grid, x, y, Tile.Rock);
  for (let x = 6; x < 23; x++) setTile(s.grid, x, 8, Tile.Floor);
  s.entities = [];
  s.arrivalTimer = 1e6;
  s.payTimer = 1e6;
  return s;
}
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < seconds * 30 && !until(); i++) tick(s, 1 / 30);
};
const put = (s: GameState, kind: BeastKind, x: number, y: number, more: Partial<Entity> = {}): Entity => {
  const e = Object.assign(spawnEntity(s.nextId++, kind, { x, y }), more);
  s.entities.push(e);
  return e;
};
/** A Treasury of two tiles at the foot of the corridor, with this much in it. */
const bank = (s: GameState, gold: number): void => {
  setTile(s.grid, 7, 8, Tile.Treasury);
  setTile(s.grid, 8, 8, Tile.Treasury);
  s.purse = 10;
  s.gold = 10 + gold;
};

describe('the tomb-robber', () => {
  it('goes to the vault, takes a sackful and leaves by the Gate, and never touches the Heart', () => {
    const s = hall();
    bank(s, 90);
    const e = put(s, 'robber', 21, 8);
    run(s, 40, () => !s.entities.includes(e));
    expect(s.fled).toBe(1);
    expect(vaultGold(s)).toBe(90 - ROBBER.sack);
    expect(s.heartHp).toBe(100);
    expect(s.log.some((l) => textOf(l).includes(`with ${ROBBER.sack} of your gold`))).toBe(true);
  });

  it('takes what there is, and not the purse', () => {
    const s = hall();
    bank(s, 25);
    const e = put(s, 'robber', 12, 8);
    run(s, 20, () => e.task === 'escape');
    expect([e.carrying, s.gold]).toEqual([25, 10]);
  });

  it('gives it all back when he is killed', () => {
    const s = hall();
    bank(s, 90);
    const e = put(s, 'robber', 12, 8);
    run(s, 20, () => e.task === 'escape');
    damage(s, e, 1000);
    expect(looseGold(s)).toBe(ROBBER.sack + HERO_DROP.robber);
  });

  it('does not stop to fight on the way', () => {
    const s = hall();
    bank(s, 90);
    const e = put(s, 'robber', 14, 8, { hp: 1000, maxHp: 1000 });
    const dog = put(s, 'cwn', 11, 8);
    run(s, 20, () => e.task === 'escape');
    expect(e.carrying).toBe(ROBBER.sack);
    expect(dog.hp).toBe(dog.maxHp);
  });

  it('is content with loose gold if it fills the sack, and with nothing to steal goes for the Heart', () => {
    const s = hall();
    dropGold(s, { x: 12, y: 8 }, 70);
    const e = put(s, 'robber', 14, 8);
    run(s, 10, () => e.task === 'escape');
    expect(e.task).toBe('escape');
    const t = hall();
    put(t, 'robber', 8, 8);
    run(t, 15);
    expect(t.heartHp).toBeLessThan(100);
  });
});

describe('the sapper', () => {
  it('finds rock no dearer than floor, where a knight finds it four times the price', () => {
    const s = hall();
    const [a, b] = [{ x: 20, y: 2 }, { x: 10, y: 2 }];
    expect(pathCost(s.grid, a, b, 'sapper')).toBe(10);
    expect(pathCost(s.grid, a, b, 'hero')).toBeGreaterThan(20);
  });

  it('goes through rock at the speed he walks', () => {
    const s = hall();
    const e = put(s, 'sapper', 20, 2);
    setTile(s.grid, 20, 2, Tile.Floor);
    run(s, 4);
    // Six tiles of rock in four seconds; a knight does two in that time.
    expect(20 - e.x + (e.y - 2)).toBeGreaterThan(5.5);
  });

  it('takes an engine to pieces without setting it off, and it can be set again', () => {
    const s = hall();
    expect(planTrap(s, 12, 8, 'pit')).toBe('planned');
    const pit = s.traps[0]!;
    pit.built = true;
    const e = put(s, 'sapper', 16, 8);
    run(s, 10, () => pit.spent);
    expect(pit).toMatchObject({ spent: true, built: false });
    expect([e.slow, e.hp]).toEqual([0, e.maxHp]);
    s.gold = 50;
    put(s, 'coblyn', 5, 8);
    s.entities.splice(s.entities.indexOf(e), 1);
    run(s, 20, () => pit.built);
    expect(pit.built).toBe(true);
    expect(s.gold).toBe(50 - ENGINES.pit.stats.reset);
  });

  it('breaks a door faster than anyone', () => {
    const time = (kind: BeastKind): number => {
      const s = hall();
      planDoor(s, 12, 8, 'iron');
      s.doors[0]!.built = true;
      s.doors[0]!.hp = 75;
      put(s, kind, 13, 8, { path: [] });
      // The knight is given no other way to go.
      if (kind === 'knight') s.entities[0]!.path = [{ x: 12, y: 8 }];
      let t = 0;
      while (s.doors.length > 0 && t < 60) {
        if (kind === 'knight') Object.assign(s.entities[0]!, { path: [{ x: 12, y: 8 }], task: 'toHeart', repath: 1, pathGoal: heartOf(s), pathVersion: s.mapVersion });
        tick(s, 1 / 30);
        t += 1 / 30;
      }
      return t;
    };
    expect(time('sapper')).toBeLessThan(6);
    expect(time('knight')).toBeGreaterThan(9);
  });
});

describe('the harper', () => {
  it('holds the nerve of those near him, and brings back one who has lost it', () => {
    const s = hall();
    const near = put(s, 'levy', 14, 8, { morale: 0 });
    const far = put(s, 'levy', 21, 8, { morale: 0 });
    put(s, 'harper', 15, 8);
    tick(s, 1 / 30);
    expect([near.morale, far.morale]).toEqual([HARPER.nerve, 0]);
    expect([near.task, far.task]).toEqual(['toHeart', 'flee']);
  });

  it('cannot hold anybody once the Hunt is home', () => {
    const s = hall();
    s.hunt = true;
    const near = put(s, 'levy', 14, 8, { morale: 0 });
    put(s, 'harper', 15, 8);
    tick(s, 1 / 30);
    expect(near.task).toBe('flee');
  });

  it('sends tired creatures to sleep and leaves rested ones alone; a blow wakes a sleeper for good', () => {
    const s = hall();
    put(s, 'harper', 15, 8, { held: 1e6 });
    put(s, 'knight', 16, 8, { held: 1e6 });
    const tired = put(s, 'cwn', 12, 8, { sleep: HARPER.tired + 1 });
    const fresh = put(s, 'cwn', 12, 8);
    run(s, 0.2);
    expect(tired.task).toBe('lulled');
    expect(fresh.task).toBe('chase');
    damage(s, tired, 1);
    run(s, 0.2);
    expect(tired.task).toBe('chase');
  });

  it('lets a sleeper up after a few seconds, rested', () => {
    const s = hall();
    put(s, 'harper', 15, 8, { held: 1e6, hp: 1e6 });
    put(s, 'relic', 21, 8, { held: 1e6 });
    const dog = put(s, 'cwn', 12, 8, { sleep: HARPER.tired + 1 });
    run(s, HARPER.seconds + 0.5);
    expect(dog.task).toBe('chase');
  });

  it('keeps behind the others, and goes home when there are none', () => {
    const s = hall();
    const knight = put(s, 'knight', 18, 8);
    const e = put(s, 'harper', 20, 8);
    run(s, 4);
    expect(e.x).toBeGreaterThan(knight.x + 1);
    s.entities = [e];
    run(s, 15);
    expect(s.entities).toEqual([]);
    expect(s.fled).toBe(1);
  });
});

describe('the reliquary bearer at the Heart', () => {
  it('prays for fifteen seconds, which costs the Heart fifteen, and goes home, so the hall is never stuck with him', () => {
    const s = hall();
    const e = put(s, 'relic', 7, 8);
    put(s, 'cwn', 2, 7);
    run(s, 60, () => !s.entities.includes(e));
    expect(s.entities.includes(e)).toBe(false);
    expect(s.heartHp).toBe(85);
    expect(s.fled).toBe(1);
  });
});

describe('on the page', () => {
  it('each is met first in a level of its own, before the last', () => {
    const first = (kind: string): number => CAMPAIGN.findIndex((l) => l.schedule.waves.some((w) => w.heroes.some((h) => h === kind)));
    expect([first('robber'), first('sapper'), first('harper')]).toEqual([1, 2, 3]);
  });
  it('the preview says what each is after', () => {
    expect([HERO_AFTER.robber.sign, HERO_AFTER.sapper.sign, HERO_AFTER.harper.sign, HERO_AFTER.lord.sign]).toEqual(['coin', 'dig', 'song', 'paw']);
  });
  it('announces each as it comes in', () => {
    const s = hall();
    spawn(s, 'harper', { x: 20, y: 8 });
    expect(s.pages.harper).toBe('seen');
  });
});
