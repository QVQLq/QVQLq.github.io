const copy = {
  zh: {
    lang: "zh-CN",
    title: "Qiana · 个人主页",
    nav: "主导航",
    dockCollapse: "收起导航栏",
    dockExpand: "展开导航栏",
    language: "Switch to English",
    languageText: "EN",
    themes: { auto: "自动", day: "白天", night: "夜晚" },
    themeHint: (current, next) => `主题：${current}。点击切换至${next}`,
    labels: {
      home: "首页", about: "关于我", portfolio: "作品集", learning: "学习记录",
      work: "上班记录", contact: "联系我",
    },
  },
  en: {
    lang: "en",
    title: "Qiana · Home",
    nav: "Main navigation",
    dockCollapse: "Collapse navigation",
    dockExpand: "Expand navigation",
    language: "切换至中文",
    languageText: "中文",
    themes: { auto: "Auto", day: "Day", night: "Night" },
    themeHint: (current, next) => `Theme: ${current}. Switch to ${next}`,
    labels: {
      home: "Home", about: "About Me", portfolio: "Portfolio", learning: "Learning Notes",
      work: "Work Log", contact: "Contact",
    },
  },
};

const root = document.documentElement;
const page = root.dataset.page || "home";
const { language, theme, automaticTheme } = sitePreferences;
const state = { language, theme };

const destinations = [
  ["home", "index", "home"], ["about", "about", "user"],
  ["portfolio", "portfolio", "portfolio"], ["learning", "learning", "book"],
  ["work", "work", "work"],
];
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;

document.body.insertAdjacentHTML("afterbegin", `<svg class="icon-library" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <symbol id="i-home" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/></symbol>
    <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v2"/></symbol>
    <symbol id="i-portfolio" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18m-11 4h4m-4 3h7"/></symbol>
    <symbol id="i-book" viewBox="0 0 24 24"><path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/></symbol>
    <symbol id="i-work" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12a25 25 0 0 0 18 0m-9 1v2"/></symbol>
    <symbol id="i-code" viewBox="0 0 24 24"><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></symbol>
    <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20.8 15.4A9 9 0 0 1 8.6 3.2a9 9 0 1 0 12.2 12.2Z"/></symbol>
    <symbol id="i-dock-collapse" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></symbol>
    <symbol id="i-dock-open" viewBox="0 0 24 24"><rect x="3.5" y="13.5" width="17" height="6" rx="3"/><path d="m8.5 9.5 3.5-3.5 3.5 3.5"/></symbol>
    <symbol id="i-sprig" viewBox="0 0 48 48">
      <path d="M5 43C19 36 21 19 38 8" fill="none" stroke="currentColor" stroke-width="1.5"/>
      <path d="M26 20C23 9 34 4 43 4c-1 10-7 17-17 16ZM17 31C9 29 8 23 11 17c6 3 9 8 6 14ZM19 33c5-8 12-8 16-5-4 6-11 8-16 5Z" fill="currentColor" fill-opacity=".32" stroke="currentColor" stroke-width="1.2"/>
    </symbol>
</svg>`);
const settings = document.querySelector("[data-site-settings]");
settings.className = "settings glass";
settings.innerHTML = `
  <button id="language" type="button" data-press></button>
  <button id="theme" type="button" data-press>${icon("moon")}<span></span></button>
`;
const dock = document.querySelector("[data-site-dock]");
const dockItemsMarkup = destinations.map(([key, file, symbol]) => `
  <a class="dock-item" href="./${file}.html" data-key="${key}"${key === page ? ' aria-current="page"' : ""}>
    ${icon(symbol)}<span></span>${key === page ? '<i class="dock-marker" aria-hidden="true"></i>' : ""}
  </a>
`).join("") + `
  <button class="dock-item" type="button" data-key="contact" aria-expanded="false" aria-controls="home-contact-actions">
    ${icon("mail")}<span></span>
  </button>
`;
dock.className = page === "home" ? "dock glass dock-collapsible" : "dock glass";
dock.innerHTML = page === "home"
  ? `<div class="dock-track">${dockItemsMarkup}</div>
     <button class="dock-toggle" type="button" data-press aria-expanded="true">${icon("dock-collapse")}</button>`
  : dockItemsMarkup;
