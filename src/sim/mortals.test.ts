import { describe, expect, it } from 'vitest';
import { HERO_DROP } from '../data/bestiary';
import { BREATH, CAIRN, SIEGE } from '../data/waves';
import { AFANC_DREAD } from './ai';
import { createGame, damage, finalWave, heroCount, nextWave, spawn, textOf } from './game';
import { GATE_POS, Tile, setTile } from './grid';
import { tick } from './index';

const run = (s: ReturnType<typeof createGame>, seconds: number, dt = 0.05): void => {
  for (let t = 0; t < seconds - 1e-9; t += dt) tick(s, dt);
};

describe('wave schedules', () => {
  it('the Cairn has three waves at 40, 95 and 150 through the one Gate', () => {
    expect(CAIRN.waves.map((w) => w.at)).toEqual([40, 95, 150]);
    expect(CAIRN.waves.every((w) => w.gate === 0)).toBe(true);
    expect(CAIRN.waves[1]?.heroes).toContain('levy');
    expect(SIEGE.waves.some((w) => w.heroes.includes('relic'))).toBe(true);
    expect(SIEGE.waves.some((w) => w.heroes.includes('lord'))).toBe(true);
    expect(SIEGE.waves.some((w) => w.gate === 1)).toBe(true);
  });

  it('the sim spawns exactly what the schedule says, and previews the next wave', () => {
    const s = createGame(80);
    expect(finalWave(s)).toBe(3);
    expect(nextWave(s)).toEqual(CAIRN.waves[0]?.heroes);
    s.entities = [];
    s.heartHp = 1e6; // nobody stops the first wave, so the second gives it a while and then comes
    run(s, 41);
    expect(nextWave(s)).toEqual(CAIRN.waves[1]?.heroes);
    run(s, 56 + BREATH.patience);
    expect(s.wave).toBe(2);
    run(s, 6);
    const kinds = s.entities
      .filter((e) => e.kind !== 'coblyn')
      .map((e) => e.kind)
      .sort();
    expect(kinds).toEqual([...(CAIRN.waves[0]?.heroes ?? []), ...(CAIRN.waves[1]?.heroes ?? [])].sort());
  });

  it('a wave can come through a second Gate', () => {
    const s = createGame(81, undefined, { name: 'test', waves: [{ at: 1, gate: 1, heroes: ['knight'] }] });
    setTile(s.grid, 0, 2, Tile.Gate);
    s.gates = [GATE_POS, { x: 0, y: 2 }];
    s.entities = [];
    run(s, 1.2);
    const knight = s.entities.find((e) => e.kind === 'knight');
    expect(knight).toBeDefined();
    expect([Math.round(knight!.x), Math.round(knight!.y)]).toEqual([0, 2]);
  });
});

describe('the new mortals', () => {
  it('the Cantref Lord goes for the strongest creature, not the nearest', () => {
    const s = createGame(82);
    s.entities = [];
    for (let x = 1; x <= 14; x++) setTile(s.grid, x, 8, Tile.Floor);
    setTile(s.grid, 8, 7, Tile.Floor);
    const pwca = spawn(s, 'pwca', { x: 8, y: 7 });
    const afanc = spawn(s, 'afanc', { x: 5, y: 8 });
    const lord = spawn(s, 'lord', { x: 9, y: 8 });
    tick(s, 0.05);
    expect(lord.task).toBe('chase');
    expect(lord.targetId).toBe(afanc.id);
    expect(lord.targetId).not.toBe(pwca.id);
  });

  it('the levy breaks when the first of them falls', () => {
    const s = createGame(83);
    s.entities = [];
    const a = spawn(s, 'levy', { x: 20, y: 8 });
    const b = spawn(s, 'levy', { x: 21, y: 8 });
    expect(b.morale).toBe(100);
    damage(s, a, 999);
    expect(b.morale).toBe(0);
    tick(s, 0.05);
    expect(b.task).toBe('flee');
    run(s, 3);
    expect(heroCount(s)).toBe(0);
    expect(s.fled).toBe(1);
    expect(s.slain).toBe(1);
    expect(s.drops[0]?.gold).toBe(HERO_DROP.levy);
  });

  it('nothing within the relic hush will fight; outside it, they do', () => {
    const s = createGame(84);
    s.entities = [];
    for (let x = 1; x <= 14; x++) setTile(s.grid, x, 8, Tile.Floor);
    const hound = spawn(s, 'cwn', { x: 6, y: 8 });
    const knight = spawn(s, 'knight', { x: 7, y: 8 });
    knight.cooldown = 99;
    spawn(s, 'relic', { x: 8, y: 8 });
    tick(s, 0.05);
    expect(knight.hp).toBe(knight.maxHp);
    expect(hound.task).toBe('hold');
    const s2 = createGame(85);
    s2.entities = [];
    for (let x = 1; x <= 14; x++) setTile(s2.grid, x, 8, Tile.Floor);
    const hound2 = spawn(s2, 'cwn', { x: 6, y: 8 });
    const knight2 = spawn(s2, 'knight', { x: 7, y: 8 });
    knight2.cooldown = 99;
    spawn(s2, 'relic', { x: 12, y: 8 });
    tick(s2, 0.05);
    expect(hound2.task).toBe('chase');
    expect(knight2.hp).toBeLessThan(knight2.maxHp);
  });

  it('a mortal who re-plans the same way does not stop short of the Heart', () => {
    for (let x = 6; x <= 14; x++) {
      const s = createGame(86);
      s.entities = [];
      s.arrivalTimer = 1e6;
      for (let i = 6; i <= 14; i++) setTile(s.grid, i, 8, Tile.Floor);
      const knight = spawn(s, 'knight', { x, y: 8 });
      run(s, 9);
      expect([x, knight.task]).toEqual([x, 'strike']);
    }
  });
});

describe('morale', () => {
  it('meeting the Afanc costs nerve once; a fallen ally costs nerve nearby', () => {
    const s = createGame(87);
    s.entities = [];
    for (let x = 1; x <= 14; x++) setTile(s.grid, x, 8, Tile.Floor);
    const knight = spawn(s, 'knight', { x: 10, y: 8 });
    spawn(s, 'afanc', { x: 7, y: 8 });
    tick(s, 0.05);
    expect(knight.morale).toBeLessThanOrEqual(100 - AFANC_DREAD);
    const before = knight.morale;
    tick(s, 0.05);
    expect(knight.morale).toBeGreaterThan(before - 1);
    const friend = spawn(s, 'knight', { x: 11, y: 8 });
    damage(s, friend, 999);
    expect(knight.morale).toBeLessThanOrEqual(before - 25 + 0.1);
  });

  it('dark corridors wear nerve down; a broken mortal runs for the Gate with your gold', () => {
    const s = createGame(88);
    s.entities = [];
    for (let x = 6; x <= 22; x++) setTile(s.grid, x, 8, Tile.Floor);
    const knight = spawn(s, 'knight', { x: 15, y: 8 });
    knight.morale = 2;
    knight.carrying = 25;
    run(s, 2);
    expect(knight.task).toBe('flee');
    run(s, 12);
    expect(heroCount(s)).toBe(0);
    expect(s.fled).toBe(1);
    expect(s.log.some((l) => /with 25 of your gold/.test(textOf(l)))).toBe(true);
  });

  it('a wave counts as cleared when the last mortal flees', () => {
    const s = createGame(89);
    s.entities = [];
    s.wave = finalWave(s);
    s.waveActive = true;
    const knight = spawn(s, 'knight', { x: 22, y: 8 });
    knight.morale = 0;
    run(s, 3);
    expect(s.status).toBe('won');
  });
});
