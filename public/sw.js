// WordYou service worker. Registered by app/pwa.tsx in production builds only.
// Bump VERSION when the caching logic here changes: caches of other versions
// are deleted when the new worker activates.
const VERSION = "v1";
const PAGES = `wordyou-pages-${VERSION}`; // HTML of the 29 pages
const STATIC = `wordyou-static-${VERSION}`; // /_next/static: hashed, never changes
const ASSETS = `wordyou-assets-${VERSION}`; // illustrations, audio, fonts, icons
const OWN = [PAGES, STATIC, ASSETS];
const SHELL = ["/", "/parts", "/levels"];
const BASICS = ["/manifest.webmanifest", "/icon.svg"];
// The /_next/static files the cached pages use, to notice a new deploy.
const DEPLOY = "/__wordyou/static-files";

const isStatic = (path) => path.startsWith("/_next/static/");
const isAsset = (path) =>
  /^\/(illustrations|audio|fonts|icons)\//.test(path) || BASICS.includes(path);
const isPage = (path) => !path.slice(path.lastIndexOf("/")).includes(".");
const pathOf = (url) => {
  const { pathname, search } = new URL(url, location.href);
  return pathname + search;
};

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      await pages.addAll(SHELL);
      const html = await (await pages.match("/")).text();
      const files = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)];
      const statics = await caches.open(STATIC);
      await statics.addAll([...new Set(files.map((m) => m[1].replaceAll("&amp;", "&")))]);
      await (await caches.open(ASSETS)).addAll(BASICS);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("wordyou-") && !OWN.includes(key))
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_vercel/")) return; // analytics
  if (request.mode === "navigate") event.respondWith(page(request));
  else if (isStatic(url.pathname)) event.respondWith(cacheFirst(request));
  else if (isAsset(url.pathname)) event.respondWith(asset(request, event));
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Network first, so pages stay current; the cached copy when offline or after
// 3 s without an answer.
async function page(request) {
  const cache = await caches.open(PAGES);
  const key = new URL(request.url).pathname;
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(key, response.clone());
    return response;
  });
  network.catch(() => {});
  const cached = cache.match(key);
  try {
    return await Promise.race([
      network,
      wait(3000).then(async () => (await cached) ?? network),
    ]);
  } catch {
    const copy = await cached;
    if (copy) return copy;
    // Another page's HTML would not match its URL, so start from the home page.
    if (key !== "/") return Response.redirect(new URL("/", location.href), 302);
    return new Response("离线了，联网后再打开吧。", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

// Stale-while-revalidate, checking each file with the server at most once per
// worker lifetime. Always caches the whole file and answers Range requests
// (sent by <audio>, which Safari will not play from a plain 200) from it.
const checked = new Set();
async function asset(request, event) {
  const cache = await caches.open(ASSETS);
  const key = pathOf(request.url);
  const cached = await cache.match(key);
  if (cached && checked.has(key)) return ranged(request, cached);
  checked.add(key);
  const update = fetch(key).then(async (response) => {
    if (response.ok) await cache.put(key, response.clone());
    return response;
  });
  if (!cached) return ranged(request, await update);
  event.waitUntil(update.catch(() => {}));
  return ranged(request, cached);
}

async function ranged(request, response) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") ?? "");
  if (!range || response.status !== 200) return response;
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const start =
    range[1] === "" ? Math.max(0, size - Number(range[2])) : Number(range[1]);
  const end =
    range[1] === "" || range[2] === ""
      ? size - 1
      : Math.min(Number(range[2]), size - 1);
  if (start < 0 || start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  const headers = new Headers(response.headers);
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(body.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers,
  });
}

// app/pwa.tsx sends every page, illustration and recording, plus the files the
// page has loaded, once it is idle after loading.
self.addEventListener("message", (event) => {
  const { type, urls, path } = event.data ?? {};
  if (type === "precache") event.waitUntil(precache(urls.map(pathOf)));
  if (type === "refresh") event.waitUntil(refresh(pathOf(path), event.ports[0]));
});

// 检查更新 in the menu (app/menu.tsx) found a newer deploy and is about to
// reload: fetch the page now, so a slow reload cannot get the old copy.
async function refresh(path, port) {
  try {
    const response = isPage(path) && (await fetch(path, { cache: "no-store" }));
    if (response?.ok) await (await caches.open(PAGES)).put(path, response);
  } catch {}
  port?.postMessage("done");
}

async function precache(urls) {
  const [pages, statics, assets] = await Promise.all(OWN.map((name) => caches.open(name)));
  const files = [...new Set(urls.filter(isStatic))].sort().join("\n");
  const previous = await (await pages.match(DEPLOY))?.text();
  // After a deploy the cached pages point at old /_next/static files: fetch
  // them again, then drop the files no page uses any more.
  const deployed = files !== "" && previous !== files;
  const queue = [...new Set(urls)];
  let failed = false;
  async function worker() {
    for (let url; (url = queue.shift()); ) {
      const cache = isStatic(url)
        ? statics
        : isAsset(url)
          ? assets
          : isPage(url)
            ? pages
            : null;
      if (!cache) continue;
      if (!(deployed && cache === pages) && (await cache.match(url))) continue;
      try {
        const response = await fetch(url);
        if (response.ok) await cache.put(url, response);
        else failed = true;
      } catch {
        failed = true;
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  if (!deployed || failed) return;
  const keep = new Set(files.split("\n"));
  for (const request of await statics.keys())
    if (!keep.has(pathOf(request.url))) await statics.delete(request);
  await pages.put(DEPLOY, new Response(files));
}
