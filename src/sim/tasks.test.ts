/** M12: what a hall is asked for besides being kept. */
import { describe, expect, it } from 'vitest';
import { CAMPAIGN, type Level, THE_CAIRN, validateLevel } from '../data/levels';
import { HONOURS, MOST_TASKS, TASK_CHOICES, TASK_KINDS, type Task, huntLightFor, taskKey, taskText, titleFor } from '../data/tasks';
import { reportOn } from './book';
import { callWave } from './calling';
import { armTrap, planTrap } from './engines';
import { type GameState, createGame, damage, offendEmissary, spawn, strikeHeart, textOf } from './game';
import { gridFromRows } from './grid';
import { tick } from './index';
import { mulberry32 } from './rng';
import { levelFromGrid, parseLevel } from './sandbox';
import { fromJSON, toJSON } from './save';
import { taskDone, taskState } from './tasks';

const asking = (...tasks: Task[]): GameState => createGame(4, undefined, { ...THE_CAIRN, tasks });
const state = (s: GameState): string => taskState(s, s.level.tasks![0]!);
const at = { x: 2, y: 9 };

describe('tasks', () => {
  it('each campaign hall asks for three, and no two halls ask for quite the same', () => {
    for (const l of CAMPAIGN) {
      expect(l.tasks).toHaveLength(3);
      expect(validateLevel(l)).toEqual([]);
    }
    const all = CAMPAIGN.flatMap((l) => l.tasks!.map(taskKey));
    expect(new Set(all).size).toBe(all.length);
    for (const kind of TASK_KINDS) expect([...TASK_CHOICES, ...CAMPAIGN.flatMap((l) => l.tasks!)].some((t) => t.kind === kind)).toBe(true);
    for (const t of TASK_CHOICES) expect(taskText(t)).toMatch(/^[A-Z].*\.$/);
  });

  it('the Heart, the creatures, the Treasury, the engines and the bearer: kept until they are not', () => {
    const heart = asking({ kind: 'heart', n: 80 });
    strikeHeart(heart, spawn(heart, 'knight', at), 15);
    expect(state(heart)).toBe('held');
    heart.heartHp = 100; // mending it does not undo the blow
    strikeHeart(heart, spawn(heart, 'knight', at), 15);
    expect(state(heart)).toBe('lost');
    const losses = asking({ kind: 'losses', n: 0 });
    expect(state(losses)).toBe('held');
    damage(losses, spawn(losses, 'cwn', at), 999);
    expect(state(losses)).toBe('lost');
    const vault = asking({ kind: 'vault' });
    vault.book.lifted = 1;
    expect(state(vault)).toBe('lost');
    const bare = asking({ kind: 'bare' });
    planTrap(bare, 2, 9, 'pit');
    expect(state(bare)).toBe('held'); // drawn, and can still be thought better of
    armTrap(bare, bare.traps[0]!);
    expect(state(bare)).toBe('lost');
    const shrine = asking({ kind: 'shrine' });
    strikeHeart(shrine, spawn(shrine, 'knight', at), 1);
    expect(state(shrine)).toBe('held');
    strikeHeart(shrine, spawn(shrine, 'relic', at), 1);
    expect(state(shrine)).toBe('lost');
  });

  it('gold, prisoners, early calls and company: not yet, until they are', () => {
    const hoard = asking({ kind: 'hoard', n: 200 });
    expect(state(hoard)).toBe('open');
    hoard.gold = 200;
    expect(state(hoard)).toBe('held');
    const taken = asking({ kind: 'taken', n: 2 });
    taken.taken = 1;
    expect(state(taken)).toBe('open');
    taken.taken = 2;
    expect(state(taken)).toBe('done');
    const called = asking({ kind: 'called', n: 1 });
    expect(callWave(called)).toBeNull();
    expect(state(called)).toBe('done');
    const company = asking({ kind: 'company', n: 2 });
    spawn(company, 'cwn', at);
    spawn(company, 'cwn', at);
    tick(company, 1 / 30);
    expect(state(company)).toBe('open');
    const second = spawn(company, 'gwyllgi', at);
    tick(company, 1 / 30);
    company.entities = company.entities.filter((e) => e !== second);
    expect(state(company)).toBe('done');
  });

  it('a lord is for the hounds alone, and nobody and nothing else may touch him', () => {
    const s = asking({ kind: 'hounds' });
    const [hound, dog] = [spawn(s, 'cwn', at), spawn(s, 'gwyllgi', at)];
    const bitten = spawn(s, 'lord', at);
    damage(s, bitten, 5, hound);
    damage(s, bitten, 999, dog);
    expect(state(s)).toBe('open');
    const trapped = spawn(s, 'lord', at);
    damage(s, trapped, 5);
    damage(s, trapped, 999, hound);
    expect(state(s)).toBe('open');
    const run = spawn(s, 'lord', at);
    damage(s, run, 5, hound);
    damage(s, run, 999, hound);
    expect(state(s)).toBe('done');
  });

  it('terms are for keeping as well as making', () => {
    const s = asking({ kind: 'terms' });
    expect(state(s)).toBe('open');
    s.book.trades = 1;
    expect(state(s)).toBe('held');
    offendEmissary(s, spawn(s, 'teg', at), 'struck');
    expect(state(s)).toBe('lost');
  });

  it('count only when the hall is kept, are reported, and are said once', () => {
    const s = asking({ kind: 'taken', n: 1 }, { kind: 'losses', n: 0 });
    s.taken = 1;
    damage(s, spawn(s, 'cwn', at), 999);
    for (let i = 0; i < 5; i++) tick(s, 1 / 30);
    const said = (what: string): number => s.log.filter((l) => textOf(l).includes(what)).length;
    expect([said('Done, as asked: One mortal is taken alive.'), said('past doing now: No creature')]).toEqual([1, 1]);
    const again = fromJSON(toJSON(s));
    tick(again, 1 / 30);
    expect(again.log.filter((l) => textOf(l).includes('Done, as asked'))).toHaveLength(1);
    expect(s.level.tasks!.map((t) => taskDone(s, t))).toEqual([false, false]);
    s.status = 'won';
    expect(reportOn(s)!.tasks.map((t) => t.done)).toEqual([true, false]);
  });

  it('a level from a file is held to them', () => {
    const wrong = (tasks: unknown): string[] => validateLevel({ ...THE_CAIRN, tasks } as Level);
    expect(wrong([{ kind: 'dance' }])).toEqual(["unknown task 'dance'"]);
    expect(wrong([null])).toEqual(["unknown task 'undefined'"]);
    expect(wrong('all')).toEqual(['tasks must be a list']);
    expect(wrong([{ kind: 'hoard' }])).toEqual(["task 'hoard' needs a number"]);
    expect(wrong([{ kind: 'bare' }, { kind: 'bare' }])).toEqual(["task 'bare' is asked for twice"]);
    expect(wrong([...TASK_CHOICES.slice(0, 1), ...TASK_CHOICES.slice(3, 6)])).toEqual([`no more than ${MOST_TASKS} tasks`]);
    const drawn = gridFromRows(THE_CAIRN.rows, 0, mulberry32(1));
    expect(levelFromGrid(drawn, { ...THE_CAIRN, tasks: [{ kind: 'vault' }] }).tasks).toEqual([{ kind: 'vault' }]);
    expect(levelFromGrid(drawn, { ...THE_CAIRN, tasks: [] }).tasks).toBeUndefined();
    expect(parseLevel(JSON.stringify({ ...THE_CAIRN, tasks: [{ kind: 'vault' }] })).tasks).toEqual([{ kind: 'vault' }]);
  });

  it('what they earn is in order, and there are enough of them to earn it', () => {
    expect(HONOURS.at(-1)!.from).toBe(CAMPAIGN.flatMap((l) => l.tasks!).length);
    expect([0, 3, 8, 9, 15].map(titleFor)).toEqual([null, 'Steward of the Lower Hall', 'Steward of the Lower Hall', 'Warden of the Stair', 'Pen Annwn']);
    expect([5, 6].map(huntLightFor)).toEqual([false, true]);
  });
});
