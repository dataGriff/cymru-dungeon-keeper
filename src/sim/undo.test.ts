import { describe, expect, it } from 'vitest';
import { ROOM_COST, sellPrice } from './economy';
import { planTrap } from './engines';
import { createGame, heartOf, markDig, paintRoom, trapAt } from './game';
import { Tile, isMarked, setTile, tileAt } from './grid';
import { type Stroke, UNDO_SECONDS, canUndo, undo } from './undo';

const start = (gold = 500) => {
  const s = createGame(1);
  s.gold = s.purse = gold; // in hand, so no vault is needed for it
  const h = heartOf(s);
  const at = [1, 2].map((d) => ({ x: h.x + d, y: h.y }));
  for (const p of at) setTile(s.grid, p.x, p.y, Tile.Floor);
  const rock = { x: 0, y: 0 };
  for (let y = 1; y < s.grid.h - 1 && rock.x === 0; y++) for (let x = 1; x < s.grid.w - 1; x++) if (tileAt(s.grid, x, y) === Tile.Rock) Object.assign(rock, { x, y });
  return { s, a: at[0]!, b: at[1]!, rock };
};

describe('taking back the last stroke', () => {
  it('gives the whole price of rooms just built, not the half a sale gives', () => {
    const { s, a, b } = start();
    const steps = [a, b].map((p) => {
      expect(paintRoom(s, p.x, p.y, Tile.Lair)).toBe('built');
      return { ...p, did: 'room' as const, room: Tile.Lair as const, how: 'built' as const };
    });
    expect(s.gold).toBe(500 - 2 * ROOM_COST[Tile.Lair]);
    expect(undo(s, { at: s.time, steps })).toBe(2);
    expect(s.gold).toBe(500);
    expect(tileAt(s.grid, a.x, a.y)).toBe(Tile.Floor);
  });

  it('puts back a room that was sold, for what it was sold for', () => {
    const { s, a } = start();
    paintRoom(s, a.x, a.y, Tile.Treasury);
    const before = s.gold;
    expect(paintRoom(s, a.x, a.y, Tile.Treasury)).toBe('sold');
    const stroke: Stroke = { at: s.time, steps: [{ ...a, did: 'room', room: Tile.Treasury, how: 'sold' }] };
    expect(undo(s, stroke)).toBe(1);
    expect(s.gold).toBe(before);
    expect(tileAt(s.grid, a.x, a.y)).toBe(Tile.Treasury);
  });

  it('leaves the gold alone when what a sale fetched has been spent', () => {
    const { s, a } = start();
    paintRoom(s, a.x, a.y, Tile.Treasury);
    paintRoom(s, a.x, a.y, Tile.Treasury);
    s.gold = sellPrice(Tile.Treasury) - 1;
    expect(undo(s, { at: s.time, steps: [{ ...a, did: 'room', room: Tile.Treasury, how: 'sold' }] })).toBe(0);
    expect(s.gold).toBe(sellPrice(Tile.Treasury) - 1);
  });

  it('takes marks off and puts them back', () => {
    const { s, rock } = start();
    expect(markDig(s, rock.x, rock.y, true)).toBe(true);
    expect(undo(s, { at: s.time, steps: [{ ...rock, did: 'mark', on: true }] })).toBe(1);
    expect(isMarked(s.grid, rock.x, rock.y)).toBe(false);
    expect(undo(s, { at: s.time, steps: [{ ...rock, did: 'mark', on: false }] })).toBe(1);
    expect(isMarked(s.grid, rock.x, rock.y)).toBe(true);
  });

  it('cancels an engine that is only planned, and not one that has been built', () => {
    const { s, a } = start();
    expect(planTrap(s, a.x, a.y, 'pit')).toBe('planned');
    const stroke: Stroke = { at: s.time, steps: [{ ...a, did: 'engine', engine: 'pit', how: 'planned' }] };
    expect(undo(s, stroke)).toBe(1);
    expect(s.gold).toBe(500);
    expect(trapAt(s, a.x, a.y)).toBeFalsy();
    planTrap(s, a.x, a.y, 'pit');
    trapAt(s, a.x, a.y)!.built = true;
    expect(undo(s, stroke)).toBe(0);
    expect(trapAt(s, a.x, a.y)).toBeTruthy();
  });

  it('is only for a little while, and only for a stroke that did something', () => {
    const { s, a } = start();
    paintRoom(s, a.x, a.y, Tile.Lair);
    const stroke: Stroke = { at: s.time, steps: [{ ...a, did: 'room', room: Tile.Lair, how: 'built' }] };
    expect(canUndo(s, null)).toBe(false);
    expect(canUndo(s, { at: s.time, steps: [] })).toBe(false);
    expect(canUndo(s, stroke)).toBe(true);
    s.time += UNDO_SECONDS + 1;
    expect(undo(s, stroke)).toBe(0);
    expect(tileAt(s.grid, a.x, a.y)).toBe(Tile.Lair);
  });
});
