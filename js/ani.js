/* =========================================================
   ANI App case study: scroll choreography
   Everything is readable without this file; motion is
   layered on top when GSAP + ScrollTrigger are present.
   ========================================================= */
/* ---------- annotated after-screens: pins + hand-drawn arrows (runs with or without motion) ---------- */
(() => {
  /* live app button: Apple devices go to the App Store, everyone else to Google Play */
  if (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent))
    document.querySelectorAll(".ax-live[data-ios]").forEach((a) => { a.href = a.dataset.ios; });

  const NS = "http://www.w3.org/2000/svg";
  const annos = [...document.querySelectorAll(".ax-anno")];
  if (!annos.length) return;

  annos.forEach((a) => {
    const shots = [...a.querySelectorAll(".ax-anno__shot")];
    a.querySelectorAll(".ax-note").forEach((n, k) => {
      const shot = shots[+n.dataset.img || 0];
      const pin = document.createElement("span");
      pin.className = "ax-pin";
      // the same number marks the pin and its note (shown on small screens, where notes become a list)
      pin.dataset.n = n.dataset.n = k + 1;
      pin.setAttribute("aria-hidden", "true");
      pin.style.setProperty("--x", n.dataset.x);
      pin.style.setProperty("--y", n.dataset.y);
      shot.appendChild(pin);
      n._pin = pin;
      if (+n.style.getPropertyValue("--y") > 0.78) n.classList.add("ax-note--up");
    });
  });

  const draw = () => {
    annos.forEach((a) => {
      const svg = a.querySelector(".ax-anno__svg");
      svg.innerHTML = "";
      if (getComputedStyle(svg).display === "none") return;
      const ar = a.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${ar.width} ${ar.height}`);
      a.querySelectorAll(".ax-note").forEach((n, k) => {
        const left = !!n.closest(".ax-anno__col--l");
        const nr = n.getBoundingClientRect(), pr = n._pin.getBoundingClientRect();
        if (!pr.width) return;
        const sx = (left ? nr.right + 10 : nr.left - 10) - ar.left;
        const sy = nr.top + 9 - ar.top;
        const px = pr.left + pr.width / 2 - ar.left, py = pr.top + pr.height / 2 - ar.top;
        const dx = px - sx, dy = py - sy, d = Math.hypot(dx, dy) || 1;
        const ex = px - (dx / d) * 10, ey = py - (dy / d) * 10;
        const bend = (k % 2 ? 1 : -1) * Math.min(28, d * 0.18);
        const c1x = sx + dx * 0.42, c1y = sy + bend;
        const c2x = ex - dx * 0.18, c2y = ey + bend * 0.4;
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", `M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}`);
        path.setAttribute("pathLength", "1");
        path.classList.add("ax-arrow");
        const ang = Math.atan2(ey - c2y, ex - c2x), L = 8, W = 4.5;
        const bx = ex - Math.cos(ang) * L, by = ey - Math.sin(ang) * L;
        const head = document.createElementNS(NS, "path");
        head.setAttribute("d", `M${ex},${ey} L${bx + Math.sin(ang) * W},${by - Math.cos(ang) * W} L${bx - Math.sin(ang) * W},${by + Math.cos(ang) * W} Z`);
        head.classList.add("ax-arrow-head");
        svg.append(path, head);
      });
    });
  };
  window.__axDraw = draw;
  let q = 0;
  const later = () => { cancelAnimationFrame(q); q = requestAnimationFrame(draw); };
  addEventListener("resize", later);
  addEventListener("load", later);
  document.querySelectorAll(".ax-anno img").forEach((im) => im.complete ? later() : im.addEventListener("load", later));
  if (document.fonts) document.fonts.ready.then(later);
  later();
})();

(() => {
  const reduce =
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    new URLSearchParams(location.search).has("nomotion");
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  const { gsap, ScrollTrigger } = window;
  try { build(); } catch (err) {
    // Safety net: if any animation fails to set up, finish every tween so nothing stays hidden.
    console.error("[ani] motion disabled:", err);
    ScrollTrigger.getAll().forEach((t) => t.kill());
    gsap.globalTimeline.getChildren(true, true, false).forEach((t) => t.progress(1).kill());
    document.querySelectorAll(".ax-wall").forEach((w) => w.classList.remove("is-live"));
  }

  function build() {
  gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mobile = matchMedia("(max-width: 760px)").matches;

  /* ---------- landing: entrance, then drift (details stay sharp and fully visible) ---------- */
  const land = $(".ax-land");
  if (land) {
    const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.15 });
    tl.from(".ax-land__bg img", { scale: 1.22, filter: "blur(30px) saturate(1.05) brightness(.3)", duration: 2.2, ease: "power3.out" }, 0)
      .from(".ax-land__logo", { y: 24, opacity: 0, duration: 1.1 }, 0.25)
      .from(".ax-land__title .ln > span", { yPercent: 105, duration: 1.4 }, 0.3)
      .from(".ax-land__tags li", { y: 18, opacity: 0, duration: 1, stagger: 0.06 }, 0.6)
      .from(".ax-facts", { y: 30, opacity: 0, duration: 1.2 }, 0.75)
      .from(".ax-ctas", { y: 20, opacity: 0, duration: 1 }, 0.9);

    gsap.to(".ax-land__body", {
      y: () => -innerHeight * 0.32, ease: "none",
      scrollTrigger: { trigger: land, start: "top top", end: "bottom top", scrub: true },
    });
    gsap.to(".ax-land__bg", {
      yPercent: 18, ease: "none",
      scrollTrigger: { trigger: land, start: "top top", end: "bottom top", scrub: true },
    });
  }

  /* ---------- intro line: words brighten as you read ---------- */
  const intro = $(".ax-intro__text");
  if (intro) {
    intro.innerHTML = intro.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
    gsap.fromTo($$(".w", intro), { opacity: 0.16 }, {
      opacity: 1, stagger: 0.08, ease: "none",
      scrollTrigger: { trigger: intro, start: "top 82%", end: "bottom 42%", scrub: true },
    });
  }

  /* ---------- screen wall: tilted plane straightens while screens rise in from below, then one comes forward ---------- */
  const wall = $(".ax-wall");
  if (wall) {
    wall.classList.add("is-live");
    const plane = $(".ax-wall__plane", wall);
    const cols = $$(".ax-col", wall);
    const capEl = $(".ax-wall__cap", wall);
    const cap = $$(".ax-wall__cap span", wall);
    const hero = $('.ax-col[data-col="2"] img:nth-child(2)', wall); // the new home screen

    gsap.set(plane, { transformPerspective: 1400, xPercent: -50, yPercent: -50 });
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      // ends 90% of a screen early: the phone holds still there while the app plays
      scrollTrigger: { trigger: wall, start: "top 55%", end: "bottom 190%", scrub: 0.9, invalidateOnRefresh: true },
    });

    // 0 → 0.4: the tilted wall straightens out
    tl.fromTo(plane,
      { rotationX: 28, rotationZ: -16, scale: mobile ? 1.1 : 0.92, yPercent: -56 },
      { rotationX: 0, rotationZ: 0, scale: 1, yPercent: -50, duration: 0.4, ease: "power1.inOut" }, 0);

    // ...while every screen rises from below the fold, middle column first.
    // Hidden at time 0 too, so nothing shows before the rise (later fromTo's lose
    // their start state when the timeline is invalidated on refresh).
    const allImgs = $$(".ax-col img", wall);
    const below = () => innerHeight * 1.15;
    gsap.set(allImgs, { y: below(), opacity: 0 });
    tl.set(allImgs, { y: below, opacity: 0 }, 0);
    const order = [2, 1, 3, 0, 4];
    cols.forEach((c, i) => {
      tl.fromTo($$("img", c), { y: () => innerHeight * 1.15, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, stagger: 0.025, ease: "power3.out" }, order.indexOf(i) * 0.035);
    });

    // caption
    tl.fromTo(capEl, { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.04)
      .fromTo(cap, { yPercent: 45, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.04, duration: 0.1, ease: "power2.out" }, 0.05)
      .to(capEl, { opacity: 0, duration: 0.1 }, 0.36);

    // 0 → 0.75: columns slide past each other; the middle one settles at 0 for a clean zoom
    cols.forEach((c, i) => {
      if (i === 2) { tl.fromTo(c, { yPercent: -12 }, { yPercent: 0, duration: 0.64, ease: "power1.out" }, 0); return; }
      const dir = i % 2 ? 1 : -1;
      tl.fromTo(c, { yPercent: dir * -10 }, { yPercent: dir * 12, duration: 0.75 }, 0);
    });

    // 0.66 → 1: everything else steps back; the home screen comes forward
    const others = $$(".ax-col img", wall).filter((im) => im !== hero);
    tl.to(others, { opacity: 0.1, duration: 0.14 }, 0.66);
    const zoom = () => Math.min((innerHeight * 0.84) / (hero.offsetHeight || 1), (innerWidth * 0.86) / (hero.offsetWidth || 1), 3.2);
    const inPlane = (axis) => {
      let v = 0, el = hero;
      while (el && el !== plane) { v += axis === "x" ? el.offsetLeft : el.offsetTop; el = el.offsetParent; }
      return v;
    };
    tl.to(plane, {
      scale: () => zoom(),
      x: () => -(inPlane("x") + hero.offsetWidth / 2 - plane.offsetWidth / 2) * zoom(),
      y: () => -(inPlane("y") + hero.offsetHeight / 2 - plane.offsetHeight / 2) * zoom(),
      duration: 0.34, ease: "power2.inOut",
    }, 0.66);

    appDemo(wall, hero, tl);
  }

  /* ---------- the app plays by itself once the wall has zoomed in ----------
     Sits exactly over the zoomed home screen and starts on the same image.
     Coordinates are pixels of the 760 x 1571 screen images. Nothing in it reacts to a pointer. */
  function appDemo(wall, hero, wallTl) {
    const stick = $(".ax-wall__stick", wall), W = 760, H = 1571;
    const app = document.createElement("div");
    app.className = "ax-app";
    app.setAttribute("aria-hidden", "true");
    const names = ["home", "quick-reads", "photos", "gallery", "video", "playlist", "search-trending", "search-results", "article"];
    app.innerHTML = `<img class="ax-app__frame" src="assets/ani/home.webp" alt="" /><div class="ax-app__screen">${names.map((n) => `<img data-s="${n}" src="assets/ani/${n}.webp" alt="" />`).join("")}</div><i class="ax-app__island"></i><i class="ax-app__touch"></i>`;
    stick.append(app);
    const s = (n) => $(`[data-s="${n}"]`, app), touch = $(".ax-app__touch", app);

    const demo = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: "power3.inOut" } });
    let z = 1, t = 1;
    demo.set($$("[data-s]", app), { autoAlpha: 0, x: 0, y: 0, scale: 1, zIndex: 0 }, 0)
      .set(s("home"), { autoAlpha: 1, zIndex: 1 }, 0)
      .set(touch, { x: 560, y: 1180, scale: 1, opacity: 0 }, 0);
    // finger glides to a point, presses, lifts; the screen answers as it lifts
    const tap = (x, y, wait = 0) => {
      t += wait;
      demo.to(touch, { opacity: 1, duration: 0.25, ease: "power2.out" }, t).to(touch, { x, y, duration: 0.75 }, t)
        .to(touch, { scale: 0.72, duration: 0.14, ease: "power2.out" }, t + 0.8).to(touch, { scale: 1, duration: 0.3, ease: "power2.out" }, t + 0.94)
        .to(touch, { opacity: 0, duration: 0.3, ease: "power2.out" }, t + 1.15);
      t += 0.96;
    };
    // a new screen arrives on top of the old one, then the old one is put away
    const enter = (to, from, vars, d = 0.5) => {
      demo.set(s(to), { zIndex: ++z }, t).fromTo(s(to), { autoAlpha: 1, x: 0, y: 0, scale: 1, ...vars }, { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: d, ease: "power3.out", immediateRender: false }, t)
        .set(s(from), { autoAlpha: 0 }, t + d);
      t += d;
    };
    // the top screen leaves and shows the one underneath
    const leave = (from, to, vars, d = 0.42) => {
      demo.set(s(to), { autoAlpha: 1, x: 0, y: 0, scale: 1, zIndex: ++z }, t).set(s(from), { zIndex: ++z }, t)
        .to(s(from), { ...vars, duration: d, ease: "power3.inOut" }, t).set(s(from), { autoAlpha: 0 }, t + d);
      t += d;
    };
    const FADE = { autoAlpha: 0 }, RIGHT = { x: W }, UP = { y: H };

    tap(242, 1479); enter("quick-reads", "home", FADE, 0.25);
    tap(515, 1479, 1.3); enter("photos", "quick-reads", FADE, 0.25);
    tap(258, 417, 0.9); enter("gallery", "photos", { autoAlpha: 0, scale: 0.82 }, 0.5);
    tap(77, 155, 1.3); leave("gallery", "photos", { autoAlpha: 0, scale: 0.86 });
    tap(379, 1479, 0.4); enter("video", "photos", UP, 0.6);
    tap(675, 744, 1); enter("playlist", "video", FADE, 0.35);
    tap(70, 147, 1.4); leave("playlist", "photos", UP, 0.5);
    tap(103, 1479, 0.3); enter("home", "photos", FADE, 0.25);
    tap(598, 155, 0.6); enter("search-trending", "home", RIGHT);
    tap(222, 348, 0.8); enter("search-results", "search-trending", FADE, 0.25);
    tap(263, 662, 0.8); enter("article", "search-results", RIGHT);
    tap(77, 155, 2); leave("article", "search-results", RIGHT);
    tap(77, 155, 0.3); leave("search-results", "home", RIGHT);
    demo.to({}, { duration: 0.4 }, t);

    // play only while the zoom is finished and the phone is on screen
    let on = false, seen = false;
    const fit = () => {
      const h = hero.getBoundingClientRect(), b = stick.getBoundingClientRect();
      gsap.set(app, { left: h.left - b.left + h.width / 2, top: h.top - b.top + h.height / 2, xPercent: -50, yPercent: -50, scale: h.height / H });
    };
    const sync = () => {
      const want = seen && wallTl.progress() > 0.999;
      if (want === on) return;
      on = want;
      if (on) { fit(); app.classList.add("is-on"); demo.play(); }
      else {
        demo.pause();
        if (wallTl.progress() <= 0.999) { app.classList.remove("is-on"); demo.time(0); }
      }
    };
    wallTl.eventCallback("onUpdate", sync);
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; sync(); }, { threshold: 0.15 }).observe(stick);
    ScrollTrigger.addEventListener("refresh", () => { if (on) requestAnimationFrame(fit); });
  }

  /* ---------- in the wild: two photos drift at different speeds ---------- */
  const wild = $(".ax-wild");
  if (wild) {
    const st = { trigger: wild, start: "top bottom", end: "bottom top", scrub: true };
    if (!mobile) { // on phones the photos stack full-bleed and stay whole
      gsap.fromTo(".ax-wild__a img", { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: "none", scrollTrigger: st });
      gsap.fromTo(".ax-wild__b", { y: 90 }, { y: -60, ease: "none", scrollTrigger: { ...st } });
    }
    gsap.from(".ax-wild__cap > *, .ax-wild__title span", { yPercent: 60, opacity: 0, stagger: 0.12, duration: 0.9, ease: "expo.out",
      scrollTrigger: { trigger: wild, start: "top 70%" } });
  }

  /* ---------- section titles + copy: rise in ---------- */
  $$(".ax-sec__title, .ax-sec__text, .ax-cmp__head, .ax-end > *").forEach((el) => {
    gsap.from(el, {
      y: 46, opacity: 0, duration: 1.1, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none none" },
    });
  });

  /* where it started: the old row lands first, the new row answers it */
  $$(".ax-then__row").forEach((row, r) => {
    gsap.from($$("figure, .ax-then__label", row), {
      y: 60, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.07, delay: r * 0.1,
      scrollTrigger: { trigger: row, start: "top 85%", toggleActions: "play none none none" },
    });
  });

  /* bullets: the face pops, then the line */
  $$(".ax-points li").forEach((li, i) => {
    const t = gsap.timeline({ scrollTrigger: { trigger: li, start: "top 90%", toggleActions: "play none none none" }, delay: (i % 2) * 0.08 });
    t.from($(".ax-bullet", li), { scale: 0, rotate: -40, duration: 0.8, ease: "expo.out" })
      .from($("div", li), { x: -14, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.08);
  });

  /* comparisons: before settles, arrow pops, after slides in from the right */
  $$(".ax-cmp").forEach((c) => {
    const t = gsap.timeline({ scrollTrigger: { trigger: c, start: "top 78%", toggleActions: "play none none none" } });
    t.from($(".ax-cmp__side--old", c), { y: 40, opacity: 0, duration: 0.9, ease: "expo.out" })
      .from($(".ax-cmp__arrow", c), { scale: 0, duration: 0.6, ease: "expo.out" }, 0.25)
      .from($(".ax-cmp__side--new", c), { x: mobile ? 0 : 60, y: mobile ? 40 : 0, opacity: 0, duration: 1, ease: "expo.out" }, 0.3)
      .from($$(".ax-anno__shot", c), { y: 50, duration: 1.1, ease: "expo.out", stagger: 0.08 }, 0.35)
      .from($$(".ax-pin", c), { scale: 0, duration: 0.5, ease: "expo.out", stagger: 0.06 }, 0.9)
      .from($$(".ax-note", c), { opacity: 0, y: 12, duration: 0.7, ease: "expo.out", stagger: 0.08 }, 0.95)
      .add(() => {
        if (window.__axDraw) window.__axDraw();
        gsap.set($(".ax-anno__svg", c), { opacity: 1 });
        $$(".ax-arrow", c).forEach((p, k) => gsap.fromTo(p, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, delay: k * 0.08, ease: "power2.out" }));
        gsap.fromTo($$(".ax-arrow-head", c), { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.6, stagger: 0.08 });
      }, 1.5);
    gsap.set($(".ax-anno__svg", c), { opacity: 0 });
  });

  /* ---------- parallax interludes: three speeds ---------- */
  $$(".ax-inter").forEach((g) => {
    const sp = { p1: 22, p2: -14, p3: 34 };
    Object.entries(sp).forEach(([k, v]) => {
      const im = $("." + k, g);
      if (!im) return;
      gsap.fromTo(im, { yPercent: v }, {
        yPercent: -v, ease: "none",
        scrollTrigger: { trigger: g, start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  });

  /* next project cover: slow push */
  const next = $(".ax-next img");
  if (next) {
    gsap.fromTo(next, { yPercent: -10 }, {
      yPercent: 10, ease: "none",
      scrollTrigger: { trigger: ".ax-next", start: "top bottom", end: "bottom top", scrub: true },
    });
  }

  addEventListener("load", () => ScrollTrigger.refresh());
  }
})();
