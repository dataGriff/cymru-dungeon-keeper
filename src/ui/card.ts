/** Whoever has been picked out in the hall: what it is doing, what it wants, and what would mend it. It lies in a corner of the board. */
import { BESTIARY, type BeastKind } from '../data/bestiary';
import { RANKS } from '../data/veterans';
import { hidden } from '../sim/ai';
import { type Entity, fullName, isCreature, rankOf } from '../sim/entities';
import type { GameState } from '../sim/game';
import { needsOf } from '../sim/needs';
import { el } from './dom';

export interface Card {
  root: HTMLElement;
  /** The id of whoever it is about, or null when it is shut. */
  readonly about: number | null;
  open(e: Entity): void;
  close(): void;
  update(s: GameState): void;
}

const MOOD = { content: 'Content', hungry: 'Hungry', tired: 'Tired', angry: 'Angry', afraid: 'Afraid' } as const;
const WANTS = [['hunger', 'Hunger'], ['tired', 'Tiredness'], ['temper', 'Temper']] as const;

export function createCard(h: { onRead(kind: BeastKind): void }): Card {
  const name = el('h2', { className: 'card-name' });
  const how = el('p', { className: 'card-how' });
  const doing = el('p', { className: 'card-doing' });
  const meters = WANTS.map(([key, label]) => {
    const fill = el('span', { className: 'card-fill' });
    const bar = el('span', { className: 'card-bar' }, [fill]);
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-label', label);
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    return { key, fill, bar, row: [el('dt', { text: label }), el('dd', {}, [bar])] };
  });
  const pay = el('dd');
  const wants = el('dl', { className: 'card-wants' }, [...meters.flatMap((m) => m.row), el('dt', { text: 'Pay' }), pay]);
  const mend = el('ul', { className: 'card-mend' });
  const read = el('button', { className: 'btn btn--small', text: 'Read its page' });
  const shut = el('button', { className: 'btn btn--small', text: 'Close' });
  const root = el('section', { className: 'card hidden' }, [name, how, doing, wants, mend, el('div', { className: 'card-buttons' }, [read, shut])]);
  let about: number | null = null;
  let kind: BeastKind | null = null;
  let last = '';
  const close = (): void => {
    about = null;
    root.classList.add('hidden');
  };
  read.addEventListener('click', () => {
    if (kind) h.onRead(kind);
  });
  shut.addEventListener('click', close);

  const set = (at: HTMLElement, text: string): void => {
    if (at.textContent !== text) at.textContent = text;
  };
  return {
    root,
    get about() {
      return about;
    },
    open(e) {
      about = e.id;
      last = '';
      root.classList.remove('hidden');
    },
    close,
    update(s) {
      if (about === null) return;
      const e = [...s.entities, ...s.hand].find((o) => o.id === about);
      // Gone, or not what it was: Gwydion has put on a shape, and to go on pointing at him would be telling.
      if (!e || (e.kind === 'gwydion' && hidden(s))) {
        close();
        return;
      }
      kind = e.kind;
      const n = needsOf(s, e);
      const mine = isCreature(e);
      root.setAttribute('aria-label', fullName(e));
      set(name, mine || e.name ? fullName(e) : BESTIARY[e.kind].name);
      set(how, [mine ? RANKS[rankOf(e)]?.name : '', mine ? MOOD[e.mood] : '', `${Math.ceil(e.hp)}/${e.maxHp} vigour`, e.carrying > 0 ? `carrying ${e.carrying} gold` : ''].filter(Boolean).join(' · '));
      set(doing, `${n.doing}.`);
      wants.classList.toggle('hidden', n.wants === null);
      if (n.wants) {
        for (const m of meters) {
          const pc = Math.round(n.wants[m.key] * 100);
          m.fill.style.width = `${pc}%`;
          m.bar.setAttribute('aria-valuenow', String(pc));
          m.bar.classList.toggle('is-high', pc >= 50);
        }
        set(pay, n.pay);
      }
      const list = n.mend.length > 0 || !mine ? n.mend : ['It wants for nothing.'];
      const key = list.join('|');
      if (key === last) return;
      last = key;
      mend.replaceChildren(...list.map((text) => el('li', { text })));
    },
  };
}
