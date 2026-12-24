/**
 * The hall's sound. Ambient: three detuned sawtooth drones through a slowly
 * wobbling lowpass, plus random roof drips. Reactive: hound baying that gets
 * quieter as they close on a mortal (the manual says so, so it is true),
 * pick-on-stone when a dig lands, a bell when the Heart is struck, and
 * mortal footsteps that are louder in open halls than in corridors. The music
 * is src/ui/score.ts. All of it is synthesised; nothing plays before the first click.
 */
import { bayLoudness } from './bay';
import type { WordKind } from '../data/steward';
import type { SimEvent } from '../sim/game';
import { type Music, createMusic } from './music';
import { type Cue, type Layer, cueFor } from './score';
import { type Striker, type Struck, panOf, strikerOf, struckOf } from './strikes';

export interface Mixer {
  master: number;
  ambient: number;
  music: number;
  sfx: number;
}

const SOUND_KEY = 'annwn.sound.v1';
const MIXER_DEFAULTS: Mixer = { master: 0.6, ambient: 0.8, music: 0.6, sfx: 0.8 };

/** The mixer and whether the sound was on, from last time. */
function loadSound(): { mixer: Mixer; on: boolean } {
  const mixer = { ...MIXER_DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(SOUND_KEY) ?? '{}') as Partial<Mixer> & { on?: boolean };
    for (const k of Object.keys(mixer) as (keyof Mixer)[]) {
      const v = saved[k];
      if (typeof v === 'number' && v >= 0 && v <= 1) mixer[k] = v;
    }
    return { mixer, on: saved.on === true };
  } catch {
    return { mixer, on: false };
  }
}

export interface CaveAudio {
  readonly on: boolean;
  /** The sound was on when the page was last open. Browsers want a click before it can start again. */
  readonly wasOn: boolean;
  readonly mixer: Mixer;
  toggle(): Promise<boolean>;
  setMixer(m: Partial<Mixer>): void;
  /** Feed the sim's events each frame; `heroDist` is the nearest mortal to each baying hound, `width` the board's in tiles. */
  react(events: readonly SimEvent[], heroDist: (id: number, x: number, y: number) => number, width: number): void;
  /** Each frame: which layers of the music there should be, and whether it is held, as the hall is by a pause. */
  score(layers: Record<Layer, number>, held: boolean): void;
  cue(name: Cue): void;
}

