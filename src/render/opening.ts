/**
 * The pictures of the opening, drawn at one canvas pixel to an art pixel
 * from the figures, the pixel maps and the board's own colours. Each shot is
 * painted once behind and then moved over the top by its own clock, so any
 * moment of it can be drawn on its own.
 */
import { alpha } from '../design/color';
import { B } from './colors';
import { type Run, outlined, runs } from './figures';
import { type PixelName, drawPixels, paletteOf, pixelMap } from './pixels';
import { type BeastPose, drawBeast } from './sprites';
import { hash2 } from './tiles';

/** Art pixels, across and down. */
export const SCENE_W = 192;
export const SCENE_H = 108;
const FLOOR = 82;

type Ctx = CanvasRenderingContext2D;
/** Draws the shot as it is `t` seconds in. `still`: held, so nothing flickers. */
export type Paint = (ctx: Ctx, t: number, still: boolean) => void;

const layer = (): Ctx => {
  const c = document.createElement('canvas');
  c.width = SCENE_W;
  c.height = SCENE_H;
  return c.getContext('2d') as Ctx;
};
const rect = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const pick = <T>(from: readonly T[], x: number, y: number, salt = 0): T => from[Math.floor(hash2(x, y, salt) * from.length)] as T;

// ---------- light ----------

interface Lamp {
  x: number;
  y: number;
  r: number;
  color: string;
  /** 0..1 */
  strength?: number;
}

const lightLayer: { ctx: Ctx | null } = { ctx: null };

/** The hall's own way of lighting itself, laid on its side: the dark, lamps added to it, and the whole multiplied on. */
function light(ctx: Ctx, dark: string, lamps: readonly Lamp[]): void {
  const l = (lightLayer.ctx ??= layer());
  l.globalCompositeOperation = 'source-over';
  rect(l, dark, 0, 0, SCENE_W, SCENE_H);
  l.globalCompositeOperation = 'lighter';
  for (const { x, y, r, color, strength = 1 } of lamps) {
    if (strength <= 0) continue;
    const g = l.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, alpha(color, strength));
    g.addColorStop(0.45, alpha(color, strength * 0.45));
    g.addColorStop(1, alpha(color, 0));
    l.fillStyle = g;
    l.fillRect(0, 0, SCENE_W, SCENE_H);
  }
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(l.canvas, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}

/** A flame's own wavering, 0.85..1. */
const waver = (t: number, phase: number, still: boolean): number => (still ? 1 : 0.92 + 0.05 * Math.sin(t * 7 + phase * 2.1) + 0.03 * Math.sin(t * 11.3 + phase));

// ---------- stone ----------

/** Courses of brick, `h` deep, each with a lit upper edge. */
function bricks(ctx: Ctx, x0: number, y0: number, w: number, h: number, bw: number, bh: number): void {
  rect(ctx, B.stone.faceFoot, x0, y0, w, h);
  for (let row = 0; row * bh < h; row++) {
    const shift = row % 2 ? Math.floor(bw / 2) : 0;
    for (let col = -1; col * bw < w; col++) {
      const x = x0 + col * bw + shift;
      const left = Math.max(x0, x);
      const right = Math.min(x0 + w, x + bw - 1);
      const deep = Math.min(bh - 1, h - row * bh);
      if (right <= left || deep <= 0) continue;
      rect(ctx, pick(B.stone.face, col, row, y0), left, y0 + row * bh, right - left, deep);
      rect(ctx, B.stone.lip, left, y0 + row * bh, right - left, 1);
    }
  }
}

/** Rough rock, a shade to each few pixels. */
function rock(ctx: Ctx, y1: number): void {
  for (let y = 0; y < y1; y++)
    for (let x = 0; x < SCENE_W; x++) rect(ctx, pick(B.stone.shades, x >> 1, y >> 1, 3), x, y);
}

const PILLARS = [14, 60, 122, 168] as const;

