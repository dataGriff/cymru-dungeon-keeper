/** What the hall has said: the last lines of it, or all of it to look back through. */
import { onLang, say } from '../lang/say';
import { type GameState, type LogLine, type LogTopic, MAX_LOG, textOf } from '../sim/game';
import type { Vec } from '../sim/grid';
import { el, tell } from './dom';

export interface LogHandlers {
  /** A line about a place was chosen. */
  onPlace(at: Vec, text: string): void;
}

export interface EventLog {
  root: HTMLElement;
  update(s: GameState): void;
  /** Open to its full length, or shut. */
  setOpen(open: boolean): void;
  readonly open: boolean;
}

type Filter = 'all' | 'urgent' | Exclude<LogTopic, 'hall'>;
const FILTERS: readonly Filter[] = ['all', 'urgent', 'beasts', 'mortals', 'works'];
const shows = (f: Filter, l: LogLine): boolean => f === 'all' || (f === 'urgent' ? l.urgent === true : l.about === f);

const clock = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** A few lines, newest at the bottom, in the HUD face; and the rest of them behind a button. */
export function createLog(lines = 3, h: LogHandlers = { onPlace: () => undefined }): EventLog {
  const lineOf = (line: LogLine, timed: boolean): HTMLElement => {
    const inside: (HTMLElement | string)[] = [textOf(line)];
    if (line.urgent) inside.unshift(el('span', { className: 'sr-only', text: say('logbook.urgent') }));
    if (timed) inside.unshift(el('span', { className: 'log-time', text: clock(line.t) }));
    const className = `log-line${line.urgent ? ' log-line--urgent' : ''}`;
    const at = line.at;
    if (!at) return el('div', { className }, inside);
    const b = el('button', { className: `${className} log-line--place`, title: say('logbook.where') }, inside);
    b.addEventListener('click', () => h.onPlace(at, textOf(line)));
    return b;
  };

  let open = false;
  const recent = el('div', { className: 'log-recent' });
  const more = el('button', { className: 'btn btn--small log-more', text: () => say(open ? 'logbook.less' : 'logbook.more'), label: () => say('logbook.moreLabel') });
  more.setAttribute('aria-expanded', 'false');
  const list = el('div', { className: 'log-list', label: () => say('logbook.listLabel') });
  list.tabIndex = 0;
  list.setAttribute('role', 'group');
  let filter: Filter = 'all';
  const filters = el('div', { className: 'log-filters', label: () => say('logbook.filtersLabel') }, FILTERS.map((key) => {
    const b = el('button', { className: 'btn btn--small', text: () => say(`logbook.filters.${key}`) });
    b.setAttribute('aria-pressed', String(key === filter));
    b.addEventListener('click', () => {
      filter = key;
      for (const other of filters.children) other.setAttribute('aria-pressed', String(other === b));
      refill();
    });
    return b;
  }));
  filters.setAttribute('role', 'group');
  const none = el('p', { className: 'log-none hidden', text: () => say('logbook.none') });
  const full = el('div', { className: 'log-full hidden' }, [filters, list, none]);
  /** Urgent lines, for whoever is listening rather than looking. */
  const aloud = el('div', { className: 'sr-only' });
  aloud.setAttribute('aria-live', 'polite');
  const root = el('section', { className: 'log', label: () => say('logbook.label') }, [recent, full, more, aloud]);

  let all: readonly LogLine[] = [];
  /** The last line there was at the last look. */
  let last: LogLine | undefined;
  const settle = (): void => {
    none.classList.toggle('hidden', list.childElementCount > 0);
    list.scrollTop = list.scrollHeight;
  };
  const refill = (): void => {
    list.replaceChildren(...all.filter((l) => shows(filter, l)).map((l) => lineOf(l, true)));
    settle();
  };
  const setOpen = (to: boolean): void => {
    if (open === to) return;
    open = to;
    root.classList.toggle('is-open', open);
    full.classList.toggle('hidden', !open);
    tell(more, 'text', () => say(open ? 'logbook.less' : 'logbook.more'));
    more.setAttribute('aria-expanded', String(open));
    if (open) refill();
    else list.replaceChildren();
  };
  more.addEventListener('click', () => setOpen(!open));
  onLang(() => {
    all = []; // to be drawn again, as if it were another hall's
    last = undefined;
  });

  return {
    root,
    get open() {
      return open;
    },
    setOpen,
    update(s) {
      const newest = s.log.at(-1);
      if (newest === last && s.log === all) return;
      const seen = s.log === all && last ? s.log.lastIndexOf(last) : -1;
      const fresh = seen < 0 ? [] : s.log.slice(seen + 1);
      const another = seen < 0;
      all = s.log;
      last = newest;
      const tail = s.log.slice(-lines);
      recent.replaceChildren(...Array.from({ length: lines - tail.length }, () => el('div', { className: 'log-line log-line--none' })), ...tail.map((l) => lineOf(l, false)));
      recent.lastElementChild?.classList.add('log-latest');
      const urgent = fresh.filter((l) => l.urgent).map(textOf);
      if (urgent.length > 0) aloud.textContent = urgent.join(' ');
      if (!open) return;
      if (another) {
        refill();
        return;
      }
      const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 8;
      const where = list.scrollTop;
      list.append(...fresh.filter((l) => shows(filter, l)).map((l) => lineOf(l, true)));
      while (list.childElementCount > MAX_LOG) list.firstElementChild?.remove();
      settle();
      if (!atEnd) list.scrollTop = where;
    },
  };
}
