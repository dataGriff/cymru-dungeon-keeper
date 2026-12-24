import { type Key, type Values, say } from '../lang/say';
import { DOORS, isDoor } from '../data/doors';
import { ENGINES } from '../data/engines';
import { Tile, type Vec, isMarked, isRoom, regionSizeAt, tileAt } from '../sim/grid';
import { type GameState, doorAt, trapAt } from '../sim/game';
import { type Entity, fullName, isCreature, isReal, kindOf, rankOf, unseen, whoIs } from '../sim/entities';
import { hidden } from '../sim/ai';
import { eggsAt, larder } from '../sim/hatchery';
import { EGGS } from '../data/rooms';
import { BESTIARY } from '../data/bestiary';
import { CAULDRON } from '../data/cauldron';
import { cauldronBlock } from '../sim/cauldron';
import { guarded, prisonerAt } from '../sim/cells';
import { portalSays } from '../sim/arrivals';
import { isWord } from '../data/steward';
import { RANKS } from '../data/veterans';
import { wordBlock } from '../sim/awen';
import { doorBlock } from '../sim/doors';
import { type DropBlock, dropBlock, groundBlock } from '../sim/hand';
import { defiesHorn } from '../sim/horn';
import { el } from './dom';
import { CAULDRON_SAYS, DOOR_SAYS, DROP_SAYS, HORN_SAYS, NOBODY_SAYS, WORD_SAYS } from './refusals';
import { TOOL_ROOM, type Tool } from './toolbar';

const TILE_KEY = {
  [Tile.Rock]: 'rock',
  [Tile.Gold]: 'gold',
  [Tile.Floor]: 'floor',
  [Tile.Lair]: 'lair',
  [Tile.Hatchery]: 'hatchery',
  [Tile.Treasury]: 'treasury',
  [Tile.Portal]: 'portal',
  [Tile.Heart]: 'heart',
  [Tile.Gate]: 'gate',
  [Tile.Pool]: 'pool',
  [Tile.Sparring]: 'sparring',
  [Tile.Cells]: 'cells',
  [Tile.Cauldron]: 'cauldron',
} as const satisfies Record<Tile, string>;

/** Why the active tool would do nothing on a tile, or '' if it would work or does not aim. */
export function refusal(s: GameState, tile: Vec, tool: Tool): string {
  if (tool === 'hand') {
    const why: DropBlock | null = s.hand.length > 0 ? dropBlock(s, tile) : null;
    return why ? DROP_SAYS[why] : '';
  }
  if (tool === 'horn') {
    const why = s.hunt ? 'hunt' : groundBlock(s, tile);
    return why ? HORN_SAYS[why] : '';
  }
  if (isDoor(tool)) {
    const why = doorBlock(s, tile.x, tile.y);
    return why ? DOOR_SAYS[why] : '';
  }
  if (tool === 'cauldron') {
    if (tileAt(s.grid, tile.x, tile.y) === Tile.Cauldron) return '';
    const why = cauldronBlock(s, tile);
    return why ? CAULDRON_SAYS[why] : '';
  }
  if (!isWord(tool)) return '';
  const why = wordBlock(s, tool, tile);
  return why === null ? '' : why === 'nobody' ? NOBODY_SAYS[tool] : WORD_SAYS[why];
}

const isFact = (f: string | false | undefined): f is string => typeof f === 'string' && f !== '';

/** Somebody: who it is, and everything there is to be seen about it. */
function aboutEntity(s: GameState, e: Entity): string[] {
  if (e.kind === 'gwydion' && hidden(s)) return [say('tile.bridled'), say(isReal(e) ? 'tile.prints' : 'tile.noPrints')];
  const n = Math.ceil(e.timer);
  if (e.task === 'felled') return [fullName(e), say('tile.felled', { n })];
  if (e.task === 'downed') return [fullName(e), say('tile.beaten', { n })];
  return [
    fullName(e),
    isCreature(e) && RANKS[rankOf(e)]?.name,
    `${Math.ceil(e.hp)}/${e.maxHp}`,
    e.mood !== 'content' && say(`tile.moods.${e.mood}`),
    e.carrying > 0 && say('tile.carrying', { gold: e.carrying }),
    e.turned && say('tile.turned'),
    unseen(s, e) && say('tile.unseen'),
    e.silent && say('tile.silent'),
    !!e.captive && say('tile.has', { who: whoIs(e.captive) }),
    e.dazed > 0 && say('tile.dazed'),
    e.held > 0 ? say('tile.held') : e.slow > 0 && say('tile.slowed'),
    defiesHorn(s, e) && say('tile.defies'),
  ].filter(isFact);
}