/** The hall from the side: rock, pillars and the arches between them, and a paved floor. */
function hall(ctx: Ctx): void {
  rock(ctx, FLOOR);
  // The arches, darker the further in.
  for (let i = 0; i <= PILLARS.length; i++) {
    const left = (PILLARS[i - 1] ?? -32) + 10;
    const right = PILLARS[i] ?? SCENE_W + 22;
    const mid = (left + right) / 2;
    const half = (right - left) / 2;
    for (let x = left; x < right; x++) {
      const top = 24 - Math.round(Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) * 14);
      rect(ctx, B.stone.shades[0], x, top, 1, FLOOR - top);
      rect(ctx, B.stone.lip, x, top - 1);
    }
  }
  // Something of the wall behind.
  for (let y = 12; y < FLOOR; y += 5)
    for (let x = 0; x < SCENE_W; x += 9) if (hash2(x, y, 8) > 0.55) rect(ctx, B.stone.lit[1], x + (y % 2) * 4, y, 7, 3);
  for (const x of PILLARS) {
    bricks(ctx, x, 20, 10, FLOOR - 20, 6, 5);
    rect(ctx, B.stone.faceTop, x, 20, 1, FLOOR - 20);
    rect(ctx, B.stone.faceTop, x - 2, 18, 14, 2);
    rect(ctx, B.stone.face[0], x - 1, FLOOR - 3, 12, 3);
  }
  bricks(ctx, 0, FLOOR, SCENE_W, SCENE_H - FLOOR, 18, 7);
  rect(ctx, B.stone.faceTop, 0, FLOOR, SCENE_W, 1);
}

/** Steps, and the Heart on them. `x` is the middle, `y` the floor. */
function dais(ctx: Ctx, x: number, y: number): void {
  for (const [half, up] of [
    [18, 3],
    [13, 6],
    [7, 14],
  ] as const) {
    bricks(ctx, x - half, y - up, half * 2, up, 6, 4);
    rect(ctx, B.stone.faceTop, x - half, y - up, half * 2, 1);
  }
}

const TORCHES = PILLARS.map((x) => ({ x: x + 5, y: 44 }));

function torch(ctx: Ctx, x: number, y: number, t: number, phase: number, lit: boolean, still: boolean): void {
  rect(ctx, B.lair.edge, x - 1, y, 2, 7);
  rect(ctx, B.gate.bars, x - 2, y, 4, 1);
  if (!lit) return;
  const [ember, bright] = B.fx.embers;
  const lean = still ? 0 : Math.round(Math.sin(t * 6 + phase));
  rect(ctx, ember, x - 2, y - 3, 4, 3);
  rect(ctx, ember, x - 1 + lean, y - 6, 2, 3);
  rect(ctx, bright, x - 1, y - 3, 2, 2);
}

/** A wisp of smoke from a torch that went out `since` seconds ago. */
function smoke(ctx: Ctx, x: number, y: number, since: number): void {
  if (since < 0 || since > 1.8) return;
  for (let i = 0; i < 5; i++) {
    const up = since * 9 + i * 2;
    rect(ctx, B.fx.dust[i % 2] as string, x + Math.sin(up / 3 + i) * (1 + since), y - 2 - up, 1, 1);
  }
}

const embers = (ctx: Ctx, x: number, y: number, t: number, n: number, wide: number): void => {
  for (let i = 0; i < n; i++) {
    const life = (t * (0.18 + hash2(i, 1) * 0.15) + hash2(i, 2)) % 1;
    rect(ctx, pick(B.fx.embers, i, 3), x + (hash2(i, 4) - 0.5) * wide + Math.sin(t + i) * 2, y - life * 40);
  }
};

// ---------- who is in it ----------

const drawn = new Map<PixelName, Run[]>();
function figure(name: PixelName): Run[] {
  let r = drawn.get(name);
  if (!r) {
    const palette = paletteOf(name);
    r = runs(outlined(pixelMap(name).rows.map((row) => [...`.${row}.`].map((ch) => palette[ch] ?? null)), B.ink));
    drawn.set(name, r);
  }
  return r;
}

