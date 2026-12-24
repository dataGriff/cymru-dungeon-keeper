#!/usr/bin/env node
/**
 * What there is no Welsh for yet, with the English for it.
 *
 *   npm run welsh                 # how much of each part is done
 *   npm run welsh -- menus log    # everything missing from those parts
 */
import { REVIEWED_BY, cy } from '../src/lang/cy.ts';
import { en } from '../src/lang/en.ts';

const written = (m) => typeof m === 'string' || (m && typeof m === 'object' && 'by' in m);
/** Every message under a key: a list is one, since its length may differ. */
const messages = (words, path) => (written(words) || Array.isArray(words) ? [[path, words]] : Object.entries(words ?? {}).flatMap(([k, v]) => messages(v, path ? `${path}.${k}` : k)));
const has = (path) => path.split('.').reduce((at, k) => at?.[k], cy) !== undefined;
const words = (m) => JSON.stringify(m).split(/\s+/).length;

const parts = process.argv.slice(2);
if (parts.length) {
  for (const part of parts) {
    if (!(part in en)) throw new Error(`there is no part called ${part}`);
    for (const [path, english] of messages(en[part], part)) if (!has(path)) console.log(`${path}\n  ${typeof english === 'string' ? english : JSON.stringify(english, null, 2).replace(/\n/g, '\n  ')}\n`);
  }
} else {
  let left = 0;
  for (const part of Object.keys(en)) {
    const all = messages(en[part], part);
    const missing = all.filter(([path]) => !has(path));
    const n = missing.reduce((sum, [, m]) => sum + words(m), 0);
    left += n;
    console.log(`${part.padEnd(14)} ${String(all.length - missing.length).padStart(4)} of ${String(all.length).padStart(4)}   ${n ? `${n} words of English left` : 'done'}`);
  }
  console.log(`\n${left} words of English left in all`);
  if (!REVIEWED_BY) console.log('What there is, is a draft: nobody has put their name to it in src/lang/cy.ts.');
}
