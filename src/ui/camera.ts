/**
 * On a small screen the board is seen through a window: pinched closer or
 * further, and moved with two fingers. Every zoom is a whole number of
 * device pixels to each art pixel, and so is every place it can be moved to.
 */
import { type Zooms, panWithin, zoomsFor } from '../render/scale';
import { PX, TILE } from '../render/tiles';
import type { Vec } from '../sim/grid';

export interface Camera {
  /** Size and place the board. `fresh` for a new hall: look at `at`, close to. */
  layout(at?: Vec): void;
  /** A gesture: move by so many CSS pixels, and scale by `ratio` of what it was at `hold`, about a point in the window. */
  hold(): void;
  gesture(by: Vec, ratio: number, about: Vec): void;
  /** One step closer or further, about the middle or a point in the window. */
  step(by: number, about?: Vec): void;
  /** The whole hall, or back to a size a finger can use. */
  toggle(): void;
  readonly whole: boolean;
  /** Bring a tile into the window, if it is not well inside it already. */
  see(tile: Vec): void;
}

export function createCamera(canvas: HTMLCanvasElement, frame: HTMLElement, onZoom: () => void): Camera {
  /** Device pixels to an art pixel; 0 before the first layout. */
  let k = 0;
  /** The board's top left corner in the window, in CSS pixels. */
  let at: Vec = { x: 0, y: 0 };
  let held = { k: 1, at };
  const dpr = (): number => window.devicePixelRatio || 1;
  const zooms = (): Zooms => zoomsFor(canvas.width, canvas.height, frame.clientWidth, frame.clientHeight, dpr());
  const size = (n = k): Vec => ({ x: (canvas.width / PX) * (n / dpr()), y: (canvas.height / PX) * (n / dpr()) });
  const middle = (): Vec => ({ x: frame.clientWidth / 2, y: frame.clientHeight / 2 });
  const put = (): void => {
    const s = size();
    at = { x: panWithin(at.x, s.x, frame.clientWidth, dpr()), y: panWithin(at.y, s.y, frame.clientHeight, dpr()) };
    canvas.style.width = `${s.x}px`;
    canvas.style.left = `${at.x}px`;
    canvas.style.top = `${at.y}px`;
  };
  const zoom = (to: number, about: Vec, from = { k, at }): void => {
    const z = zooms();
    const next = Math.max(z.fit, Math.min(z.most, Math.round(to)));
    const r = next / (from.k || next);
    at = { x: about.x - (about.x - from.at.x) * r, y: about.y - (about.y - from.at.y) * r };
    k = next;
    put();
    onZoom();
  };
  const centre = (tile: Vec): void => {
    const px = size().x / (canvas.width / TILE);
    const m = middle();
    at = { x: m.x - (tile.x + 0.5) * px, y: m.y - (tile.y + 0.5) * px };
    put();
  };
  return {
    layout(tile) {
      if (frame.clientWidth === 0 || frame.clientHeight === 0) return;
      const z = zooms();
      if (tile || k === 0) k = z.close;
      k = Math.max(z.fit, Math.min(z.most, k));
      if (tile) centre(tile);
      else put();
      onZoom();
    },
    hold() {
      held = { k, at };
    },
    gesture(by, ratio, about) {
      zoom(held.k * ratio, { x: about.x - by.x, y: about.y - by.y }, held);
      at = { x: at.x + by.x, y: at.y + by.y };
      put();
    },
    step(by, about = middle()) {
      zoom(k + by, about);
    },
    toggle() {
      const z = zooms();
      zoom(k > z.fit ? z.fit : z.close, middle());
    },
    get whole() {
      return k <= zooms().fit;
    },
    see(tile) {
      const px = size().x / (canvas.width / TILE);
      const x = at.x + (tile.x + 0.5) * px;
      const y = at.y + (tile.y + 0.5) * px;
      if (x < px || y < px || x > frame.clientWidth - px || y > frame.clientHeight - px) centre(tile);
    },
  };
}