type Stride = 'stand' | 'reach' | 'gather';
/** Arawn on his horse, its hooves at `y`. */
function arawn(ctx: Ctx, x: number, y: number, stride: Stride, wash?: string): void {
  const name = `arawn.${stride}` as const;
  const top = y - pixelMap(name).rows.length;
  for (const pass of wash ? [null, wash] : [null]) for (const [rx, ry, w, h, c] of figure(name)) rect(ctx, pass ?? c, x + rx, top + ry, w, h);
}
const hound = (ctx: Ctx, x: number, y: number, t: number, moving: boolean, tints: BeastPose['tints'] = []): void => drawBeast(ctx, 'cwn', Math.round(x), y, 1, { t, moving, facing: 1, tints });

const HEART = { x: 38, y: FLOOR } as const;
function heart(ctx: Ctx, t: number, keys: boolean): void {
  drawPixels(ctx, 'gem.heart', HEART.x - 4, HEART.y - 22, 1, t % 1.4 < 0.7 ? { variant: 'lit' } : {});
  if (keys) {
    rect(ctx, B.gate.bars, HEART.x + 1, HEART.y - 21, 3, 1);
    rect(ctx, B.gate.bars, HEART.x + 4, HEART.y - 20, 1, 4);
    rect(ctx, B.gold, HEART.x + 4, HEART.y - 16, 1, 4);
    rect(ctx, B.gate.bars, HEART.x + 2, HEART.y - 15, 1, 3);
  }
}
const glow = (t: number, still: boolean, strength = 1): Lamp => ({ x: HEART.x, y: HEART.y - 18, r: 62, color: B.light.heart, strength: strength * (still ? 1 : 0.92 + 0.08 * Math.sin(t * 4.5)) });

// ---------- the five shots ----------

function inTheHall(): Paint {
  const back = layer();
  hall(back);
  dais(back, HEART.x, HEART.y);
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    TORCHES.forEach((p, i) => torch(ctx, p.x, p.y, t, i, true, still));
    heart(ctx, t, false);
    // Near the end he turns the horse out of the hall, and they get up and go with him.
    const off = Math.max(0, t - 5);
    const gone = off * off * 14 + off * 10;
    hound(ctx, 78 + gone * 0.8, FLOOR + 3, t, off > 0);
    hound(ctx, 172 + gone, FLOOR + 2, t + 0.3, off > 0);
    arawn(ctx, 104 + gone, FLOOR + 6, off > 0 ? (Math.floor(t * 6) % 2 ? 'reach' : 'gather') : 'stand');
    hound(ctx, 148 + gone * 1.1, FLOOR + 16, t + 0.6, off > 0);
    hound(ctx, 92 + gone * 0.9, FLOOR + 19, t + 0.1, off > 0);
    light(ctx, B.light.ambient, [glow(t, still), ...TORCHES.map((p, i) => ({ x: p.x, y: p.y, r: 96, color: B.light.mortal, strength: 0.9 * waver(t, i, still) }))]);
    if (!still) embers(ctx, HEART.x, HEART.y - 14, t, 9, 26);
  };
}

/** The line of a hill at `x`: `rough` of it, and never the same twice. */
const ridge = (x: number, base: number, rough: number, salt: number): number => Math.round(base + Math.sin(x / 23 + salt) * rough + Math.sin(x / 9 + salt * 2.7) * rough * 0.3);

