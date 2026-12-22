/* =========================================================
   Aaryan Kaushal — Portfolio interactions
   Works without GSAP/Lenis (content is visible by default);
   motion is layered on top when the libraries load.
   ========================================================= */
(() => {
  const reduce =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    new URLSearchParams(location.search).has("nomotion");
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Faces: inject + cursor-following pupils ---------- */
  // data-face="random": a fresh blob on every load, no two the same on one page
  const pool = Object.keys(window.FACES || {}).sort(() => Math.random() - 0.5);
  $$('[data-face="random"]').forEach((el, i) => { if (pool.length) el.dataset.face = pool[i % pool.length]; });
  $$("[data-face]").forEach((el) => {
    const svg = window.FACES && window.FACES[el.dataset.face];
    if (!svg) return;
    el.innerHTML = svg;
    el.classList.add("face");
    const s = el.querySelector("svg");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
  });

  /* Pupils follow the cursor everywhere except the hero (and faces whose pupils sit on the eye's edge) */
  const faces = $$(".face").filter((f) => !f.closest(".hero") && !["green-2", "yellow-2"].includes(f.dataset.face));
  let mx = innerWidth / 2, my = innerHeight / 3, eyeQueued = false;
  const moveEyes = () => {
    eyeQueued = false;
    faces.forEach((f) => {
      const r = f.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(d / 260, 1) * 7;
      f.querySelectorAll(".pupil").forEach((p) => (p.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`));
    });
  };
  if (!reduce) {
    const queue = () => { if (!eyeQueued) { eyeQueued = true; requestAnimationFrame(moveEyes); } };
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; queue(); }, { passive: true });
    addEventListener("scroll", queue, { passive: true });
  }

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  // In-page anchor links go through Lenis so the easing matches.
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const t = $(id);
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: -24, duration: 1.4 });
      else t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      history.replaceState(null, "", id);
    });
  });

  /* ---------- Nav hides on scroll down, returns on scroll up ---------- */
  const nav = $(".nav");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    if (nav) nav.classList.toggle("is-hidden", y > lastY && y > 400);
    lastY = y;
  }, { passive: true });

  /* ---------- Loader (first visit in a session only) ---------- */
  const loader = $(".loader");
  const intro = () => {
    if (!hasGSAP || reduce) return;
    const lines = $$(".cv-title .ln > span, .cs-hero h1 .line > span");
    gsap.from(lines, { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: 0.12 });
    // canvas UI assembles itself: frame draws, handles snap, panels drop in, cursors fly
    if ($(".sel")) {
      gsap.from(".sel__frame", { clipPath: "inset(0 100% 100% 0)", duration: 1.1, ease: "expo.inOut", delay: 0.2 });
      gsap.from(".sel__h, .sel__size", { scale: 0, duration: 0.5, ease: "back.out(2)", stagger: 0.06, delay: 0.9 });
      gsap.from(".cv-menu", { y: -24, opacity: 0, scale: 0.94, duration: 0.9, ease: "expo.out", delay: 0.9 });
      gsap.from(".cv-comment", { y: 30, opacity: 0, duration: 0.9, ease: "expo.out", delay: 1.05 });
      gsap.from(".cv-obj", { scale: 0, rotate: -30, duration: 0.9, ease: "back.out(1.6)", stagger: 0.12, delay: 1.1 });
      gsap.from(".cv-cursor--me", { x: innerWidth > 760 ? 260 : 120, y: innerWidth > 760 ? 160 : 60, opacity: 0, duration: 1.3, ease: "expo.out", delay: 1.2 });
      gsap.from(".cv-toolbar", { y: 80, opacity: 0, duration: 1, ease: "expo.out", delay: 1 });
    }
    gsap.from(".cs-hero .sticker", {
      scale: 0, rotate: -25, duration: 1, ease: "back.out(1.6)", stagger: 0.1, delay: 0.7,
    });
    gsap.from(".title-line, .hero__scroll, .cs-hero .lead, .cs-hero .back, .cs-meta", {
      y: 24, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.08, delay: 0.5,
    });
  };
  if (loader) {
    const seen = sessionStorage.getItem("ak-loaded");
    if (seen || reduce || !hasGSAP) { loader.remove(); intro(); }
    else {
      sessionStorage.setItem("ak-loaded", "1");
      const count = $(".loader__count", loader);
      const o = { v: 0 };
      gsap.timeline()
        .to(o, { v: 100, duration: 1.3, ease: "power2.inOut", onUpdate: () => (count.textContent = Math.round(o.v) + "%") })
        .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut", onComplete: () => loader.remove() }, "+=0.1")
        .add(intro, "-=0.45");
    }
  } else intro();

  /* ---------- Marquees: velocity-aware infinite loop ---------- */
  $$("[data-marquee]").forEach((m) => {
    const track = $(".marquee__track", m);
    const group = $(".marquee__group", m);
    if (!track || !group) return;
    // Clone until the track is at least 2× the viewport, so the loop never shows a gap.
    let w = group.getBoundingClientRect().width;
    while (track.scrollWidth < innerWidth * 2 + w) {
      const c = group.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      track.appendChild(c);
    }
    if (reduce) return;
    const base = parseFloat(m.dataset.mspeed || "60"); // px per second
    let dir = m.dataset.dir === "right" ? 1 : -1;
    let x = 0, boost = 0, last = performance.now(), prevScroll = scrollY, hover = false;
    m.addEventListener("pointerenter", () => (hover = true));
    m.addEventListener("pointerleave", () => (hover = false));
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      const ds = scrollY - prevScroll; prevScroll = scrollY;
      boost += (Math.min(Math.abs(ds) * 0.8, 12) - boost) * 0.08;
      const speed = hover ? base * 0.25 : base * (1 + boost);
      x += dir * speed * dt;
      w = group.getBoundingClientRect().width;
      if (x <= -w) x += w; if (x > 0) x -= w;
      track.style.transform = `translate3d(${x}px,0,0)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* ---------- Work carousel: drag + buttons ---------- */
  $$("[data-carousel], [data-rail]").forEach((wrap) => {
    const rail = wrap.matches("[data-rail]") ? wrap : $(".shots", wrap);
    if (!rail) return;
    const step = () => (rail.firstElementChild?.getBoundingClientRect().width || 400) + 20;
    $("[data-prev]", wrap)?.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: reduce ? "auto" : "smooth" }));
    $("[data-next]", wrap)?.addEventListener("click", () => rail.scrollBy({ left: step(), behavior: reduce ? "auto" : "smooth" }));
    let down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft;
      rail.classList.add("is-dragging");
    });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const d = e.clientX - sx;
      if (Math.abs(d) > 4) moved = true;
      rail.scrollLeft = sl - d;
    });
    addEventListener("pointerup", () => { down = false; rail.classList.remove("is-dragging"); });
    rail.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    rail.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") rail.scrollBy({ left: step(), behavior: "smooth" });
      if (e.key === "ArrowLeft") rail.scrollBy({ left: -step(), behavior: "smooth" });
    });
  });

  /* ---------- FAQ accordion ---------- */
  $$(".faq__item").forEach((item) => {
    const btn = $(".faq__q", item);
    btn.addEventListener("click", () => {
      const open = !item.classList.contains("is-open");
      $$(".faq__item.is-open").forEach((o) => {
        o.classList.remove("is-open");
        $(".faq__q", o).setAttribute("aria-expanded", "false");
      });
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  /* ---------- Copy email ---------- */
  const toast = $(".toast");
  $$("[data-copy]").forEach((b) =>
    b.addEventListener("click", async () => {
      const text = b.dataset.copy;
      try { await navigator.clipboard.writeText(text); }
      catch {
        const t = document.createElement("textarea");
        t.value = text; document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); } catch {}
        t.remove();
      }
      if (toast) {
        toast.classList.add("is-on");
        clearTimeout(toast._t);
        toast._t = setTimeout(() => toast.classList.remove("is-on"), 2200);
      }
    })
  );

  /* ---------- Before / after slider ---------- */
  $$(".ba").forEach((ba) => {
    const input = $("input", ba);
    const set = () => ba.style.setProperty("--pos", input.value + "%");
    input.addEventListener("input", set); set();
  });

  /* ---------- "Who I am" words light up as you read ---------- */
  const about = $(".about__text, .intro__text");
  if (about) {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("pill-face")) walk(n);
      });
    };
    walk(about);
    const words = $$(".w", about);
    if (!hasGSAP || reduce) words.forEach((w) => w.classList.add("on"));
    else {
      ScrollTrigger.create({
        trigger: about, start: "top 80%", end: "bottom 45%",
        onUpdate: (st) => {
          const n = Math.round(st.progress * words.length);
          words.forEach((w, i) => w.classList.toggle("on", i < n));
        },
        onLeave: () => words.forEach((w) => w.classList.add("on")),
      });
    }
  }

  /* ---------- Scroll choreography (GSAP only) ---------- */
  if (hasGSAP && !reduce) {
    gsap.registerPlugin(ScrollTrigger);

    // Headings: line-by-line mask reveal
    $$(".cs-heading h2, [data-lines]").forEach((h) => {
      gsap.from($$(".line > span", h), {
        yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.07,
        scrollTrigger: { trigger: h, start: "top 88%", toggleActions: "play none none none" },
      });
    });

    // Generic gentle rise for blocks
    $$("[data-reveal]").forEach((el) => {
      gsap.from(el, {
        y: 50, opacity: 0, duration: 1.1, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 92%", toggleActions: "play none none none" },
      });
    });
    $$("[data-stagger]").forEach((el) => {
      gsap.from(el.children, {
        y: 40, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none none" },
      });
    });

    // Images wipe in with clip-path, then drift
    $$("[data-wipe]").forEach((el) => {
      gsap.fromTo(el, { clipPath: "inset(12% 8% 12% 8% round 28px)" }, {
        clipPath: "inset(0% 0% 0% 0% round 28px)", duration: 1.4, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none none" },
      });
    });
    $$("[data-parallax]").forEach((el) => {
      const amt = parseFloat(el.dataset.parallax) || 10;
      gsap.fromTo(el, { yPercent: -amt / 2 }, {
        yPercent: amt / 2, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
      });
    });

    // Floating stickers drift at their own speed
    $$("[data-speed]").forEach((el) => {
      const s = parseFloat(el.dataset.speed);
      gsap.to(el, {
        y: () => -s * 120, rotate: s * 18, ease: "none",
        scrollTrigger: { trigger: el.closest("section, header, footer") || el, start: "top bottom", end: "bottom top", scrub: true },
      });
    });

    // Faces pop in where they sit
    $$("[data-pop]").forEach((el) => {
      gsap.from(el, {
        scale: 0, rotate: -30, duration: 0.9, ease: "back.out(1.7)",
        scrollTrigger: { trigger: el, start: "top 92%", toggleActions: "play none none none" },
      });
    });

    // Case-study cover: the screen rises out of the photo
    const coverScreen = $(".cs-cover__screen");
    if (coverScreen) {
      gsap.fromTo(coverScreen, { yPercent: 30 }, {
        yPercent: 0, ease: "none",
        scrollTrigger: { trigger: ".cs-cover", start: "top 90%", end: "center 45%", scrub: true },
      });
    }

    // Recalculate after images settle
    addEventListener("load", () => ScrollTrigger.refresh());
  }


  /* ---------- Menu sheet ---------- */
  const menu = $("#menu");
  const openBtn = $("[data-menu-open]");
  if (menu && openBtn) {
    const setMenu = (open) => {
      menu.classList.toggle("is-open", open);
      openBtn.setAttribute("aria-expanded", String(open));
      if (lenis) open ? lenis.stop() : lenis.start();
      if (open) $(".menu__close", menu).focus(); else openBtn.focus();
    };
    openBtn.addEventListener("click", () => setMenu(true));
    $("[data-menu-close]", menu).addEventListener("click", () => setMenu(false));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false); });
  }

  /* ---------- Hero canvas: live selection size, menu, comment, tools, cursors ---------- */
  const heroCanvas = $(".hero .cv-stage");
  if (heroCanvas) {
    const hero = $(".hero");
    const sel = $("[data-sel]", hero), sizeTag = $("[data-size]", hero);
    const setSize = () => { const z = parseFloat(getComputedStyle(heroCanvas).zoom) || 1; sizeTag.textContent = `${Math.round(sel.offsetWidth * z)} × ${Math.round(sel.offsetHeight * z)}`; };
    setSize(); addEventListener("resize", setSize);
    if (document.fonts) document.fonts.ready.then(setSize);

    const items = $$(".cv-menu li", hero), menu = $(".cv-menu", hero);
    const tools = $$(".cv-toolbar > .cv-tool", hero);
    const modes = $$(".cv-mode .cv-tool", hero);
    const typeEl = $("[data-type]", hero), send = $(".cv-send", hero);
    const me = $(".cv-cursor--me", hero), click = $(".cv-click", hero);
    const phrases = ["2026 Edition", "Open to full-time roles", "Freelance? Let's talk", "Hi, I'm Aaryan 👋"];

    const setMenu = (i) => { items.forEach((li, k) => li.classList.toggle("is-on", k === i)); menu.style.setProperty("--i", i); };
    const setTool = (i) => tools.forEach((t, k) => { t.classList.toggle("is-on", k === i); t.classList.toggle("show-tip", k === i && !paused); });
    let paused = false, mi = 0, ti = 0;
    $(".cv-toolbar", hero).addEventListener("pointerenter", () => { paused = true; tools.forEach((t) => t.classList.remove("show-tip")); });
    $(".cv-toolbar", hero).addEventListener("pointerleave", () => { paused = false; });
    tools.forEach((t, k) => t.addEventListener("click", () => { ti = k; setTool(k); }));
    modes.forEach((t) => t.addEventListener("click", () => modes.forEach((m) => m.classList.toggle("is-on", m === t))));
    items.forEach((li, k) => li.addEventListener("pointerenter", () => { mi = k; setMenu(k); }));

    if (!reduce) {
      // menu + tool bar step through their options
      setInterval(() => { if (!document.hidden) { mi = (mi + 1) % items.length; setMenu(mi); } }, 2400);
      setInterval(() => { if (!document.hidden && !paused) { ti = (ti + 1) % tools.length; setTool(ti); } }, 1900);

      // comment types, sends, clears, types the next line
      let pi = 0;
      const type = async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        for (;;) {
          const txt = phrases[pi];
          for (let c = 1; c <= txt.length; c++) { typeEl.textContent = txt.slice(0, c); await wait(55 + Math.random() * 60); }
          await wait(1800);
          send.classList.add("is-sent"); await wait(260); send.classList.remove("is-sent");
          for (let c = txt.length; c >= 0; c--) { typeEl.textContent = txt.slice(0, c); await wait(22); }
          pi = (pi + 1) % phrases.length; await wait(350);
        }
      };
      setTimeout(type, 2600);

      // cursors wander; mine clicks now and then
      if (hasGSAP) {
        const wander = (el, rx, ry, dur) => {
          const go = () => gsap.to(el, { x: gsap.utils.random(-rx, rx), y: gsap.utils.random(-ry, ry), duration: dur * gsap.utils.random(0.7, 1.3), ease: "sine.inOut", onComplete: go });
          gsap.delayedCall(2.6, go);
        };
        if (matchMedia("(min-width: 761px)").matches) wander(me, 70, 40, 2.4);
        setInterval(() => { click.classList.remove("go"); void click.offsetWidth; click.classList.add("go"); }, 3100);

        // grid drifts a touch with the pointer, like panning the canvas
        hero.addEventListener("pointermove", (e) => {
          const r = hero.getBoundingClientRect();
          gsap.to(hero.querySelector(".cv-grid"), { "--gx": `${((e.clientX - r.left) / r.width - 0.5) * -24}px`, "--gy": `${((e.clientY - r.top) / r.height - 0.5) * -24}px`, duration: 0.8, ease: "power3.out" });
        });
      }
    }
  }

  /* ---------- Nav turns light once the dome has covered the hero ---------- */
  const heroEl = $(".hero");
  const introEl = $(".intro");
  if (nav && heroEl && introEl) {
    const tone = () => nav.classList.toggle("is-dark", introEl.getBoundingClientRect().top > nav.offsetHeight);
    addEventListener("scroll", tone, { passive: true }); tone();
  }

  if (hasGSAP && !reduce) {
    // Domes swell as they rise (reference: the cream character climbing over the hero)
    $$(".intro").forEach((sec) => {
      const c = $(".dome--c", sec), sides = $$(".dome--l, .dome--r", sec), eyes = $(".dome-eyes", sec);
      if (c) gsap.fromTo(c, { scale: 0.55 }, { scale: 1, ease: "none", transformOrigin: "50% 0%",
        scrollTrigger: { trigger: sec, start: "top bottom", end: "top 15%", scrub: true } });
      if (sides.length) gsap.fromTo(sides, { yPercent: 35 }, { yPercent: 0, ease: "none",
        scrollTrigger: { trigger: sec, start: "top bottom", end: "top 10%", scrub: true } });
      if (eyes) gsap.from(eyes.children, { scaleY: 0.1, duration: 0.5, ease: "power2.out", stagger: 0.05, repeat: 1, yoyo: false,
        scrollTrigger: { trigger: sec, start: "top 60%", toggleActions: "play none none none" } });
    });
    // CTA crowd pops up one by one
    const crowd = $$(".crowd > span");
    if (crowd.length) gsap.from(crowd, { yPercent: 110, duration: 1.1, ease: "back.out(1.4)", stagger: { each: 0.07, from: "center" },
      scrollTrigger: { trigger: ".crowd", start: "top 100%", toggleActions: "play none none none" } });
    gsap.from(".crowd .speech", { scale: 0, duration: 0.6, ease: "back.out(2)", delay: 0.6,
      scrollTrigger: { trigger: ".crowd", start: "top 100%", toggleActions: "play none none none" } });
    // Hero content sinks + fades a touch as it is covered
    if (heroEl) gsap.to(".hero__center", { yPercent: -12, opacity: 0.35, ease: "none",
      scrollTrigger: { trigger: ".stage", start: "top top", end: () => "+=" + innerHeight, scrub: true } });
    // Kinetic band rows slide in opposite directions with scroll
    $$("[data-band]").forEach((row) => {
      const dir = parseFloat(row.dataset.band);
      gsap.fromTo(row, { xPercent: dir < 0 ? 0 : -25 }, { xPercent: dir < 0 ? -25 : 0, ease: "none",
        scrollTrigger: { trigger: row.closest("section"), start: "top bottom", end: "bottom top", scrub: true } });
    });
    // Footer wordmark letters rise
    const word = $(".footer__word");
    if (word) gsap.from(word.children, { yPercent: 100, duration: 1, ease: "expo.out", stagger: 0.05,
      scrollTrigger: { trigger: word, start: "top 98%", toggleActions: "play none none none" } });
    // Project tiles lift in a stagger
    gsap.from(".pgrid > *", { y: 60, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.1,
      scrollTrigger: { trigger: ".pgrid", start: "top 85%", toggleActions: "play none none none" } });
  }

  /* ---------- Case study: right-side index ---------- */
  const index = $(".cs-index");
  if (index) {
    const links = $$("a", index);
    const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
    const bar = $(".cs-progress i", index);
    const firstSection = sections[0];
    const update = () => {
      const y = innerHeight * 0.35;
      let active = 0;
      sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= y) active = i; });
      links.forEach((a, i) => {
        const on = i === active;
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      const endEl = index.dataset.indexEnd && $(index.dataset.indexEnd);
      const past = endEl && endEl.getBoundingClientRect().top < innerHeight * 0.75;
      const show = firstSection && firstSection.getBoundingClientRect().top < innerHeight * 0.9 && !past;
      index.classList.toggle("is-visible", !!show);
      if (bar) {
        const max = document.documentElement.scrollHeight - innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      }
      // keep the active pill visible on the mobile bar
      const act = links[active];
      if (act && index.scrollWidth > index.clientWidth) {
        const l = act.offsetLeft - index.clientWidth / 2 + act.offsetWidth / 2;
        index.scrollTo({ left: l });
      }
    };
    let q = false;
    addEventListener("scroll", () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; update(); }); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }
})();