export function createCaveAudio(): CaveAudio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let ambientGain: GainNode | null = null;
  let sfxGain: GainNode | null = null;
  let music: Music | null = null;
  let dripTimer: number | null = null;
  let on = false;
  const remembered = loadSound();
  const mixer = remembered.mixer;
  const remember = (): void => {
    try {
      localStorage.setItem(SOUND_KEY, JSON.stringify({ ...mixer, on: ctx ? on : remembered.on }));
    } catch {
      /* ignore */
    }
  };
  let lastStep = 0;
  /** Where the event being sounded is, from left to right. */
  let out: AudioNode | null = null;
  const places = new Map<number, StereoPannerNode>();
  /** A place between the speakers, shared by everything that sounds near it. */
  const placeAt = (pan: number): AudioNode | null => {
    if (!ctx || !sfxGain) return null;
    const at = Math.round(pan * 10) / 10;
    let node = places.get(at);
    if (!node) {
      node = ctx.createStereoPanner();
      node.pan.value = at;
      node.connect(sfxGain);
      places.set(at, node);
    }
    return node;
  };
  /** A little after, and from the same place. */
  const later = (ms: number, sound: () => void): void => {
    const from = out;
    window.setTimeout(() => {
      out = from;
      sound();
      out = null;
    }, ms);
  };

  const build = (): void => {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    ambientGain = ctx.createGain();
    ambientGain.gain.value = mixer.ambient;
    ambientGain.connect(master);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = mixer.sfx;
    sfxGain.connect(master);
    music = createMusic(ctx, master, mixer.music);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.Q.value = 1.2;
    filter.connect(ambientGain);

    const wobble = ctx.createOscillator();
    wobble.type = 'sine';
    wobble.frequency.value = 0.07;
    const wobbleGain = ctx.createGain();
    wobbleGain.gain.value = 45;
    wobble.connect(wobbleGain).connect(filter.frequency);
    wobble.start();

    for (const [hz, detune] of [
      [55, -6],
      [82.4, 4],
      [110, -3],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = hz;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      osc.connect(g).connect(filter);
      osc.start();
    }
  };

  /** A short enveloped tone. */
  const tone = (
    type: OscillatorType,
    from: number,
    to: number,
    seconds: number,
    peak: number,
    dest: AudioNode | null = out ?? sfxGain,
  ): void => {
    if (!ctx || !dest || !on) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + seconds * 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  };

  /** A burst of filtered noise: picks on stone, footsteps. */
  const noise = (seconds: number, peak: number, hz: number, dest: AudioNode | null = out ?? sfxGain): void => {
    if (!ctx || !dest || !on) return;
    const t = ctx.currentTime;
    const frames = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = hz;
    bp.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.value = peak;
    src.connect(bp).connect(g).connect(dest);
    src.start(t);
  };

  const drip = (): void => {
    if (!ctx || !ambientGain || !on) return;
    tone('sine', 1800 + Math.random() * 800, 400, 0.14, 0.18, ambientGain);
    scheduleDrip();
  };

  const scheduleDrip = (): void => {
    if (dripTimer !== null) window.clearTimeout(dripTimer);
    dripTimer = window.setTimeout(drip, 2500 + Math.random() * 6000);
  };

  /** The hound's cry: a falling howl whose loudness grows with distance from its quarry. */
  const bay = (dist: number): void => {
    const loud = bayLoudness(dist);
    tone('triangle', 520, 240, 0.9, 0.22 * loud);
    tone('triangle', 780, 300, 0.7, 0.1 * loud);
  };

  /** What is doing the striking, and then what it lands on. */
  const STRIKER: Record<Striker, () => void> = {
    steel: () => tone('square', 1500, 1100, 0.05, 0.05),
    wood: () => tone('triangle', 240, 150, 0.07, 0.16),
    teeth: () => noise(0.04, 0.35, 2600),
    hoof: () => tone('sine', 150, 70, 0.09, 0.26),
    stone: () => noise(0.18, 0.5, 140),
  };
  const STRUCK: Record<Struck, () => void> = {
    mail: () => tone('triangle', 2300, 2150, 0.14, 0.06),
    cloth: () => noise(0.06, 0.24, 520),
    hide: () => noise(0.07, 0.3, 260),
    wet: () => {
      noise(0.09, 0.26, 1500);
      tone('sine', 420, 180, 0.08, 0.08);
    },
  };
  /** Never so many at once that a crowd is only noise. */
  let struckAt = 0;
  const strike = (by: Striker, on: Struck): void => {
    if (!ctx || ctx.currentTime - struckAt < 0.04) return;
    struckAt = ctx.currentTime;
    STRIKER[by]();
    STRUCK[on]();
  };

  const bell = (): void => {
    tone('sine', 660, 650, 1.6, 0.35);
    tone('sine', 1320, 1300, 0.9, 0.12);
    tone('square', 220, 215, 0.25, 0.08);
  };

  /** Each word has its own sound, so it can be told without looking. */
  const WORD_SOUND: Record<WordKind, () => void> = {
    // A rising fifth.
    mend: () => {
      tone('sine', 440, 445, 0.5, 0.16);
      tone('sine', 660, 668, 0.9, 0.14);
    },
    // A breath out, and the pitch goes with it.
    dark: () => {
      noise(0.7, 0.3, 500);
      tone('triangle', 330, 70, 1.3, 0.2);
    },
    // Quick knocks.
    haste: () => {
      tone('square', 880, 860, 0.07, 0.08);
      later(90, () => tone('square', 990, 970, 0.07, 0.08));
      later(180, () => tone('square', 1180, 1160, 0.09, 0.08));
    },
    // Stone.
    fall: () => {
      noise(0.9, 0.7, 160);
      noise(0.3, 0.4, 900);
      tone('sine', 90, 35, 0.8, 0.3);
    },
  };

  return {
    get on() {
      return on;
    },
    wasOn: remembered.on,
    mixer,
    async toggle() {
      if (!ctx) build();
      if (!ctx || !master) return false;
      on = !on;
      remember();
      if (on) {
        await ctx.resume();
        master.gain.setTargetAtTime(mixer.master, ctx.currentTime, 0.4);
        scheduleDrip();
      } else {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
        if (dripTimer !== null) window.clearTimeout(dripTimer);
        dripTimer = null;
      }
      return on;
    },
    setMixer(m) {
      Object.assign(mixer, m);
      remember();
      if (!ctx) return;
      if (master && on) master.gain.setTargetAtTime(mixer.master, ctx.currentTime, 0.05);
      if (ambientGain) ambientGain.gain.setTargetAtTime(mixer.ambient, ctx.currentTime, 0.05);
      if (sfxGain) sfxGain.gain.setTargetAtTime(mixer.sfx, ctx.currentTime, 0.05);
      music?.setLevel(mixer.music);
    },
    score(layers, held) {
      if (!on || !music) return;
      music.hold(held);
      music.follow(layers);
    },
    cue(name) {
      if (on) music?.cue(name);
    },
    react(events, heroDist, width) {
      if (!on || !ctx) return;
      for (const ev of events) {
        out = 'x' in ev ? placeAt(panOf(ev.x, width)) : sfxGain;
        switch (ev.kind) {
          case 'dig':
            noise(0.08, ev.gold ? 0.5 : 0.35, ev.gold ? 2400 : 1400);
            if (ev.gold) tone('sine', 2200, 2100, 0.25, 0.08);
            break;
          case 'heart':
            bell();
            break;
          case 'bay':
            bay(heroDist(ev.id, ev.x, ev.y));
            break;
          case 'hit':
            strike(strikerOf(ev.by?.kind ?? null), struckOf(ev.on));
            break;
          case 'death':
            tone('sawtooth', ev.hero ? 180 : 320, 60, 0.5, 0.12);
            break;
          case 'wave':
            tone('square', 110, 100, 1.2, 0.1);
            tone('square', 165, 150, 1.2, 0.07);
            break;
          case 'arrive':
            tone('sine', 300, 600, 0.3, 0.06);
            break;
          case 'named': {
            const cue = cueFor(ev.who);
            if (cue) music?.cue(cue);
            break;
          }
          case 'lift':
            tone('sine', 260, 520, 0.18, 0.12);
            break;
          case 'drop':
            noise(0.1, 0.35, 260);
            tone('sine', 180, 90, 0.16, 0.14);
            break;
          case 'rank':
            tone('triangle', 392, 392, 0.18, 0.1);
            tone('triangle', 587, 590, 0.5, 0.12);
            break;
          case 'horn':
            tone('sawtooth', 196, 194, 1.6, 0.1);
            tone('triangle', 294, 292, 1.4, 0.14);
            break;
          case 'word':
            WORD_SOUND[ev.word]();
            break;
          case 'rob':
            // Coin into a sack.
            for (let i = 0; i < 4; i++) later(i * 70, () => tone('sine', 1900 + 260 * (i % 3), 1800, 0.12, 0.07));
            break;
          case 'smash':
            noise(0.2, 0.4, 700);
            tone('square', 420, 140, 0.15, 0.07);
            break;
          case 'jail':
            // A door of bars, and the lock after it.
            noise(0.12, 0.5, 900);
            tone('square', 110, 82, 0.3, 0.09);
            tone('square', 1400, 1200, 0.05, 0.05);
            break;
          case 'fell':
            noise(0.35, 0.5, 180);
            tone('triangle', 196, 98, 1.2, 0.14);
            break;
          case 'whole':
            // The same fall, played upward.
            tone('triangle', 98, 392, 0.9, 0.16);
            tone('sawtooth', 147, 294, 0.9, 0.08);
            break;
          case 'snatch':
            tone('sine', 520, 180, 0.25, 0.14);
            noise(0.1, 0.3, 400);
            break;
          case 'glamour':
            tone('sine', 1320, 1760, 0.2, 0.05);
            break;
          case 'song':
            [392, 494, 587, 784].forEach((hz, i) => later(i * 160, () => tone('triangle', hz, hz, 0.7, 0.07)));
            break;
          case 'door':
            if (ev.what === 'key') tone('square', 260, 180, 0.08, 0.08);
            else if (ev.what === 'break') noise(0.45, 0.5, 260);
            else {
              noise(0.12, 0.22, ev.door === 'iron' ? 900 : 340);
              if (ev.door === 'iron') tone('triangle', 340, 320, 0.25, 0.06);
            }
            break;
          case 'spring':
            if (ev.engine === 'bell') bell();
            else if (ev.engine === 'snare') tone('square', 900, 300, 0.12, 0.1);
            else if (ev.engine === 'hoard') tone('triangle', 520, 180, 0.4, 0.1);
            else noise(0.25, 0.4, ev.engine === 'boulder' ? 180 : 500);
            break;
          case 'step': {
            // Louder in the open, and never more than ten a second across all mortals.
            const now = ctx.currentTime;
            if (now - lastStep < 0.1) break;
            lastStep = now;
            noise(0.04, 0.05 + 0.04 * ev.open, 300);
            break;
          }
        }
      }
      out = null;
    },
  };
}
