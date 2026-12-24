#!/usr/bin/env node
/**
 * The printed manual and the reference card, generated from the same data
 * the game reads. No dependencies: a small PDF 1.4 writer lives in this file
 * (standard 14 fonts, no embedding). Run:
 *
 *   node --experimental-strip-types scripts/build-manual.mjs   # or: task manual
 *
 * Writes dist/manual.pdf (A5, booklet-ready) and dist/reference-card.pdf
 * (one A5 landscape page). All creature, engine, room and wave text comes
 * from src/data, and every word from src/lang: what is only in print is in
 * src/lang/en/print.ts.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { figureRuns, loadFigures } from './lib/figures.mjs';
import { deflateSync } from 'node:zlib';
import { BESTIARY, BESTIARY_ORDER, TRADES } from '../src/data/bestiary.ts';
import { DOORS, DOOR_ORDER } from '../src/data/doors.ts';
import { ENGINES, ENGINE_ORDER, EXPOSED } from '../src/data/engines.ts';
import { GUESTS, TERMS } from '../src/data/arrivals.ts';
import { PLANS, PLAN_ORDER, RANSOM } from '../src/data/cells.ts';
import { ROOM_PAGES, isPagedRoom } from '../src/data/room-pages.ts';
import { ROOMS } from '../src/data/rooms.ts';
import { FOLLOWERS, RANKS, SPARRING, TRAITS, TRAIT_RANK, XP } from '../src/data/veterans.ts';
import { AWEN, HORN, MEANS, MEANS_ORDER, WORD_STATS } from '../src/data/steward.ts';
import { CAIRN, HERO_ROLES, SIEGE } from '../src/data/waves.ts';
import { REVIEWED_BY } from '../src/lang/cy.ts';
import { say, setLang, worded } from '../src/lang/say.ts';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const figures = loadFigures();
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
/** --lang cy prints the Welsh, as manual.cy.pdf; --lang long shows what would not fit. With neither, the English, and the Welsh once it is ready. */
const LANG = option('--lang') ?? 'en';
const OUT = option('--out') ?? join(root, 'dist');
if (!['en', 'cy', 'long'].includes(LANG)) throw new Error(`no such language: ${LANG}`);
setLang(LANG);
const file = (name) => (LANG === 'en' ? `${name}.pdf` : `${name}.${LANG}.pdf`);
/** The paragraphs and lists. */
const PROSE = worded('print', {});

// ---------------------------------------------------------------- PDF writer

const FONTS = {
  F1: 'Times-Roman',
  F2: 'Times-Italic',
  F3: 'Times-Bold',
  F4: 'Helvetica-Bold',
  F5: 'Courier',
};

/**
 * Advance widths (thousandths of an em) for the letters, from the standard
 * AFM metrics of the Type 1 fonts, so wrapping and the hand-set circumflex
 * land where they should. Anything not listed falls back to a sensible guess.
 */
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const table = (lower, upper, extra) => {
  const t = {};
  lower.forEach((w, i) => (t[LOWER[i]] = w));
  upper.forEach((w, i) => (t[UPPER[i]] = w));
  Object.assign(t, extra);
  return t;
};
const PUNCT_TIMES = { ' ': 250, '.': 250, ',': 250, ':': 278, ';': 278, '!': 333, '?': 444, '-': 333, '–': 500, '—': 1000, "'": 180, '’': 333, '‘': 333, '“': 444, '”': 444, '(': 333, ')': 333, '/': 278, '&': 778, '·': 250, '×': 564, '^': 469 };
const METRICS = {
  F1: table(
    [444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444],
    [722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611],
    PUNCT_TIMES,
  ),
  F2: table(
    [500, 500, 444, 500, 444, 278, 500, 500, 278, 278, 444, 278, 722, 500, 500, 500, 500, 389, 389, 278, 500, 444, 667, 444, 444, 389],
    [611, 611, 667, 722, 611, 611, 722, 722, 333, 444, 667, 556, 833, 667, 722, 611, 722, 611, 500, 556, 722, 611, 833, 611, 556, 556],
    PUNCT_TIMES,
  ),
  F3: table(
    [500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500, 556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444],
    [722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778, 611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667],
    PUNCT_TIMES,
  ),
  F4: table(
    [556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500],
    [722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611],
    { ' ': 278, '.': 278, ',': 278, ':': 333, ';': 333, '-': 333, '·': 278, '’': 278, '/': 278, '&': 722, '(': 333, ')': 333 },
  ),
};
const bare = (text) => text.normalize('NFD').replace(/\p{M}/gu, '');
function charWidth(ch, font) {
  if (font === 'F5') return 0.6;
  const m = METRICS[font] ?? METRICS.F1;
  const w = m[ch] ?? m[bare(ch)]; // an accent takes no room

  if (w !== undefined) return w / 1000;
  if (/[0-9]/.test(ch)) return font === 'F4' ? 0.556 : 0.5;
  return 0.5;
}
const textWidth = (text, font, size) => [...text].reduce((w, ch) => w + charWidth(ch, font), 0) * size;

/**
 * WinAnsi has no w with an accent, and not every y; each is drawn as the
 * letter plus a separate mark: how large, half its width, and how far up it
 * goes over a small letter and a capital.
 */