const languageButton = settings.querySelector("#language");
const themeButton = settings.querySelector("#theme");
const dockTrack = dock.querySelector(".dock-track");
const dockToggle = dock.querySelector(".dock-toggle");
const items = [...dock.querySelectorAll(".dock-item")];
const contactButton = dock.querySelector('[data-key="contact"]');
const innerPage = document.querySelector(".inner-page");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
root.classList.toggle("low-power", lowPower);
const managedContent = [];
prepareManagedContent();
const localizedContent = [...document.querySelectorAll("[data-en]")].map((element) => ({
  element, zh: element.textContent, en: element.dataset.en,
}));
const pageLinks = [...document.querySelectorAll(".dock a, .site-signature")].map((link) => ({
  link, path: link.getAttribute("href"),
}));

function bindManagedText(element, translations, fixedLanguage) {
  element.removeAttribute("data-en");
  managedContent.push({ element, translations, fixedLanguage });
  return element;
}

function createManagedText(tag, translations, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  return bindManagedText(element, translations);
}

function prepareManagedContent() {
  if (page === "home") {
    const home = globalThis.qianaPublished?.home ?? homeContentDefaults;
    bindManagedText(document.querySelector("#greeting"), home.greeting);
    for (const [field, selector] of [["heading", "#welcome"], ["signature", ".portal .signature"]]) {
      const translations = home[field];
      const original = homeContentDefaults[field];
      const fixedLanguage = translations.zh === original.zh && translations.en === original.en ? "en" : undefined;
      bindManagedText(document.querySelector(selector), translations, fixedLanguage);
    }
    return;
  }

  const about = globalThis.qianaPublished?.about;
  if (page !== "about" || !about) return;

  const name = bindManagedText(document.querySelector("#page-title"), about.name);
  const bio = document.querySelector(".about-bio");
  bio.replaceChildren(name, ...about.description.map((text) => createManagedText("p", text, "about-description")));
  const timeline = about.journey.map(({ period, title, description }) => {
    const entry = document.createElement("li");
    if (period?.zh || period?.en) entry.append(createManagedText("p", period, "resume-meta"));
    entry.append(createManagedText("h3", title));
    if (description?.zh || description?.en) entry.append(createManagedText("p", description));
    return entry;
  });
  document.querySelector(".about-journey ol").replaceChildren(...timeline);
  for (const field of ["skills", "honors"]) {
    document.querySelector(`[data-about-${field}]`).replaceChildren(
      ...about[field].map((text) => createManagedText("li", text)),
    );
  }
}

const forestLayerLoads = new Map();

function loadForestLayer(name, priority = "auto") {
  if (page !== "home") return Promise.resolve();
  const existing = forestLayerLoads.get(name);
  if (existing) return existing;
  const picture = document.querySelector(`[data-forest-theme="${name}"]`);
  const source = picture?.querySelector("source[data-srcset]");
  const img = picture?.querySelector("img[data-src]");
  if (!img) return Promise.resolve();
  if (source) {
    source.srcset = source.dataset.srcset;
    source.removeAttribute("data-srcset");
  }
  img.fetchPriority = priority;
  img.src = img.dataset.src;
  img.removeAttribute("data-src");
  const ready = (img.complete && img.naturalWidth > 0)
    ? Promise.resolve()
    : (img.decode ? img.decode().catch(() => {}) : new Promise((done) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    }));
  forestLayerLoads.set(name, ready);
  return ready;
}

function resolvedThemeFor(mode) {
  return mode === "auto" ? automaticTheme() : mode;
}

