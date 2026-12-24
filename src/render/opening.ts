/**
 * The pictures of the opening, drawn at one canvas pixel to an art pixel
 * from the figures, the pixel maps and the board's own colours. Each shot is
 * painted once behind and then moved over the top by its own clock, so any
 * moment of it can be drawn on its own.
 */
import { B } from './colors';
import { FLOOR, HEART, TORCHES, arawn, closeTo, dais, embers, glow, hall, heart, hound, smoke, torch } from './great-hall';
import { drawBeast } from './sprites';
import { type Ctx, type Lamp, type Paint, SCENE_H, SCENE_W, bricks, layer, light, rect, rock, waver } from './stage';
import { hash2 } from './tiles';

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
export const OPENING_PAINTERS = { hall: inTheHall, hunt: theHunt, keys: closeTo, quiet: theQuiet, stair: theStair } as const satisfies Record<string, () => Paint>;