const MARKS = {
  '\u0302': { mark: '^', size: 0.8, half: 0.17, small: 0.3, capital: 0.43 },
  '\u0301': { mark: '´', size: 1, half: 0.166, small: 0, capital: 0.2 },
  '\u0300': { mark: '`', size: 1, half: 0.166, small: 0, capital: 0.2 },
  '\u0308': { mark: '¨', size: 1, half: 0.166, small: 0, capital: 0.2 },
};
/** The letter and the mark of one that has to be made by hand; nothing for any other. */
function byHand(ch) {
  const [letter, mark] = ch.codePointAt(0) > 255 ? ch.normalize('NFD') : '';
  return MARKS[mark] ? { letter, ...MARKS[mark] } : undefined;
}
const WINANSI = {
  '—': 0x97,
  '–': 0x96,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '…': 0x85,
  '·': 0xb7,
  '×': 0xd7,
};
function encode(text) {
  const bytes = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    let b;
    if (cp < 128) b = cp;
    else if (WINANSI[ch] !== undefined) b = WINANSI[ch];
    else if (byHand(ch)) b = byHand(ch).letter.charCodeAt(0);
    else if (cp <= 255) b = cp;
    else throw new Error(`the printer has no “${ch}”, in “${text}”`);
    if (b === 0x28 || b === 0x29 || b === 0x5c) bytes.push(0x5c);
    bytes.push(b);
  }
  return Buffer.from(bytes);
}

/** For the title of the file, where there is no setting a hat by hand. */
const ascii = (text) => text.normalize('NFD').replace(/[^\x20-\x7e]|[()\\]/g, '');

const rgb = (c) => c.map((v) => v.toFixed(3)).join(' ');

