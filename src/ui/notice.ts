import { say } from '../lang/say';
import { el } from './dom';

export interface Notice {
  root: HTMLElement;
  /**
   * Say something over the top of the board, or take it away with null.
   * `where` is for a screen reader only. `low` puts it at the foot of the
   * board, out of the way of something near the top.
   */
  say(text: string | null, more?: { where?: string; low?: boolean; skip?: boolean }): void;
}

/** A line over the board: one at a time, there until it is dealt with, and heard once by a screen reader. */
export function createNotice(onSkip: () => void): Notice {
  const words = el('span');
  const where = el('span', { className: 'sr-only' });
  const line = el('p', { className: 'notice-text' }, [words, where]);
  line.setAttribute('role', 'status');
  const skip = el('button', { className: 'btn btn--ghost btn--small notice-skip hidden', text: () => say('board.skip'), title: () => say('board.skipTip') });
  skip.addEventListener('click', onSkip);
  const root = el('div', { className: 'notice is-quiet' }, [line, skip]);
  let said: string | null = null;
  return {
    root,
    say(text, more = {}) {
      root.classList.toggle('is-low', more.low === true);
      skip.classList.toggle('hidden', !more.skip);
      if (text === said) return;
      said = text;
      // Never display: none, or its first words would not be announced.
      root.classList.toggle('is-quiet', text === null);
      words.textContent = text ?? '';
      where.textContent = text && more.where ? ` ${more.where}` : '';
    },
  };
}
