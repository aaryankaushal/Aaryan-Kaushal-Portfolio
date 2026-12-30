/* Case study hero, shared by every project page (css/cs-hero.css).
   window.csPlayer  play/pause for a self-playing preview
   window.csPhone   a phone that moves through its own screens */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("nomotion");

  // plays while on screen, pauses off screen or by button; with reduced motion it waits for the button
  window.csPlayer = (stage, btn, build, words) => {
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

  /* script(api) describes the taps. Coordinates are pixels of the 760 x 1571 screen images.
     The first name in `screens` is where the loop starts and must also be where it ends. */
  const W = 760, H = 1571;
  window.csPhone = (phone, path, screens, script) => {
    const { gsap } = window;
    const app = document.createElement("div");
    app.className = "ph-phone__app";
    app.setAttribute("aria-hidden", "true");
    app.innerHTML = `<img src="${path}${screens[0]}.webp" alt="" /><div class="ph-phone__screen">${screens.map((n) => `<img data-s="${n}" src="${path}${n}.webp" alt="" />`).join("")}</div><i class="ph-phone__island"></i><i class="ph-phone__touch"></i>`;
    phone.append(app);
    const fit = () => { app.style.transform = `scale(${phone.clientWidth / W})`; };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(phone); else addEventListener("resize", fit);

    const s = (n) => $(`[data-s="${n}"]`, app), touch = $(".ph-phone__touch", app);
    const tl = gsap.timeline({ paused: true, repeat: -1 });
    let z = 1, t = 0;
    tl.set(screens.map(s), { autoAlpha: 0, x: 0, y: 0, scale: 1, zIndex: 0 }, 0)
      .set(s(screens[0]), { autoAlpha: 1, zIndex: 1 }, 0)
      .set(touch, { x: 560, y: 1180, scale: 1, opacity: 0 }, 0);

    const FROM = { fade: { autoAlpha: 0 }, right: { x: W }, up: { y: H }, zoom: { autoAlpha: 0, scale: 0.82 } };
    script({
      wait: (d) => { t += d; },
      // the finger glides to a point, presses and lifts; the screen answers as it lifts
      tap: (x, y) => {
        tl.to(touch, { opacity: 1, duration: 0.25, ease: "power2.out" }, t).to(touch, { x, y, duration: 0.75, ease: "power3.inOut" }, t)
          .to(touch, { scale: 0.72, duration: 0.14, ease: "power2.out" }, t + 0.8).to(touch, { scale: 1, duration: 0.3, ease: "power2.out" }, t + 0.94)
          .to(touch, { opacity: 0, duration: 0.3, ease: "power2.out" }, t + 1.15);
        t += 0.96;
      },
      // a new screen arrives on top of the old one
      enter: (to, from, how = "fade") => {
        const d = how === "fade" ? 0.25 : 0.55;
        tl.set(s(to), { zIndex: ++z }, t)
          .fromTo(s(to), { autoAlpha: 1, x: 0, y: 0, scale: 1, ...FROM[how] }, { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: d, ease: "power3.out", immediateRender: false }, t)
          .set(s(from), { autoAlpha: 0 }, t + d);
        t += d;
      },
      // the top screen leaves and shows the one underneath
      leave: (from, to, how) => {
        tl.set(s(to), { autoAlpha: 1, x: 0, y: 0, scale: 1, zIndex: ++z }, t).set(s(from), { zIndex: ++z }, t)
          .to(s(from), { ...FROM[how], duration: 0.45, ease: "power3.inOut" }, t).set(s(from), { autoAlpha: 0 }, t + 0.45);
        t += 0.45;
      },
    });
    tl.to({}, { duration: 0.1 }, t);
    return tl;
  };

  /* ---------- entrance and scroll ---------- */
  const frame = $(".ph-frame");
  if (still || !frame || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.15 })
    .from(".ph__swirl img", { scale: 1.12, rotate: -5, opacity: 0, duration: 2, ease: "power3.out" }, 0)
    .from(".ph__logo", { y: 24, opacity: 0, duration: 1.1 }, 0.2)
    .from(".ph__title .ln > span", { yPercent: 105, duration: 1.4 }, 0.25)
    .from(".ph__tags li", { y: 18, opacity: 0, duration: 1, stagger: 0.06 }, 0.5)
    .from(".ph-facts", { y: 30, opacity: 0, duration: 1.1, clearProps: "transform,opacity" }, 0.6)
    .from(".ph-ctas > *", { y: 20, opacity: 0, duration: 1, stagger: 0.08, clearProps: "transform,opacity" }, 0.75)
    .from(".ph-stage", { y: 90, duration: 1.4 }, 0.6);

  // Leaning back at the top of the page, flat once it reaches the middle of the screen
  gsap.fromTo(frame, { rotationX: 34, scale: 0.94 }, {
    rotationX: 0, scale: 1, ease: "none",
    scrollTrigger: { trigger: ".ph", start: "top top", endTrigger: ".ph-stage", end: "top 18%", scrub: 0.6, invalidateOnRefresh: true },
  });
  gsap.to(".ph__swirl", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".ph", start: "top top", end: "bottom top", scrub: true } });
})();
