/**
 * The music, as data: what is written, and which of it plays when. It was
 * written for this game, in A with a raised sixth, over the hall's own drones
 * (A and E), and quotes no tune. src/ui/music.ts plays it.
 *
 * Every layer is eight bars of six quavers on the same clock, so any of them
 * can come in or drop out under the others without a join.
 */
import type { BeastKind } from '../data/bestiary';
import { HEART_HP } from '../sim/economy';
import { isHero } from '../sim/entities';
import type { GameState } from '../sim/game';

export type Layer = 'title' | 'quiet' | 'stair' | 'battle' | 'danger' | 'hunt';
export type Voice = 'harp' | 'bow' | 'horn' | 'drum' | 'beat';
export const LAYERS: readonly Layer[] = ['title', 'quiet', 'stair', 'battle', 'danger', 'hunt'];

/** Seconds to a quaver. */
export const STEP = 0.3;
export const BAR = 6;
export const BARS = 8;

export interface Part {
  voice: Voice;
  /** How loud beside the others in its layer. */
  level: number;
  /** Quavers each note is held for. */
  held: number;
  /** Eight bars, six quavers to a bar: a note, `x` for a drum, or `.` for nothing. */
  bars: readonly string[];
}

const HARP = [
  'A3 E4 A4 C5 .  B4',
  'G3 D4 G4 B4 .  A4',
  'A3 E4 A4 E5 .  D5',
  'E3 B3 E4 G4 .  .',
  'F#3 D4 A4 D5 . C5',
  'G3 D4 B4 A4 .  G4',
  'A3 E4 C5 B4 A4 G4',
  'A3 E4 A4 .  .  .',
];
const GROUND = ['A2 . . . . .', 'G2 . . . . .', 'A2 . . . . .', 'E2 . . . . .', 'D3 . . . . .', 'G2 . . . . .', 'A2 . . E2 . .', 'A2 . . . . .'];
const all = (bar: string): string[] => Array.from({ length: BARS }, () => bar);

export const SCORE: Record<Layer, readonly Part[]> = {
  title: [
    { voice: 'harp', level: 0.8, held: 4, bars: HARP },
    { voice: 'bow', level: 0.6, held: 6, bars: GROUND },
    { voice: 'horn', level: 0.35, held: 3, bars: ['. . . . . .', '. . . . . .', 'E4 . . D4 . .', 'B3 . . . . .', '. . . . . .', '. . . . . .', 'C4 . . B3 . .', 'A3 . . . . .'] },
  ],
  quiet: [{ voice: 'harp', level: 0.7, held: 4, bars: HARP }],
  stair: [
    { voice: 'drum', level: 0.5, held: 1, bars: all('x . . x . x') },
    { voice: 'bow', level: 0.6, held: 6, bars: GROUND },
  ],
  battle: [
    { voice: 'drum', level: 0.8, held: 1, bars: ['x . x x . x', 'x . x x x x', 'x . x x . x', 'x x x x . x', 'x . x x . x', 'x . x x x x', 'x . x x . x', 'x x x x x x'] },
    { voice: 'bow', level: 0.7, held: 1, bars: ['A3 C4 D4 A3 E4 D4', 'G3 B3 D4 G3 E4 D4', 'A3 C4 D4 A3 E4 G4', 'E3 G3 B3 E3 D4 B3', 'D3 F#3 A3 D3 C4 A3', 'G3 B3 D4 G3 E4 D4', 'A3 C4 E4 A3 G4 E4', 'A3 E4 D4 C4 B3 G3'] },
  ],
  danger: [
    { voice: 'beat', level: 1, held: 1, bars: all('x x . . . .') },
    { voice: 'bow', level: 0.35, held: 2, bars: ['E5 . F5 . E5 .', 'E5 . F5 . E5 .', 'E5 . F5 . G5 .', 'F5 . E5 . D#5 .', 'E5 . F5 . E5 .', 'E5 . F5 . E5 .', 'G5 . F5 . E5 .', 'D#5 . E5 . . .'] },
  ],
  hunt: [
    { voice: 'drum', level: 0.9, held: 1, bars: all('x . x x . x') },
    { voice: 'horn', level: 0.8, held: 2, bars: ['A3 . E4 A4 . .', 'A3 . E4 B4 . .', 'A3 . E4 A4 . E4', 'D4 . . E4 . .', 'A3 . E4 A4 . .', 'A3 . E4 B4 . .', 'C5 . B4 A4 . E4', 'A4 . . . . .'] },
    { voice: 'bow', level: 0.5, held: 6, bars: GROUND },
  ],
};

