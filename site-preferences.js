const sitePreferences = (() => {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  const language = query.get("lang") === "en" ? "en" : "zh";
  const requestedTheme = query.get("theme");
  const theme = requestedTheme === "day" || requestedTheme === "night" ? requestedTheme : "auto";

  function automaticTheme() {
    const hour = new Date().getHours();
    return hour >= 6 && hour < 18 ? "day" : "night";
  }

  const resolvedTheme = theme === "auto" ? automaticTheme() : theme;
  root.lang = language === "en" ? "en" : "zh-CN";
  root.dataset.theme = resolvedTheme;

  const preload = document.createElement("link");
  preload.rel = "preload";
  preload.as = "image";
  preload.type = "image/webp";
  preload.fetchPriority = "high";
  preload.href = resolvedTheme === "night"
    ? "assets/forest-home-night-v04.webp"
    : "assets/forest-home-day-v02.webp";
  document.head.append(preload);

  if (!location.hash && performance.getEntriesByType("navigation")[0]?.type !== "back_forward") {
    root.dataset.pageEnter = "";
  }

  return { language, theme, automaticTheme };
})();
