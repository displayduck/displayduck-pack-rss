// Run: npx esbuild test/rss-cache.test.mts --bundle --platform=node --format=esm --alias:@displayduck/base=./test/base-shim.ts --outfile=test/.out.mjs && node test/.out.mjs
import assert from 'node:assert';
import { DisplayDuckWidget } from '../src/rss';

const store = new Map<string, string>();
let online = true; let feed = ''; const imageFetches: string[] = [];
const rss = (...items: [string, string][]) => `<rss><channel>${items.map(([t, i]) => `<item><title>${t}</title><media:content url="${i}"/></item>`).join('')}</channel></rss>`;
const make = () => {
  const w = new DisplayDuckWidget() as any;
  Object.assign(w, {
    config: { url: 'https://x/feed', maxItems: 2, refreshInterval: 0 },
    permissions: { has: () => true },
    app: { setLoading: () => {} },
    storage: { get: async (k: string) => store.get(k) ?? null, set: async (k: string, v: string) => { store.set(k, v); }, remove: async () => {} },
    network: {
      fetch: async () => { if (!online) throw new Error('offline'); return feed; },
      fetchAsDataUrl: async (u: string) => { if (!online) throw new Error('offline'); imageFetches.push(u); return `data:${u}`; },
    },
  });
  return w;
};
const settle = () => new Promise((r) => setTimeout(r, 20));
console.error = () => {};

(async () => {
feed = rss(['A', 'https://x/a.png'], ['B', 'https://x/b.png']);
let w = make(); w.onInit(); await settle();
assert.deepEqual(w.entries().map((e: any) => [e.title, e.imageUrl]), [['A', 'data:https://x/a.png'], ['B', 'data:https://x/b.png']]);

online = false; w = make(); w.onInit(); await settle();
assert.deepEqual(w.entries().map((e: any) => [e.title, e.imageUrl]), [['A', 'data:https://x/a.png'], ['B', 'data:https://x/b.png']], 'offline launch shows cache');
assert.equal(w.errorMessage(), null);

online = true; imageFetches.length = 0; feed = rss(['C', 'https://x/c.png'], ['A', 'https://x/a.png']);
w = make(); w.onInit(); await settle();
assert.deepEqual(w.entries().map((e: any) => e.title), ['C', 'A']);
assert.deepEqual(imageFetches, ['https://x/c.png'], 'cached image not downloaded again');
const cache = JSON.parse(store.get('feed-cache')!);
assert.deepEqual(cache.entries.map((e: any) => e.title), ['C', 'A']);
assert.deepEqual(cache.images.map(([u]: string[]) => u).sort(), ['https://x/a.png', 'https://x/c.png'], 'old item B and its image dropped');
console.log('ok');
})();
