// The pond: water, light, koi, lily pads, petals and ripples, drawn on one canvas.
// Options come from window.POND before this script loads:
//   name: text drawn under the water (home page only)
//   fish: how many koi
//   ambient: true behind the inner pages (quieter, darker)
//   onLayout(nameCenterY, fontSize): lets the page line its text up with the name
{
  const cv = document.getElementById("pond");
  if (cv) {
    const ctx = cv.getContext("2d");
    const opt = Object.assign({ name: "", fish: 9, ambient: false, onLayout: null }, window.POND || {});
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
    let W = 0, H = 0, S = 1, DPR = 1, t = 0, last = 0, raf = 0;
    let floor, cloud, shade, causPat, nameC = null, nameY = 0;
    const fish = [], pads = [], petals = [], ripples = [], food = [];
    const ptr = { x: -9999, y: -9999 };

    // ---- static layers, rebuilt on resize ----
    const layer = () => { const c = document.createElement("canvas"); c.width = W * DPR; c.height = H * DPR; const g = c.getContext("2d"); g.scale(DPR, DPR); return [c, g]; };

    const makeFloor = () => {
      const [c, g] = layer();
      const grd = g.createLinearGradient(0, 0, W * .4, H);
      grd.addColorStop(0, "#4fa9c4"); grd.addColorStop(.45, "#1f7096"); grd.addColorStop(1, "#0c3f63");
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      // pebbles and soft shapes on the pond floor
      for (let i = 0; i < 70; i++) {
        const x = rnd(0, W), y = rnd(0, H), r = rnd(10, 46) * S;
        g.fillStyle = `rgba(${Math.random() < .5 ? "8,40,64" : "180,225,235"},${rnd(.04, .1)})`;
        g.beginPath(); g.ellipse(x, y, r, r * rnd(.55, .85), rnd(0, TAU), 0, TAU); g.fill();
      }
      return c;
    };
    const makeClouds = () => {
      const [c, g] = layer();
      for (let i = 0; i < 16; i++) {
        const x = rnd(0, W), y = rnd(0, H), r = rnd(90, 260) * S;
        const rg = g.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, "rgba(255,255,255,.55)"); rg.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill();
      }
      return c;
    };
    const makeShade = () => {
      const [c, g] = layer();
      const rg = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .78);
      rg.addColorStop(0, "rgba(4,24,40,0)"); rg.addColorStop(1, `rgba(4,24,40,${opt.ambient ? .75 : .55})`);
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
      if (opt.ambient) { g.fillStyle = "rgba(6,30,50,.35)"; g.fillRect(0, 0, W, H); }
      return c;
    };
    // a tileable web of bright lines, like sunlight through ripples
    const makeCaustics = () => {
      const n = 256, c = document.createElement("canvas"); c.width = c.height = n;
      const g = c.getContext("2d"), img = g.createImageData(n, n), d = img.data;
      const waves = [[1, 2, .3], [3, -1, 1.7], [-2, 3, 4.1], [4, 1, 2.2], [-1, -4, 5.3], [2, -3, .9]];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let v = 0; for (const [a, b, p] of waves) v += Math.sin(TAU * (a * x + b * y) / n + p);
        const k = Math.max(0, 1 - Math.abs(v) / 1.1) ** 5, i = (y * n + x) * 4;
        d[i] = 220; d[i + 1] = 248; d[i + 2] = 255; d[i + 3] = k * 255;
      }
      g.putImageData(img, 0, 0);
      return ctx.createPattern(c, "repeat");
    };
    const makeName = () => {
      if (!opt.name) return;
      const fs = Math.min(W * .19, H * .25, 240);
      nameY = H * .47;
      const f = `600 ${fs}px "Cormorant Garamond", Georgia, serif`;
      const m = document.createElement("canvas").getContext("2d"); m.font = f;
      const w = m.measureText(opt.name).width + fs * .4, h = fs * 1.3;
      nameC = document.createElement("canvas"); nameC.width = w * DPR; nameC.height = h * DPR;
      const g = nameC.getContext("2d"); g.scale(DPR, DPR);
      g.font = f; g.textAlign = "center"; g.textBaseline = "middle";
      const gr = g.createLinearGradient(0, h * .2, 0, h * .85);
      gr.addColorStop(0, "#fffaf0"); gr.addColorStop(1, "#f3cf8e");
      g.shadowColor = "rgba(6,40,60,.45)"; g.shadowBlur = fs * .06; g.shadowOffsetY = fs * .03;
      g.fillStyle = gr; g.fillText(opt.name, w / 2, h / 2);
      nameC.w = w; nameC.h = h;
      opt.onLayout?.(nameY, fs);
    };

    // ---- koi ----
    const PAL = [
      ["#fbf6ec", ["#ff6b1f", "#e8361c"]], ["#ff8a2b", ["#fff4e2", "#d9401b"]], ["#fbf6ec", ["#1d1d22", "#ff7a26"]],
      ["#ffb13d", ["#ffe2a6", "#ff8a2b"]], ["#f2efe8", ["#e8361c", "#e8361c"]], ["#ff6b1f", ["#1d1d22", "#fff4e2"]]
    ];
    class Koi {
      constructor() {
        this.len = rnd(70, 115) * S * (opt.ambient ? .9 : 1); this.n = 12; this.seg = this.len / this.n;
        this.x = rnd(W * .1, W * .9); this.y = rnd(H * .1, H * .9); this.a = rnd(0, TAU);
        this.v = this.base = rnd(.55, 1); this.turn = 0; this.wob = rnd(0, TAU);
        [this.col, this.spot] = PAL[Math.floor(Math.random() * PAL.length)];
        this.spots = Array.from({ length: 4 }, () => ({ i: Math.floor(rnd(1, 9)), s: rnd(-.6, .6), r: rnd(.5, .95), c: this.spot[Math.random() < .6 ? 0 : 1] }));
        this.p = Array.from({ length: this.n }, (_, i) => ({ x: this.x - Math.cos(this.a) * this.seg * i, y: this.y - Math.sin(this.a) * this.seg * i }));
      }
      update(dt) {
        this.turn += rnd(-.05, .05); this.turn *= .97;
        let want = this.a + this.turn * 2, speed = this.base;
        // food pulls nearby fish
        let best = null, bd = 520 * S;
        for (const f of food) { const d = Math.hypot(f.x - this.x, f.y - this.y); if (d < bd) { bd = d; best = f; } }
        if (best) { want = Math.atan2(best.y - this.y, best.x - this.x); speed = 2.1; if (bd < 12 * S) { best.eaten = true; ripples.push({ x: best.x, y: best.y, r: 4 * S, max: 34 * S, v: .9 }); } }
        // swim away from the cursor or finger
        const pd = Math.hypot(this.x - ptr.x, this.y - ptr.y), scare = 170 * S;
        if (pd < scare) { want = Math.atan2(this.y - ptr.y, this.x - ptr.x); speed = 2.4 + 2.4 * (1 - pd / scare); this.scared = 40; }
        else if (this.scared > 0) { this.scared -= dt; speed = Math.max(speed, 1.8); }
        // stay in the pond
        const m = 70 * S;
        if (this.x < m || this.x > W - m || this.y < m || this.y > H - m) want = Math.atan2(H / 2 - this.y, W / 2 - this.x);
        let da = ((want - this.a + Math.PI) % TAU + TAU) % TAU - Math.PI;
        const turnRate = pd < scare ? .14 : .05;
        this.a += Math.max(-turnRate, Math.min(turnRate, da)) * dt;
        this.v += (speed - this.v) * .03 * dt;
        this.wob += dt * (.12 + this.v * .1);
        const side = Math.sin(this.wob) * .6;
        this.x += (Math.cos(this.a) * this.v - Math.sin(this.a) * side * .3) * dt * S;
        this.y += (Math.sin(this.a) * this.v + Math.cos(this.a) * side * .3) * dt * S;
        this.follow();
      }
      follow() {
        this.p[0].x = this.x; this.p[0].y = this.y;
        for (let i = 1; i < this.n; i++) {
          const a = this.p[i - 1], b = this.p[i], d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          b.x = a.x + (b.x - a.x) / d * this.seg; b.y = a.y + (b.y - a.y) / d * this.seg;
        }
      }
      place(x, y, a, len) {
        this.len = len; this.seg = len / this.n; this.x = x; this.y = y; this.a = a;
        this.p.forEach((p, i) => { p.x = x - Math.cos(a) * this.seg * i; p.y = y - Math.sin(a) * this.seg * i; });
      }
      outline(g) {
        const P = this.p, n = this.n, L = [], R = [];
        for (let i = 0; i < n; i++) {
          const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], an = Math.atan2(a.y - b.y, a.x - b.x);
          const u = i / (n - 1), w = this.len * .12 * (u < .25 ? .6 + 1.6 * u : 1 - (u - .25) / .75 * .82);
          L.push([P[i].x + Math.cos(an + Math.PI / 2) * w, P[i].y + Math.sin(an + Math.PI / 2) * w]);
          R.push([P[i].x + Math.cos(an - Math.PI / 2) * w, P[i].y + Math.sin(an - Math.PI / 2) * w]);
        }
        const hx = P[0].x + Math.cos(this.a) * this.len * .07, hy = P[0].y + Math.sin(this.a) * this.len * .07;
        g.beginPath(); g.moveTo(L[0][0], L[0][1]); g.quadraticCurveTo(hx, hy, R[0][0], R[0][1]);
        for (let i = 1; i < n; i++) g.lineTo(R[i][0], R[i][1]);
        for (let i = n - 1; i >= 1; i--) g.lineTo(L[i][0], L[i][1]);
        g.closePath();
      }
      tail(g) {
        const P = this.p, e = P[this.n - 1], f = P[this.n - 3], an = Math.atan2(e.y - f.y, e.x - f.x), fl = Math.sin(this.wob * 1.6) * .35;
        const l = this.len * .26;
        g.beginPath(); g.moveTo(e.x, e.y);
        g.quadraticCurveTo(e.x + Math.cos(an + .5 + fl) * l, e.y + Math.sin(an + .5 + fl) * l, e.x + Math.cos(an + .28 + fl) * l * 1.05, e.y + Math.sin(an + .28 + fl) * l * 1.05);
        g.lineTo(e.x + Math.cos(an + fl) * l * .7, e.y + Math.sin(an + fl) * l * .7);
        g.lineTo(e.x + Math.cos(an - .28 + fl) * l * 1.05, e.y + Math.sin(an - .28 + fl) * l * 1.05);
        g.quadraticCurveTo(e.x + Math.cos(an - .5 + fl) * l, e.y + Math.sin(an - .5 + fl) * l, e.x, e.y);
        g.fill();
      }
      fins(g) {
        const p = this.p[2], fl = Math.sin(this.wob * 1.3) * .4;
        for (const sd of [1, -1]) {
          const an = this.a + Math.PI + sd * (1.05 + fl);
          g.beginPath(); g.ellipse(p.x + Math.cos(an) * this.len * .1, p.y + Math.sin(an) * this.len * .1, this.len * .12, this.len * .05, an, 0, TAU); g.fill();
        }
      }
      shadow(g) {
        g.save(); g.translate(9 * S, 13 * S); g.fillStyle = "rgba(3,30,50,.22)"; this.outline(g); g.fill(); this.tail(g); g.restore();
      }
      draw(g) {
        g.fillStyle = this.col; g.globalAlpha = .55; this.fins(g); this.tail(g); g.globalAlpha = 1;
        this.outline(g); g.fill();
        g.save(); this.outline(g); g.clip();
        for (const s of this.spots) {
          const p = this.p[s.i], q = this.p[s.i + 1], an = Math.atan2(p.y - q.y, p.x - q.x) + Math.PI / 2;
          g.fillStyle = s.c; g.beginPath();
          g.ellipse(p.x + Math.cos(an) * s.s * this.len * .1, p.y + Math.sin(an) * s.s * this.len * .1, this.len * .11 * s.r, this.len * .08 * s.r, an, 0, TAU); g.fill();
        }
        // soft highlight along the back
        g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = this.len * .03; g.beginPath();
        this.p.slice(1, 8).forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke();
        g.restore();
        const h = this.p[0], an = this.a;
        g.fillStyle = "#14121a";
        for (const sd of [1, -1]) { g.beginPath(); g.arc(h.x + Math.cos(an + sd * 1.1) * this.len * .045, h.y + Math.sin(an + sd * 1.1) * this.len * .045, Math.max(1.6 * S, this.len * .014), 0, TAU); g.fill(); }
      }
    }

    // ---- surface things ----
    const placePads = () => {
      pads.length = 0;
      const count = opt.ambient ? 7 : 9;
      for (let i = 0; i < count * 6 && pads.length < count; i++) {
        const r = rnd(34, 70) * S, x = rnd(-r * .3, W + r * .3), y = rnd(-r * .3, H + r * .3);
        const cx = (x - W / 2) / (W * .36), cy = (y - H * .47) / (H * .3);
        if (cx * cx + cy * cy < 1) continue; // keep the middle clear for the name
        if (pads.some(p => Math.hypot(p.x - x, p.y - y) < (p.r + r) * 1.05)) continue;
        pads.push({ x, y, r, rot: rnd(0, TAU), spin: rnd(-.0008, .0008), bob: rnd(0, TAU), flower: Math.random() < .4 });
      }
      petals.length = 0;
      for (let i = 0; i < (opt.ambient ? 10 : 16); i++) petals.push({ x: rnd(0, W), y: rnd(0, H), a: rnd(0, TAU), vx: rnd(-.12, .12), vy: rnd(.04, .16), s: rnd(5, 9) * S, va: rnd(-.01, .01) });
    };
    const drawPad = (g, p) => {
      const bob = Math.sin(t * .02 + p.bob) * 1.5 * S;
      g.save(); g.translate(p.x, p.y + bob); g.rotate(p.rot);
      g.fillStyle = "rgba(3,30,50,.25)"; g.beginPath(); g.moveTo(8 * S, 12 * S); g.arc(8 * S, 12 * S, p.r, .25, TAU - .25); g.closePath(); g.fill();
      const gr = g.createRadialGradient(-p.r * .3, -p.r * .3, p.r * .1, 0, 0, p.r);
      gr.addColorStop(0, "#7fbf5a"); gr.addColorStop(1, "#2f6b2c");
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, p.r, .25, TAU - .25); g.closePath(); g.fill();
      g.strokeStyle = "rgba(20,60,25,.45)"; g.lineWidth = 1.2 * S;
      for (let k = 0; k < 9; k++) { const an = .45 + k * (TAU - .9) / 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(an) * p.r * .92, Math.sin(an) * p.r * .92); g.stroke(); }
      if (p.flower) {
        const fr = p.r * .55;
        for (const [n, len, wid, c1, off] of [[8, 1, .38, "#f6a6c1", 0], [6, .72, .32, "#fbd0de", .3]]) {
          for (let k = 0; k < n; k++) {
            const an = k * TAU / n + off + Math.sin(t * .01 + p.bob) * .03;
            g.fillStyle = c1; g.beginPath(); g.ellipse(Math.cos(an) * fr * len * .5, Math.sin(an) * fr * len * .5, fr * len * .55, fr * wid, an, 0, TAU); g.fill();
            g.strokeStyle = "rgba(200,70,120,.35)"; g.lineWidth = 1 * S; g.stroke();
          }
        }
        g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(0, 0, fr * .22, 0, TAU); g.fill();
      }
      g.restore();
    };

    // ---- frame ----
    const frame = now => {
      const dt = reduce ? 1 : Math.min(3, (now - last) / 16.67 || 1); last = now; t += dt;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.drawImage(floor, 0, 0, W, H);
      // light on the floor
      ctx.globalCompositeOperation = "lighter";
      for (const [sc, sx, sy, al] of [[2.2, .25, .12, .16], [1.6, -.18, .2, .12]]) {
        causPat.setTransform(new DOMMatrix().translateSelf(t * sx * S * 2, t * sy * S * 2).scaleSelf(sc * S * DPR / DPR));
        ctx.globalAlpha = opt.ambient ? al * .6 : al; ctx.fillStyle = causPat; ctx.fillRect(0, 0, W, H);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      // the name, under the water, wobbling
      if (nameC) {
        const x0 = W / 2 - nameC.w / 2, y0 = nameY - nameC.h / 2, strip = 3;
        ctx.globalAlpha = .93;
        for (let y = 0; y < nameC.h; y += strip) {
          const dx = Math.sin(y * .045 + t * .05) * 3.2 * S + Math.sin(y * .013 - t * .03) * 2 * S;
          ctx.drawImage(nameC, 0, y * DPR, nameC.width, strip * DPR, x0 + dx, y0 + y, nameC.w, strip);
        }
        ctx.globalAlpha = 1;
      }
      for (const f of food) { f.life -= dt; f.y += .05 * dt; ctx.fillStyle = `rgba(120,70,30,${Math.min(1, f.life / 60)})`; ctx.beginPath(); ctx.arc(f.x, f.y, 3.2 * S, 0, TAU); ctx.fill(); }
      for (let i = food.length - 1; i >= 0; i--) if (food[i].eaten || food[i].life <= 0) food.splice(i, 1);
      for (const k of fish) { if (!reduce) k.update(dt); k.shadow(ctx); }
      for (const k of fish) k.draw(ctx);
      // sky reflected on the surface
      ctx.globalAlpha = opt.ambient ? .1 : .2;
      const cx = (t * .15 * S) % W;
      ctx.drawImage(cloud, cx, 0, W, H); ctx.drawImage(cloud, cx - W, 0, W, H);
      ctx.globalAlpha = 1;
      for (const p of pads) { p.rot += p.spin * dt; drawPad(ctx, p); }
      for (const p of petals) {
        if (!reduce) { p.x += p.vx * dt * S; p.y += p.vy * dt * S; p.a += p.va * dt; }
        if (p.y > H + 20) { p.y = -20; p.x = rnd(0, W); } if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = "rgba(250,182,206,.92)";
        ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .5, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.r += r.v * dt * S; const a = 1 - r.r / r.max;
        if (a <= 0) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,255,255,${a * .7})`; ctx.lineWidth = 2 * S;
        for (const k of [1, .72, .45]) { ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * k, r.r * k * .82, 0, 0, TAU); ctx.stroke(); }
      }
      ctx.drawImage(shade, 0, 0, W, H);
      if (!reduce) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; S = Math.max(.6, Math.min(1.25, Math.min(W, H) / 820));
      cv.width = W * DPR; cv.height = H * DPR;
      floor = makeFloor(); cloud = makeClouds(); shade = makeShade(); makeName(); placePads();
      for (const k of fish) { k.x = Math.min(W - 80, Math.max(80, k.x)); k.y = Math.min(H - 80, Math.max(80, k.y)); }
      if (reduce) frame(performance.now());
    };

    causPat = makeCaustics();
    resize();
    const count = Math.round(opt.fish * Math.min(1.2, Math.max(.6, W * H / (1400 * 850))));
    for (let i = 0; i < count; i++) fish.push(new Koi());
    for (let i = 0; i < 400 && !reduce; i++) fish.forEach(k => k.update(1)); // let them settle into a natural spread
    addEventListener("resize", resize);
    if (reduce) { document.documentElement.classList.remove("swim-in"); try { sessionStorage.removeItem("swim"); } catch (e) {} }
    document.fonts?.ready.then(() => { makeName(); if (reduce) frame(performance.now()); });

    // tap the water: ripples and food; moving across it leaves small ripples
    const onWater = e => !e.target.closest("a,button,header,footer,.tile,.panel,input,dialog");
    addEventListener("pointerdown", e => {
      if (reduce || !onWater(e)) return;
      ripples.push({ x: e.clientX, y: e.clientY, r: 4 * S, max: 110 * S, v: 1.6 });
      for (let i = 0; i < 3; i++) food.push({ x: e.clientX + rnd(-18, 18) * S, y: e.clientY + rnd(-18, 18) * S, life: 600 });
      if (food.length > 24) food.splice(0, food.length - 24);
    });
    addEventListener("pointermove", e => { ptr.x = e.clientX; ptr.y = e.clientY; });
    addEventListener("pointerdown", e => { ptr.x = e.clientX; ptr.y = e.clientY; });
    document.documentElement.addEventListener("pointerleave", () => { ptr.x = ptr.y = -9999; });
    addEventListener("pointerup", e => { if (e.pointerType !== "mouse") ptr.x = ptr.y = -9999; });
    let lx = 0, ly = 0, lt = 0;
    addEventListener("pointermove", e => {
      if (reduce || !onWater(e)) return;
      const now = performance.now();
      if (now - lt > 110 && Math.hypot(e.clientX - lx, e.clientY - ly) > 24) { ripples.push({ x: e.clientX, y: e.clientY, r: 2 * S, max: 34 * S, v: 1 }); lx = e.clientX; ly = e.clientY; lt = now; }
    });
    // ---- page changes: a big koi swims across, the pond floods in behind it, then the next page drains out ----
    const swim = (dir, done) => {
      const o = document.createElement("canvas"); o.id = "swim"; o.setAttribute("aria-hidden", "true");
      o.width = W * DPR; o.height = H * DPR; document.body.appendChild(o);
      const g = o.getContext("2d"), big = new Koi(), diag = Math.hypot(W, H), len = Math.max(260, Math.min(620, diag * .38));
      const sx = -len * .4, sy = H + len * .3, ex = W + len * 1.2, ey = -len * .6, a = Math.atan2(ey - sy, ex - sx);
      big.place(sx, sy, a, len);
      const head = u => { const w = Math.sin(u * Math.PI * 1.5) * H * .08; return [sx + (ex - sx) * u - Math.sin(a) * w, sy + (ey - sy) * u + Math.cos(a) * w]; };
      const dur = 1150; let start = 0;
      const step = now => {
        if (!start) start = now;
        const u = Math.min(1.35, (now - start) / dur), [hx, hy] = head(u);
        big.a = Math.atan2(hy - big.y, hx - big.x) || a; big.x = hx; big.y = hy; big.wob += .35; big.follow();
        const tail = big.p[big.n - 1], r = Math.max(0, Math.hypot(tail.x, tail.y - H) - len * .1);
        g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
        g.save(); g.beginPath();
        if (dir === "in") g.arc(0, H, r, 0, TAU); else { g.rect(0, 0, W, H); g.arc(0, H, r, 0, TAU, true); }
        g.clip(); g.drawImage(cv, 0, 0, W, H); g.restore();
        if (r > 0 && r < diag) for (const [k, al] of [[0, .6], [18, .3], [36, .15]]) { g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = 3; g.beginPath(); g.arc(0, H, Math.max(1, r - k), 0, TAU); g.stroke(); }
        g.save(); g.translate(14, 20); g.fillStyle = "rgba(3,30,50,.3)"; big.outline(g); g.fill(); g.restore();
        big.draw(g);
        if (r >= diag + 40 && u >= 1) { done?.(o); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      return o;
    };
    if (!reduce) {
      let arriving = false;
      try { arriving = sessionStorage.getItem("swim") === "1"; sessionStorage.removeItem("swim"); } catch (e) {}

      let leaving = false;
      document.addEventListener("click", e => {
        const a = e.target.closest("a[href]");
        if (!a || leaving || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download")) return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html$|\/$/.test(url.pathname)) return;
        e.preventDefault(); leaving = true;
        try { sessionStorage.setItem("swim", "1"); } catch (e) {}
        swim("in", () => { location.href = url.href; });
      });
      addEventListener("pageshow", e => { if (e.persisted) { leaving = false; document.getElementById("swim")?.remove(); } });
      raf = requestAnimationFrame(frame); // the pond draws first in each frame, so the koi's water copies the fresh pond
      if (arriving) swim("out", o => o.remove());
      document.documentElement.classList.remove("swim-in");
      document.addEventListener("visibilitychange", () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } });
    }
  }
}
