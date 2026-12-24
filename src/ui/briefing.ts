/** The page before a level: what is asked, who may come, what sort of year it is, and a button to descend. A hall that is not on the map (src/ui/map.ts) is told of here as well. */
import { say } from '../lang/say';
import { CAMPAIGN, type Level } from '../data/levels';
import { MEANS } from '../data/steward';
import { BESTIARY } from '../data/bestiary';
import { HERO_ROLES } from '../data/waves';
import { FOLLOWERS, RANKS, rankAt } from '../data/veterans';
import { taskText } from '../data/tasks';
import { YEARS, type YearKey, yearText } from '../data/years';
import { wordsOf } from '../sim/awen';
import { whoIs } from '../sim/entities';
import type { Veteran } from '../sim/veterans';
import { el } from './dom';
import { TOOL_KEYS } from './toolbar';

export interface Going {
  /** Whoever of the veterans the steward chose to bring. */
  brought: Veteran[];
  year: YearKey;
}

/** Resolves when the steward goes down, or with nothing if they go back to the map. Only a campaign hall is asked what sort of year it is; any other is a common one. */
export function showBriefing(parent: HTMLElement, level: Level, index: number | null, veterans: readonly Veteran[] = [], year: YearKey = 'common', doneBefore: readonly boolean[] = []): Promise<Going | null> {
  return new Promise((resolve) => {
    const go = el('button', { className: 'btn btn--primary', text: say('briefing.go') });
    const back = el('button', { className: 'btn btn--ghost', text: say('map.back') });
    // The words this level adds to what the last one allowed.
    const before = index === null || index === 0 ? [] : wordsOf(CAMPAIGN[index - 1] as Level);
    const taught = (index === null ? [] : wordsOf(level).filter((w) => !before.includes(w))).map((w) =>
      el('p', { className: 'overlay-body briefing-word' }, [
        el('strong', { text: MEANS[w].name }),
        say('briefing.word', { short: MEANS[w].short, key: TOOL_KEYS[w].toUpperCase() }),
      ]),
    );
    // Mortals who have business the campaign has not shown before.
    const met = new Set(CAMPAIGN.slice(0, index ?? 0).flatMap((l) => l.schedule.waves.flatMap((w) => w.heroes)));
    const strangers = (index ? [...new Set(level.schedule.waves.flatMap((w) => w.heroes))] : []).filter((k) => !met.has(k));
    const comers = strangers.map((k) => el('p', { className: 'overlay-body briefing-word briefing-comer' }, [el('strong', { text: BESTIARY[k].name }), say('briefing.comer', { role: HERO_ROLES[k] })]));
    const picks = veterans.map((who, i) => {
      const box = el('input');
      box.type = 'checkbox';
      box.checked = i < FOLLOWERS;
      box.addEventListener('change', () => limit());
      return { who, box };
    });
    const brought = (): Veteran[] => picks.filter((p) => p.box.checked).map((p) => p.who);
    /** With enough chosen, the others wait until one is let go. */
    const limit = (): void => {
      const full = brought().length >= FOLLOWERS;
      for (const { box } of picks) box.disabled = full && !box.checked;
    };
    limit();
    const roster = el('fieldset', { className: 'briefing-veterans' }, [
      el('legend', { text: say('briefing.bring', { n: FOLLOWERS }) }),
      el('div', { className: 'briefing-roster' }, picks.map(({ who, box }) => el('label', {}, [box, say('briefing.veteran', { who: whoIs(who), rank: RANKS[rankAt(who.xp)]?.name ?? '' })]))),
    ]);
    let chosen: YearKey = index === null ? 'common' : year;
    const exactly = el('p', { className: 'briefing-year-text' });
    exactly.setAttribute('aria-live', 'polite');
    const choose = (key: YearKey): void => {
      chosen = key;
      exactly.textContent = yearText(level, key);
    };
    choose(chosen);
    const years = el('fieldset', { className: 'briefing-veterans briefing-years' }, [
      el('legend', { text: say('briefing.year') }),
      el('div', { className: 'briefing-roster' }, YEARS.map((y) => {
        const radio = el('input');
        radio.type = 'radio';
        radio.name = 'year';
        radio.checked = y.key === chosen;
        radio.addEventListener('change', () => choose(y.key));
        return el('label', {}, [radio, y.name]);
      })),
      exactly,
    ]);
    const asked = (level.tasks ?? []).map((t, i) => el('li', { className: `task${doneBefore[i] ? ' task--done' : ''}` }, [el('span', { text: taskText(t) }), ...(doneBefore[i] ? [el('span', { className: 'task-now', text: say('briefing.before') })] : [])]));
    const tasks = el('section', { className: 'briefing-veterans' }, [el('h3', { className: 'briefing-asked', text: say('briefing.tasks') }), el('ul', { className: 'tasks' }, asked)]);
    const card = el('div', { className: 'overlay-card briefing-card' }, [
      el('div', { className: 'briefing-kicker', text: index === null ? level.lesson : say('briefing.level', { n: index + 1, of: CAMPAIGN.length, lesson: level.lesson }) }),
      el('h2', { className: 'overlay-title', text: level.name }),
      ...(index === null ? [el('p', { className: 'overlay-body briefing-body', text: level.briefing })] : []),
      ...comers,
      ...taught,
      ...(asked.length > 0 ? [tasks] : []),
      ...(picks.length > 0 ? [roster] : []),
      ...(index === null ? [] : [years]),
      el('div', { className: 'briefing-row' }, [go, ...(index === null ? [] : [back])]),
    ]);
    card.setAttribute('role', 'dialog');
    const root = el('div', { className: 'overlay' }, [card]);
    const done = (going: Going | null): void => {
      root.remove();
      window.removeEventListener('keydown', onKey);
      resolve(going);
    };
    const down = (): void => done({ brought: brought(), year: chosen });
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.repeat && ev.key === 'Enter') {
        ev.preventDefault(); // still held from the page before
        return;
      }
      // Space ticks the box it is on.
      if (ev.key === 'Enter' || (ev.key === ' ' && !(ev.target instanceof HTMLInputElement))) {
        ev.preventDefault();
        if (ev.target === back) done(null);
        else down();
      }
    };
    go.addEventListener('click', down);
    back.addEventListener('click', () => done(null));
    window.addEventListener('keydown', onKey);
    parent.append(root);
    go.focus();
  });
}
