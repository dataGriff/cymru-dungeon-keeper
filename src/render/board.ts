import { BESTIARY, HAFGAN } from '../data/bestiary';
import { hidden } from '../sim/ai';
import { eggsAt } from '../sim/hatchery';
import { CAULDRON } from '../data/cauldron';
import { CELLS } from '../data/cells';
import { cauldronPlot } from '../sim/cauldron';
import { prisonerAt, secondsFor } from '../sim/cells';
import { DOORS } from '../data/doors';
import { DARK, HORN } from '../data/steward';
import { type Entity, isCreature, rankOf, unseen } from '../sim/entities';
import { CORPSE_SECONDS, type GameState, PRINT_SECONDS, RUBBLE_SECONDS, type SimEvent, heartOf, portalOf, treasuryCapacity, vaultGold, warded } from '../sim/game';
import { defiesHorn } from '../sim/horn';
import { type Grid, Tile, tilesOf, GATE_POS, type Vec, inBounds, isRock, markedTiles, tileAt } from '../sim/grid';
import { type Light, type LightingOptions, collectLights, createLightMap, drawLighting, lightAt } from './lighting';
import { alpha } from '../design/color';
import { B, look } from './colors';
import { Particles } from './particles';
import { type PixelName, drawPixels, mapSize } from './pixels';
import { type BeastTint, drawBeast, drawDoor, drawEngine } from './sprites';
import { type BlowNumber, Blows } from './blows';
import { TileLayer, createTileLayer, syncTileLayer } from './tilelayer';
import { PX, TILE, drawAnimatedTile, drawBars, drawBroth, drawEmissiveTile, drawRubble, isAnimated } from './tiles';

export interface BoardView {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  light: CanvasRenderingContext2D;
  lighting: LightingOptions;
  tiles: TileLayer;
  particles: Particles;
  blows: Blows;
  /** Colour-blind safe bars: blue for the hall, orange for mortals, with a stripe for the damaged part. */
  safeColours: boolean;
  /** Milliseconds spent this frame on tiles, entities and lighting, for the profiler. */
  timings: { tiles: number; entities: number; lighting: number };
  /** Render clock of the previous frame, for particle steps. */
  lastT: number;
}

export function createBoardView(canvas: HTMLCanvasElement, w: number, h: number): BoardView {
  canvas.width = w * TILE;
  canvas.height = h * TILE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  ctx.imageSmoothingEnabled = false;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    canvas,
    ctx,
    light: createLightMap(canvas.width, canvas.height),
    lighting: { reducedMotion: reduced },
    tiles: createTileLayer(),
    particles: new Particles(),
    blows: new Blows(),
    safeColours: false,
    timings: { tiles: 0, entities: 0, lighting: 0 },
    lastT: -1,
  };
}

/** Feed this frame's sim events to the particles. */
export function boardReact(view: BoardView, s: GameState, events: readonly SimEvent[]): void {
  view.blows.react(events, s.entities, s);
  view.particles.react(events, { heart: heartOf(s), portal: portalOf(s) });
}

export const SPRITE_PX = 2;

interface Placed {
  e: Entity;
  cx: number;
  baseY: number;
  /** How white it is from a blow, 0..1. */
  flash: number;
}

function place(e: Entity, alpha: number, blows: Blows): Placed {
  const ix = e.px + (e.x - e.px) * alpha;
  const iy = e.py + (e.y - e.py) * alpha;
  const by = blows.offset(e.id);
  return { e, cx: (ix + 0.5) * TILE + by.x * PX, baseY: (iy + 1) * TILE - 2 + by.y * PX, flash: blows.flashOf(e.id) };
}

function actionOf(e: Entity): 'sleep' | 'eat' | 'attack' | 'walk' | 'idle' | 'dead' {
  if (e.task === 'felled' || e.task === 'downed') return 'dead';
  if (e.task === 'sleep' || e.task === 'lulled') return 'sleep';
  if (e.task === 'eat') return 'eat';
  if (e.task === 'spar') return e.timer % 1 > 0.6 ? 'attack' : 'idle';
  if ((e.task === 'chase' || e.task === 'strike') && e.cooldown > 0.55) return 'attack';
  return e.path.length > 0 ? 'walk' : 'idle';
}