function nextTheme() {
  const automatic = automaticTheme();
  if (state.theme === "auto") return automatic === "day" ? "night" : "day";
  return state.theme === automatic ? "auto" : automatic;
}

function renderTheme() {
  const words = copy[state.language];
  const theme = resolvedThemeFor(state.theme);
  loadForestLayer(theme, "high");
  if (root.dataset.theme !== theme) {
    root.dataset.theme = theme;
    if (innerPage && !document.hidden && !root.classList.contains("theme-changing")) {
      playSiteMotion(innerPage, [
        { opacity: .18 }, { opacity: 0 },
      ], "--motion-theme", "--ease-theme", { pseudoElement: "::before" });
    }
  }
  const label = words.themeHint(words.themes[state.theme], words.themes[nextTheme()]);
  themeButton.setAttribute("aria-label", label);
  themeButton.title = label;
  themeButton.querySelector("span").textContent = words.themes[state.theme];
  themeButton.querySelector("use").setAttribute("href", theme === "night" ? "#i-moon" : "#i-sun");
}

function render() {
  const words = copy[state.language];
  if (root.lang !== words.lang) root.lang = words.lang;
  renderTheme();
  dock.setAttribute("aria-label", words.nav);
  renderDockToggle();
  languageButton.lang = state.language === "zh" ? "en" : "zh-CN";
  languageButton.textContent = words.languageText;
  languageButton.setAttribute("aria-label", words.language);
  items.forEach((item) => {
    item.querySelector("span").textContent = words.labels[item.dataset.key];
  });
  localizedContent.forEach(({ element, zh, en }) => {
    element.textContent = state.language === "en" ? en : zh;
  });
  const otherLanguage = state.language === "zh" ? "en" : "zh";
  managedContent.forEach(({ element, translations, fixedLanguage }) => {
    const language = fixedLanguage ?? (translations[state.language] ? state.language : otherLanguage);
    element.lang = copy[language].lang;
    element.textContent = translations[language] ?? "";
  });
  const pageName = page === "about" ? document.querySelector("#page-title").textContent : "Qiana";
  document.title = page === "home" ? words.title : `${pageName} · ${words.labels[page]}`;
  updatePageLinks();
}

function updatePageLinks() {
  const siteQuery = new URLSearchParams();
  if (state.language === "en") siteQuery.set("lang", "en");
  if (state.theme !== "auto") siteQuery.set("theme", state.theme);
  const query = siteQuery.size ? `?${siteQuery}` : "";
  pageLinks.forEach(({ link, path }) => { link.href = path + query; });
}

function savePreferences() {
  const url = new URL(location.href);
  url.searchParams.delete("lang");
  url.searchParams.delete("theme");
  if (state.language === "en") url.searchParams.set("lang", "en");
  if (state.theme !== "auto") url.searchParams.set("theme", state.theme);
  history.replaceState(null, "", url);
}

function renderDockToggle() {
  if (!dockToggle) return;
  const words = copy[state.language];
  const collapsed = dock.classList.contains("is-collapsed");
  const label = collapsed ? words.dockExpand : words.dockCollapse;
  dockToggle.setAttribute("aria-expanded", String(!collapsed));
  dockToggle.setAttribute("aria-label", label);
  dockToggle.title = label;
  dockToggle.querySelector("use").setAttribute("href", collapsed ? "#i-dock-open" : "#i-dock-collapse");
  dockTrack.inert = collapsed;
}

dockToggle?.addEventListener("click", () => {
  dock.classList.toggle("is-collapsed");
  renderDockToggle();
});

languageButton.addEventListener("click", () => {
  state.language = state.language === "zh" ? "en" : "zh";
  savePreferences();
  render();
});

function changeTheme() {
  state.theme = nextTheme();
  savePreferences();
  renderTheme();
  updatePageLinks();
}

