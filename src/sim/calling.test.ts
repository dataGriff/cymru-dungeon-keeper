/** M12: the time between waves. Called early, kept waiting, and a breath after each. */
import { describe, expect, it } from 'vitest';
import { THE_CAIRN, THE_HUNT_RETURNS } from '../data/levels';
import { BREATH, type WaveSpec } from '../data/waves';
import { type CallBlock, callBlock, callPay, callWave, waveToCome } from './calling';
import { type GameState, createGame, finalWave, heroCount, huntAt, spawn } from './game';
import { tick } from './index';
import { fromJSON, toJSON } from './save';

const DT = 1 / 30;
const run = (s: GameState, seconds: number, until: () => boolean = () => false): void => {
  for (let i = 0; i < Math.round(seconds / DT) && !until(); i++) tick(s, DT);
};
const wave = (at: number): WaveSpec => ({ at, gate: 0, heroes: ['levy'] });
/** Waves of one levy, who is gone as soon as `clear` says so. */
function hall(ats: readonly number[], level = THE_CAIRN): GameState {
  return createGame(90, undefined, { ...level, schedule: { name: 'x', waves: ats.map(wave) } });
}
const clear = (s: GameState): void => {
  run(s, 2, () => heroCount(s) > 0);
  s.entities = s.entities.filter((e) => e.kind !== 'levy');
  tick(s, DT);
  expect(s.waveActive).toBe(false);
};
/** Everyone who has come down the stair, by the sim's own count. */
const played = (s: GameState, act: (s: GameState) => void): number[] => {
  const came: number[] = [];
  run(s, 400, () => {
    act(s);
    if (s.wave > came.length) came.push(s.time);
    if (heroCount(s) > 0) s.entities = s.entities.filter((e) => e.kind !== 'levy');
    return s.status !== 'playing';
  });
  return came;
};

describe('a breath after each wave', () => {
  it('there are twenty seconds between the hall going quiet and the next wave', () => {
    const s = hall([10, 20, 100]);
    run(s, 18);
    expect(s.wave).toBe(1);
    clear(s);
    const quiet = s.time;
    run(s, 40, () => s.wave === 2);
    expect(s.time - quiet).toBeGreaterThanOrEqual(BREATH.grace - DT);
    expect(s.time - quiet).toBeLessThan(BREATH.grace + 1);
    // The one after makes up the time.
    expect(s.nextWaveAt).toBe(100);
  });

  it('a wave that is due waits for the last to be dealt with, but not for ever', () => {
    const s = hall([5, 10, 400]);
    s.entities = [];
    run(s, 6);
    Object.assign(s.entities.find((e) => e.kind === 'levy')!, { dazed: 1e6 });
    run(s, 4 + BREATH.patience - 1);
    expect(s.wave).toBe(1);
    run(s, 2);
    expect(s.wave).toBe(2);
  });
});

