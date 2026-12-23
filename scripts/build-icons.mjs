#!/usr/bin/env node
/**
 * The icons a phone keeps on its home screen: the Heart, from art/pixels.json,
 * drawn large. No dependencies, as with the sprite sheet.
 *
 *   node scripts/build-icons.mjs      # or: task icons
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { png } from './lib/png.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { palette, rows } = JSON.parse(readFileSync(join(root, 'art/pixels.json'), 'utf8')).maps['gem.heart'];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const NIGHT = '#0b0812';
const GLOW = '#5a1220';

/** The Heart takes up `share` of the icon, in whole pixels. */
function icon(size, share) {
  const rgba = new Uint8Array(size * size * 4);
  const w = Math.max(...rows.map((r) => r.length));
  const px = Math.floor((size * share) / Math.max(w, rows.length));
  const left = Math.floor((size - w * px) / 2);
  const top = Math.floor((size - rows.length * px) / 2);
  const [night, glow] = [hex(NIGHT), hex(GLOW)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const key = rows[Math.floor((y - top) / px)]?.[Math.floor((x - left) / px)];
      // The glow is in steps of the same pixels, so that it is all one drawing.
      const step = (v) => Math.floor(v / px) * px + px / 2 - size / 2;
      const near = Math.max(0, 1 - Math.hypot(step(x), step(y)) / (size * 0.52));
      const back = night.map((n, i) => Math.round(n + (glow[i] - n) * near));
      rgba.set([...(key && palette[key] ? hex(palette[key]) : back), 255], (y * size + x) * 4);
    }
  }
  return png(size, size, rgba);
}

for (const [name, size, share] of [['icon-192', 192, 0.7], ['icon-512', 512, 0.7], ['icon-mask-512', 512, 0.5], ['icon-apple', 180, 0.62]]) {
  writeFileSync(join(root, 'public', `${name}.png`), icon(size, share));
}
console.log('wrote public/icon-*.png');