/** Under the lighting: the shadow on the floor. */
function drawGround(ctx: CanvasRenderingContext2D, p: Placed): void {
  ctx.fillStyle = alpha(B.shadow, 0.5);
  ctx.fillRect(p.cx - 5 * PX, p.baseY - PX, 10 * PX, 2 * PX);
  ctx.fillRect(p.cx - 3 * PX, p.baseY, 6 * PX, PX);
}

/** Over the lighting: the figure, dimmed by the dark it stands in, then its readouts. */
function drawFigure(ctx: CanvasRenderingContext2D, p: Placed, t: number, lights: readonly Light[] | null, safe: boolean, deaf: boolean, glamour: boolean, shut: boolean): void {
  const { e, cx, baseY } = p;
  const action = actionOf(e);
  const tints: BeastTint[] = [];
  if (lights) {
    const lit = lightAt(lights, cx, baseY - 10);
    tints.push({ color: B.ink, alpha: (1 - lit) * 0.72 });
    if (look.figureWash > 0) tints.push({ color: B.huntWash, alpha: look.figureWash });
  }
  if (e.silent) tints.push({ color: B.cauldron.broth[1], alpha: 0.35 });
  if (p.flash > 0) tints.push({ color: B.hitFlash, alpha: p.flash * 0.75 });
  // While Gwydion is hidden, he and his images are all beasts with a gold shine on them.
  const masked = glamour && e.kind === 'gwydion';
  if (masked) tints.push({ color: B.gold, alpha: 0.35 });
  if (e.captive) drawBeast(ctx, e.captive.kind, cx - e.facing * 6 * PX, baseY - 3 * PX, SPRITE_PX, { t: 0, facing: e.facing, action: 'idle', tints: tints.slice(0, 1) });
  // With its eyes shut there is only the outline, for the steward and nobody else.
  if (shut) {
    ctx.globalAlpha = 0.3;
    drawBeast(ctx, e.kind, cx, baseY, SPRITE_PX, { t: t + e.id, facing: e.facing, moving: e.path.length > 0, action, silhouette: true });
    ctx.globalAlpha = 1;
  } else drawBeast(ctx, masked ? (e.id % 2 ? 'ceffyl' : 'cwn') : e.kind, cx, baseY, SPRITE_PX, { t: t + e.id, facing: e.facing, moving: e.path.length > 0, action, tints });

  const top = baseY - 16 * PX;
  if (e.held > 0) {
    ctx.fillStyle = B.held;
    ctx.fillRect(cx - 5 * PX, baseY - 2 * PX, 10 * PX, PX);
    ctx.fillRect(cx - 5 * PX, baseY - 3 * PX, PX, 2 * PX);
    ctx.fillRect(cx + 4 * PX, baseY - 3 * PX, PX, 2 * PX);
  }
  if (action === 'sleep') {
    const bob = Math.round(Math.sin((t + e.id) * 2.5) * 2);
    drawPixels(ctx, 'glyph.z', cx + 4 * PX, top + 3 * PX + bob, PX, { color: B.bone });
  }
  if (action === 'eat') {
    ctx.fillStyle = B.crumb;
    const crumb = Math.floor((t * 6) % 3);
    ctx.fillRect(cx + (4 + crumb) * PX, baseY - (4 - crumb) * PX, PX, PX);
  }
  if (e.carrying > 0) {
    drawPixels(ctx, 'coin.carry', cx - 2 * PX, top - PX, PX);
  }
  // Mood glyph: ! angry, ? afraid, ~ hungry, z tired (a sleeping creature already shows a z).
  if (e.mood !== 'content' && action !== 'sleep') {
    const glyph = e.mood === 'angry' ? 'glyph.angry' : e.mood === 'afraid' ? 'glyph.afraid' : e.mood === 'hungry' ? 'glyph.hungry' : 'glyph.z';
    const color = e.mood === 'angry' ? B.mood.angry : e.mood === 'hungry' ? B.mood.hungry : B.mood.other;
    drawPixels(ctx, glyph, cx - 7 * PX, top, PX, { color });
  }
  if (e.dazed > 0) drawPixels(ctx, 'glyph.dazed', cx - 2 * PX, top - PX, PX, { color: B.gold });
  if (deaf) drawPixels(ctx, 'glyph.deaf', cx + 4 * PX, top, PX, { color: B.bone });
  if (e.silent) drawPixels(ctx, 'glyph.silent', cx + 3 * PX, top - PX, PX);
  if (e.turned) drawPixels(ctx, 'glyph.turned', cx - 2 * PX, top - 3 * PX, PX);
  if (e.task === 'felled' || e.task === 'downed') {
    // How long he has been let alone, out of how long he must be; or how long he has left.
    ctx.fillStyle = B.ink;
    ctx.fillRect(Math.round(cx) - 9, top + 6 * PX - 1, 18, 5);
    ctx.fillStyle = B.mark;
    ctx.fillRect(Math.round(cx) - 8, top + 6 * PX, Math.round(16 * (e.task === 'downed' ? e.timer / CELLS.down : 1 - e.timer / HAFGAN.down)), 3);
    return;
  }
  if (e.hp < e.maxHp && !masked) {
    const frac = Math.max(0, e.hp / e.maxHp);
    const hero = BESTIARY[e.kind].stats.allegiance === 'mortal';
    const w = 16;
    const x = Math.round(cx - w / 2);
    const y = Math.round(top - 4);
    ctx.fillStyle = B.ink;
    ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = B.hp.back;
    ctx.fillRect(x, y, w, 3);
    if (safe) {
      // Allegiance by hue (blue/orange read for every common colour vision), damage by length and a stripe.
      ctx.fillStyle = hero ? B.hpSafe.hero : B.hpSafe.hall;
      ctx.fillRect(x, y, Math.round(w * frac), 3);
      ctx.fillStyle = B.hpSafe.stripe;
      for (let i = Math.round(w * frac); i < w; i += 3) ctx.fillRect(x + i, y + 1, 1, 1);
    } else {
      ctx.fillStyle = frac > 0.4 ? (hero ? B.hp.hero : B.hp.good) : B.hp.bad;
      ctx.fillRect(x, y, Math.round(w * frac), 3);
      ctx.fillStyle = alpha(B.hp.shine, 0.25);
      ctx.fillRect(x, y, Math.round(w * frac), 1);
    }
  }
}

