import { onLang, say } from '../lang/say';
import type { Report } from '../sim/book';
import { type Score, inFigures } from '../sim/score';
import { el, tell } from './dom';

export type OverlayMode = 'hidden' | 'won' | 'lost' | 'paused' | 'confirm';

export interface EndExtras {
  /** What the tasks have just earned. */
  honours: readonly string[];
  /** For an endless hall: what it was worth, the best there have been of that seed, and something to copy. */
  score?: Score & { best: { text: string; now: boolean }[]; share: string };
}

/** How a hall ended. `next` is a second button (the next level, say), if there is one. */
export interface Account {
  report: Report;
  extra: EndExtras;
  next?: { label: string; onNext: () => void };
}

export interface Overlay {
  root: HTMLElement;
  mode: OverlayMode;
  /** How it ended. The account is asked for again if the language is changed. */
  show(status: 'won' | 'lost', account: () => Account): void;
  pause(): void;
  confirmRestart(): void;
  /** Say that the hall could not be saved, and let a second press leave anyway. */
  leaveUnsaved(): void;
  hide(): void;
}

const TO_TITLE = (): string => say('over.toTitle');

/** The verdict or the blame, the figures, and the names. */
const figures = (lines: readonly { what: string; is: string }[]): HTMLElement =>
  el('dl', { className: 'account-figures' }, lines.flatMap(({ what, is }) => [el('dt', { text: what }), el('dd', { text: is })]));

/** Copies the result, or, where the browser will not have it, shows it to be copied by hand. */
function shareButton(text: string): HTMLElement {
  const b = el('button', { className: 'btn btn--small', text: say('over.copy') });
  const said = el('span', { className: 'account-copied' });
  said.setAttribute('role', 'status');
  b.addEventListener('click', () => {
    const byHand = (): void => {
      const box = el('textarea', { className: 'account-share' });
      box.value = text;
      box.readOnly = true;
      box.rows = 3;
      box.setAttribute('aria-label', say('over.result'));
      b.replaceWith(box);
      box.select();
    };
    if (!('clipboard' in navigator)) byHand();
    else
      navigator.clipboard.writeText(text).then(() => {
        said.textContent = say('over.copied');
      }, byHand);
  });
  return el('p', { className: 'account-sharing' }, [b, said]);
}

function scoreCard({ total, lines, best, share }: NonNullable<EndExtras['score']>): HTMLElement[] {
  const list = el('ol', { className: 'account-best' }, best.map(({ text, now }) => el('li', { className: now ? 'is-now' : '', text: now ? say('over.bestNow', { game: text }) : text })));
  list.setAttribute('aria-label', say('over.bestLabel'));
  return [el('p', { className: 'account-rank', text: say('over.points', { points: inFigures(total) }) }), figures(lines), ...(best.length > 0 ? [list] : []), shareButton(share)];
}

function accountOf(r: Report, { honours, score }: EndExtras): HTMLElement[] {
  const out: HTMLElement[] = score ? scoreCard(score) : [];
  if (r.verdict) {
    out.push(
      el('ul', { className: 'account-noticed' }, r.verdict.noticed.map((text) => el('li', { text }))),
      el('p', { className: 'overlay-body', text: r.verdict.text }),
      el('p', { className: 'account-rank', text: r.verdict.rank }),
    );
  }
  if (r.blame) {
    out.push(
      el('p', { className: 'account-blame' }, [el('strong', { text: say('over.wrong') }), r.blame.why]),
      el('p', { className: 'account-blame' }, [el('strong', { text: say('over.try') }), r.blame.try]),
    );
  }
  if (r.tasks.length > 0) {
    const tasks = r.tasks.map(({ text, done }) => el('li', { className: `task task--${done ? 'done' : 'lost'}` }, [el('span', { text }), el('span', { className: 'task-now', text: say(done ? 'over.done' : 'over.notDone') })]));
    const list = el('ul', { className: 'tasks account-tasks' }, tasks);
    list.setAttribute('aria-label', say('over.tasksLabel'));
    out.push(list);
  }
  out.push(...honours.map((text) => el('p', { className: 'account-honour', text })));
  out.push(figures(r.lines));
  if (r.gone.length > 0) {
    const names = el('ul', { className: 'account-gone' }, r.gone.map((text) => el('li', { text })));
    names.setAttribute('aria-label', say('over.goneLabel'));
    names.tabIndex = 0; // a long list scrolls inside itself, by keyboard too
    out.push(names);
  }
  return out;
}

