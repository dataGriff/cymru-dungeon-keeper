/** Arawn's hall from the side, and who may be in it: for the pictures at either end of the story. */
import { B } from './colors';
import { type Run, outlined, runs } from './figures';
import { type PixelName, drawPixels, paletteOf, pixelMap } from './pixels';
import { type BeastPose, drawBeast } from './sprites';
import { type Ctx, type Lamp, type Paint, SCENE_H, SCENE_W, bricks, layer, light, pick, rect, rock } from './stage';
import { hash2 } from './tiles';

export const FLOOR = 82;

export const PILLARS = [14, 60, 122, 168] as const;

/** The hall from the side: rock, pillars and the arches between them, and a paved floor. */
export function hall(ctx: Ctx): void {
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
export function dais(ctx: Ctx, x: number, y: number): void {
  for (const [half, up] of [
    [18, 3],
    [13, 6],
    [7, 14],
  ] as const) {
    bricks(ctx, x - half, y - up, half * 2, up, 6, 4);
    rect(ctx, B.stone.faceTop, x - half, y - up, half * 2, 1);
  }
}

export const TORCHES = PILLARS.map((x) => ({ x: x + 5, y: 44 }));

export function torch(ctx: Ctx, x: number, y: number, t: number, phase: number, lit: boolean, still: boolean): void {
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
export function smoke(ctx: Ctx, x: number, y: number, since: number): void {
  if (since < 0 || since > 1.8) return;
  for (let i = 0; i < 5; i++) {
    const up = since * 9 + i * 2;
    rect(ctx, B.fx.dust[i % 2] as string, x + Math.sin(up / 3 + i) * (1 + since), y - 2 - up, 1, 1);
  }
}

export const embers = (ctx: Ctx, x: number, y: number, t: number, n: number, wide: number): void => {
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

export type Stride = 'stand' | 'reach' | 'gather';
const WIDE = pixelMap('arawn.stand').rows[0]!.length + 2;
/** Arawn on his horse, its hooves at `y` and its tail end at `x`, or its nose if he faces left. */
export function arawn(ctx: Ctx, x: number, y: number, stride: Stride, facing: 1 | -1 = 1): void {
  const name = `arawn.${stride}` as const;
  const top = y - pixelMap(name).rows.length;
  for (const [rx, ry, w, h, c] of figure(name)) rect(ctx, c, x + (facing === 1 ? rx : WIDE - rx - w), top + ry, w, h);
}
export const hound = (ctx: Ctx, x: number, y: number, t: number, moving: boolean, tints: BeastPose['tints'] = [], facing: 1 | -1 = 1): void => drawBeast(ctx, 'cwn', Math.round(x), y, 1, { t, moving, facing, tints });

export const HEART = { x: 38, y: FLOOR } as const;
/** `out`: it has been struck, and there is no light in it. */
export function heart(ctx: Ctx, t: number, keys: boolean, out = false): void {
  drawPixels(ctx, 'gem.heart', HEART.x - 4, HEART.y - 22, 1, out ? { color: B.stone.edgeLit } : t % 1.4 < 0.7 ? { variant: 'lit' } : {});
  if (keys) {
    rect(ctx, B.gate.bars, HEART.x + 1, HEART.y - 21, 3, 1);
    rect(ctx, B.gate.bars, HEART.x + 4, HEART.y - 20, 1, 4);
    rect(ctx, B.gold, HEART.x + 4, HEART.y - 16, 1, 4);
    rect(ctx, B.gate.bars, HEART.x + 2, HEART.y - 15, 1, 3);
  }
}
export const glow = (t: number, still: boolean, strength = 1): Lamp => ({ x: HEART.x, y: HEART.y - 18, r: 62, color: B.light.heart, strength: strength * (still ? 1 : 0.92 + 0.08 * Math.sin(t * 4.5)) });

// ---------- the Heart, close to ----------

/** Seconds in that the keys are hung on it, where it was out: they swing a little from then. */
const HUNG = 6;
/** Where it has been struck, in its own pixels. */
const MARKS = [[2, 2], [2.5, 3], [3, 4], [6, 1], [5.5, 2], [6, 3], [5.5, 4], [6, 5]] as const;
/** The Heart, close to: everything is four times the size, the stone as well. */
export interface Near {
  /** The marks of steel on it. */
  marked?: boolean;
  /** It is out, and comes alight again after a while. */
  out?: boolean;
}
export function closeTo({ marked = false, out = false }: Near = {}): Paint {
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
    /** How much light there is in it. */
    const lit = out ? Math.min(1, Math.max(0, (t - 2.5) / 3)) : 1;
    if (lit < 1) drawPixels(ctx, 'gem.heart', 19 * BIG, 11 * BIG, BIG, { color: B.stone.edgeLit });
    ctx.globalAlpha = lit;
    drawPixels(ctx, 'gem.heart', 19 * BIG, 11 * BIG, BIG, !still && t % 1.4 < 0.7 ? { variant: 'lit' } : {});
    ctx.globalAlpha = 1;
    if (marked) for (const [x, y] of MARKS) rect(ctx, B.ink, (19 + x) * BIG, (11 + y) * BIG, BIG / 2, BIG);
    // They have not quite stopped swinging.
    const hung = out ? t - HUNG : t;
    const swing = still || hung > 2.4 ? 0 : Math.round(Math.sin(hung * 6) * (1 - hung / 2.4));
    const rows = pixelMap('scene.keys').rows;
    const palette = paletteOf('scene.keys');
    if (hung >= 0) rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && rect(ctx, palette[ch] as string, (23 + x + (y > 8 ? swing : 0)) * BIG, (10 + y) * BIG, BIG, BIG)));
    light(ctx, B.light.ambient, [
      { x: 96, y: 62, r: 120, color: B.light.heart, strength: lit * (still ? 1 : 0.92 + 0.08 * Math.sin(t * 4.5)) },
      { x: 128, y: 60, r: 60, color: B.light.mortal, strength: 0.7 },
    ]);
    const shine = still ? 1.2 : t % 3.2;
    if (hung >= 0 && shine > 1 && shine < 1.45) {
      rect(ctx, B.glint, 29 * BIG, 17 * BIG, BIG, BIG);
      rect(ctx, B.glint, 28 * BIG + 2, 17 * BIG + 1, BIG * 2, 2);
      rect(ctx, B.glint, 29 * BIG + 1, 16 * BIG + 2, 2, BIG * 2);
    }
    if (!still && lit > 0.5) embers(ctx, 96, 70, t, 12, 90);
  };
}
