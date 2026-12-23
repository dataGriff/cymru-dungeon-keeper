/**
 * The service worker, written with the build: it keeps every file the game
 * needs, so a hall installed to a home screen opens with no network. The
 * cache is named for what is in it, so a new build brings a new cache and
 * the old one is put out when the new worker takes over.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import type { Plugin } from 'vite';

/** Not needed to play. */
const LEAVE = /styleguide|\.svg$|\.map$/;

const worker = (cache: string, files: readonly string[]): string => `const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('annwn-') && k !== CACHE).map((k) => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const home = new URL('./', self.registration.scope).href;
  const isHome = e.request.mode === 'navigate' && [home, home + 'index.html'].includes(e.request.url.split(/[?#]/)[0]);
  e.respondWith(caches.open(CACHE).then((c) => c.match(isHome ? home : e.request, { ignoreSearch: isHome })).then((kept) => kept || fetch(e.request)));
});
`;

export function offline(publicDir: string): Plugin {
  return {
    name: 'annwn-offline',
    apply: 'build',
    generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const built = Object.values(bundle).filter((f) => !LEAVE.test(f.fileName));
      const kept = readdirSync(publicDir).filter((f) => !LEAVE.test(f));
      for (const f of built) hash.update(f.fileName).update(f.type === 'chunk' ? f.code : f.source);
      for (const f of kept) hash.update(f).update(readFileSync(`${publicDir}/${f}`));
      const files = ['./', ...built.map((f) => f.fileName).filter((f) => f !== 'index.html'), ...kept];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker(`annwn-${hash.digest('hex').slice(0, 12)}`, files) });
    },
  };
}