class Doc {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pages = []; // each: array of content Buffers
    this.cur = null;
  }
  newPage() {
    this.cur = [];
    this.pages.push(this.cur);
    return this.pages.length;
  }
  get pageNumber() {
    return this.pages.length;
  }
  op(s) {
    this.cur.push(Buffer.isBuffer(s) ? s : Buffer.from(s, 'latin1'));
  }
  /** Draw one line of text at baseline (x, y). Sets by hand the accents the printer has not got. */
  text(x, y, str, font = 'F1', size = 10.5, color = [0.17, 0.13, 0.09]) {
    this.op(`BT /${font} ${size} Tf ${rgb(color)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (`);
    this.op(encode(str));
    this.op(') Tj ET\n');
    let dx = 0;
    for (const ch of str) {
      const w = charWidth(ch, font) * size;
      const made = byHand(ch);
      if (made) {
        const up = made.letter === made.letter.toUpperCase() ? made.capital : made.small;
        this.op(`BT /${font} ${size * made.size} Tf ${rgb(color)} rg 1 0 0 1 ${(x + dx + w / 2 - size * made.size * made.half).toFixed(2)} ${(y + size * up).toFixed(2)} Tm (`);
        this.op(encode(made.mark));
        this.op(') Tj ET\n');
      }
      dx += w;
    }
  }
  /** Text rotated 180 degrees, ending at (x, y). */
  textUpsideDown(x, y, str, font, size, color) {
    this.op(`q -1 0 0 -1 ${x.toFixed(2)} ${y.toFixed(2)} cm\n`);
    this.text(0, 0, str, font, size, color);
    this.op('Q\n');
  }
  rect(x, y, w, h, color) {
    this.op(`${rgb(color)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f\n`);
  }
  line(x1, y1, x2, y2, color = [0.4, 0.3, 0.2], width = 0.6) {
    this.op(`${rgb(color)} RG ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\n`);
  }
  /** Word-wrap `str` to `maxWidth`; returns the lines. */
  wrap(str, font, size, maxWidth) {
    const lines = [];
    for (const para of str.split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const candidate = line ? `${line} ${word}` : word;
        if (textWidth(candidate, font, size) <= maxWidth || !line) line = candidate;
        else {
          lines.push(line);
          line = word;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  /** Draw a wrapped paragraph with its first baseline at y; returns the y below it. */
  paragraph(x, y, str, { font = 'F1', size = 10.5, width, leading = size * 1.32, color, indent = 0 } = {}) {
    for (const line of this.wrap(str, font, size, width - indent)) {
      this.text(x + indent, y, line, font, size, color);
      y -= leading;
    }
    return y;
  }
  /** Nothing may be off the foot of the paper, where nobody would see it had gone. */
  check() {
    this.pages.forEach((page, i) => {
      for (const [, y] of Buffer.concat(page).toString('latin1').matchAll(/1 0 0 1 [\d.-]+ ([\d.-]+) Tm/g)) {
        if (Number(y) < 0) throw new Error(`page ${i + 1} runs off the foot of the paper`);
      }
    });
  }
  toBuffer() {
    const objects = [];
    const add = (body) => {
      objects.push(body);
      return objects.length;
    };
    const fontIds = {};
    for (const [key, name] of Object.entries(FONTS)) {
      fontIds[key] = add(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`);
    }
    const contentIds = this.pages.map((page) => {
      const data = deflateSync(Buffer.concat(page));
      return add(
        Buffer.concat([
          Buffer.from(`<< /Length ${data.length} /Filter /FlateDecode >>\nstream\n`, 'latin1'),
          data,
          Buffer.from('\nendstream', 'latin1'),
        ]),
      );
    });
    const resources = `<< /Font << ${Object.entries(fontIds)
      .map(([k, id]) => `/${k} ${id} 0 R`)
      .join(' ')} >> >>`;
    const pagesId = objects.length + this.pages.length + 1;
    const pageIds = this.pages.map((_, i) =>
      add(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${this.width} ${this.height}] /Resources ${resources} /Contents ${contentIds[i]} 0 R >>`,
      ),
    );
    const pagesIdReal = add(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);
    if (pagesIdReal !== pagesId) throw new Error('pages object index mismatch');
    const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    const infoId = add(`<< /Title (${ascii(say('print.pdfTitle'))}) /Producer (scripts/build-manual.mjs) /Creator (${ascii(say('title.game'))}) >>`);
    const parts = [Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1')];
    const offsets = [];
    let length = parts[0].length;
    objects.forEach((body, i) => {
      offsets.push(length);
      const head = Buffer.from(`${i + 1} 0 obj\n`, 'latin1');
      const tail = Buffer.from('\nendobj\n', 'latin1');
      const b = Buffer.isBuffer(body) ? body : Buffer.from(body, 'latin1');
      parts.push(head, b, tail);
      length += head.length + b.length + tail.length;
    });
    const xref = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
    for (const off of offsets) xref.push(`${String(off).padStart(10, '0')} 00000 n \n`);
    parts.push(Buffer.from(xref.join(''), 'latin1'));
    parts.push(
      Buffer.from(
        `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${length}\n%%EOF\n`,
        'latin1',
      ),
    );
    return Buffer.concat(parts);
  }
}

// ---------------------------------------------------------------- the manual

const A5 = { w: 419.53, h: 595.28 };
const M = 40; // margin
const INK = [0.17, 0.13, 0.09];
const SOFT = [0.42, 0.33, 0.24];
const RULE = [0.45, 0.35, 0.22];

const doc = new Doc(A5.w, A5.h);
const sections = []; // { title, page }

function header(title) {
  const y = A5.h - M + 8;
  doc.text(M, y, say('print.running'), 'F4', 6.5, SOFT);
  const right = title.toUpperCase();
  doc.text(A5.w - M - textWidth(right, 'F4', 6.5), y, right, 'F4', 6.5, SOFT);
  doc.line(M, y - 5, A5.w - M, y - 5, RULE, 0.5);
}
function footer() {
  const n = String(doc.pageNumber);
  doc.text(A5.w / 2 - textWidth(n, 'F1', 9) / 2, M - 14, n, 'F1', 9, SOFT);
}
let running;
function page(title) {
  running = title;
  doc.newPage();
  header(title);
  footer();
  return A5.h - M - 22;
}
/**
 * Draw something that must not be split: `draw` takes the height to start at
 * and gives the height it ended at. If that is off the foot of the page it is
 * taken back and drawn again at the top of the next, so a language longer than
 * the English runs to more pages, not off the paper.
 */
function keep(y, draw, foot = M - 4) {
  const before = doc.cur.length;
  const end = draw(y);
  if (end >= foot) return end;
  doc.cur.length = before;
  return draw(page(running));
}
/** The largest size, up to the one asked for, at which a line fits. */
const snug = (text, font, size, width) => Math.min(size, (size * width) / Math.max(1, textWidth(text, font, size)));
/** A cell of a table, made smaller if it would run into the next. */
const cell = (d, x, y, text, font, size, width, color) => d.text(x, y, text, font, snug(text, font, size, width), color);
/** A list of notes, each with its point. */
function notes(y, list, size, leading, gap) {
  for (const n of list) {
    y = keep(y, (y) => {
      doc.text(M + 4, y - 10, '·', 'F3', 11, INK);
      return doc.paragraph(M + 14, y - 10, n, { size, width: A5.w - 2 * M - 14, leading }) + gap;
    });
  }
  return y;
}
function heading(y, text, size = 20) {
  doc.text(M, y - size, text, 'F3', snug(text, 'F3', size, A5.w - 2 * M), INK);
  return y - size - 20;
}
function sub(y, text) {
  doc.text(M, y - 11, text.toUpperCase(), 'F4', 8, SOFT);
  return y - 26;
}
function body(y, text, opts = {}) {
  return doc.paragraph(M, y, text, { width: A5.w - 2 * M, ...opts });
}

/** A beast portrait from the pixel figures (outlined), px points per logical pixel. */
function portrait(kind, x, y, px) {
  const h = figures.height * px;
  doc.rect(x - 4, y - 4, figures.width * px + 8, h + 8, [0.93, 0.89, 0.8]);
  for (const [rx, ry, rw, rh, hex] of figureRuns(figures, kind)) {
    const col = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    doc.rect(x + rx * px, y + h - (ry + rh) * px, rw * px, rh * px, col);
  }
}



/** Every tool and its key, in the order they are explained. */
const CONTROLS = [['hand', 'G'], ['dig', 'D'], ['lair', 'L'], ['hatchery', 'H'], ['treasury', 'T'], ['pool', 'P'], ['sparring', 'A'], ['cells', 'X'], ['cauldron', 'V'], ['pit', 'I'], ['boulder', 'B'], ['snare', 'S'], ['bell', 'K'], ['hoard', 'O'], ['doors', 'J U'], ['horn', 'N'], ['words', 'QWEF'], ['call', 'Y'], ['pause', 'Space'], ['speed', '1 2 3'], ['restart', 'R'], ['sound', '—']].map(([id, key]) => ({ id, key, tool: say(`print.controls.${id}.name`), text: say(`print.controls.${id}.text`) }));

/** The card gives the rooms, the engines and the clock a line each; it lists the first two beside this. */
const some = (ids) => CONTROLS.filter(({ id }) => ids.includes(id));
const ROOM_TOOLS = some(['lair', 'hatchery', 'treasury', 'pool', 'sparring', 'cells', 'cauldron']);
const ENGINE_TOOLS = some(['pit', 'boulder', 'snare', 'bell', 'hoard']);
const together = (id, tools) => ({ id, key: tools.map(({ key }) => key).join(''), tool: say(`print.card.${id}.name`), text: say(`print.card.${id}.text`, { tools: tools.map(({ tool }) => tool).join(', ') }) });
const CARD_CONTROLS = CONTROLS.flatMap((row) => {
  if (row === ROOM_TOOLS[0]) return [together('rooms', ROOM_TOOLS)];
  if (row === ENGINE_TOOLS[0]) return [together('engines', ENGINE_TOOLS)];
  if (row.id === 'pause') return [{ id: 'time', key: '—', tool: say('print.card.time.name'), text: say('print.card.time.text') }];
  return [...ROOM_TOOLS, ...ENGINE_TOOLS].includes(row) || ['call', 'speed', 'restart', 'sound'].includes(row.id) ? [] : [row];
});

const ARRIVALS = [
  [BESTIARY.coblyn.name, say('print.coblyn')],
  ...GUESTS.map((k) => [BESTIARY[k].name, TERMS[k].text]),
  [BESTIARY.teg.name, say('print.teg')],
];
/** The same for the card, where there is a line for each. */
const cardTerms = ({ rooms, gold, comesFor, many, tiles, only, beds }) => {
  const name = (key) => ROOMS.find((r) => r.key === key).name;
  const needs = [...Object.entries(rooms).map(([k, n]) => say('print.card.needs', { room: name(k), n })), ...(gold ? [say('print.card.gold', { gold })] : [])].join(', ');
  return only ? say('print.card.only', { needs, beds }) : say('print.card.many', { needs, n: many, tiles, room: name(comesFor) });
};
const CARD_ARRIVALS = [ARRIVALS[0], ...GUESTS.map((k) => [BESTIARY[k].name, cardTerms(TERMS[k])]), [BESTIARY.teg.name, say('print.card.teg')]];

// ---- cover
doc.newPage();
doc.rect(0, 0, A5.w, A5.h, [0.06, 0.04, 0.09]);
doc.rect(M - 8, M - 8, A5.w - 2 * M + 16, A5.h - 2 * M + 16, [0.93, 0.87, 0.74]);
doc.rect(M + 2, M + 2, A5.w - 2 * M - 4, A5.h - 2 * M - 4, [0.9, 0.84, 0.69]);
doc.line(M + 10, A5.h - M - 10, A5.w - M - 10, A5.h - M - 10, RULE, 1);
doc.line(M + 10, M + 10, A5.w - M - 10, M + 10, RULE, 1);
{
  let y = A5.h - 120;
  doc.text(M + 14, y, say('print.cover.one'), 'F3', 44, INK);
  y -= 44;
  doc.text(M + 14, y, say('print.cover.two'), 'F3', 44, INK);
  y -= 26;
  doc.text(M + 14, y, say('print.cover.manual'), 'F4', 12, SOFT);
  portrait('cwn', A5.w / 2 - 64, y - 170, 8);
  y -= 200;
  doc.paragraph(M + 14, y, say('print.cover.strap'), { font: 'F2', size: 11, width: A5.w - 2 * M - 28, color: INK });
  doc.text(M + 14, M + 26, say('print.cover.foot'), 'F4', 7, SOFT);
}

// ---- a word from the steward
let contentsPage;
let contentsY;
{
  let y = page(say('print.sections.intro'));
  sections.push({ title: say('print.sections.intro'), page: doc.pageNumber });
  y = heading(y, say('print.headings.intro'));
  for (const p of PROSE.intro) y = body(y, p, { size: 11 }) - 6;
  y -= 10;
  y = sub(y, say('print.sections.contents'));
  contentsPage = doc.pageNumber;
  contentsY = y;
}

// ---- controls
{
  let y = page(say('print.sections.controls'));
  sections.push({ title: say('print.sections.controls'), page: doc.pageNumber });
  y = heading(y, say('print.sections.controls'));
  y =
    body(y, say('print.controlsNote'), {
      font: 'F2',
      size: 10,
    }) - 8;
  for (const { tool, key, text } of CONTROLS) {
    y = keep(y, (y) => {
      doc.text(M, y - 10, tool, 'F3', 10.5, INK);
      doc.text(M + 70, y - 10, key, 'F5', 9.5, SOFT);
      return doc.paragraph(M + 110, y - 10, text, { size: 9.5, width: A5.w - 2 * M - 110, leading: 11 }) + 7.5;
    });
  }
}

// ---- who arrives
{
  let y = page(say('print.sections.arrives'));
  sections.push({ title: say('print.sections.arrivesWhen'), page: doc.pageNumber });
  y = heading(y, say('print.headings.arrives'));
  y = body(y, say('print.arrivalNote'), { font: 'F2', size: 10 }) - 10;
  for (const [who, rule] of ARRIVALS) {
    y = keep(y, (y) => {
      doc.text(M, y - 11, who, 'F3', 11, INK);
      return doc.paragraph(M, y - 23, rule, { size: 9.5, width: A5.w - 2 * M, leading: 11.5 }) + 1;
    });
  }
  y -= 4;
  y = keep(y, (y) => body(sub(y, say('print.beds')), say('beds'), { size: 10, leading: 12.5 }) - 4);
  keep(y, (y) => body(sub(y, say('print.wages')), `${say('print.wagesText')} ${say('crowd')}`, { size: 10.5 }));
}

// ---- rooms
{
  let y = page(say('print.sections.rooms'));
  sections.push({ title: say('print.sections.rooms'), page: doc.pageNumber });
  y = heading(y, say('print.sections.rooms'));
  y =
    body(
      y,
      say('print.roomsNote'),
      { font: 'F2', size: 10 },
    ) - 10;
  for (const room of ROOMS.filter((r) => !isPagedRoom(r.key))) {
    y = keep(y, (y) => {
      doc.text(M, y - 12, room.name, 'F3', 13, INK);
      doc.text(M + textWidth(room.name, 'F3', 13) + 8, y - 12, say('print.aTile', { gold: room.cost }), 'F5', 9.5, SOFT);
      return doc.paragraph(M, y - 24, `${room.text} ${room.large}`, { size: 9.5, width: A5.w - 2 * M, leading: 11.5 }) + 4;
    });
  }
  y -= 2;
  y = sub(y, say('print.trades'));
  for (const k of Object.keys(TRADES)) {
    y = keep(y, (y) => {
      doc.text(M, y - 10, say('manual.price', { what: TRADES[k].label, gold: TRADES[k].cost }), 'F3', 10, INK);
      return doc.paragraph(M, y - 22, TRADES[k].text, { size: 9.5, width: A5.w - 2 * M }) - 4;
    });
  }
}

// ---- the cells
{
  const room = ROOMS.find((r) => r.key === 'cells');
  let y = page(say('print.sections.cells'));
  sections.push({ title: say('print.sections.cells'), page: doc.pageNumber });
  y = heading(y, say('print.sections.cells'));
  y = body(y, `${room.text} ${say('print.aTile', { gold: room.cost })}. ${room.large}`, { font: 'F2', size: 10 }) - 10;
  y = body(y, ROOM_PAGES.cells.flavour, { size: 10.5 }) - 10;
  for (const k of PLAN_ORDER) {
    y = keep(y, (y) => {
      doc.text(M, y - 12, PLANS[k].label, 'F3', 13, INK);
      doc.text(M + textWidth(PLANS[k].label, 'F3', 13) + 8, y - 12, say('print.seconds', { n: PLANS[k].seconds }), 'F5', 9.5, SOFT);
      return doc.paragraph(M, y - 26, PLANS[k].text, { size: 10.5, width: A5.w - 2 * M }) - 4;
    });
  }
  keep(y - 4, (y) => {
    y = sub(y, say('print.ransoms'));
    Object.entries(RANSOM).forEach(([k, gold], i) => {
      const x = M + (i % 2) * 165;
      doc.text(x, y - 12, BESTIARY[k].name, 'F1', snug(BESTIARY[k].name, 'F1', 10.5, 101), INK);
      doc.text(x + 105, y - 12, say('print.gold', { n: gold }), 'F5', 9.5, SOFT);
      if (i % 2) y -= 15;
    });
    return body(y - 10, say('print.stubborn'), { size: 10 });
  });
}

// ---- the cauldron
{
  const e = ROOM_PAGES.cauldron;
  let y = page(say('print.sections.cauldron'));
  sections.push({ title: say('print.sections.cauldron'), page: doc.pageNumber });
  y = heading(y, e.name);
  y = body(y, e.gloss, { font: 'F2', size: 10 }) - 8;
  y = body(y, e.flavour, { size: 10.5 }) - 6;
  doc.text(M, y - 9, e.figures.map(([a, b]) => `${a} ${b}`.toUpperCase()).join('  ·  '), 'F4', 7, SOFT);
  y -= 18;
  y = notes(y, e.notes, 10, 12, 3);
  keep(y - 12, (y) => body(sub(y, say('print.story')), e.source, { font: 'F2', size: 10 }));
}

// ---- bestiary pages
const STAT_LABEL = { hp: 'vigour', attack: 'blow', speed: 'pace', wage: 'wage', appetite: 'appetite', allegiance: 'allegiance' };
const beastPages = {};
function beastPage(kind, sectionTitle) {
  const e = BESTIARY[kind];
  let y = page(sectionTitle);
  beastPages[kind] = doc.pageNumber;
  portrait(kind, M, y - 100, 6);
  doc.text(M + 110, y - 22, e.name, 'F3', snug(e.name, 'F3', 20, A5.w - 2 * M - 110), INK);
  doc.paragraph(M + 110, y - 42, e.gloss, { font: 'F2', size: 11, width: A5.w - 2 * M - 110, color: SOFT });
  y -= 118;
  y = body(y, e.flavour, { size: 10.5 }) - 8;
  doc.line(M, y, A5.w - M, y, RULE, 0.5);
  y -= 4;
  const st = e.stats;
  const rows = [
    ['hp', String(st.hp)],
    ['attack', String(st.attack)],
    ['speed', st.speed.toFixed(1)],
    ['wage', st.wage === 0 ? '—' : say('units.gold', { n: st.wage })],
    ['appetite', say(`manual.appetites.${st.appetite}`)],
    ['allegiance', say(`print.allegiances.${st.allegiance}`)],
  ];
  rows.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = M + col * ((A5.w - 2 * M) / 2);
    const yy = y - 12 - row * 15;
    doc.text(x, yy, say(`manual.${STAT_LABEL[k]}`).toUpperCase(), 'F4', 7, SOFT);
    doc.text(x + 70, yy, v, 'F5', 10, INK);
  });
  y -= 12 + 3 * 15;
  doc.line(M, y, A5.w - M, y, RULE, 0.5);
  y -= 6;
  y = sub(y, say('manual.notes'));
  y = notes(y, e.notes, 10, 12.5, e.source ? 6 : -2);
  if (e.source) {
    const story = (y) => doc.paragraph(M, sub(y, say('print.story')), e.source, { font: 'F2', size: 9, width: A5.w - 2 * M, leading: 11, color: SOFT });
    keep(y - 2, story, M + 26); // clear of the footnote
  }
  doc.paragraph(M, M + 18, say('footnote'), { font: 'F2', size: 7.5, width: A5.w - 2 * M, leading: 9, color: SOFT });
}
const denizens = BESTIARY_ORDER.filter((k) => BESTIARY[k].stats.allegiance !== 'mortal');
const mortals = BESTIARY_ORDER.filter((k) => BESTIARY[k].stats.allegiance === 'mortal');
sections.push({ title: say('manual.denizens'), page: doc.pageNumber + 1 });
for (const k of denizens) beastPage(k, say('manual.denizens'));
sections.push({ title: say('manual.mortals'), page: doc.pageNumber + 1 });
for (const k of mortals) beastPage(k, say('manual.mortals'));

// ---- engines of the hall
sections.push({ title: say('manual.engines'), page: doc.pageNumber + 1 });
{
  let y = page(say('manual.engines'));
  y = heading(y, say('manual.engines'));
  y =
    body(
      y,
      say('print.enginesNote', { n: Math.round((EXPOSED - 1) * 100) }),
      { font: 'F2', size: 10 },
    ) - 6;
  for (const k of ENGINE_ORDER) {
    const e = ENGINES[k];
    if (y < 170) y = page(say('manual.engines'));
    y = keep(y, (y) => {
      doc.text(M, y - 14, e.name, 'F3', 15, INK);
      doc.paragraph(M, y - 28, e.gloss, { font: 'F2', size: 10, width: A5.w - 2 * M, color: SOFT });
      y = body(y - 42, e.flavour, { size: 10 }) - 2;
      const st = e.stats;
      const figures = [say('print.gold', { n: st.cost }), say('print.reset', { n: st.reset }), say('print.labour', { n: st.build }), ...e.figures.map(([a, b]) => `${a} ${b}`)];
      doc.text(M, y - 9, figures.join('  ·  ').toUpperCase(), 'F4', 7, SOFT);
      return y - 14;
    });
    y = notes(y, e.notes, 9.5, 11.5, -1);
    y -= 10;
  }
  if (y < 330) y = page(say('manual.engines'));
  y = heading(y, say('print.doors'), 16);
  y = body(y, say('print.doorsNote'), { font: 'F2', size: 10 }) - 6;
  for (const k of DOOR_ORDER) {
    const d = DOORS[k];
    if (y < 170) y = page(say('manual.engines'));
    y = keep(y, (y) => {
      doc.text(M, y - 14, d.name, 'F3', 15, INK);
      doc.paragraph(M, y - 28, d.gloss, { font: 'F2', size: 10, width: A5.w - 2 * M, color: SOFT });
      y = body(y - 42, d.flavour, { size: 10 }) - 2;
      doc.text(M, y - 9, [say('print.gold', { n: d.stats.cost }), say('print.labour', { n: d.stats.build }), say('print.strength', { n: d.stats.hp })].join('  ·  ').toUpperCase(), 'F4', 7, SOFT);
      return y - 14;
    });
    y = notes(y, d.notes, 9.5, 11.5, -1);
    y -= 10;
  }
}

// ---- veterans
sections.push({ title: say('print.sections.veterans'), page: doc.pageNumber + 1 });
{
  let y = page(say('print.sections.veterans'));
  y = heading(y, say('print.sections.veterans'));
  y =
    body(
      y,
      say('print.veteransNote', { n: FOLLOWERS }),
      { font: 'F2', size: 10 },
    ) - 10;
  RANKS.forEach((r, i) => {
    cell(doc, M, y - 12, r.name, 'F3', 12, 84, INK);
    doc.text(M + 90, y - 12, say('print.pips', { n: i }), 'F5', 9.5, SOFT);
    doc.text(M + 150, y - 12, i === 0 ? say('print.newcome') : say('print.rank', { vigour: Math.round((r.vigour - 1) * 100), blow: Math.round((r.blow - 1) * 100), xp: r.xp }), 'F1', 10, INK);
    y -= 18;
  });
  y -= 14;
  y = sub(y, say('print.learns', { rank: RANKS[TRAIT_RANK].name }));
  for (const [k, text] of Object.entries(TRAITS)) {
    y = keep(y, (y) => {
      doc.text(M, y - 12, BESTIARY[k].name, 'F3', 11, INK);
      return doc.paragraph(M + 90, y - 12, text, { size: 10, width: A5.w - 2 * M - 90, leading: 12 }) - 4;
    });
  }
  y -= 8;
  keep(y, (y) => body(
    sub(y, say('print.experience')),
    say('print.experienceText', { wave: XP.wave, bout: SPARRING.xp, cost: SPARRING.cost, rank: RANKS[SPARRING.upTo].name, reserve: SPARRING.reserve }),
    { size: 10.5 },
  ));
}

// ---- the steward's means
sections.push({ title: say('print.means'), page: doc.pageNumber + 1 });
{
  let y = page(say('print.means'));
  y = heading(y, say('print.means'));
  y =
    body(
      y,
      say('print.meansNote', { n: Math.round(AWEN.battle / AWEN.rest), cap: AWEN.cap }),
      { font: 'F2', size: 10 },
    ) - 6;
  for (const k of MEANS_ORDER) {
    const e = MEANS[k];
    if (y < 215) y = page(say('print.means'));
    y = keep(y, (y) => {
      doc.text(M, y - 14, e.name, 'F3', 15, INK);
      doc.paragraph(M, y - 28, e.gloss, { font: 'F2', size: 10, width: A5.w - 2 * M, color: SOFT });
      y = body(y - 42, e.flavour, { size: 10 }) - 2;
      doc.text(M, y - 9, e.figures.map(([a, b]) => `${a} ${b}`.toUpperCase()).join('  ·  '), 'F4', 7, SOFT);
      return y - 14;
    });
    y = notes(y, e.notes, 9.5, 11.5, 5);
    y -= 14;
  }
}

// ---- waves
function composition(w, short = false) {
  const counts = {};
  for (const h of w.heroes) counts[h] = (counts[h] ?? 0) + 1;
  return Object.entries(counts)
    .map(([k, n]) => `${n}× ${short ? say(`print.short.${k}`) : BESTIARY[k].name}`)
    .join(', ');
}
sections.push({ title: say('print.sections.waves'), page: doc.pageNumber + 1 });
{
  let y = page(say('print.sections.waves'));
  y = heading(y, say('print.sections.waves'));
  y =
    body(y, say('print.wavesNote'), {
      font: 'F2',
      size: 10,
    }) - 8;
  for (const sched of [CAIRN, SIEGE]) {
    y = sub(y, say(`schedules.${sched.name}`));
    doc.text(M, y - 9, say('print.table.wave'), 'F4', 7, SOFT);
    doc.text(M + 40, y - 9, say('print.table.at'), 'F4', 7, SOFT);
    doc.text(M + 75, y - 9, say('print.table.gate'), 'F4', 7, SOFT);
    doc.text(M + 110, y - 9, say('print.table.who'), 'F4', 7, SOFT);
    y -= 12;
    sched.waves.forEach((w, i) => {
      y = keep(y, (y) => {
        doc.text(M, y - 10, String(i + 1), 'F5', 9.5, INK);
        doc.text(M + 40, y - 10, say('units.seconds', { n: w.at }), 'F5', 9.5, INK);
        cell(doc, M + 75, y - 10, say(`print.gates.${w.gate}`), 'F5', 9.5, 32, INK);
        return doc.paragraph(M + 110, y - 10, composition(w), { size: 9.5, width: A5.w - 2 * M - 110, leading: 11.5 }) - 1;
      });
    });
    y -= 8;
  }
  y = keep(y, (y) => {
    y = sub(y, say('print.roles'));
    for (const [k, role] of Object.entries(HERO_ROLES)) {
      doc.text(M, y - 10, BESTIARY[k].name, 'F3', 9.5, INK);
      y = doc.paragraph(M + 110, y - 10, role, { size: 9.5, width: A5.w - 2 * M - 110, leading: 11.5 }) - 1;
    }
    return y;
  });
}

// ---- notes
sections.push({ title: say('print.sections.notes'), page: doc.pageNumber + 1 });
{
  /** One page, or as many as make the book a whole number of folded sheets, with one more to come. */
  do {
    let y = page(say('print.sections.notes'));
    y = heading(y, say('print.sections.notes'));
    y =
      body(y, say('print.notesNote'), {
        font: 'F2',
        size: 10,
      }) - 10;
    while (y > M + 30) {
      doc.line(M, y, A5.w - M, y, [0.6, 0.5, 0.38], 0.4);
      y -= 18;
    }
  } while ((doc.pageNumber + 1) % 4);
}

// ---- the question, and the colophon
sections.push({ title: say('print.sections.question'), page: doc.pageNumber + 1 });
{
  // Computed from the Afanc page as actually laid out above: page number and the third word of its first paragraph.
  const askKind = 'afanc';
  const askPage = beastPages[askKind];
  const words = BESTIARY[askKind].flavour.split(/\s+/).map((w) => w.replace(/[^\p{L}\d_'-]/gu, ''));
  // The first substantial word after the opening two, so the answer is not "a".
  let askIndex = words.findIndex((w, i) => i >= 2 && w.length >= 5);
  if (askIndex < 0) askIndex = 2;
  const answer = words[askIndex];
  let y = page(say('print.sections.colophon'));
  y = heading(y, say('print.headings.question'));
  y =
    body(
      y,
      say('print.question', { nth: PROSE.ordinals[askIndex] ?? askIndex + 1, page: askPage }),
      { size: 11 },
    ) - 6;
  y = body(y, say('print.writeIt'), { font: 'F2', size: 10 }) - 20;
  doc.line(M, y, A5.w - M, y, RULE, 0.6);
  y -= 50;
  y = sub(y, say('print.sections.colophon'));
  y =
    body(
      y,
      say('print.colophon'),
      { size: 9.5 },
    ) - 6;
  body(
    y,
    say('print.madeBy'),
    { size: 9.5 },
  );
  doc.textUpsideDown(A5.w - M, M + 40, say('print.answer', { word: answer }), 'F2', 8, SOFT);
}

// ---- contents, now that every page number is known
{
  const saved = doc.cur;
  doc.cur = doc.pages[contentsPage - 1];
  let y = contentsY;
  for (const s of sections) {
    doc.text(M, y - 10, s.title, 'F1', 10, INK);
    const n = String(s.page);
    doc.text(A5.w - M - textWidth(n, 'F5', 10), y - 10, n, 'F5', 10, INK);
    y -= 13;
  }
  doc.cur = saved;
}

mkdirSync(OUT, { recursive: true });
doc.check();
writeFileSync(join(OUT, file('manual')), doc.toBuffer());
console.log(`wrote dist/${file('manual')} (${doc.pageNumber} pages)`);

// ---------------------------------------------------------------- reference card

const card = new Doc(A5.h, A5.w);
card.newPage();
{
  const W = A5.h;
  const H = A5.w;
  card.rect(0, 0, W, H, [0.93, 0.88, 0.76]);
  card.rect(10, 10, W - 20, H - 20, [0.96, 0.92, 0.82]);
  card.text(20, H - 30, say('title.game').toUpperCase(), 'F3', 18, INK);
  card.text(20 + textWidth(say('title.game').toUpperCase(), 'F3', 18) + 10, H - 30, say('print.card.strap'), 'F2', 9, SOFT);
  card.line(20, H - 38, W - 20, H - 38, RULE, 0.8);
  const colW = (W - 40) / 3;
  const cols = [20, 20 + colW, 20 + colW * 2];
  const top = H - 52;
  const FOOT = 22; // the last line of the card is below this
  /** Draw a column; if it is too long, draw it again a little smaller until it is not. */
  const column = (i, draw) => {
    const before = card.cur.length;
    for (let k = 1; ; k -= 0.04) {
      card.cur.length = before;
      if (k < 1) card.op(`q ${k.toFixed(2)} 0 0 ${k.toFixed(2)} ${(cols[i] * (1 - k)).toFixed(2)} ${(top * (1 - k)).toFixed(2)} cm\n`);
      const end = draw(cols[i], top, colW / k);
      if (k < 1) card.op('Q\n');
      if (top - (top - end) * k >= FOOT) return;
      if (k < 0.7) throw new Error(`column ${i + 1} of the card is too long to be read`);
    }
  };
  // tools, the steward's means
  column(0, (x, y, w) => {
    card.text(x, y, say('print.card.tools'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const { tool, key, text } of CARD_CONTROLS) {
      card.text(x, y, key, 'F5', key.length > 6 ? 6.8 : 8, INK);
      card.text(x + 34, y, tool, 'F3', 8, INK);
      const short = `${text.split('.')[0]}.`;
      y = card.paragraph(x + 34, y - 9, short, { size: 6.8, width: w - 44, leading: 8 }) - 1;
    }
    y -= 6;
    card.text(x, y, say('print.card.means'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const k of MEANS_ORDER) {
      cell(card, x, y, k === 'hand' ? say('print.card.free') : k === 'horn' ? say('units.gold', { n: HORN.cost }) : say('print.card.awen', { n: WORD_STATS[k].cost }), 'F5', 8, 30, INK);
      card.text(x + 34, y, MEANS[k].label, 'F3', 8, INK);
      y = card.paragraph(x + 34, y - 9, MEANS[k].short, { size: 6.8, width: w - 44, leading: 8 }) - 2;
    }
    return y;
  });
  // rooms, engines
  column(1, (x, y, w) => {
    card.text(x, y, say('print.card.roomsTitle'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const r of ROOMS) {
      cell(card, x, y, say('units.gold', { n: r.cost }), 'F5', 8, 30, INK);
      card.text(x + 34, y, r.name, 'F3', 8, INK);
      y -= 11;
    }
    y =
      card.paragraph(
        x,
        y,
        say('print.card.roomsNote'),
        { size: 6.8, width: w - 12, leading: 8 },
      ) - 8;
    card.text(x, y, say('print.card.enginesTitle'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const k of ENGINE_ORDER) {
      const e = ENGINES[k];
      cell(card, x, y, say('units.gold', { n: e.stats.cost }), 'F5', 8, 30, INK);
      card.text(x + 34, y, e.name, 'F3', 8, INK);
      y -= 9;
      y = card.paragraph(x + 34, y, say('print.card.engine', { short: e.short, gold: e.stats.reset }), { size: 6.8, width: w - 44, leading: 8 }) - 2;
    }
    y -= 6;
    card.text(x, y, say('print.card.doors'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const k of DOOR_ORDER) {
      const d = DOORS[k];
      cell(card, x, y, say('units.gold', { n: d.stats.cost }), 'F5', 8, 30, INK);
      card.text(x + 34, y, d.name, 'F3', 8, INK);
      y = card.paragraph(x + 34, y - 9, d.short, { size: 6.8, width: w - 44, leading: 8 }) - 2;
    }
    return y;
  });
  // arrivals, waves, trades
  column(2, (x, y, w) => {
    card.text(x, y, say('print.card.arrives'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const [who, rule] of CARD_ARRIVALS) {
      card.text(x, y, who, 'F3', 8, INK);
      y = card.paragraph(x, y - 9, rule, { size: 6.8, width: w - 12, leading: 8 }) - 1;
    }
    y =
      card.paragraph(x, y - 2, say('print.card.arrivesNote'), {
        size: 6.8,
        width: w - 12,
        leading: 8,
        font: 'F2',
      }) - 8;
    card.text(x, y, say('print.card.waves'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const sched of [CAIRN, SIEGE]) {
      card.text(x, y, say(`schedules.${sched.name}`), 'F3', 8, INK);
      y -= 9;
      for (const wave of sched.waves) {
        y = card.paragraph(x, y, say('print.card.wave', { n: wave.at, who: composition(wave, true) }), { size: 6.8, width: w - 12, leading: 8 }) - 1;
      }
      y -= 4;
    }
    y -= 4;
    card.text(x, y, say('print.card.trades'), 'F4', 7.5, SOFT);
    y -= 12;
    for (const k of Object.keys(TRADES)) {
      cell(card, x, y, say('units.gold', { n: TRADES[k].cost }), 'F5', 8, 30, INK);
      y = card.paragraph(x + 34, y, say('print.card.trade', { what: TRADES[k].label, text: TRADES[k].text }), { size: 6.8, width: w - 44, leading: 8 }) - 2;
    }
    return y;
  });
  card.text(
    20,
    18,
    say('print.card.winning'),
    'F2',
    snug(say('print.card.winning'), 'F2', 7, W - 40),
    SOFT,
  );
}
writeFileSync(join(OUT, file('reference-card')), card.toBuffer());
console.log(`wrote dist/${file('reference-card')} (1 page)`);

if (REVIEWED_BY && !option('--lang')) execFileSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), '--lang', 'cy', '--out', OUT], { stdio: 'inherit' });