let themeTransition;
function warmAlternateForest() {
  if (page !== "home") return;
  loadForestLayer(root.dataset.theme === "night" ? "day" : "night", "low");
}
if (page === "home") {
  loadForestLayer(root.dataset.theme === "night" ? "night" : "day", "high");
  themeButton.addEventListener("pointerenter", warmAlternateForest, { once: true });
  themeButton.addEventListener("focus", warmAlternateForest, { once: true });
  window.addEventListener("load", () => setTimeout(warmAlternateForest, 1200), { once: true });
}
themeButton.addEventListener("click", async () => {
  const targetTheme = resolvedThemeFor(nextTheme());
  if (page === "home" && targetTheme !== root.dataset.theme) {
    await loadForestLayer(targetTheme, "high");
  }
  if (reducedMotion.matches || !document.startViewTransition) {
    changeTheme();
    return;
  }
  themeTransition?.skipTransition();
  root.classList.add("theme-changing");
  const transition = document.startViewTransition(changeTheme);
  themeTransition = transition;
  transition.finished.finally(() => {
    if (themeTransition !== transition) return;
    themeTransition = undefined;
    root.classList.remove("theme-changing");
  });
});

setInterval(renderTheme, 60_000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) renderTheme();
});
window.addEventListener("pageshow", renderTheme);

const activeSiteMotion = new Map();

function playSiteMotion(element, keyframes, duration, easing, options = {}) {
  if (reducedMotion.matches || typeof element.animate !== "function") return;
  activeSiteMotion.get(element)?.cancel();
  const style = getComputedStyle(element);
  const animation = element.animate(keyframes, {
    duration: parseFloat(style.getPropertyValue(duration)),
    easing: style.getPropertyValue(easing).trim(),
    ...options,
  });
  activeSiteMotion.set(element, animation);
  animation.finished.catch(() => {}).then(() => {
    if (activeSiteMotion.get(element) === animation) activeSiteMotion.delete(element);
  });
  return animation;
}

reducedMotion.addEventListener("change", () => {
  if (!reducedMotion.matches) return;
  activeSiteMotion.forEach((animation) => animation.cancel());
  activeSiteMotion.clear();
});

dock.addEventListener("click", (event) => {
  const item = event.target.closest(".dock-item");
  if (!item || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const isCurrent = item.matches('[aria-current="page"]');
  if (isCurrent) event.preventDefault();
  if (isCurrent || item === contactButton || event.detail === 0) {
    playSiteMotion(item.querySelector(".icon"), [
      { scale: "var(--dock-press-scale)" },
      { scale: "var(--dock-rebound-scale)", translate: "0 var(--dock-rebound-lift)", offset: .48 },
      { scale: "1", translate: "0 0" },
    ], "--motion-enter", "--ease-settle");
  }
});

document.addEventListener("click", (event) => {
  const control = event.target.closest("[data-press]");
  if (control && !control.matches(':disabled, [aria-disabled="true"]')) {
    playSiteMotion(control, [
      { scale: .96 }, { scale: 1.015, offset: .55 }, { scale: 1 },
    ], "--motion-enter", "--ease-settle");
  }
});

render();

const journey = document.querySelector(".about-journey");
if (journey && "IntersectionObserver" in window) {
  const stops = document.querySelectorAll(".journey-heading, .about-journey li, .about-vine");
  const observer = new IntersectionObserver((entries) => {
    let delay = 0;
    entries.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting && boundingClientRect.bottom > 0) continue;
      target.style.setProperty("--journey-delay", `${delay}ms`);
      target.classList.remove("journey-pending");
      observer.unobserve(target);
      if (isIntersecting && target.matches("li")) delay = Math.min(delay + 240, 720);
    }
  }, { rootMargin: "0px 0px -5% 0px" });

  for (const stop of stops) {
    if (stop.getBoundingClientRect().bottom <= 0) continue;
    stop.classList.add("journey-pending");
    observer.observe(stop);
  }
}
