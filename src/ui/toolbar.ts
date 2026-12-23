import { DOORS, DOOR_ORDER, type DoorKind } from '../data/doors';
import { ENGINES, ENGINE_ORDER, type EngineKind } from '../data/engines';
import { HAND, HORN, MEANS, WORD_ORDER, WORD_STATS, type WordKind, isWord } from '../data/steward';
import { wordWait, wordsOf } from '../sim/awen';
import { RANKS, SPARRING } from '../data/veterans';
import { ROOM_COST } from '../sim/economy';
import { type GameState, roomsOf } from '../sim/game';
import { type RoomTile, Tile } from '../sim/grid';
import { el } from './dom';
import { type IconName, iconCanvas, setIcon } from './icons';

export type Tool = 'hand' | 'horn' | WordKind | 'dig' | 'lair' | 'hatchery' | 'treasury' | 'pool' | 'sparring' | 'cells' | 'cauldron' | EngineKind | DoorKind;
export type TrapTool = EngineKind;
export const isTrapTool = (t: Tool): t is TrapTool => t in ENGINES;

export const TOOL_ROOM: Record<Exclude<Tool, 'dig' | 'hand' | 'horn' | WordKind | TrapTool | DoorKind>, RoomTile> = {
  lair: Tile.Lair,
  hatchery: Tile.Hatchery,
  treasury: Tile.Treasury,
  pool: Tile.Pool,
  sparring: Tile.Sparring,
  cells: Tile.Cells,
  cauldron: Tile.Cauldron,
};

/** Keyboard shortcut per tool. */
export const TOOL_KEYS: Record<Tool, string> = {
  hand: 'g',
  dig: 'd',
  lair: 'l',
  hatchery: 'h',
  treasury: 't',
  pool: 'p',
  sparring: 'a',
  cells: 'x',
  cauldron: 'v',
  pit: 'i',
  boulder: 'b',
  snare: 's',
  bell: 'k',
  hoard: 'o',
  oak: 'j',
  iron: 'u',
  horn: 'n',
  mend: 'q',
  dark: 'w',
  haste: 'e',
  fall: 'f',
};

const ENGINE_LABEL: Record<EngineKind, string> = { pit: 'Pit', boulder: 'Boulder', snare: 'Snare', bell: 'Bell', hoard: 'Hoard' };

interface ToolDef {
  tool: Tool;
  label: string;
  icon: IconName;
  /** Gold, or awen for a word. */
  cost?: number;
  hint: string;
}

/** The horn, which always answers, and the words, which the level hides or shows. */
const VOICE: ToolDef[] = [
  { tool: 'horn', label: 'Horn', icon: 'call', cost: HORN.cost, hint: `${MEANS.horn.short} Click it again to take it up.` },
  ...WORD_ORDER.map((tool) => ({
    tool,
    label: MEANS[tool].label,
    icon: tool,
    cost: WORD_STATS[tool].cost,
    hint: `${MEANS[tool].name}: ${MEANS[tool].short}`,
  })),
];

const GROUPS: { name: string; tools: ToolDef[] }[] = [
  {
    name: 'Steward',
    tools: [
      { tool: 'hand', label: 'Hand', icon: 'hand', hint: `${MEANS.hand.short} Right-click sets them all down.` },
      { tool: 'dig', label: 'Dig', icon: 'dig', hint: 'Mark rock for the Coblynau. Click or drag; right-click or click again to unmark. Click a creature to see how it does and read its page.' },
    ],
  },
  { name: 'Voice', tools: VOICE },
  {
    name: 'Doors',
    tools: DOOR_ORDER.map((tool) => ({
      tool,
      label: DOORS[tool].label,
      icon: tool,
      cost: DOORS[tool].stats.cost,
      hint: `${DOORS[tool].name}: ${DOORS[tool].short} Plan in a gap one tile wide and a Coblyn hangs it. Click a hung one to lock or unlock it; right-click to sell it.`,
    })),
  },
  {
    name: 'Rooms',
    tools: [
      { tool: 'lair', label: 'Lair', icon: 'lair', cost: ROOM_COST[Tile.Lair], hint: 'Paint onto floor. Creatures sleep here. Right-click or click again to sell for half.' },
      { tool: 'hatchery', label: 'Hatchery', icon: 'hatchery', cost: ROOM_COST[Tile.Hatchery], hint: 'Paint onto floor. Creatures eat here, an egg at a time, and it can run out. Right-click or click again to sell for half.' },
      { tool: 'treasury', label: 'Treasury', icon: 'treasury', cost: ROOM_COST[Tile.Treasury], hint: 'Paint onto floor. Holds your gold; bigger rooms hold more per tile. Right-click or click again to sell for half.' },
      { tool: 'pool', label: 'Pool', icon: 'pool', cost: ROOM_COST[Tile.Pool], hint: 'Paint onto floor. The water-beasts rest here. Right-click or click again to sell for half.' },
      { tool: 'sparring', label: 'Sparring', icon: 'sparring', cost: ROOM_COST[Tile.Sparring], hint: `Paint onto floor. Idle creatures practise here, a gold piece a bout, until they are ${RANKS[SPARRING.upTo]?.name ?? ''}. Right-click or click again to sell for half.` },
      { tool: 'cells', label: 'Cells', icon: 'cells', cost: ROOM_COST[Tile.Cells], hint: 'Paint onto floor. Beaten mortals are carried here alive, one to a tile; what to do with them is asked beside the manual. Right-click or click again to sell for half.' },
      { tool: 'cauldron', label: 'Cauldron', icon: 'cauldron', cost: ROOM_COST[Tile.Cauldron], hint: 'Set down whole, on two tiles by two. The hall\'s dead are carried to it, and for awen they come back without a voice. One to a hall. Right-click or click again to sell for half.' },
    ],
  },
  {
    name: 'Engines',
    tools: [
      ...ENGINE_ORDER.map((tool) => ({
        tool,
        label: ENGINE_LABEL[tool],
        icon: tool,
        cost: ENGINES[tool].stats.cost,
        hint: `${ENGINES[tool].name}: ${ENGINES[tool].short} Plan on floor and a Coblyn builds it; once sprung, he sets it again for ${ENGINES[tool].stats.reset} gold. Click again to cancel a planned one or clear a spent one.`,
      })),
    ],
  },
];

