/* ═══════════════════════════════════════════════════════════
   Revoluxion OS — presentation site
   Progressive enhancement only: the page works with JS off.
   ═══════════════════════════════════════════════════════════ */
(() => {
  "use strict";

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── scroll reveal ─────────────────────────────────────── */
  const revealables = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    revealables.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealables.forEach((el) => io.observe(el));
  }

  /* ── topbar: solidify on scroll ────────────────────────── */
  const topbar = document.getElementById("topbar");
  const onScroll = () => topbar.classList.toggle("is-scrolled", scrollY > 12);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });

  /* ── nav: highlight the section in view ────────────────── */
  const links = [...document.querySelectorAll(".nav-link")];
  const targets = links
    .map((l) => document.querySelector(l.getAttribute("href")))
    .filter(Boolean);

  if (targets.length && "IntersectionObserver" in window) {
    const navIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          links.forEach((l) =>
            l.classList.toggle(
              "is-active",
              l.getAttribute("href") === "#" + entry.target.id
            )
          );
        }
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    targets.forEach((t) => navIo.observe(t));
  }

  /* ── glass sheen follows the pointer (--mx / --my) ─────── */
  if (!reduced && matchMedia("(hover: hover)").matches) {
    const surfaces = document.querySelectorAll(".glass, .glass-deep");
    let raf = 0;
    let px = 0;
    let py = 0;

    const flush = () => {
      raf = 0;
      document.querySelectorAll(".sheen-live").forEach((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((px - r.left) / r.width) * 100 + "%");
        el.style.setProperty("--my", ((py - r.top) / r.height) * 100 + "%");
      });
    };

    addEventListener(
      "pointermove",
      (e) => {
        px = e.clientX;
        py = e.clientY;
        if (!raf) raf = requestAnimationFrame(flush);
      },
      { passive: true }
    );

    surfaces.forEach((el) => {
      el.addEventListener("pointerenter", () => el.classList.add("sheen-live"));
      el.addEventListener("pointerleave", () => el.classList.remove("sheen-live"));
    });
  }

  /* ── animated counters for the RAM stats ───────────────── */
  const counters = document.querySelectorAll("[data-count]");
  const animate = (el) => {
    const target = parseFloat(el.dataset.count);
    if (reduced || target === 0) {
      el.textContent = String(target);
      return;
    }
    const decimals = String(el.dataset.count).includes(".") ? 1 : 0;
    const start = performance.now();
    const dur = 1100;

    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const countIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            animate(entry.target);
            countIo.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => countIo.observe(el));
  } else {
    counters.forEach((el) => (el.textContent = el.dataset.count));
  }
})();