/** A number over whoever was struck or mended, rising and fading. With reduced motion it stands still until it goes. */
function drawNumber(ctx: CanvasRenderingContext2D, n: BlowNumber, reduced: boolean): void {
  const color = n.kind === 'heal' ? B.hp.good : n.kind === 'harm' ? B.bone : B.refuse;
  const x = Math.round((n.x + 0.5) * TILE - (n.text.length * 4 - 1) * (PX / 2));
  const y = Math.round((n.y + 0.5) * TILE) - 12 * PX - (reduced ? 0 : Math.round(n.age * 8) * PX);
  ctx.globalAlpha = reduced ? 1 : Math.min(1, 2 - n.age * 2);
  ctx.fillStyle = B.ink;
  ctx.fillRect(x - PX, y - PX, (n.text.length * 4 + 1) * PX, 7 * PX);
  [...n.text].forEach((c, i) => drawPixels(ctx, `digit.${c}` as PixelName, x + i * 4 * PX, y, PX, { color }));
  ctx.globalAlpha = 1;
}

/** Rank, as a row of pips at the feet: one for Blooded, four for an Old Hand. Counted, not coloured. */
function drawPips(ctx: CanvasRenderingContext2D, p: Placed): void {
  const n = isCreature(p.e) ? rankOf(p.e) : 0;
  if (n === 0) return;
  const w = (n * 3 + 1) * PX;
  const x = Math.round(p.cx - w / 2);
  ctx.fillStyle = B.ink;
  ctx.fillRect(x, p.baseY - 2 * PX, w, 4 * PX);
  ctx.fillStyle = B.bone;
  for (let i = 0; i < n; i++) ctx.fillRect(x + (i * 3 + 1) * PX, p.baseY - PX, 2 * PX, 2 * PX);
}

