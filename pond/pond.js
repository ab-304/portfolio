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
    let amb = 0, ambTo = 0, causN = 0, floor, cloud, shade, shadeA, causPat, caus, causG, nameC = null, nameY = 0, ov = null, og = null, run = null;
    const fish = [], pads = [], petals = [], ripples = [], food = [];
    const ptr = { x: -9999, y: -9999, movedAt: -1e9, fedAt: -1e9 };

    // ---- static layers, rebuilt on resize ----
    const layer = () => { const c = document.createElement("canvas"); c.width = W * DPR; c.height = H * DPR; const g = c.getContext("2d"); g.scale(DPR, DPR); return [c, g]; };

    // the pond floor: silt, algae and a bed of rounded stones, seen through green-blue water
    const makeFloor = () => {
      const [c, g] = layer();
      const grd = g.createLinearGradient(0, 0, W, H);
      grd.addColorStop(0, "#4a7f78"); grd.addColorStop(.5, "#2b5e5e"); grd.addColorStop(1, "#173f47");
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      // soft mottling, from blown-up noise
      for (const [k, al] of [[30, .4], [10, .22]]) {
        const nw = Math.ceil(W / k) + 1, nh = Math.ceil(H / k) + 1, n = document.createElement("canvas"); n.width = nw; n.height = nh;
        const ng = n.getContext("2d"), im = ng.createImageData(nw, nh), d = im.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = Math.random(), alga = Math.random() < .55;
          d[i] = alga ? 30 + 30 * v : 80 + 60 * v; d[i + 1] = alga ? 70 + 60 * v : 70 + 50 * v; d[i + 2] = alga ? 30 + 20 * v : 50 + 40 * v; d[i + 3] = 90 + 165 * v;
        }
        ng.putImageData(im, 0, 0);
        g.globalAlpha = al; g.drawImage(n, 0, 0, W + k, H + k); g.globalAlpha = 1;
      }
      // a gravel bed: lots of small stones, gathered in drifts, with a few bigger rocks
      const cols = [[150, 142, 124], [124, 117, 104], [168, 158, 138], [100, 96, 88], [142, 122, 98], [112, 120, 108], [178, 166, 146], [86, 84, 76]];
      const drifts = Array.from({ length: 9 }, () => [rnd(0, W), rnd(0, H), rnd(.18, .4) * Math.max(W, H)]);
      const dens = (x, y) => drifts.reduce((m, [dx, dy, r]) => Math.max(m, 1 - Math.hypot(x - dx, y - dy) / r), 0);
      const stone = (x, y, r, e, rot, lift) => {
        const [cr, cg, cb] = cols[Math.floor(Math.random() * cols.length)], v = rnd(.8, 1.08);
        g.fillStyle = "rgba(8,24,24,.32)"; g.beginPath(); g.ellipse(x + r * .18, y + r * .24, r * 1.04, r * e * 1.04, rot, 0, TAU); g.fill();
        const sg = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r * 1.05);
        sg.addColorStop(0, `rgb(${cr * v * lift | 0},${cg * v * lift | 0},${cb * v * lift | 0})`);
        sg.addColorStop(1, `rgb(${cr * v * .66 | 0},${cg * v * .66 | 0},${cb * v * .66 | 0})`);
        g.fillStyle = sg; g.beginPath(); g.ellipse(x, y, r, r * e, rot, 0, TAU); g.fill();
      };
      for (let i = 0, n = Math.round(W * H / 260); i < n; i++) {
        const x = rnd(-10, W + 10), y = rnd(-10, H + 10);
        if (Math.random() > .12 + dens(x, y) * 1.1) continue;
        stone(x, y, rnd(1.8, 6.5) * S, rnd(.55, .95), rnd(0, TAU), 1.12);
      }
      for (let i = 0, n = Math.round(W * H / 60000); i < n; i++) stone(rnd(0, W), rnd(0, H), rnd(14, 34) * S, rnd(.5, .85), rnd(0, TAU), 1.18);
      // water over everything: tint, then deeper and darker toward the middle
      g.fillStyle = "rgba(20,78,86,.58)"; g.fillRect(0, 0, W, H);
      const dg = g.createRadialGradient(W * .52, H * .52, 0, W * .52, H * .52, Math.max(W, H) * .65);
      dg.addColorStop(0, "rgba(6,30,40,.45)"); dg.addColorStop(1, "rgba(6,30,40,0)");
      g.fillStyle = dg; g.fillRect(0, 0, W, H);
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
    const makeShade = (ambient) => {
      const [c, g] = layer();
      const rg = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .78);
      rg.addColorStop(0, "rgba(4,24,40,0)"); rg.addColorStop(1, `rgba(4,24,40,${ambient ? .75 : .55})`);
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
      if (ambient) { g.fillStyle = "rgba(6,30,50,.35)"; g.fillRect(0, 0, W, H); }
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
      // the full name on one line when it fits big enough, otherwise first name over surname
      const m = document.createElement("canvas").getContext("2d"), face = `"Cormorant Garamond", Georgia, serif`;
      m.font = `600 100px ${face}`;
      const parts = opt.name.split(" "), first = parts[0], rest = parts.slice(1).join(" ");
      const wide = m.measureText(opt.name).width / 100, w1 = Math.max(...[first, rest].filter(Boolean).map(s => m.measureText(s).width)) / 100;
      const one = Math.min(W * .84 / wide, H * .25, 240), two = Math.min(W * .88 / w1, H * .17, 200);
      const lines = !rest || one >= two * .78 ? [opt.name] : [first, rest];
      const fs = lines.length === 1 ? one : two, lh = fs * .92;
      nameY = H * (lines.length === 1 ? .47 : .44);
      const f = `600 ${fs}px ${face}`;
      m.font = f;
      const w = Math.max(...lines.map(s => m.measureText(s).width)) + fs * .4, h = fs * 1.3 + lh * (lines.length - 1);
      nameC = document.createElement("canvas"); nameC.width = w * DPR; nameC.height = h * DPR;
      const g = nameC.getContext("2d"); g.scale(DPR, DPR);
      g.font = f; g.textAlign = "center"; g.textBaseline = "middle";
      const gr = g.createLinearGradient(0, fs * .26, 0, h - fs * .2);
      gr.addColorStop(0, "#fffaf0"); gr.addColorStop(1, "#f3cf8e");
      g.shadowColor = "rgba(6,40,60,.45)"; g.shadowBlur = fs * .06; g.shadowOffsetY = fs * .03;
      g.fillStyle = gr;
      lines.forEach((s, i) => g.fillText(s, w / 2, fs * .65 + i * lh));
      nameC.w = w; nameC.h = h;
      opt.onLayout?.(nameY, fs, fs * .5 + lh * (lines.length - 1) / 2);
    };

    // ---- koi ----
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(",");
    const VARIETIES = [
      { base: "#f3efe6", fin: "#f6f2ea", patches: [["#d5361f", 2, .95]] },                       // kohaku
      { base: "#f1ede3", fin: "#f4f0e8", patches: [["#d23a22", 2, .9], ["#141416", 3, .42]] },     // sanke
      { base: "#1b1b1e", fin: "#2a2a2e", patches: [["#cd3a1e", 3, .85], ["#ebe7dd", 2, .6]] },    // showa
      { base: "#e7a43a", fin: "#f0bb5a", metal: true, patches: [] },                                // yamabuki ogon
      { base: "#d3d6d9", fin: "#e4e6e8", metal: true, patches: [["#e3a23d", 2, .7]] },             // platinum with gold
      { base: "#8c5c34", fin: "#9c6b42", scales: .11, patches: [] },                                 // chagoi
      { base: "#6d8399", fin: "#d97a40", scales: .12, patches: [["#d8662c", 4, .62, "side"]] },     // asagi
      { base: "#f2eee5", fin: "#f5f1ea", patches: [["#d42a1e", 1, .55, "head"]] },                  // tancho
      { base: "#f37a22", fin: "#f8a35a", patches: [["#f6efe2", 2, .7]] },                           // orange and white
    ];
    let scalePat = null;
    const makeScales = () => {
      const c = document.createElement("canvas"), n = 9; c.width = c.height = n;
      const g = c.getContext("2d"); g.strokeStyle = "rgba(0,0,0,.9)"; g.lineWidth = 1;
      g.beginPath(); g.arc(n / 2, 0, n / 2, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(0, n / 2, n / 2, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.arc(n, n / 2, n / 2, Math.PI / 2, Math.PI * 1.5); g.stroke();
      return ctx.createPattern(c, "repeat");
    };
    const smoothTo = (g, pts) => {
      for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
    };
    class Koi {
      constructor() {
        this.len = rnd(84, 134) * S; this.n = 12; this.seg = this.len / this.n;
        this.x = rnd(W * .1, W * .9); this.y = rnd(H * .1, H * .9); this.a = rnd(0, TAU);
        this.v = this.base = rnd(.55, 1); this.turn = 0; this.wob = rnd(0, TAU); this.depth = Math.random() < .3 ? rnd(.35, .7) : rnd(0, .2);
        this.kind = VARIETIES[Math.floor(Math.random() * VARIETIES.length)];
        this.patches = [];
        for (const [c, count, size, where] of this.kind.patches) for (let k = 0; k < count; k++) {
          const head = where === "head";
          const dark = c === "#141416";
          this.patches.push({ c: rgb(c), i: head ? 1 : Math.floor(rnd(1.5, 8.5)), s: head ? 0 : where === "side" ? (k % 2 ? .85 : -.85) : rnd(-.45, .45), r: size * (head ? .95 : rnd(.9, 1.3)) * (dark ? .8 : 1.25), st: head ? 1.05 : rnd(1.5, 2.3), rot: rnd(-.35, .35),
            lobes: Array.from({ length: 3 }, () => [rnd(-.6, .6), rnd(-.45, .45), rnd(.45, .75)]) });
        }
        this.finC = rgb(this.kind.fin);
        this.p = Array.from({ length: this.n }, (_, i) => ({ x: this.x - Math.cos(this.a) * this.seg * i, y: this.y - Math.sin(this.a) * this.seg * i }));
        this.sp = this.p.map(() => ({ x: 0, y: 0, a: 0, w: 0 }));
      }
      update(dt) {
        this.turn += rnd(-.03, .03); this.turn *= .97;
        let want = this.a + this.turn * 2, speed = this.base;
        // food pulls nearby fish
        let best = null, bd = Math.hypot(W, H);
        for (const f of food) { const d = Math.hypot(f.x - this.x, f.y - this.y); if (d < bd) { bd = d; best = f; } }
        if (best) { want = Math.atan2(best.y - this.y, best.x - this.x); speed = bd < 80 * S ? 1.3 : 2.4; this.hungry = bd < 140 * S; if (bd < Math.max(12 * S, this.len * .12)) { best.eaten = true; ripples.push({ x: best.x, y: best.y, r: 4 * S, max: 34 * S, v: .9 }); } }
        // swim away from the cursor or finger
        const now = performance.now(), live = now - ptr.movedAt < 450 && now - ptr.fedAt > 1200 && !best;
        const pd = live ? Math.hypot(this.x - ptr.x, this.y - ptr.y) : 1e9, scare = 170 * S;
        if (pd < scare) { want = Math.atan2(this.y - ptr.y, this.x - ptr.x); speed = 2.4 + 2.4 * (1 - pd / scare); this.scared = 40; }
        else if (this.scared > 0) { this.scared -= dt; speed = Math.max(speed, 1.8); }
        // stay in the pond
        const m = 70 * S;
        if (this.x < m || this.x > W - m || this.y < m || this.y > H - m) want = Math.atan2(H / 2 - this.y, W / 2 - this.x);
        let da = ((want - this.a + Math.PI) % TAU + TAU) % TAU - Math.PI;
        // turning circle scales with speed and size: wide when cruising, tighter when startled or feeding
        const sharp = pd < scare || (best && this.hungry);
        const turnRate = Math.min(.1, Math.max(.012, this.v * S / (this.len * (sharp ? .4 : 1))));
        this.a += Math.max(-turnRate, Math.min(turnRate, da)) * dt;
        this.v += (speed - this.v) * .03 * dt;
        this.wob += dt * (.1 + this.v * .09);
        this.x += Math.cos(this.a) * this.v * dt * S;
        this.y += Math.sin(this.a) * this.v * dt * S;
        this.follow();
      }
      follow() {
        const P = this.p, max = .15;
        P[0].x = this.x; P[0].y = this.y;
        let prev = this.a + Math.PI; // pointing back along the body
        for (let i = 1; i < this.n; i++) {
          const a = P[i - 1], b = P[i];
          let an = Math.atan2(b.y - a.y, b.x - a.x), d = ((an - prev + Math.PI) % TAU + TAU) % TAU - Math.PI;
          if (d > max) an = prev + max; else if (d < -max) an = prev - max;
          b.x = a.x + Math.cos(an) * this.seg; b.y = a.y + Math.sin(an) * this.seg; prev = an;
        }
      }
      place(x, y, a, len) {
        this.len = len; this.seg = len / this.n; this.x = x; this.y = y; this.a = a; this.depth = 0;
        this.p.forEach((p, i) => { p.x = x - Math.cos(a) * this.seg * i; p.y = y - Math.sin(a) * this.seg * i; });
      }
      // the body as it swims: a travelling wave, bigger toward the tail; w is the half-width
      spine() {
        const P = this.p, n = this.n, sp = this.sp, L = this.len;
        for (let i = 0; i < n; i++) {
          const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], an = Math.atan2(a.y - b.y, a.x - b.x);
          const u = i / (n - 1), sway = Math.sin(this.wob - i * .55) * L * .035 * u * u;
          sp[i].x = P[i].x - Math.sin(an) * sway; sp[i].y = P[i].y + Math.cos(an) * sway; sp[i].a = an;
          sp[i].w = L * .15 * (u < .32 ? .66 + .34 * Math.sin(u / .32 * Math.PI / 2) : .13 + .87 * Math.cos((u - .32) / .68 * Math.PI / 2) ** 1.15);
        }
        return sp;
      }
      outline(g) {
        const sp = this.sp, n = this.n, L = [], R = [];
        for (const s of sp) { const c = Math.cos(s.a + Math.PI / 2) * s.w, si = Math.sin(s.a + Math.PI / 2) * s.w; L.push([s.x + c, s.y + si]); R.push([s.x - c, s.y - si]); }
        const h = sp[0], f = this.len * .07, cx = Math.cos(h.a), sx = Math.sin(h.a);
        g.beginPath(); g.moveTo(L[1][0], L[1][1]);
        g.quadraticCurveTo(L[0][0] + cx * f * .6, L[0][1] + sx * f * .6, h.x + cx * f, h.y + sx * f);
        g.quadraticCurveTo(R[0][0] + cx * f * .6, R[0][1] + sx * f * .6, R[1][0], R[1][1]);
        smoothTo(g, R.slice(1));
        g.lineTo(L[n - 1][0], L[n - 1][1]);
        smoothTo(g, L.slice(1).reverse());
        g.closePath();
      }
      tailFin(g, rays) {
        const e = this.sp[this.n - 1], back = e.a + Math.PI, fl = Math.sin(this.wob - this.n * .55) * .5, l = this.len * .36, d = back + fl, cu = Math.sin(this.wob - this.n * .55 - 1) * .22;
        const at = (an, k) => [e.x + Math.cos(an) * l * k, e.y + Math.sin(an) * l * k];
        const t1 = at(d + .52 + cu, 1), t2 = at(d - .52 + cu, 1), nt = at(d + cu * .5, .58);
        g.beginPath(); g.moveTo(e.x, e.y);
        g.bezierCurveTo(...at(d + .28, .35), ...at(d + .5 + cu * .6, .7), ...t1);
        g.quadraticCurveTo(...at(d + .2 + cu, .9), ...nt);
        g.quadraticCurveTo(...at(d - .2 + cu, .9), ...t2);
        g.bezierCurveTo(...at(d - .5 + cu * .6, .7), ...at(d - .28, .35), e.x, e.y);
        g.fill();
        if (rays) { g.beginPath(); for (let k = -4; k <= 4; k++) { const an = d + k * .12 + cu * Math.abs(k) / 4; g.moveTo(e.x, e.y); g.lineTo(...at(an, .62 + Math.abs(k) * .07)); } g.stroke(); }
      }
      fin(g, s, side, len, spread, flap, rays) {
        const out = s.a + side * Math.PI / 2, bx = s.x + Math.cos(out) * s.w * .75, by = s.y + Math.sin(out) * s.w * .75;
        const d = s.a + Math.PI - side * (spread + flap);
        const at = (an, k) => [bx + Math.cos(an) * len * k, by + Math.sin(an) * len * k];
        g.beginPath(); g.moveTo(bx, by);
        g.quadraticCurveTo(...at(d + side * .45, .7), ...at(d + side * .12, 1));
        g.quadraticCurveTo(...at(d - side * .3, .95), ...at(d - side * .7, .55));
        g.quadraticCurveTo(...at(d - side * .6, .25), bx, by);
        g.fill();
        if (rays) { g.beginPath(); for (let k = 0; k < 5; k++) { const an = d + side * (.3 - k * .2); g.moveTo(bx, by); g.lineTo(...at(an, .85 - Math.abs(k - 1.5) * .06)); } g.stroke(); }
      }
      shadow(g) {
        this.spine();
        const ox = (6 + 22 * this.depth) * S, oy = (10 + 30 * this.depth) * S;
        g.fillStyle = `rgba(4,20,22,${.16 - .08 * this.depth})`;
        for (const [jx, jy] of [[0, 0], [3, 3]]) { g.save(); g.translate(ox + jx * S, oy + jy * S); this.outline(g); g.fill(); this.tailFin(g); g.restore(); }
      }
      draw(g) {
        const sp = this.sp, L = this.len, k = this.kind, fl = Math.sin(this.wob * 1.2) * .25, detail = L > 60 * S;
        // fins under the body, see-through
        g.fillStyle = `rgba(${this.finC},.38)`; g.strokeStyle = `rgba(${this.finC},.3)`; g.lineWidth = Math.max(.5, Math.min(1.6, L * .004));
        this.tailFin(g, detail);
        for (const side of [1, -1]) { this.fin(g, sp[2], side, L * .25, .9, fl * side, detail); this.fin(g, sp[6], side, L * .12, 1.05, -fl * side * .6, false); }
        // body
        g.fillStyle = k.base; this.outline(g); g.fill();
        g.save(); this.outline(g); g.clip();
        for (const p of this.patches) {
          const s = sp[p.i], c = Math.cos(s.a + Math.PI / 2), si = Math.sin(s.a + Math.PI / 2), R = L * .12 * p.r;
          g.save(); g.translate(s.x + c * s.w * p.s, s.y + si * s.w * p.s); g.rotate(s.a + p.rot); g.scale(p.st, 1);
          // a main blob plus a few lobes gives a ragged, natural edge
          for (const [lx, ly, lr] of [[0, 0, 1], ...p.lobes]) {
            const r = R * lr, x = lx * R, y = ly * R, rg = g.createRadialGradient(x, y, 0, x, y, r);
            rg.addColorStop(0, `rgba(${p.c},1)`); rg.addColorStop(.8, `rgba(${p.c},.97)`); rg.addColorStop(1, `rgba(${p.c},0)`);
            g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
          }
          g.restore();
        }
        if (detail) { g.globalAlpha = k.scales || .045; g.fillStyle = scalePat; g.fillRect(this.x - L * 1.2, this.y - L * 1.2, L * 2.4, L * 2.4); g.globalAlpha = 1; }
        // roundness: darker toward the edges, light along the back
        g.strokeStyle = "rgba(10,20,20,.2)"; g.lineWidth = L * .07; this.outline(g); g.stroke();
        g.strokeStyle = "rgba(10,20,20,.08)"; g.lineWidth = L * .17; g.stroke();
        const back = () => { g.beginPath(); g.moveTo(sp[0].x, sp[0].y); for (let i = 1; i < 9; i++) g.lineTo(sp[i].x, sp[i].y); };
        g.lineCap = "round";
        if (k.metal) { g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(255,240,200,.28)"; g.lineWidth = L * .09; back(); g.stroke(); g.globalCompositeOperation = "source-over"; }
        g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = L * .12; back(); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = L * .055; back(); g.stroke();
        g.restore();
        // dorsal fin along the back
        g.strokeStyle = "rgba(20,30,30,.12)"; g.lineWidth = L * .014; g.beginPath(); g.moveTo(sp[3].x, sp[3].y);
        for (let i = 4; i < 7; i++) g.lineTo(sp[i].x, sp[i].y); g.stroke(); g.lineCap = "butt";
        // eyes and the little barbels by the mouth
        const h = sp[0], er = Math.max(1.3 * S, L * .017);
        for (const side of [1, -1]) {
          const ea = h.a + side * 1.25, ex = h.x + Math.cos(ea) * h.w * .62 + Math.cos(h.a) * L * .03, ey = h.y + Math.sin(ea) * h.w * .62 + Math.sin(h.a) * L * .03;
          g.fillStyle = "#101014"; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill();
          if (detail) { g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(ex - er * .3, ey - er * .3, er * .35, 0, TAU); g.fill(); }
          // (no whiskers: from above at this size they read as stray marks)
        }
        // deeper fish sink into the green-blue water
        if (this.depth > .02) { g.fillStyle = `rgba(22,74,82,${this.depth * .5})`; this.outline(g); g.fill(); this.tailFin(g); }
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
        if (nameC && Math.abs(x - W / 2) < nameC.w / 2 + r * .5 && Math.abs(y - nameY) < nameC.h / 2 + r * .5) continue;
        if (pads.some(p => Math.hypot(p.x - x, p.y - y) < (p.r + r) * 1.05)) continue;
        const flower = Math.random() < .4; pads.push({ x, y, r, rot: rnd(0, TAU), spin: rnd(-.0004, .0004), bob: rnd(0, TAU), flower, spr: makePad(r, flower) });
      }
      petals.length = 0;
      for (let i = 0; i < (opt.ambient ? 10 : 16); i++) petals.push({ x: rnd(0, W), y: rnd(0, H), a: rnd(0, TAU), vx: rnd(-.12, .12), vy: rnd(.04, .16), s: rnd(5, 9) * S, va: rnd(-.01, .01) });
    };
    const petal = (g, an, len, wid, c0, c1, c2) => {
      const c = Math.cos(an), s = Math.sin(an), px = -s * wid, py = c * wid;
      const gr = g.createLinearGradient(0, 0, c * len, s * len);
      gr.addColorStop(0, c0); gr.addColorStop(.55, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(c * len * .3 + px, s * len * .3 + py, c * len * .8 + px * .8, s * len * .8 + py * .8, c * len, s * len);
      g.bezierCurveTo(c * len * .8 - px * .8, s * len * .8 - py * .8, c * len * .3 - px, s * len * .3 - py, 0, 0);
      g.fill(); g.stroke();
    };
    const drawLily = (g, fr, white) => {
      g.save(); g.rotate(rnd(0, TAU));
      g.shadowColor = "rgba(2,16,20,.4)"; g.shadowBlur = 8 * S; g.shadowOffsetX = 4 * S; g.shadowOffsetY = 6 * S;
      g.strokeStyle = white ? "rgba(170,170,150,.35)" : "rgba(170,60,100,.3)"; g.lineWidth = .8;
      const rings = white
        ? [[12, 1, .26, "#f3f0e4", "#ffffff", "#fbf8f0"], [10, .82, .25, "#ecead8", "#ffffff", "#fffdf6"], [8, .62, .24, "#f1eed6", "#fffef8", "#ffffff"]]
        : [[12, 1, .26, "#f7d9e2", "#f19bb8", "#de5f8d"], [10, .82, .25, "#fbe6ec", "#f5b2c8", "#e7709a"], [8, .62, .24, "#fff3f6", "#f9c8d7", "#f08cad"]];
      rings.forEach(([n, l, w, a, b2, c2], ri) => {
        if (ri) g.shadowColor = "rgba(90,30,50,.25)";
        for (let k = 0; k < n; k++) petal(g, k * TAU / n + ri * .25 + rnd(-.06, .06), fr * l, fr * w * l, a, b2, c2);
      });
      g.shadowColor = "transparent";
      const cg = g.createRadialGradient(0, 0, 0, 0, 0, fr * .22); cg.addColorStop(0, "#fff1a0"); cg.addColorStop(1, "#e3a92a");
      g.fillStyle = cg; g.beginPath(); g.arc(0, 0, fr * .2, 0, TAU); g.fill();
      g.fillStyle = "#f7c63c"; for (let k = 0; k < 16; k++) { const an = k * TAU / 16; g.beginPath(); g.arc(Math.cos(an) * fr * .2, Math.sin(an) * fr * .2, fr * .035, 0, TAU); g.fill(); }
      g.restore();
    };
    const makePad = (r, flower) => {
      const m = r * 1.3 + 26 * S, c = document.createElement("canvas"); c.width = c.height = Math.ceil(m * 2 * DPR);
      const g = c.getContext("2d"); g.scale(DPR, DPR); g.translate(m, m);
      const notch = rnd(.16, .26), path = () => { g.beginPath(); g.moveTo(r * .04, 0); g.arc(0, 0, r, notch, TAU - notch); g.closePath(); }, h = rnd(-14, 10);
      g.save(); g.shadowColor = "rgba(2,16,20,.55)"; g.shadowBlur = 14 * S; g.shadowOffsetX = 7 * S; g.shadowOffsetY = 11 * S;
      g.fillStyle = "#2c5a22"; path(); g.fill(); g.restore();
      const gr = g.createRadialGradient(-r * .25, -r * .3, r * .05, 0, 0, r);
      gr.addColorStop(0, `hsl(${88 + h},42%,46%)`); gr.addColorStop(.7, `hsl(${98 + h},46%,31%)`); gr.addColorStop(1, `hsl(${104 + h},50%,22%)`);
      g.fillStyle = gr; path(); g.fill();
      g.save(); path(); g.clip();
      for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), d = rnd(0, r), s = rnd(2, 8) * S; g.fillStyle = Math.random() < .55 ? "rgba(20,45,15,.2)" : "rgba(200,215,120,.1)"; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, s, s * rnd(.5, 1), a, 0, TAU); g.fill(); }
      g.strokeStyle = "rgba(205,230,150,.2)"; g.lineWidth = Math.max(.8, r * .016);
      for (let k = 0; k < 18; k++) { const an = notch + .12 + k * (TAU - 2 * notch - .24) / 17; g.beginPath(); g.moveTo(Math.cos(an) * r * .05, Math.sin(an) * r * .05); g.quadraticCurveTo(Math.cos(an + .06) * r * .5, Math.sin(an + .06) * r * .5, Math.cos(an) * r * .96, Math.sin(an) * r * .96); g.stroke(); }
      const hl = g.createRadialGradient(-r * .35, -r * .4, 0, -r * .35, -r * .4, r * .75); hl.addColorStop(0, "rgba(255,255,240,.18)"); hl.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = hl; g.fillRect(-r, -r, 2 * r, 2 * r);
      g.restore();
      g.strokeStyle = "rgba(112,62,40,.55)"; g.lineWidth = Math.max(1, r * .03); g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, notch, TAU - notch); g.stroke();
      g.strokeStyle = "rgba(220,240,190,.22)"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r - g.lineWidth * 2.5, notch + .1, Math.PI * .9); g.stroke();
      // a few water drops resting on the leaf
      for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), d = rnd(r * .3, r * .8), x = Math.cos(a) * d, y = Math.sin(a) * d, s = rnd(1.5, 3.2) * S;
        g.fillStyle = "rgba(20,50,20,.35)"; g.beginPath(); g.arc(x + s * .3, y + s * .4, s, 0, TAU); g.fill();
        g.fillStyle = "rgba(230,245,230,.55)"; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
        g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(x - s * .35, y - s * .35, s * .35, 0, TAU); g.fill(); }
      if (flower) drawLily(g, r * .6, Math.random() < .3);
      return { c, m };
    };
    const drawPad = (g, p) => {
      const bob = Math.sin(t * .02 + p.bob) * 1.2 * S;
      g.save(); g.translate(p.x, p.y + bob); g.rotate(p.rot);
      g.drawImage(p.spr.c, -p.spr.m, -p.spr.m, p.spr.m * 2, p.spr.m * 2);
      g.restore();
    };
    // sun glinting off the surface
    const glints = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), ph: rnd(0, TAU), sp: rnd(.03, .07), s: rnd(.8, 1.8) }));
    const drawGlints = g => {
      g.globalCompositeOperation = "lighter";
      for (const q of glints) {
        const v = Math.sin(t * q.sp + q.ph); if (v < .82) continue;
        const a = (v - .82) / .18, x = q.x * W, y = q.y * H, s = q.s * S;
        g.fillStyle = `rgba(255,250,230,${a * .85})`; g.beginPath(); g.arc(x, y, s * 1.4, 0, TAU); g.fill();
        g.fillStyle = `rgba(255,250,230,${a * .25})`; g.fillRect(x - s * 7, y - .5, s * 14, 1); g.fillRect(x - .5, y - s * 5, 1, s * 10);
        if (v > .995) { q.x = Math.random(); q.y = Math.random(); }
      }
      g.globalCompositeOperation = "source-over";
    };

    // ---- frame ----
    const frame = now => {
      const dt = reduce ? 1 : Math.min(3, (now - last) / 16.67 || 1); last = now; t += dt;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.drawImage(floor, 0, 0, W, H);
      // light on the floor
      // the light moves slowly, so it is redrawn small and only every other frame, then stretched
      if (!(causN++ & 1)) {
        causG.clearRect(0, 0, caus.width, caus.height);
        causG.globalCompositeOperation = "lighter";
        for (const [sc, sx, sy, al] of [[2.2, .25, .12, .1], [1.6, -.18, .2, .075]]) {
          causPat.setTransform(new DOMMatrix().translateSelf(t * sx * S * 2 / 3, t * sy * S * 2 / 3).scaleSelf(sc * S / 3));
          causG.globalAlpha = al * (1 - .4 * amb); causG.fillStyle = causPat; causG.fillRect(0, 0, caus.width, caus.height);
        }
      }
      ctx.globalCompositeOperation = "lighter"; ctx.drawImage(caus, 0, 0, W, H); ctx.globalCompositeOperation = "source-over";
      // the name, under the water, wobbling
      amb += (ambTo - amb) * Math.min(1, .07 * dt);
      if (nameC && amb < .98) {
        const x0 = W / 2 - nameC.w / 2, y0 = nameY - nameC.h / 2, strip = 4;
        ctx.globalAlpha = .93 * (1 - amb);
        for (let y = 0; y < nameC.h; y += strip) {
          const dx = Math.sin(y * .045 + t * .05) * 3.2 * S + Math.sin(y * .013 - t * .03) * 2 * S;
          ctx.drawImage(nameC, 0, y * DPR, nameC.width, strip * DPR, x0 + dx, y0 + y, nameC.w, strip);
        }
        ctx.globalAlpha = 1;
      }
      for (const k of fish) { if (!reduce) k.update(dt); k.shadow(ctx); }
      for (const k of fish) k.draw(ctx);
      // food pellets float on the surface, above the fish
      for (const f of food) {
        f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .98; f.vy *= .98;
        const a = Math.min(1, f.life / 60), r = 3.4 * S;
        ctx.fillStyle = `rgba(4,20,22,${.25 * a})`; ctx.beginPath(); ctx.arc(f.x + 2 * S, f.y + 3 * S, r, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(150,92,40,${a})`; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(235,190,120,${.8 * a})`; ctx.beginPath(); ctx.arc(f.x - r * .3, f.y - r * .3, r * .4, 0, TAU); ctx.fill();
      }
      for (let i = food.length - 1; i >= 0; i--) if (food[i].eaten || food[i].life <= 0) food.splice(i, 1);
      // sky reflected on the surface
      ctx.globalAlpha = .13 - .06 * amb;
      const cx = (t * .15 * S) % W;
      ctx.drawImage(cloud, cx, 0, W, H); ctx.drawImage(cloud, cx - W, 0, W, H);
      ctx.globalAlpha = 1;
      for (const p of pads) { p.rot += p.spin * dt; drawPad(ctx, p); }
      for (const p of petals) {
        if (!reduce) { p.x += p.vx * dt * S; p.y += p.vy * dt * S; p.a += p.va * dt; }
        if (p.y > H + 20) { p.y = -20; p.x = rnd(0, W); } if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = "rgba(4,20,22,.18)";
        ctx.beginPath(); ctx.ellipse(2 * S, 3 * S, p.s, p.s * .45, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(246,178,200,.92)";
        ctx.beginPath(); ctx.moveTo(-p.s, 0); ctx.quadraticCurveTo(0, -p.s * .7, p.s, 0); ctx.quadraticCurveTo(0, p.s * .7, -p.s, 0); ctx.fill(); ctx.restore();
      }
      drawGlints(ctx);
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i]; r.r += r.v * dt * S; const a = 1 - r.r / r.max;
        if (a <= 0) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(255,255,255,${a * .7})`; ctx.lineWidth = 2 * S;
        for (const k of [1, .72, .45]) { ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * k, r.r * k * .82, 0, 0, TAU); ctx.stroke(); }
      }
      ctx.globalAlpha = 1 - amb; ctx.drawImage(shade, 0, 0, W, H);
      ctx.globalAlpha = amb; ctx.drawImage(shadeA, 0, 0, W, H); ctx.globalAlpha = 1;
      if (run) carry(now);
      if (!reduce) raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      W = innerWidth; H = innerHeight;
      // soft water doesn't need every retina pixel; fewer pixels keeps the animation smooth on laptops
      DPR = Math.min(devicePixelRatio || 1, W * H > 1.1e6 ? 1 : 1.5); S = Math.max(.6, Math.min(1.25, Math.min(W, H) / 820));
      cv.width = W * DPR; cv.height = H * DPR;
      if (ov) { ov.width = W * DPR; ov.height = H * DPR; }
      caus.width = Math.ceil(W / 3); caus.height = Math.ceil(H / 3); causN = 0;
      floor = makeFloor(); cloud = makeClouds(); shade = makeShade(false); shadeA = makeShade(true); makeName(); placePads();
      for (const k of fish) { k.x = Math.min(W - 80, Math.max(80, k.x)); k.y = Math.min(H - 80, Math.max(80, k.y)); }
      if (reduce) frame(performance.now());
    };

    causPat = makeCaustics(); scalePat = makeScales();
    caus = document.createElement("canvas"); causG = caus.getContext("2d");
    resize();
    const count = Math.round(opt.fish * Math.min(1.2, Math.max(.6, W * H / (1400 * 850))));
    for (let i = 0; i < count; i++) fish.push(new Koi());
    fish.sort((a, b) => b.depth - a.depth); // deepest first, so shallow koi pass over them
    for (let i = 0; i < 400 && !reduce; i++) fish.forEach(k => k.update(1)); // let them settle into a natural spread
    addEventListener("resize", resize);
    document.fonts?.ready.then(() => { makeName(); placePads(); if (reduce) frame(performance.now()); });

    // tap the water: ripples and food; moving across it leaves small ripples
    // anywhere that isn't a link, button or card counts as water (food dropped under a card would be hidden)
    const onWater = e => !e.target.closest("a,button,input,select,textarea,dialog,.tile,.dots,.nametag");
    addEventListener("pointerdown", e => {
      if (reduce || !onWater(e)) return;
      ptr.fedAt = performance.now();
      ripples.push({ x: e.clientX, y: e.clientY, r: 4 * S, max: 110 * S, v: 1.6 });
      for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), v = rnd(.2, .9); food.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 900 }); }
      if (food.length > 36) food.splice(0, food.length - 36);
    });
    addEventListener("pointermove", e => {
      if (Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 3) ptr.movedAt = performance.now();
      ptr.x = e.clientX; ptr.y = e.clientY;
    });
    addEventListener("pointerdown", e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.movedAt = performance.now(); });
    document.documentElement.addEventListener("pointerleave", () => { ptr.x = ptr.y = -9999; });
    addEventListener("pointerup", e => { if (e.pointerType !== "mouse") ptr.x = ptr.y = -9999; });
    let lx = 0, ly = 0, lt = 0;
    addEventListener("pointermove", e => {
      if (reduce || !onWater(e)) return;
      const now = performance.now();
      if (now - lt > 110 && Math.hypot(e.clientX - lx, e.clientY - ly) > 24) { ripples.push({ x: e.clientX, y: e.clientY, r: 2 * S, max: 34 * S, v: 1 }); lx = e.clientX; ly = e.clientY; lt = now; }
    });
    // ---- moving between sections: one big koi crosses the screen once. The deck shows the next
    // section behind it, using the wavy edge this reports every frame.
    ov = document.createElement("canvas"); ov.id = "swim"; ov.setAttribute("aria-hidden", "true");
    og = ov.getContext("2d"); document.body.appendChild(ov); ov.width = W * DPR; ov.height = H * DPR;
    const ease = u => .5 - .5 * Math.cos(Math.PI * Math.min(1, u));
    const carry = now => {
      const c = run, big = c.big, len = c.len, d = c.dir;
      if (c.wait > 0) { c.wait--; c.start = now; }
      const u = (now - c.start) / c.dur, e = ease(u);
      const x0 = d > 0 ? -len * .1 : W + len * .1, x1 = d > 0 ? W + len * 1.15 : -len * 1.15;
      const hx = x0 + (x1 - x0) * e, hy = H * .5 + Math.sin(e * Math.PI * 2) * H * .16 * d;
      const dx = hx - big.x, dy = hy - big.y;
      if (dx * dx + dy * dy > .01) big.a = Math.atan2(dy, dx);
      big.x = hx; big.y = hy; big.wob = (now - c.start) * .018; big.follow();
      const amp = len * .04, mid = big.p[4].x;
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const y = -20 + (H + 40) * k / 24;
        pts.push([Math.max(-40, Math.min(W + 40, mid + Math.sin(y * .011 + now * .004) * amp + Math.sin(y * .029 - now * .003) * amp * .45)), y]);
      }
      c.onMove(pts, d);
      og.setTransform(DPR, 0, 0, DPR, 0, 0); og.clearRect(0, 0, W, H);
      if (u < 1) {
        for (const [off, al, lw] of [[0, .6, 3], [-14 * d, .25, 2]]) {
          og.strokeStyle = `rgba(255,255,255,${al})`; og.lineWidth = lw; og.beginPath();
          pts.forEach(([x, y], k) => k ? og.lineTo(x + off, y) : og.moveTo(x + off, y)); og.stroke();
        }
        big.shadow(og); big.draw(og);
      } else { run = null; c.onDone(); }
    };
    window.pond = {
      setHome(on) { ambTo = on ? 0 : 1; },
      jumpHome(on) { amb = ambTo = on ? 0 : 1; },
      busy: () => !!run,
      // dir 1: the koi swims left to right; -1: right to left
      carry(dir, onMove, onDone) {
        if (reduce) { onDone(); return; }
        const big = new Koi(), len = Math.max(240, Math.min(560, Math.hypot(W, H) * .34));
        big.place(dir > 0 ? -len * .1 : W + len * .1, H * .5, dir > 0 ? 0 : Math.PI, len);
        run = { dir, big, len, onMove, onDone, start: performance.now(), dur: 1150, wait: 1 };
      }
    };
    if (!reduce) {
      raf = requestAnimationFrame(frame);
      document.addEventListener("visibilitychange", () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } });
    }
  }
}