/** The seconds of the player's own time that a fight is still going on for after the last blow: at three times speed they come and go. */
export const AFTER_BLOW = 4;
/** How long before a wave its drums are heard. */
const COMING = 8;
/** The Heart is in danger below this much of its strength. */
const LOW = 0.35;

/** How loud each layer should be, 0..1. `sinceBlow` is in the player's own seconds. */
export function layersFor(s: GameState, sinceBlow: number): Record<Layer, number> {
  const none = { title: 0, quiet: 0, stair: 0, battle: 0, danger: 0, hunt: 0 };
  if (s.status !== 'playing') return none;
  const danger = s.heartHp <= HEART_HP * LOW || s.entities.some((e) => isHero(e) && e.task === 'strike') ? 1 : 0;
  if (s.hunt) return { ...none, hunt: 1, danger };
  const here = s.pendingHeroes.length > 0 || s.entities.some(isHero);
  if (here && sinceBlow < AFTER_BLOW) return { ...none, stair: 0.4, battle: 1, danger };
  if (here || s.nextWaveAt - s.time < COMING) return { ...none, quiet: 0.25, stair: 1, danger };
  return { ...none, quiet: 1, danger };
}

export const TITLE: Record<Layer, number> = { title: 1, quiet: 0, stair: 0, battle: 0, danger: 0, hunt: 0 };
export const SILENCE: Record<Layer, number> = { ...TITLE, title: 0 };

export type Cue = 'won' | 'lost' | 'amaethon' | 'gwydion' | 'hafgan';
/** Once, over whatever is playing, which steps back for it. A phrase in quavers, as in a part. */
export const CUES: Record<Cue, readonly { voice: Voice; level: number; held: number; notes: string }[]> = {
  won: [
    { voice: 'horn', level: 0.8, held: 3, notes: 'A3 . . E4 . . A4 . B4 C#5 . . . . .' },
    { voice: 'harp', level: 0.7, held: 5, notes: 'A3 C#4 E4 A4 C#5 E5 . . . A5 . . . . .' },
  ],
  lost: [
    { voice: 'bow', level: 0.9, held: 3, notes: 'A4 . . G4 . . F4 . . E4 . . A3 . . . . .' },
    { voice: 'beat', level: 1, held: 1, notes: 'x x . . . . x x . . . . x . . . . .' },
  ],
  // He walks behind a plough, and has never hurried.
  amaethon: [
    { voice: 'bow', level: 1, held: 2, notes: 'D3 . D3 . F3 . D3 . A2 . . .' },
    { voice: 'drum', level: 0.9, held: 1, notes: 'x . x . x . x . x . . .' },
  ],
  // Nothing in it is quite where it was the last time.
  gwydion: [{ voice: 'harp', level: 0.9, held: 3, notes: 'E5 D#5 E5 B4 G5 F#5 D#5 C5 . B4 . E4' }],
  hafgan: [
    { voice: 'horn', level: 1, held: 3, notes: 'A3 . . E4 . . D4 . E4 A4 . .' },
    { voice: 'drum', level: 0.7, held: 1, notes: 'x . . x . . x . x x . .' },
  ],
};
export const cueFor = (kind: BeastKind): Cue | null => (kind in CUES ? (kind as Cue) : null);

export const notesIn = (line: string): string[] => line.trim().split(/\s+/);

const FROM_A: Record<string, number> = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 };
/** The pitch of a note, in hertz. NaN if it is not one. */
export function pitch(note: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(note);
  const from = m ? FROM_A[m[1] as string] : undefined;
  return m && from !== undefined ? 440 * 2 ** ((from + 12 * (Number(m[2]) - 4)) / 12) : NaN;
}
