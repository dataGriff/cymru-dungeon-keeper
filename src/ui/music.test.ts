import { describe, expect, it } from 'vitest';
import { createMusic } from './music';
import { SILENCE, STEP, TITLE } from './score';

/** As much of an AudioContext as the music uses, with a clock that is moved by hand. */
function stage() {
  const starts: number[] = [];
  const gains: { value: number; to: number[] }[] = [];
  const param = () => {
    const p = { value: 0, to: [] as number[], setValueAtTime: () => p, exponentialRampToValueAtTime: () => p, setTargetAtTime: (v: number) => (p.to.push(v), (p.value = v), p) };
    return p;
  };
  const node = (more: object = {}) => ({ connect: (n: unknown) => n, ...more });
  const source = () => node({ frequency: param(), start: (t: number) => starts.push(t), stop: () => undefined });
  const ctx = {
    currentTime: 0,
    sampleRate: 1000,
    createGain: () => {
      const gain = param();
      gains.push(gain);
      return node({ gain });
    },
    createOscillator: source,
    createBufferSource: source,
    createBiquadFilter: () => node({ frequency: param() }),
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
  };
  const music = createMusic(ctx as unknown as AudioContext, node() as unknown as AudioNode, 0.5);
  /** Frames for so many seconds. */
  const run = (seconds: number, layers = TITLE): void => {
    for (const end = ctx.currentTime + seconds; ctx.currentTime < end; ctx.currentTime += 1 / 60) music.follow(layers);
  };
  return { ctx, music, run, starts, gains };
}

describe('playing it', () => {
  it('writes notes a little ahead, in order, on the beat', () => {
    const { music, run, starts } = stage();
    music.hold(false);
    run(10);
    const beats = [...new Set(starts)];
    expect(beats.length).toBeGreaterThan(20);
    expect(beats).toEqual([...beats].sort((a, b) => a - b));
    for (const t of beats) expect(Math.abs((t - beats[0]!) / STEP - Math.round((t - beats[0]!) / STEP))).toBeLessThan(1e-6);
    expect(Math.max(...beats)).toBeLessThan(10.5);
  });

  it('writes nothing while the hall is held, shuts what is sounding, and goes on afterwards', () => {
    const { ctx, music, run, starts, gains } = stage();
    music.hold(false);
    run(3);
    const before = starts.length;
    music.hold(true);
    expect(gains[1]!.value).toBe(0);
    run(5);
    expect(starts).toHaveLength(before);
    music.hold(false);
    expect(gains[1]!.value).toBe(1);
    run(2);
    expect(starts.length).toBeGreaterThan(before);
    expect(starts[before]!).toBeGreaterThan(ctx.currentTime - 2.1);
  });

  it('does not play what it missed all at once when a frame is late', () => {
    const { ctx, music, run, starts } = stage();
    music.hold(false);
    run(1);
    const before = starts.length;
    ctx.currentTime += 60;
    music.follow(TITLE);
    expect(starts.length - before).toBeLessThan(10);
    for (const t of starts.slice(before)) expect(t).toBeGreaterThanOrEqual(ctx.currentTime);
  });

  it('is quiet when no layer is wanted, but for a cue, which everything steps back for', () => {
    const { music, run, starts, gains } = stage();
    music.hold(false);
    run(3, SILENCE);
    expect(starts).toEqual([]);
    music.cue('hafgan');
    expect(starts.length).toBeGreaterThan(5);
    expect(gains[2]!.to).toEqual([0.25, 1]);
  });
});
