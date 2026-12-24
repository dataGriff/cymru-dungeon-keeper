/** The pictures of Arawn coming home: what is in them is what happened. */
import type { BeastKind } from '../data/bestiary';
import type { VerdictKey } from '../data/endings';
import { B } from './colors';
import { FLOOR, HEART, TORCHES, arawn, dais, embers, glow, hall, heart, hound, torch } from './great-hall';
import { drawPixels } from './pixels';
import { drawBeast } from './sprites';
import { type Ctx, type Lamp, type Paint, SCENE_H, SCENE_W, layer, light, rect, waver } from './stage';

const theHall = (): Ctx => {
  const back = layer();
  hall(back);
  dais(back, HEART.x, HEART.y);
  return back;
};
const torchlight = (t: number, still: boolean, lit: (i: number) => number = () => 1): Lamp[] =>
  TORCHES.map((p, i) => ({ x: p.x, y: p.y, r: 96, color: B.light.mortal, strength: 0.9 * lit(i) * waver(t, i, still) }));

/** When each torch is lit, from the stair inwards. */
const LIT = [5.4, 4.6, 3.6, 2.6] as const;
/** Where the hounds stop, and how long after the first each comes in. */
const RUN = [
  { x: 72, y: FLOOR + 4, after: 0.3 },
  { x: 92, y: FLOOR + 18, after: 0 },
  { x: 150, y: FLOOR + 17, after: 1.1 },
  { x: 172, y: FLOOR + 3, after: 1.6 },
] as const;

/** They come in from the stair: to a hall with its Heart alight, or to a dark one. */
export const comingIn = (dark: boolean) => (): Paint => {
  const back = theHall();
  const pace = dark ? 17 : 27;
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    TORCHES.forEach((p, i) => torch(ctx, p.x, p.y, t, i, !dark && t >= LIT[i as 0], still));
    heart(ctx, t, !dark, dark);
    // In the dark nobody runs, and nobody goes in front of him.
    const by = (to: number, after: number, speed: number): number => Math.max(to, to + (after - t) * speed);
    const x = by(108, dark ? 5 : 4.4, pace);
    const hounds = dark ? RUN.map((r, i) => ({ ...r, x: 140 + (i % 2) * 22, y: FLOOR + (i < 2 ? 3 : 17), after: 6 })).slice(0, 3) : RUN;
    const comes = ({ x: to, y, after }: { x: number; y: number; after: number }, i: number): void => {
      const at = by(to, dark ? after : after + 2.2, dark ? pace : 62);
      if (at < SCENE_W + 14) hound(ctx, at, y, t + i * 0.3, at > to && !still, [], -1);
    };
    hounds.filter((h) => h.y < FLOOR + 6).forEach(comes);
    arawn(ctx, x, FLOOR + 7, x > 108 && !still ? (Math.floor(t * (dark ? 3 : 5)) % 2 ? 'reach' : 'gather') : 'stand', -1);
    hounds.filter((h) => h.y >= FLOOR + 6).forEach(comes);
    light(ctx, B.light.ambient, [
      ...(dark ? [] : [glow(t, still), ...torchlight(t, still, (i) => Math.max(0, Math.min(1, (t - LIT[i as 0]) * 2)))]),
      { x: SCENE_W - 4, y: 62, r: 90, color: B.outdoors.moon, strength: Math.min(1, t / 1.8) * (dark ? 0.7 : 1 - 0.7 * Math.min(1, Math.max(0, (t - 4) / 2))) },
      { x: SCENE_W + 6, y: 54, r: 190, color: B.outdoors.moon, strength: Math.min(1, t / 1.8) * (dark ? 0.8 : 1 - 0.35 * Math.min(1, Math.max(0, (t - 4) / 2))) },
    ]);
    if (!still && !dark) embers(ctx, HEART.x, HEART.y - 14, t, 9, 26);
  };
};

