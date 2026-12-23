import { BESTIARY, ENGINES } from '../data/bestiary';
import { Tile, type Vec, isMarked, isRoom, regionSizeAt, tileAt } from '../sim/grid';
import { type GameState, trapAt } from '../sim/game';
import type { Entity } from '../sim/entities';
import { el } from './dom';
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
};

/** What is on a tile, in one line: the creature if there is one, else the ground and what lies on it. */
export function describe(s: GameState, tile: Vec, entity: Entity | null, tool: Tool): string {
  if (entity) {
    const st = BESTIARY[entity.kind];
    return `${st.name} · ${Math.ceil(entity.hp)}/${entity.maxHp}` + (entity.mood !== 'content' ? ` · ${entity.mood}` : '') + (entity.carrying > 0 ? ` · carrying ${entity.carrying}g` : '');
  }
  const t = tileAt(s.grid, tile.x, tile.y);
  let text = TILE_NAME[t];
  if (isRoom(t)) text += ` · region of ${regionSizeAt(s.grid, tile.x, tile.y, t)}`;
  if (isMarked(s.grid, tile.x, tile.y)) text += ' · marked';
  const trap = trapAt(s, tile.x, tile.y);
  if (trap) {
    text += ` · ${ENGINES[trap.kind].name}, ${trap.built ? 'armed' : 'planned'}`;
    if (tool in TOOL_ROOM) text += ' · a room cannot go over it';
  }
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
      root.style.left = `${cx + 14}px`;
      root.style.top = `${cy + 18}px`;
      root.classList.remove('hidden');
    },
    hide() {
      root.classList.add('hidden');
    },
  };
}
