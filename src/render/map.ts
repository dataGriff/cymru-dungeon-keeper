/**
 * The way down: Annwn cut through, with the five halls one below the next
 * and the stair between them. Drawn as the opening is, at one canvas pixel
 * to an art pixel.
 */
import { CAMPAIGN } from '../data/levels';
import { B } from './colors';
import { drawPixels } from './pixels';
import { drawBeast } from './sprites';
import { type Ctx, type Lamp, SCENE_H, SCENE_W, bricks, layer, light, pick, rect, waver } from './stage';
import { hash2 } from './tiles';

interface Hall {
  /** Its left edge, its floor, and its width. */
  x: number;
  floor: number;
  w: number;
}
const TALL = 20;
/** From side to side down the hill, so that a stair can run between each and the next. */
export const HALLS: readonly Hall[] = [
  { x: 18, floor: 34, w: 60 },
  { x: 114, floor: 52, w: 60 },
  { x: 18, floor: 70, w: 60 },
  { x: 114, floor: 88, w: 60 },
  { x: 6, floor: 106, w: 72 },
];
/** A hall's place in the picture, in hundredths of it: for the button laid over it. */
export const placeOf = (i: number): { left: number; top: number; width: number; height: number } => {
  const h = HALLS[i] as Hall;
  return { left: (h.x / SCENE_W) * 100, top: ((h.floor - TALL) / SCENE_H) * 100, width: (h.w / SCENE_W) * 100, height: ((TALL + 2) / SCENE_H) * 100 };
};

type Point = readonly [x: number, y: number];
const standing = (i: number): Point => {
  const h = HALLS[i] as Hall;
  return [h.x + Math.round(h.w / 2), h.floor];
};
/** The way down to a hall from the one above it, or from under the cairn. */
export function wayTo(i: number): Point[] {
  const to = standing(i);
  if (i === 0) return [[to[0], 11], to];
  const a = HALLS[i - 1] as Hall;
  const b = HALLS[i] as Hall;
  const right = b.x > a.x;
  return [standing(i - 1), [right ? a.x + a.w : a.x, a.floor], [right ? b.x : b.x + b.w, b.floor], to];
}
/** Art pixels a second. */
const PACE = 42;
const lengths = (way: readonly Point[]): number[] => way.slice(1).map(([x, y], i) => Math.hypot(x - (way[i] as Point)[0], y - (way[i] as Point)[1]));
export const secondsTo = (i: number): number => lengths(wayTo(i)).reduce((a, b) => a + b, 0) / PACE;
/** Where on the way to a hall the steward is, `t` seconds after setting out. */
export function whereabouts(i: number, t: number): Point {
  const way = wayTo(i);
  let left = t * PACE;
  for (const [n, len] of lengths(way).entries()) {
    const [x0, y0] = way[n] as Point;
    const [x1, y1] = way[n + 1] as Point;
    if (left < len) return [x0 + ((x1 - x0) * left) / len, y0 + ((y1 - y0) * left) / len];
    left -= len;
  }
  return way.at(-1) as Point;
}

export interface MapState {
  /** How many halls can be gone to. */
  open: number;
  /** Those that have been kept. */
  kept: readonly boolean[];
  /** The hall chosen, and seconds since the steward set out for it, or null if already there. */
  at: number;
  going: number | null;
}

