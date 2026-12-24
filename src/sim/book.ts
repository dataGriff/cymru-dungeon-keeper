/** The hall's book: what is written down as it happens, and what it says at the end. */
import { BESTIARY, type BeastKind, type HeroKind } from '../data/bestiary';
import { say } from '../lang/say';
import { BLAME, type BlameKey, type Ending, NOTICED, type NoticeKey, PLAIN, VERDICTS, type VerdictKey } from '../data/endings';
import { taskText } from '../data/tasks';
import { type Entity, isCreature, whoIs } from './entities';
import type { GameState } from './game';
import { taskDone } from './tasks';

export type Fate = 'slain' | 'unpaid' | 'unfed' | 'homeless' | 'taken';
export interface Gone {
  id: number;
  name: string;
  kind: BeastKind;
  how: Fate;
}

export interface Book {
  /** The hall's creatures who are gone for good, in the order they went. */
  gone: Gone[];
  /** Coblynau slain. There are always more. */
  coblynau: number;
  /** The most creatures the hall has had at once. */
  most: number;
  /** Gold banked, and paid by Arawn. */
  earned: number;
  /** Gold carried up the stair, and gold lifted out of the vault whether or not it got that far. */
  stolen: number;
  lifted: number;
  /** What the Heart has lost, and to whom. */
  struck: Partial<Record<HeroKind, number>>;
  /** Times the emissary has been struck or robbed. */
  offended: number;
  /** Hafgan was killed. */
  king: boolean;
  /** Cantref Lords, and whether only hounds have hurt each; and how many died of that. */
  lords: Record<number, boolean>;
  hounded: number;
  /** Engines finished, waves called early, terms bought of the emissary. */
  engines: number;
  called: number;
  trades: number;
  /** The most sorts of creature at once. */
  sorts: number;
  /** Waves seen off with the Heart untouched, and with nobody lost. */
  clean: number;
  whole: number;
  /** What the Heart had lost, and how many were gone, at the end of the last. */
  mark: { struck: number; gone: number };
}

export const newBook = (): Book => ({ gone: [], coblynau: 0, most: 0, earned: 0, stolen: 0, lifted: 0, struck: {}, offended: 0, king: false, lords: {}, hounded: 0, engines: 0, called: 0, trades: 0, sorts: 0, clean: 0, whole: 0, mark: { struck: 0, gone: 0 } });

/** Somebody of the hall's is not coming back, as far as anyone knows. */
export function writeOff(s: GameState, e: Entity, how: Fate): void {
  if (isCreature(e)) s.book.gone.push({ id: e.id, name: e.name, kind: e.kind, how });
  else if (e.kind === 'coblyn') s.book.coblynau += 1;
}
/** And yet here they are. */
export const strikeOut = (s: GameState, e: Entity): void => {
  s.book.gone = s.book.gone.filter((g) => g.id !== e.id);
};
const struckIn = (book: Book): number => Object.values(book.struck).reduce((a, b) => a + b, 0);
/** A wave has been seen off: how did it go? */
export function closeWave({ book }: GameState): void {
  const now = { struck: struckIn(book), gone: book.gone.length + book.coblynau };
  if (now.struck === book.mark.struck) book.clean += 1;
  if (now.gone <= book.mark.gone) book.whole += 1;
  book.mark = now;
}
export function countHeads(s: GameState): void {
  const n = s.entities.filter(isCreature).length + s.hand.filter(isCreature).length;
  if (n > s.book.most) s.book.most = n;
}

const lostTo = (s: GameState, how: Fate): number => s.book.gone.filter((g) => g.how === how).length;
/** What did for the hall: the first of these that is true, the plainest causes first. */
export function blameFor(s: GameState): { key: BlameKey; n: number } {
  const { book } = s;
  const heart = struckIn(book);
  const slain = lostTo(s, 'slain');
  /** Enough of them went that way to matter: in a long game somebody always does. */
  const many = (n: number): boolean => n >= Math.max(2, book.gone.length / 4);
  const causes: [BlameKey, number, boolean][] = [
    ['nobody', 0, book.most === 0],
    ['unpaid', lostTo(s, 'unpaid'), many(lostTo(s, 'unpaid'))],
    ['unfed', lostTo(s, 'unfed'), many(lostTo(s, 'unfed'))],
    ['homeless', lostTo(s, 'homeless'), many(lostTo(s, 'homeless'))],
    ['prayed', 0, (book.struck.relic ?? 0) * 2 > heart],
    ['robbed', book.stolen, book.stolen >= 60],
    ['hoarded', Math.floor(s.gold), s.gold >= 100],
    ['few', book.most, book.most <= 4],
    ['slain', slain, slain >= 4],
    ['broken', 0, true],
  ];
  const [key, n] = causes.find(([, , so]) => so)!;
  return { key, n };
}

export const inWords = (seconds: number): string => {
  const [m, sec] = [Math.floor(seconds / 60), Math.floor(seconds % 60)];
  return m === 0 ? say('lasted.seconds', { n: sec }) : say('lasted.minutes', { m, s: String(sec).padStart(2, '0') });
};

