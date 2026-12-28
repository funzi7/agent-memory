// Scoped Paper Trader offline fallback. Never cache reports or other Pages apps.
"use strict";
const VERSION = "pt-dash-v20";
const SHELL_CACHE = VERSION + "-shell";
const DATA_CACHE = VERSION + "-data";
const SCOPE = self.registration.scope;
const SHELL = [
  "dashboard.html", "strategy.html", "app.js?v=20", "screener-status.js?v=20",
  "style.css?v=20", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "apple-touch-icon.png", "icon.svg"
].map(name => new URL(name, SCOPE).href);
const CHART = "https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js";
const DATA = ["portfolios.json", "closes.json", "trades.csv", "archived-status.json", "operations.json"]
  .map(name => new URL(name, SCOPE).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(SHELL.map(url => new Request(url, {cache: "reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const old = keys.filter(k => /^pt-dash-v\d+-(shell|data)$/.test(k) &&
      k !== SHELL_CACHE && k !== DATA_CACHE);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(req, key, data) {
  const cache = await caches.open(data ? DATA_CACHE : SHELL_CACHE).catch(() => null);
  try {
    const response = await fetch(req, {cache: "no-store"});
    if (response.ok || (key === CHART && response.type === "opaque"))
      await cache?.put(key, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const saved = await cache?.match(key);
    if (!saved) throw error;
    if (!data) return saved;
    const headers = new Headers(saved.headers);
    headers.set("X-Paper-Cache", "offline");
    return new Response(saved.body, {headers});
  }
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") url.search = ""; // strategy.html?id=… shares one shell
  const key = url.href;
  if (DATA.includes(key) || SHELL.includes(key) || key === CHART)
    event.respondWith(networkFirst(req, key, DATA.includes(key)));
});