/** The hill, the halls and the stairs between, with nobody in them. */
function hill(): Ctx {
  const c = layer();
  const O = B.outdoors;
  rect(c, O.sky[1], 0, 0, SCENE_W, 14);
  rect(c, O.sky[0], 0, 0, SCENE_W, 4);
  for (let i = 0; i < 26; i++) rect(c, i % 3 ? O.moonShade : O.star, hash2(i, 1, 5) * SCENE_W, hash2(i, 2, 5) * 7);
  for (let x = 0; x < SCENE_W; x++) {
    const top = Math.round(12 - 5 * Math.exp(-(((x - 48) / 34) ** 2)) + Math.sin(x / 11));
    for (let y = top; y < SCENE_H; y++) rect(c, pick(y > 74 ? B.stone.lit : B.stone.face, x >> 1, y >> 1, 4), x, y);
    rect(c, O.grass, x, top, 1, 2);
  }
  // The cairn, with the way in under it.
  for (const [x, y, w] of [[41, 5, 5], [51, 5, 5], [42, 3, 6], [49, 3, 5], [44, 1, 8]] as const) {
    rect(c, B.portal.stones[0], x, y, w, 2);
    rect(c, B.stone.edgeLit, x, y, w - 1, 1);
  }
  // What each hall is cut from. The seam, and what is left in it; and water, finding its way down.
  for (let i = 0; i < 26; i++) {
    const x = 106 + hash2(i, 1, 7) * 76;
    const y = 27 + hash2(i, 2, 7) * 30;
    rect(c, i % 3 ? B.goldDark : B.gold, x, y, 1 + (i % 2), 1);
  }
  for (let i = 0; i < 9; i++) rect(c, B.pool.shallow, 4 + hash2(i, 1, 8) * 82, 56 + hash2(i, 2, 8) * 18, 1, 2 + (i % 3));
  HALLS.forEach((h, i) => {
    const [, ...turns] = wayTo(i);
    if (i === 0) rect(c, B.stone.crack, 46, 7, 5, 10);
    else {
      const [[x0, y0], [x1, y1]] = [turns[0] as Point, turns[1] as Point];
      const step = Math.sign(x1 - x0);
      for (let x = x0; x !== x1; x += step) {
        const y = y0 + Math.floor((Math.abs(x - x0) / Math.abs(x1 - x0)) * ((y1 - y0) / 2)) * 2;
        const at = step > 0 ? x : x - 1;
        rect(c, B.stone.crack, at, y - 11, 1, 11);
        rect(c, B.stone.faceTop, at, y, 1, 1);
        rect(c, B.stone.face[1], at, y + 1, 1, 2);
      }
    }
    // The hall itself, its corners knocked off.
    for (let x = 0; x < h.w; x++) {
      const arch = x < 3 ? 3 - x : x >= h.w - 3 ? x - h.w + 4 : 0;
      rect(c, B.stone.shades[0], h.x + x, h.floor - TALL + arch, 1, TALL - arch);
    }
    for (let y = 4; y < TALL - 3; y += 4) for (let x = 3; x < h.w - 8; x += 7) if (hash2(x, y, i) > 0.5) rect(c, B.stone.lit[2], h.x + x + (y % 8 ? 3 : 0), h.floor - TALL + y, 5, 2);
    bricks(c, h.x, h.floor, h.w, 3, 8, 3);
    rect(c, B.stone.faceTop, h.x, h.floor, h.w, 1);
  });
  return c;
}

