/**
 * Save slots in localStorage, plus file export and import. There is one
 * autosave, written after each wave and whenever the page is hidden, and
 * three slots the player fills by hand.
 */
import { lang, say } from '../lang/say';
import { VERDICTS } from '../data/endings';
import { CAMPAIGN } from '../data/levels';
import { type Homecoming, readHomecoming } from '../sim/book';
import { type Task, taskKey } from '../data/tasks';
import { YEARS, type YearKey, isYear } from '../data/years';
import type { GameState } from '../sim/game';
import { type Veteran, readVeterans } from '../sim/veterans';
import { type SaveSummary, describeSave, fromJSON, toJSON } from '../sim/save';

export type Slot = 'auto' | 1 | 2 | 3;
export const MANUAL_SLOTS = [1, 2, 3] as const;

/** Slot 1 keeps the key of the single slot the game first shipped with, so that save is still there. */
export const SLOT_KEYS: Record<Slot, string> = {
  auto: 'annwn.autosave.v1',
  1: 'annwn.save.v1',
  2: 'annwn.save.v1.2',
  3: 'annwn.save.v1.3',
};
export const CAMPAIGN_KEY = 'annwn.campaign.v1';
export const VETERANS_KEY = 'annwn.veterans.v1';

export function saveToSlot(s: GameState, slot: Slot): boolean {
  try {
    localStorage.setItem(SLOT_KEYS[slot], toJSON(s));
    return true;
  } catch {
    return false;
  }
}

/** The hall in a slot, or null if there is none or it cannot be read. */
export function loadFromSlot(slot: Slot): GameState | null {
  try {
    const raw = localStorage.getItem(SLOT_KEYS[slot]);
    return raw ? fromJSON(raw) : null;
  } catch {
    return null;
  }
}

/** What is in a slot, without opening it. */
export function slotInfo(slot: Slot): SaveSummary | 'empty' | 'unreadable' {
  try {
    const raw = localStorage.getItem(SLOT_KEYS[slot]);
    return raw ? describeSave(raw) : 'empty';
  } catch {
    return 'unreadable';
  }
}

export function clearSlot(slot: Slot): void {
  try {
    localStorage.removeItem(SLOT_KEYS[slot]);
  } catch {
    /* ignore */
  }
}

/** Forget the autosave if it is of this hall: its story is over. Another hall's autosave is left alone. */
export function clearAutosaveOf(s: GameState): void {
  const info = slotInfo('auto');
  if (typeof info === 'object' && info.seed === s.seed && info.id === s.level.id) clearSlot('auto');
}

/** 95 seconds as "1:35". */
export const playTime = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** How far along a saved hall is. */
export const waveText = (info: SaveSummary): string => (info.waves === null ? say('saves.wave', { n: info.wave }) : say('saves.waveOf', { n: info.wave, of: info.waves }));