export interface ToolbarHandlers {
  onTool(tool: Tool): void;
  onSound(): void;
  onPause(): void;
  onSpeed(speed: number): void;
  onRestart(): void;
  onUndo(): void;
  onWays(): void;
}

export interface Toolbar {
  root: HTMLElement;
  active: Tool;
  setActive(tool: Tool): void;
  /** Point at a tool, or at none. */
  setWanted(tool: Tool | null): void;
  setSound(on: boolean): void;
  /** Whether there is a stroke to take back. */
  setUndo(can: boolean): void;
  /** Whether the mortals' way in is being shown. */
  setWays(on: boolean): void;
  setPaused(paused: boolean): void;
  setSpeed(speed: number): void;
  /** Grey out what the purse or the awen cannot pay for, count down resting words, and show only the words this level allows. */
  update(s: GameState): void;
}

export const SPEEDS = [1, 2, 3] as const;

const group = (name: string, children: HTMLElement[]): HTMLElement => {
  const g = el('div', { className: 'tool-group' }, [el('span', { className: 'tool-group-name', text: name }), el('div', { className: 'tool-group-row' }, children)]);
  g.setAttribute('role', 'group');
  g.setAttribute('aria-label', name);
  return g;
};

export function createToolbar(h: ToolbarHandlers): Toolbar {
  const buttons = new Map<Tool, HTMLButtonElement>();
  const costs: { b: HTMLButtonElement; cost: number }[] = [];
  const inHand = el('span', { className: 'tool-cost tool-cost--count' });
  const words = new Map<WordKind, { b: HTMLButtonElement; chip: HTMLElement }>();

  const root = el('div', { className: 'toolbar' });
  root.setAttribute('role', 'toolbar');
  root.setAttribute('aria-label', 'Steward tools');
  for (const { name, tools } of GROUPS) {
    const row: HTMLElement[] = [];
    for (const { tool, label, icon, cost, hint } of tools) {
      const key = TOOL_KEYS[tool].toUpperCase();
      const coin = isWord(tool) ? 'awen' : 'gold';
      const b = el('button', { className: 'btn btn--tool', title: `${label}${cost ? ` (${cost} ${coin})` : ''}. ${hint} Key ${key}.` });
      // The visible contents are the accessible name ("Lair 15 gold"); the hint is the description.
      b.append(iconCanvas(icon, 2));
      b.append(el('span', { className: 'tool-label', text: label }));
      const chip = el('span', { className: `tool-cost${isWord(tool) ? ' tool-cost--awen' : ''}` }, [`${cost}`, el('span', { className: 'sr-only', text: ` ${coin}` })]);
      if (tool === 'hand') b.append(inHand);
      else if (cost) b.append(chip);
      const kbd = el('kbd', { className: 'tool-key', text: key });
      kbd.setAttribute('aria-hidden', 'true');
      b.append(kbd);
      b.setAttribute('aria-keyshortcuts', key);
      b.addEventListener('click', () => h.onTool(tool));
      buttons.set(tool, b);
      if (isWord(tool)) words.set(tool, { b, chip });
      else if (cost) costs.push({ b, cost });
      row.push(b);
    }
    root.append(group(name, row));
  }
  const pauseIcon = iconCanvas('pause', 2);
  const pause = el('button', { className: 'btn btn--square', title: 'Pause the hall (Space)' }, [pauseIcon]);
  pause.setAttribute('aria-label', 'Pause, key Space');
  pause.setAttribute('aria-keyshortcuts', 'Space');
  pause.addEventListener('click', h.onPause);
  const speedButtons = SPEEDS.map((sp) => {
    const b = el('button', { className: 'btn btn--square', text: `${sp}×`, title: `Speed ${sp}× (${sp})` });
    b.setAttribute('aria-keyshortcuts', String(sp));
    b.addEventListener('click', () => h.onSpeed(sp));
    return b;
  });
  const restart = el('button', { className: 'btn btn--square', title: 'Start again (R)' }, [iconCanvas('restart', 2)]);
  restart.setAttribute('aria-label', 'Restart, key R');
  restart.setAttribute('aria-keyshortcuts', 'R');
  restart.addEventListener('click', h.onRestart);
  const undo = el('button', { className: 'btn btn--square', title: 'Take back the last stroke (Z)' }, [iconCanvas('undo', 2)]);
  undo.setAttribute('aria-label', 'Undo the last stroke, key Z');
  undo.setAttribute('aria-keyshortcuts', 'Z');
  undo.disabled = true;
  undo.addEventListener('click', h.onUndo);
  const ways = el('button', { className: 'btn btn--square', title: "Show the mortals' way in from each Gate (full stop). A cross is rock they would dig through. It shows by itself while you place an engine or a door." }, [iconCanvas('ways', 2)]);
  ways.setAttribute('aria-label', "The mortals' way in, key full stop");
  ways.setAttribute('aria-keyshortcuts', '.');
  ways.setAttribute('aria-pressed', 'false');
  ways.addEventListener('click', h.onWays);
  const soundIcon = iconCanvas('horn', 2);
  const soundLabel = el('span', { className: 'tool-label', text: 'Off' });
  const sound = el('button', { className: 'btn btn--tool', title: 'Sound: three drones and a dripping roof.' }, [soundIcon, soundLabel]);
  sound.dataset['sound'] = '';
  sound.setAttribute('aria-label', 'Sound: off');
  sound.addEventListener('click', h.onSound);
  // Beside the Steward's own tools: on screen on a phone, and clear of the Mixer when that is open.
  root.children[0]!.querySelector('.tool-group-row')!.append(undo, ways);
  root.children[0]!.after(group('Time', [pause, ...speedButtons, restart]), group('Sound', [sound]));
  const bar: Toolbar = {
    root,
    active: 'dig',
    setActive(tool) {
      bar.active = tool;
      for (const [k, b] of buttons) {
        b.classList.toggle('active', k === tool);
        b.setAttribute('aria-pressed', String(k === tool));
      }
    },
    setWanted(tool) {
      for (const [k, b] of buttons) b.classList.toggle('is-wanted', k === tool && k !== bar.active);
    },
    setSound(on) {
      soundLabel.textContent = on ? 'On' : 'Off';
      sound.classList.toggle('active', on);
      sound.setAttribute('aria-pressed', String(on));
      sound.setAttribute('aria-label', `Sound: ${on ? 'on' : 'off'}`);
    },
    setUndo(can) {
      if (undo.disabled === can) undo.disabled = !can;
    },
    setWays(on) {
      ways.setAttribute('aria-pressed', String(on));
      ways.classList.toggle('active', on);
    },
    setPaused(paused) {
      setIcon(pauseIcon, paused ? 'play' : 'pause', 2);
      pause.classList.toggle('active', paused);
      pause.setAttribute('aria-pressed', String(paused));
      pause.setAttribute('aria-label', paused ? 'Resume, key Space' : 'Pause, key Space');
    },
    setSpeed(speed) {
      speedButtons.forEach((b, i) => {
        b.classList.toggle('active', SPEEDS[i] === speed);
        b.setAttribute('aria-pressed', String(SPEEDS[i] === speed));
      });
    },
    update(s) {
      const held = `${s.hand.length}/${HAND.size}`;
      if (inHand.firstChild?.nodeValue !== held) inHand.replaceChildren(held, el('span', { className: 'sr-only', text: ' in hand' }));
      for (const { b, cost } of costs) b.classList.toggle('is-poor', s.gold < cost);
      const rooms = roomsOf(s.level).map((r) => r.key);
      for (const key of Object.keys(TOOL_ROOM) as (keyof typeof TOOL_ROOM)[]) buttons.get(key)?.classList.toggle('hidden', !rooms.includes(key));
      const known = wordsOf(s.level);
      for (const [word, { b, chip }] of words) {
        b.classList.toggle('hidden', !known.includes(word));
        const wait = Math.ceil(wordWait(s, word));
        b.classList.toggle('is-resting', wait > 0);
        b.classList.toggle('is-poor', wait === 0 && s.awen < WORD_STATS[word].cost);
        const text = wait > 0 ? `${wait}s` : `${WORD_STATS[word].cost}`;
        if (chip.firstChild && chip.firstChild.nodeValue !== text) {
          chip.firstChild.nodeValue = text;
          (chip.lastElementChild as HTMLElement).textContent = wait > 0 ? ' until it can be spoken' : ' awen';
        }
      }
    },
  };
  bar.setActive('dig');
  bar.setSpeed(1);
  return bar;
}
