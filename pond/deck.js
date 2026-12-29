// One page, many sections. The mouse wheel, arrow keys, swipes and the dots move between them;
// a big koi swims across and the next section appears behind it.
{
  const S = window.SITE, $ = id => document.getElementById(id);
  const order = ["home", "about", "projects", "experience", "contact"];
  const names = { home: "Home", about: "About", projects: "Projects", experience: "Experience", contact: "Contact" };
  const panels = Object.fromEntries([...document.querySelectorAll(".panel")].map(p => [p.dataset.id, p]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- content ----
  $("grid").innerHTML = S.projects.map((p, i) => `
    <a class="tile pcard" href="#project-${p.id}" style="--n:${i}">${cover(p, i)}
      <div class="pbody"><h3>${esc(p.name)}</h3><p>${esc(p.short)}</p>${tags(p.tags)}</div></a>`).join("");
  $("skills").innerHTML = S.skills.map((g, i) => `<div class="tile" style="--n:${i + 3}"><h3>${esc(g.group)}</h3>${tags(g.items)}</div>`).join("");
  $("timeline").innerHTML = S.timeline.map((t, i) => `<li class="tile" style="--n:${i}">
    <div class="when">${esc(t.when)}<span class="kind">${esc(t.kind)}</span></div>
    <div><h3>${esc(t.role)}</h3><p class="org">${esc(t.org)}</p><p>${esc(t.desc)}</p></div></li>`).join("");
  const li = ([b, s]) => `<li><b>${esc(b)}</b><span>${esc(s)}</span></li>`;
  $("ach").innerHTML = S.achievements.map(li).join("");
  $("cert").innerHTML = S.certifications.map(li).join("");
  $("li").href = S.linkedin; $("gh").href = S.github; $("year").textContent = new Date().getFullYear();
  $("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(S.email); $("copied").textContent = "Copied " + S.email; }
    catch { $("copied").textContent = "Couldn't copy: select the address above instead."; }
  });
  const renderProject = id => {
    const list = S.projects, i = Math.max(0, list.findIndex(p => p.id === id));
    const p = list[i], prev = list[(i + list.length - 1) % list.length], next = list[(i + 1) % list.length];
    $("project").innerHTML = `
      <div class="head" style="padding-bottom:24px">
        <a class="crumb" href="#projects">← All projects</a>
        <h1>${esc(p.name)}</h1>
        <p>${esc(p.short)}</p>
      </div>
      <div class="phead">
        <div class="tile" style="--n:0;display:flex;flex-direction:column;justify-content:space-between;gap:24px">
          <div><span class="kicker">${p.team ? "Team project" : "Solo project"}</span><p style="font-size:18px;color:#ddd5d7">${esc(p.overview)}</p></div>
          <div class="row"><a class="btn solid" href="${esc(p.code)}" target="_blank" rel="noopener">View code on GitHub</a>${p.demo ? `<a class="btn" href="${esc(p.demo)}" target="_blank" rel="noopener">Live demo</a>` : ""}</div>
        </div>
        <div style="--n:1">${cover(p, i)}</div>
      </div>
      <div class="stats">${p.stats.map(([b, s], k) => `<div class="tile" style="--n:${k + 2}"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("")}</div>
      <div class="cols">
        <div class="tile" style="--n:4"><h2>What I built</h2><ul class="points">${p.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
        <div class="tile side" style="--n:5"><div><h3>Tech stack</h3>${tags(p.tags)}</div>
          <div><h3>Links</h3><div class="row"><a class="more" href="${esc(p.code)}" target="_blank" rel="noopener">GitHub repository →</a>${p.demo ? `<a class="more" href="${esc(p.demo)}" target="_blank" rel="noopener">Live site →</a>` : ""}</div></div></div>
      </div>
      <section class="pnav">
        <a class="tile" href="#project-${prev.id}" style="--n:6"><span>← Previous project</span><b>${esc(prev.name)}</b></a>
        <a class="tile next" href="#project-${next.id}" style="--n:7"><span>Next project →</span><b>${esc(next.name)}</b></a>
      </section>`;
    return i;
  };

  // portrait tilts toward the pointer
  const st = $("stand");
  if (matchMedia("(hover: hover)").matches && !reduce) {
    st.addEventListener("pointermove", e => {
      const r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      st.style.setProperty("--ry", x * 10 + "deg"); st.style.setProperty("--rx", -y * 6 + "deg");
    });
    st.addEventListener("pointerleave", () => { st.style.setProperty("--ry", "0deg"); st.style.setProperty("--rx", "0deg"); });
  }

  // ---- dots on the right ----
  $("dots").innerHTML = order.map(id => `<a href="#${id === "home" ? "home" : id}" data-go="${id}"><span>${names[id]}</span></a>`).join("");

  // ---- moving ----
  const parse = h => {
    h = (h || "").replace(/^#/, "");
    if (h.startsWith("project-")) return { id: "project", pid: h.slice(8) };
    return { id: order.includes(h) ? h : "home" };
  };
  const rank = t => t.id === "project" ? order.indexOf("projects") + .5 + S.projects.findIndex(p => p.id === t.pid) * .01 : order.indexOf(t.id);
  const hashOf = t => t.id === "project" ? "project-" + t.pid : t.id;
  let cur = null, moving = false, lockUntil = 0;

  const show = (p, on) => { p.classList.toggle("on", on); p.setAttribute("aria-hidden", on ? "false" : "true"); p.style.clipPath = ""; };
  const mark = t => {
    document.querySelectorAll("#dots a").forEach(a => a.classList.toggle("on", a.dataset.go === (t.id === "project" ? "projects" : t.id)));
    document.title = (t.id === "home" ? "Aishwarya Baliga B · AI & full-stack developer" : `${t.id === "project" ? S.projects.find(p => p.id === t.pid)?.name || "Project" : names[t.id]} · Aishwarya Baliga B`);
  };

  const go = (t, push = true) => {
    if (moving) return;
    if (cur && cur.id === t.id && cur.pid === t.pid) return;
    if (t.id === "project") t.pid = S.projects[renderProject(t.pid)].id;
    const from = cur && panels[cur.id], to = panels[t.id];
    const dir = cur && rank(t) < rank(cur) ? -1 : 1;
    if (push && location.hash.slice(1) !== hashOf(t)) history.pushState(null, "", "#" + hashOf(t));
    mark(t); window.pond?.setHome(t.id === "home");
    // project to project reuses one panel: swap the content straight away under the koi
    const same = from === to;
    to.scrollTop = 0;
    if (!cur || !window.pond || reduce) {
      if (from && !same) show(from, false);
      show(to, true); cur = t; lockUntil = performance.now() + 400; return;
    }
    moving = true;
    if (!same) { to.classList.add("on"); to.style.clipPath = dir > 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)"; }
    window.pond.carry(dir, (pts, d) => {
      if (same) return;
      const edge = pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",");
      const W = innerWidth, H = innerHeight;
      // the new section sits on the side the koi has already passed
      const behind = d > 0 ? `polygon(-50px -50px,${edge},-50px ${H + 50}px)` : `polygon(${edge},${W + 50}px ${H + 50}px,${W + 50}px -50px)`;
      const ahead = d > 0 ? `polygon(${edge},${W + 50}px ${H + 50}px,${W + 50}px -50px)` : `polygon(-50px -50px,${edge},-50px ${H + 50}px)`;
      to.style.clipPath = behind; from.style.clipPath = ahead;
    }, () => {
      if (!same) show(from, false);
      show(to, true); to.focus({ preventScroll: true });
      cur = t; moving = false; lockUntil = performance.now() + 450;
    });
  };
  const step = d => {
    if (!cur) return;
    let i = cur.id === "project" ? order.indexOf("projects") + (d > 0 ? 1 : 0) : order.indexOf(cur.id) + d;
    if (cur.id === "project" && d < 0) i = order.indexOf("projects");
    if (i < 0 || i >= order.length) return;
    go({ id: order[i] });
  };

  // links to sections inside the page
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); go(parse(a.getAttribute("href")));
  });
  addEventListener("popstate", () => go(parse(location.hash), false));

  const panel = () => cur && panels[cur.id];
  const atBottom = p => p.scrollTop + p.clientHeight >= p.scrollHeight - 2;
  const atTop = p => p.scrollTop <= 1;
  const ready = () => !moving && performance.now() > lockUntil;

  // wheel: scroll a long section to its end first, then a further push moves on
  // after a move, wait for the wheel to go quiet so one long trackpad flick can't skip a section
  let push = 0, pushT = 0, lastWheel = 0, quiet = true;
  addEventListener("wheel", e => {
    const p = panel(); if (!p) return;
    const now0 = performance.now(), gap = now0 - lastWheel; lastWheel = now0;
    if (!ready()) { quiet = false; e.preventDefault(); return; }
    if (!quiet) { if (gap > 220) quiet = true; else { e.preventDefault(); return; } }
    const d = Math.sign(e.deltaY); if (!d || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const edge = d > 0 ? atBottom(p) : atTop(p);
    if (!edge) { push = 0; return; }
    e.preventDefault();
    const now = performance.now(); if (now - pushT > 300) push = 0; pushT = now;
    push += Math.min(120, Math.abs(e.deltaY));
    if (push > 60) { push = 0; quiet = false; step(d); }
  }, { passive: false });

  addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const p = panel(); if (!p) return;
    const k = e.key;
    if (k === "ArrowRight") { e.preventDefault(); if (ready()) step(1); return; }
    if (k === "ArrowLeft") { e.preventDefault(); if (ready()) step(-1); return; }
    const down = k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey && e.target.tagName !== "BUTTON");
    const up = k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey);
    if (!down && !up) return;
    e.preventDefault(); if (!ready()) return;
    const big = k !== "ArrowDown" && k !== "ArrowUp";
    if (down && !atBottom(p)) p.scrollBy({ top: big ? p.clientHeight * .85 : 120, behavior: reduce ? "auto" : "smooth" });
    else if (up && !atTop(p)) p.scrollBy({ top: -(big ? p.clientHeight * .85 : 120), behavior: reduce ? "auto" : "smooth" });
    else step(down ? 1 : -1);
  });

  // swipe up at the end of a section for the next one, down at the top for the previous
  let ty = 0, tx = 0, tEdgeTop = false, tEdgeBottom = false;
  addEventListener("touchstart", e => {
    const p = panel(); if (!p) return;
    ty = e.touches[0].clientY; tx = e.touches[0].clientX; tEdgeTop = atTop(p); tEdgeBottom = atBottom(p);
  }, { passive: true });
  addEventListener("touchend", e => {
    if (!ready()) return;
    const dy = e.changedTouches[0].clientY - ty, dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dy) < 60 || Math.abs(dx) > Math.abs(dy)) return;
    if (dy < 0 && tEdgeBottom) step(1); else if (dy > 0 && tEdgeTop) step(-1);
  }, { passive: true });

  // start where the link points
  const first = parse(location.hash);
  window.pond?.jumpHome(first.id === "home");
  go(first, false);
}
