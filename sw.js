"use strict";

const scopeURL = new URL(self.registration.scope);
const prefix = "bizhar-portfolio:" + encodeURIComponent(scopeURL.href) + ":";
// Change this revision when releasing a new set of offline files.
const revision = "0842b3eeef30";
const coreName = prefix + "core-" + revision;
const files = [
  "about.html",
  "bizhar-180.png",
  "bizhar-192.png",
  "bizhar-512.png",
  "bizhar-maskable.png",
  "brand.png",
  "choices.js",
  "contact.html",
  "contact.js",
  "finder-contacts.js",
  "finder-cover.jpg",
  "finder-strings.js",
  "finder-tools.js",
  "finder.css",
  "finder.html",
  "finder.js",
  "index.html",
  "jsQR-1.4.0.js",
  "libphonenumber-1.13.17.min.js",
  "manifest.webmanifest",
  "preferences.js",
  "profile-back.jpg",
  "profile-front.jpg",
  "qr-code-styling-1.5.0.min.js",
  "qr-render.js",
  "qr.html",
  "qr.js",
  "site-strings.js",
  "site.js",
  "skills.html",
  "style.css",
  "symbols.png"
];
const coreURLs = new Set(files.map(file => new URL(file, scopeURL).href));
const homeURL = new URL("index.html", scopeURL).href;
async function installCore() {
  const cache = await caches.open(coreName);
  await cache.addAll([...coreURLs].map(url => new Request(url, { cache: "reload" })));
}
self.addEventListener("install", event => {
  event.waitUntil(installCore().then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== coreName);
    await Promise.all(old.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function findCached(name, key) {
  try { return await (await caches.open(name)).match(key); }
  catch { return undefined; }
}
async function store(name, key, response) {
  try {
    const cache = await caches.open(name);
    await cache.put(key, response.clone());
  } catch { /* Storage may be full or disabled. The online response still works. */ }
}
async function fetchTimed(request, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try { return await fetch(request, { ...options, signal: controller.signal }); }
  finally { clearTimeout(timer); }
}
const offlineMessages = {
  kub: ["kmr-Arab", "rtl", "بۆ ڤەکرنا ڤێ پەڕێ جارەکێ ب ئینتەرنێتێ ڤە گرێبدە."],
  kus: ["ckb", "rtl", "بۆ کردنەوەی ئەم پەڕەیە جارێک بە ئینتەرنێتەوە ببەستەوە."],
  kuk: ["kmr-Latn", "ltr", "Ji bo vekirina vê rûpelê carekê bi înternetê ve girê bide."],
  ar: ["ar", "rtl", "اتصل بالإنترنت مرة لفتح هذه الصفحة."],
  fa: ["fa", "rtl", "برای باز کردن این صفحه یک بار به اینترنت وصل شوید."],
  en: ["en", "ltr", "Connect to the internet once to open this page."],
  tr: ["tr", "ltr", "Bu sayfayı açmak için bir kez internete bağlanın."]
};
function unavailable(request) {
  if (request.mode !== "navigate") return new Response("", { status: 503 });
  const code = new URL(request.url).searchParams.get("lang");
  const [lang, dir, message] = Object.hasOwn(offlineMessages, code) ? offlineMessages[code] : offlineMessages.kub;
  const html = `<!doctype html><html lang="${lang}" dir="${dir}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bizhar Rasheed</title><main><h1>Bizhar Rasheed</h1><p>${message}</p></main></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
async function serveCore(request, key) {
  // Serve one complete installed revision until the next worker finishes precaching.
  const cached = await findCached(coreName, key);
  if (cached) return cached;
  let response;
  try {
    response = await fetchTimed(request, { cache: "no-cache" });
    if (response.status === 200 && !response.redirected) await store(coreName, key, response);
    if (response.status < 500 && response.status !== 408) return response;
  } catch { /* A timeout or a disconnected network can use the same page from this app. */ }
  return response || unavailable(request);
}
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const key = url.origin + url.pathname;
  const coreKey = key === scopeURL.href ? homeURL : key;
  if (coreURLs.has(coreKey)) {
    event.respondWith(serveCore(request, coreKey));
  }
});

self.addEventListener("message", event => {
  const message = event.data || {};
  if (message.action === "skipWaiting") {
    event.waitUntil(self.skipWaiting());
  } else if (message.action === "clearCache") {
    event.waitUntil((async () => {
      const reply = event.ports?.[0] || event.source;
      try {
        await caches.delete(coreName);
        reply?.postMessage?.({ status: "cleared" });
      } catch { reply?.postMessage?.({ status: "error" }); }
    })());
  }
});
