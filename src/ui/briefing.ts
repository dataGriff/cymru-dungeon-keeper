/** The page before a level: name, lesson, briefing, and a button to descend. */
import { CAMPAIGN, type Level } from '../data/levels';
import { MEANS } from '../data/steward';
import { wordsOf } from '../sim/awen';
import { el } from './dom';
import { TOOL_KEYS } from './toolbar';

export function showBriefing(parent: HTMLElement, level: Level, index: number | null): Promise<void> {
  return new Promise((resolve) => {
    const go = el('button', { className: 'btn btn--primary', text: 'Descend' });
    // The words this level adds to what the last one allowed.
    const before = index === null || index === 0 ? [] : wordsOf(CAMPAIGN[index - 1] as Level);
    const taught = (index === null ? [] : wordsOf(level).filter((w) => !before.includes(w))).map((w) =>
      el('p', { className: 'overlay-body briefing-word' }, [
        el('strong', { text: MEANS[w].name }),
        `, a word of power. ${MEANS[w].short} Key ${TOOL_KEYS[w].toUpperCase()}, paid for in awen.`,
      ]),
    );
    const card = el('div', { className: 'overlay-card briefing-card' }, [
      el('div', { className: 'briefing-kicker', text: index === null ? level.lesson : `Level ${index + 1} of 5 · ${level.lesson}` }),
      el('h2', { className: 'overlay-title', text: level.name }),
      el('p', { className: 'overlay-body briefing-body', text: level.briefing }),
      ...taught,
      go,
    ]);
    card.setAttribute('role', 'dialog');
    const root = el('div', { className: 'overlay' }, [card]);
    const done = (): void => {
      root.remove();
      window.removeEventListener('keydown', onKey);
      resolve();
    };
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        done();
      }
    };
    go.addEventListener('click', done);
    window.addEventListener('keydown', onKey);
    parent.append(root);
    go.focus();
  });
}
