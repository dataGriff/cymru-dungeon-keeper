import { el } from './dom';

export interface Notice {
  root: HTMLElement;
  /** Say something over the top of the board, or take it away with null. */
  say(text: string | null): void;
}

/** A line of advice over the board: one at a time, there until it is dealt with, and heard once by a screen reader. */
export function createNotice(): Notice {
  const words = el('p', { className: 'notice-text' });
  const root = el('div', { className: 'notice hidden' }, [words]);
  root.setAttribute('role', 'status');
  let said: string | null = null;
  return {
    root,
    say(text) {
      if (text === said) return;
      said = text;
      root.classList.toggle('hidden', text === null);
      words.textContent = text ?? '';
    },
  };
}
