/**
 * The Hall menu: the autosave, three slots, and files. Anything that would
 * lose a hall (saving over one, deleting one, leaving the one in play) asks
 * for a second press on the same button.
 */
import { onLang, say as tr } from '../lang/say';
import { el, tell } from './dom';
import { MANUAL_SLOTS, type Slot, clearSlot, slotInfo, slotText } from './saves';

export interface HallMenuHandlers {
  /** Returns false if the browser would not store it. */
  onSave(slot: Slot): boolean;
  onLoad(slot: Slot): void;
  onExport(): void;
  onImport(): void;
  /** Is there a hall in play that loading another would lose? */
  inPlay(): boolean;
}

export interface HallMenu {
  /** The panel that opens from the Hall button. */
  panel: HTMLElement;
  /** One line beside the menus saying what just happened. */
  note: HTMLElement;
  say(text: string): void;
  /** Read the slots again. */
  refresh(): void;
}

const ARMED_MS = 5000;

/** A button that acts at once, or, when `question` returns text, asks it first and acts on a second press. */
function askingButton(label: () => string, title: () => string, question: () => string | null, say: (text: string, onlyOver?: string) => void, act: () => void): HTMLButtonElement {
  const b = el('button', { className: 'btn btn--small', text: label, title });
  let timer = 0;
  let asked = '';
  const disarm = (): void => {
    if (timer === 0) return;
    window.clearTimeout(timer);
    timer = 0;
    say('', asked); // the question goes, unless something has been said since
    tell(b, 'text', label);
    b.classList.remove('is-armed');
  };
  b.addEventListener('click', () => {
    const q = timer === 0 ? question() : null;
    if (q === null) {
      disarm();
      act();
      return;
    }
    tell(b, 'text', () => tr('saves.sure'));
    b.classList.add('is-armed');
    timer = window.setTimeout(disarm, ARMED_MS);
    asked = q;
    say(q);
  });
  b.addEventListener('blur', disarm);
  return b;
}

export function createHallMenu(h: HallMenuHandlers): HallMenu {
  const note = el('span', { className: 'save-note' });
  note.setAttribute('role', 'status');
  /** `onlyOver`: say it only if that is what the note says now. */
  const say = (text: string, onlyOver?: string): void => {
    if (onlyOver === undefined || note.textContent === onlyOver) note.textContent = text;
  };
  const nameOf = (slot: Slot): string => (slot === 'auto' ? tr('saves.auto') : tr('saves.slot', { n: slot }));
  const leaving = (): string | null => (h.inPlay() ? tr('saves.leaving') : null);

  const rows = (['auto', ...MANUAL_SLOTS] as Slot[]).map((slot) => {
    const text = el('span', { className: 'save-slot-text' });
    const load = askingButton(() => tr('saves.load'), () => tr('saves.loadTip', { slot: nameOf(slot) }), leaving, say, () => {
      h.onLoad(slot);
      refresh();
    });
    const del = askingButton(() => tr('saves.delete'), () => tr('saves.deleteTip', { slot: nameOf(slot) }), () => tr('saves.deleting', { slot: nameOf(slot) }), say, () => {
      clearSlot(slot);
      say(tr('saves.emptied', { slot: nameOf(slot) }));
      refresh();
    });
    const buttons = [load, del];
    if (slot !== 'auto') {
      const taken = (): string | null => (slotInfo(slot) === 'empty' ? null : tr('saves.overwriting', { slot: nameOf(slot) }));
      buttons.unshift(
        askingButton(() => tr('saves.save'), () => tr('saves.saveTip', { slot: nameOf(slot) }), taken, say, () => {
          say(h.onSave(slot) ? tr('saves.saved', { slot: nameOf(slot) }) : tr('saves.refused'));
          refresh();
        }),
      );
    }
    for (const b of buttons) b.setAttribute('aria-describedby', `save-slot-${slot}`);
    text.id = `save-slot-${slot}`;
    const row = el('div', { className: 'save-slot', label: () => nameOf(slot) }, [text, el('span', { className: 'save-slot-buttons' }, buttons)]);
    row.setAttribute('role', 'group');
    return { slot, text, load, del };
  });

  const file = (label: () => string, title: () => string, fn: () => void): HTMLButtonElement => {
    const b = el('button', { className: 'btn btn--small', text: label, title });
    b.addEventListener('click', fn);
    return b;
  };
  const panel = el('div', { className: 'desk-panel desk-column saves' }, [
    ...rows.map((r) => r.text.parentElement as HTMLElement),
    el('div', { className: 'save-slot-buttons' }, [
      file(() => tr('saves.export'), () => tr('saves.exportTip'), h.onExport),
      askingButton(() => tr('saves.import'), () => tr('saves.importTip'), leaving, say, h.onImport),
    ]),
  ]);

  function refresh(): void {
    for (const { slot, text, load, del } of rows) {
      const info = slotInfo(slot);
      text.textContent = tr('saves.is', { slot: nameOf(slot), what: typeof info === 'string' ? tr(`saves.${info}`) : slotText(info) });
      load.disabled = typeof info === 'string';
      del.disabled = info === 'empty';
    }
  }
  refresh();
  onLang(refresh);
  return { panel, note, say, refresh };
}