function theHunt(): Paint {
  const back = layer();
  const O = B.outdoors;
  O.sky.forEach((c, i) => rect(back, c, 0, i * 20, SCENE_W, 34));
  // One band of sky is stippled into the next.
  for (let i = 1; i < O.sky.length; i++)
    for (let y = 0; y < 6; y++) for (let x = 0; x < SCENE_W; x++) if (hash2(x, y, i) > (y + 1) / 7) rect(back, O.sky[i - 1] as string, x, i * 20 + y);
  for (let i = 0; i < 70; i++) rect(back, i % 4 ? O.moonShade : O.star, hash2(i, 1, 9) * SCENE_W, hash2(i, 2, 9) * 56);
  for (let y = -13; y <= 13; y++)
    for (let x = -13; x <= 13; x++) {
      const d = Math.hypot(x, y);
      if (d <= 12.6) rect(back, hash2(x >> 2, y >> 2, 5) > 0.68 || (d > 11 && x < 0) ? O.moonShade : O.moon, 140 + x, 26 + y);
    }
  const far = O.hills[0] as string;
  for (let x = 0; x < SCENE_W; x++) rect(back, far, x, ridge(x, 62, 7, 1), 1, SCENE_H);
  const breeze = (ctx: Ctx, t: number, base: number, rough: number, salt: number, speed: number, color: string, edge: string): void => {
    for (let x = 0; x < SCENE_W; x++) {
      const at = Math.floor(x + t * speed);
      const y = ridge(at, base, rough, salt) - (hash2(at, salt) > 0.7 ? 1 : 0);
      rect(ctx, color, x, y, 1, SCENE_H - y);
      rect(ctx, edge, x, y);
    }
  };
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    breeze(ctx, t, 74, 5, 2, 9, O.hills[1] as string, far);
    // They come up from the left, and the land goes by under them.
    const lead = still ? 0 : Math.round((1 - Math.min(1, t / 1.6)) ** 2 * -150 + Math.max(0, t - 5) ** 2 * 26);
    const wash = [{ color: O.night, alpha: 0.35 }];
    const beat = Math.floor(t * 7);
    const run = (x: number, y: number, phase: number): void => hound(ctx, x + lead, y - ((beat + phase) % 3 === 0 ? 1 : 0), t + phase * 0.2, true, wash);
    const ground = 90;
    run(30, ground - 1, 0);
    run(52, ground, 1);
    arawn(ctx, 74 + lead, ground + 1 - (beat % 2), beat % 2 ? 'reach' : 'gather');
    run(120, ground, 2);
    run(141, ground - 1, 1);
    run(161, ground, 0);
    breeze(ctx, t, 91, 1.5, 4, 46, O.hills[2] as string, O.grass);
    light(ctx, O.night, [{ x: 140, y: 26, r: 190, color: O.moon, strength: 0.75 }]);
  };
}

/** Close to: everything is four times the size, the stone as well. */
function theKeys(): Paint {
  const BIG = 4;
  const back = layer();
  const small = layer();
  for (let y = 0; y < 27; y++) for (let x = 0; x < 48; x++) rect(small, pick(B.stone.shades, x, y, 6), x, y);
  bricks(small, 12, 19, 24, 8, 7, 4);
  rect(small, B.stone.faceTop, 12, 19, 24, 1);
  bricks(small, 6, 24, 36, 3, 7, 4);
  rect(small, B.stone.faceTop, 6, 24, 36, 1);
  back.imageSmoothingEnabled = false;
  back.drawImage(small.canvas, 0, 0, SCENE_W * BIG, SCENE_H * BIG);
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    drawPixels(ctx, 'gem.heart', 19 * BIG, 11 * BIG, BIG, !still && t % 1.4 < 0.7 ? { variant: 'lit' } : {});
    // They have not quite stopped swinging.
    const swing = still || t > 2.4 ? 0 : Math.round(Math.sin(t * 6) * (1 - t / 2.4));
    const rows = pixelMap('scene.keys').rows;
    const palette = paletteOf('scene.keys');
    rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && rect(ctx, palette[ch] as string, (23 + x + (y > 8 ? swing : 0)) * BIG, (10 + y) * BIG, BIG, BIG)));
    light(ctx, B.light.ambient, [
      { x: 96, y: 62, r: 120, color: B.light.heart, strength: still ? 1 : 0.92 + 0.08 * Math.sin(t * 4.5) },
      { x: 128, y: 60, r: 60, color: B.light.mortal, strength: 0.7 },
    ]);
    const shine = still ? 1.2 : t % 3.2;
    if (shine > 1 && shine < 1.45) {
      rect(ctx, B.glint, 29 * BIG, 17 * BIG, BIG, BIG);
      rect(ctx, B.glint, 28 * BIG + 2, 17 * BIG + 1, BIG * 2, 2);
      rect(ctx, B.glint, 29 * BIG + 1, 16 * BIG + 2, 2, BIG * 2);
    }
    if (!still) embers(ctx, 96, 70, t, 12, 90);
  };
}

