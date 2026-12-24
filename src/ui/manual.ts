import { GUESTS, TERMS } from '../data/arrivals';
import { CELLS, PLANS, PLAN_ORDER, type Plan, RANSOM } from '../data/cells';
import type { GameState } from '../sim/game';
import { guarded, refusesTo, secondsFor } from '../sim/cells';
import {
  BESTIARY,
  BESTIARY_ORDER,
  type BeastKind,
  MANUAL_FIRST_PAGE,
  TRADES,
  type TradeKind, type HeroKind } from '../data/bestiary';
import { onLang, say } from '../lang/say';
import { DOORS, DOOR_ORDER, type DoorKind, isDoor } from '../data/doors';
import { ENGINES, ENGINE_ORDER, type EngineKind } from '../data/engines';
import { PAGED_ROOMS, type PagedRoom, ROOM_PAGES, isPagedRoom } from '../data/room-pages';
import { MANUAL_DOORS_FIRST_PAGE, MANUAL_ENGINES_FIRST_PAGE, MANUAL_MEANS_FIRST_PAGE, MANUAL_ROOMS_FIRST_PAGE } from '../data/pages';
import { MEANS, MEANS_ORDER, type MeansKind } from '../data/steward';
import { RANKS, TRAIT_RANK, traitOf } from '../data/veterans';
import { drawPixels, mapSize } from '../render/pixels';
import { type Entity, isCreature, kindOf, rankOf } from '../sim/entities';
import { crispSize } from '../render/scale';
import { drawBeast, drawDoor, drawEngine } from '../render/sprites';
import type { Pages } from '../sim/game';
import { el, tell } from './dom';
import { type IconName, iconMap } from './icons';

export interface Manual {
  root: HTMLElement;
  open(kind: BeastKind): void;
  /** Turn to the Engines of the Hall section, which has the doors in it. */
  openEngine(kind: EngineKind | DoorKind): void;
  /** Turn to the hand, the horn or a word of power. */
  openMeans(kind: MeansKind | PagedRoom): void;
  /** Who is in the hall, for the names on their kind's page. */
  setHall(entities: readonly Entity[]): void;
  /** Unlock state per page; re-renders the open page when it changes. */
  setPages(pages: Pages): void;
  /** Show (or hide) the emissary's trade card. */
  /** Whoever is in the cells, and how far along each is. */
  setPrisoners(s: GameState): void;
  setEmissary(present: boolean, gold: number): void;
  /** Call each frame so the portrait can breathe. */
  tick(t: number): void;
}

export interface ManualHandlers {
  onTrade(kind: TradeKind): void;
  onPrisoner(id: number, plan: Plan): void;
  /** Put it away, on a screen where it covers the hall. */
  onClose(): void;
}

/** The means are drawn with their toolbar icons. */
const MEANS_ICON: Record<MeansKind | PagedRoom, IconName> = { cells: 'cells', cauldron: 'cauldron', hand: 'hand', horn: 'call', mend: 'mend', dark: 'dark', haste: 'haste', fall: 'fall' };

const goldText = (n: number): string => say('units.gold', { n });
const secondsText = (n: number): string => say('units.seconds', { n });

const PORTRAIT = 112;
const PORTRAIT_PX = 7; // 16x16 logical pixels at 7px = 112x112

