import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const hier = fileURLToPath(new URL('.', import.meta.url));
const ziel = join(hier, '../dist/weltenspringer');

/** Eigener Service Worker nur für diesen Pfad. Er lässt den Zwischenspeicher des Fußballspiels in Ruhe. */
function offline(): Plugin {
  return {
    name: 'offline', apply: 'build',
    closeBundle() {
      const alle = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? alle(p) : [p]; });
      const dateien = alle(ziel).map((p) => './' + relative(ziel, p).replace(/\\/g, '/')).filter((p) => !p.endsWith('sw.js') && !p.endsWith('.woff'));
      writeFileSync(join(ziel, 'sw.js'), `const CACHE = 'weltenspringer-${Date.now()}';
const DATEIEN = ${JSON.stringify(['./', ...dateien])};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('weltenspringer-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true, ignoreVary: true })).then((r) => r || fetch(e.request)));
});
`);
    },
  };
}

export default defineConfig(({ mode }) => ({
  root: hier,
  base: './',
  publicDir: mode === 'datei' ? false : 'public',
  build: { outDir: mode === 'datei' ? '../dist-datei/weltenspringer' : ziel, emptyOutDir: true, target: 'es2020', assetsInlineLimit: mode === 'datei' ? (p: string) => p.endsWith('.woff2') : undefined },
  plugins: mode === 'datei' ? [viteSingleFile()] : [offline()],
}));
