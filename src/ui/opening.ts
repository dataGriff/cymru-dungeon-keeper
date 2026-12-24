/** The opening: Arawn rides, and leaves you the keys. What each picture says is in src/lang, and how it is drawn in src/render/opening.ts. */
import { say } from '../lang/say';
import { OPENING_PAINTERS } from '../render/opening';
import { type Scene, type Shot, playScene } from './scene';
import { type Layer, SILENCE, TITLE } from './score';

type Name = keyof typeof OPENING_PAINTERS;
const playing = (layers: Partial<Record<Layer, number>>): Record<Layer, number> => ({ ...SILENCE, ...layers });
const shot = (name: Name, seconds: number, still: number, music: Record<Layer, number>): Shot => ({
  paint: OPENING_PAINTERS[name],
  line: () => say(`opening.${name}.line`),
  shown: () => say(`opening.${name}.shown`),
  seconds,
  still,
  music,
});

/** Long enough each to be read twice over. */
export const OPENING: readonly [Shot, ...Shot[]] = [
  shot('hall', 9, 2, TITLE),
  shot('hunt', 7.5, 3, playing({ hunt: 1 })),
  shot('keys', 8.5, 3, playing({ quiet: 0.7 })),
  shot('quiet', 7.5, 6, SILENCE),
  shot('stair', 8, 5, playing({ stair: 1 })),
];

/** `last` is what the button says on the last picture: where it goes from there. */
export const playOpening = (parent: HTMLElement, still: boolean, last: () => string): Scene => playScene(parent, () => say('opening.label'), OPENING, { still, last });
