import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
export default defineConfig({
  base: './',
  define: {__SONAR_VERSION__:JSON.stringify(JSON.parse(readFileSync('package.json','utf8')).version)},
  plugins: [react(), {
    name: 'sonar-offline-shell',
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle), 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
      // index.html is emitted by Vite later in some versions; always include it.
      if (!files.includes('index.html')) files.push('index.html');
      const hash = createHash('sha256').update(files.sort().join('|') + 'B11-v1');
      for (const path of ['index.html','public/manifest.webmanifest','public/icon.svg','public/icon-180.png','public/icon-192.png','public/icon-512.png']) hash.update(readFileSync(path));
      const revision = hash.digest('hex').slice(0,16);
      this.emitFile({ type:'asset', fileName:'sw.js', source:`
const scope = self.registration.scope;
const prefix = 'sonar:' + scope + ':';
const cacheName = prefix + '${revision}';
const paths = ${JSON.stringify(files)};
const urls = paths.map(p => new URL(p, scope).href);
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls))));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate' && (url.href === scope || url.href === new URL('index.html',scope).href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(new URL('index.html',scope).href, {ignoreVary: true})).then(hit => hit || fetch(event.request)));
  } else if (urls.includes(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(url.href, {ignoreVary: true})).then(hit => hit || fetch(event.request)));
  }
});
` });
    }
  }]
});
