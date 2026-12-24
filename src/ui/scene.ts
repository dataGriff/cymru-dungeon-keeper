/**
 * Something told in pictures: one after another, a line under each, with
 * nothing to do but look. It goes on by itself, or at a key or a press, and
 * Escape or its button leaves it. Under reduced motion each picture is held
 * still, and waits to be sent away.
 */
import { say } from '../lang/say';
import { SCENE_H, SCENE_W, type Paint } from '../render/opening';
import { el, tell } from './dom';
import type { Layer } from './score';

export interface Shot {
  paint: () => Paint;
  /** What is said, and what is to be seen, for whoever cannot see it. */
  line: () => string;
  shown: () => string;
  seconds: number;
  /** The moment to hold it at. */
  still: number;
  music: Record<Layer, number>;
}

export interface Scene {
  /** What should be playing now. */
  readonly music: Record<Layer, number>;
  /** Resolves when it is over, or left. */
  over: Promise<void>;
}

/** Seconds to come out of the dark, and to go back to it. */
const FADE = 0.45;

export function playScene(parent: HTMLElement, label: () => string, shots: readonly [Shot, ...Shot[]], opts: { still: boolean; last: () => string }): Scene {
  let at = 0;
  let shot: Shot = shots[0];
  let paint = shot.paint();
  let t = 0;
  let over: () => void = () => undefined;
  const done = new Promise<void>((r) => (over = r));

  const canvas = el('canvas', { className: 'scene-picture' });
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  canvas.setAttribute('role', 'img');
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const line = el('p', { className: 'scene-line' });
  line.setAttribute('aria-live', 'polite');
  const next = el('button', { className: 'btn btn--primary' });
  const skip = el('button', { className: 'btn btn--ghost', text: () => say('scene.skip') });
  const pips = el('span', { className: 'scene-pips' }, shots.map(() => el('span', { className: 'scene-pip' })));
  pips.setAttribute('aria-hidden', 'true');
  const root = el('div', { className: 'scene', label }, [canvas, el('div', { className: 'scene-words' }, [line, el('div', { className: 'scene-row' }, [skip, pips, next])])]);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');

  const draw = (): void => {
    paint(ctx, opts.still ? shot.still : t, opts.still);
    const dark = opts.still ? 0 : Math.max(0, 1 - t / FADE, (t - shot.seconds + FADE) / FADE);
    if (dark <= 0) return;
    ctx.globalAlpha = Math.min(1, dark);
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    ctx.globalAlpha = 1;
  };
  const show = (i: number): void => {
    at = i;
    shot = shots[i] as Shot;
    paint = shot.paint();
    t = 0;
    tell(canvas, 'label', shot.shown);
    tell(line, 'text', shot.line);
    tell(next, 'text', at === shots.length - 1 ? opts.last : () => say('scene.next'));
    skip.classList.toggle('hidden', at === shots.length - 1);
    [...pips.children].forEach((p, n) => p.classList.toggle('is-now', n === at));
    draw();
  };
  /** As large as there is room for, with every art pixel a whole number of the screen's. */
  const fit = (): void => {
    const pad = parseFloat(getComputedStyle(root).paddingTop);
    const wide = root.clientWidth - pad * 2;
    const high = root.clientHeight - pad * 3 - (root.lastElementChild as HTMLElement).offsetHeight;
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.floor(Math.min((wide * dpr) / SCENE_W, (high * dpr) / SCENE_H) + 1e-9));
    canvas.style.width = `${(SCENE_W * k) / dpr}px`;
    canvas.style.height = `${(SCENE_H * k) / dpr}px`;
  };

  let gone = false;
  const leave = (): void => {
    if (gone) return;
    gone = true;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', fit);
    root.remove();
    over();
  };
  const goOn = (): void => (at + 1 < shots.length ? show(at + 1) : leave());
  /** Nothing pressed here is meant for the title or the hall behind it. */
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || /^F\d/.test(ev.key)) return;
    ev.stopPropagation();
    if (['Tab', 'Shift'].includes(ev.key)) return;
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target instanceof HTMLButtonElement && !ev.repeat) return; // the button's own
    ev.preventDefault();
    if (ev.repeat) return;
    if (ev.key === 'Escape') leave();
    else goOn();
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', fit);
  canvas.addEventListener('click', goOn);
  next.addEventListener('click', goOn);
  skip.addEventListener('click', leave);

  parent.append(root);
  show(0);
  fit();
  next.focus();

  let last = performance.now();
  const frame = (now: number): void => {
    if (gone) return;
    // A page that was looked away from goes on from where it was.
    t += Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!opts.still) {
      if (t >= shot.seconds) goOn();
      else draw();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return {
    get music() {
      return shot.music;
    },
    over: done,
  };
}
