/**
 * Save slots in localStorage, plus file export and import. There is one
 * autosave, written after each wave and whenever the page is hidden, and
 * three slots the player fills by hand.
 */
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
  if (typeof info === 'object' && info.seed === s.seed && info.level === s.level.name) clearSlot('auto');
}

/** 95 seconds as "1:35". */
export const playTime = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** "The Cairn · wave 2 of 3 · 1:35 · 23 Dec, 14:05" */
export function slotText(info: SaveSummary): string {
  const when = new Date(info.savedAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${info.level} · wave ${info.wave} of ${info.waves} · ${playTime(info.time)} · ${when}`;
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
