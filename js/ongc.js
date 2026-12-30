/* ONGC ECMS case study.
   1. The role diagram, the before/after bar and the enlarge view: run with or without motion.
   2. Scroll motion: layered on top when GSAP is present and motion is allowed. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const layer = (host) => {
    let svg = $(":scope > .ox-lines", host);
    if (!svg) { svg = el("svg", { class: "ox-lines", "aria-hidden": "true" }); host.prepend(svg); }
    svg.replaceChildren();
    return svg;
  };
  // offset-based boxes ignore transforms, so lines stay right while things animate in
  const box = (n, host) => {
    let x = 0, y = 0, e = n;
    while (e && e !== host) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { l: x, t: y, r: x + n.offsetWidth, b: y + n.offsetHeight, cx: x + n.offsetWidth / 2, cy: y + n.offsetHeight / 2 };
  };

  /* ---------- connectors: data-links="from.side>to.side|class; ..." ---------- */
  const DIR = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] };
  const at = (b, s) => (s === "t" ? [b.cx, b.t] : s === "b" ? [b.cx, b.b] : s === "l" ? [b.l, b.cy] : [b.r, b.cy]);
  const route = (p, a, q, z, out) => {
    const vert = (s) => s === "t" || s === "b";
    if (a === z) { // same side: go out, across and back in
      if (vert(a)) { const y = a === "t" ? Math.min(p[1], q[1]) - out : Math.max(p[1], q[1]) + out; return [p, [p[0], y], [q[0], y], q]; }
      const x = a === "l" ? Math.min(p[0], q[0]) - out : Math.max(p[0], q[0]) + out; return [p, [x, p[1]], [x, q[1]], q];
    }
    if (vert(a) && vert(z)) { const y = (p[1] + q[1]) / 2; return [p, [p[0], y], [q[0], y], q]; }
    if (!vert(a) && !vert(z)) { const x = (p[0] + q[0]) / 2; return [p, [x, p[1]], [x, q[1]], q]; }
    return [p, vert(a) ? [p[0], q[1]] : [q[0], p[1]], q];
  };
  const rounded = (pts, r = 14) => {
    let d = `M${pts[0]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
      const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const k = Math.min(r, la / 2, lc / 2);
      if (k < 1) { d += `L${b}`; continue; }
      const s = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], e = [b[0] + (c[0] - b[0]) * k / lc, b[1] + (c[1] - b[1]) * k / lc];
      d += `L${s}Q${b} ${e}`;
    }
    return d + `L${pts[pts.length - 1]}`;
  };
  const small = matchMedia("(max-width: 760px)");
  const drawLinks = (host) => {
    const svg = layer(host);
    const spec = (small.matches && host.dataset.linksSm) || host.dataset.links;
    let loops = 0;
    spec.split(";").forEach((s) => {
      const [path, cls = ""] = s.split("|");
      const [[n1, s1], [n2, s2]] = path.split(">").map((x) => x.split("."));
      const A = $(`[data-n="${n1}"]`, host), Z = $(`[data-n="${n2}"]`, host);
      if (!A || !Z) return;
      const gap = s1 === s2 && (s1 === "b") ? 8 : 0;
      const p = at(box(A, host), s1), q = at(box(Z, host), s2), v = DIR[s2];
      if (gap) { p[1] += gap; q[1] += gap; q[0] += loops * 14; } // loops into the same box land side by side
      const tip = [q[0] + v[0] * 3, q[1] + v[1] * 3], end = [q[0] + v[0] * 10, q[1] + v[1] * 10];
      const out = (small.matches ? 14 : 30) + (gap ? loops++ * 18 : 0);
      svg.append(el("path", { d: rounded(route(p, s1, end, s2, out)), class: cls }));
      const n = [-v[1] * 6, v[0] * 6];
      svg.append(el("path", { d: `M${tip}L${end[0] + n[0]},${end[1] + n[1]}L${end[0] - n[0]},${end[1] - n[1]}Z`, class: `tip ${cls}` }));
    });
  };

  /* ---------- before/after bar: follows the pointer, no dragging ----------
     Until someone hovers it, the bar sweeps across once by itself so people see that it moves. */
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("nomotion");
  $$(".ba[data-hover]").forEach((ba) => {
    const input = $("input", ba);
    let pos = 50, goal = 50, raf = 0, sweep = 0;
    const put = (v) => { pos = v; ba.style.setProperty("--pos", `${v}%`); input.value = v; };
    const tick = () => {
      const d = goal - pos;
      if (Math.abs(d) < 0.1) { put(goal); raf = 0; return; }
      put(pos + d * 0.16); raf = requestAnimationFrame(tick);
    };
    const to = (v) => { goal = Math.max(0, Math.min(100, v)); if (still) put(goal); else if (!raf) raf = requestAnimationFrame(tick); };
    const stop = () => { cancelAnimationFrame(sweep); sweep = -1; };
    const follow = (e) => { stop(); const r = ba.getBoundingClientRect(); to(((e.clientX - r.left) / r.width) * 100); };
    ba.addEventListener("pointermove", follow);
    ba.addEventListener("pointerdown", follow);
    ba.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") to(50); });
    input.addEventListener("input", () => { stop(); pos = goal = +input.value; }); // arrow keys
    if (still || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      if (sweep) return;
      let t0 = 0;
      const run = (t) => {
        t0 = t0 || t;
        const p = Math.min((t - t0) / 5200, 1);
        put(50 + Math.sin(p * Math.PI * 2) * 38); goal = pos;
        sweep = p < 1 ? requestAnimationFrame(run) : -1;
      };
      sweep = requestAnimationFrame(run);
    }, { threshold: 0.55 });
    io.observe(ba);
  });

  /* ---------- helpers for the two self-playing previews ----------
     cam.w is how many canvas pixels fit across the stage, cam.x / cam.y the point it looks at. */
  const camera = (stage, world, W, H, cam) => {
    const shoot = () => {
      const sw = stage.clientWidth, sh = stage.clientHeight;
      const w = Math.min(cam.w, W, (H * sw) / sh), s = sw / w, hh = sh / s;
      const x = Math.max(0, Math.min(W - w, cam.x - w / 2)), y = Math.max(0, Math.min(H - hh, cam.y - hh / 2));
      world.style.transform = `scale(${s}) translate(${-x}px, ${-y}px)`;
    };
    if (window.ResizeObserver) new ResizeObserver(shoot).observe(stage); else addEventListener("resize", shoot);
    return shoot;
  };
  // plays while on screen, pauses off screen or by button; with reduced motion it waits for the button
  const player = (stage, btn, build, words) => {
    let tl, want = !still, seen = false;
    const sync = () => {
      if (want && !tl) tl = build();
      if (tl) tl.paused(!(want && seen));
      btn.textContent = words[want ? 0 : 1];
    };
    btn.hidden = false;
    btn.addEventListener("click", () => { want = !want; seen = true; sync(); });
    if (window.IntersectionObserver) new IntersectionObserver(([en]) => { seen = en.isIntersecting; sync(); }, { threshold: 0.3 }).observe(stage);
    else { seen = true; sync(); }
  };
  const CURSOR = "M5 2.5v17l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5h6.3z";

  /* ---------- hero dashboard preview ----------
     The image stays; only the parts that move are redrawn over it, at positions measured from the design. */
  $$("[data-dash]").forEach((stage) => {
    const { gsap } = window;
    if (!gsap) return;
    const world = $(".ox-dash__world", stage), btn = $(".ox-dash__btn"), W = 2400, H = 1316;
    const G = "#037956", O = "#f69e0a", R = "#b91b1c";
    const BARS = [[624, 1029, 1080, 1118], [720, 1074, 1104, 1132], [816, 1049, 1092, 1124], [911, 1078, 1110, 1133], [1007, 1015, 1072, 1113], [1103, 1113, 1132, 1146], [1199, 1021, 1074, 1115], [1294, 941, 1026, 1088], [1390, 1050, 1094, 1124], [1486, 1082, 1112, 1135], [1581, 1024, 1076, 1116], [1677, 939, 1025, 1088]];
    const FLOOR = 1162;
    player(stage, btn, () => {
      const cam = { x: W / 2, y: H / 2, w: W }, st = { num: 0, ring: 0, bar: 0, donut: 0, prog: 0, hot: 0 };
      stage.classList.add("is-live");
      const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" });
      world.append(svg);
      const add = (tag, a, host = svg) => { const n = el(tag, a); host.append(n); return n; };
      const text = (x, y, size, weight, fill, t = "", host = svg, anchor = "middle") => { const n = add("text", { x, y, "font-size": size, "font-weight": weight, fill, "text-anchor": anchor }, host); n.textContent = t; return n; };
      const arc = (cx, cy, r, color, width, from, to, cap = "butt") => {
        const n = add("circle", { cx, cy, r, fill: "none", stroke: color, "stroke-width": width, "stroke-linecap": cap, transform: `rotate(${from - 90} ${cx} ${cy})` });
        const full = (2 * Math.PI * r * (to - from)) / 360;
        return (k) => { n.setAttribute("stroke-dasharray", `${full * k} 9999`); n.style.visibility = k > 0.005 ? "visible" : "hidden"; return n; };
      };

      const nums = [[759, 20], [1222, 120], [1686, 50], [2149, 150]].map(([x, v]) => { add("rect", { x: x - 60, y: 236, width: 120, height: 46, fill: "#fff" }); return [text(x, 273, 40, 600, "#334155"), v]; });
      const rings = [[608, "#0ea5e9", "#e0f2fe", 360], [905, "#f59e0b", "#fdf0c4", 95], [1201, "#b91c1c", "#fbdcdc", 45], [1498, "#047857", "#d5f7e4", 180], [1794, "#dc2626", "#fbdcdc", 45], [2091, "#3b82f6", "#dbe8fd", 45]].map(([x, color, track, to]) => {
        add("circle", { cx: x, cy: 557, r: 35.5, fill: "none", stroke: track, "stroke-width": 5 });
        return arc(x, 557, 35.5, color, 4, 0, to);
      });
      add("rect", { x: 612, y: 765, width: 1146, height: 402, fill: "#fff" });
      [771.5, 827.5, 883, 939, 994.5, 1050.5, 1106, FLOOR].forEach((y) => add("path", { d: `M616 ${y}H1754`, stroke: "#e4e6ea", "stroke-width": 1.6, "stroke-dasharray": "7 3.5" }));
      const bars = BARS.map(([x, g, o, r], i) => {
        const clip = add("clipPath", { id: `ox-bar-${i}` }), win = add("rect", { x, width: 37, rx: 6 }, clip);
        const b = add("g", { "clip-path": `url(#ox-bar-${i})` });
        [[g, o, G], [o, r, O], [r, FLOOR, R]].forEach(([a, z, fill]) => add("rect", { x, y: a, width: 37, height: z - a + 0.5, fill }, b));
        return (k) => { const hh = (FLOOR - g) * k; win.setAttribute("y", FLOOR - hh); win.setAttribute("height", hh); };
      });
      add("circle", { cx: 2082, cy: 917, r: 121, fill: "none", stroke: "#fff", "stroke-width": 28 });
      const donut = [arc(2082, 917, 121, "#dc2626", 19, 5, 191, "round"), arc(2082, 917, 121, "#3b82f6", 19, 203, 296, "round"), arc(2082, 917, 121, "#d6d6d6", 19, 307, 354, "round")];
      add("rect", { x: 2050, y: 922, width: 66, height: 32, fill: "#fff" });
      const total = text(2083, 947, 26, 700, "#0f172a");
      const lines = [[1136, 249, R], [1229, 200, "#3e81f5"]].map(([y, w, fill]) => {
        add("rect", { x: 1842, y: y - 5, width: 475, height: 11, fill: "#fff" });
        add("rect", { x: 1844, y: y - 3, width: 470, height: 6, rx: 3, fill: "#e8eaee" });
        const n = add("rect", { x: 1844, y: y - 3, height: 6, rx: 3, fill }); return (k) => n.setAttribute("width", w * k);
      });

      // tooltip values are read back from the height of each bar (55.7px is 10 applications)
      const tip = add("g", { class: "tip" });
      add("rect", { width: 262, height: 178, rx: 16, fill: "#1e293b" }, tip);
      const month = text(24, 42, 25, 700, "#fff", "", tip, "start");
      const rows = [["Approved", G], ["Pending", O], ["Rejected", "#ef4444"]].map(([t, fill], i) => { const y = 82 + i * 36; add("circle", { cx: 32, cy: y - 8, r: 8, fill }, tip); text(52, y, 22, 500, "#e2e8f0", t, tip, "start"); return text(238, y, 22, 700, "#fff", "", tip, "end"); });
      const label = (i, name) => () => { const [, g, o, r] = BARS[i]; month.textContent = name; [o - g, r - o, FLOOR - r].forEach((v, k) => { rows[k].textContent = Math.round(v / 5.57); }); };
      const cur = add("g", {});
      add("path", { d: CURSOR, fill: "#17171a", stroke: "#fff", "stroke-width": 1.5, "stroke-linejoin": "round", transform: "translate(-9 -5) scale(2.5)" }, cur);

      const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => 1 - (1 - v) ** 3;
      const shoot = camera(stage, world, W, H, cam);
      const render = () => {
        nums.forEach(([n, v]) => { n.textContent = Math.round(v * st.num); });
        total.textContent = Math.round(32 * st.donut);
        rings.forEach((f) => f(st.ring));
        bars.forEach((f, i) => f(ease(clamp(st.bar * 1.9 - i * 0.08))));
        donut.forEach((f, i) => { const n = f(clamp(st.donut * 3 - i)); if (!i) n.setAttribute("stroke-width", 19 + st.hot * 9); });
        lines.forEach((f) => f(st.prog));
        shoot();
      };
      gsap.set(tip, { autoAlpha: 0 }); gsap.set(cur, { x: 1500, y: 1250 });
      render();

      const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: "power3.inOut" }, onUpdate: render });
      const look = (x, y, w, at, d = 1.5) => tl.to(cam, { x, y, w, duration: d }, at);
      const move = (x, y, at, d = 1) => tl.to(cur, { x, y, duration: d }, at);
      const pop = (i, name, x, y, at) => { tl.call(label(i, name), null, at); tl.fromTo(tip, { autoAlpha: 0, x, y: y + 16 }, { autoAlpha: 1, x, y, duration: 0.35, ease: "power3.out", immediateRender: false }, at); };
      const fill = (k, d, at) => tl.to(st, { [k]: 1, duration: d, ease: "power2.out" }, at);
      fill("num", 1.6, 0.4); fill("ring", 1.4, 0.7); fill("bar", 2, 0.9); fill("donut", 1.8, 1.2); fill("prog", 1.4, 1.8);
      look(1180, 940, 1480, 3.2); move(1026, 1062, 3.4); pop(4, "May", 1070, 800, 4.5); tl.to(tip, { autoAlpha: 0, duration: 0.2 }, 6.1);
      move(1313, 990, 6.1, 0.9); pop(7, "Aug", 1356, 742, 7); tl.to(tip, { autoAlpha: 0, duration: 0.2 }, 8.7);
      look(2080, 950, 1080, 8.9); move(2196, 900, 9, 1.3); tl.to(st, { hot: 1, duration: 0.4 }, 10.2).to(st, { hot: 0, duration: 0.4 }, 12);
      look(W / 2, H / 2, W, 12.4, 1.6); move(1500, 1250, 12.4, 1.4);
      tl.to(st, { num: 0, ring: 0, bar: 0, donut: 0, prog: 0, duration: 0.7, ease: "power2.in" }, 16.2);
      return tl;
    }, ["Pause preview", "Play preview"]);
  });

  /* ---------- registration step bar: fills one step at a time, hovering a step holds it there ---------- */
  $$("[data-steps]").forEach((ol) => {
    const li = $$("li", ol);
    let at = 0, timer = 0, seen = false;
    const put = (n) => { at = n; li.forEach((l, k) => { l.classList.toggle("is-done", k < n); l.classList.toggle("is-now", k === n); $("small", l).textContent = k < n ? "Done" : k === n ? "In progress" : "Pending"; }); };
    if (still || !window.IntersectionObserver) { put(2); return; }
    const next = () => { clearTimeout(timer); if (seen) timer = setTimeout(() => { put(at >= li.length ? 0 : at + 1); next(); }, at >= li.length ? 2400 : 1500); };
    put(0);
    li.forEach((l, k) => l.addEventListener("pointerenter", () => { clearTimeout(timer); put(k); }));
    ol.addEventListener("pointerleave", next);
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) next(); else { clearTimeout(timer); put(0); } }, { threshold: 0.6 }).observe(ol);
  });

  /* ---------- officer prototype: plays by itself while it is on screen ---------- */
  $$("[data-play]").forEach((root) => {
    const { gsap } = window;
    const stage = $(".ox-play__stage", root), world = $(".ox-play__world", root), btn = $(".ox-play__btn", root), steps = $$(".ox-play__steps li", root);
    const p = (n) => $(`.p-${n}`, root), W = 1550, H = 958;
    const cam = { x: W / 2, y: H / 2, w: W };
    const shoot = camera(stage, world, W, H, cam);
    // still frame: the finished state, also what people with reduced motion see first
    ["done", "dim"].forEach((n) => { p(n).style.visibility = "visible"; });
    cam.x = 1200; cam.y = 300; cam.w = 1100; shoot();
    steps[3].classList.add("is-on");
    if (!gsap) return;

    const build = () => {
      const on = (n) => () => steps.forEach((s, i) => s.classList.toggle("is-on", i === n));
      const tall = stage.clientHeight > stage.clientWidth; // phones: start at the left edge of the form
      const cur = p("cur"), ring = $("i", cur), form = $("img", p("form"));
      gsap.set([p("form"), p("dim"), p("panel"), p("done"), p("ask"), p("toast"), p("chip")], { autoAlpha: 0 });
      gsap.set(cur, { autoAlpha: 1, x: 900, y: 640 });
      gsap.set([p("panel"), p("done")], { x: 556 });
      Object.assign(cam, { x: W / 2, y: H / 2, w: W });
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.2, defaults: { ease: "power3.inOut" }, onUpdate: shoot });
      const look = (x, y, w, at, d = 1.1) => tl.to(cam, { x, y, w, duration: d }, at);
      const move = (x, y, at, d = 1) => tl.to(cur, { x, y, duration: d }, at);
      const click = (at) => tl.fromTo(ring, { scale: 0.3, opacity: 0.85 }, { scale: 1.5, opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, at);
      const show = (n, at, from = {}) => tl.fromTo(p(n), { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: 0.45, ease: "power3.out", immediateRender: false }, at);
      const hide = (ns, at) => tl.to(ns.map(p), { autoAlpha: 0, duration: 0.3, ease: "none" }, at);

      tl.call(on(0), null, 0.01);
      look(1160, 330, 860, 0.7); move(1441, 322, 0.8); click(1.9);
      show("dim", 2.1); show("panel", 2.1, { x: 556 }); look(1200, 215, 760, 2.1); move(1471, 86, 3.4); click(4.5);
      tl.call(on(1), null, 4.7);
      show("form", 4.7); hide(["panel", "dim"], 4.7); look(tall ? 760 : 940, 400, 1180, 4.7); move(tall ? 1080 : 1300, 560, 4.9);
      tl.fromTo(form, { y: 0 }, { y: -1119, duration: 4.6, ease: "sine.inOut", immediateRender: false }, 5.9);
      look(1200, 700, 760, 10); move(1459, 869, 10.1);
      tl.call(on(2), null, 11); click(11.3);
      show("dim", 11.5); show("ask", 11.5, { scale: 0.94, y: 18 }); look(908, 478, 780, 11.5); move(1156, 558, 12.7); click(13.9);
      tl.call(on(3), null, 14.1);
      hide(["ask", "dim", "form"], 14.1); show("chip", 14.4); show("toast", 14.4, { y: -30 }); look(1180, 230, 820, 14.1); move(1380, 440, 14.3);
      hide(["toast"], 16.7); move(1441, 322, 16.6, 0.8); click(17.5);
      show("dim", 17.7); show("done", 17.7, { x: 556 }); look(1200, 335, 960, 17.7); move(1180, 700, 18);
      hide(["done", "dim", "chip"], 21.4); look(W / 2, H / 2, W, 21.4, 0.9); move(900, 640, 21.4, 0.9);
      return tl;
    };
    player(stage, btn, build, ["Pause", "Play"]);
  });

  /* ---------- enlarge a screen ---------- */
  const zoom = $(".ox-zoom");
  if (zoom && zoom.showModal) {
    const big = $("img", zoom);
    $$("[data-zoom]").forEach((b) => {
      const im = $("img", b), src = b.dataset.zoom, alt = src ? b.dataset.alt : im.alt;
      if (im) b.setAttribute("aria-label", `Enlarge: ${alt}`);
      b.addEventListener("click", () => {
        big.src = src || im.currentSrc || im.src; big.alt = alt;
        zoom.classList.toggle("is-tall", !!src || im.naturalHeight > im.naturalWidth);
        zoom.showModal(); zoom.scrollTo(0, 0);
      });
    });
    zoom.setAttribute("data-lenis-prevent", "");
    zoom.addEventListener("click", (e) => { if (e.target !== big) zoom.close(); });
  }

  const drawAll = () => { $$("[data-links]").forEach(drawLinks); };
  let q = 0;
  const later = () => { cancelAnimationFrame(q); q = requestAnimationFrame(drawAll); };
  drawAll();
  addEventListener("load", later);
  if (document.fonts) document.fonts.ready.then(later);
  // redraw whenever a chart changes size: window resize, late fonts or images
  if (window.ResizeObserver) { const ro = new ResizeObserver(later); $$("[data-links]").forEach((n) => ro.observe(n)); }
  else addEventListener("resize", later);
})();

