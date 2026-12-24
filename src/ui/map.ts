/**
 * The way down, between one hall and the next: where the steward has got to,
 * what is told of the hall chosen, and any other hall that can be gone to
 * instead. What to take there is asked afterwards, in the briefing.
 */
import { CAMPAIGN, type Level } from '../data/levels';
import { YEARS, type YearKey } from '../data/years';
import { line, say, sayAs } from '../lang/say';
import { mapPainter, placeOf, secondsTo } from '../render/map';
import { type Ctx, SCENE_H, SCENE_W } from '../render/stage';
import { el } from './dom';
import { type Layer, SILENCE } from './score';

/** What is said on the stair down to each. */
const WAYS = ['map.way.cairn', 'map.way.seam', 'map.way.pool', 'map.way.court', 'map.way.hunt'] as const;

export interface MapOptions {
  /** The hall to begin at. */
  at: number;
  /** Come to from the hall above: show the steward going down to it. */
  arriving: boolean;
  /** The furthest hall that can be gone to. */
  progress: number;
  kept: (index: number) => readonly YearKey[];
  still: boolean;
}

export interface WayDown {
  readonly music: Record<Layer, number>;
  /** Resolves with the hall gone to. */
  chosen: Promise<number>;
}

export function showMap(parent: HTMLElement, { at, arriving, progress, kept, still }: MapOptions): WayDown {
  let choose: (index: number) => void = () => undefined;
  const chosen = new Promise<number>((r) => (choose = r));
  const open = Math.min(CAMPAIGN.length, progress + 1);
  const state = { open, kept: CAMPAIGN.map((_, i) => kept(i).length > 0), at, going: arriving && !still ? 0 : null };

  const canvas = el('canvas', { className: 'scene-picture' });
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d') as Ctx;
  const paint = mapPainter();

  const halls = CAMPAIGN.map((level, i) => {
    const years = YEARS.filter((y) => kept(i).includes(y.key)).map((y) => sayAs(line(`years.${y.key}.name`), 'within'));
    const more = i >= open ? say('title.locked') : years.length > 0 ? say('title.kept', { years: years.join(', ') }) : '';
    const name = say('title.level', { n: i + 1, name: level.name });
    const b = el('button', { className: `map-hall${i % 2 ? ' map-hall--right' : ''}`, title: name, label: [name, more].filter(Boolean).join('. '), text: String(i + 1) });
    b.disabled = i >= open;
    const { left, top, width, height } = placeOf(i);
    Object.assign(b.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });
    b.addEventListener('click', () => pick(i));
    return b;
  });
  const picture = el('div', { className: 'map-picture', label: say('map.halls') }, [canvas, ...halls]);
  picture.setAttribute('role', 'group');

  const kicker = el('div', { className: 'briefing-kicker' });
  const name = el('h2', { className: 'overlay-title' });
  const way = el('p', { className: 'overlay-body map-way' });
  const told = el('p', { className: 'overlay-body briefing-body' });
  const story = el('div', { className: 'map-story' }, [kicker, name, way, told]);
  story.setAttribute('aria-live', 'polite');
  const go = el('button', { className: 'btn btn--primary', text: say('map.go') });
  const root = el('div', { className: 'scene map', label: say('map.label') }, [picture, el('div', { className: 'map-words' }, [story, go])]);
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');

  /** What is told of the hall chosen. The way down to it is only told on the way. */
  const tell = (): void => {
    const level = CAMPAIGN[state.at] as Level;
    kicker.textContent = say('briefing.level', { n: state.at + 1, of: CAMPAIGN.length, lesson: level.lesson });
    name.textContent = level.name;
    way.textContent = arriving && state.at === at ? say(WAYS[state.at] ?? WAYS[0]) : '';
    told.textContent = level.briefing;
    story.scrollTop = 0;
    halls.forEach((b, i) => {
      if (i === state.at) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  };
  const pick = (i: number): void => {
    if (i === state.at || i >= open) return;
    state.at = i;
    state.going = null;
    tell();
    paint(ctx, state, t, still);
  };

  /** Beside its words on a short screen and above them on any other, and as large as leaves them room. */
  const fit = (): void => {
    const beside = getComputedStyle(root).flexDirection === 'row';
    const pad = parseFloat(getComputedStyle(root).paddingTop);
    const wide = (root.clientWidth - pad * 2) * (beside ? 0.55 : 1);
    const high = (root.clientHeight - pad * 2) * (beside ? 1 : 0.6);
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
    choose(state.at);
  };
  /** Nothing pressed here is meant for the hall behind it. */
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || /^F\d/.test(ev.key)) return;
    ev.stopPropagation();
    if (ev.repeat && ev.key !== 'Tab') {
      ev.preventDefault(); // a key held down goes on one step, not two
      return;
    }
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[ev.key];
    if (step !== undefined) {
      ev.preventDefault();
      pick(Math.max(0, Math.min(open - 1, state.at + step)));
    } else if ((ev.key === 'Enter' || ev.key === ' ') && !(ev.target instanceof HTMLButtonElement)) {
      ev.preventDefault();
      leave();
    }
  };
  go.addEventListener('click', leave);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', fit);

  let t = 0;
  parent.append(root);
  tell();
  fit();
  paint(ctx, state, 0, still);
  go.focus();

  let last = performance.now();
  const frame = (now: number): void => {
    if (gone) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;
    if (state.going !== null) {
      state.going += dt;
      if (state.going >= secondsTo(state.at)) state.going = null;
    }
    if (!still) paint(ctx, state, t, still);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return { music: { ...SILENCE, quiet: 0.8 }, chosen };
}
