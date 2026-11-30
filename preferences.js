(() => {
  "use strict";
  const languages = {
    kub: { label: "بادینی", tag: "kmr-Arab", dir: "rtl", flag: "krd" },
    kus: { label: "سۆرانی", tag: "ckb", dir: "rtl", flag: "krd" },
    kuk: { label: "Kurmancî", tag: "kmr-Latn", dir: "ltr", flag: "krd" },
    ar: { label: "العربية", tag: "ar", dir: "rtl", flag: "iq" },
    fa: { label: "فارسی", tag: "fa", dir: "rtl", flag: "ir" },
    en: { label: "English", tag: "en", dir: "ltr", flag: "gb" },
    tr: { label: "Türkçe", tag: "tr", dir: "ltr", flag: "tr" }
  };
  const pages = {
    home: ["index.html", "nav_home"], about: ["about.html", "nav_about"],
    skills: ["skills.html", "nav_skills"], qr: ["qr.html", "nav_qrcode"],
    contact: ["contact.html", "nav_contact"], finder: ["finder.html", "nav_finder"]
  };
  const root = document.documentElement;
  root.classList.add("has-js");
  // Both sky orbits return to their starting positions every 72 seconds.
  root.style.setProperty("--sky-phase", -(Date.now() % 72000) + "ms");
  const prefix = "bizhar.portfolio:" + new URL(".", location.href).pathname + ":";
  const query = new URLSearchParams(location.search);
  let useQuery = location.protocol === "file:" || query.has("lang") || query.has("theme");
  function read(key) {
    try { return localStorage.getItem(key); }
    catch { useQuery = true; return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(prefix + key, value); }
    catch { useQuery = true; }
  }
  const hasLanguage = value => Object.prototype.hasOwnProperty.call(languages, value);
  const hasTheme = value => value === "dark" || value === "light";
  function initial(name, oldKey, valid, fallback) {
    return [query.get(name), read(prefix + name), read(oldKey)].find(valid) || fallback;
  }
  const legacyLanguages = { bd: "kub", ckb: "kus", ar: "ar", fa: "fa", tr: "tr", en: "en" };
  const legacy = read("appLang");
  const state = {
    lang: initial("lang", "siteLang", hasLanguage, Object.prototype.hasOwnProperty.call(legacyLanguages, legacy) ? legacyLanguages[legacy] : "kub"),
    theme: initial("theme", "siteTheme", hasTheme, "dark")
  };
  function apply() {
    const language = languages[state.lang];
    root.lang = language.tag;
    root.dir = language.dir;
    root.dataset.theme = state.theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.content = state.theme === "dark" ? "#081525" : "#eaf1f6";
  }
  function linkURL(href) {
    const url = new URL(href, location.href);
    if (useQuery) {
      url.searchParams.set("lang", state.lang);
      url.searchParams.set("theme", state.theme);
    }
    return url;
  }
  function change(name, value) {
    if (name === "lang" ? !hasLanguage(value) : name !== "theme" || !hasTheme(value)) return;
    state[name] = value;
    write(name, value);
    apply();
    if (useQuery) {
      try { history.replaceState(history.state, "", linkURL(location.href).href); }
      catch { /* Some file viewers restrict local history. Links still carry the selection. */ }
    }
  }
  function refresh() {
    const params = new URLSearchParams(location.search);
    const lang = params.get("lang") || read(prefix + "lang");
    const theme = params.get("theme") || read(prefix + "theme");
    if (hasLanguage(lang)) state.lang = lang;
    if (hasTheme(theme)) state.theme = theme;
    apply();
  }
  apply();
  window.Bizhar = { languages, pages, state, change, refresh, linkURL, messages: Object.create(null) };
})();
