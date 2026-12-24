/** Plays src/ui/score.ts: layers on one clock, brought in and out by their loudness alone, and short cues over them. */
import { BAR, BARS, CUES, type Cue, LAYERS, type Layer, SCORE, SILENCE, STEP, type Voice, notesIn, pitch } from './score';

export interface Music {
  /** What should be heard now. Call it every frame: it also writes the next few notes. */
  follow(layers: Record<Layer, number>): void;
  /** Hold it, as the hall is held, or let it go on from the next bar. */
  hold(held: boolean): void;
  cue(name: Cue): void;
  setLevel(level: number): void;
}

/** How far ahead notes are written, in seconds: more than a slow frame, and little enough to stop at once. */
const AHEAD = 0.35;
/** Seconds for a layer to come most of the way in or out. */
const SWELL = 0.9;

export function createMusic(ctx: AudioContext, out: AudioNode, level: number): Music {
  const bus = ctx.createGain();
  bus.gain.value = level;
  bus.connect(out);
  /** Shut while the hall is held. */
  const gate = ctx.createGain();
  gate.connect(bus);
  /** Steps back for a cue. */
  const under = ctx.createGain();
  under.connect(gate);
  const gains = new Map<Layer, GainNode>();
  for (const l of LAYERS) {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(under);
    gains.set(l, g);
  }
  const parts = LAYERS.flatMap((layer) => SCORE[layer].map((p) => ({ layer, voice: p.voice, level: p.level, held: p.held, notes: p.bars.flatMap(notesIn) })));

  let hiss: AudioBuffer | null = null;
  const noise = (): AudioBuffer => {
    if (hiss) return hiss;
    hiss = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    return hiss;
  };

  /** One oscillator through an envelope, and a filter if it has an edge to take off. */
  const note = (type: OscillatorType, hz: number, to: number, at: number, attack: number, seconds: number, peak: number, dest: AudioNode, cut?: number): void => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    if (to !== hz) osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    if (cut === undefined) osc.connect(g);
    else {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cut;
      osc.connect(f).connect(g);
    }
    g.connect(dest);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  };

  const PLAY: Record<Voice, (hz: number, at: number, seconds: number, level: number, dest: AudioNode) => void> = {
    harp: (hz, at, seconds, v, dest) => {
      note('triangle', hz, hz, at, 0.006, seconds, 0.16 * v, dest);
      note('sine', hz * 2, hz * 2, at, 0.004, seconds * 0.4, 0.05 * v, dest);
    },
    bow: (hz, at, seconds, v, dest) => {
      const attack = Math.min(0.12, seconds * 0.3);
      note('sawtooth', hz * 0.997, hz * 0.997, at, attack, seconds * 1.05, 0.07 * v, dest, 900);
      note('sawtooth', hz * 1.003, hz * 1.003, at, attack, seconds * 1.05, 0.07 * v, dest, 900);
    },
    horn: (hz, at, seconds, v, dest) => {
      note('sawtooth', hz, hz, at, 0.05, seconds, 0.1 * v, dest, hz * 3.5);
      note('sine', hz, hz, at, 0.05, seconds, 0.1 * v, dest);
    },
    drum: (_hz, at, _seconds, v, dest) => {
      note('sine', 110, 48, at, 0.004, 0.22, 0.3 * v, dest);
      const src = ctx.createBufferSource();
      src.buffer = noise();
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 700;
      const g = ctx.createGain();
      g.gain.value = 0.18 * v;
      src.connect(f).connect(g).connect(dest);
      src.start(at);
    },
    beat: (_hz, at, _seconds, v, dest) => note('sine', 62, 40, at, 0.012, 0.28, 0.4 * v, dest),
  };
  const write = (voice: Voice, token: string, at: number, held: number, v: number, dest: AudioNode): void => {
    if (token !== '.') PLAY[voice](token === 'x' ? 0 : pitch(token), at, held * STEP, v, dest);
  };

  let held = true;
  let wanted: Record<Layer, number> = SILENCE;
  let step = 0;
  /** When the next quaver is due. */
  let due = 0;

  return {
    follow(layers) {
      const now = ctx.currentTime;
      for (const l of LAYERS) if (layers[l] !== wanted[l]) gains.get(l)?.gain.setTargetAtTime(layers[l], now, SWELL / 2);
      wanted = layers;
      if (held) return;
      // After a stall there is no catching up: go on from here.
      if (due < now) due = now + 0.05;
      for (; due < now + AHEAD; due += STEP) {
        for (const p of parts) {
          const g = gains.get(p.layer) as GainNode;
          if (wanted[p.layer] > 0 || g.gain.value > 0.02) write(p.voice, p.notes[step] as string, due, p.held, p.level, g);
        }
        step = (step + 1) % (BAR * BARS);
      }
    },
    hold(to) {
      if (to === held) return;
      held = to;
      gate.gain.setTargetAtTime(held ? 0 : 1, ctx.currentTime, held ? 0.06 : 0.15);
      if (!held) step = (Math.ceil(step / BAR) * BAR) % (BAR * BARS);
    },
    cue(name) {
      const at = ctx.currentTime + 0.08;
      let longest = 0;
      for (const p of CUES[name]) {
        const notes = notesIn(p.notes);
        longest = Math.max(longest, notes.length);
        // Through the gate, so that a pause stops it too, and past what steps back for it.
        notes.forEach((n, i) => write(p.voice, n, at + i * STEP * 0.8, p.held, p.level, gate));
      }
      under.gain.setTargetAtTime(0.25, ctx.currentTime, 0.1);
      under.gain.setTargetAtTime(1, at + longest * STEP * 0.8, 0.5);
    },
    setLevel(to) {
      bus.gain.setTargetAtTime(to, ctx.currentTime, 0.05);
    },
  };
}
