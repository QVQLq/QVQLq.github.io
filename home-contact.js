const homeContactText = {
  zh: {
    email: "复制邮箱", github: "打开 GitHub", pending: "待公布",
    copied: "已复制邮箱", failed: "复制失败，请重试",
  },
  en: {
    email: "Copy email", github: "Open GitHub", pending: "Coming soon",
    copied: "Email copied", failed: "Could not copy. Try again.",
  },
};

const emailAddress = contactData.email.trim();
const githubUrl = /^https:\/\/github\.com\/[^\s/]/i.test(contactData.githubUrl)
  ? contactData.githubUrl : "";
const homeContact = document.createElement("div");
homeContact.className = "home-contact";
homeContact.id = "home-contact-actions";
homeContact.inert = true;
homeContact.innerHTML = `
  <button type="button" class="home-contact-action" data-press data-method="email">
    ${icon("mail")}<span class="home-contact-hint" aria-hidden="true"></span>
  </button>
  <${githubUrl ? "a" : "button"} class="home-contact-action" data-press data-method="github">
    ${icon("code")}<span class="home-contact-hint" aria-hidden="true"></span>
  </${githubUrl ? "a" : "button"}>
  <span class="home-contact-status" role="status"></span>
`;
dock.after(homeContact);
const emailAction = homeContact.querySelector('[data-method="email"]');
const githubAction = homeContact.querySelector('[data-method="github"]');
const contactStatus = homeContact.querySelector('[role="status"]');
if (!emailAddress) emailAction.setAttribute("aria-disabled", "true");
if (githubUrl) {
  githubAction.href = githubUrl;
  githubAction.target = "_blank";
  githubAction.rel = "noopener noreferrer";
} else {
  githubAction.type = "button";
  githubAction.setAttribute("aria-disabled", "true");
}

function homeContactLabel(action, message) {
  action.setAttribute("aria-label", message);
  action.querySelector(".home-contact-hint").textContent = message;
}

function updateHomeContactLabels() {
  const text = homeContactText[state.language];
  homeContactLabel(emailAction, emailAddress ? text.email : `${text.email} · ${text.pending}`);
  homeContactLabel(githubAction, githubUrl ? text.github : `GitHub · ${text.pending}`);
}

function positionHomeContact() {
  if (homeContact.inert) return;
  const anchor = contactButton.getBoundingClientRect();
  const center = anchor.left + anchor.width / 2;
  homeContact.style.left = `${center}px`;
  homeContact.style.top = `${anchor.top - 12}px`;
  homeContact.style.setProperty("--contact-hit-width", `${anchor.width + 24}px`);
  homeContact.classList.toggle("hint-left", innerWidth - center < 150);
}

let contactCloseTimer;

function setHomeContact(open, returnFocus = false) {
  clearTimeout(contactCloseTimer);
  homeContact.inert = !open;
  contactButton.setAttribute("aria-expanded", String(open));
  if (open) {
    updateHomeContactLabels();
    positionHomeContact();
  }
  homeContact.classList.toggle("is-open", open);
  if (!open && returnFocus) contactButton.focus();
}

contactButton.addEventListener("pointerenter", (event) => {
  if (event.pointerType === "mouse") setHomeContact(true);
});
homeContact.addEventListener("pointerenter", () => clearTimeout(contactCloseTimer));

function queueContactClose(event) {
  if (event.pointerType !== "mouse") return;
  clearTimeout(contactCloseTimer);
  contactCloseTimer = setTimeout(() => {
    if (!homeContact.matches(":hover") && !contactButton.matches(":hover") &&
        !homeContact.querySelector(":focus-visible")) setHomeContact(false);
  }, 320);
}
contactButton.addEventListener("pointerleave", queueContactClose);
homeContact.addEventListener("pointerleave", queueContactClose);
contactButton.addEventListener("click", (event) => {
  if (event.pointerType === "mouse" && !homeContact.inert) return;
  setHomeContact(homeContact.inert);
});
document.addEventListener("pointerdown", (event) => {
  if (!homeContact.inert && !homeContact.contains(event.target) && !contactButton.contains(event.target)) {
    setHomeContact(false);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !homeContact.inert) {
    event.preventDefault();
    setHomeContact(false, true);
  }
});
emailAction.addEventListener("click", async () => {
  if (!emailAddress) return;
  const text = homeContactText[state.language];
  let message;
  try {
    await navigator.clipboard.writeText(emailAddress);
    message = text.copied;
  } catch {
    message = text.failed;
  }
  contactStatus.textContent = message;
  homeContactLabel(emailAction, message);
});
window.addEventListener("resize", positionHomeContact);
window.addEventListener("scroll", positionHomeContact, { passive: true });
new ResizeObserver(positionHomeContact).observe(dock);
new MutationObserver(() => {
  if (dock.classList.contains("is-collapsed") && !homeContact.inert) setHomeContact(false);
}).observe(dock, { attributes: true, attributeFilter: ["class"] });
new MutationObserver(updateHomeContactLabels).observe(root, { attributes: true, attributeFilter: ["lang"] });
updateHomeContactLabels();
