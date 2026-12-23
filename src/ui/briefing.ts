/** The page before a level: name, lesson, briefing, and a button to descend. */
import { CAMPAIGN, type Level } from '../data/levels';
import { MEANS } from '../data/steward';
import { BESTIARY } from '../data/bestiary';
import { HERO_ROLES } from '../data/waves';
import { FOLLOWERS, RANKS, rankAt } from '../data/veterans';
import { wordsOf } from '../sim/awen';
import type { Veteran } from '../sim/veterans';
import { el } from './dom';
import { TOOL_KEYS } from './toolbar';

/** Resolves with whoever of `veterans` the steward chose to bring. */
export function showBriefing(parent: HTMLElement, level: Level, index: number | null, veterans: readonly Veteran[] = []): Promise<Veteran[]> {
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
    // Mortals who have business the campaign has not shown before.
    const met = new Set(CAMPAIGN.slice(0, index ?? 0).flatMap((l) => l.schedule.waves.flatMap((w) => w.heroes)));
    const strangers = (index ? [...new Set(level.schedule.waves.flatMap((w) => w.heroes))] : []).filter((k) => !met.has(k));
    const comers = strangers.map((k) => el('p', { className: 'overlay-body briefing-word briefing-comer' }, [el('strong', { text: BESTIARY[k].name }), `, new on the stair. ${HERO_ROLES[k]}`]));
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
      el('legend', { text: `Bring up to ${FOLLOWERS} with you` }),
      el('div', { className: 'briefing-roster' }, picks.map(({ who, box }) => el('label', {}, [box, `${who.name} the ${BESTIARY[who.kind].name}, ${RANKS[rankAt(who.xp)]?.name ?? ''}`]))),
    ]);
    const card = el('div', { className: 'overlay-card briefing-card' }, [
      el('div', { className: 'briefing-kicker', text: index === null ? level.lesson : `Level ${index + 1} of 5 · ${level.lesson}` }),
      el('h2', { className: 'overlay-title', text: level.name }),
      el('p', { className: 'overlay-body briefing-body', text: level.briefing }),
      ...comers,
      ...taught,
      ...(picks.length > 0 ? [roster] : []),
      go,
    ]);
    card.setAttribute('role', 'dialog');
    const root = el('div', { className: 'overlay' }, [card]);
    const done = (): void => {
      root.remove();
      window.removeEventListener('keydown', onKey);
      resolve(brought());
    };
    const onKey = (ev: KeyboardEvent): void => {
      // Space ticks the box it is on.
      if (ev.key === 'Enter' || (ev.key === ' ' && !(ev.target instanceof HTMLInputElement))) {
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