export function createManual(h: ManualHandlers): Manual {
  const header = el('div', { className: 'manual-header' });
  let pages: Pages | null = null;
  /** When set, the page shows an engine, or one of the steward's means, instead of a beast. */
  let engine: EngineKind | DoorKind | null = null;
  let means: MeansKind | PagedRoom | null = null;
  const meansTabs = el('div', { className: 'manual-tabs manual-tabs-engines' });
  meansTabs.setAttribute('role', 'tablist');
  tell(meansTabs, 'label', () => say('manual.means'));
  const meansButtons = new Map<MeansKind, HTMLButtonElement>();
  const roomTabs = el('div', { className: 'manual-tabs manual-tabs-engines' });
  roomTabs.setAttribute('role', 'tablist');
  tell(roomTabs, 'label', () => say('manual.rooms'));
  const roomButtons = new Map<PagedRoom, HTMLButtonElement>();
  const engineTabs = el('div', { className: 'manual-tabs manual-tabs-engines' });
  engineTabs.setAttribute('role', 'tablist');
  tell(engineTabs, 'label', () => say('manual.engines'));
  const engineButtons = new Map<EngineKind | DoorKind, HTMLButtonElement>();
  const sectionLabel = el('div', { className: 'manual-section' });
  const faded = el('p', { className: 'manual-faded hidden', text: () => say('manual.faded') });
  const notesFaded = el('p', { className: 'manual-faded hidden', text: () => say('manual.notesFaded') });
  // The emissary's card.
  const tradeTitle = el('div', { className: 'manual-trade-title', text: () => say('manual.emissary').toUpperCase() });
  const tradeText = el('p', { className: 'manual-trade-text', text: () => say('manual.emissaryText') });
  const tradeButtons = (Object.keys(TRADES) as TradeKind[]).map((k) => {
    const b = el('button', { className: 'btn btn--ink', text: () => say('manual.price', { what: TRADES[k].label, gold: TRADES[k].cost }), title: () => TRADES[k].text });
    b.addEventListener('click', () => h.onTrade(k));
    return b;
  });
  const trade = el('div', { className: 'manual-trade hidden' }, [tradeTitle, tradeText, el('div', { className: 'manual-trade-buttons' }, tradeButtons)]);
  // Whoever is in the cells, and what is to be done with them.
  const cellRows = el('div', { className: 'manual-cells' });
  const cells = el('div', { className: 'manual-trade hidden' }, [el('div', { className: 'manual-trade-title', text: () => say('manual.cells').toUpperCase() }), cellRows]);
  cells.setAttribute('role', 'group');
  tell(cells, 'label', () => say('manual.cells'));
  let cellsKey = '';
  const tabs = el('div', { className: 'manual-tabs' });
  tabs.setAttribute('role', 'tablist');
  tell(tabs, 'label', () => say('manual.bestiaryLabel'));
  const portrait = el('canvas', { className: 'manual-portrait' });
  portrait.width = PORTRAIT;
  portrait.height = PORTRAIT;
  portrait.style.width = portrait.style.height = `${crispSize(PORTRAIT, PORTRAIT_PX, PORTRAIT, window.devicePixelRatio || 1)}px`;
  const pctx = portrait.getContext('2d');
  if (pctx) pctx.imageSmoothingEnabled = false;
  const name = el('h2', { className: 'manual-name' });
  const gloss = el('p', { className: 'manual-gloss' });
  const flavour = el('p', { className: 'manual-flavour' });
  const stats = el('dl', { className: 'manual-stats' });
  /** Those of this kind in the hall, by name. It changes as they come and go, so it is not read out each time. */
  const roll = el('p', { className: 'manual-roll hidden' });
  roll.setAttribute('aria-live', 'off');
  const trait = el('p', { className: 'manual-roll hidden' });
  /** What brings one through the Portal. Shown on a faded page too, since that is when it is wanted. */
  const brings = el('p', { className: 'manual-brings hidden' });
  const notesTitle = el('h3', { className: 'manual-notes-title', text: () => say('manual.notes') });
  const notes = el('ul', { className: 'manual-notes' });
  /** What the old story says, and what the manual has done to it. */
  const story = el('p', { className: 'manual-story hidden' });
  const footnote = el('p', { className: 'manual-footnote', text: () => say('footnote') });
  const page = el('div', { className: 'manual-page' }, [
    header,
    trade,
    cells,
    sectionLabel,
    tabs,
    engineTabs,
    roomTabs,
    meansTabs,
    el('div', { className: 'manual-head' }, [portrait, el('div', { className: 'manual-title' }, [name, gloss])]),
    faded,
    flavour,
    stats,
    brings,
    roll,
    notesTitle,
    notes,
    story,
    trait,
    notesFaded,
    footnote,
  ]);
  const close = el('button', { className: 'btn btn--primary manual-close', text: () => say('manual.back') });
  close.addEventListener('click', h.onClose);
  const root = el('aside', { className: 'manual' }, [close, page]);
  tell(root, 'label', () => say('manual.label'));

  const tabButtons = new Map<BeastKind, HTMLButtonElement>();
  let current: BeastKind = BESTIARY_ORDER[0] ?? 'coblyn';

  const stateOf = (kind: BeastKind): 'unseen' | 'seen' | 'studied' => pages?.[kind] ?? 'studied';

  /** Show which tab is open, in whichever section it is. */
  const markTabs = (open: BeastKind | EngineKind | DoorKind | MeansKind | PagedRoom): void => {
    for (const group of [tabButtons, engineButtons, roomButtons, meansButtons]) {
      for (const [k, b] of group) {
        b.classList.toggle('active', k === open);
        b.setAttribute('aria-selected', String(k === open));
      }
    }
  };

  /** An engine or a means: always legible, with its own table of figures. */
  const openPlain = (section: string, pageNo: number, entry: { name: string; gloss: string; flavour: string; notes: readonly string[] }, rows: readonly (readonly [string, string])[]): void => {
    roll.classList.add('hidden');
    brings.classList.add('hidden');
    trait.classList.add('hidden');
    header.textContent = say('manual.page', { section: section.toUpperCase(), n: pageNo });
    sectionLabel.textContent = section;
    faded.classList.add('hidden');
    flavour.classList.remove('hidden');
    stats.classList.remove('hidden');
    notesTitle.classList.remove('hidden');
    notes.classList.remove('hidden');
    notesFaded.classList.add('hidden');
    story.classList.add('hidden');
    name.textContent = entry.name;
    gloss.textContent = entry.gloss;
    flavour.textContent = entry.flavour;
    stats.replaceChildren(...rows.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: v })]));
    notes.replaceChildren(...entry.notes.map((n) => el('li', { text: n })));
  };

  const openEngine = (kind: EngineKind | DoorKind): void => {
    if (engine !== kind) turnPage();
    engine = kind;
    means = null;
    markTabs(kind);
    if (isDoor(kind)) {
      const { cost, hp, build } = DOORS[kind].stats;
      openPlain(say('manual.engines'), MANUAL_DOORS_FIRST_PAGE + DOOR_ORDER.indexOf(kind), DOORS[kind], [[say('manual.cost'), goldText(cost)], [say('manual.labour'), secondsText(build)], [say('manual.strength'), String(hp)]]);
      return;
    }
    const st = ENGINES[kind].stats;
    openPlain(say('manual.engines'), MANUAL_ENGINES_FIRST_PAGE + ENGINE_ORDER.indexOf(kind), ENGINES[kind], [
      [say('manual.cost'), goldText(st.cost)],
      [say('manual.labour'), secondsText(st.build)],
      ...ENGINES[kind].figures.map(([k, v]): [string, string] => [k, v]),
      [say('manual.reset'), goldText(st.reset)],
    ]);
  };

  const openMeans = (kind: MeansKind | PagedRoom): void => {
    if (means !== kind) turnPage();
    means = kind;
    engine = null;
    markTabs(kind);
    if (isPagedRoom(kind)) {
      const { source = '', ...entry } = ROOM_PAGES[kind];
      openPlain(say('manual.rooms'), MANUAL_ROOMS_FIRST_PAGE + PAGED_ROOMS.indexOf(kind), entry, entry.figures);
      story.textContent = say('manual.story', { text: source });
      story.classList.toggle('hidden', source === '');
      return;
    }
    openPlain(say('manual.means'), MANUAL_MEANS_FIRST_PAGE + MEANS_ORDER.indexOf(kind), MEANS[kind], MEANS[kind].figures);
  };

  /** A page-turn flourish, skipped when motion is reduced. */
  const turnPage = (): void => {
    page.classList.remove('manual-turn');
    void page.offsetWidth; // restart the animation
    page.classList.add('manual-turn');
  };

  const open = (kind: BeastKind): void => {
    if (engine !== null || means !== null || current !== kind) turnPage();
    engine = null;
    means = null;
    markTabs(kind);
    current = kind;
    const entry = BESTIARY[kind];
    const state = stateOf(kind);
    const pageNo = MANUAL_FIRST_PAGE + BESTIARY_ORDER.indexOf(kind);
    header.textContent = say('manual.page', { section: say('manual.bestiary').toUpperCase(), n: pageNo });
    sectionLabel.textContent = BESTIARY[kind].stats.allegiance === 'mortal' ? say('manual.mortals') : say('manual.denizens');
    faded.classList.toggle('hidden', state !== 'unseen');
    flavour.classList.toggle('hidden', state === 'unseen');
    stats.classList.toggle('hidden', state === 'unseen');
    notesTitle.classList.toggle('hidden', state === 'unseen');
    notes.classList.toggle('hidden', state !== 'studied');
    notesFaded.classList.toggle('hidden', state !== 'seen');
    const { source = '' } = BESTIARY[kind];
    story.textContent = say('manual.story', { text: source });
    story.classList.toggle('hidden', state !== 'studied' || source === '');
    for (const [k, b] of tabButtons) b.tabIndex = k === kind ? 0 : -1;
    name.textContent = entry.name;
    gloss.textContent = entry.gloss;
    flavour.textContent = entry.flavour;
    stats.replaceChildren();
    const st = entry.stats;
    const rows: [string, string][] = [
      [say('manual.vigour'), String(st.hp)],
      [say('manual.blow'), String(st.attack)],
      [say('manual.pace'), st.speed.toFixed(1)],
      [say('manual.wage'), st.wage === 0 ? '—' : goldText(st.wage)],
      [say('manual.appetite'), say(`manual.appetites.${st.appetite}`)],
      [say('manual.allegiance'), say(`manual.allegiances.${st.allegiance}`)],
    ];
    for (const [k, v] of rows) {
      stats.append(el('dt', { text: k }), el('dd', { text: v }));
    }
    notes.replaceChildren(...entry.notes.map((n) => el('li', { text: n })));
    const terms = GUESTS.find((k) => k === kind);
    brings.classList.toggle('hidden', !terms);
    if (terms) brings.replaceChildren(el('strong', { text: say('manual.brings') }), TERMS[terms].text);
    const learns = traitOf(kind);
    trait.classList.toggle('hidden', state !== 'studied' || learns === null);
    trait.replaceChildren(el('strong', { text: say('manual.learns', { rank: RANKS[TRAIT_RANK]?.name ?? '' }) }), learns ?? '');
    callRoll();
  };

  let hall: readonly Entity[] = [];
  let rollKey = '';
  const callRoll = (): void => {
    if (engine !== null || means !== null) return;
    const here = hall.filter((e) => e.kind === current && e.name !== '').map((e) => (isCreature(e) ? say('manual.veteran', { name: e.name, rank: RANKS[rankOf(e)]?.name ?? '' }) : e.name));
    const key = here.join(' · ');
    roll.classList.toggle('hidden', key === '');
    if (key === rollKey) return;
    rollKey = key;
    roll.replaceChildren(el('strong', { text: say('manual.here') }), key);
  };

  for (const kind of BESTIARY_ORDER) {
    const b = el('button', { className: 'btn btn--tab', text: () => BESTIARY[kind].name });
    b.classList.toggle('is-unseen', stateOf(kind) === 'unseen');
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => open(kind));
    b.addEventListener('keydown', (ev) => {
      const i = BESTIARY_ORDER.indexOf(kind);
      const n = BESTIARY_ORDER.length;
      const next =
        ev.key === 'ArrowRight' || ev.key === 'ArrowDown'
          ? BESTIARY_ORDER[(i + 1) % n]
          : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp'
            ? BESTIARY_ORDER[(i + n - 1) % n]
            : ev.key === 'Home'
              ? BESTIARY_ORDER[0]
              : ev.key === 'End'
                ? BESTIARY_ORDER[n - 1]
                : undefined;
      if (!next) return;
      ev.preventDefault();
      open(next);
      tabButtons.get(next)?.focus();
    });
    tabButtons.set(kind, b);
    tabs.append(b);
  }
  for (const kind of [...ENGINE_ORDER, ...DOOR_ORDER]) {
    const b = el('button', { className: 'btn btn--tab', text: () => (isDoor(kind) ? DOORS[kind].name : ENGINES[kind].name) });
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => openEngine(kind));
    engineButtons.set(kind, b);
    engineTabs.append(b);
  }
  for (const kind of PAGED_ROOMS) {
    const b = el('button', { className: 'btn btn--tab', text: () => ROOM_PAGES[kind].name });
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => openMeans(kind));
    roomButtons.set(kind, b);
    roomTabs.append(b);
  }
  for (const kind of MEANS_ORDER) {
    const b = el('button', { className: 'btn btn--tab', text: () => MEANS[kind].name });
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => openMeans(kind));
    meansButtons.set(kind, b);
    meansTabs.append(b);
  }
  page.setAttribute('role', 'tabpanel');
  page.setAttribute('aria-live', 'polite');
  open(current);

  let pagesKey = '';
  let emissaryKey = '';
  onLang(() => {
    cellsKey = rollKey = '';
    if (engine) openEngine(engine);
    else if (means) openMeans(means);
    else open(current);
  });
  return {
    root,
    open,
    openEngine,
    openMeans,
    setPages(next) {
      const key = JSON.stringify(next);
      if (key === pagesKey) return;
      pagesKey = key;
      pages = next;
      for (const [k, b] of tabButtons) b.classList.toggle('is-unseen', stateOf(k) === 'unseen');
      // A page unlocked elsewhere does not turn the steward away from the one being read.
      if (engine === null && means === null) open(current);
    },
    setHall(entities) {
      hall = entities;
      callRoll();
    },
    setPrisoners(s) {
      cells.classList.toggle('hidden', s.prisoners.length === 0);
      const key = s.prisoners.map((p) => `${p.who.id}${p.plan}${PLAN_ORDER.map((plan) => refusesTo(s, p, plan)).join()}${secondsFor(s, p, 'ransom')}`).join('|');
      if (key !== cellsKey) {
        cellsKey = key;
        // Whichever button was in use keeps the focus when the rows are drawn again.
        const focused = (document.activeElement as HTMLElement | null)?.dataset['plan'];
        cellRows.replaceChildren(
          ...s.prisoners.map((p) => {
            const who = kindOf(p.who);
            const buttons = PLAN_ORDER.map((plan) => {
              const why = refusesTo(s, p, plan);
              const { label } = PLANS[plan];
              const paid = plan === 'ransom';
              const gold = RANSOM[p.who.kind as HeroKind] ?? 0;
              const b = el('button', { className: 'btn btn--ink', text: paid ? say('manual.price', { what: label, gold }) : label, title: why || say('manual.planTip', { text: PLANS[plan].text, n: Math.round(secondsFor(s, p, plan)) }) });
              b.dataset['plan'] = `${p.who.id}:${plan}`;
              b.disabled = why !== '';
              b.classList.toggle('active', p.plan === plan);
              b.setAttribute('aria-pressed', String(p.plan === plan));
              b.setAttribute('aria-label', say(paid ? 'manual.planPaid' : 'manual.plan', { plan: label, who, gold }));
              b.addEventListener('click', () => h.onPrisoner(p.who.id, plan));
              return b;
            });
            return el('div', { className: 'manual-cell' }, [el('p', { className: 'manual-trade-text' }), el('div', { className: 'manual-trade-buttons' }, buttons)]);
          }),
        );
        if (focused) cellRows.querySelector<HTMLElement>(`[data-plan="${focused}"]`)?.focus();
      }
      s.prisoners.forEach((p, i) => {
        const line = cellRows.children[i]?.firstElementChild;
        const doing = p.plan ? say('manual.doing', { what: PLANS[p.plan].doing, n: Math.ceil(p.left) }) : say('manual.undecided');
        const text = [say('manual.prisoner', { who: kindOf(p.who), doing }), p.hungry > CELLS.eats ? say('manual.starving') : '', guarded(s, p) ? '' : say('manual.unguarded')].filter(Boolean).join(' ');
        if (line && line.textContent !== text) line.textContent = text;
      });
    },
    setEmissary(present, gold) {
      const key = `${present}:${gold}`;
      if (key === emissaryKey) return;
      emissaryKey = key;
      trade.classList.toggle('hidden', !present);
      (Object.keys(TRADES) as TradeKind[]).forEach((k, i) => {
        const b = tradeButtons[i];
        if (b) b.disabled = gold < TRADES[k].cost;
      });
    },
    tick(t) {
      if (!pctx) return;
      pctx.clearRect(0, 0, PORTRAIT, PORTRAIT);
      if (engine && isDoor(engine)) {
        drawDoor(pctx, engine, (PORTRAIT - 14 * PORTRAIT_PX) / 2, (PORTRAIT - 14 * PORTRAIT_PX) / 2, PORTRAIT_PX, false);
        return;
      }
      if (engine) {
        drawEngine(pctx, engine, PORTRAIT / 2, PORTRAIT / 2, 7);
        return;
      }
      if (means) {
        const map = iconMap(MEANS_ICON[means]);
        const { w, h } = mapSize(map);
        drawPixels(pctx, map, (PORTRAIT - w * PORTRAIT_PX) / 2, (PORTRAIT - h * PORTRAIT_PX) / 2, PORTRAIT_PX);
        return;
      }
      drawBeast(pctx, current, PORTRAIT / 2, PORTRAIT - 2, PORTRAIT_PX, {
        t,
        facing: 1,
        moving: false,
        silhouette: stateOf(current) === 'unseen',
      });
    },
  };
}
