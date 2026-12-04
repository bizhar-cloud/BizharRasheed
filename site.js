(() => {
  "use strict";
  const app = window.Bizhar;
  const header = document.getElementById("site-header");
  const root = document.documentElement;
  const current = document.body.dataset.page;
  const icon = name => '<span class="icon i-' + name + '" aria-hidden="true"></span>';
  app.t = key => (app.messages[app.state.lang] || app.messages.kub)[key] ?? app.messages.kub[key] ?? key;
  const options = Object.entries(app.languages).map(([code, lang]) =>
    '<option value="' + code + '" lang="' + lang.tag + '" dir="' + lang.dir + '" data-flag="' + lang.flag + '">' + lang.label + '</option>').join("");
  const links = Object.entries(app.pages).map(([key, [file, label]]) =>
    '<a href="./' + file + '" data-internal' + (key === current ? ' aria-current="page"' : '') +
    '>' + icon(key) + '<span data-i18n="' + label + '"></span></a>').join("");
  header.innerHTML = `
    <div class="header-bar">
      <button class="icon-button menu-trigger" id="open-menu" type="button" data-label="menu" aria-haspopup="dialog" aria-controls="menu-dialog" aria-expanded="false">${icon("menu")}</button>
      <a class="brand" data-internal href="./index.html" aria-label="Bizhar Rasheed">
        <span class="brand-name" dir="ltr">BIZHAR<small>RASHEED</small></span>
        <span class="brand-art"><img src="./brand.png" alt="" decoding="async" width="560" height="240"></span>
      </a>
      <div class="header-tools">
        <button type="button" class="icon-button" id="theme-toggle"></button>
        <div class="language-field"><select id="language" data-label="language">${options}</select></div>
      </div>
    </div>`;
  const shade = document.createElement("div");
  shade.className = "menu-shade";
  shade.hidden = true;
  const dialog = document.createElement("dialog");
  dialog.className = "menu-dialog";
  dialog.id = "menu-dialog";
  dialog.setAttribute("aria-labelledby", "menu-title");
  dialog.innerHTML = `<div class="menu-heading"><h2 id="menu-title" data-i18n="menu"></h2>
    <button type="button" class="icon-button" id="close-menu" data-label="close">${icon("close")}</button></div>
    <nav class="menu-links" aria-labelledby="menu-title">${links}</nav>`;
  document.body.append(shade, dialog);
  const openButton = document.getElementById("open-menu");
  const closeButton = document.getElementById("close-menu");
  const themeButton = document.getElementById("theme-toggle");
  const langSelect = document.getElementById("language");
  const languagePicker = app.createPicker(langSelect, "language", () => app.t("language"));
  const modalSupported = typeof dialog.showModal === "function";
  const background = [header, document.querySelector("main"), document.querySelector(".skip-link")];

  function opened() { return dialog.hasAttribute("open"); }
  function closeState(restoreFocus = true) {
    root.classList.remove("menu-open", "keep-gutter");
    openButton.setAttribute("aria-expanded", "false");
    shade.hidden = true;
    if (!modalSupported) background.forEach(node => node.removeAttribute("inert"));
    if (restoreFocus) openButton.focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!opened()) return;
    if (modalSupported) dialog.close();
    else { dialog.removeAttribute("open"); closeState(); }
  }
  openButton.addEventListener("click", () => {
    if (opened()) return;
    root.classList.toggle("keep-gutter", window.innerWidth > root.clientWidth);
    if (modalSupported) dialog.showModal();
    else {
      dialog.setAttribute("open", "");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      background.forEach(node => node.setAttribute("inert", ""));
      shade.hidden = false;
    }
    root.classList.add("menu-open");
    openButton.setAttribute("aria-expanded", "true");
    closeButton.focus();
  });
  closeButton.addEventListener("click", closeMenu);
  shade.addEventListener("click", closeMenu);
  dialog.addEventListener("close", () => { if (!opened()) closeState(); });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) closeMenu();
  });
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); closeMenu(); return; }
    if (event.key !== "Tab") return;
    const last = dialog.querySelector(".menu-links a:last-child");
    if (event.shiftKey && document.activeElement === closeButton) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); closeButton.focus(); }
  });
  function update() {
    if (!app.messages[app.state.lang]) app.change("lang", "kub");
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = app.t(el.dataset.i18n); });
    document.querySelectorAll("[data-label]").forEach(el => {
      const name = app.t(el.dataset.label);
      el.setAttribute("aria-label", name);
      el.title = name;
    });
    const dark = app.state.theme === "dark";
    const toggleName = app.t(dark ? "toLight" : "toDark");
    themeButton.setAttribute("aria-label", toggleName);
    themeButton.title = toggleName;
    themeButton.innerHTML = icon(dark ? "sun" : "moon");
    langSelect.value = app.state.lang;
    languagePicker.refresh();
    document.querySelectorAll("a[data-internal]").forEach(a => {
      a.dataset.path ||= a.getAttribute("href");
      a.href = app.linkURL(a.dataset.path).href;
    });
    document.title = app.t(app.pages[current][1]) + " · Bizhar Rasheed";
    document.dispatchEvent(new Event("bizhar:language"));
  }
  langSelect.addEventListener("change", () => { app.change("lang", langSelect.value); update(); });
  themeButton.addEventListener("click", () => {
    app.change("theme", app.state.theme === "dark" ? "light" : "dark"); update();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) { closeMenu(); app.refresh(); update(); }
  });
  update();

  const photoButton = document.getElementById("flip-photo");
  photoButton?.addEventListener("click", () => {
    const pressed = photoButton.getAttribute("aria-pressed") === "true";
    photoButton.setAttribute("aria-pressed", String(!pressed));
  });

  if (window.isSecureContext && /^https?:$/.test(location.protocol) && "serviceWorker" in navigator) {
    const register = () => navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
    register().catch(() => {});
    let pending = !navigator.onLine;
    let checking = false;
    let retry;
    let retryDelay = 2000;

    async function refreshAfterReconnect() {
      if (!pending || checking || !navigator.onLine) return;
      checking = true;
      clearTimeout(retry);
      try {
        const registration = await register();
        await registration.update();
        const worker = registration.installing || registration.waiting || registration.active;
        if (!worker) throw new Error("No service worker");
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => finish(false), 45000);
          function finish(ready) {
            clearTimeout(timeout);
            worker.removeEventListener("statechange", check);
            navigator.serviceWorker.removeEventListener("controllerchange", check);
            if (ready) resolve();
            else reject(new Error("Update incomplete"));
          }
          function check() {
            if (worker.state === "redundant") finish(false);
            else if (worker.state === "activated" && navigator.serviceWorker.controller === worker) finish(true);
          }
          worker.addEventListener("statechange", check);
          navigator.serviceWorker.addEventListener("controllerchange", check);
          check();
        });
        if (!navigator.onLine) return;
        pending = false;
        location.reload();
      } catch {
        if (navigator.onLine) {
          retry = setTimeout(refreshAfterReconnect, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
        }
      } finally { checking = false; }
    }
    window.addEventListener("offline", () => { pending = true; retryDelay = 2000; clearTimeout(retry); });
    window.addEventListener("online", () => { pending = true; refreshAfterReconnect(); });
    window.addEventListener("pageshow", refreshAfterReconnect);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) refreshAfterReconnect();
    });
  }
  const logo = header.querySelector(".brand-art img");
  const showLogo = () => logo.closest(".brand").classList.add("has-logo");
  logo.addEventListener("load", showLogo, { once: true });
  if (logo.complete && logo.naturalWidth) showLogo();
})();
