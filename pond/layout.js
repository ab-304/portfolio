// Shared header, footer and helpers for every page.
{
  const S = window.SITE;
  const pages = [["index.html", "Home"], ["about.html", "About"], ["projects.html", "Projects"], ["experience.html", "Experience"], ["contact.html", "Contact"]];
  let here = location.pathname.split("/").pop() || "index.html";
  if (here === "project.html") here = "projects.html";
  const links = cls => pages.map(([h, t]) => `<a href="${h}"${h === here ? ` class="${cls}" aria-current="page"` : ""}>${t}</a>`).join("");

  window.esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  window.tags = list => `<ul class="tags">${list.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  window.ICONS = {
    mail: '<rect x="8" y="16" width="48" height="34" rx="3"/><path d="M8 19 32 36 56 19"/><path d="M46 42v8a5 5 0 0 1-10 0"/>',
    bridge: '<path d="M4 46h56M8 46Q32 12 56 46M18 46V32M26 46V25M38 46V25M46 46V32"/>',
    bowl: '<path d="M8 32h48a24 24 0 0 1-48 0Z"/><path d="M24 24q-4-6 0-12M32 24q-4-6 0-12M40 24q-4-6 0-12"/>',
    tag: '<path d="M8 30 30 8h24v24L32 54Z"/><circle cx="44" cy="18" r="3.5"/><path d="M20 40a8 8 0 1 0 6-12"/>'
  };
  window.cover = (p, i, big) => `<div class="cover">${p.team ? '<span class="badge">Team project</span>' : '<span class="badge ghost">Solo project</span>'}<span class="num">${String(i + 1).padStart(2, "0")}</span><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[p.icon]}</svg></div>`;

  document.querySelector("header").innerHTML = `<div class="wrap">
    <a class="logo" href="index.html" aria-label="Aishwarya Baliga B, home">AB<i>.</i></a>
    <nav aria-label="Main">${links("on")}</nav>
    <a class="btn solid hire" href="contact.html">Let's talk</a></div>`;
  const ft = document.querySelector("footer"); if (ft) ft.innerHTML = `<div class="wrap">
    <span>© ${new Date().getFullYear()} Aishwarya Baliga B · Mangaluru, India</span>
    <nav aria-label="Footer">${links("on")}<a href="${S.github}">GitHub</a><a href="${S.linkedin}">LinkedIn</a></nav></div>`;

  // red spotlight that follows the pointer inside tiles
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => {
    const t = e.target.closest?.(".tile"); if (!t) return;
    const r = t.getBoundingClientRect();
    t.style.setProperty("--mx", e.clientX - r.left + "px"); t.style.setProperty("--my", e.clientY - r.top + "px");
  });
}