export function createOverlay(handlers: { onRestart: () => void; onResume: () => void; onTitle: () => void }): Overlay {
  const title = el('h2', { className: 'overlay-title' });
  const body = el('p', { className: 'overlay-body' });
  const primary = el('button', { className: 'btn btn--primary' });
  const secondary = el('button', { className: 'btn btn--ghost' });
  const toTitle = el('button', { className: 'btn btn--ghost', text: TO_TITLE });
  toTitle.addEventListener('click', handlers.onTitle);
  const account = el('div', { className: 'overlay-account hidden' });
  const buttons = el('div', { className: 'overlay-buttons' }, [primary, secondary, toTitle]);
  const card = el('div', { className: 'overlay-card' }, [title, body, account, buttons]);
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'overlay-title');
  title.id = 'overlay-title';
  const root = el('div', { className: 'overlay hidden' }, [card]);

  const noAccount = (): void => {
    account.classList.add('hidden');
    root.classList.remove('overlay--end');
  };

  /** Draws the account up again. */
  let again: () => void = () => undefined;
  const fill = ({ report, extra, next }: Account): void => {
    tell(toTitle, 'text', TO_TITLE);
    tell(toTitle, 'title', '');
    root.classList.remove('overlay-pause');
    tell(title, 'text', report.title);
    tell(body, 'text', report.text);
    account.replaceChildren(...accountOf(report, extra));
    account.classList.remove('hidden');
    root.classList.add('overlay--end');
    toTitle.classList.remove('hidden');
    if (next) {
      tell(primary, 'text', next.label);
      primary.onclick = next.onNext;
      tell(secondary, 'text', () => say('over.again'));
      secondary.onclick = handlers.onRestart;
      secondary.classList.remove('hidden');
    } else if (report.verdict) {
      // The end of the campaign: nothing follows but the title.
      tell(primary, 'text', TO_TITLE);
      primary.onclick = handlers.onTitle;
      tell(secondary, 'text', () => say('over.again'));
      secondary.onclick = handlers.onRestart;
      secondary.classList.remove('hidden');
      toTitle.classList.add('hidden');
    } else {
      tell(primary, 'text', () => say('over.retry'));
      primary.onclick = handlers.onRestart;
      secondary.classList.add('hidden');
    }
  };
  onLang(() => {
    if (overlay.mode === 'won' || overlay.mode === 'lost') again();
  });

  const overlay: Overlay = {
    root,
    mode: 'hidden',
    show(status, account) {
      overlay.mode = status;
      again = () => fill(account());
      again();
      root.classList.toggle('overlay-lost', status === 'lost');
      root.classList.remove('hidden');
      primary.focus({ preventScroll: true }); // the account is read from the top
      root.scrollTop = 0;
    },
    pause() {
      overlay.mode = 'paused';
      noAccount();
      tell(title, 'text', () => say('over.paused'));
      tell(body, 'text', () => say('over.pausedText'));
      tell(primary, 'text', () => say('over.resume'));
      primary.onclick = handlers.onResume;
      secondary.classList.add('hidden');
      tell(toTitle, 'text', TO_TITLE);
      tell(toTitle, 'title', () => say('over.toTitleTip'));
      toTitle.classList.remove('hidden');
      root.classList.remove('overlay-lost');
      root.classList.add('overlay-pause');
      root.classList.remove('hidden');
    },
    confirmRestart() {
      overlay.mode = 'confirm';
      noAccount();
      root.classList.remove('overlay-pause');
      tell(title, 'text', () => say('over.restart'));
      tell(body, 'text', () => say('over.restartText'));
      tell(primary, 'text', () => say('over.restartYes'));
      primary.onclick = handlers.onRestart;
      tell(secondary, 'text', () => say('over.restartNo'));
      secondary.onclick = handlers.onResume;
      secondary.classList.remove('hidden');
      toTitle.classList.add('hidden');
      root.classList.remove('overlay-lost');
      root.classList.remove('hidden');
      secondary.focus();
    },
    leaveUnsaved() {
      tell(toTitle, 'text', () => say('over.unsaved'));
    },
    hide() {
      overlay.mode = 'hidden';
      root.classList.remove('overlay-pause');
      root.classList.add('hidden');
    },
  };
  return overlay;
}
