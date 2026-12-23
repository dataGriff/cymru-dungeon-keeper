/**
 * The weight behind a blow. All of it is in the drawing: the sim says who
 * struck whom and how hard, and what is worked out here never goes back.
 * It keeps a clock of its own, which runs slow for a moment on the last kill.
 */
import type { SimEvent } from '../sim/game';

/** Seconds each lasts. */
const LUNGE = 0.16;
const KNOCK = 0.2;
const SHAKE = 0.3;
const NUMBER = 0.9;
/** How far, in art pixels. */
const FAR = { lunge: 4, knock: 3, shake: 2 };
/** Nothing flashes again sooner than this: fewer than three times in a second, whatever is hitting it. */
export const FLASH_GAP = 0.4;
const FLASH = 0.25;
const MOST_NUMBERS = 24;

interface Push {
  dx: number;
  dy: number;
  from: number;
  lasts: number;
  far: number;
}

export interface BlowNumber {
  x: number;
  y: number;
  text: string;
  kind: 'hurt' | 'harm' | 'heal';
  /** From 0, just struck, to 1, gone. */
  age: number;
}

/** Out quickly and back again: 0 at both ends, 1 a quarter of the way along. */
const swing = (part: number): number => (part <= 0 || part >= 1 ? 0 : part < 0.25 ? part * 4 : 1 - (part - 0.25) / 0.75);

/** Lets a flash start only so often. */
class Flash {
  private started = -Infinity;
  start(now: number): void {
    if (now - this.started >= FLASH_GAP) this.started = now;
  }
  strength(now: number): number {
    const age = now - this.started;
    return age >= 0 && age < FLASH ? 1 - age / FLASH : 0;
  }
}

export class Blows {
  /** Reduced motion: nothing moves, and the numbers stand still. */
  still = false;
  /** Show the numbers. */
  numbers = false;
  private now = 0;
  private slowUntil = -Infinity;
  private pushes = new Map<number, Push>();
  private flashes = new Map<number, Flash>();
  private heart = new Flash();
  private shaken = -Infinity;
  private floating: { x: number; y: number; text: string; kind: BlowNumber['kind']; from: number }[] = [];
  /** Vigour at the last look, to see who has been mended. */
  private vigour = new Map<number, number>();
  private hall: object | null = null;

  /** Move the clock on. Returns the seconds that passed on it, for the particles. */
  tick(dt: number): number {
    const slow = this.now < this.slowUntil ? 0.25 : 1;
    this.now += dt * slow;
    return dt * slow;
  }

  /** The last kill of a level: `seconds` of the player's time at a quarter speed. */
  slow(seconds: number): void {
    if (!this.still) this.slowUntil = this.now + seconds * 0.25;
  }

  /** `hall` is whichever one this is: another one's blows are nothing to do with it. */
  react(events: readonly SimEvent[], entities: readonly { id: number; x: number; y: number; hp: number }[], hall: object | null = null): void {
    if (hall !== this.hall) {
      this.hall = hall;
      this.vigour.clear();
      this.pushes.clear();
      this.floating = [];
      this.slowUntil = this.shaken = -Infinity;
    }
    for (const ev of events) {
      if (ev.kind === 'heart') {
        this.heart.start(this.now);
        if (!this.still) this.shaken = this.now;
      }
      if (ev.kind !== 'hit') continue;
      this.flash(ev.id).start(this.now);
      if (this.numbers) this.add({ x: ev.x, y: ev.y, text: String(Math.max(1, Math.round(ev.amount))), kind: ev.hero ? 'harm' : 'hurt' });
      if (!ev.by || this.still) continue;
      const [dx, dy] = [ev.x - ev.by.x, ev.y - ev.by.y];
      const d = Math.hypot(dx, dy) || 1;
      this.pushes.set(ev.by.id, { dx: dx / d, dy: dy / d, from: this.now, lasts: LUNGE, far: FAR.lunge });
      this.pushes.set(ev.id, { dx: dx / d, dy: dy / d, from: this.now, lasts: KNOCK, far: FAR.knock });
    }
    this.mended(entities);
  }

  private mended(entities: readonly { id: number; x: number; y: number; hp: number }[]): void {
    const seen = new Map<number, number>();
    for (const e of entities) {
      const was = this.vigour.get(e.id);
      // What it gets back by resting is a little at a time, and is not worth a number.
      if (this.numbers && was !== undefined && e.hp - was >= 1) this.add({ x: e.x, y: e.y, text: `+${Math.round(e.hp - was)}`, kind: 'heal' });
      seen.set(e.id, e.hp);
    }
    this.vigour = seen;
    for (const id of this.flashes.keys()) if (!seen.has(id)) this.flashes.delete(id);
    for (const [id, p] of this.pushes) if (!seen.has(id) || this.now - p.from > p.lasts) this.pushes.delete(id);
  }

  private add(n: Omit<BlowNumber, 'age'>): void {
    this.floating.push({ ...n, from: this.now });
    if (this.floating.length > MOST_NUMBERS) this.floating.shift();
  }

  private flash(id: number): Flash {
    const f = this.flashes.get(id) ?? new Flash();
    this.flashes.set(id, f);
    return f;
  }

  /** Whole art pixels a figure is out of its place. */
  offset(id: number): { x: number; y: number } {
    const p = this.pushes.get(id);
    if (!p || this.still) return { x: 0, y: 0 };
    const far = swing((this.now - p.from) / p.lasts) * p.far;
    return { x: Math.round(p.dx * far), y: Math.round(p.dy * far) };
  }

  /** How white a figure is from a blow, 0..1. */
  flashOf(id: number): number {
    return this.flashes.get(id)?.strength(this.now) ?? 0;
  }

  /** How red the board is from a blow on the Heart, 0..1. */
  heartFlash(): number {
    return this.heart.strength(this.now);
  }

  /** Whole art pixels the board is out of its place. */
  shake(): { x: number; y: number } {
    const age = this.now - this.shaken;
    if (this.still || age < 0 || age >= SHAKE) return { x: 0, y: 0 };
    const far = FAR.shake * (1 - age / SHAKE);
    return { x: Math.round(Math.sin(age * 70) * far), y: Math.round(Math.cos(age * 55) * far * 0.5) };
  }

  /** The numbers to draw now. */
  shown(): BlowNumber[] {
    this.floating = this.floating.filter((n) => this.now - n.from < NUMBER);
    return this.floating.map(({ from, ...n }) => ({ ...n, age: (this.now - from) / NUMBER }));
  }
}
