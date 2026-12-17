const learning = {
  categories: document.querySelector("#learning-categories"),
  search: document.querySelector("#learning-query"),
  tag: document.querySelector("#learning-tag"),
  reset: document.querySelector("#learning-reset"),
  count: document.querySelector("#learning-count"),
  notes: document.querySelector("#learning-notes"),
  empty: document.querySelector("#learning-empty"),
  listView: document.querySelector("#learning-list-view"),
  detail: document.querySelector("#learning-detail-view"),
  title: document.querySelector("#learning-detail-title"),
  meta: document.querySelector("#learning-detail-meta"),
  body: document.querySelector("#learning-body"),
};

const learningCopy = {
  zh: {
    all: "全部笔记", tags: "全部标签", branch: (name) => `${name} 子分类`, count: (n) => `共 ${n} 篇`,
    empty: "暂无公开学习笔记。", noMatch: "没有符合当前筛选条件的笔记。",
    missing: "找不到这篇笔记。", unavailable: "链接可能有误，或这篇笔记已撤下。",
  },
  en: {
    all: "All notes", tags: "All tags", branch: (name) => `${name} subtopics`, count: (n) => `${n} ${n === 1 ? "note" : "notes"}`,
    empty: "No public notes have been published.", noMatch: "No notes match these filters.",
    missing: "Note not found", unavailable: "The link may be incorrect, or the note may have been withdrawn.",
  },
};

const topics = new Map(learningData.categories.map((topic) => [topic.id, topic]));
const publishedNotes = learningData.notes
  .filter((note) => note.visibility === "public" && note.status === "published")
  .sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""));
const noteById = new Map(publishedNotes.map((note) => [note.id, note]));
const allTags = [...new Set(publishedNotes.flatMap((note) => note.tags || []))];
let activeTopic = "";
const collapsedTopics = new Set();
const topicIndicator = learningNode("span", "", "learning-topic-indicator");
topicIndicator.setAttribute("aria-hidden", "true");
const topicLayout = new ResizeObserver(positionTopicIndicator);

function positionTopicIndicator() {
  const selected = learning.categories.querySelector('[aria-pressed="true"]');
  if (!selected) return;
  const branch = selected.closest(".learning-topic-branch");
  const anchor = branch?.inert ? branch.previousElementSibling.firstElementChild : selected;
  const bounds = anchor.getBoundingClientRect();
  const container = learning.categories.getBoundingClientRect();
  topicIndicator.style.transform = `translate(${bounds.right - container.left - 12}px, ${bounds.top - container.top + (bounds.height - 5) / 2}px)`;
}

function learningLanguage() {
  return document.documentElement.lang === "en" ? "en" : "zh";
}

