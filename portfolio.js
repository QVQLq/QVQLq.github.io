const archive = document.querySelector("#portfolio-archive");
const archiveCategory = document.querySelector("#archive-category");
const archiveOrder = document.querySelector("#archive-order");
const archiveList = document.querySelector("#archive-list");
const archiveCount = document.querySelector("#archive-count");
const archiveEmpty = document.querySelector("#archive-empty");
const archiveCopy = {
  zh: {
    label: "作品档案", all: "全部分类", count: (n) => `共 ${n} 条`,
    empty: "暂无作品记录。", noMatch: "这个分类暂无记录。", details: "查看详情",
    contribution: "个人贡献", result: "成果", links: "相关链接",
  },
  en: {
    label: "Portfolio archive", all: "All categories",
    count: (n) => `${n} ${n === 1 ? "entry" : "entries"}`,
    empty: "No entries yet.", noMatch: "No entries in this category.", details: "View details",
    contribution: "Contribution", result: "Outcome", links: "Related links",
  },
};

const openEntries = new Set();
const detailTargets = new WeakMap();
const archiveObserver = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
  let delay = 0;
  entries.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
  for (const { target, isIntersecting, boundingClientRect } of entries) {
    if (!isIntersecting && boundingClientRect.bottom > 0) continue;
    target.style.setProperty("--archive-delay", `${delay}ms`);
    target.classList.remove("archive-pending");
    archiveObserver.unobserve(target);
    if (isIntersecting) delay = Math.min(delay + 85, 255);
  }
}, { rootMargin: "0px 0px -3% 0px" });

archiveList.addEventListener("click", (event) => {
  const summary = event.target.closest(".archive-details > summary");
  if (!summary || event.defaultPrevented || reducedMotion.matches || !summary.animate) return;

  event.preventDefault();
  const details = summary.parentElement;
  const start = details.getBoundingClientRect().height;
  const opening = !(detailTargets.get(details)?.opening ?? details.open);
  activeSiteMotion.get(details)?.cancel();
  details.open = opening;
  const end = details.getBoundingClientRect().height;
  details.open = true;
  details.toggleAttribute("data-closing", !opening);
  const facts = details.querySelector(".archive-facts");
  facts.inert = !opening;
  const animation = playSiteMotion(details, [{ height: `${start}px`, overflow: "clip" }, { height: `${end}px`, overflow: "clip" }],
    "--motion-enter", "--ease-settle");
  detailTargets.set(details, { opening, animation });
  const settle = () => {
    if (detailTargets.get(details)?.animation !== animation) return;
    detailTargets.delete(details);
    details.open = opening;
    details.removeAttribute("data-closing");
    facts.inert = false;
  };
  animation.finished.then(settle, settle);
});

function archiveLanguage() {
  return document.documentElement.lang === "en" ? "en" : "zh";
}

function archiveText(value, language) {
  if (typeof value === "string") return value.trim();
  return value?.[language]?.trim() || value?.[language === "zh" ? "en" : "zh"]?.trim() || "";
}

