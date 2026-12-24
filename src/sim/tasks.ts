/** How the hall is doing at what it was asked for besides being kept. */
import { type Task, taskLine } from '../data/tasks';
import { line } from '../lang/say';
import { isCreature } from './entities';
import { type GameState, addLog } from './game';

/** `held`: it would count if the hall were won now. `done`: nothing can undo it. `lost`: it is past doing. */
export type TaskState = 'open' | 'held' | 'done' | 'lost';

export function taskState(s: GameState, t: Task): TaskState {
  const { book } = s;
  const keep = (so: boolean): TaskState => (so ? 'held' : 'lost');
  const reach = (so: boolean): TaskState => (so ? 'done' : 'open');
  switch (t.kind) {
    case 'heart':
      return keep(Object.values(book.struck).reduce((a, b) => a + b, 0) <= 100 - t.n);
    case 'losses':
      return keep(book.gone.length <= t.n);
    case 'vault':
      return keep(book.lifted === 0);
    case 'bare':
      return keep(book.engines === 0);
    case 'shrine':
      return keep(!book.struck.relic);
    case 'hoard':
      return s.gold >= t.n ? 'held' : 'open';
    case 'taken':
      return reach(s.taken >= t.n);
    case 'called':
      return reach(book.called >= t.n);
    case 'company':
      return reach(book.sorts >= t.n);
    case 'hounds':
      return reach(book.hounded > 0);
    case 'king':
      return reach(book.king);
    case 'terms':
      if (book.offended > 0) return 'lost';
      return book.trades > 0 ? 'held' : 'open';
  }
}

/** Whether it counts. Nothing does unless the hall is kept. */
export const taskDone = (s: GameState, t: Task): boolean => s.status === 'won' && ['held', 'done'].includes(taskState(s, t));

export function tickTasks(s: GameState): void {
  const sorts = new Set([...s.entities, ...s.hand].filter((e) => isCreature(e) && !e.turned).map((e) => e.kind)).size;
  if (sorts > s.book.sorts) s.book.sorts = sorts;
  s.level.tasks?.forEach((t, i) => {
    const now = taskState(s, t);
    if (now === (s.taskSaid[i] ?? 'open')) return;
    s.taskSaid[i] = now;
    if (now === 'done') addLog(s, line('log.taskDone', { task: taskLine(t) }));
    if (now === 'lost') addLog(s, line('log.taskLost', { task: taskLine(t) }));
  });
}
