/**
 * Cymraeg: A DRAFT. A machine wrote what is here and no fluent speaker has
 * read it yet. It is here to be corrected, and players are not offered it.
 * Whatever is taken out is said in English until it is put back.
 *
 * It says "chi" to the player. Buttons are verb-nouns (Cadw, Dileu) and
 * instructions are commands (Cliciwch). Where a value goes in, the sentence
 * is built so that nothing in front of it would mutate it, or asks for the
 * form it needs: see cy/forms.ts. A comment that ends in "?" marks what the
 * draft was least sure of. The comment over each part of the English says
 * where its words are seen.
 */
import * as beasts from './cy/beasts.ts';
import * as desk from './cy/desk.ts';
import * as endings from './cy/endings.ts';
import * as hall from './cy/hall.ts';
import * as lessons from './cy/lessons.ts';
import * as levels from './cy/levels.ts';
import * as log from './cy/log.ts';
import * as means from './cy/means.ts';
import * as mortals from './cy/mortals.ts';
import * as print from './cy/print.ts';
import * as scenes from './cy/scenes.ts';
import * as screens from './cy/screens.ts';
import * as tasks from './cy/tasks.ts';
import * as terms from './cy/terms.ts';
import * as times from './cy/times.ts';
import * as veterans from './cy/veterans.ts';
import * as works from './cy/works.ts';
import type { Words } from './words.ts';

/** Who wrote it or read it over. While this is empty the game does not offer Welsh. */
export const REVIEWED_BY = '';

export const cy: Words = { ...beasts, ...desk, ...endings, ...hall, ...lessons, ...levels, ...log, ...means, ...mortals, ...print, ...scenes, ...screens, ...tasks, ...terms, ...times, ...veterans, ...works };
