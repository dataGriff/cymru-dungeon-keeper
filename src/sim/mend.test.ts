/** M9, "Mend the hall": the rules behind the fixes that cost players gold or progress. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAMPAIGN, THE_CAIRN, THE_HUNT_RETURNS, campaignIndexOf } from '../data/levels';
import { entityOnTile, nextEntity } from './entities';
import { planTrap } from './engines';
import { createGame, freshPages, mergePages, paintRoom, spawn, trapAt } from './game';
import { Tile, tileAt } from './grid';
import { tick } from './index';
import { generateSandbox, levelFromGrid } from './sandbox';
import { describeSave, fromJSON, toJSON } from './save';

describe('a trap keeps its tile', () => {
  for (const built of [false, true]) {
    it(`a room is not painted over a ${built ? 'built' : 'planned'} trap, and costs nothing`, () => {
      const s = createGame(1);
      expect(planTrap(s, 5, 10, 'pit')).toBe('planned');
      const trap = trapAt(s, 5, 10)!;
      trap.built = built;
      const gold = s.gold;
      expect(paintRoom(s, 5, 10, Tile.Lair)).toBe('blocked');
      expect(tileAt(s.grid, 5, 10)).toBe(Tile.Floor);
      expect(trapAt(s, 5, 10)).toBe(trap);
      expect(s.gold).toBe(gold);
    });
  }

  it('the tile takes a room again once the trap is cancelled', () => {
    const s = createGame(1);
    planTrap(s, 5, 10, 'pit');
    planTrap(s, 5, 10, 'pit');
    expect(paintRoom(s, 5, 10, Tile.Lair)).toBe('built');
  });
});

describe('which campaign level a hall is', () => {
  it('every campaign level is itself after a save and load', () => {
    CAMPAIGN.forEach((level, i) => expect(campaignIndexOf(fromJSON(toJSON(createGame(1, undefined, level))).level)).toBe(i));
  });

  it('a sandbox, and an editor hall that borrows a campaign name, are not campaign levels', () => {
    const impostor = levelFromGrid(createGame(1).grid, { ...THE_CAIRN });
    for (const level of [generateSandbox(4), impostor]) {
      expect(campaignIndexOf(level)).toBeNull();
      expect(campaignIndexOf(fromJSON(toJSON(createGame(1, undefined, level))).level)).toBeNull();
    }
  });
});

describe('saves', () => {
  it('a save written before autosave existed still loads and plays on', () => {
    const json = readFileSync(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8');
    const s = fromJSON(json);
    expect(s.level).toBe(THE_CAIRN);
    expect(s.entities).toHaveLength(8);
    const t = s.time;
    for (let i = 0; i < 90; i++) tick(s, 1 / 30);
    expect(s.time).toBeCloseTo(t + 3);
    expect(describeSave(json)).toMatchObject({ level: 'The Cairn', seed: 10, wave: 1, waves: 3 });
  });

  it('is described without being opened, and refused if it is not a save', () => {
    const s = createGame(7, undefined, THE_HUNT_RETURNS);
    s.wave = 2;
    s.time = 95;
    expect(describeSave(toJSON(s))).toMatchObject({ level: 'The Hunt Returns', seed: 7, wave: 2, waves: 5, time: 95 });
    expect(describeSave(toJSON(createGame(7, undefined, generateSandbox(8)))).level).toBe('Sandbox 8');
    for (const bad of ['', 'nonsense', '{}', '{"version":1,"level":"nowhere","state":{}}']) expect(() => describeSave(bad)).toThrow();
  });

  it('loading an old hall never closes a manual page that is already open', () => {
    const now = { ...freshPages(), cwn: 'studied' as const, knight: 'seen' as const };
    const old = { ...freshPages(), cwn: 'seen' as const, knight: 'studied' as const, pwca: 'seen' as const };
    expect(mergePages(now, old)).toEqual({ ...freshPages(), cwn: 'studied', knight: 'studied', pwca: 'seen' });
  });
});

describe('finding creatures without a pointer', () => {
  it('entityOnTile gives whoever is nearest the middle of the tile', () => {
    const s = createGame(1);
    s.entities = [];
    const a = spawn(s, 'cwn', { x: 4, y: 9 });
    const b = spawn(s, 'pwca', { x: 4, y: 9 });
    a.x = 4.4;
    expect(entityOnTile(s.entities, { x: 4, y: 9 })).toBe(b);
    b.x = 4.6;
    expect(entityOnTile(s.entities, { x: 4, y: 9 })).toBe(a);
    expect(entityOnTile(s.entities, { x: 9, y: 9 })).toBeNull();
  });

  it('nextEntity goes round the fighters, then the Coblynau, and keeps mortals apart', () => {
    const s = createGame(1);
    s.entities = [];
    const at = { x: 4, y: 9 };
    const coblyn = spawn(s, 'coblyn', at);
    const teg = spawn(s, 'teg', at);
    const knight = spawn(s, 'knight', at);
    const hound = spawn(s, 'cwn', at);
    const ring = [hound, coblyn, teg];
    let id: number | null = null;
    for (const want of [...ring, hound]) {
      const got = nextEntity(s.entities, id, 'hall');
      expect(got).toBe(want);
      id = got!.id;
    }
    expect(nextEntity(s.entities, hound.id, 'hall', true)).toBe(teg);
    expect(nextEntity(s.entities, null, 'hall', true)).toBe(teg);
    expect(nextEntity(s.entities, hound.id, 'mortals')).toBe(knight);
    s.entities = [];
    expect(nextEntity(s.entities, null, 'mortals')).toBeNull();
  });
});