function learningNode(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function topicName(id, language) {
  const topic = topics.get(id);
  return topic?.[language] || topic?.zh || "";
}

function topicButton(id, label) {
  const button = learningNode("button", label);
  button.type = "button";
  button.dataset.topic = id;
  button.dataset.press = "";
  button.setAttribute("aria-pressed", String(id === activeTopic));
  return button;
}

function renderTopics() {
  const language = learningLanguage();
  const tree = learningNode("ul", "", "learning-topics");
  const all = learningNode("li");
  all.append(topicButton("", learningCopy[language].all));
  tree.append(all);
  for (const topic of learningData.categories.filter((item) => !item.parentId)) {
    const item = learningNode("li");
    const label = topicName(topic.id, language);
    const row = learningNode("div", "", "learning-topic-row");
    row.append(topicButton(topic.id, label));
    item.append(row);
    const children = learningNode("ul");
    for (const child of learningData.categories.filter((item) => item.parentId === topic.id)) {
      const branch = learningNode("li");
      branch.append(topicButton(child.id, topicName(child.id, language)));
      children.append(branch);
    }
    if (children.childElementCount) {
      const branch = learningNode("div", "", "learning-topic-branch");
      branch.id = `learning-branch-${topic.id}`;
      branch.inert = collapsedTopics.has(topic.id);
      branch.append(children);
      const toggle = learningNode("button", "", "learning-topic-toggle");
      toggle.type = "button";
      toggle.dataset.branch = topic.id;
      toggle.setAttribute("aria-label", learningCopy[language].branch(label));
      toggle.setAttribute("aria-controls", branch.id);
      toggle.setAttribute("aria-expanded", String(!branch.inert));
      row.append(toggle);
      item.append(branch);
    }
    tree.append(item);
  }
  learning.categories.replaceChildren(tree, topicIndicator);
  topicLayout.disconnect();
  topicLayout.observe(tree);
  for (const branch of tree.querySelectorAll(".learning-topic-branch")) topicLayout.observe(branch);
  positionTopicIndicator();
}

function noteMeta(note, language) {
  return [
    topicName(note.categoryId, language),
    note.updatedAt || note.createdAt,
  ].filter(Boolean).join(" · ");
}

function noteLink(note, language) {
  const item = learningNode("li", "", "learning-note");
  const meta = noteMeta(note, language);
  if (meta) item.append(learningNode("p", meta, "learning-meta"));
  const heading = learningNode("h3");
  const link = learningNode("a", note.title);
  link.href = `#note/${encodeURIComponent(note.id)}`;
  link.lang = "zh-CN";
  heading.append(link);
  item.append(heading);
  if (note.summary) {
    const summary = learningNode("p", note.summary);
    summary.lang = "zh-CN";
    item.append(summary);
  }
  if (note.tags?.length) {
    const tags = learningNode("ul", "", "learning-tags");
    tags.setAttribute("role", "list");
    tags.lang = "zh-CN";
    for (const tag of note.tags) tags.append(learningNode("li", tag));
    item.append(tags);
  }
  return item;
}

function renderNotes() {
  const language = learningLanguage();
  const words = learningCopy[language];
  const terms = learning.search.value.normalize("NFKC").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const tag = learning.tag.value;
  const fragment = document.createDocumentFragment();
  let count = 0;
  for (const note of publishedNotes) {
    if (activeTopic && activeTopic !== note.categoryId && activeTopic !== topics.get(note.categoryId)?.parentId) continue;
    if (tag && !note.tags?.includes(tag)) continue;
    const text = [note.title, note.summary, ...(note.tags || [])].join(" ").normalize("NFKC").toLowerCase();
    if (!terms.every((term) => text.includes(term))) continue;
    fragment.append(noteLink(note, language));
    count++;
  }
  learning.notes.replaceChildren(fragment);
  learning.count.textContent = words.count(count);
  learning.empty.hidden = count > 0;
  learning.empty.querySelector("p").textContent = publishedNotes.length ? words.noMatch : words.empty;
  learning.reset.disabled = !(activeTopic || tag || learning.search.value);
}

function selectTopic(id) {
  const changed = activeTopic !== id;
  activeTopic = id;
  for (const button of learning.categories.querySelectorAll("[data-topic]")) {
    button.setAttribute("aria-pressed", String(button.dataset.topic === activeTopic));
  }
  positionTopicIndicator();
  return changed;
}

function fadeNotes() {
  playSiteMotion(learning.empty.hidden ? learning.notes : learning.empty, [
    { opacity: .55 }, { opacity: 1 },
  ], "--motion-enter", "--ease-settle");
}

function renderReading(focus = false) {
  const hash = location.hash;
  const isDetail = hash.startsWith("#note/");
  learning.listView.hidden = isDetail;
  learning.detail.hidden = !isDetail;
  learning.detail.parentElement.setAttribute("aria-labelledby", isDetail ? learning.title.id : "notes");
  if (!isDetail) {
    if (focus && hash === "#notes") document.querySelector("#notes").focus();
    return;
  }

  let note;
  try {
    note = noteById.get(decodeURIComponent(hash.slice(6)));
  } catch {
    // A malformed note link uses the normal missing-note view.
  }
  const language = learningLanguage();
  const words = learningCopy[language];
  learning.title.textContent = note?.title || words.missing;
  learning.title.lang = note ? "zh-CN" : document.documentElement.lang;
  learning.body.lang = learning.title.lang;
  learning.meta.textContent = note ? noteMeta(note, language) : "";
  learning.meta.hidden = !learning.meta.textContent;
  learning.body.replaceChildren(note
    ? renderLearningMarkdown(note.markdown)
    : learningNode("p", words.unavailable));
  if (focus) learning.title.focus();
}

function refreshLearningLanguage() {
  const tag = learning.tag.value;
  const words = learningCopy[learningLanguage()];
  learning.tag.replaceChildren(new Option(words.tags, ""), ...allTags.map((name) => new Option(name, name)));
  learning.tag.value = tag || "";
  learning.tag.disabled = !allTags.length;
  renderTopics();
  renderNotes();
  renderReading();
}

learning.categories.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-branch]");
  if (toggle) {
    const id = toggle.dataset.branch;
    const branch = document.getElementById(toggle.getAttribute("aria-controls"));
    const isOpen = branch.inert;
    if (isOpen) collapsedTopics.delete(id);
    else collapsedTopics.add(id);
    toggle.setAttribute("aria-expanded", String(isOpen));
    branch.inert = !isOpen;
    positionTopicIndicator();
    return;
  }
  const button = event.target.closest("button[data-topic]");
  if (!button) return;
  const changed = selectTopic(button.dataset.topic);
  if (location.hash.startsWith("#note/")) location.hash = "notes";
  renderNotes();
  if (changed) fadeNotes();
});
learning.search.addEventListener("input", renderNotes);
learning.tag.addEventListener("change", renderNotes);
learning.reset.addEventListener("click", () => {
  const changed = selectTopic("");
  learning.search.value = "";
  learning.tag.value = "";
  renderNotes();
  if (changed) fadeNotes();
  learning.search.focus();
});
window.addEventListener("hashchange", () => {
  const wasReading = !learning.detail.hidden;
  renderReading(true);
  const isReading = !learning.detail.hidden;
  if (wasReading !== isReading) {
    playSiteMotion(isReading ? learning.detail : learning.listView, [
      { opacity: .8 }, { opacity: 1 },
    ], "--motion-state", "--ease-settle");
  }
});
new MutationObserver(refreshLearningLanguage).observe(document.documentElement, {
  attributes: true, attributeFilter: ["lang"],
});
refreshLearningLanguage();
if (location.hash.startsWith("#note/")) renderReading(true);
