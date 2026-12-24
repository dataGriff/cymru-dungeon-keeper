/** Optional tasks: things a hall can be asked for besides being kept. What each means is checked in src/sim/tasks.ts. */

import { type Line, line, say, sayLine, worded } from '../lang/say.ts';

/** `n` is how many, where there is a number in it. */
export type Task =
  | { kind: 'heart' | 'losses' | 'hoard' | 'taken' | 'called' | 'company'; n: number }
  | { kind: 'vault' | 'hounds' | 'terms' | 'bare' | 'king' | 'shrine' };
export type TaskKind = Task['kind'];

const COUNTED = ['heart', 'losses', 'hoard', 'taken', 'called', 'company'] as const;
const PLAIN_KINDS = ['vault', 'hounds', 'terms', 'bare', 'king', 'shrine'] as const;
export const TASK_KINDS: readonly TaskKind[] = [...COUNTED, ...PLAIN_KINDS];

export const taskLine = (t: Task): Line => line(`tasks.${t.kind}`, 'n' in t ? { n: t.n } : undefined);
export const taskText = (t: Task): string => sayLine(taskLine(t));

/** One name for each task, to remember it by. */
export const taskKey = (t: Task): string => ('n' in t ? `${t.kind}-${t.n}` : t.kind);

/** The most a level can ask for. */
export const MOST_TASKS = 3;

/** What is wrong with a level's tasks, for a level out of a file. */
export function taskErrors(tasks: unknown): string[] {
  if (tasks === undefined) return [];
  if (!Array.isArray(tasks)) return [say('faults.tasks')];
  const errors: string[] = tasks.length > MOST_TASKS ? [say('faults.manyTasks', { n: MOST_TASKS })] : [];
  const seen = new Set<string>();
  for (const t of tasks as Partial<Record<'kind' | 'n', unknown>>[]) {
    const kind = t?.kind as TaskKind;
    if (!TASK_KINDS.includes(kind)) {
      errors.push(say('faults.task', { what: String(kind) }));
      continue;
    }
    if ((COUNTED as readonly TaskKind[]).includes(kind) && !(Number.isInteger(t.n) && (t.n as number) >= 0)) errors.push(say('faults.taskNumber', { what: kind }));
    if (seen.has(kind)) errors.push(say('faults.taskTwice', { what: kind }));
    seen.add(kind);
  }
  return errors;
}

/** What the editor offers. */
export const TASK_CHOICES: readonly Task[] = [
  { kind: 'heart', n: 100 },
  { kind: 'losses', n: 0 },
  { kind: 'losses', n: 3 },
  { kind: 'vault' },
  { kind: 'hoard', n: 200 },
  { kind: 'called', n: 2 },
  { kind: 'company', n: 4 },
  { kind: 'taken', n: 2 },
  { kind: 'hounds' },
  { kind: 'terms' },
  { kind: 'bare' },
];

/** What the campaign's tasks are worth, by how many are done. None of it is any use in a fight. */
export const HONOURS: readonly { from: number; text: string; title?: string; theme?: true }[] = [
  worded('honours.lower', { from: 3 }),
  worded('honours.light', { from: 6, theme: true }),
  worded('honours.warden', { from: 9 }),
  worded('honours.pen', { from: 15 }),
];
export const titleFor = (done: number): string | null => HONOURS.filter((h) => h.title && done >= h.from).at(-1)?.title ?? null;
export const huntLightFor = (done: number): boolean => HONOURS.some((h) => h.theme && done >= h.from);
