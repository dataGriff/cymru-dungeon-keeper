/** Arawn comes home: to a hall that was kept, and says what he finds there, or to one that was not. What is said is in src/lang, and how it is drawn in src/render/home.ts. */
import { NOTICED, VERDICTS } from '../data/endings';
import { say } from '../lang/say';
import { closeTo } from '../render/great-hall';
import { askedAfter, comingIn, judged } from '../render/home';
import type { Homecoming } from '../sim/book';
import { whoIs } from '../sim/entities';
import { type Scene, type Shot, playScene } from './scene';
import { type Layer, SILENCE, TITLE } from './score';

const playing = (layers: Partial<Record<Layer, number>>): Record<Layer, number> => ({ ...SILENCE, ...layers });
/** More names than this are counted. */
const SAID = 5;

/** Those who came down with the steward, and those who fell. Nothing to show if there is nobody to speak of. */
function askingAfter({ came, fell }: Homecoming): Shot[] {
  const [first] = came;
  if (!first && fell.length === 0) return [];
  const names = (): string => {
    const said = fell.slice(0, SAID).map((k) => k.name).join(', ');
    return fell.length > SAID ? say('home.more', { names: said, n: fell.length - SAID }) : said;
  };
  return [
    {
      paint: askedAfter(came.map((k) => k.kind), fell.length),
      line: () => [...(first ? [say('home.came', { who: whoIs(first) })] : []), ...(fell.length ? [say('home.fell', { names: names() })] : [])].join(' '),
      shown: () => say(`home.hall.${!first ? 'fell' : fell.length ? 'both' : 'came'}`),
      seconds: 10,
      still: 5,
      music: playing({ quiet: 0.7 }),
    },
  ];
}

export function homeShots(h: Homecoming): [Shot, ...Shot[]] {
  const { heart, gold } = NOTICED;
  return [
    { paint: comingIn(false), line: () => say('home.horns.line'), shown: () => say('home.horns.shown'), seconds: 8.5, still: 7, music: playing({ hunt: 1 }) },
    {
      paint: () => closeTo({ marked: h.marked }),
      line: () => `${h.marked ? heart.ill(0) : heart.well} ${h.stolen > 0 ? gold.ill(h.stolen) : gold.well}`,
      shown: () => say(`home.heart.${h.marked ? 'ill' : 'well'}`),
      seconds: 9,
      still: 3,
      music: playing({ quiet: 0.7 }),
    },
    ...askingAfter(h),
    { paint: judged(h.verdict), line: () => VERDICTS.find((v) => v.key === h.verdict)!.text, shown: () => say(`home.verdict.${h.verdict}`), seconds: 12, still: 8, music: TITLE },
  ];
}

/** `last` is what the button says on the last picture: where it goes from there. */
export const playHome = (parent: HTMLElement, h: Homecoming, still: boolean, last: () => string): Scene => playScene(parent, () => say('home.label'), homeShots(h), { still, last });

const DARK: readonly [Shot, ...Shot[]] = [
  { paint: comingIn(true), line: () => say('dark.horns.line'), shown: () => say('dark.horns.shown'), seconds: 9.5, still: 7, music: SILENCE },
  { paint: () => closeTo({ out: true }), line: () => say('dark.again.line'), shown: () => say('dark.again.shown'), seconds: 10, still: 7, music: playing({ quiet: 0.7 }) },
];
export const playDark = (parent: HTMLElement, still: boolean, last: () => string): Scene => playScene(parent, () => say('dark.label'), DARK, { still, last });
