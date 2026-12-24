(function () {
  "use strict";

  const prefix = window.__ASSET_PREFIX__ || "../../";

  function asset(path) {
    return prefix + String(path).replace(/^\//, "");
  }

  function bootSingleSlide() {
    if (document.querySelector("[data-hero-push-slide]")) return;

    window.__HERO_SLIDES = [
      {
        eyebrow: "Tanzania",
        titleLines: ["Let's Go Birding,", "Tanzania"],
        lead:
          "Specialist-led birding and wildlife safaris from Iringa – Tanzania and East Africa, with indigenous guides and small groups.",
        image: "assets/images/home/hero/slide-birding-2.jpg",
        objectPosition: "52% 38%",
        ctaHref: "birding/index.html",
        ctaText: "Explore birding safaris",
        ctaStyle: "outline",
        durationMs: 14000,
      },
    ];

    const mediaHost = document.querySelector("[data-hero-push-media]");
    const s = window.__HERO_SLIDES[0];
    if (!mediaHost || !s) return;
    const style = `--hero-obj:${s.objectPosition};--hero-obj-mobile:${s.objectPosition}`;
    mediaHost.innerHTML = `<div class="hero-push-slide is-active" data-hero-push-slide data-duration="${s.durationMs}" data-slide-index="0" aria-hidden="false">
      <img class="hero-push-photo" src="${asset(s.image)}" alt="" width="1920" height="1080" decoding="sync" loading="eager" fetchpriority="high" style="${style}" />
      <div class="hero-push-slide-scrim" aria-hidden="true"></div>
    </div>`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    bootSingleSlide();
    document.dispatchEvent(new CustomEvent("site:content-rendered"));
    window.initPageMotion?.();
    document.querySelector("[data-tsm-replay]")?.addEventListener("click", () => {
      window.updateHeroCopy?.(0);
      document.querySelectorAll("[data-split-section]").forEach((el) => el.classList.remove("is-in"));
      window.initSectionSplitTitles?.();
      window.initPageMotion?.();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
})();