function archiveElement(tag, className, text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function enhanceArchiveSelect(select) {
  const button = archiveElement("button", "archive-select-button");
  button.dataset.press = "";
  const value = archiveElement("span", "", "");
  const menu = archiveElement("div", "archive-select-menu");
  const wrapper = archiveElement("span", "archive-select");
  const label = select.labels[0];
  button.type = "button";
  button.id = `${select.id}-trigger`;
  value.id = `${select.id}-value`;
  menu.id = `${select.id}-options`;
  button.setAttribute("role", "combobox");
  button.setAttribute("aria-labelledby", `${label.id} ${value.id}`);
  button.setAttribute("aria-controls", menu.id);
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-labelledby", label.id);
  select.hidden = true;
  button.append(value);
  wrapper.append(button, menu);
  select.after(wrapper);
  label.htmlFor = button.id;

  let active = -1;
  let prefix = "";
  let lastKeyTime = 0;
  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  function close() {
    button.setAttribute("aria-expanded", "false");
    button.removeAttribute("aria-activedescendant");
    menu.inert = true;
    menu.children[active]?.removeAttribute("data-active");
    active = -1;
    prefix = "";
  }

  function highlight(index) {
    menu.children[active]?.removeAttribute("data-active");
    active = Math.max(0, Math.min(index, menu.children.length - 1));
    const option = menu.children[active];
    option.dataset.active = "";
    button.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  }

  function open(index = select.selectedIndex) {
    menu.inert = false;
    button.setAttribute("aria-expanded", "true");
    highlight(index);
  }

  function commit(index) {
    close();
    if (select.selectedIndex === index) return;
    select.selectedIndex = index;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }

  button.addEventListener("click", () => isOpen() ? close() : open());
  button.addEventListener("blur", close);
  menu.addEventListener("pointerdown", (event) => event.preventDefault());
  menu.addEventListener("click", (event) => {
    const option = event.target.closest("[role=option]");
    if (!option) return;
    button.focus({ preventScroll: true });
    commit(Number(option.dataset.index));
  });
  document.addEventListener("pointerdown", (event) => {
    if (isOpen() && !wrapper.contains(event.target)) close();
  });

  button.addEventListener("keydown", (event) => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      if (isOpen()) highlight(active + (key === "ArrowDown" ? 1 : -1));
      else open();
    } else if (key === "Home" || key === "End") {
      const index = key === "Home" ? 0 : menu.children.length - 1;
      if (isOpen()) highlight(index);
      else open(index);
    } else if (key === "Escape" && isOpen()) {
      close();
      event.stopPropagation();
    } else if ((key === "Enter" || key === " ") && isOpen()) {
      commit(active);
    } else if (key.length === 1 && key !== " ") {
      const letter = key.toLocaleLowerCase();
      prefix = event.timeStamp - lastKeyTime < 600 ? prefix + letter : letter;
      lastKeyTime = event.timeStamp;
      const options = Array.from(select.options);
      const query = [...prefix].every((char) => char === letter) ? letter : prefix;
      const start = (isOpen() ? active : select.selectedIndex) + (query.length === 1 ? 1 : 0);
      const match = options.findIndex((_, offset) =>
        options[(start + offset) % options.length].text.toLocaleLowerCase().startsWith(query));
      if (match >= 0) {
        const index = (start + match) % options.length;
        if (isOpen()) highlight(index);
        else open(index);
      }
    } else {
      return;
    }
    event.preventDefault();
  });

  return () => {
    close();
    value.textContent = select.selectedOptions[0]?.text ?? "";
    menu.replaceChildren(...Array.from(select.options, (option, index) => {
      const item = archiveElement("div", "archive-select-option", option.text);
      item.id = `${menu.id}-${index}`;
      item.dataset.index = index;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(option.selected));
      return item;
    }));
  };
}

function archiveDate(value) {
  return /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value || "") ? value : "";
}

function archiveLink(entry, language) {
  try {
    const url = new URL(entry.url);
    if (!["https:", "http:"].includes(url.protocol)) return null;
    const link = archiveElement("a", "", archiveText(entry.label, language) || url.href);
    link.href = url.href;
    return link;
  } catch {
    return null;
  }
}

function createArchiveEntry(entry, index, language) {
  const words = archiveCopy[language];
  const t = (value) => archiveText(value, language);
  const row = archiveElement("li", "archive-row");
  row.dataset.entry = entry.id;
  const number = archiveElement("span", "archive-number", String(index + 1).padStart(2, "0"));
  number.setAttribute("aria-hidden", "true");
  const article = archiveElement("article", "archive-entry");
  const meta = archiveElement("div", "archive-meta");
  const category = t(portfolioData.categories[entry.category]);
  if (category) meta.append(archiveElement("span", "archive-category", category));
  const date = t(entry.dateLabel) || archiveDate(entry.sortDate);
  if (date) {
    const sortDate = archiveDate(entry.sortDate);
    const time = archiveElement(sortDate ? "time" : "span", "", date);
    if (sortDate) time.dateTime = sortDate;
    meta.append(time);
  }
  if (t(entry.role)) meta.append(archiveElement("span", "", t(entry.role)));
  if (meta.childElementCount) article.append(meta);

  const heading = archiveElement("h2", "archive-title", t(entry.title));
  if (typeof entry.title === "object" && !entry.title[language]?.trim()) {
    heading.lang = language === "zh" ? "en" : "zh-CN";
  }
  article.append(heading);
  if (t(entry.venue)) {
    const venue = archiveElement("p", "archive-venue");
    const cite = archiveElement("cite", "", t(entry.venue));
    if (typeof entry.venue === "object" && !entry.venue[language]?.trim()) {
      cite.lang = language === "zh" ? "en" : "zh-CN";
    }
    venue.append(cite);
    article.append(venue);
  }

  const summary = t(entry.summary);
  if (summary) article.append(archiveElement("p", "archive-summary", summary));

  const tags = (entry.tags || []).map(t).filter(Boolean);
  if (tags.length) {
    const list = archiveElement("ul", "archive-tags");
    list.setAttribute("role", "list");
    tags.forEach((tag) => list.append(archiveElement("li", "", tag)));
    article.append(list);
  }

  const facts = archiveElement("dl", "archive-facts");
  for (const field of ["contribution", "result"]) {
    const value = t(entry[field]);
    if (value) facts.append(archiveElement("dt", "", words[field]), archiveElement("dd", "", value));
  }
  const links = (entry.links || []).map((link) => archiveLink(link, language)).filter(Boolean);
  if (links.length) {
    const linkList = archiveElement("ul", "archive-links");
    links.forEach((link) => {
      const item = archiveElement("li");
      item.append(link);
      linkList.append(item);
    });
    const group = archiveElement("dd");
    group.append(linkList);
    facts.append(archiveElement("dt", "", words.links), group);
  }

  if (facts.childElementCount) {
    const details = archiveElement("details", "archive-details");
    const trigger = archiveElement("summary", "", words.details);
    trigger.setAttribute("aria-label", `${words.details} · ${t(entry.title)}`);
    details.open = openEntries.has(entry.id);
    details.dataset.entry = entry.id;
    details.append(trigger, facts);
    article.append(details);
  }

  row.append(number, article);
  return row;
}

