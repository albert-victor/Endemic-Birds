(function () {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let splitIo = null;
  let riseIo = null;
  let staggerIo = null;

  const SPLIT_SEL = "[data-split-section], [data-split-line]";

  const HERO_ZONE =
    ".hero-push, .hero--landing, .hero:not(.hero-push), .page-hero-inner, .pkg-grad-hero, .dest-hero-band, .hero-trust-badges, [data-hero-copy], [data-hero-split]";

  const MOTION_EXCLUDE =
    ".site-footer, .pkg-detail-flow, .pkg-detail-body, .filters-bar, form[data-filters], .nav, [data-header], [data-no-field-motion]";

  function motionRoot() {
    return document.querySelector("main#main, main, [data-home-mount]") || document.body;
  }

  function inExcludedZone(el) {
    return Boolean(el.closest(`${HERO_ZONE}, ${MOTION_EXCLUDE}`));
  }

  function stripLegacyReveal(el) {
    el.classList.remove("reveal", "reveal-fade-up", "reveal-item", "is-visible");
    el.removeAttribute("data-reveal");
    el.removeAttribute("data-reveal-once");
    el.removeAttribute("data-reveal-delay");
    el.removeAttribute("data-reveal-mirror");
  }

  function upgradeToFieldRise(el) {
    if (!el || el.dataset.fieldMotionUpgraded === "1") return;
    if (el.hasAttribute("data-field-rise")) return;
    stripLegacyReveal(el);
    el.setAttribute("data-field-rise", "");
    el.dataset.fieldMotionUpgraded = "1";
  }

  function upgradeToSplit(el, mode) {
    if (!el || el.dataset.fieldMotionUpgraded === "1") return;
    if (el.hasAttribute("data-split-section") || el.hasAttribute("data-split-line")) return;
    if (el.tagName === "H1" && !el.hasAttribute("data-hero-split")) {
      upgradeToFieldRise(el);
      return;
    }
    stripLegacyReveal(el);
    if (mode === "line" || el.classList.contains("carousel-row-title") || el.closest(".cta-band")) {
      el.setAttribute("data-split-line", "");
    } else {
      el.setAttribute("data-split-section", "");
    }
    el.dataset.fieldMotionUpgraded = "1";
  }

  function upgradeLegacyTextReveals(root) {
    root.querySelectorAll(
      ".catalog-page-head .eyebrow, .section-head .eyebrow, .home-section-head .eyebrow, .about-gallery-section__eyebrow"
    ).forEach((el) => {
      if (inExcludedZone(el)) return;
      if (!el.hasAttribute("data-field-rise")) upgradeToFieldRise(el);
    });

    root.querySelectorAll(
      ".catalog-page-head .section-lead, .section-head .section-lead, .section-head-cta, .home-section-head .section-lead"
    ).forEach((el) => {
      if (inExcludedZone(el)) return;
      if (el.hasAttribute("data-reveal") || el.classList.contains("reveal") || el.classList.contains("reveal-fade-up")) {
        upgradeToFieldRise(el);
      } else if (!el.hasAttribute("data-field-rise")) {
        upgradeToFieldRise(el);
      }
    });

    root.querySelectorAll(
      "h2.section-title, h2.detail-heading, h2.about-gallery-section__title, .about-page-head h2"
    ).forEach((el) => {
      if (inExcludedZone(el)) return;
      if (el.hasAttribute("data-split-section") || el.hasAttribute("data-split-line")) return;
      if (el.hasAttribute("data-reveal") || el.classList.contains("reveal") || el.classList.contains("reveal-fade-up")) {
        upgradeToSplit(el);
      } else if (el.classList.contains("section-title") || el.classList.contains("detail-heading")) {
        upgradeToSplit(el);
      }
    });

    root.querySelectorAll(".carousel-row-title, .cta-band > h2").forEach((el) => {
      if (inExcludedZone(el)) return;
      upgradeToSplit(el, "line");
    });

    root.querySelectorAll(".about-sub-head").forEach((head) => {
      if (inExcludedZone(head)) return;
      stripLegacyReveal(head);
      head.querySelectorAll(".eyebrow, .about-sub-lead, p:not(.eyebrow)").forEach((el) => upgradeToFieldRise(el));
      const h1 = head.querySelector("h1");
      if (h1) upgradeToFieldRise(h1);
      head.dataset.fieldMotionUpgraded = "1";
    });

    root.querySelectorAll("section.detail-section[data-reveal], section.detail-section.reveal[data-reveal]").forEach((section) => {
      if (inExcludedZone(section)) return;
      const h2 = section.querySelector(":scope > h2.detail-heading, :scope > h2:first-of-type");
      if (h2) upgradeToSplit(h2);
      stripLegacyReveal(section);
      section.setAttribute("data-field-rise", "");
      section.dataset.fieldMotionUpgraded = "1";
    });

    root.querySelectorAll(".detail-section.reveal[data-reveal], .detail-section[data-reveal]").forEach((block) => {
      if (block.tagName !== "DIV" && block.tagName !== "SECTION") return;
      if (inExcludedZone(block)) return;
      if (block.classList.contains("detail-section--wide") && block.querySelector(".detail-gallery")) return;
      const h2 = block.querySelector(":scope > h2.detail-heading, :scope > h2:first-of-type");
      if (h2) upgradeToSplit(h2);
      stripLegacyReveal(block);
      block.setAttribute("data-field-rise", "");
      block.dataset.fieldMotionUpgraded = "1";
    });

    root.querySelectorAll(".reveal-fade-up[data-reveal], .reveal[data-reveal]").forEach((el) => {
      if (inExcludedZone(el)) return;
      if (el.dataset.fieldMotionUpgraded === "1") return;
      if (el.hasAttribute("data-field-rise") || el.hasAttribute("data-split-section") || el.hasAttribute("data-split-line")) {
        return;
      }
      if (el.closest(".pkg-detail-flow, .pkg-detail-body")) return;
      if (el.querySelector(".catalog-grid, .alt-card-grid, .pkg-ind-sheet, .dest-ind-spot")) return;

      if (el.matches("h2, h3")) {
        upgradeToSplit(el, el.closest(".cta-band") ? "line" : undefined);
        return;
      }
      if (el.matches("p, cite, blockquote, .about-sub-actions, .about-lead, .section-intro")) {
        upgradeToFieldRise(el);
        return;
      }
      if (el.matches(".cta-band, header.section-head, header.catalog-page-head")) {
        el.querySelectorAll("h2.section-title, h2").forEach((h2) => upgradeToSplit(h2, el.classList.contains("cta-band") ? "line" : undefined));
        el.querySelectorAll(".eyebrow, .section-lead, p").forEach((p) => {
          if (p.tagName === "H2") return;
          upgradeToFieldRise(p);
        });
        stripLegacyReveal(el);
        if (!el.hasAttribute("data-field-rise")) el.setAttribute("data-field-rise", "");
        el.dataset.fieldMotionUpgraded = "1";
        return;
      }
      if (el.matches("aside.detail-aside, .detail-aside, .detail-gallery-top-band, .inspire-band-quote")) {
        upgradeToFieldRise(el);
      }
    });
  }

  function wrapWord(text, index) {
    const outer = document.createElement("span");
    outer.className = "kw";
    const inner = document.createElement("span");
    inner.className = "kw__i";
    inner.style.setProperty("--i", String(index));
    inner.textContent = text;
    outer.appendChild(inner);
    return outer;
  }

  function splitWords(el) {
    if (!el || el.dataset.splitWordsDone === "1") return;
    el.dataset.splitWordsDone = "1";
    let n = 0;

    function walk(node) {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.nodeValue.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            frag.appendChild(wrapWord(p, n++));
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1 && ch.tagName !== "BR") {
          walk(ch);
        }
      });
    }

    walk(el);
    el.classList.add("is-split");
  }

  function activateSplitLines(root) {
    const scope = root?.querySelectorAll ? root : document;
    scope.querySelectorAll(SPLIT_SEL).forEach((el) => {
      splitWords(el);
      if (el.closest("[data-field-rise]")?.classList.contains("is-in")) {
        el.classList.add("is-in");
      }
    });
  }

  function markIn(el) {
    el.classList.add("is-in");
    activateSplitLines(el);
    el.querySelectorAll(SPLIT_SEL).forEach((t) => {
      if (t.classList.contains("is-split")) t.classList.add("is-in");
    });
  }

  function syncHorizontalRise(parent) {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const bandY = vh * 0.02;
    const bandX = 8;
    [...parent.children].forEach((child, i) => {
      if (child.classList.contains("is-in")) return;
      const rect = child.getBoundingClientRect();
      const inView =
        rect.top < vh - bandY &&
        rect.bottom > bandY &&
        rect.left < vw - bandX &&
        rect.right > bandX;
      if (!inView) return;
      child.style.setProperty("--rise-i", String(i % 10));
      markIn(child);
    });
  }

  let horizontalTrackIo = null;

  function bindHorizontalFieldRise(parent) {
    const tick = () => requestAnimationFrame(() => syncHorizontalRise(parent));
    if (parent.dataset.fieldRiseScroll !== "1") {
      parent.dataset.fieldRiseScroll = "1";
      parent.addEventListener("scroll", tick, { passive: true });
      window.addEventListener("scroll", tick, { passive: true });
      window.addEventListener("resize", tick, { passive: true });
    }
    tick();
  }

  function bindHorizontalTrackIO(main) {
    if (reduce || !("IntersectionObserver" in window)) return;
    if (!horizontalTrackIo) {
      horizontalTrackIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) syncHorizontalRise(en.target);
          });
        },
        { rootMargin: "0px 0px -5% 0px", threshold: [0, 0.05, 0.12] }
      );
    }
    main
      .querySelectorAll("[data-field-rise-stagger].dest-row-track--scroll, [data-field-rise-stagger].carousel-track")
      .forEach((track) => {
        if (track.dataset.fieldRiseIo === "1") return;
        track.dataset.fieldRiseIo = "1";
        horizontalTrackIo.observe(track);
      });
  }

  function observeFieldMotion(main) {
    activateSplitLines(main);

    if (reduce) {
      main.querySelectorAll(SPLIT_SEL).forEach((el) => el.classList.add("is-in"));
      main.querySelectorAll("[data-field-rise], [data-field-rise-stagger] > *").forEach((el) => el.classList.add("is-in"));
      return;
    }

    if (!splitIo) {
      splitIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            const el = en.target;
            splitWords(el);
            el.classList.add("is-in");
            splitIo.unobserve(el);
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
      );
    }

    main.querySelectorAll(SPLIT_SEL).forEach((el) => {
      if (el.classList.contains("is-in")) return;
      if (!el.classList.contains("is-split")) splitWords(el);
      splitIo.observe(el);
    });

    if (!riseIo) {
      riseIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            markIn(en.target);
            riseIo.unobserve(en.target);
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
      );
    }

    main.querySelectorAll("[data-field-rise]:not(.is-in)").forEach((el) => riseIo.observe(el));

    if (!staggerIo) {
      staggerIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            const parent = en.target;
            const capAttr = parent.getAttribute("data-field-rise-cap");
            const cap = capAttr ? parseInt(capAttr, 10) : NaN;
            [...parent.children].forEach((child, i) => {
              const riseI = Number.isFinite(cap) ? Math.min(i, cap) : i % 10;
              child.style.setProperty("--rise-i", String(riseI));
              markIn(child);
            });
            staggerIo.unobserve(parent);
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
      );
    }

    main
      .querySelectorAll("[data-field-rise-stagger].dest-row-track--scroll, [data-field-rise-stagger].carousel-track")
      .forEach((parent) => bindHorizontalFieldRise(parent));

    bindHorizontalTrackIO(main);

    main
      .querySelectorAll("[data-field-rise-stagger]:not(.dest-row-track--scroll):not(.carousel-track)")
      .forEach((parent) => {
        const pending = [...parent.children].filter((c) => !c.classList.contains("is-in"));
        if (pending.length) staggerIo.observe(parent);
      });
  }

  function initFieldMotion() {
    const doc = document;
    const main = motionRoot();
  if (!main) return;

    doc.body.classList.add("has-field-motion", "has-home-field-motion");

    upgradeLegacyTextReveals(main);
    observeFieldMotion(main);
  }

  window.initFieldMotion = initFieldMotion;
  window.initSectionSplitTitles = initFieldMotion;
  window.initHomeFieldMotion = initFieldMotion;

  document.addEventListener("DOMContentLoaded", () => initFieldMotion());
  document.addEventListener("site:content-rendered", () => initFieldMotion());
  document.addEventListener("site:layout-ready", () => initFieldMotion());
})();