export interface Report {
  title: string;
  text: string;
  /** What went wrong and one thing to try, if the Heart was lost. */
  blame: { why: string; try: string } | null;
  /** Arawn's verdict, at the end of the campaign. */
  verdict: { rank: string; noticed: string[]; text: string } | null;
  lines: { what: string; is: string }[];
  /** Everybody lost, by name. */
  gone: string[];
  /** What it was asked for besides, and whether it was done. */
  tasks: { text: string; done: boolean }[];
}

/** The Heart is hardly marked at this much or more. */
const UNMARKED = 70;

/** What Arawn sees when he comes in. Null where he does not come home. */
export function verdictOn(s: GameState): (NonNullable<Report['verdict']> & { key: VerdictKey }) | null {
  if (s.level.win.kind !== 'hunt' || s.status !== 'won') return null;
  const lost = s.book.gone.length;
  const hafgan = s.schedule.waves.some((w) => w.heroes.includes('hafgan'));
  const seen: [NoticeKey, boolean, number][] = [
    ['heart', s.heartHp >= UNMARKED, 0],
    ['hounds', lost <= 5, lost],
    ['gold', s.book.stolen === 0, s.book.stolen],
    ['court', s.book.offended === 0, 0],
    ...(hafgan ? ([['king', s.book.king, 0]] as [NoticeKey, boolean, number][]) : []),
  ];
  const well = seen.filter(([, good]) => good).length;
  const { key, rank, text } = VERDICTS.filter((v) => well >= v.from).at(-1)!;
  return { key, rank, text, noticed: seen.map(([k, good, n]) => (good ? NOTICED[k].well : NOTICED[k].ill(n))) };
}

type Known = Pick<Entity, 'kind' | 'name'>;
/** What there is to tell of Arawn's coming home: enough to tell it again, long after the hall itself is gone. */
export interface Homecoming {
  verdict: VerdictKey;
  /** The Heart has marks on it. */
  marked: boolean;
  stolen: number;
  /** Who came down with the steward from the hall above and is still here, the most experienced first; and who was slain. */
  came: Known[];
  fell: Known[];
}
/** Null where he does not come home. */
export function homecomingOf(s: GameState): Homecoming | null {
  const verdict = verdictOn(s)?.key;
  if (!verdict) return null;
  const known = ({ kind, name }: Known): Known => ({ kind, name });
  return {
    verdict,
    marked: s.heartHp < UNMARKED,
    stolen: s.book.stolen,
    came: [...s.entities, ...s.hand]
      .filter((e) => isCreature(e) && !e.turned && s.brought.some((v) => v.name === e.name && v.kind === e.kind))
      .sort((a, b) => b.xp - a.xp || a.id - b.id)
      .map(known),
    fell: s.book.gone.filter((g) => g.how === 'slain' && g.name).map(known),
  };
}
/** Read one back that may have been written by anything. */
export function readHomecoming(raw: unknown): Homecoming | null {
  const h = raw as Partial<Homecoming> | null;
  if (!h || !VERDICTS.some((v) => v.key === h.verdict)) return null;
  const known = (list: unknown): Known[] =>
    Array.isArray(list)
      ? list.flatMap((k: Partial<Known> | null) => (k && typeof k.name === 'string' && k.name && typeof k.kind === 'string' && Object.hasOwn(BESTIARY, k.kind) ? [{ kind: k.kind, name: k.name }] : []))
      : [];
  return { verdict: h.verdict!, marked: h.marked === true, stolen: Math.max(0, Math.floor(Number(h.stolen)) || 0), came: known(h.came), fell: known(h.fell) };
}

/** The card at the end. Null while the hall is still being played. */
export function reportOn(s: GameState): Report | null {
  if (s.status === 'playing') return null;
  const words: Ending = (s.level.ending ?? PLAIN)[s.status];
  const { book } = s;
  const blame = s.status === 'lost' ? blameFor(s) : null;
  return {
    title: words.title,
    text: words.text,
    blame: blame && { why: BLAME[blame.key].why(blame.n), try: BLAME[blame.key].try },
    verdict: verdictOn(s),
    lines: [
      { what: say('account.kept'), is: inWords(s.time) },
      { what: say('account.slain'), is: String(s.slain) },
      { what: say('account.fled'), is: String(s.fled) },
      { what: say('account.taken'), is: String(s.taken) },
      { what: say('account.earned'), is: String(book.earned) },
      { what: say('account.stolen'), is: String(book.stolen) },
      { what: say('account.lost'), is: book.coblynau > 0 ? say('account.lostCoblynau', { n: book.gone.length, coblynau: book.coblynau }) : String(book.gone.length) },
    ],
    gone: book.gone.map((g) => say(`fates.${g.how}`, { who: whoIs(g) })),
    tasks: (s.level.tasks ?? []).map((t) => ({ text: taskText(t), done: taskDone(s, t) })),
  };
}