describe('calling the next wave', () => {
  it('pays more the earlier it is called, and they come at once', () => {
    const s = hall([60, 120]);
    run(s, 10);
    const early = callPay(s);
    run(s, 20);
    expect(callPay(s)).toBeLessThan(early);
    expect(callPay(s)).toBe(Math.floor((60 - s.time) * BREATH.call));
    const gold = s.gold + s.drops.reduce((n, d) => n + d.gold, 0);
    const pay = callPay(s);
    expect(callWave(s)).toBeNull();
    expect(s.gold + s.drops.reduce((n, d) => n + d.gold, 0)).toBe(gold + pay);
    tick(s, DT);
    expect([s.wave, s.waveActive]).toEqual([1, true]);
    // The next keeps its distance from this one, so it is early too.
    expect(s.nextWaveAt).toBeCloseTo(s.time + 60, 1);
  });

  it('is refused during the breath, during a wave, when they are as good as here and when there is nobody left', () => {
    const s = hall([60, 200]);
    const refused = (): [CallBlock | null, number] => {
      const gold = s.gold;
      const why = callWave(s);
      return [why, s.gold - gold];
    };
    run(s, 59);
    expect(refused()).toEqual(['soon', 0]);
    run(s, 2);
    expect(refused()).toEqual(['busy', 0]);
    clear(s);
    expect(refused()).toEqual(['breath', 0]);
    run(s, BREATH.grace + 0.1);
    expect(callWave(s)).toBeNull();
    expect(refused()).toEqual(['soon', 0]); // twice in one breath pays once
    tick(s, DT);
    expect([s.wave, refused()]).toEqual([2, ['none', 0]]);
  });

  it('never skips the breath and never loses a wave', () => {
    const ats = [40, 95, 150, 200];
    const quiet: number[] = [];
    let was = false;
    const s = hall(ats);
    const came = played(s, (now) => {
      if (was && !now.waveActive) quiet.push(now.time);
      was = now.waveActive;
      callWave(now);
    });
    expect([came.length, s.status]).toEqual([ats.length, 'won']);
    came.slice(1).forEach((t, i) => expect(t - quiet[i]!).toBeGreaterThanOrEqual(BREATH.grace - 0.1));
    // Sooner than if nobody had called.
    expect(came.at(-1)!).toBeLessThan(played(hall(ats), () => undefined).at(-1)! - 60);
  });

  it('does not bring Arawn home any sooner, and nobody comes down after him', () => {
    const level = { ...THE_HUNT_RETURNS, win: { kind: 'hunt' as const, at: 120 } };
    const s = hall([20, 60, 90], level);
    const came = played(s, callWave);
    expect([came.length, s.status]).toEqual([3, 'won']);
    expect(s.time).toBeGreaterThanOrEqual(120);
  });

  it('a last wave that is late makes Arawn late, so that it cannot be put off until he is home', () => {
    const s = hall([20, 118], { ...THE_HUNT_RETURNS, win: { kind: 'hunt' as const, at: 120 } });
    s.entities = [];
    run(s, 21);
    s.entities.find((e) => e.kind === 'levy')!.dazed = 1e6;
    run(s, 84);
    clear(s);
    const late = s.nextWaveAt - 118;
    expect(late).toBeGreaterThan(5);
    run(s, 30, () => s.wave === 2);
    expect([s.wave, s.hunt]).toEqual([2, false]);
    expect(huntAt(s)).toBeCloseTo(120 + late, 0);
    expect([waveToCome(s), callWave(s)]).toEqual([false, 'none']);
    run(s, 60, () => s.status !== 'playing');
    expect([s.hunt, s.status]).toEqual([true, 'won']);
  });

  it('a hall saved in the breath, or just after a call, goes on the same', () => {
    for (const when of ['breath', 'called'] as const) {
      const a = hall([10, 200, 260]);
      run(a, 11);
      clear(a);
      if (when === 'called') {
        run(a, BREATH.grace + 0.1);
        expect(callWave(a)).toBeNull();
      }
      const b = fromJSON(toJSON(a));
      expect(callBlock(b)).toBe(callBlock(a));
      for (const s of [a, b]) run(s, 5);
      expect([b.wave, b.nextWaveAt, b.graceUntil, b.gold]).toEqual([a.wave, a.nextWaveAt, a.graceUntil, a.gold]);
    }
    // Nobody left to come is Infinity, which JSON has no word for; and halls from before had no breath.
    const s = hall([10]);
    run(s, 11);
    const raw = JSON.parse(toJSON(s)) as { state: Record<string, unknown> };
    delete raw.state['graceUntil'];
    expect([fromJSON(JSON.stringify(raw)).nextWaveAt, fromJSON(JSON.stringify(raw)).graceUntil]).toEqual([Infinity, 0]);
    expect(finalWave(s)).toBe(1);
    spawn(s, 'levy', { x: 3, y: 9 });
  });
});
