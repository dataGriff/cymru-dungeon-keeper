/** What the pictures drawn from the side have in common: the opening's, and the map's. One canvas pixel to an art pixel. */
import { alpha } from '../design/color';
import { B } from './colors';
import { hash2 } from './tiles';

/** Art pixels, across and down. */
export const SCENE_W = 192;
export const SCENE_H = 108;

export type Ctx = CanvasRenderingContext2D;
/** Draws the shot as it is `t` seconds in. `still`: held, so nothing flickers. */
export type Paint = (ctx: Ctx, t: number, still: boolean) => void;

export const layer = (): Ctx => {
  const c = document.createElement('canvas');
  c.width = SCENE_W;
  c.height = SCENE_H;
  return c.getContext('2d') as Ctx;
};
export const rect = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
export const pick = <T>(from: readonly T[], x: number, y: number, salt = 0): T => from[Math.floor(hash2(x, y, salt) * from.length)] as T;

// ---------- light ----------

export interface Lamp {
  x: number;
  y: number;
  r: number;
  color: string;
  /** 0..1 */
  strength?: number;
}

const lightLayer: { ctx: Ctx | null } = { ctx: null };

/** The hall's own way of lighting itself, laid on its side: the dark, lamps added to it, and the whole multiplied on. */
export function light(ctx: Ctx, dark: string, lamps: readonly Lamp[]): void {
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
export const waver = (t: number, phase: number, still: boolean): number => (still ? 1 : 0.92 + 0.05 * Math.sin(t * 7 + phase * 2.1) + 0.03 * Math.sin(t * 11.3 + phase));

// ---------- stone ----------

/** Courses of brick, `h` deep, each with a lit upper edge. */
export function bricks(ctx: Ctx, x0: number, y0: number, w: number, h: number, bw: number, bh: number): void {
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
export function rock(ctx: Ctx, y1: number): void {
  for (let y = 0; y < y1; y++)
    for (let x = 0; x < SCENE_W; x++) rect(ctx, pick(B.stone.shades, x >> 1, y >> 1, 3), x, y);
}
