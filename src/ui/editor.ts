/**
 * The level editor: a palette of tiles painted onto a grid, a few fields,
 * and Play / Export / Import. Output is a Level the loader accepts.
 */
import { say } from '../lang/say';
import { ALL_DENIZENS, type Level, validateLevel } from '../data/levels';
import { MOST_TASKS, TASK_CHOICES, type Task, taskKey, taskText } from '../data/tasks';
import { type Grid, Tile, createGrid, gridFromRows, setTile } from '../sim/grid';
import { mulberry32 } from '../sim/rng';
import { Unsound, levelFromGrid, parseLevel } from '../sim/sandbox';
import { el } from './dom';
import { createWavesEditor } from './waves';

const tileName = (key: 'lair' | 'hatchery' | 'treasury' | 'pool' | 'sparring' | 'cells' | 'rock' | 'gold' | 'floor' | 'portal') => (): string => say(`tile.names.${key}`);
export const PALETTE: { tile: Tile; label: () => string; key: string }[] = [
  { tile: Tile.Rock, label: tileName('rock'), key: '1' },
  { tile: Tile.Gold, label: tileName('gold'), key: '2' },
  { tile: Tile.Floor, label: tileName('floor'), key: '3' },
  { tile: Tile.Heart, label: () => say('editor.heart'), key: '4' },
  { tile: Tile.Portal, label: tileName('portal'), key: '5' },
  { tile: Tile.Gate, label: () => say('editor.gate'), key: '6' },
  { tile: Tile.Lair, label: tileName('lair'), key: '7' },
  { tile: Tile.Hatchery, label: tileName('hatchery'), key: '8' },
  { tile: Tile.Treasury, label: tileName('treasury'), key: '9' },
  { tile: Tile.Pool, label: tileName('pool'), key: '0' },
  { tile: Tile.Sparring, label: tileName('sparring'), key: '-' },
  { tile: Tile.Cells, label: tileName('cells'), key: '=' },
];

export interface Editor {
  root: HTMLElement;
  grid: Grid;
  brush: Tile;
  setBrush(t: Tile): void;
  paint(x: number, y: number): void;
  /** The level as currently drawn, or the validation errors. */
  build(): { level: Level } | { errors: string[] };
  /** Replace the grid (after an import); `keepText` false keeps the current name, gold and briefing. */
  load(level: Level, keepText?: boolean): void;
}

