import { describe, expect, it } from 'vitest';
import { NAMED } from '../data/bestiary';
import { HEART_HP } from '../sim/economy';
import { type GameState, createGame, spawn } from '../sim/game';
import { BAR, BARS, CUES, LAYERS, SCORE, layersFor, notesIn, pitch } from './score';

const hall = (): GameState => {
  const s = createGame(1);
  s.entities = [];
  s.nextWaveAt = s.time + 60;
  return s;
};
const heard = (s: GameState, sinceBlow = Infinity): string[] => LAYERS.filter((l) => layersFor(s, sinceBlow)[l] > 0);
const real = (n: string, voice: string): boolean => n === '.' || (voice === 'drum' || voice === 'beat' ? n === 'x' : pitch(n) > 60 && pitch(n) < 1000);

describe('what is written', () => {
  it('is eight bars of six quavers in every part, and every note is a note', () => {
    for (const l of LAYERS) {
      for (const p of SCORE[l]) {
        expect(p.bars).toHaveLength(BARS);
        for (const bar of p.bars) {
          expect(notesIn(bar), `${l} ${p.voice}: ${bar}`).toHaveLength(BAR);
          for (const n of notesIn(bar)) expect(real(n, p.voice), `${l} ${p.voice}: ${n}`).toBe(true);
        }
      }
    }
    for (const [name, parts] of Object.entries(CUES)) for (const p of parts) for (const n of notesIn(p.notes)) expect(real(n, p.voice), `${name}: ${n}`).toBe(true);
  });
  it('knows its pitches', () => {
    expect(pitch('A4')).toBe(440);
    expect(pitch('C5')).toBeCloseTo(523.25, 1);
    expect(pitch('G3')).toBeCloseTo(196, 1);
    expect(pitch('H2')).toBeNaN();
  });
  it('has a cue for everyone with a name', () => {
    for (const kind of NAMED) expect(Object.keys(CUES)).toContain(kind);
  });
});

describe('which of it plays', () => {
  it('follows the hall: quiet, the stair, a battle, danger, the Hunt, and nothing once it is over', () => {
    const s = hall();
    expect(heard(s)).toEqual(['quiet']);
    s.nextWaveAt = s.time + 5;
    expect(heard(s)).toEqual(['quiet', 'stair']);
    s.nextWaveAt = s.time + 60;
    s.pendingHeroes = ['levy'];
    expect(heard(s)).toEqual(['quiet', 'stair']);
    expect(heard(s, 1)).toEqual(['stair', 'battle']);
    expect(heard(s, 10)).toEqual(['quiet', 'stair']);
    s.heartHp = HEART_HP * 0.3;
    expect(heard(s, 1)).toEqual(['stair', 'battle', 'danger']);
    s.hunt = true;
    s.heartHp = HEART_HP;
    expect(heard(s, 1)).toEqual(['hunt']);
    s.status = 'won';
    expect(heard(s, 1)).toEqual([]);
  });
  it('is danger while anybody is striking at the Heart, however strong it is', () => {
    const s = hall();
    spawn(s, 'levy', { x: 3, y: 7 }).task = 'strike';
    expect(heard(s)).toContain('danger');
  });
});
