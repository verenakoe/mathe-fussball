import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Schreibt einen Service Worker, der alle Dateien des Builds vorab speichert. Danach läuft das Spiel offline. */
function offline(): Plugin {
  let ziel = 'dist';
  return {
    name: 'offline', apply: 'build',
    configResolved(c) { ziel = c.build.outDir; },
    closeBundle() {
      const alle = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? alle(p) : [p]; });
      const dateien = alle(ziel).map((p) => './' + relative(ziel, p).replace(/\\/g, '/')).filter((p) => !p.endsWith('sw.js') && !p.endsWith('.woff'));
      writeFileSync(join(ziel, 'sw.js'), `const CACHE = 'mathe-fussball-${Date.now()}';
const DATEIEN = ${JSON.stringify(['./', ...dateien])};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('mathe-fussball-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || fetch(e.request)));
});
`);
    },
  };
}

/** "datei" baut eine einzige HTML-Datei zum Öffnen ohne Server. */
export default defineConfig(({ mode }) => ({
  base: './',
  publicDir: mode === 'datei' ? false : 'public',
  build: { outDir: mode === 'datei' ? 'dist-datei' : 'dist', target: 'es2020' },
  plugins: mode === 'datei' ? [viteSingleFile()] : [offline()],
}));
