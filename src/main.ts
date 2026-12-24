import type { BeastKind } from './data/bestiary';
import { isDoor } from './data/doors';
import { CAMPAIGN, type Level, campaignIndexOf } from './data/levels';
import type { YearKey } from './data/years';
import { isPagedRoom } from './data/room-pages';
import { DARK, HORN, MEANS, type WordKind, isWord } from './data/steward';
import { type Aim, type BoardView, boardReact, createBoardView, drawBoard, entityAt } from './render/board';
import { loadSpriteSheet } from './render/sprites';
import { TILE } from './render/tiles';
import { speak, wordsOf } from './sim/awen';
import { HONOURS, huntLightFor, titleFor } from './data/tasks';
import { homecomingOf, inWords, reportOn } from './sim/book';
import { type Stroke, canUndo, undo } from './sim/undo';
import { waysIn } from './sim/ways';
import { inFigures, scoreOf, shareText, weathered } from './sim/score';
import { taskDone } from './sim/tasks';
import { adviceFor } from './sim/advice';
import { callWave } from './sim/calling';
import { type Veteran, veteransOf } from './sim/veterans';
import { lift, liftBlock, setDown } from './sim/hand';
import { plantHorn } from './sim/horn';
import { planDoor, sellDoor } from './sim/doors';
import { planTrap } from './sim/engines';
import { decide } from './sim/cells';
import { type GameState, type Pages, createGame, doorAt, emissary, freshPages, heartOf, markDig, mergePages, paintRoom, takeEvents, trade, trapAt } from './sim/game';
import { type Entity, entityOnTile, fullName, isHero, kindOf, nextEntity, tileOf, whoIs } from './sim/entities';
import { Tile, type Vec, inBounds, isMarked, isRock, tileAt } from './sim/grid';
import { generateSandbox } from './sim/sandbox';
import { TICK, advance } from './sim/index';
import { createCaveAudio } from './ui/audio';
import { type Layer, SILENCE, TITLE, layersFor } from './ui/score';
import { LANG_NAMES, type Lang, lang, onLang, say } from './lang/say';
import { type Words, el, tell } from './ui/dom';
import { createHud } from './ui/hud';
import type { LessonKey } from './data/lessons';
import { type LessonView, beginLesson, endLesson, lessonFor } from './sim/lesson';
import { createNotice } from './ui/notice';
import { createLog } from './ui/log';
import { createManual } from './ui/manual';
import { createCamera } from './ui/camera';
import { createCard } from './ui/card';
import { type EndExtras, createOverlay } from './ui/overlay';
import { SPEEDS, TOOL_KEYS, TOOL_ROOM, type Tool, createToolbar, isTrapTool } from './ui/toolbar';
import { showBriefing } from './ui/briefing';
import { PALETTE, createEditor } from './ui/editor';
import { createHallMenu } from './ui/hallmenu';
import { playDark, playHome } from './ui/home';
import { playOpening } from './ui/opening';
import type { Scene } from './ui/scene';
import { showMap } from './ui/map';
import { MANUAL_SLOTS, type Slot, campaignProgress, addBest, allTasksDone, bestOf, chosenYear, clearAutosaveOf, download, homecoming, keptIn, loadFromSlot, openingSeen, pickFile, saveToSlot, setCampaignProgress, setChosenYear, setHomecoming, setKept, setOpeningSeen, setTasksDone, setTaught, setVeteransFor, slotInfo, slotText, tasksDone, taught, veteransFor, waveText } from './ui/saves';
import { iconCanvas } from './ui/icons';
import { createProfiler } from './ui/profiler';
import { LANGUAGES, type Settings, applySettings, loadSettings, saveSettings } from './ui/settings';
import { createTasksMenu } from './ui/tasks';
import { createTitleScreen } from './ui/title';
import { fromJSON, toJSON } from './sim/save';
import { DOOR_SAYS, DROP_SAYS, HORN_SAYS, LIFT_SAYS, NOBODY_SAYS, WORD_SAYS } from './ui/refusals';
import { createTooltip, describe, refusal } from './ui/tooltip';
import { PICKABLE, THEMES } from './design/themes';
import { setBoardTheme } from './render/colors';
import { fitBoard, fixedBoard } from './render/scale';

/** Press-and-hold this long on touch to get the right-click action. */
const LONG_PRESS_MS = 450;
/** Pointer travel (CSS px) before a press counts as a drag rather than a click. */
const DRAG_PX = 6;
const PAGES_KEY = 'annwn.bestiary.v1';

function loadPages(): Pages {
  const pages = freshPages();
  try {
    const raw = localStorage.getItem(PAGES_KEY);
    if (!raw) return pages;
    const saved = JSON.parse(raw) as Partial<Record<string, string>>;
    for (const k of Object.keys(pages) as (keyof Pages)[]) {
      const v = saved[k];
      if (v === 'seen' || v === 'studied') pages[k] = v;
    }
  } catch {
    /* private mode or blocked storage: play without memory */
  }
  return pages;
}

function savePages(pages: Pages): void {
  try {
    localStorage.setItem(PAGES_KEY, JSON.stringify(pages));
  } catch {
    /* ignore */
  }
}

/** The tool each step of the lesson is done with. */
const LESSON_TOOL: Partial<Record<LessonKey, Tool>> = { dig: 'dig', lair: 'lair', hatchery: 'hatchery', treasury: 'treasury', hand: 'hand' };

/** What the arrow on the board shows, for someone who cannot see it. */
function whereabouts(l: LessonView): string {
  const tool = LESSON_TOOL[l.key];
  const p = l.at.at(-1);
  if (l.key === 'mortal' || !tool) return '';
  const key = TOOL_KEYS[tool].toUpperCase();
  if (l.key === 'hand') return say('board.keyHand', { key });
  return p ? say(l.key === 'dig' ? 'board.keyGold' : 'board.keyRoom', { key, x: p.x + 1, y: p.y + 1 }) : say('board.key', { key });
}

/** How long a place in the log is pointed out for. */
const PLACE_MS = 6000;
/** How long the last kill of a level is dwelt on. */
const LAST_KILL_MS = 1200;

