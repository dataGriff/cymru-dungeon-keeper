import { say } from '../lang/say';
import { DOORS, DOOR_ORDER, type DoorKind } from '../data/doors';
import { ENGINES, ENGINE_ORDER, type EngineKind } from '../data/engines';
import { HAND, HORN, MEANS, WORD_ORDER, WORD_STATS, type WordKind, isWord } from '../data/steward';
import { wordWait, wordsOf } from '../sim/awen';
import { RANKS, SPARRING } from '../data/veterans';
import { ROOM_COST } from '../sim/economy';
import { type GameState, roomsOf } from '../sim/game';
import { type RoomTile, Tile } from '../sim/grid';
import { el, tell } from './dom';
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

interface ToolDef {
  tool: Tool;
  label: () => string;
  icon: IconName;
  /** Gold, or awen for a word. */
  cost?: number;
  hint: () => string;
}

/** The horn, which always answers, and the words, which the level hides or shows. */
const VOICE: ToolDef[] = [
  { tool: 'horn', label: () => MEANS.horn.label, icon: 'call', cost: HORN.cost, hint: () => say('tools.hints.horn', { short: MEANS.horn.short }) },
  ...WORD_ORDER.map((tool): ToolDef => ({
    tool,
    label: () => MEANS[tool].label,
    icon: tool,
    cost: WORD_STATS[tool].cost,
    hint: () => say('tools.hints.word', { name: MEANS[tool].name, short: MEANS[tool].short }),
  })),
];
const ROOM_TOOLS = ['lair', 'hatchery', 'treasury', 'pool', 'sparring', 'cells', 'cauldron'] as const;

