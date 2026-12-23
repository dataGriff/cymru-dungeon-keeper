export * from './grid';
export * from './rng';
export * from './path';
export * from './entities';
export * from './economy';
export * from './waves';
export * from './game';
export * from './ai';
export * from './hand';
export * from './engines';
export * from './doors';
export * from './horn';
export * from './awen';
export * from './cauldron';
export * from './cells';
export * from './veterans';

import { updateEntity } from './ai';
import { tickAwen } from './awen';
import { tickEngines } from './engines';
import { type GameState, step } from './game';
import { tickHorn } from './horn';

/** The sim runs at a fixed 30 Hz; rendering interpolates between ticks. */
export const TICK = 1 / 30;
/** Never simulate more than this much wall time in one frame (tab was hidden). */
export const MAX_FRAME = 0.25;

/** Advance the whole sim by dt seconds with the standard behaviours. */
export function tick(s: GameState, dt: number): void {
  if (s.status !== 'playing') return;
  tickHorn(s, dt);
  tickAwen(s, dt);
  tickEngines(s, dt);
  step(s, dt, updateEntity);
}

export interface Clock {
  /** Unsimulated time carried over to the next frame. */
  acc: number;
}

/**
 * Feed wall-clock time in and get fixed ticks out, so the outcome does not
 * depend on frame rate. Returns the interpolation alpha for rendering.
 */
export function advance(s: GameState, clock: Clock, elapsed: number, speed = 1): number {
  clock.acc += Math.min(MAX_FRAME, elapsed) * speed;
  while (clock.acc >= TICK) {
    tick(s, TICK);
    clock.acc -= TICK;
  }
  return clock.acc / TICK;
}