function drawDrop(ctx: CanvasRenderingContext2D, x: number, y: number, gold: number): void {
  const n = gold >= 40 ? 2 : 1;
  for (let i = 0; i < n; i++) drawPixels(ctx, 'pile.gold', x * TILE + (3 + i * 5) * PX, y * TILE + (7 + i) * PX, PX);
}

/** Corner brackets: the marked-for-digging pattern, the hover cursor. */
function brackets(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, len: number): void {
  const px = x * TILE;
  const py = y * TILE;
  ctx.fillStyle = color;
  const t = PX;
  for (const [ox, oy, sx, sy] of [
    [0, 0, 1, 1],
    [TILE, 0, -1, 1],
    [0, TILE, 1, -1],
    [TILE, TILE, -1, -1],
  ] as const) {
    ctx.fillRect(px + ox + (sx < 0 ? -len : 0), py + oy + (sy < 0 ? -t : 0), len, t);
    ctx.fillRect(px + ox + (sx < 0 ? -t : 0), py + oy + (sy < 0 ? -len : 0), t, len);
  }
}

/** What the steward is about to do with the pointer, for tools that aim. */
export interface Aim {
  /** Whether it would work here. A tile that would refuse is crossed as well as reddened. */
  ok: boolean;
  /** How far it reaches, in tiles. */
  radius?: number;
  /** It takes up two tiles by two, and this is the top left. */
  big?: boolean;
}

