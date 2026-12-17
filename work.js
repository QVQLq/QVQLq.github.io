const workLog = document.querySelector("#work-log");
const workEmpty = document.querySelector("#work-empty");
const revealedWorkRecords = new Set();
const workObserver = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
  entries.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
  let delay = 0;
  for (const { target, isIntersecting, boundingClientRect } of entries) {
    if (!isIntersecting && boundingClientRect.bottom > 0) continue;
    target.style.setProperty("--work-delay", `${isIntersecting ? delay : 0}ms`);
    target.classList.remove("work-pending");
    revealedWorkRecords.add(target.id);
    workObserver.unobserve(target);
    if (isIntersecting) delay = Math.min(delay + 100, 300);
  }
}, { rootMargin: "0px 0px -4% 0px" });

function workDate(record) {
  return /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(record.sortDate || "") ? record.sortDate : "";
}

const orderedWorkRecords = [...workRecords].sort((first, second) =>
  workDate(second).localeCompare(workDate(first)));

function renderWorkLog() {
  const language = document.documentElement.lang === "en" ? "en" : "zh";
  const text = (value) => typeof value === "string" ? value.trim() :
    value?.[language]?.trim() || value?.[language === "zh" ? "en" : "zh"]?.trim() || "";
  const fragment = document.createDocumentFragment();
  for (const record of orderedWorkRecords) {
    const title = text(record.title);
    if (!title) continue;

    const article = document.createElement("article");
    article.className = "work-record";
    article.id = `work-${record.id}`;
    const period = text(record.period) || workDate(record);
    if (period) {
      const meta = document.createElement("p");
      meta.className = "resume-meta";
      meta.textContent = period;
      article.append(meta);
    }

    const heading = document.createElement("h2");
    heading.textContent = title;
    article.append(heading);

    const context = text(record.context);
    if (context) {
      const summary = document.createElement("p");
      summary.textContent = context;
      article.append(summary);
    }

    const contributions = (record.contributions || []).map(text).filter(Boolean);
    if (contributions.length) {
      const list = document.createElement("ul");
      list.className = "resume-list";
      for (const contribution of contributions) {
        const item = document.createElement("li");
        item.textContent = contribution;
        list.append(item);
      }
      article.append(list);
    }
    fragment.append(article);
  }
  workEmpty.hidden = fragment.childElementCount > 0;
  if (workObserver) workObserver.disconnect();
  workLog.replaceChildren(fragment);
  if (!workObserver || reducedMotion.matches) return;
  for (const article of workLog.children) {
    if (revealedWorkRecords.has(article.id)) continue;
    article.classList.add("work-pending");
    workObserver.observe(article);
  }
}

new MutationObserver(renderWorkLog).observe(document.documentElement, {
  attributes: true, attributeFilter: ["lang"],
});
renderWorkLog();