const GROUPS: { name: 'steward' | 'voice' | 'doors' | 'rooms' | 'engines'; tools: ToolDef[] }[] = [
  {
    name: 'steward',
    tools: [
      { tool: 'hand', label: () => MEANS.hand.label, icon: 'hand', hint: () => say('tools.hints.hand', { short: MEANS.hand.short }) },
      { tool: 'dig', label: () => say('tools.labels.dig'), icon: 'dig', hint: () => say('tools.hints.dig') },
    ],
  },
  { name: 'voice', tools: VOICE },
  {
    name: 'doors',
    tools: DOOR_ORDER.map((tool) => ({
      tool,
      label: () => DOORS[tool].label,
      icon: tool,
      cost: DOORS[tool].stats.cost,
      hint: () => say('tools.hints.door', { name: DOORS[tool].name, short: DOORS[tool].short }),
    })),
  },
  {
    name: 'rooms',
    tools: ROOM_TOOLS.map((tool) => ({
      tool,
      label: () => say(`tools.labels.${tool}`),
      icon: tool,
      cost: ROOM_COST[TOOL_ROOM[tool]],
      hint: () => say(`tools.hints.${tool}`, { rank: RANKS[SPARRING.upTo]?.name ?? '' }),
    })),
  },
  {
    name: 'engines',
    tools: ENGINE_ORDER.map((tool) => ({
      tool,
      label: () => say(`tools.labels.${tool}`),
      icon: tool,
      cost: ENGINES[tool].stats.cost,
      hint: () => say('tools.hints.engine', { name: ENGINES[tool].name, short: ENGINES[tool].short, reset: ENGINES[tool].stats.reset }),
    })),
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

const group = (key: (typeof GROUPS)[number]['name'] | 'time' | 'sound', children: HTMLElement[]): HTMLElement => {
  const name = (): string => say(`tools.groups.${key}`);
  const g = el('div', { className: 'tool-group', label: name }, [el('span', { className: 'tool-group-name', text: name }), el('div', { className: 'tool-group-row' }, children)]);
  g.setAttribute('role', 'group');
  return g;
};

export function createToolbar(h: ToolbarHandlers): Toolbar {
  const buttons = new Map<Tool, HTMLButtonElement>();
  const costs: { b: HTMLButtonElement; cost: number }[] = [];
  const inHand = el('span', { className: 'tool-cost tool-cost--count' });
  const words = new Map<WordKind, { b: HTMLButtonElement; chip: HTMLElement }>();

  const root = el('div', { className: 'toolbar', label: () => say('tools.label') });
  root.setAttribute('role', 'toolbar');
  for (const { name, tools } of GROUPS) {
    const row: HTMLElement[] = [];
    for (const { tool, label, icon, cost, hint } of tools) {
      const key = TOOL_KEYS[tool].toUpperCase();
      const coin = isWord(tool) ? 'awen' : 'gold';
      const b = el('button', { className: 'btn btn--tool', title: () => say(!cost ? 'tools.tip' : coin === 'awen' ? 'tools.tipAwen' : 'tools.tipGold', { label: label(), n: cost ?? 0, hint: hint(), key }) });
      // The visible contents are the accessible name ("Lair 15 gold"); the hint is the description.
      b.append(iconCanvas(icon, 2));
      b.append(el('span', { className: 'tool-label', text: label }));
      const chip = el('span', { className: `tool-cost${isWord(tool) ? ' tool-cost--awen' : ''}` }, [`${cost}`, el('span', { className: 'sr-only', text: () => say(`tools.${coin}`) })]);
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
  const pause = el('button', { className: 'btn btn--square', title: () => say('tools.pauseTip'), label: () => say('tools.pause') }, [pauseIcon]);
  pause.setAttribute('aria-keyshortcuts', 'Space');
  pause.addEventListener('click', h.onPause);
  const speedButtons = SPEEDS.map((sp) => {
    const b = el('button', { className: 'btn btn--square', text: `${sp}×`, title: () => say('tools.speedTip', { n: sp }) });
    b.setAttribute('aria-keyshortcuts', String(sp));
    b.addEventListener('click', () => h.onSpeed(sp));
    return b;
  });
  const restart = el('button', { className: 'btn btn--square', title: () => say('tools.restartTip'), label: () => say('tools.restart') }, [iconCanvas('restart', 2)]);
  restart.setAttribute('aria-keyshortcuts', 'R');
  restart.addEventListener('click', h.onRestart);
  const undo = el('button', { className: 'btn btn--square', title: () => say('tools.undoTip'), label: () => say('tools.undo') }, [iconCanvas('undo', 2)]);
  undo.setAttribute('aria-keyshortcuts', 'Z');
  undo.disabled = true;
  undo.addEventListener('click', h.onUndo);
  const ways = el('button', { className: 'btn btn--square', title: () => say('tools.waysTip'), label: () => say('tools.ways') }, [iconCanvas('ways', 2)]);
  ways.setAttribute('aria-keyshortcuts', '.');
  ways.setAttribute('aria-pressed', 'false');
  ways.addEventListener('click', h.onWays);
  const soundIcon = iconCanvas('horn', 2);
  const soundLabel = el('span', { className: 'tool-label', text: () => say('tools.sound.off') });
  const sound = el('button', { className: 'btn btn--tool', title: () => say('tools.sound.tip'), label: () => say('tools.sound.isOff') }, [soundIcon, soundLabel]);
  sound.dataset['sound'] = '';
  sound.addEventListener('click', h.onSound);
  // Beside the Steward's own tools: on screen on a phone, and clear of the Mixer when that is open.
  root.children[0]!.querySelector('.tool-group-row')!.append(undo, ways);
  root.children[0]!.after(group('time', [pause, ...speedButtons, restart]), group('sound', [sound]));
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
      tell(soundLabel, 'text', () => say(on ? 'tools.sound.on' : 'tools.sound.off'));
      sound.classList.toggle('active', on);
      sound.setAttribute('aria-pressed', String(on));
      tell(sound, 'label', () => say(on ? 'tools.sound.isOn' : 'tools.sound.isOff'));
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
      tell(pause, 'label', () => say(paused ? 'tools.resume' : 'tools.pause'));
    },
    setSpeed(speed) {
      speedButtons.forEach((b, i) => {
        b.classList.toggle('active', SPEEDS[i] === speed);
        b.setAttribute('aria-pressed', String(SPEEDS[i] === speed));
      });
    },
    update(s) {
      const held = `${s.hand.length}/${HAND.size}`;
      if (inHand.firstChild?.nodeValue !== held) inHand.replaceChildren(held, el('span', { className: 'sr-only', text: () => say('tools.inHand') }));
      for (const { b, cost } of costs) b.classList.toggle('is-poor', s.gold < cost);
      const rooms = roomsOf(s.level).map((r) => r.key);
      for (const key of Object.keys(TOOL_ROOM) as (keyof typeof TOOL_ROOM)[]) buttons.get(key)?.classList.toggle('hidden', !rooms.includes(key));
      const known = wordsOf(s.level);
      for (const [word, { b, chip }] of words) {
        b.classList.toggle('hidden', !known.includes(word));
        const wait = Math.ceil(wordWait(s, word));
        b.classList.toggle('is-resting', wait > 0);
        b.classList.toggle('is-poor', wait === 0 && s.awen < WORD_STATS[word].cost);
        const text = wait > 0 ? say('units.seconds', { n: wait }) : `${WORD_STATS[word].cost}`;
        if (chip.firstChild && chip.firstChild.nodeValue !== text) {
          chip.firstChild.nodeValue = text;
          tell(chip.lastElementChild as HTMLElement, 'text', () => say(wait > 0 ? 'tools.resting' : 'tools.awen'));
        }
      }
    },
  };
  bar.setActive('dig');
  bar.setSpeed(1);
  return bar;
}
