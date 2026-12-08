(function () {
  const ASSET = "../../";
  const SPECS_URL = `${ASSET}specs/`;
  const DEFAULTS = {
    titleLines: ["Let's Go Birding,", "Tanzania"],
    lead:
      "Specialist-led birding and wildlife safaris from Iringa – preview hero photos from specs/ at full quality.",
    ctaHref: "birding/index.html",
    ctaText: "Explore birding safaris",
    ctaStyle: "outline",
    variant: "birding",
    eyebrow: "Tanzania",
    durationMs: 12000,
  };

  let catalog = { slides: [] };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slideDuration(s) {
    return s.durationMs || DEFAULTS.durationMs;
  }

  function slideMarkup(s, index) {
    const pos = s.objectPosition || "50% 42%";
    const posMobile = s.objectPositionMobile || pos;
    const style = `--hero-obj:${pos};--hero-obj-mobile:${posMobile}`;
    const src = `${SPECS_URL}${encodeURIComponent(s.file)}`;
    const fetch = index === 0 ? ' fetchpriority="high"' : "";
    const decoding = index === 0 ? "sync" : "async";
    const loading = index === 0 ? "eager" : "lazy";
    const alt = escapeHtml(s.file);
    const variant = s.variant === "wildlife" ? " hero-push-slide--wildlife" : "";
    return `<div class="hero-push-slide${index === 0 ? " is-active" : ""}${variant}" data-hero-push-slide data-duration="${slideDuration(s)}" data-slide-index="${index}" data-specs-file="${escapeHtml(s.file)}" aria-hidden="${index === 0 ? "false" : "true"}">
        <img class="hero-push-photo" src="${src}" alt="${alt}" width="${s.width || 1920}" height="${s.height || 1080}" decoding="${decoding}" loading="${loading}"${fetch} style="${style}" />
      </div>`;
  }

  function heroSlidesForEngine() {
    return catalog.slides.map((s) => ({
      ...DEFAULTS,
      ...s,
      image: `specs/${s.file}`,
    }));
  }

  function updateMeta(index) {
    const s = catalog.slides[index];
    if (!s) return;
    const fileEl = document.querySelector("[data-specs-file]");
    const dimsEl = document.querySelector("[data-specs-dims]");
    if (fileEl) fileEl.textContent = s.file;
    if (dimsEl) {
      dimsEl.textContent = s.width && s.height ? `${s.width}×${s.height}` : "";
    }
    document.querySelectorAll("[data-specs-thumb]").forEach((btn, i) => {
      btn.classList.toggle("is-current", i === index);
    });
  }

  function patchHeroCopy() {
    const orig = window.updateHeroCopy;
    window.updateHeroCopy = function (index) {
      const slides = window.__HERO_SLIDES;
      const s = slides?.[index] || slides?.[0];
      orig?.(index);
      const eyebrow = document.querySelector("[data-hero-eyebrow]");
      if (eyebrow && s?.eyebrow) eyebrow.textContent = s.eyebrow;
      updateMeta(index);
      retriggerTitleLineAnim();
    };
  }

  function retriggerTitleLineAnim() {
    document.querySelectorAll(".hero-push-title-line").forEach((line) => {
      line.style.animation = "none";
      void line.offsetWidth;
      line.style.animation = "";
    });
  }

  function renderReviewGrid() {
    const host = document.querySelector("[data-specs-review-grid]");
    if (!host) return;
    host.innerHTML = catalog.slides
      .map((s, i) => {
        const src = `${SPECS_URL}${encodeURIComponent(s.file)}`;
        return `<button type="button" class="specs-review-thumb${i === 0 ? " is-current" : ""}" data-specs-thumb data-slide-index="${i}" aria-label="Show ${escapeHtml(s.file)}">
          <img src="${src}" alt="" loading="lazy" decoding="async" />
          <span>${escapeHtml(s.file)}</span>
        </button>`;
      })
      .join("");

    host.querySelectorAll("[data-specs-thumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.getAttribute("data-slide-index") || "0", 10);
        document.querySelector("[data-hero-push]")?.querySelectorAll(".hero-push-bar")?.[i]?.click();
      });
    });
  }

  function enrichDimensions() {
    return Promise.all(
      catalog.slides.map(
        (s) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              s.width = img.naturalWidth;
              s.height = img.naturalHeight;
              resolve();
            };
            img.onerror = () => resolve();
            img.src = `${SPECS_URL}${encodeURIComponent(s.file)}`;
          })
      )
    );
  }

  async function init() {
    const res = await fetch("slides.json");
    const data = await res.json();
    catalog.slides = data.slides || [];
    if (!catalog.slides.length) return;

    await enrichDimensions();

    const mediaHost = document.querySelector("[data-hero-push-media]");
    const heroRoot = document.querySelector("[data-hero-push]");
    if (mediaHost) {
      mediaHost.innerHTML = catalog.slides.map(slideMarkup).join("");
    }
    if (heroRoot) {
      heroRoot.dataset.heroSlideCount = String(catalog.slides.length);
      delete heroRoot.dataset.heroPushInit;
    }

    window.__HERO_SLIDES = heroSlidesForEngine();
    patchHeroCopy();

    heroRoot?.classList.add("is-ready");

    renderReviewGrid();
    window.initHeroPush?.();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();