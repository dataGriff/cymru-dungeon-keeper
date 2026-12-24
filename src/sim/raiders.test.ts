/** M10, the raiders with names: Hafgan, Amaethon and Gwydion. */
import { describe, expect, it } from 'vitest';
import { BESTIARY, type BeastKind, GWYDION, HAFGAN, HERO_DROP, NAMED } from '../data/bestiary';
import { CAMPAIGN, THE_HUNT_RETURNS } from '../data/levels';
import { HORN } from '../data/steward';
import { hidden } from './ai';
import { type Entity, isReal, spawnEntity } from './entities';
import { type GameState, countKind, createGame, damage, heroCount, looseGold, textOf } from './game';
import { Tile, setTile, tileAt } from './grid';
import { plantHorn } from './horn';
import { tick } from './index';
import { fromJSON, toJSON } from './save';

/** The Cairn with a wide road dug along rows 7 to 9 to the Gate, nobody in it, and no waves. */
function hall(): GameState {
  const s = createGame(3, undefined, { name: 'none', waves: [{ at: 1e6, gate: 0, heroes: ['knight'] }] });
  for (let y = 0; y < s.grid.h; y++) for (let x = 0; x < s.grid.w; x++) if (tileAt(s.grid, x, y) === Tile.Gold) setTile(s.grid, x, y, Tile.Rock);
  for (let y = 7; y <= 9; y++) for (let x = 6; x < 23; x++) setTile(s.grid, x, y, Tile.Floor);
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
const inHall = (s: GameState, e: Entity): boolean => s.entities.includes(e);

describe('Hafgan', () => {
  it('goes down at the first mortal blow, and dies if he is let alone', () => {
    const s = hall();
    const e = put(s, 'hafgan', 12, 8);
    damage(s, e, 500);
    expect(e.task).toBe('felled');
    run(s, HAFGAN.down - 0.2);
    expect(inHall(s, e)).toBe(true);
    run(s, 0.4);
    expect(inHall(s, e)).toBe(false);
    expect([s.slain, looseGold(s)]).toEqual([1, HERO_DROP.hafgan]);
  });

  it('gets up whole if anything strikes him while he is down', () => {
    const s = hall();
    const e = put(s, 'hafgan', 12, 8);
    damage(s, e, 500);
    damage(s, e, 1);
    expect([e.hp, e.task]).toEqual([BESTIARY.hafgan.stats.hp, 'idle']);
  });

  it('is beaten by one creature on its own, which knows to stop', () => {
    const s = hall();
    const e = put(s, 'hafgan', 12, 8, { hp: 5 });
    const dog = put(s, 'cwn', 11, 8);
    run(s, 12, () => !inHall(s, e));
    expect(inHall(s, e)).toBe(false);
    expect(dog.wise).toBe(true);
  });

  it('is raised by a second creature that does not know, once', () => {
    const s = hall();
    const e = put(s, 'hafgan', 12, 8, { hp: 5, held: 1e6 });
    put(s, 'cwn', 11, 8);
    const other = put(s, 'cwn', 13, 8, { cooldown: 0.4 });
    run(s, 3, () => e.hp > 50);
    expect(e.hp).toBeGreaterThan(50);
    expect(other.wise).toBe(true);
    // Both know now: next time he stays down.
    e.hp = 5;
    run(s, 12, () => !inHall(s, e));
    expect(s.slain).toBe(1);
  });

  it('is beaten without the hand, by planting the horn away from where he fell', () => {
    const s = hall();
    s.gold = s.purse = 200;
    const e = put(s, 'hafgan', 18, 8);
    const dogs = [16, 17, 19].map((x) => put(s, 'cwn', x, 8));
    damage(s, e, 500);
    expect(plantHorn(s, { x: 18 - Math.ceil(HORN.hold) - 5, y: 8 })).toBe('planted');
    run(s, HAFGAN.down + 0.5);
    expect(inHall(s, e)).toBe(false);
    expect(dogs.some((d) => d.wise)).toBe(false);
  });

  it('keeps his nerve in a dark corridor, and loses it when the Hunt comes', () => {
    const s = createGame(5, undefined, THE_HUNT_RETURNS);
    s.entities = [];
    const e = put(s, 'hafgan', s.gates[0]!.x, s.gates[0]!.y + 1);
    run(s, 10);
    expect(e.morale).toBe(100);
    s.time = 284.99;
    s.wave = 5;
    tick(s, 1 / 30);
    expect([s.hunt, e.morale]).toEqual([true, 0]);
  });
});

describe('Amaethon', () => {
  it('takes a creature that is alone and is gone through the Gate with it', () => {
    const s = hall();
    const e = put(s, 'amaethon', 16, 8, { hp: 1e6, maxHp: 1e6 });
    const dog = put(s, 'cwn', 11, 8);
    run(s, 10, () => e.captive !== null);
    expect(e.captive).toBe(dog);
    expect(inHall(s, dog)).toBe(false);
    expect(countKind(s, 'cwn')).toBe(1);
    run(s, 20, () => !inHall(s, e));
    expect(s.fled).toBe(1);
    expect(countKind(s, 'cwn')).toBe(0);
  });

  it('drops it unhurt when he is killed, also after a save', () => {
    const s = hall();
    const first = put(s, 'amaethon', 14, 8, { hp: 1e6, maxHp: 1e6 });
    put(s, 'gwyllgi', 11, 8, { name: 'Mwg' });
    run(s, 10, () => first.captive !== null);
    const t = fromJSON(toJSON(s));
    const e = t.entities.find((o) => o.kind === 'amaethon')!;
    damage(t, e, 1e7);
    const dog = t.entities.find((o) => o.kind === 'gwyllgi')!;
    expect(dog.name).toBe('Mwg');
    expect(dog.hp).toBe(dog.maxHp);
    run(t, 2);
    expect(inHall(t, dog)).toBe(true);
  });

  it('will not reach into a company', () => {
    const s = hall();
    const e = put(s, 'amaethon', 13, 8, { hp: 1e6, maxHp: 1e6 });
    for (const y of [7, 8, 9]) put(s, 'cwn', 11, y);
    run(s, 8);
    expect(e.captive).toBeNull();
  });

  it('wants a dog if there is one, further off', () => {
    const s = hall();
    const e = put(s, 'amaethon', 14, 8, { hp: 1e6, maxHp: 1e6 });
    put(s, 'pwca', 16, 8, { dazed: 1e6 });
    const dog = put(s, 'cwn', 4, 9, { dazed: 1e6 });
    run(s, 15, () => e.captive !== null);
    expect(e.captive).toBe(dog);
  });

  it('goes home from an empty hall, and never touches the Heart', () => {
    const s = hall();
    const e = put(s, 'amaethon', 5, 8);
    run(s, 40, () => !inHall(s, e));
    expect(inHall(s, e)).toBe(false);
    expect(s.heartHp).toBe(100);
  });
});

describe('Gwydion', () => {
  const conjured = (): { s: GameState; e: Entity; images: Entity[] } => {
    const s = hall();
    const e = put(s, 'gwydion', 21, 8);
    tick(s, 1 / 30);
    return { s, e, images: s.entities.filter((o) => !isReal(o)) };
  };

  it('makes three images of himself, and only he leaves footprints', () => {
    const { s, e, images } = conjured();
    expect(images).toHaveLength(GWYDION.images);
    run(s, 5);
    expect(s.prints.length).toBeGreaterThan(0);
    const alone = hall();
    alone.entities = [Object.assign(spawnEntity(900, 'gwydion', { x: 21, y: 8 }), { image: 3 })];
    run(alone, 4);
    expect(alone.entities[0]!.x).toBeLessThan(18);
    expect(alone.prints).toEqual([]);
    expect(inHall(s, e)).toBe(true);
  });

  it('leaves his trail just behind him, whichever of the four he is', () => {
    const { s, e, images } = conjured();
    run(s, 7);
    const newest = Math.min(...s.prints.map((p) => Math.abs(p.x - e.x)));
    expect(newest).toBeLessThanOrEqual(1);
    for (const o of images.filter((i) => i.x > e.x + 1)) expect(s.prints.every((p) => p.x <= o.x + 0.01)).toBe(true);
  });

  it('puts the images out when he is struck, and does it again later', () => {
    const { s, e } = conjured();
    damage(s, e, 1);
    expect(hidden(s)).toBe(false);
    run(s, GWYDION.again - 1);
    expect(hidden(s)).toBe(false);
    run(s, 2);
    expect(hidden(s)).toBe(true);
  });

  it('an image takes three blows, teaches nothing, harms nothing and springs nothing', () => {
    const s = hall();
    const image = put(s, 'gwydion', 5, 8, { image: GWYDION.blows });
    s.traps.push({ id: 800, kind: 'pit', x: 5, y: 8, progress: 1, built: true, spent: false, until: 0 });
    run(s, 4);
    expect(s.heartHp).toBe(100);
    expect(s.traps[0]!.built).toBe(true);
    const dog = put(s, 'cwn', Math.round(image.x) + 1, 8);
    run(s, 6, () => !inHall(s, image));
    expect(inHall(s, image)).toBe(false);
    expect([dog.xp, s.slain, looseGold(s)]).toEqual([0, 0, 0]);
  });

  it('takes his images with him, so the wave can be cleared', () => {
    const { s, e } = conjured();
    damage(s, e, 1e6);
    expect(heroCount(s)).toBe(0);
    expect(s.slain).toBe(1);
  });

  it('makes for the Heart and does it harm if nobody finds him', () => {
    const { s } = conjured();
    run(s, 20);
    expect(s.heartHp).toBeLessThan(100);
  });
});

describe('in the campaign', () => {
  it('each comes once, never in a first wave, so there is always a wave before to announce him', () => {
    for (const kind of NAMED) {
      const at = CAMPAIGN.flatMap((l) => l.schedule.waves.flatMap((w, i) => w.heroes.filter((h) => h === kind).map(() => i)));
      expect(at).toHaveLength(1);
      expect(at[0]).toBeGreaterThan(0);
    }
  });

  it('is announced a wave ahead, and his whole page can be read from then', () => {
    const s = createGame(5, undefined, THE_HUNT_RETURNS);
    s.wave = 3;
    s.time = s.schedule.waves[3]!.at;
    tick(s, 1 / 30);
    expect(s.pages.hafgan).toBe('studied');
    expect(s.log.some((l) => textOf(l).includes('Hafgan is coming with the next wave'))).toBe(true);
  });

  it('each page says what the story says', () => {
    for (const kind of NAMED) expect(BESTIARY[kind].source?.length).toBeGreaterThan(100);
  });
});
