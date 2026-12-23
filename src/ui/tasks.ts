/** The level's optional tasks, in play: a desk menu whose button counts them. */
import { taskText } from '../data/tasks';
import type { GameState } from '../sim/game';
import { type TaskState, taskState } from '../sim/tasks';
import { el } from './dom';

const SAYS: Record<TaskState, string> = { open: 'Not yet', held: 'So far, so good', done: 'Done', lost: 'Past doing' };

export interface TasksMenu {
  root: HTMLDetailsElement;
  update(s: GameState): void;
}

export function createTasksMenu(): TasksMenu {
  const button = el('summary', { className: 'btn btn--menu', text: 'Tasks' });
  const list = el('ul', { className: 'tasks' });
  const root = el('details', { className: 'desk-menu tasks-menu' }, [
    button,
    el('div', { className: 'desk-panel desk-column' }, [list, el('p', { className: 'settings-hint', text: 'Asked for besides keeping the hall. They count when it is kept, and nothing is lost by leaving them.' })]),
  ]);
  let last = '';
  return {
    root,
    update(s) {
      const tasks = (s.level.tasks ?? []).map((t) => ({ text: taskText(t), now: taskState(s, t) }));
      const key = tasks.map((t) => t.text + t.now).join('|');
      if (key === last) return;
      last = key;
      root.classList.toggle('hidden', tasks.length === 0);
      if (tasks.length === 0) root.open = false;
      button.textContent = `Tasks ${tasks.filter((t) => t.now === 'held' || t.now === 'done').length}/${tasks.length}`;
      list.replaceChildren(
        ...tasks.map((t) => el('li', { className: `task task--${t.now}` }, [el('span', { text: t.text }), el('span', { className: 'task-now', text: SAYS[t.now] })])),
      );
    },
  };
}