function renderArchive(animateLayout = false) {
  const animate = animateLayout && !reducedMotion.matches;
  const previous = new Map();
  if (animate) {
    for (const row of archiveList.children) {
      if (!row.classList.contains("archive-pending")) {
        previous.set(row.dataset.entry, row.getBoundingClientRect().top);
      }
    }
  }
  const listHeight = animate ? archiveList.getBoundingClientRect().height : 0;
  activeSiteMotion.get(archiveList)?.cancel();
  for (const row of archiveList.children) activeSiteMotion.get(row)?.cancel();
  if (archiveObserver) archiveObserver.disconnect();
  for (const details of archiveList.querySelectorAll("details")) {
    if (detailTargets.get(details)?.opening ?? details.open) openEntries.add(details.dataset.entry);
    else openEntries.delete(details.dataset.entry);
  }
  const language = archiveLanguage();
  const words = archiveCopy[language];
  const category = archiveCategory.value;
  const records = portfolioData.items.filter((entry) => archiveText(entry.title, language));
  const categories = [...new Set(records.map((entry) => entry.category))]
    .filter((key) => archiveText(portfolioData.categories[key], language));
  archive.setAttribute("aria-label", words.label);
  archiveCategory.replaceChildren(new Option(words.all, ""),
    ...categories.map((key) => new Option(archiveText(portfolioData.categories[key], language), key)));
  archiveCategory.value = categories.includes(category) ? category : "";

  syncArchiveSelects.forEach((sync) => sync());

  const direction = archiveOrder.value === "oldest" ? 1 : -1;
  const rows = records.filter((entry) => !archiveCategory.value || entry.category === archiveCategory.value)
    .sort((a, b) => {
      const first = archiveDate(a.sortDate);
      const second = archiveDate(b.sortDate);
      if (!first || !second) return Number(Boolean(second)) - Number(Boolean(first));
      return first.localeCompare(second) * direction;
    });
  const fragment = document.createDocumentFragment();
  rows.forEach((entry, index) => fragment.append(createArchiveEntry(entry, index, language)));
  archiveList.replaceChildren(fragment);
  const nextHeight = archiveList.getBoundingClientRect().height;
  const positions = Array.from(archiveList.children, (row) => [row, row.getBoundingClientRect()]);
  for (const [row, rect] of positions) {
    const oldTop = previous.get(row.dataset.entry);
    if (oldTop !== undefined) {
      if (rect.top !== oldTop && Math.min(rect.top, oldTop) < innerHeight &&
          Math.max(rect.bottom, oldTop + rect.height) > 0) {
        playSiteMotion(row, [{ translate: `0 ${oldTop - rect.top}px` }, { translate: "0 0" }],
          "--motion-enter", "--ease-settle");
      }
    } else if (archiveObserver && !reducedMotion.matches && rect.bottom > 0) {
      row.classList.add("archive-pending");
      archiveObserver.observe(row);
    }
  }
  if (animate && nextHeight !== listHeight) {
    playSiteMotion(archiveList, [{ height: `${listHeight}px`, overflow: "clip" },
      { height: `${nextHeight}px`, overflow: "clip" }],
      "--motion-enter", "--ease-settle");
  }
  archiveCount.textContent = words.count(rows.length);
  archiveEmpty.hidden = rows.length > 0;
  archiveEmpty.textContent = records.length ? words.noMatch : words.empty;
}

const syncArchiveSelects = [archiveCategory, archiveOrder].map(enhanceArchiveSelect);

archiveCategory.addEventListener("change", () => renderArchive(true));
archiveOrder.addEventListener("change", () => renderArchive(true));
new MutationObserver(() => renderArchive()).observe(document.documentElement, {
  attributes: true, attributeFilter: ["lang"],
});
renderArchive();