function main(): void {
  const app = document.querySelector<HTMLDivElement>('#app');
  if (!app) throw new Error('#app missing');

  // First, so that everything is made in the language it will be in.
  const settings: Settings = loadSettings();
  // ?still=<seconds> is for visual tests: seed 1, the sim run that far at once, then held on a
  // fixed clock with no motion, so every screenshot of the page is the same.
  const stillParam = new URLSearchParams(location.search).get('still');
  const still = stillParam === null ? null : Math.max(0, Number(stillParam) || 0);
  if (still !== null) settings.reducedMotion = true;
  applySettings(settings);

  let state: GameState = createGame(undefined, loadPages());
  let pagesKey = JSON.stringify(state.pages);
  const clock = { acc: 0 };
  let paused = false;
  let speed = 1;
  /** Editor mode: the board shows the editor's grid and the tools paint tiles. */
  let editing = false;

  const canvas = el('canvas', { className: 'board', label: () => say('board.label') });
  canvas.setAttribute('role', 'application'); // so a screen reader passes the arrow keys through
  let view: BoardView = createBoardView(canvas, state.grid.w, state.grid.h);
  /**
   * Size the board so every art pixel is a whole number of device pixels:
   * Fit takes the largest such size the column allows; a chosen scale is
   * snapped to one. Runs on resize, zoom (a new devicePixelRatio) and a new map.
   */
  /** A phone, or any screen worked by a finger: everything on one screen, and the board seen through a window. */
  const small = window.matchMedia('(max-width: 720px), (max-height: 520px), ((pointer: coarse) and (max-width: 1400px))');
  const compact = (): boolean => document.documentElement.dataset['compact'] === 'true';
  const sizeBoard = (): void => {
    document.documentElement.dataset['compact'] = String(small.matches && !editing);
    if (compact()) {
      camera.layout();
      return;
    }
    canvas.style.left = canvas.style.top = '';
    const dpr = window.devicePixelRatio || 1;
    if (settings.scale > 0) {
      canvas.style.width = `${fixedBoard(canvas.width, settings.scale, dpr).width}px`;
      return;
    }
    const wrap = canvas.parentElement;
    // The column, not the stage: the stage is as wide as the board, whatever that is.
    const column = wrap?.closest('.play');
    if (!wrap || !column || column.clientWidth === 0) return;
    const cs = getComputedStyle(wrap);
    const frame = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
    const available = Math.min(column.clientWidth, parseFloat(cs.maxWidth) || Infinity) - frame;
    canvas.style.width = `${fitBoard(canvas.width, available, dpr).width}px`;
  };
  const fitBoardTo = (w: number, h: number): void => {
    if (canvas.width !== w * TILE || canvas.height !== h * TILE) {
      view = createBoardView(canvas, w, h);
      applyToView();
      sizeBoard();
    }
  };
  /** A hall has just been entered: look at its Heart. */
  const lookIn = (): void => {
    sizeBoard();
    if (compact()) camera.layout(heartOf(state));
  };
  const call = (): void => {
    if (started && !editing && overlay.mode !== 'confirm') callWave(state);
  };
  const hud = createHud(call);
  /** The place a chosen line of the log is about, and how long it is pointed out for. */
  let placed: { at: Vec; until: number } | null = null;
  const log = createLog(3, {
    onPlace: (at, text) => {
      placed = { at, until: performance.now() + PLACE_MS };
      if (compact()) {
        log.setOpen(false);
        camera.see(at);
      }
      boardVoice.textContent = say('board.place', { text, x: at.x + 1, y: at.y + 1 });
    },
  });
  const manual = createManual({
    onTrade: (kind) => {
      trade(state, kind);
    },
    onPrisoner: (id, plan) => {
      decide(state, id, plan);
    },
    onClose: () => showManual(false),
  });
  /** On a small screen the manual is laid over the hall, which waits while it is read. */
  let reading = false;
  const showManual = (open: boolean): void => {
    if (open && !compact()) return;
    reading = open;
    manual.root.classList.toggle('is-open', open);
    manualButton.setAttribute('aria-expanded', String(open));
    if (open) {
      manual.root.scrollTop = 0;
      manual.root.querySelector<HTMLElement>('.manual-close')?.focus({ preventScroll: true });
    } else manualButton.focus({ preventScroll: true });
  };
  /** Somebody asked about this beast in particular. */
  const readAbout = (kind: BeastKind): void => {
    manual.open(kind);
    showManual(true);
  };
  /** Somebody in the hall has been picked out. */
  const card = createCard({ onRead: (kind) => readAbout(kind) });
  const pick = (e: Entity): void => {
    card.open(e);
    manual.open(e.kind);
  };
  const manualButton = el('button', { className: 'btn btn--menu manual-button', text: () => say('menus.manual') });
  manualButton.addEventListener('click', () => showManual(!reading));
  manual.setPages(state.pages);
  const tooltip = createTooltip();
  const audio = createCaveAudio();
  const profiler = createProfiler();
  const applyToView = (): void => {
    view.lighting.reducedMotion = settings.reducedMotion || settings.noFlicker;
    view.safeColours = settings.safeColours;
    view.blows.numbers = settings.numbers;
    view.blows.still = settings.reducedMotion;
  };
  applyToView();
  // The theme: the player's pick, except that the Hunt's finale turns the default hall cold.
  // (High contrast stays high contrast.) The page and the board change together, with no reload.
  // ?theme=<name> forces one, for the style guide and screenshots.
  const forcedTheme = new URLSearchParams(location.search).get('theme');
  const applyTheme = (): void => {
    const name = forcedTheme && forcedTheme in THEMES ? forcedTheme : state.hunt && settings.theme === 'hall' ? 'hunt' : settings.theme;
    if (document.documentElement.dataset['theme'] !== name) document.documentElement.dataset['theme'] = name;
    setBoardTheme(name);
  };

  const setPaused = (p: boolean): void => {
    if (state.status !== 'playing' || overlay.mode === 'confirm') return;
    paused = p;
    leaveAnyway = false;
    toolbar.setPaused(p);
    if (p) overlay.pause();
    else overlay.hide();
  };
  /** "Back to the title" has already failed to save once; the next press goes regardless. */
  let leaveAnyway = false;
  /** Where the keyboard was before the restart dialog took it. */
  let focusBefore: Element | null = null;
  const askRestart = (): void => {
    if (overlay.mode === 'confirm') return;
    focusBefore = document.activeElement;
    overlay.confirmRestart();
  };
  /** Leave the restart dialog with the hall just as it was: running, or paused with its banner. */
  const dismissRestart = (): void => {
    overlay.hide();
    if (paused) overlay.pause();
    if (focusBefore instanceof HTMLElement) focusBefore.focus();
  };
  const setSpeed = (sp: number): void => {
    speed = sp;
    toolbar.setSpeed(sp);
  };
  /** The first hall is to be taught, until the lesson is over. */
  let teaching = false;
  /** The step last pointed out, and where, in words. */
  let pointedOut: { key: string; where: string; lang: Lang } | null = null;
  const lessonOver = (): void => {
    teaching = false;
    endLesson(state);
    setTaught();
  };
  /** Start a level (a fresh seed), carrying the bestiary pages over. */
  const startLevel = (level: Level, brought: readonly Veteran[] = [], seed?: number, year: YearKey = 'common'): void => {
    // The same endless hall again is the same hall, however it is come by.
    state = createGame(still === null ? seed ?? level.schedule.endless : 1, state.pages, level, brought, year);
    if (teaching && level === CAMPAIGN[0]) beginLesson(state);
    pointedOut = null;
    if (still !== null) {
      // Run the hall to the requested moment at once, then hold it there.
      for (let i = 0; i < Math.round(still / TICK); i++) advance(state, clock, TICK, 1);
      takeEvents(state);
    }
    fitBoardTo(state.grid.w, state.grid.h);
    clock.acc = 0;
    notice = null;
    if (isWord(toolbar.active)) toolbar.setActive(toolBefore);
    paused = false;
    editing = false;
    editorPanel.root.classList.add('hidden');
    toolbar.root.classList.remove('hidden');
    toolbar.setPaused(false);
    overlay.hide();
    lastStatus = 'playing';
    lastWaveActive = false;
    stroke = null;
    placed = null;
    card.close();
    lookIn();
  };
  /** What is being told or shown over the hall, and its music. */
  let scene: { readonly music: Record<Layer, number> } | null = null;
  const tellAll = async (told: Scene): Promise<void> => {
    scene = told;
    await told.over;
    scene = null;
  };
  /** The last hall has been lost and the scene of it seen, this sitting: whoever tries again and again is not made to watch it. */
  let darkSeen = false;
  /** What there is to see between the last hall and the account of it. */
  const ending = (s: GameState): (() => Scene) | null => {
    if (campaignIndexOf(s.level) !== CAMPAIGN.length - 1) return null;
    const last = (): string => say('scene.account');
    const h = homecomingOf(s);
    if (h) {
      setHomecoming(h);
      return () => playHome(app, h, settings.reducedMotion, last);
    }
    if (s.status !== 'lost' || darkSeen) return null;
    darkSeen = true;
    return () => playDark(app, settings.reducedMotion, last);
  };
  /** Show the way to a campaign hall, make ready for it or for another, and go down. `arriving`: from the hall above, or the opening. */
  const descend = async (index: number, arriving = false): Promise<void> => {
    for (let at = index, first = arriving; ; first = false) {
      const map = showMap(app, { at, arriving: first, progress: Math.max(index, campaignProgress()), kept: keptIn, still: settings.reducedMotion });
      scene = map;
      at = await map.chosen;
      scene = null;
      const level = CAMPAIGN[at] ?? CAMPAIGN[0]!;
      const going = await showBriefing(app, level, at, veteransFor(at), chosenYear(), tasksDone(at));
      if (!going) continue;
      setChosenYear(going.year);
      startLevel(level, going.brought, undefined, going.year);
      return;
    }
  };
  const restart = (): void => startLevel(state.level, state.brought, undefined, state.year);
  /** Take up a saved hall. Every load comes through here; the campaign level follows from state.level. */
  const adoptState = (next: GameState): void => {
    next.pages = mergePages(state.pages, next.pages);
    state = next;
    teaching = state.lesson !== null;
    pointedOut = null;
    fitBoardTo(state.grid.w, state.grid.h);
    clock.acc = 0;
    notice = null;
    if (isWord(toolbar.active)) toolbar.setActive(toolBefore);
    paused = false;
    editing = false;
    editorPanel.root.classList.add('hidden');
    toolbar.root.classList.remove('hidden');
    toolbar.setPaused(false);
    overlay.hide();
    lastStatus = 'playing'; // so a hall saved after its end shows how it ended
    lastWaveActive = state.waveActive;
    stroke = null;
    placed = null;
    card.close();
    lookIn();
  };
  /** Keep the hall in the autosave. True if there was nothing worth keeping, or it was kept. */
  const autosave = (): boolean => {
    if (!started || editing || still !== null || state.status !== 'playing' || state.time === 0) return true;
    return saveToSlot(state, 'auto');
  };
  const toTitle = (): void => {
    const url = new URL(window.location.href);
    url.searchParams.delete('start');
    if (url.href === window.location.href) window.location.reload();
    else window.location.assign(url);
  };
  const overlay = createOverlay({
    onRestart: restart,
    onResume: () => {
      if (overlay.mode === 'confirm') dismissRestart();
      else setPaused(false);
    },
    onTitle: () => {
      if (autosave() || leaveAnyway) toTitle();
      else {
        leaveAnyway = true;
        overlay.leaveUnsaved();
      }
    },
  });
  /** The tool to go back to once a word has been spoken. */
  let toolBefore: Tool = 'dig';
  const pickTool = (tool: Tool): void => {
    if (isWord(tool)) {
      if (editing || !wordsOf(state.level).includes(tool)) return;
      manual.openMeans(tool);
      if (tool === 'haste') {
        sayWord(tool, heartOf(state)); // it needs no aiming, so the button speaks it
        return;
      }
      if (!isWord(toolbar.active)) toolBefore = toolbar.active;
    } else if (tool === 'horn') manual.openMeans(tool);
    toolbar.setActive(tool);
    if (isTrapTool(tool) || isDoor(tool)) manual.openEngine(tool);
    else if (isPagedRoom(tool)) manual.openMeans(tool);
  };
  const showSound = (on: boolean): void => {
    toolbar.setSound(on);
    titleScreen.setSound(on);
  };
  const toolbar = createToolbar({
    onTool: pickTool,
    onSound: () => {
      void audio.toggle().then(showSound);
    },
    onPause: () => setPaused(!paused),
    onSpeed: setSpeed,
    onRestart: askRestart,
    onUndo: () => takeBack(),
    onWays: () => showWays(!waysOn),
  });

  // The sound was on last time: the first click or key brings it back. The Sound button speaks for itself.
  if (audio.wasOn && still === null) {
    const wake = (ev: Event): void => {
      if (ev instanceof KeyboardEvent && ev.key === 'Escape') return; // browsers do not count it as a gesture
      if (ev.target instanceof Element && ev.target.closest('[data-sound]')) {
        if (ev.type !== 'click') return;
      } else if (!audio.on) void audio.toggle().then(showSound);
      window.removeEventListener('click', wake, true);
      window.removeEventListener('keydown', wake, true);
    };
    window.addEventListener('click', wake, true);
    window.addEventListener('keydown', wake, true);
  }

  // Save, load, export, import.
  const hallMenu = createHallMenu({
    inPlay: () => started && !editing && state.status === 'playing' && state.time > 0,
    onSave: (slot) => saveToSlot(state, slot),
    onLoad: (slot) => loadSlot(slot),
    onExport: () => download(`annwn-${state.level.id}-${Math.round(state.time)}s.json`, toJSON(state)),
    onImport: () => {
      void pickFile().then((text) => {
        if (!text) return;
        try {
          adoptState(fromJSON(text));
          hallMenu.say(say('saves.loaded', { hall: state.level.name }));
        } catch (e) {
          hallMenu.say(e instanceof Error ? e.message : String(e));
        }
      });
    },
  });
  const loadSlot = (slot: Slot): void => {
    const loaded = loadFromSlot(slot);
    if (loaded) adoptState(loaded);
    hallMenu.say(loaded ? say('saves.loaded', { hall: loaded.level.name }) : say('saves.cannotRead'));
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') autosave();
  });
  window.addEventListener('pagehide', () => autosave());

  // The editor.
  const editorPanel = createEditor({
    onPlay: (level) => {
      void showBriefing(app, level, null).then(() => startLevel(level));
    },
    onGridChange: () => {
      /* redrawn every frame */
    },
  });
  editorPanel.root.classList.add('hidden');

  const title = el('header', { className: 'masthead' }, [
    el('h1', {}, [iconCanvas('heart', 3), el('span', { text: () => say('title.game') })]),
    el('p', { className: 'strap', text: () => say('title.strap') }),
  ]);
  const adviceBar = createNotice(() => {
    lessonOver();
    canvas.focus();
  });
  const wholeButton = el('button', { className: 'btn btn--small board-zoom', text: () => say('board.whole') });
  wholeButton.addEventListener('click', () => camera.toggle());
  const boardWrap = el('div', { className: 'board-wrap' }, [canvas, tooltip.root, wholeButton, card.root, overlay.root]);
  const camera = createCamera(canvas, boardWrap, () => {
    tell(wholeButton, 'text', () => say(camera.whole ? 'board.closer' : 'board.whole'));
  });
  // Mixer: four sliders behind a disclosure.
  const slider = (key: keyof typeof audio.mixer): HTMLElement => {
    const label = (): string => say(`menus.volumes.${key}`);
    const input = el('input', { label: () => say('menus.volume', { what: label() }) });
    input.type = 'range';
    input.min = '0';
    input.max = '1';
    input.step = '0.05';
    input.value = String(audio.mixer[key]);
    input.addEventListener('input', () => audio.setMixer({ [key]: Number(input.value) }));
    return el('label', { className: 'mixer-row' }, [el('span', { text: label }), input]);
  };
  const mixer = el('details', { className: 'desk-menu mixer' }, [
    el('summary', { className: 'btn btn--menu', text: () => say('menus.mixer') }),
    el('div', { className: 'desk-panel desk-column' }, [slider('master'), slider('ambient'), slider('music'), slider('sfx')]),
  ]);
  // Settings: motion, flicker, text size, scale, safe colours.
  const check = (label: () => string, key: 'reducedMotion' | 'noFlicker' | 'safeColours' | 'numbers'): HTMLElement => {
    const input = el('input');
    input.type = 'checkbox';
    input.checked = settings[key];
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      saveSettings(settings);
      applySettings(settings);
      applyToView();
    });
    return el('label', { className: 'mixer-row' }, [input, ' ', label]);
  };
  const select = <K extends 'textScale' | 'scale'>(label: () => string, key: K, options: [Settings[K], Words][]): HTMLElement => {
    const sel = el('select', { label });
    for (const [v, text] of options) {
      const o = el('option', { text });
      o.value = String(v);
      o.selected = settings[key] === v;
      sel.append(o);
    }
    sel.addEventListener('change', () => {
      settings[key] = Number(sel.value) as Settings[K];
      saveSettings(settings);
      applySettings(settings);
      sizeBoard();
    });
    return el('label', { className: 'mixer-row' }, [el('span', { text: label }), sel]);
  };
  /** Puts the Hunt's light among the themes once enough tasks are done. */
  let offerHuntLight = (): void => {};
  const themeSelect = (): HTMLElement => {
    const label = (): string => say('settings.theme');
    const sel = el('select', { label });
    const offer = (name: Settings['theme']): void => {
      const o = el('option', { text: () => say(`settings.themes.${name}`) });
      o.value = name;
      o.selected = settings.theme === name;
      sel.append(o);
    };
    PICKABLE.forEach(offer);
    offerHuntLight = () => {
      if (huntLightFor(allTasksDone()) && sel.options.length === PICKABLE.length) offer('hunt');
    };
    offerHuntLight();
    sel.addEventListener('change', () => {
      settings.theme = sel.value as Settings['theme'];
      saveSettings(settings);
      applySettings(settings);
      applyTheme();
    });
    return el('label', { className: 'mixer-row' }, [el('span', { text: label }), sel]);
  };
  /** The language, for whoever has one to choose. Each is called what it calls itself. */
  const setLanguage = (to: Lang): void => {
    settings.language = to;
    saveSettings(settings);
    applySettings(settings);
  };
  const languageSelect = (): HTMLElement[] => {
    if (LANGUAGES.length < 2) return [];
    const label = (): string => say('settings.language');
    const sel = el('select', { label }, LANGUAGES.map((l) => {
      const o = el('option', { text: LANG_NAMES[l] });
      o.value = o.lang = l;
      return o;
    }));
    const show = (): void => void (sel.value = settings.language);
    show();
    onLang(show);
    sel.addEventListener('change', () => setLanguage(sel.value as Lang));
    return [el('label', { className: 'mixer-row' }, [el('span', { text: label }), sel])];
  };
  const settingsPanel = el('details', { className: 'desk-menu mixer settings' }, [
    el('summary', { className: 'btn btn--menu', text: () => say('menus.settings') }),
    el('div', { className: 'desk-panel desk-column' }, [
    ...languageSelect(),
    check(() => say('settings.motion'), 'reducedMotion'),
    check(() => say('settings.flicker'), 'noFlicker'),
    check(() => say('settings.bars'), 'safeColours'),
    check(() => say('settings.numbers'), 'numbers'),
    themeSelect(),
    select(() => say('settings.text'), 'textScale', [
      [100, '100%'],
      [125, '125%'],
      [150, '150%'],
    ]),
    select(() => say('settings.scale'), 'scale', [
      [0, () => say('settings.fit')],
      [1, '1×'],
      [2, '2×'],
      [3, '3×'],
      [4, '4×'],
    ]),
    el('p', { className: 'settings-hint', text: () => say('settings.hint') }),
    ]),
  ]);
  const hall = el('details', { className: 'desk-menu' }, [el('summary', { className: 'btn btn--menu', text: () => say('menus.hall') }), hallMenu.panel]);
  hall.addEventListener('toggle', hallMenu.refresh);
  // Only one desk menu open at a time.
  const tasksMenu = createTasksMenu();
  const menus = [hall, tasksMenu.root, mixer, settingsPanel];
  for (const m of menus) m.addEventListener('toggle', () => {
    if (m.open) for (const o of menus) if (o !== m) o.open = false;
  });
  const desk = el('div', { className: 'desk' }, [...menus, manualButton, hallMenu.note]);
  /** Says what is under the keyboard cursor, for a screen reader. */
  const boardVoice = el('div', { className: 'sr-only' });
  boardVoice.setAttribute('aria-live', 'polite');
  const left = el('section', { className: 'play' }, [title, hud.root, el('div', { className: 'board-stage' }, [boardWrap, adviceBar.root]), boardVoice, toolbar.root, editorPanel.root, log.root, desk]);
  boardWrap.append(profiler.root);
  app.append(el('div', { className: 'layout' }, [left, manual.root]));
  const resized = new ResizeObserver(sizeBoard);
  resized.observe(left);
  resized.observe(boardWrap);
  small.addEventListener('change', () => {
    showManual(false);
    lookIn();
  });
  window.addEventListener('resize', sizeBoard);
  sizeBoard();

  // ---------- input ----------
  /** A second finger this soon after the first means both came down to move the board. */
  const SECOND_FINGER_MS = 300;
  /** How often the way in is worked out again while it is shown. */
  const WAYS_MS = 400;
  let hover: Vec | null = null;
  /** Keyboard cursor on the board, for playing without a mouse. Kept while focus is elsewhere. */
  let cursor: Vec | null = null;
  /** The keyboard, not the pointer, moved last: the cursor is the hover and the tooltip follows it. */
  let byKeys = false;
  /** The creature the cursor is keeping up with, after C or M. */
  let followId: number | null = null;
  let painting = false;
  /** When the press in progress began, by the wall clock. */
  let pressedAt = 0;
  let digMode = true;
  /**
   * The press in progress: where it started, whether it has become a drag,
   * and what it hit. `waiting` is a touch that is not yet a tap, a drag or
   * a long press, and so has done nothing.
   */
  let press: {
    x: number;
    y: number;
    tile: Vec;
    dragging: boolean;
    waiting: boolean;
    creature: Entity | null;
    /** The Hand is dragging a creature, which goes down where the drag ends. */
    carrying: boolean;
    secondary: boolean;
    timer: number;
  } | null = null;

  const boardPoint = (ev: PointerEvent): { bx: number; by: number; cx: number; cy: number } => {
    const rect = canvas.getBoundingClientRect();
    const cx = ev.clientX - rect.left;
    const cy = ev.clientY - rect.top;
    return { bx: (cx * canvas.width) / rect.width, by: (cy * canvas.height) / rect.height, cx, cy };
  };
  const tileAtPoint = (bx: number, by: number): Vec => ({ x: Math.floor(bx / TILE), y: Math.floor(by / TILE) });

  /** Something the hall has to say about the last action, shown at its tile for a moment in place of the usual tooltip. */
  let notice: { text: string; until: number } | null = null;
  const NOTICE_MS = 1800;
  /** Put the tooltip on a tile. */
  const tipAt = (text: string, p: Vec): void =>
    tooltip.show(text, canvas.offsetLeft + (p.x + 0.5) * (canvas.clientWidth / state.grid.w), canvas.offsetTop + (p.y + 0.5) * (canvas.clientHeight / state.grid.h));
  /** Say how an action went. A refusal is also shown on the board, where the steward is looking. */
  const speakUp = (text: string, refusedAt: Vec | null = null): void => {
    boardVoice.textContent = text;
    notice = refusedAt ? { text, until: performance.now() + NOTICE_MS } : null;
    if (refusedAt) tipAt(text, refusedAt);
  };

  /** The Hand on a creature or a tile: lift, set down one, or (`all`) set everything down. */
  const useHand = (p: Vec, e: Entity | null, all: boolean): void => {
    if (e && !all) {
      const why = liftBlock(state, e);
      if (!why || state.hand.length === 0) manual.open(e.kind);
      if (!why) {
        lift(state, e);
        speakUp(say('board.lifted', { who: whoIs(e) }));
        return;
      }
      if (state.hand.length === 0) {
        card.open(e);
        speakUp(isHero(e) ? say('board.openAt', { who: kindOf(e) }) : LIFT_SAYS[why], isHero(e) ? null : p);
        return;
      }
    }
    const going = all ? state.hand : state.hand.slice(-1);
    const names = going.map(fullName).join(', ');
    const why = setDown(state, p, all);
    if (why) speakUp(DROP_SAYS[why], why === 'empty' ? null : p);
    else speakUp(say('board.setDown', { who: names }));
  };
  /** Speak a word at a tile, then go back to the tool in use before it. */
  const sayWord = (word: WordKind, p: Vec): void => {
    const why = speak(state, word, p);
    if (why) {
      speakUp(why === 'nobody' ? NOBODY_SAYS[word] : WORD_SAYS[why], p);
      return;
    }
    speakUp(say('board.spoken', { name: MEANS[word].name, label: MEANS[word].label }));
    if (toolbar.active === word) toolbar.setActive(toolBefore);
  };
  /** Apply the active tool. `secondary` is the right-click action: unmark or sell. */
  const applyTool = (tool: Tool, p: Vec, secondary: boolean, firstClick: boolean): void => {
    if (editing) {
      if (secondary) editorPanel.setBrush(Tile.Rock);
      editorPanel.paint(p.x, p.y);
      return;
    }
    if (!inBounds(state.grid, p.x, p.y) || state.status !== 'playing') return;
    const t = tileAt(state.grid, p.x, p.y);
    if (tool === 'hand') {
      if (firstClick) useHand(p, null, secondary);
      return;
    }
    if (tool === 'horn') {
      if (!firstClick || (secondary && !state.horn)) return;
      const how = plantHorn(state, secondary && state.horn ? state.horn : p); // a right-click anywhere takes it up
      speakUp(HORN_SAYS[how], how === 'planted' || how === 'moved' || how === 'lifted' ? null : p);
      return;
    }
    if (isWord(tool)) {
      if (firstClick && !secondary) sayWord(tool, p);
      else if (secondary) toolbar.setActive(toolBefore); // think better of it
      return;
    }
    if (tool === 'dig') {
      const on = secondary ? false : digMode;
      if (markDig(state, p.x, p.y, on)) stroke?.steps.push({ ...p, did: 'mark', on });
      return;
    }
    if (isTrapTool(tool)) {
      if (!firstClick) return;
      const was = trapAt(state, p.x, p.y)?.kind ?? tool;
      const how = planTrap(state, p.x, p.y, tool);
      if (how === 'planned' || how === 'cancelled') stroke?.steps.push({ ...p, did: 'engine', engine: was, how });
      return;
    }
    if (isDoor(tool)) {
      if (!firstClick) return;
      if (secondary) {
        const gold = sellDoor(state, p.x, p.y);
        if (gold !== null) speakUp(say('board.doorSold', { gold }));
        return;
      }
      const was = doorAt(state, p.x, p.y)?.kind ?? tool;
      const how = planDoor(state, p.x, p.y, tool);
      if (how === 'planned' || how === 'cancelled') stroke?.steps.push({ ...p, did: 'door', door: was, how });
      speakUp(DOOR_SAYS[how], how === 'poor' || how === 'blocked' || how === 'gap' ? p : null);
      return;
    }
    const room = TOOL_ROOM[tool];
    if (tool === 'cauldron' && !firstClick) return;
    if (secondary ? t !== room : t !== Tile.Floor && !(firstClick && t === room)) return;
    const how = paintRoom(state, p.x, p.y, room);
    if (how === 'built' || how === 'sold') stroke?.steps.push({ ...p, did: 'room', room, how });
  };

  /** The mortals' way in: shown when asked for, and while an engine or a door is being placed. */
  let waysOn = false;
  let ways: { shown: Vec[][]; until: number; of: GameState } | null = null;
  const showWays = (on: boolean): void => {
    waysOn = on;
    toolbar.setWays(on);
    speakUp(say(on ? 'board.waysOn' : 'board.waysOff'));
  };
  const waysNow = (now: number): Vec[][] | undefined => {
    if (!waysOn && !isTrapTool(toolbar.active) && !isDoor(toolbar.active)) return undefined;
    if (!ways || now >= ways.until || ways.of !== state) ways = { shown: waysIn(state), until: now + WAYS_MS, of: state };
    return ways.shown;
  };
  /** The last stroke that did anything, or one just begun. */
  let stroke: Stroke | null = null;
  const beginStroke = (): void => {
    stroke = { at: state.time, steps: [] };
  };
  const takeBack = (): void => {
    if (!started || editing || overlay.mode === 'confirm') return;
    const n = undo(state, stroke);
    stroke = null;
    speakUp(n > 0 ? say('board.undone', { n }) : say('board.nothingToUndo'));
  };
  const beginPaint = (p: Vec, secondary: boolean): void => {
    painting = true;
    beginStroke();
    if (toolbar.active === 'dig' && !secondary) {
      digMode = isRock(tileAt(state.grid, p.x, p.y)) ? !isMarked(state.grid, p.x, p.y) : true;
    }
    applyTool(toolbar.active, p, secondary, true);
  };

  // Two fingers move the board and pinch it. Whatever the first had begun is not what was meant.
  const fingers = new Map<number, Vec>();
  /** Where the two were when they came down; null when there are not two. */
  let pinch: { mid: Vec; apart: number } | null = null;
  /** There have been two: what is left of them does nothing until they are all up. */
  let gesturing = false;
  const spread = (): { mid: Vec; apart: number } => {
    const [a, b] = [...fingers.values()] as [Vec, Vec];
    const frame = boardWrap.getBoundingClientRect();
    return { mid: { x: (a.x + b.x) / 2 - frame.left, y: (a.y + b.y) / 2 - frame.top }, apart: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  boardWrap.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch' || !compact()) return;
    if (ev.isPrimary) {
      fingers.clear();
      gesturing = false;
    }
    fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (fingers.size !== 2) return;
    if (painting && stroke && performance.now() - pressedAt < SECOND_FINGER_MS) undo(state, stroke);
    endPress();
    tooltip.hide();
    gesturing = true;
    pinch = spread();
    camera.hold();
  }, true);
  boardWrap.addEventListener('pointermove', (ev) => {
    if (!fingers.has(ev.pointerId)) return;
    fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (!gesturing) return;
    ev.stopPropagation();
    if (!pinch) return;
    const now = spread();
    camera.gesture({ x: now.mid.x - pinch.mid.x, y: now.mid.y - pinch.mid.y }, now.apart / pinch.apart, now.mid);
  }, true);
  const lifted = (ev: PointerEvent): void => {
    if (!fingers.delete(ev.pointerId)) return;
    pinch = null;
    if (gesturing) ev.stopPropagation();
  };
  boardWrap.addEventListener('pointerup', lifted, true);
  boardWrap.addEventListener('pointercancel', lifted, true);
  boardWrap.addEventListener('wheel', (ev) => {
    if (!compact()) return;
    ev.preventDefault();
    const frame = boardWrap.getBoundingClientRect();
    camera.step(ev.deltaY < 0 ? 1 : -1, { x: ev.clientX - frame.left, y: ev.clientY - frame.top });
  }, { passive: false });

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  // A stroke is not a scroll. If the browser takes it for one, it swallows the next tap, which may well be on Undo.
  canvas.addEventListener('touchmove', (ev) => ev.preventDefault(), { passive: false });
  canvas.addEventListener('pointerdown', (ev) => {
    if ((ev.button !== 0 && ev.button !== 2) || !ev.isPrimary) return;
    const { bx, by } = boardPoint(ev);
    const p = tileAtPoint(bx, by);
    if (!inBounds(state.grid, p.x, p.y)) return;
    canvas.setPointerCapture(ev.pointerId);
    pressedAt = performance.now();
    cursor = p; // the keyboard takes over from where the pointer was
    byKeys = false;
    followId = null;
    const secondary = ev.button === 2;
    // Under the Dig tool a click on a creature picks it out (dig does nothing on floor anyway);
    // room tools always paint, so wandering Coblynau cannot eat your clicks.
    const creature = secondary || (toolbar.active !== 'dig' && toolbar.active !== 'hand') ? null : entityAt(state, bx, by);
    press = { x: ev.clientX, y: ev.clientY, tile: p, dragging: false, waiting: false, creature, carrying: false, secondary, timer: 0 };
    if (creature) {
      // Decide on release: a click picks it out (or, with the Hand, picks the creature up); a drag paints or carries.
      if (ev.pointerType === 'touch' && toolbar.active === 'hand') {
        press.timer = window.setTimeout(() => {
          if (!press?.creature) return;
          press.creature = null;
          useHand(press.tile, null, true);
        }, LONG_PRESS_MS);
      }
      return;
    }
    if (ev.pointerType === 'touch' && !secondary) {
      // Nothing is built until we know which it is: a tap acts on release, a drag as it
      // starts, and a long press is the secondary action and only that.
      press.waiting = true;
      press.timer = window.setTimeout(() => {
        if (!press?.waiting) return;
        press.waiting = false;
        press.secondary = true;
        beginPaint(press.tile, true);
      }, LONG_PRESS_MS);
      return;
    }
    beginPaint(p, secondary);
  });
  canvas.addEventListener('pointermove', (ev) => {
    const { bx, by, cx, cy } = boardPoint(ev);
    const p = tileAtPoint(bx, by);
    hover = inBounds(state.grid, p.x, p.y) ? p : null;
    byKeys = false;
    followId = null;
    if (notice) {
      // Leave it up for its moment.
    } else if (hover && !painting) tooltip.show(tipText(hover, entityAt(state, bx, by)), canvas.offsetLeft + cx, canvas.offsetTop + cy);
    else tooltip.hide();
    if (!press) return;
    if (!press.dragging && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > DRAG_PX) {
      press.dragging = true;
      window.clearTimeout(press.timer);
      if (press.creature) {
        const e = press.creature;
        press.creature = null;
        if (toolbar.active === 'hand') {
          press.carrying = state.entities.includes(e) && !liftBlock(state, e);
          useHand(press.tile, e, false);
        } else beginPaint(p, press.secondary);
      } else if (press.waiting) {
        press.waiting = false;
        beginPaint(press.tile, false);
      }
    }
    if (painting && hover) applyTool(toolbar.active, p, press.secondary, false);
  });
  const endPress = (): void => {
    if (press) window.clearTimeout(press.timer);
    press = null;
    painting = false;
  };
  canvas.addEventListener('pointerup', (ev) => {
    if (!ev.isPrimary) return;
    if (press?.creature && !press.dragging) {
      const e = press.creature;
      if (toolbar.active === 'hand') useHand(press.tile, state.entities.includes(e) ? e : null, false);
      else pick(e);
    } else if (press?.carrying) {
      const { bx, by } = boardPoint(ev);
      useHand(tileAtPoint(bx, by), null, false);
    }
    else if (press?.waiting) beginPaint(press.tile, false); // a tap
    endPress();
  });
  // The browser took the gesture (a scroll, a call): whatever was undecided is not done.
  canvas.addEventListener('pointercancel', endPress);
  canvas.addEventListener('pointerleave', () => {
    hover = null;
    if (!notice) tooltip.hide();
  });

  canvas.tabIndex = 0;
  /** What the tooltip says about a tile: what is there, and why the tool in hand would not work on it. */
  const tipText = (p: Vec, e: Entity | null): string => {
    if (editing) return describe(state, p, e, toolbar.active);
    const why = e && toolbar.active === 'hand' && !liftBlock(state, e) ? '' : refusal(state, p, toolbar.active);
    return describe(state, p, e, toolbar.active) + (why ? ` · ${why}` : '');
  };
  /** How the board should mark the tile under the pointer for the tool in hand. */
  const aimAt = (p: Vec): Aim | null => {
    const tool = toolbar.active;
    if (tool !== 'horn' && tool !== 'cauldron' && !isWord(tool) && !isDoor(tool) && !(tool === 'hand' && state.hand.length > 0)) return null;
    const ok = refusal(state, p, tool) === '';
    return tool === 'horn' ? { ok, radius: HORN.hold } : tool === 'dark' ? { ok, radius: DARK.radius } : tool === 'cauldron' ? { ok, big: tileAt(state.grid, p.x, p.y) !== Tile.Cauldron } : { ok };
  };
  const cursorCreature = (): Entity | null => {
    if (!cursor) return null;
    const followed = state.entities.find((e) => e.id === followId);
    return followed ?? entityOnTile(state.entities, cursor);
  };
  /** Draw the cursor and its tooltip; `aloud` also tells a screen reader, so only on the player's own moves. */
  const showCursor = (aloud: boolean): void => {
    if (!cursor || editing) return;
    hover = cursor;
    if (aloud) notice = null;
    if (aloud && compact()) camera.see(cursor);
    const text = tipText(cursor, cursorCreature());
    tipAt(notice?.text ?? text, cursor);
    if (aloud) boardVoice.textContent = say('board.tile', { text, x: cursor.x + 1, y: cursor.y + 1 });
  };
  /** Enter and Backspace on the board: what a click and a right-click would do. */
  const useCursor = (secondary: boolean): void => {
    if (!cursor) return;
    const found = editing || secondary ? null : cursorCreature();
    const tool = toolbar.active;
    if (!editing && tool === 'dig' && found && !isRock(tileAt(state.grid, cursor.x, cursor.y))) {
      pick(found);
      followId = null;
      boardVoice.textContent = say('board.openAt', { who: kindOf(found) });
      return;
    }
    if (!editing && tool === 'hand') {
      followId = null;
      useHand(cursor, found, secondary);
      return;
    }
    if (!editing && (tool === 'horn' || isWord(tool))) {
      // Aimed at whoever the cursor is keeping up with, where they are now.
      applyTool(tool, found ? tileOf(found) : cursor, secondary, true);
      return;
    }
    if (tool === 'dig' && !secondary) digMode = isRock(tileAt(state.grid, cursor.x, cursor.y)) ? !isMarked(state.grid, cursor.x, cursor.y) : true;
    beginStroke();
    applyTool(tool, cursor, secondary, true);
    showCursor(true);
  };
  /** C and M: put the cursor on the next creature or mortal, and keep it there as they walk. */
  const cycle = (side: 'hall' | 'mortals', back: boolean): void => {
    const next = nextEntity(state.entities, followId ?? cursorCreature()?.id ?? null, side, back);
    canvas.focus();
    byKeys = true;
    if (!next) {
      boardVoice.textContent = say(side === 'hall' ? 'board.noCreatures' : 'board.noMortals');
      return;
    }
    followId = next.id;
    cursor = tileOf(next);
    showCursor(true);
  };
  canvas.addEventListener('focus', () => {
    if (!cursor || !inBounds(state.grid, cursor.x, cursor.y)) cursor = lessonFor(state)?.at[0] ?? { x: Math.floor(state.grid.w / 2), y: Math.floor(state.grid.h / 2) };
    hover = cursor;
  });
  canvas.addEventListener('blur', () => {
    if (byKeys) {
      hover = null;
      tooltip.hide();
    }
    byKeys = false;
    followId = null;
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement || ev.target instanceof HTMLSelectElement) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; // the browser's own shortcuts
    if (ev.key === 'F3') {
      ev.preventDefault();
      profiler.toggle();
      return;
    }
    if (ev.key === 'F11') {
      ev.preventDefault();
      if (document.fullscreenElement) void document.exitFullscreen();
      else void app.requestFullscreen?.();
      return;
    }
    if (!started) return; // the key that leaves the title is not also one for the hall
    if (cursor && document.activeElement === canvas) {
      const move: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const d = move[ev.key];
      if (d) {
        ev.preventDefault();
        byKeys = true;
        followId = null;
        cursor = { x: Math.max(0, Math.min(state.grid.w - 1, cursor.x + d[0])), y: Math.max(0, Math.min(state.grid.h - 1, cursor.y + d[1])) };
        hover = cursor;
        showCursor(true);
        return;
      }
      if (ev.key === 'Enter' || ev.key === 'Backspace' || ev.key === 'Delete') {
        ev.preventDefault();
        byKeys = true;
        useCursor(ev.key !== 'Enter');
        return;
      }
    }
    const key = ev.key.toLowerCase();
    if (key === ' ') {
      ev.preventDefault();
      setPaused(!paused);
      return;
    }
    if (key === '.') {
      showWays(!waysOn);
      return;
    }
    if (key === 'z') {
      takeBack();
      return;
    }
    if (key === 'escape') {
      if (reading) showManual(false);
      else if (overlay.mode === 'confirm') dismissRestart();
      else if (card.about !== null) card.close();
      else if (paused) setPaused(false);
      else if (isWord(toolbar.active)) toolbar.setActive(toolBefore);
      return;
    }
    if (key === 'r') {
      if (state.status === 'playing') askRestart();
      else restart();
      return;
    }
    if (key === 'y') {
      call();
      return;
    }
    if ((key === 'c' || key === 'm') && started && !editing && overlay.mode !== 'confirm') {
      cycle(key === 'c' ? 'hall' : 'mortals', ev.shiftKey);
      return;
    }
    const brush = editing ? PALETTE.find((b) => b.key === ev.key) : undefined;
    if (brush) {
      editorPanel.setBrush(brush.tile);
      return;
    }
    const sp = Number(ev.key);
    if ((SPEEDS as readonly number[]).includes(sp)) {
      setSpeed(sp);
      return;
    }
    for (const tool of Object.keys(TOOL_KEYS) as Tool[]) {
      if (TOOL_KEYS[tool] === key) pickTool(tool);
    }
  });

  // ---------- title ----------
  const fromTitle = async (play: () => Scene): Promise<void> => {
    if (scene) return;
    const from = document.activeElement;
    await tellAll(play());
    if (from instanceof HTMLElement && from.isConnected) from.blur(); // so any key still leaves the title
  };
  const opening = (last: () => string): Promise<void> =>
    fromTitle(() => {
      setOpeningSeen();
      return playOpening(app, settings.reducedMotion, last);
    });
  const home = homecoming();
  const bestLines = (seed: number): string[] => bestOf(seed).map((b) => say('title.aGame', { points: inFigures(b.score), waves: b.waves, time: inWords(b.time) }));
  const auto = slotInfo('auto');
  const otherLanguage = (): Lang => LANGUAGES.find((l) => l !== lang()) ?? 'en';
  const titleScreen = createTitleScreen(`${import.meta.env.BASE_URL}box-front.png`, {
    progress: Math.min(CAMPAIGN.length - 1, campaignProgress()),
    levels: CAMPAIGN.map((l, i) => ({
      get name() { return l.name; },
      get lesson() { return l.lesson; },
      kept: keptIn(i),
      tasks: tasksDone(i),
    })),
    rank: titleFor(allTasksDone()) === null ? null : () => titleFor(allTasksDone()) ?? '',
    best: (seed) => bestLines(seed).slice(0, 1).map((b) => say('title.best', { what: b })).join(''),
    taught: taught(),
    onSound: () => void audio.toggle().then(showSound),
    onOpening: () => void opening(() => say('scene.back')),
    onHome: home && (() => void fromTitle(() => playHome(app, home, settings.reducedMotion, () => say('scene.back')))),
    language: LANGUAGES.length < 2 ? null : { name: () => LANG_NAMES[otherLanguage()], change: () => setLanguage(otherLanguage()) },
    autosave: typeof auto === 'object' ? () => say('title.hall', { hall: auto.level, wave: waveText(auto) }) : null,
    saves: MANUAL_SLOTS.flatMap((slot) => {
      const info = slotInfo(slot);
      return typeof info === 'object' ? [{ slot, text: () => slotText(info) }] : [];
    }),
  });
  app.append(titleScreen.root);
  let started = false;
  // ?start=<level id> skips the title and briefing: for audits, screenshots and quick testing.
  const quick = new URLSearchParams(window.location.search).get('start');
  const quickLevel = quick ? CAMPAIGN.find((l) => l.id === quick) : undefined;
  const chosen: Promise<import('./ui/title').TitleChoice> = quickLevel
    ? (titleScreen.root.remove(), Promise.resolve({ mode: 'campaign', index: CAMPAIGN.indexOf(quickLevel) }))
    : titleScreen.wait();
  void chosen.then(async (choice) => {
    if (choice.mode === 'campaign') {
      const level = CAMPAIGN[choice.index] ?? CAMPAIGN[0]!;
      teaching = choice.teach === true || (!quickLevel && !taught());
      if (quickLevel) startLevel(level);
      else {
        const first = choice.index === 0 && !openingSeen();
        if (first) await opening(() => say('scene.goOn'));
        await descend(choice.index, first);
      }
    } else if (choice.mode === 'sandbox') {
      const level = generateSandbox(choice.seed);
      await showBriefing(app, level, null);
      startLevel(level, [], choice.seed);
    } else if (choice.mode === 'load') {
      loadSlot(choice.slot);
    } else {
      // Editor: the board shows the editor's grid; the editor panel replaces the toolbar.
      editing = true;
      editorPanel.load(generateSandbox(Math.floor(Math.random() * 100000)), false);
      editorPanel.root.classList.remove('hidden');
      toolbar.root.classList.add('hidden');
      sizeBoard();
    }
    started = true;
    last = performance.now();
  });

  /** What an endless hall comes to, now that it has ended. Only a sandbox is put among the best, and only once: an editor's hall can be redrawn. */
  const endless = (): (() => Omit<EndExtras, 'honours'>) => {
    const over = state;
    const score = scoreOf(over);
    const seed = over.schedule.endless;
    if (!score || seed === undefined) return () => ({});
    const sandbox = over.level.id === `sandbox-${seed}`;
    const place = sandbox ? addBest(seed, { score: score.total, waves: weathered(over), time: Math.floor(over.time), at: Date.now() }) : null;
    return () => ({ score: { ...scoreOf(over)!, best: sandbox ? bestLines(seed).map((text, i) => ({ text, now: i === place })) : [], share: shareText(over) } });
  };

  // ---------- loop ----------
  let last = performance.now();
  let lastStatus = state.status;
  let lastWaveActive = state.waveActive;
  /** When anybody last struck anybody, by the page's clock. */
  let lastBlow = -Infinity;
  const frame = (now: number): void => {
    const elapsed = (now - last) / 1000;
    last = now;
    const f0 = performance.now();
    applyTheme();
    if (editing) {
      audio.score(SILENCE, false);
      fitBoardTo(editorPanel.grid.w, editorPanel.grid.h);
      const preview = { ...state, grid: editorPanel.grid, entities: [], hand: [], horn: null, darks: [], drops: [], traps: [], doors: [], boulders: [], rubble: [], corpses: [], hunt: false };
      drawBoard(view, preview, now / 1000, hover, 1, null, false);
      requestAnimationFrame(frame);
      return;
    }
    // The restart dialog holds the hall as a pause does.
    const holding = paused || reading || !started || still !== null || overlay.mode === 'confirm';
    const alpha = holding ? Math.min(1, clock.acc / TICK) : advance(state, clock, elapsed, speed);
    profiler.mark('sim', performance.now() - f0);
    const events = takeEvents(state);
    boardReact(view, state, events);
    audio.react(events, (_id, x, y) => {
      let best = Infinity;
      for (const e of state.entities) if (isHero(e)) best = Math.min(best, Math.hypot(e.x - x, e.y - y));
      return best;
    }, state.grid.w);
    if (events.some((ev) => ev.kind === 'hit')) lastBlow = now;
    if (scene || !started) audio.score(scene?.music ?? TITLE, false);
    else audio.score(layersFor(state, (now - lastBlow) / 1000), holding);
    const t = still === null ? now / 1000 : 0;
    if (notice && now >= notice.until) {
      notice = null;
      if (!hover) tooltip.hide();
    }
    if (byKeys) {
      const followed = state.entities.find((e) => e.id === followId);
      if (followed) cursor = tileOf(followed);
      else followId = null;
      showCursor(false);
    }
    if (teaching && !state.lesson && started) lessonOver();
    const lesson = started ? lessonFor(state) : null;
    if (placed && now >= placed.until) placed = null;
    drawBoard(view, state, t, hover, alpha, hover ? aimAt(hover) : null, true, lesson?.at ?? (placed ? [placed.at] : []), { ways: waysNow(now) ?? [], picked: card.about });
    profiler.mark('tiles', view.timings.tiles);
    profiler.mark('entities', view.timings.entities);
    profiler.mark('lighting', view.timings.lighting);
    const u0 = performance.now();
    hud.update(state, paused, speed);
    toolbar.update(state);
    toolbar.setUndo(canUndo(state, stroke));
    const waiting = emissary(state) !== undefined || state.prisoners.some((p) => !p.plan);
    if (manualButton.classList.contains('is-wanted') !== waiting) {
      manualButton.classList.toggle('is-wanted', waiting);
      tell(manualButton, 'text', () => say(waiting ? 'menus.manualWanted' : 'menus.manual'));
      if (waiting) tell(manualButton, 'label', () => say('menus.manualWantedLabel'));
      else tell(manualButton, 'label', () => say('menus.manual'));
    }
    log.update(state);
    card.update(state);
    tasksMenu.update(state);
    const advice = started ? adviceFor(state) : null;
    if (lesson && advice?.key !== 'novault') {
      if (pointedOut?.key !== lesson.key || pointedOut.lang !== lang()) {
        pointedOut = { key: lesson.key, where: whereabouts(lesson), lang: lang() };
        const at = lesson.at.at(-1);
        if (at && compact()) camera.see(at);
      }
      adviceBar.say(lesson.text, { where: pointedOut.where, low: lesson.at.some((p) => p.y < 4), skip: true });
    } else adviceBar.say(advice?.text ?? null, { skip: lesson !== null });
    toolbar.setWanted(lesson ? LESSON_TOOL[lesson.key] ?? null : null);
    manual.setHall(state.entities);
    manual.setPrisoners(state);
    manual.setEmissary(emissary(state) !== undefined, state.gold);
    const pk = JSON.stringify(state.pages);
    if (pk !== pagesKey) {
      pagesKey = pk;
      manual.setPages(state.pages);
      savePages(state.pages);
    }
    manual.tick(t);
    profiler.mark('ui', performance.now() - u0);
    profiler.frame(performance.now() - f0, state.entities.length);
    // A wave has just been cleared: the hall is worth keeping as it stands.
    if (lastWaveActive && !state.waveActive) autosave();
    lastWaveActive = state.waveActive;
    if (state.status !== lastStatus) {
      lastStatus = state.status;
      clearAutosaveOf(state);
      if (state.status !== 'playing') audio.cue(state.status);
      // The last kill of a level is worth a moment, and then the account of it.
      const over = state;
      const slow = state.status === 'won' && !settings.reducedMotion && events.some((ev) => ev.kind === 'death' && ev.hero);
      const story = ending(over);
      const account = (...said: Parameters<typeof overlay.show>): void => {
        const show = async (): Promise<void> => {
          if (story && state === over && !editing) await tellAll(story());
          if (state === over && !editing) overlay.show(...said);
        };
        if (!slow) {
          void show();
          return;
        }
        view.blows.slow(LAST_KILL_MS / 1000);
        window.setTimeout(() => void show(), LAST_KILL_MS);
      };
      const campaignIndex = campaignIndexOf(state.level);
      let earned: typeof HONOURS = [];
      const honours = (): string[] => earned.map((h) => h.text);
      if (state.status === 'won' && campaignIndex !== null) {
        setKept(campaignIndex, state.year);
        const before = allTasksDone();
        setTasksDone(campaignIndex, (state.level.tasks ?? []).filter((k) => taskDone(state, k)));
        earned = HONOURS.filter((h) => h.from > before && h.from <= allTasksDone());
        offerHuntLight();
      }
      if (state.status === 'won' && campaignIndex !== null && campaignIndex + 1 < CAMPAIGN.length) {
        const nextIndex = campaignIndex + 1;
        setCampaignProgress(nextIndex);
        setVeteransFor(nextIndex, veteransOf(state));
        account('won', () => ({
          report: reportOn(over)!,
          extra: { honours: honours() },
          next: {
            label: say('over.next', { hall: CAMPAIGN[nextIndex]?.name ?? '' }),
            onNext: () => {
              overlay.hide();
              void descend(nextIndex, true);
            },
          },
        }));
      } else {
        if (state.status === 'won' && campaignIndex !== null) setCampaignProgress(campaignIndex);
        if (state.status !== 'playing' && reportOn(state)) {
          const score = endless();
          account(state.status, () => ({ report: reportOn(over)!, extra: { honours: honours(), ...score() } }));
        }
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // Keep the game for when there is no network. Nothing is lost if the browser will not.
  if (import.meta.env.PROD && 'serviceWorker' in navigator && still === null) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  void loadSpriteSheet(import.meta.env.BASE_URL);
}

main();