(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("nomotion");
  const frame = document.querySelector(".ox-frame");
  if (reduce || !frame || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.15 })
    .from(".ox-hero__swirl img", { scale: 1.12, rotate: -5, opacity: 0, duration: 2, ease: "power3.out" }, 0)
    .from(".ox-hero__logo", { y: 24, opacity: 0, duration: 1.1 }, 0.2)
    .from(".ox-hero__title .ln > span", { yPercent: 105, duration: 1.4 }, 0.25)
    .from(".ox-hero__tags li", { y: 18, opacity: 0, duration: 1, stagger: 0.06 }, 0.5)
    .from(".ox-facts", { y: 30, opacity: 0, duration: 1.1, clearProps: "transform,opacity" }, 0.6)
    .from(".ox-ctas > *", { y: 20, opacity: 0, duration: 1, stagger: 0.08, clearProps: "transform,opacity" }, 0.75)
    .from(".ox-stage", { y: 90, duration: 1.4 }, 0.6);

  // Leaning back at the top of the page, flat once it reaches the middle of the screen
  gsap.fromTo(frame, { rotationX: 34, scale: 0.94 }, {
    rotationX: 0, scale: 1, ease: "none",
    scrollTrigger: { trigger: ".ox-hero", start: "top top", endTrigger: ".ox-stage", end: "top 18%", scrub: 0.6, invalidateOnRefresh: true },
  });
  gsap.to(".ox-hero__swirl", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".ox-hero", start: "top top", end: "bottom top", scrub: true } });

  /* ---------- below the hero ---------- */
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const once = (trigger, start = "top 80%") => ({ trigger, start, toggleActions: "play none none none" });

  const intro = $$(".ax-intro__text");
  if (intro.length) {
    intro.forEach((p) => { p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" "); });
    gsap.fromTo(".ax-intro__text .w", { opacity: 0.25 }, { opacity: 1, stagger: 0.08, ease: "none", scrollTrigger: { trigger: intro[0], start: "top 85%", endTrigger: intro[intro.length - 1], end: "bottom 62%", scrub: true } });
  }
  $$(".ax-sec__title").forEach((t) => gsap.from(t, { y: 46, opacity: 0, duration: 1.1, ease: "expo.out", scrollTrigger: once(t, "top 88%") }));

  // hierarchy builds the way work travels: from the agent up
  $$(".ox-tree").forEach((t) => gsap.from($$(".ox-node", t).reverse(), { y: 36, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.12, scrollTrigger: once(t, "top 70%") }));

  // panels rise a little as they arrive; they stay visible throughout
  $$(".ox-tile, .ox-can").forEach((t) => gsap.from(t, { y: 60, duration: 1.1, ease: "expo.out", clearProps: "transform", scrollTrigger: once(t, "top 92%") }));
  gsap.fromTo(".ox-wild > img", { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".ox-wild", start: "top bottom", end: "bottom top", scrub: true } });
  addEventListener("load", () => ScrollTrigger.refresh());
})();
