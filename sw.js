/* 重装机兵1 重制版 - PWA Service Worker */
const CACHE = 'mm-mobile-v1';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-192-maskable.png', './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png'
];
// 代码与数据（不含音频，音频量大走按需缓存）
const B = 'b/5253a9b3bd/';
const ASSETS = (() => {
  const list = [
    'rot.js','menu-ui.css','m-TRE7HELN.js','index.html',
    'data/prg.bin','data/chr.bin','data/scope.json','data/mapmeta.json',
    'bgm/bgm.json','bgm/fc.json','sfx/sfx.json','foley/foley.json'
  ];
  const mods = ['26CRXDEA','2FF75GH2','4VSROGV3','57ZTZWFX','6D6WZ4KN','6ICEWUP6',
    'A4KOIMHE','AG76Z2ZP','CBF4JL7X','EAMCBLCB','EJSZGLIP','HX2MBQHG','I7PHXZO6',
    'IIMM7LFN','JWJO6NOR','K3UNLVEP','KVOJ7L4A','L4ALIO4G','L6CPGPZI','LWD4KO73',
    'MH5SQONA','NV5PS6JX','PCRKFR5O','QJU565PH','R5FGA56P','RKOGBJY6','RLNRYJND',
    'TDBE46Y4','TRBKIWJC','TUJCNYOM','V7CU4ZAA','VNHOPAWM','WKCQK3UV','XYCB5KHG'];
  return list.concat(mods.map(x => 'x-' + x + '.js')).map(p => './' + B + p);
})();

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    // 逐个加，单个失败不影响整体
    await Promise.all(ASSETS.map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE && k.startsWith('mm-remake-')).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // 忽略统计接口
  if (url.pathname.includes('/api/') || url.pathname.includes('mm-live')) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    // 音频：缓存优先，后台更新
    if (/\.(ogg|m4a|mp3|wav)(\?|$)/i.test(url.pathname)) {
      if (cached) {
        fetch(req).then(r => { if (r.ok) cache.put(req, r.clone()); }).catch(() => {});
        return cached;
      }
      try {
        const r = await fetch(req);
        if (r.ok) cache.put(req, r.clone());
        return r;
      } catch { return cached || Response.error(); }
    }
    // 其它：缓存优先
    if (cached) return cached;
    try {
      const r = await fetch(req);
      if (r.ok && r.type === 'basic') cache.put(req, r.clone());
      return r;
    } catch {
      return cached || (req.mode === 'navigate' ? (await cache.match('./index.html')) || Response.error() : Response.error());
    }
  })());
});