export function createEditor(handlers: { onPlay(level: Level): void; onGridChange(): void }): Editor {
  const grid = createGrid(32, 20);
  const name = el('input');
  name.value = say('editor.mine');
  name.placeholder = say('editor.namePlaceholder');
  const gold = el('input');
  gold.type = 'number';
  gold.value = '150';
  gold.min = '0';
  const briefing = el('textarea');
  briefing.value = say('editor.myBriefing');
  briefing.rows = 2;
  // Up to three tasks. One from a file that is not among the choices is kept, as a choice of its own.
  const choices: Task[] = [...TASK_CHOICES];
  const asked = Array.from({ length: MOST_TASKS }, (_, i) => {
    return el('select', { label: () => say('editor.task', { n: i + 1 }) });
  });
  const showTasks = (tasks: readonly Task[]): void => {
    for (const t of tasks) if (!choices.some((c) => taskKey(c) === taskKey(t))) choices.push(t);
    asked.forEach((sel, i) => {
      const none = el('option', { text: () => say('editor.noTask') });
      none.value = '';
      sel.replaceChildren(none, ...choices.map((t) => {
        const o = el('option', { text: () => taskText(t) });
        o.value = taskKey(t);
        return o;
      }));
      const t = tasks[i];
      sel.value = t ? taskKey(t) : '';
    });
  };
  showTasks([]);
  const waves = createWavesEditor();
  const status = el('p', { className: 'editor-status' });
  const brushes = new Map<Tile, HTMLButtonElement>();
  const palette = el('div', { className: 'editor-palette' });
  palette.setAttribute('role', 'toolbar');
  const editor: Editor = {
    root: el('div'),
    grid,
    brush: Tile.Floor,
    setBrush(t) {
      editor.brush = t;
      for (const [k, b] of brushes) {
        b.classList.toggle('active', k === t);
        b.setAttribute('aria-pressed', String(k === t));
      }
    },
    paint(x, y) {
      if (x < 0 || y < 0 || x >= editor.grid.w || y >= editor.grid.h) return;
      // One Heart and one Portal: painting a new one moves it.
      if (editor.brush === Tile.Heart || editor.brush === Tile.Portal) {
        for (let i = 0; i < editor.grid.tiles.length; i++) if (editor.grid.tiles[i] === editor.brush) editor.grid.tiles[i] = Tile.Floor;
      }
      setTile(editor.grid, x, y, editor.brush);
      handlers.onGridChange();
    },
    build() {
      const id = name.value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hall';
      try {
        const level = levelFromGrid(editor.grid, {
          id,
          name: name.value.trim() || say('editor.mine'),
          briefing: briefing.value.trim() || say('editor.noBriefing'),
          lesson: say('editor.lesson'),
          startGold: Math.max(0, Number(gold.value) || 0),
          allowed: ALL_DENIZENS,
          schedule: waves.schedule(),
          tasks: asked.flatMap((sel) => choices.filter((t) => taskKey(t) === sel.value)),
        });
        return { level };
      } catch (e) {
        return { errors: e instanceof Unsound ? e.faults : [String(e)] };
      }
    },
    load(level, keepText = true) {
      const g = gridFromRows(level.rows, 0, mulberry32(1));
      editor.grid.w = g.w;
      editor.grid.h = g.h;
      editor.grid.tiles = g.tiles;
      editor.grid.marked = g.marked;
      if (keepText) {
        name.value = level.name;
        gold.value = String(level.startGold);
        briefing.value = level.briefing;
        showTasks(level.tasks ?? []);
        waves.load(level.schedule);
      }
      handlers.onGridChange();
    },
  };
  for (const { tile, label, key } of PALETTE) {
    const b = el('button', { className: 'btn btn--small', text: label, title: () => say('editor.paint', { tile: label(), key }) });
    b.addEventListener('click', () => editor.setBrush(tile));
    brushes.set(tile, b);
    palette.append(b);
  }
  editor.setBrush(Tile.Floor);
  const play = el('button', { className: 'btn btn--small', text: () => say('editor.play') });
  play.addEventListener('click', () => {
    const r = editor.build();
    if ('errors' in r) {
      status.textContent = say('editor.notYet', { why: r.errors.join('; ') });
      return;
    }
    status.textContent = '';
    handlers.onPlay(r.level);
  });
  const exportBtn = el('button', { className: 'btn btn--small', text: () => say('editor.export') });
  exportBtn.addEventListener('click', () => {
    const r = editor.build();
    if ('errors' in r) {
      status.textContent = say('editor.notYet', { why: r.errors.join('; ') });
      return;
    }
    const blob = new Blob([JSON.stringify(r.level, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${r.level.id}.level.json`;
    a.click();
    status.textContent = say('editor.exported', { file: a.download });
  });
  const importBtn = el('button', { className: 'btn btn--small', text: () => say('editor.import') });
  importBtn.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      if (!f) return;
      void f.text().then((text) => {
        try {
          editor.load(parseLevel(text));
          status.textContent = say('editor.loaded');
        } catch (e) {
          status.textContent = e instanceof Error ? e.message : String(e);
        }
      });
    });
    input.click();
  });
  const clear = el('button', { className: 'btn btn--small', text: () => say('editor.clear') });
  clear.addEventListener('click', () => {
    editor.grid.tiles.fill(Tile.Rock);
    handlers.onGridChange();
  });
  editor.root = el('div', { className: 'editor' }, [
    el('div', { className: 'editor-row' }, [el('label', { text: () => say('editor.name') }, [name]), el('label', { text: () => say('editor.gold') }, [gold])]),
    el('label', { className: 'editor-brief', text: () => say('editor.briefing') }, [briefing]),
    el('div', { className: 'editor-row editor-tasks' }, asked),
    waves.root,
    palette,
    el('div', { className: 'toolbar' }, [play, exportBtn, importBtn, clear]),
    status,
  ]);
  void validateLevel;
  return editor;
}
