/** Optional tasks: things a hall can be asked for besides being kept. What each means is checked in src/sim/tasks.ts. */

/** `n` is how many, where there is a number in it. */
export type Task =
  | { kind: 'heart' | 'losses' | 'hoard' | 'taken' | 'called' | 'company'; n: number }
  | { kind: 'vault' | 'hounds' | 'terms' | 'bare' | 'king' | 'shrine' };
export type TaskKind = Task['kind'];

const COUNTED = ['heart', 'losses', 'hoard', 'taken', 'called', 'company'] as const;
const PLAIN_KINDS = ['vault', 'hounds', 'terms', 'bare', 'king', 'shrine'] as const;
export const TASK_KINDS: readonly TaskKind[] = [...COUNTED, ...PLAIN_KINDS];

/** A sentence that starts with a number starts with a word, up to ten. */
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const many = (n: number, one: string, more: string): string => `${WORDS[n] ?? n} ${n === 1 ? one : more}`;

export function taskText(t: Task): string {
  switch (t.kind) {
    case 'heart':
      return t.n >= 100 ? 'The Heart is never struck.' : `The Heart keeps ${t.n} of its 100.`;
    case 'losses':
      return t.n === 0 ? 'No creature of the hall is lost.' : `No more than ${t.n} of the hall’s creatures are lost.`;
    case 'hoard':
      return `There are ${t.n} gold in hand at the end.`;
    case 'taken':
      return `${many(t.n, 'mortal is', 'mortals are')} taken alive.`;
    case 'called':
      return `${many(t.n, 'wave is', 'waves are')} called early.`;
    case 'company':
      return `${many(t.n, 'sort of creature is', 'sorts of creature are')} in the hall at once.`;
    case 'vault':
      return 'Nobody gets a hand into the Treasury.';
    case 'hounds':
      return 'A Cantref Lord is brought down by the hounds alone.';
    case 'terms':
      return 'The emissary is traded with, and never offended.';
    case 'bare':
      return 'No engine is built.';
    case 'king':
      return 'Hafgan is killed, and does not get up.';
    case 'shrine':
      return 'The Reliquary bearer never reaches the Heart.';
  }
}

/** One name for each task, to remember it by. */
export const taskKey = (t: Task): string => ('n' in t ? `${t.kind}-${t.n}` : t.kind);

/** The most a level can ask for. */
export const MOST_TASKS = 3;

/** What is wrong with a level's tasks, for a level out of a file. */
export function taskErrors(tasks: unknown): string[] {
  if (tasks === undefined) return [];
  if (!Array.isArray(tasks)) return ['tasks must be a list'];
  const errors: string[] = tasks.length > MOST_TASKS ? [`no more than ${MOST_TASKS} tasks`] : [];
  const seen = new Set<string>();
  for (const t of tasks as Partial<Record<'kind' | 'n', unknown>>[]) {
    const kind = t?.kind as TaskKind;
    if (!TASK_KINDS.includes(kind)) {
      errors.push(`unknown task '${String(kind)}'`);
      continue;
    }
    if ((COUNTED as readonly TaskKind[]).includes(kind) && !(Number.isInteger(t.n) && (t.n as number) >= 0)) errors.push(`task '${kind}' needs a number`);
    if (seen.has(kind)) errors.push(`task '${kind}' is asked for twice`);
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
  { from: 3, title: 'Steward of the Lower Hall', text: 'You are Steward of the Lower Hall. It is written on the title screen.' },
  { from: 6, theme: true, text: 'The Hunt’s own light can be had in any hall. It is under Theme, in Settings.' },
  { from: 9, title: 'Warden of the Stair', text: 'You are Warden of the Stair.' },
  { from: 15, title: 'Pen Annwn', text: 'You are Pen Annwn, the Head of Annwn, which has been said of one other mortal, and he had a year of it.' },
];
export const titleFor = (done: number): string | null => HONOURS.filter((h) => h.title && done >= h.from).at(-1)?.title ?? null;
export const huntLightFor = (done: number): boolean => HONOURS.some((h) => h.theme && done >= h.from);