/** Those who came down stand in front of him, and there is a light for each who fell. */
export const askedAfter = (came: readonly BeastKind[], fell: number) => (): Paint => {
  const back = theHall();
  const lights = Array.from({ length: Math.min(fell, 9) }, (_, i) => ({ x: 24 + i * 18, y: SCENE_H - 5, from: 1.5 + i * 0.35 }));
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    TORCHES.forEach((p, i) => torch(ctx, p.x, p.y, t, i, true, still));
    heart(ctx, t, true);
    came.slice(0, 3).forEach((kind, i) => drawBeast(ctx, kind, 118 - i * 25, FLOOR + 6 + (i % 2) * 6, 1, { t: t + i * 0.4, facing: 1 }));
    arawn(ctx, 142, FLOOR + 8, 'stand', -1);
    const lit = lights.filter((l) => still || t >= l.from);
    light(ctx, B.light.ambient, [glow(t, still, 0.8), ...torchlight(t, still, () => 0.8), ...lit.map(({ x, y }) => ({ x, y: y - 3, r: 15, color: B.outdoors.moon, strength: 0.8 }))]);
    lit.forEach(({ x, y }, i) => {
      rect(ctx, B.outdoors.moonShade, x, y, 1, 2);
      rect(ctx, B.outdoors.moon, x, y - 3, 1, 3);
      if (still || Math.sin(t * 5 + i * 1.7) > -0.4) rect(ctx, B.glint, x, y - 2, 1, 1);
    });
  };
};

/** Where the steward's lantern stands, and where the hounds are before and after he has spoken. */
const LANTERN = { x: 78, y: FLOOR + 11 } as const;
const HOUNDS = [
  { from: [106, FLOOR + 19], to: [94, FLOOR + 15] },
  { from: [130, FLOOR + 21], to: [66, FLOOR + 20] },
  { from: [154, FLOOR + 18], to: [100, FLOOR + 6] },
  { from: [176, FLOOR + 12], to: [58, FLOOR + 9] },
] as const;
const GO: Record<VerdictKey, number> = { still: 0, fair: 1, keeper: HOUNDS.length };

/** The keys, and whom the hounds go to. */
export const judged = (verdict: VerdictKey) => (): Paint => {
  const back = theHall();
  return (ctx, t, still) => {
    ctx.drawImage(back.canvas, 0, 0);
    TORCHES.forEach((p, i) => torch(ctx, p.x, p.y, t, i, true, still));
    heart(ctx, t, verdict !== 'still');
    const pack = HOUNDS.map(({ from, to }, i) => {
      const goes = i < GO[verdict];
      const along = goes ? Math.min(1, Math.max(0, (t - 2.5 - i * 0.5) / 2.6)) : 0;
      return { goes, along, x: from[0] + (to[0] - from[0]) * along, y: Math.round(from[1] + (to[1] - from[1]) * along), i };
    });
    const draw = ({ goes, along, x, y, i }: (typeof pack)[number]): void =>
      drawBeast(ctx, 'cwn', Math.round(x), y, 1, { t: t + i * 0.3, moving: along > 0 && along < 1, sleeping: !goes, facing: along === 1 && x < LANTERN.x ? 1 : -1 });
    const mid = FLOOR + 8;
    pack.filter((h) => h.y < mid).forEach(draw);
    arawn(ctx, 124, mid, 'stand', -1);
    drawPixels(ctx, 'map.lantern', LANTERN.x - 3, LANTERN.y - 8, 1);
    pack.filter((h) => h.y >= mid).sort((a, b) => a.y - b.y).forEach(draw);
    light(ctx, B.light.ambient, [glow(t, still), ...torchlight(t, still), { x: LANTERN.x, y: LANTERN.y - 4, r: 34, color: B.light.mortal, strength: 0.7 }]);
    if (!still) embers(ctx, HEART.x, HEART.y - 14, t, 9, 26);
  };
};