/** What makes each hall itself, for whoever has got as far as it. */
const FURNISH: readonly ((c: Ctx, h: Hall, t: number, still: boolean) => Lamp[])[] = [
  (c, h, t) => {
    drawBeast(c, 'cwn', h.x + 12, h.floor, 1, { t, sleeping: true });
    return [];
  },
  (c, h, t) => {
    for (const [dx, dy] of [[0, 4], [5, 4], [2, 7]] as const) drawPixels(c, 'pile.gold', h.x + 48 + dx, h.floor - dy, 1);
    drawBeast(c, 'coblyn', h.x + 42, h.floor, 1, { t });
    return [{ x: h.x + 52, y: h.floor - 6, r: 24, color: B.light.treasury, strength: 0.6 }];
  },
  (c, h, t, still) => {
    rect(c, B.pool.deep[1], h.x + 2, h.floor, 24, 3);
    rect(c, B.pool.shallow, h.x + 2, h.floor, 24, 1);
    const at = still ? 6 : Math.floor(t * 5) % 20;
    rect(c, B.pool.ripple, h.x + 3 + at, h.floor, 3, 1);
    drawBeast(c, 'afanc', h.x + 13, h.floor + 1, 1, { t });
    return [{ x: h.x + 13, y: h.floor - 4, r: 30, color: B.light.pool, strength: 0.8 }];
  },
  (c, h, t, still) => {
    drawBeast(c, 'teg', h.x + 46, h.floor, 1, { t, facing: -1 });
    for (let i = 0; i < 6; i++) {
      const life = still ? hash2(i, 3) : (t * 0.2 + hash2(i, 3)) % 1;
      rect(c, B.fx.awen[i % 2] as string, h.x + 34 + hash2(i, 4) * 22, h.floor - 2 - life * 14);
    }
    return [{ x: h.x + 46, y: h.floor - 8, r: 30, color: B.light.teg, strength: 0.7 }];
  },
  (c, h) => {
    // The Gate he will come home by.
    const x = h.x + 12;
    rect(c, B.gate.lintel, x - 2, h.floor - 17, 18, 2);
    rect(c, B.gate.jamb[0], x - 2, h.floor - 15, 2, 15);
    rect(c, B.gate.jamb[0], x + 14, h.floor - 15, 2, 15);
    rect(c, B.gate.daylight[0], x, h.floor - 15, 14, 15);
    for (let i = 1; i < 14; i += 3) rect(c, B.gate.bars, x + i, h.floor - 15, 1, 15);
    rect(c, B.gate.bars, x, h.floor - 10, 14, 1);
    return [{ x: x + 7, y: h.floor - 8, r: 34, color: B.light.gate, strength: 0.75 }];
  },
];

/** Paints its hill when it is asked for, in the colours of the day. */
export function mapPainter(): (ctx: Ctx, s: MapState, t: number, still: boolean) => void {
  const back = hill();
  return (ctx, s, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    const lamps: Lamp[] = [{ x: 150, y: -30, r: 90, color: B.outdoors.moon, strength: 0.7 }];
    HALLS.forEach((h, i) => {
      if (i >= s.open) return;
      const kept = s.kept[i] === true;
      lamps.push(...(FURNISH[i]?.(ctx, h, t, still) ?? []));
      // Its Heart, which is lit if the hall has been kept.
      const [x] = standing(i);
      const heart = x + (i % 2 ? -14 : 14);
      bricks(ctx, heart - 4, h.floor - 4, 9, 4, 5, 2);
      drawPixels(ctx, 'gem.heart', heart - 4, h.floor - 13, 1, kept ? { variant: 'lit' } : { color: B.stone.edgeLit });
      if (kept) lamps.push({ x: heart, y: h.floor - 9, r: 26, color: B.light.heart, strength: 0.9 * waver(t, i, still) });
      lamps.push({ x: h.x + h.w / 2, y: h.floor - 10, r: 44, color: B.light.mortal, strength: kept ? 0.85 : 0.6 });
    });
    const [x, y] = s.going === null ? standing(s.at) : whereabouts(s.at, s.going);
    const walking = s.going !== null && s.going < secondsTo(s.at);
    const bob = walking && !still ? Math.floor(t * 6) % 2 : 0;
    const top = Math.round(y) - 11 - bob;
    drawPixels(ctx, 'map.lantern', Math.round(x) - 3, top, 1);
    lamps.push({ x, y: top + 5, r: 30, color: B.light.coblyn, strength: waver(t, 9, still) });
    light(ctx, B.outdoors.night, lamps);
    // The flame is not dimmed by the dark round it.
    rect(ctx, B.fx.embers[1], Math.round(x) - 1, top + 4, 3, 2);
    for (let i = s.open; i < CAMPAIGN.length; i++) {
      const [lx, ly] = standing(i);
      drawPixels(ctx, 'glyph.lock', lx - 2, ly - 12, 1, { color: B.stone.faceTop });
    }
  };
}
