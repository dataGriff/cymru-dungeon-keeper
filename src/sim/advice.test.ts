/** M12: a hall that cannot recover is told so, with something to do about it. */
import { describe, expect, it } from 'vitest';
import { CAMPAIGN, THE_SEAM } from '../data/levels';
import { adviceFor } from './advice';
import { callBlock, callWave } from './calling';
import { ROOM_COST } from './economy';
import { type GameState, createGame, paintRoom, spawn, treasuryCapacity } from './game';
import { type RoomTile, Tile, tilesOf } from './grid';
import { tick } from './index';
import { MIXED, createPlanner } from './planner';

const DT = 1 / 30;
const run = (s: GameState, seconds: number, act: (s: GameState) => void = () => undefined): void => {
  for (let i = 0; i < Math.round(seconds / DT) && s.status === 'playing'; i++) {
    act(s);
    tick(s, DT);
  }
};
/** Spend everything on one sort of room, as far as it goes. */
const spendOn = (s: GameState, room: RoomTile): void => {
  for (const p of tilesOf(s.grid, Tile.Floor)) if (s.gold >= ROOM_COST[room]) paintRoom(s, p.x, p.y, room);
};
/** Do as it says. */
const heed = (s: GameState): void => {
  const a = adviceFor(s);
  if (a?.key !== 'novault') return;
  if (a.text.includes('sell')) {
    const beds = tilesOf(s.grid, Tile.Lair);
    for (const p of beds) if (s.gold < ROOM_COST[Tile.Treasury]) paintRoom(s, p.x, p.y, Tile.Lair);
  } else if (a.text.includes('Call')) callWave(s);
  const [floor] = tilesOf(s.grid, Tile.Floor);
  if (floor) paintRoom(s, floor.x, floor.y, Tile.Treasury);
};

describe('advice', () => {
  it('every gold piece on beds, on any level, is noticed in the first minute and can be put right', () => {
    for (const level of CAMPAIGN) {
      const s = createGame(3, undefined, level);
      spendOn(s, Tile.Lair);
      expect(treasuryCapacity(s.grid)).toBe(0);
      run(s, 13);
      expect(adviceFor(s)?.key, level.id).toBe('novault');
      heed(s);
      expect(treasuryCapacity(s.grid), level.id).toBeGreaterThan(0);
      expect(adviceFor(s)?.key, level.id).not.toBe('novault');
    }
  });

  it('the poorest hall, spent on beds and then put right, can still be won', () => {
    const won = [1, 2, 3, 4].filter((seed) => {
      const s = createGame(seed, undefined, THE_SEAM);
      spendOn(s, Tile.Lair);
      run(s, 13);
      heed(s);
      const steward = createPlanner(MIXED, { inPerson: true });
      run(s, 400, steward);
      return s.status === 'won';
    });
    expect(won.length).toBeGreaterThan(1);
  }, 30000);

  it('with nothing left to sell it says to call a wave, and failing that to start again', () => {
    const s = createGame(3, undefined, THE_SEAM);
    s.gold = s.purse = 20;
    run(s, 13);
    expect(callBlock(s)).toBeNull();
    expect(adviceFor(s)?.text).toContain('Call the next wave');
    heed(s);
    expect(treasuryCapacity(s.grid)).toBeGreaterThan(0);
    for (const p of tilesOf(s.grid, Tile.Treasury)) paintRoom(s, p.x, p.y, Tile.Treasury);
    s.gold = s.purse = 0;
    expect(adviceFor(s)?.text).toContain('Start again');
  });

  it('says so when a wave is near and nobody will come, and why', () => {
    const s = createGame(3, undefined, THE_SEAM);
    const [a] = tilesOf(s.grid, Tile.Floor);
    paintRoom(s, a!.x, a!.y, Tile.Treasury);
    run(s, 13);
    expect(adviceFor(s)).toBeNull(); // there is time yet
    run(s, 25);
    expect(adviceFor(s)).toMatchObject({ key: 'nobody' });
    expect(adviceFor(s)?.text).toMatch(/wants a Lair of \d/);
    spawn(s, 'cwn', a!);
    expect(adviceFor(s)).toBeNull();
  });

  it('keeps quiet at the very start, and when it is over', () => {
    const s = createGame(3, undefined, THE_SEAM);
    s.gold = s.purse = 0;
    expect(adviceFor(s)).toBeNull();
    s.time = 30;
    expect(adviceFor(s)).not.toBeNull();
    s.status = 'lost';
    expect(adviceFor(s)).toBeNull();
  });
});