/** When each torch goes out, from the stair inwards. */
const OUT = [4.6, 3.6, 2.6, 1.6] as const;

function theQuiet(): Paint {
  const back = layer();
  hall(back);
  dais(back, HEART.x, HEART.y);
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    TORCHES.forEach((p, i) => {
      const out = OUT[i] as number;
      torch(ctx, p.x, p.y, t, i, t < out, still);
      if (!still) smoke(ctx, p.x, p.y, t - out);
    });
    heart(ctx, still ? 1 : t, true);
    // One drip, and what it does to the quiet.
    const fall = (t % 3) * 1.4;
    if (!still && fall < 1) rect(ctx, B.pool.ripple, 97, 20 + fall * fall * 70);
    else if (!still && fall < 1.8) rect(ctx, B.pool.ripple, 97 - (fall - 1) * 6, 90, 1 + Math.round((fall - 1) * 12), 1);
    light(ctx, B.light.ambient, [
      glow(t, still),
      ...TORCHES.map((p, i) => ({ x: p.x, y: p.y, r: 96, color: B.light.mortal, strength: Math.max(0, Math.min(1, ((OUT[i] as number) - t) * 4)) * 0.9 * waver(t, i, still) })),
    ]);
  };
}

const STEP_W = 12;
const STEP_H = 5;
/** The step at `x`, and how high its top is: they go up to the right. */
const stepAt = (x: number): number => SCENE_H - 8 - Math.floor(x / STEP_W) * STEP_H;

function theStair(): Paint {
  const back = layer();
  rock(back, SCENE_H);
  // The way they came in, and the day behind it.
  for (let x = 152; x < SCENE_W; x++) {
    const top = 2 + Math.round((1 - Math.sqrt(Math.max(0, 1 - ((x - 178) / 26) ** 2))) * 20);
    rect(back, B.gate.daylight[0] as string, x, top, 1, 60);
    if (x > 157) rect(back, B.gate.daylight[1] as string, x, top + 5, 1, 60);
    if (x > 163) rect(back, B.gate.shimmer, x, top + 11, 1, 60);
  }
  for (let i = 0; i * STEP_W < SCENE_W; i++) {
    const x = i * STEP_W;
    bricks(back, x, stepAt(x), STEP_W, SCENE_H, STEP_W, STEP_H);
    rect(back, B.stone.faceTop, x, stepAt(x), STEP_W, 1);
    rect(back, B.stone.dark, x, stepAt(x) + 1, 1, STEP_H - 1);
  }
  const WHO = [
    { kind: 'knight', behind: 0 },
    { kind: 'levy', behind: 22 },
    { kind: 'priest', behind: 42 },
    { kind: 'levy', behind: 62 },
  ] as const;
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    // A step, a stop, a step: nobody hurries down a stair like this one.
    const beat = t * 1.5;
    const along = (Math.floor(beat) + Math.min(1, (beat % 1) * 1.8)) * 9;
    const from = 178 - along;
    const lamps: Lamp[] = [{ x: 186, y: 20, r: 120, color: B.light.gate, strength: 0.95 }];
    for (const { kind, behind } of WHO) {
      const x = Math.round(from + behind);
      if (x > SCENE_W + 8) continue;
      const y = stepAt(Math.max(0, x)) + 1;
      drawBeast(ctx, kind, x, y, 1, { t, facing: -1, moving: !still && (beat % 1) * 1.8 < 1, tints: [{ color: B.ink, alpha: 0.35 }] });
      if (kind !== 'levy') lamps.push({ x: x - 5, y: y - 9, r: kind === 'knight' ? 40 : 30, color: B.light.mortal, strength: 0.75 });
    }
    light(ctx, B.light.ambient, lamps);
  };
}

/** Paints its background when it is asked for, in the colours of the day. */
export const OPENING_PAINTERS = { hall: inTheHall, hunt: theHunt, keys: theKeys, quiet: theQuiet, stair: theStair } as const satisfies Record<string, () => Paint>;