function ring(ctx: CanvasRenderingContext2D, at: Vec, radius: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = PX;
  ctx.setLineDash([3 * PX, 3 * PX]);
  ctx.beginPath();
  ctx.arc((at.x + 0.5) * TILE, (at.y + 0.5) * TILE, radius * TILE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Creatures in the hand hang over the tile they would be set down on, the next to go in front. */
function drawHand(ctx: CanvasRenderingContext2D, hand: readonly Entity[], at: Vec, t: number, reduced: boolean): void {
  hand.forEach((e, i) => {
    const sway = reduced ? 0 : Math.round(Math.sin(t * 4 + i * 2) * 2);
    const cx = (at.x + 0.5) * TILE + (i - (hand.length - 1) / 2) * 6 * PX + sway;
    drawBeast(ctx, e.kind, cx, (at.y + 1) * TILE - 7 * PX, SPRITE_PX, { t: 0, facing: e.facing, action: 'idle' });
  });
}

/** What the steward has asked to have pointed out. */
export interface Shown {
  /** The mortals' way in from each Gate, Gate first. */
  ways?: readonly (readonly Vec[])[];
  /** The id of whoever has been picked out. */
  picked?: number | null;
}

/** A chevron on every tile of the way, or a cross where it goes through rock. */
function drawWay(ctx: CanvasRenderingContext2D, g: Grid, way: readonly Vec[]): void {
  ctx.fillStyle = B.refuse;
  const dot = (p: Vec, x: number, y: number): void => ctx.fillRect(p.x * TILE + TILE / 2 + (x - 0.5) * 2 * PX, p.y * TILE + TILE / 2 + (y - 0.5) * 2 * PX, 2 * PX, 2 * PX);
  for (let i = 1; i < way.length - 1; i++) {
    const [p, to] = [way[i] as Vec, way[i + 1] as Vec];
    const [dx, dy] = [to.x - p.x, to.y - p.y];
    const rock = isRock(tileAt(g, p.x, p.y));
    if (rock) for (const [x, y] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const) dot(p, x, y);
    else for (const [on, off] of [[1, 0], [0, -1], [0, 1], [-1, -2], [-1, 2]] as const) dot(p, dx * on + dy * off, dy * on + dx * off);
  }
}

/**
 * Draw everything. Order: the cached stone, animated water and coin, things
 * on the floor, shadows, then the light map; then what glows by its own
 * light, the figures (dimmed by the dark they stand in), particles, and the
 * steward's marks. `alpha` is the fraction of the way from the previous sim
 * tick to the current one.
 */
export function drawBoard(
  view: BoardView,
  s: GameState,
  t: number,
  hover: Vec | null,
  alpha = 1,
  aim: Aim | null = null,
  lit = true,
  pointed: readonly Vec[] = [],
  shown: Shown = {},
): void {
  const { ctx } = view;
  const g = s.grid;
  const reduced = view.lighting.reducedMotion;
  const dt = view.blows.tick(view.lastT < 0 ? 0 : Math.min(0.1, Math.max(0, t - view.lastT)));
  view.lastT = t;
  const t0 = performance.now();

  // A blow on the Heart shakes everything, by whole pixels. What that uncovers at the edge is dark.
  const { x: sx, y: sy } = view.blows.shake();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sx || sy) {
    ctx.fillStyle = B.ink;
    ctx.fillRect(0, 0, view.canvas.width, view.canvas.height);
    ctx.translate(sx * PX, sy * PX);
  }

  syncTileLayer(view.tiles, g);
  ctx.drawImage(view.tiles.canvas, 0, 0);
  const cap = treasuryCapacity(g);
  const fill = cap > 0 ? Math.min(1, vaultGold(s) / cap) : 0;
  const animated: number[] = [];
  for (let i = 0; i < g.tiles.length; i++) if (isAnimated(g.tiles[i] as number)) animated.push(i);
  for (const i of animated) drawAnimatedTile(ctx, g, i % g.w, Math.floor(i / g.w), t, fill, reduced, eggsAt(s, { x: i % g.w, y: Math.floor(i / g.w) }));
  const t1 = performance.now();
  view.timings.tiles = t1 - t0;

  for (const r of s.rubble) drawRubble(ctx, r.x, r.y, s.time - r.t, RUBBLE_SECONDS);
  for (const c of s.corpses) {
    ctx.globalAlpha = Math.max(0, 1 - (s.time - c.t) / CORPSE_SECONDS);
    drawBeast(ctx, c.kind, (c.x + 0.5) * TILE, (c.y + 1) * TILE - 2, SPRITE_PX, { facing: c.facing, action: 'dead' });
    ctx.globalAlpha = 1;
  }
  for (const f of s.fallen) {
    ctx.globalAlpha = 0.4 + 0.6 * (f.left / CAULDRON.cold);
    drawBeast(ctx, f.who.kind, (f.x + 0.5) * TILE, (f.y + 1) * TILE - 2, SPRITE_PX, { facing: f.who.facing, action: 'dead' });
    ctx.globalAlpha = 1;
  }
  const [pot] = tilesOf(g, Tile.Cauldron);
  if (pot) {
    const brew = s.brews[0];
    drawBroth(ctx, pot.x, pot.y, reduced ? 0 : t, brew?.lit ?? false);
    if (brew) {
      ctx.fillStyle = B.hp.back;
      ctx.fillRect(pot.x * TILE + 12, (pot.y + 2) * TILE - 5, 32, 3);
      ctx.fillStyle = B.awen;
      ctx.fillRect(pot.x * TILE + 12, (pot.y + 2) * TILE - 5, Math.round(32 * (1 - brew.left / CAULDRON.seconds)), 3);
    }
  }
  for (const d of s.drops) drawDrop(ctx, d.x, d.y, d.gold);
  for (const trap of s.traps) {
    drawEngine(ctx, trap.kind, (trap.x + 0.5) * TILE, (trap.y + 0.5) * TILE, PX, trap.built ? 'armed' : trap.spent ? 'spent' : 'planned');
    if (!trap.built && (!trap.spent || trap.progress > 0)) {
      ctx.fillStyle = B.hp.back;
      ctx.fillRect(trap.x * TILE + 6, trap.y * TILE + TILE - 5, 16, 3);
      ctx.fillStyle = B.mark;
      ctx.fillRect(trap.x * TILE + 6, trap.y * TILE + TILE - 5, Math.round(16 * trap.progress), 3);
    }
  }
  for (const d of s.doors) {
    const [x, y] = [d.x * TILE, d.y * TILE];
    const through = d.built && s.entities.some((e) => Math.abs(e.x - d.x) < 0.7 && Math.abs(e.y - d.y) < 0.7);
    drawDoor(ctx, d.kind, x, y, PX, d.across, !d.built ? 'planned' : through ? 'ajar' : 'shut');
  }
  if (s.horn) {
    const { w, h } = mapSize('horn.planted');
    drawPixels(ctx, 'horn.planted', (s.horn.x + 0.5) * TILE - (w / 2) * PX, (s.horn.y + 0.5) * TILE - (h / 2) * PX, PX);
  }
  for (const b of s.boulders) drawEngine(ctx, 'boulder', (b.x + 0.5) * TILE, (b.y + 0.5) * TILE, PX);
  for (const c of tilesOf(g, Tile.Cells)) {
    const held = prisonerAt(s, c);
    if (held) drawBeast(ctx, held.who.kind, (c.x + 0.5) * TILE, (c.y + 1) * TILE - PX, SPRITE_PX, { t, facing: held.who.facing, action: 'idle' });
    drawBars(ctx, c.x, c.y);
    if (!held?.plan) continue;
    const { x, y } = { x: c.x * TILE + 6, y: c.y * TILE + TILE - 5 };
    ctx.fillStyle = B.hp.back;
    ctx.fillRect(x, y, 16, 3);
    ctx.fillStyle = B.mark;
    ctx.fillRect(x, y, Math.round(16 * (1 - held.left / secondsFor(s, c, held.plan))), 3);
  }
  const placed = [...s.entities].sort((a, b) => a.y - b.y).map((e) => place(e, alpha, view.blows));
  for (const p of placed) drawGround(ctx, p);

  const t2 = performance.now();
  const lights = lit ? collectLights(g, s.entities, s.darks) : null;
  if (lights) drawLighting(ctx, view.light, g, lights, t, view.lighting);
  view.timings.lighting = performance.now() - t2;

  const t3 = performance.now();
  for (const i of animated) drawEmissiveTile(ctx, g, i % g.w, Math.floor(i / g.w), t, reduced, s.heartHp);
  // Over the lighting: a footprint nobody can see is no clue.
  for (const p of s.prints) {
    ctx.globalAlpha = Math.max(0, 1 - (s.time - p.t) / PRINT_SECONDS);
    drawPixels(ctx, 'glyph.prints', p.x * TILE + 3 * PX, p.y * TILE + 5 * PX, PX, { color: B.bone });
    ctx.globalAlpha = 1;
  }
  const glamour = hidden(s);
  for (const p of placed) {
    drawFigure(ctx, p, t, lights, view.safeColours, defiesHorn(s, p.e), glamour, unseen(s, p.e));
    drawPips(ctx, p);
  }
  if (warded(s)) {
    // The emissary's ward: a cold ring on the Gate.
    const gx = (GATE_POS.x + 0.5) * TILE;
    const gy = (GATE_POS.y + 0.5) * TILE;
    ctx.strokeStyle = B.ward;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 5);
    ctx.beginPath();
    ctx.arc(gx, gy, 12 + Math.sin(t * 3) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (lights && !reduced) view.particles.ambient(lights, dt);
  view.particles.update(dt, t);
  view.particles.draw(ctx);
  for (const n of view.blows.shown()) drawNumber(ctx, n, view.blows.still);
  const red = view.blows.heartFlash();
  if (red > 0) {
    ctx.globalAlpha = red * 0.22;
    ctx.fillStyle = B.refuse;
    ctx.fillRect(-4 * PX, -4 * PX, view.canvas.width + 8 * PX, view.canvas.height + 8 * PX);
    ctx.globalAlpha = 1;
  }
  view.timings.entities = performance.now() - t3 + (t2 - t1);

  // The steward's marks stay legible in the dark: brackets and a pick-cross, gently pulsing.
  const pulse = reduced ? 0.8 : 0.65 + 0.2 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  for (const m of markedTiles(g)) {
    brackets(ctx, m.x, m.y, B.mark, 3 * PX);
    ctx.fillStyle = B.mark;
    const cx = m.x * TILE + TILE / 2;
    const cy = m.y * TILE + TILE / 2;
    for (let k = -2; k <= 2; k++) {
      ctx.fillRect(cx + k * PX - PX / 2, cy + k * PX - PX / 2, PX, PX);
      ctx.fillRect(cx + k * PX - PX / 2, cy - k * PX - PX / 2, PX, PX);
    }
  }
  // Whether an engine is ready is told by a square at its corner, filled or hollow, that the dark does not hide.
  for (const trap of s.traps) {
    if (!trap.built && !trap.spent) continue;
    const x = (trap.x + 1) * TILE - 5 * PX;
    const y = trap.y * TILE + PX;
    ctx.fillStyle = B.hp.back;
    ctx.fillRect(x - PX, y - PX, 6 * PX, 6 * PX);
    ctx.fillStyle = B.mark;
    ctx.fillRect(x, y, 4 * PX, 4 * PX);
    if (trap.spent) {
      ctx.fillStyle = B.hp.back;
      ctx.fillRect(x + PX, y + PX, 2 * PX, 2 * PX);
    }
  }
  // A door's strength while it is less than whole, a Coblyn's progress on it, and whether it is locked.
  for (const d of s.doors) {
    const whole = DOORS[d.kind].stats.hp;
    const [x, y] = [d.x * TILE + 6, (d.y + 1) * TILE - 5];
    const part = d.progress > 0 || !d.built ? d.progress : d.hp / whole;
    if (!d.built || d.hp < whole) {
      ctx.fillStyle = B.hp.back;
      ctx.fillRect(x, y, 16, 3);
      ctx.fillStyle = d.progress > 0 || !d.built ? B.mark : B.bone;
      ctx.fillRect(x, y, Math.round(16 * part), 3);
    }
    if (d.locked) {
      ctx.fillStyle = B.hp.back;
      ctx.fillRect(d.x * TILE + 4 * PX - PX / 2, d.y * TILE + 3 * PX, 7 * PX, 8 * PX);
      drawPixels(ctx, 'glyph.lock', d.x * TILE + 4.5 * PX, d.y * TILE + 4 * PX, PX, { color: B.mark });
    }
  }
  // How far the horn and the dark reach, and how far what is being aimed would.
  ctx.globalAlpha = 0.35;
  if (s.horn) ring(ctx, s.horn, HORN.hold, B.gold);
  for (const d of s.darks) ring(ctx, d, DARK.radius, B.awen);
  ctx.globalAlpha = 1;
  if (shown.ways) {
    ctx.globalAlpha = 0.75;
    for (const way of shown.ways) drawWay(ctx, g, way);
    ctx.globalAlpha = 1;
  }
  const picked = shown.picked == null ? undefined : s.entities.find((e) => e.id === shown.picked);
  if (picked) brackets(ctx, picked.px + (picked.x - picked.px) * alpha, picked.py + (picked.y - picked.py) * alpha, B.bone, 4 * PX);
  // What the lesson is talking about: every tile of it, and an arrow over the last.
  for (const p of pointed) brackets(ctx, p.x, p.y, B.bone, 6 * PX);
  const last = pointed.at(-1);
  if (last) {
    const { w, h } = mapSize('glyph.point');
    const bob = reduced ? 0 : Math.round(Math.abs(Math.sin(t * 3)) * 3) * PX;
    drawPixels(ctx, 'glyph.point', last.x * TILE + TILE / 2 - (w * 2 * PX) / 2, Math.max(0, last.y * TILE - h * 2 * PX - bob), 2 * PX, { color: B.bone });
  }
  if (!hover || !inBounds(g, hover.x, hover.y)) return;
  if (aim?.radius && aim.ok) ring(ctx, hover, aim.radius, B.bone);
  drawHand(ctx, s.hand, hover, t, reduced);
  const refused = aim !== null && !aim.ok;
  if (aim?.big) for (const p of cauldronPlot(hover).slice(1)) if (inBounds(g, p.x, p.y)) brackets(ctx, p.x, p.y, refused ? B.refuse : B.bone, 4 * PX);
  brackets(ctx, hover.x, hover.y, refused ? B.refuse : isRock(tileAt(g, hover.x, hover.y)) ? B.markHover : B.bone, 4 * PX);
  if (refused) drawPixels(ctx, 'glyph.deaf', hover.x * TILE + 4.5 * PX, hover.y * TILE + 4.5 * PX, PX, { color: B.refuse });
}

/** The entity under a board pixel, if any (for opening the manual). */
export function entityAt(s: GameState, px: number, py: number): Entity | null {
  let best: Entity | null = null;
  let bestD = 14;
  for (const e of s.entities) {
    const cx = (e.x + 0.5) * TILE;
    const cy = (e.y + 0.5) * TILE - 4;
    const d = Math.hypot(cx - px, cy - py);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}