/** "The Cairn · wave 2 of 3 · 1:35 · 23 Dec, 14:05" */
export function slotText(info: SaveSummary): string {
  const when = new Date(info.savedAt).toLocaleString(lang() === 'cy' ? 'cy' : undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${info.level} · ${waveText(info)} · ${playTime(info.time)} · ${when}`;
}

/** Campaign progress: the index of the furthest level reached. */
export function campaignProgress(): number {
  try {
    return Math.max(0, Number(localStorage.getItem(CAMPAIGN_KEY) ?? '0') || 0);
  } catch {
    return 0;
  }
}

export function setCampaignProgress(index: number): void {
  try {
    localStorage.setItem(CAMPAIGN_KEY, String(Math.max(campaignProgress(), index)));
  } catch {
    /* ignore */
  }
}

const KEPT_KEY = 'annwn.kept.v1';
const YEAR_KEY = 'annwn.year.v1';
type Kept = Record<YearKey, number[]>;
/** Which campaign halls have been kept, by the sort of year. Before there were years, they were all common. */
function readKept(): Kept {
  try {
    const raw = JSON.parse(localStorage.getItem(KEPT_KEY) ?? 'null') as Partial<Record<YearKey, unknown>> | null;
    const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n)) : []);
    if (raw) return { quiet: list(raw.quiet), common: list(raw.common), bad: list(raw.bad) };
  } catch {
    /* as if there were none */
  }
  return { quiet: [], common: Array.from({ length: campaignProgress() }, (_, i) => i), bad: [] };
}
export const keptIn = (index: number): YearKey[] => {
  const kept = readKept();
  return YEARS.map((y) => y.key).filter((k) => kept[k].includes(index));
};
/** Call before the campaign's progress is moved on. */
export function setKept(index: number, year: YearKey): void {
  const kept = readKept();
  if (!kept[year].includes(index)) kept[year].push(index);
  try {
    localStorage.setItem(KEPT_KEY, JSON.stringify(kept));
  } catch {
    /* ignore */
  }
}
/** The sort of year last chosen. */
export function chosenYear(): YearKey {
  try {
    const v = localStorage.getItem(YEAR_KEY);
    return isYear(v) ? v : 'common';
  } catch {
    return 'common';
  }
}
export function setChosenYear(year: YearKey): void {
  try {
    localStorage.setItem(YEAR_KEY, year);
  } catch {
    /* ignore */
  }
}

const TASKS_KEY = 'annwn.tasks.v1';
/** The tasks done in each campaign hall, by the names in data/tasks.ts, whichever game each was done in. */
function readTasks(): Record<string, string[]> {
  try {
    const raw = JSON.parse(localStorage.getItem(TASKS_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v.filter((t): t is string => typeof t === 'string') : []]));
  } catch {
    return {};
  }
}
/** Which of a campaign hall's tasks have been done, in the order it asks for them. */
export function tasksDone(index: number): boolean[] {
  const done = readTasks()[String(index)] ?? [];
  return (CAMPAIGN[index]?.tasks ?? []).map((t) => done.includes(taskKey(t)));
}
export const allTasksDone = (): number => CAMPAIGN.reduce((n, _, i) => n + tasksDone(i).filter(Boolean).length, 0);
export function setTasksDone(index: number, tasks: readonly Task[]): void {
  try {
    const all = readTasks();
    all[String(index)] = [...new Set([...(all[String(index)] ?? []), ...tasks.map(taskKey)])];
    localStorage.setItem(TASKS_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

const BEST_KEY = 'annwn.best.v1';
export interface Best {
  score: number;
  waves: number;
  time: number;
  /** Wall-clock milliseconds. */
  at: number;
}
/** How many are kept for each seed, and how many seeds. */
const BEST_EACH = 3;
const BEST_SEEDS = 60;
function readBest(): Record<string, Best[]> {
  try {
    const raw = JSON.parse(localStorage.getItem(BEST_KEY) ?? '{}') as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const sound = (b: Partial<Best> | null): b is Best => !!b && [b.score, b.waves, b.time, b.at].every(Number.isFinite);
    return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? (v as (Partial<Best> | null)[]).filter(sound) : []]));
  } catch {
    return {};
  }
}
/** The best games of a sandbox seed, the best first. */
export const bestOf = (seed: number): Best[] => readBest()[String(seed)] ?? [];
/** Put a game among them, and say where it came: 0 is the best there has been, null is nowhere. */
export function addBest(seed: number, game: Best): number | null {
  const all = readBest();
  const list = [...(all[String(seed)] ?? []), game].sort((a, b) => b.score - a.score).slice(0, BEST_EACH);
  const place = list.indexOf(game);
  if (place < 0) return null;
  all[String(seed)] = list;
  // The seeds played longest ago make room.
  const latest = (games: Best[]): number => Math.max(0, ...games.map((b) => b.at));
  const kept = Object.entries(all).sort(([, a], [, b]) => latest(b) - latest(a)).slice(0, BEST_SEEDS);
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    /* ignore */
  }
  return place;
}

const TAUGHT_KEY = 'annwn.taught.v1';
/** Whether the lesson in the first hall is over: taken, passed by, or never needed. */
export function taught(): boolean {
  try {
    return localStorage.getItem(TAUGHT_KEY) === '1' || campaignProgress() > 0;
  } catch {
    return true; // nowhere to remember it, so do not give it every time
  }
}
export function setTaught(): void {
  try {
    localStorage.setItem(TAUGHT_KEY, '1');
  } catch {
    /* ignore */
  }
}

const OPENING_KEY = 'annwn.opening.v1';
/** Whether the opening has been seen or skipped, or the player was here before there was one. */
export function openingSeen(): boolean {
  try {
    return localStorage.getItem(OPENING_KEY) === '1' || campaignProgress() > 0;
  } catch {
    return true; // as above
  }
}
export function setOpeningSeen(): void {
  try {
    localStorage.setItem(OPENING_KEY, '1');
  } catch {
    /* ignore */
  }
}

const HOME_KEY = 'annwn.home.v1';
/** The best homecoming there has been, to be told again. Null until there has been one. */
export function homecoming(): Homecoming | null {
  try {
    return readHomecoming(JSON.parse(localStorage.getItem(HOME_KEY) ?? 'null'));
  } catch {
    return null;
  }
}
/** Keep it, unless there has been a better. */
export function setHomecoming(h: Homecoming): void {
  const place = ({ verdict }: Homecoming): number => VERDICTS.findIndex((v) => v.key === verdict);
  const had = homecoming();
  if (had && place(had) > place(h)) return;
  try {
    localStorage.setItem(HOME_KEY, JSON.stringify(h));
  } catch {
    /* ignore */
  }
}

/** Who could follow the steward into a campaign level: the survivors of the last time the one before it was won. */
export function veteransFor(index: number): Veteran[] {
  try {
    const all = JSON.parse(localStorage.getItem(VETERANS_KEY) ?? '{}') as Record<string, unknown> | null;
    return readVeterans(all?.[String(index)]);
  } catch {
    return [];
  }
}

export function setVeteransFor(index: number, veterans: readonly Veteran[]): void {
  try {
    const raw = JSON.parse(localStorage.getItem(VETERANS_KEY) ?? '{}') as unknown;
    const all = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    localStorage.setItem(VETERANS_KEY, JSON.stringify({ ...all, [index]: veterans }));
  } catch {
    /* ignore */
  }
}

/** Hand the player a file. */
export function download(name: string, text: string, type = 'application/json'): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ask the player for a file and read it as text. */
export function pickFile(accept = '.json'): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      if (!f) {
        resolve(null);
        return;
      }
      f.text().then(resolve, () => resolve(null));
    });
    input.click();
  });
}
