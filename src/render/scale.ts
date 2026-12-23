/**
 * Pixel-perfect sizing. Art is drawn on a grid of `PX` canvas pixels; it
 * stays crisp only when each art pixel lands on a whole number of device
 * pixels. These choose CSS sizes that make that true.
 */
import { PX, TILE } from './tiles';

/**
 * The CSS width that fits the board into `available` CSS pixels with every
 * art pixel a whole number of device pixels: the largest `k` (device
 * pixels per art pixel) that fits, never below 1 (then the board scrolls).
 */
export function fitBoard(canvasWidth: number, available: number, dpr: number, artPx: number = PX): { k: number; width: number } {
  const art = canvasWidth / artPx;
  const k = Math.max(1, Math.floor((available * dpr) / art + 1e-9));
  return { k, width: (art * k) / dpr };
}

/** The CSS width for a chosen scale (1 = one canvas pixel per CSS pixel), snapped to whole device pixels per art pixel. */
export function fixedBoard(canvasWidth: number, scale: number, dpr: number, artPx: number = PX): { k: number; width: number } {
  const art = canvasWidth / artPx;
  const k = Math.max(1, Math.round(artPx * scale * dpr));
  return { k, width: (art * k) / dpr };
}

/** The CSS size of a small canvas (icon, portrait) so its art pixels are whole device pixels, as near `size` as possible. */
export function crispSize(canvasSize: number, artPx: number, size: number, dpr: number): number {
  const art = canvasSize / artPx;
  const k = Math.max(1, Math.round((size * dpr) / art));
  return (art * k) / dpr;
}

/** Zooms for a board seen through a window, in device pixels to an art pixel. */
export interface Zooms {
  /** The whole hall, if it can be had. */
  fit: number;
  /** Close enough for a finger. */
  close: number;
  most: number;
}
/** The least a tile can be, in CSS pixels, for a finger to find it; and the most it is any use for it to be. */
export const FINGER = 32;
const LARGEST = 64;

export function zoomsFor(boardW: number, boardH: number, viewW: number, viewH: number, dpr: number, artPx: number = PX): Zooms {
  const tile = TILE / artPx;
  const fit = Math.max(1, Math.floor(Math.min((viewW * dpr * artPx) / boardW, (viewH * dpr * artPx) / boardH) + 1e-9));
  const close = Math.max(fit, Math.ceil((FINGER * dpr) / tile - 1e-9));
  return { fit, close, most: Math.max(close, Math.floor((LARGEST * dpr) / tile)) };
}

/** Where a board's edge may be in a window: centred if it is smaller, and with no gap at the sides if it is not. On a whole device pixel. */
export function panWithin(at: number, size: number, view: number, dpr: number): number {
  const to = size <= view ? (view - size) / 2 : Math.max(view - size, Math.min(0, at));
  return Math.round(to * dpr) / dpr;
}
