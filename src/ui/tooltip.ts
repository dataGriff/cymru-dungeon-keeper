import { DOORS, isDoor } from '../data/doors';
import { ENGINES } from '../data/engines';
import { Tile, type Vec, isMarked, isRoom, regionSizeAt, tileAt } from '../sim/grid';
import { type GameState, doorAt, trapAt } from '../sim/game';
import { type Entity, fullName, isCreature, isReal, rankOf, unseen } from '../sim/entities';
import { hidden } from '../sim/ai';
import { eggsAt, larder } from '../sim/hatchery';
import { EGGS } from '../data/rooms';
import { BESTIARY } from '../data/bestiary';
import { CAULDRON } from '../data/cauldron';
import type { Plan } from '../data/cells';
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
import { DOOR_SAYS, DROP_SAYS, HORN_SAYS, NOBODY_SAYS, WORD_SAYS } from './refusals';
import { TOOL_ROOM, type Tool } from './toolbar';

const TILE_NAME: Record<Tile, string> = {
  [Tile.Rock]: 'Rock',
  [Tile.Gold]: 'Gold seam',
  [Tile.Floor]: 'Floor',
  [Tile.Lair]: 'Lair',
  [Tile.Hatchery]: 'Hatchery',
  [Tile.Treasury]: 'Treasury',
  [Tile.Portal]: 'Portal',
  [Tile.Heart]: 'The Heart',
  [Tile.Gate]: 'The Gate',
  [Tile.Pool]: 'Pool',
  [Tile.Sparring]: 'Sparring Floor',
  [Tile.Cells]: 'Cells',
  [Tile.Cauldron]: 'The Cauldron',
};

const CAULDRON_SAYS = { one: 'there is one Cauldron, and you have it', space: 'it needs two tiles by two of clear floor, from here right and down' } as const;
const PLAN_SAYS: Record<Plan, string> = { ransom: 'ransomed', question: 'talking', persuade: 'one of yours' };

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

/** What is on a tile, in one line: the creature if there is one, else the ground and what lies on it. */
export function describe(s: GameState, tile: Vec, entity: Entity | null, tool: Tool): string {
  if (entity) {
    if (entity.kind === 'gwydion' && hidden(s)) return `A beast bridled in gold${isReal(entity) ? ' · leaves footprints' : ' · leaves no footprints'}`;
    if (entity.task === 'felled') return `${fullName(entity)} · down. Keep everyone off him for ${Math.ceil(entity.timer)}s`;
    if (entity.task === 'downed') return `${fullName(entity)} · beaten. ${Math.ceil(entity.timer)}s for a Coblyn to carry him to a cell`;
    const rank = isCreature(entity) ? ` · ${RANKS[rankOf(entity)]?.name ?? ''}` : '';
    return `${fullName(entity)}${rank} · ${Math.ceil(entity.hp)}/${entity.maxHp}` + (entity.mood !== 'content' ? ` · ${entity.mood}` : '') + (entity.carrying > 0 ? ` · carrying ${entity.carrying}g` : '') + (entity.turned ? ' · serves the hall' : '') + (unseen(s, entity) ? ' · its eyes are shut, and no mortal can see it' : '') + (entity.silent ? ' · given back, and says nothing' : '') + (entity.captive ? ` · has ${fullName(entity.captive)}` : '') + (entity.dazed > 0 ? ' · dazed' : '') + (entity.held > 0 ? ' · held fast' : entity.slow > 0 ? ' · slowed' : '') + (defiesHorn(s, entity) ? ' · ignoring the horn' : '');
  }
  const t = tileAt(s.grid, tile.x, tile.y);
  let text = TILE_NAME[t];
  if (isRoom(t) && t !== Tile.Cauldron) text += ` · region of ${regionSizeAt(s.grid, tile.x, tile.y, t)}`;
  if (t === Tile.Hatchery) {
    const { eggs, most } = larder(s);
    text += ` · ${eggsAt(s, tile)} of ${EGGS.tile} eggs here, ${eggs} of ${most} in the hall`;
  }
  if (t === Tile.Cauldron) {
    const [brew, ...more] = s.brews;
    text += !brew ? ` · cold, ${CAULDRON.awen} awen for each` : ` · ${fullName(brew.who)}${brew.lit ? `, back in ${Math.ceil(brew.left)}s` : `, waiting for ${CAULDRON.awen} awen`}${more.length > 0 ? ` · ${more.length} more to come` : ''}`;
  }
  const body = s.fallen.find((f) => f.x === tile.x && f.y === tile.y);
  if (body) text += ` · ${fullName(body.who)}, dead. ${Math.ceil(body.left)}s to get it to the Cauldron`;
  const held = prisonerAt(s, tile);
  if (held) {
    text += ` · ${BESTIARY[held.who.kind].name}`;
    if (held.plan) text += `, ${PLAN_SAYS[held.plan]} in ${Math.ceil(held.left)}s`;
    if (!guarded(s, tile)) text += ' · nobody is guarding him';
  }
  if (t === Tile.Portal) text += ` · ${portalSays(s)}`;
  if (isMarked(s.grid, tile.x, tile.y)) text += ' · marked';
  const trap = trapAt(s, tile.x, tile.y);
  if (trap) {
    text += ` · ${ENGINES[trap.kind].name}, ${trap.built ? 'armed' : trap.spent ? `spent; ${ENGINES[trap.kind].stats.reset}g to set again` : 'planned'}`;
    if (tool in TOOL_ROOM) text += ' · a room cannot go over it';
  }
  const door = doorAt(s, tile.x, tile.y);
  if (door) {
    const { cost, hp } = DOORS[door.kind].stats;
    text += ` · ${DOORS[door.kind].name}, ${door.built ? `${Math.ceil(door.hp)}/${hp}${door.locked ? ', locked' : ''}` : 'planned'}`;
    if (isDoor(tool)) text += door.built ? ` · click to ${door.locked ? 'unlock' : 'lock'}, right-click to sell` : ` · click to cancel for ${cost}g`;
    else if (tool in TOOL_ROOM) text += ' · a room cannot go over it';
  }
  if (s.horn?.x === tile.x && s.horn.y === tile.y) text += ' · The Horn';
  const drop = s.drops.find((d) => d.x === tile.x && d.y === tile.y);
  if (drop) text += ` · ${drop.gold} gold on the floor`;
  return text;
}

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
