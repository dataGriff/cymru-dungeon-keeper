/** Taking back the last stroke: one finger is thick, and gold is short. */
import { type DoorKind } from '../data/doors';
import { type EngineKind } from '../data/engines';
import { planDoor } from './doors';
import { ROOM_COST, sellPrice } from './economy';
import { planTrap } from './engines';
import { type GameState, doorAt, markDig, paintRoom, refund, spend, trapAt } from './game';
import { type RoomTile, isMarked, tileAt } from './grid';

/** One thing a stroke did to one tile. */
export type Step = { x: number; y: number } & (
  | { did: 'mark'; on: boolean }
  | { did: 'room'; room: RoomTile; how: 'built' | 'sold' }
  | { did: 'engine'; engine: EngineKind; how: 'planned' | 'cancelled' }
  | { did: 'door'; door: DoorKind; how: 'planned' | 'cancelled' }
);

export interface Stroke {
  /** Sim seconds when it was begun. */
  at: number;
  steps: Step[];
}

/** How long there is to think better of it. After that a room has been used, and is only worth half. */
export const UNDO_SECONDS = 20;

export const canUndo = (s: GameState, stroke: Stroke | null): stroke is Stroke =>
  stroke !== null && stroke.steps.length > 0 && s.status === 'playing' && s.time - stroke.at <= UNDO_SECONDS;

function takeBack(s: GameState, step: Step): boolean {
  const { x, y } = step;
  switch (step.did) {
    case 'mark':
      return isMarked(s.grid, x, y) === step.on && markDig(s, x, y, !step.on);
    case 'room': {
      const { room, how } = step;
      const rest = ROOM_COST[room] - sellPrice(room);
      if (how === 'built') {
        if (tileAt(s.grid, x, y) !== room) return false;
        paintRoom(s, x, y, room); // sells it for half
        refund(s, rest);
        return true;
      }
      if (tileAt(s.grid, x, y) === room) return false;
      refund(s, rest); // so that it costs what it was sold for
      if (paintRoom(s, x, y, room) === 'built') return true;
      spend(s, rest);
      return false;
    }
    case 'engine': {
      const there = trapAt(s, x, y);
      if (step.how === 'planned') return there?.kind === step.engine && !there.built && !there.spent && planTrap(s, x, y, step.engine) === 'cancelled';
      return !there && planTrap(s, x, y, step.engine) === 'planned';
    }
    case 'door': {
      const there = doorAt(s, x, y);
      if (step.how === 'planned') return there?.kind === step.door && !there.built && planDoor(s, x, y, step.door) === 'cancelled';
      return !there && planDoor(s, x, y, step.door) === 'planned';
    }
  }
}

/** Take back what can still be taken back, the last first. How many tiles that was. */
export function undo(s: GameState, stroke: Stroke | null): number {
  if (!canUndo(s, stroke)) return 0;
  return [...stroke.steps].reverse().filter((step) => takeBack(s, step)).length;
}