/** The ground, and what is on it. */
function aboutTile(s: GameState, tile: Vec, tool: Tool): string[] {
  const t = tileAt(s.grid, tile.x, tile.y);
  const facts = [say(`tile.names.${TILE_KEY[t]}`)];
  const add = (key: Key, v?: Values): void => void facts.push(say(key, v));
  if (isRoom(t) && t !== Tile.Cauldron) add('tile.region', { n: regionSizeAt(s.grid, tile.x, tile.y, t) });
  if (t === Tile.Hatchery) add('tile.eggs', { here: eggsAt(s, tile), of: EGGS.tile, ...larder(s) });
  if (t === Tile.Cauldron) {
    const [brew, ...more] = s.brews;
    const { awen } = CAULDRON;
    if (!brew) add('tile.potCold', { awen });
    else if (brew.lit) add('tile.potLit', { who: whoIs(brew.who), n: Math.ceil(brew.left) });
    else add('tile.potWaits', { who: whoIs(brew.who), awen });
    if (more.length > 0) add('tile.potMore', { n: more.length });
  }
  const body = s.fallen.find((f) => f.x === tile.x && f.y === tile.y);
  if (body) add('tile.body', { who: whoIs(body.who), n: Math.ceil(body.left) });
  const held = prisonerAt(s, tile);
  if (held) {
    if (held.plan) add(`tile.plans.${held.plan}`, { who: kindOf(held.who), n: Math.ceil(held.left) });
    else facts.push(BESTIARY[held.who.kind].name);
    if (!guarded(s, tile)) add('tile.unguarded');
  }
  if (t === Tile.Portal) facts.push(portalSays(s));
  if (isMarked(s.grid, tile.x, tile.y)) add('tile.marked');
  const trap = trapAt(s, tile.x, tile.y);
  if (trap) {
    const { name, stats } = ENGINES[trap.kind];
    add(trap.built ? 'tile.engine.armed' : trap.spent ? 'tile.engine.spent' : 'tile.engine.planned', { name, gold: stats.reset });
    if (tool in TOOL_ROOM) add('tile.noRoom');
  }
  const door = doorAt(s, tile.x, tile.y);
  if (door) {
    const { name, stats } = DOORS[door.kind];
    add(!door.built ? 'tile.door.planned' : door.locked ? 'tile.door.locked' : 'tile.door.hung', { name, hp: Math.ceil(door.hp), of: stats.hp });
    if (isDoor(tool)) add(!door.built ? 'tile.toCancel' : door.locked ? 'tile.toUnlock' : 'tile.toLock', { gold: stats.cost });
    else if (tool in TOOL_ROOM) add('tile.noRoom');
  }
  if (s.horn?.x === tile.x && s.horn.y === tile.y) add('tile.horn');
  const drop = s.drops.find((d) => d.x === tile.x && d.y === tile.y);
  if (drop) add('tile.loose', { gold: drop.gold });
  return facts;
}

/** What is on a tile, in one line: the creature if there is one, else the ground and what lies on it. */
export const describe = (s: GameState, tile: Vec, entity: Entity | null, tool: Tool): string => (entity ? aboutEntity(s, entity) : aboutTile(s, tile, tool)).join(' · ');

export interface Tooltip {
  root: HTMLElement;
  /** Show a description at board-relative CSS pixels (cx, cy). */
  show(text: string, cx: number, cy: number): void;
  hide(): void;
}

export function createTooltip(): Tooltip {
  const root = el('div', { className: 'tooltip hidden' });
  root.setAttribute('role', 'tooltip');
  let last = '';
  return {
    root,
    show(text, cx, cy) {
      if (text !== last) {
        root.textContent = text;
        last = text;
      }
      root.classList.remove('hidden');
      // Beside the pointer, or as far left of there as it takes to be read whole.
      const frame = root.parentElement;
      const room = (frame?.clientWidth ?? Infinity) - root.offsetWidth - 2;
      root.style.left = `${Math.max(0, Math.min(cx + 14, room))}px`;
      // Under it, or over it at the foot of a small screen.
      const below = cy + 18;
      root.style.top = `${frame && root.offsetHeight + below > frame.clientHeight ? Math.max(0, cy - root.offsetHeight - 18) : below}px`;
    },
    hide() {
      root.classList.add('hidden');
    },
  };
}
