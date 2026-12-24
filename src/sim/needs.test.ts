/** M13: what a creature needs, the warnings that come before a loss, and the mortals' way in. */
import { describe, expect, it } from 'vitest';
import { HUNGER_EAT, SLEEP_AT } from './ai';
import { type GameState, PAY_WARNING, createGame, heartOf, spawn, textOf } from './game';
import { Tile, isRock, setTile, tileAt } from './grid';
import { tick } from './index';
import { needsOf } from './needs';
import { fromJSON, toJSON } from './save';
import { waysIn } from './ways';

const DT = 1 / 30;
const run = (s: GameState, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / DT); i++) tick(s, DT);
};
const hall = (): GameState => {
  const s = createGame(7);
  s.nextWaveAt = s.arrivalTimer = s.payTimer = 1e6;
  s.gold = s.purse = 500;
  return s;
};
const said = (s: GameState, part: string) => s.log.filter((l) => textOf(l).includes(part));

describe('what a creature needs', () => {
  it('names the room that would feed it, and then the eggs', () => {
    const s = hall();
    const h = heartOf(s);
    const e = spawn(s, 'cwn', { x: h.x + 1, y: h.y });
    expect(needsOf(s, e).wants).not.toBeNull();
    e.hunger = HUNGER_EAT + 1;
    expect(needsOf(s, e).mend.join()).toContain('Lay a Hatchery');
    setTile(s.grid, h.x + 1, h.y + 1, Tile.Hatchery);
    expect(needsOf(s, e).mend.join()).toContain('there is food for it');
    s.nests = [{ x: h.x + 1, y: h.y + 1, eggs: 0 }];
    expect(needsOf(s, e).mend.join()).toContain('all eaten');
  });
  it('asks for a bed, for its wages and for better company', () => {
    const s = hall();
    const h = heartOf(s);
    const e = spawn(s, 'cwn', { x: h.x + 1, y: h.y });
    e.sleep = SLEEP_AT + 1;
    expect(needsOf(s, e).mend.join()).toContain('Lay a Lair');
    e.unpaid = 1;
    s.payTimer = 12;
    expect(needsOf(s, e).pay).toMatch(/gold in 12s\. Missed one payday/);
    expect(needsOf(s, e).mend[0]).toContain('It was not paid');
    for (const x of [1, 2]) setTile(s.grid, h.x + x, h.y, Tile.Lair);
    const other = spawn(s, 'cwn', { x: h.x + 2, y: h.y });
    other.silent = true;
    expect(needsOf(s, e).mend.join()).toContain(`cannot abide ${other.name}`);
  });
  it('says what a mortal and a Coblyn are doing, and that they want for nothing', () => {
    const s = hall();
    const knight = spawn(s, 'knight', heartOf(s));
    knight.task = 'toHeart';
    expect(needsOf(s, knight)).toEqual({ doing: 'Making for the Heart', wants: null, pay: '', mend: [] });
    expect(needsOf(s, s.entities[0]!).wants).toBeNull();
  });
  it('changes nothing by looking', () => {
    const s = hall();
    spawn(s, 'cwn', heartOf(s)).hunger = 30;
    const before = JSON.stringify(s.entities) + s.rng.state;
    for (const e of s.entities) needsOf(s, e);
    waysIn(s);
    expect(JSON.stringify(s.entities) + s.rng.state).toBe(before);
  });
});

describe('warnings that come before the loss', () => {
  it('says that something is hungry in a hall with no Hatchery, before it goes', () => {
    const s = hall();
    const h = heartOf(s);
    setTile(s.grid, h.x + 1, h.y, Tile.Lair);
    const e = spawn(s, 'cwn', { x: h.x + 1, y: h.y });
    e.hunger = HUNGER_EAT - 0.5;
    run(s, 4);
    const [line] = said(s, 'there is no Hatchery');
    expect(line).toMatchObject({ about: 'beasts', urgent: true });
    expect(line?.at).toBeDefined();
    expect(s.entities).toContain(e);
  });
  it('says that payday cannot be met while there is time to dig for it, and not when it can', () => {
    for (const [gold, times] of [[0, 1], [500, 0]] as const) {
      const s = hall();
      spawn(s, 'gwyllgi', heartOf(s));
      s.gold = s.purse = gold;
      s.payTimer = PAY_WARNING + 0.5;
      run(s, 2);
      expect(said(s, `Payday in ${PAY_WARNING}s`), `${gold} gold`).toHaveLength(times);
    }
  });
  it('says that a mortal is near the Heart before he strikes it, and only once', () => {
    const s = hall();
    s.entities = [];
    const h = heartOf(s);
    for (let x = h.x + 1; x <= h.x + 9; x++) setTile(s.grid, x, h.y, Tile.Floor);
    spawn(s, 'knight', { x: h.x + 9, y: h.y });
    const hp = s.heartHp;
    let warnedAt = -1;
    for (let i = 0; i < 600 && s.heartHp === hp; i++) {
      tick(s, DT);
      if (warnedAt < 0 && said(s, 'tiles from the Heart').length > 0) warnedAt = s.time;
    }
    expect(warnedAt).toBeGreaterThan(0);
    expect(s.time - warnedAt).toBeGreaterThan(1);
    expect(said(s, 'tiles from the Heart')).toHaveLength(1);
  });
  it('is kept with the hall, place and all', () => {
    const s = hall();
    s.log.push({ t: 1, text: 'x', about: 'works', urgent: true, at: { x: 3, y: 4 } });
    expect(fromJSON(toJSON(s)).log.at(-1)).toEqual({ t: 1, text: 'x', about: 'works', urgent: true, at: { x: 3, y: 4 } });
  });
});

describe('the way in', () => {
  it('goes from every Gate to the Heart a step at a time, and turns when a way is dug', () => {
    const s = hall();
    const h = heartOf(s);
    const [way] = waysIn(s);
    expect(waysIn(s)).toHaveLength(s.gates.length);
    expect(way?.[0]).toEqual({ x: s.gates[0]!.x, y: s.gates[0]!.y });
    expect(way?.at(-1)).toEqual(h);
    for (let i = 1; i < way!.length; i++) expect(Math.abs(way![i]!.x - way![i - 1]!.x) + Math.abs(way![i]!.y - way![i - 1]!.y)).toBe(1);
    const dug = way!.filter((p) => isRock(tileAt(s.grid, p.x, p.y))).length;
    const g = s.gates[0]!;
    const row = Math.min(s.grid.h - 2, h.y + 3);
    for (let x = Math.min(g.x, h.x); x <= Math.max(g.x, h.x); x++) if (x > 0 && x < s.grid.w - 1) setTile(s.grid, x, row, Tile.Floor);
    const now = waysIn(s)[0]!;
    expect(now.some((p) => p.y === row)).toBe(true);
    expect(now.filter((p) => isRock(tileAt(s.grid, p.x, p.y))).length).toBeLessThan(dug);
  });
});
