(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let siteContentRendered = false;
  let siteLayoutReady = false;

  document.addEventListener("site:content-rendered", () => {
    siteContentRendered = true;
  });

  document.addEventListener("site:layout-ready", () => {
    siteLayoutReady = true;
  });

  function inferScope(loader) {
    const explicit = loader?.dataset?.loaderScope;
    if (explicit && explicit !== "auto") return explicit;
    const body = document.body;
    if (!body) return "page";
    if (body.dataset.nav === "home" || body.hasAttribute("data-home-mount")) return "home";
    const path = location.pathname.replace(/\\/g, "/");
    if (/\/packages\/?(index\.html)?$/.test(path) || body.querySelector?.('[data-catalog="packages"]')) return "packages";
    if (document.querySelector("[data-catalog]")) return "catalog";
    if (body.dataset.detail) return body.dataset.detail;
    return body.dataset.nav || "page";
  }

  function pageLoadWeight(scope) {
    let w = 0.45;
    if (scope === "home") {
      if (document.querySelector("[data-hero-push], .hero-push")) w += 0.55;
      if (document.querySelector("[data-home-why-split], [data-bird-of-day], [data-home-reviews]")) w += 0.35;
    }
    if (scope === "packages" || scope === "catalog") w += 0.4;
    if (scope === "package" || scope === "destination" || scope === "accommodation") w += 0.25;
    return w;
  }

  function timingForScope(scope, weight) {
    const heavy = scope === "home" || scope === "packages" || scope === "catalog";
    const caps = heavy
      ? { minBase: 220, minPerW: 45, maxBase: 1100, maxPerW: 180, maxCap: 1900 }
      : { minBase: 180, minPerW: 35, maxBase: 900, maxPerW: 140, maxCap: 1500 };
    return {
      minMs: Math.min(Math.round(caps.minBase + weight * caps.minPerW), heavy ? 520 : 420),
      maxMs: Math.min(Math.round(caps.maxBase + weight * caps.maxPerW), caps.maxCap),
    };
  }

  function ensureLoaderMarkup(loader, attempt = 0) {
    const inner = loader.querySelector(".site-loader-inner");
    if (!inner) return;
    if (inner.querySelector(".eb-loader-stack")) {
      window.EndemicLoaderDots?.activate(inner.querySelector(".eb-loader-stack"));
      return;
    }
    if (!window.EndemicLoaderDots) {
      if (attempt < 20) window.setTimeout(() => ensureLoaderMarkup(loader, attempt + 1), 25);
      return;
    }
    inner.innerHTML = window.EndemicLoaderDots.stackMarkup();
    window.EndemicLoaderDots.activate(inner.querySelector(".eb-loader-stack"));
  }

  function pinLandingScroll() {
    if (location.hash && location.hash.length > 1) return;
    const root = document.documentElement;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => {
      root.style.scrollBehavior = "";
    });
  }

  function finish(loader) {
    pinLandingScroll();
    loader.classList.add("is-done");
    document.documentElement.classList.remove("is-loading", "is-branded-entry");
    document.documentElement.classList.add("is-app-ready");
    document.querySelector(".hero-push")?.classList.add("is-ready");
    document.dispatchEvent(new CustomEvent("site:app-ready"));
    window.setTimeout(() => loader.remove(), reduceMotion ? 0 : 320);
  }

  function needsContentEvent(scope) {
    if (scope === "packages" || scope === "home" || scope === "catalog") return true;
    if (document.querySelector("[data-home-mount], [data-about-sub-mount], [data-catalog], [data-detail]")) return true;
    if (scope === "package" || scope === "destination" || scope === "accommodation") return true;
  }

  function packagesCatalogPopulated() {
    const root = document.querySelector('[data-catalog="packages"]');
    if (!root) return false;
    const list = root.querySelector("[data-catalog-list]");
    const bento = root.querySelector("[data-catalog-bento]");
    return Boolean((list && list.children.length > 0) || (bento && bento.children.length > 0));
  }

  function scopeContentReady(scope) {
    if (!needsContentEvent(scope)) return true;
    if (scope === "packages") return siteContentRendered && packagesCatalogPopulated();
    return siteContentRendered;
  }

  function layoutReady() {
    if (siteLayoutReady) return true;
    return Boolean(document.querySelector("[data-header]"));
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((resolve) => {
        window.setTimeout(resolve, ms);
      }),
    ]);
  }

  function extractUrlFromCssValue(raw) {
    if (!raw) return null;
    const m = String(raw).match(/url\(\s*['"]?([^'")]+)/i);
    return m ? m[1].trim() : null;
  }

  function collectHeroBackgroundUrls() {
    const urls = new Set();
    document.querySelectorAll("[style*='--hero-img'], .hero-slide[style]").forEach((el) => {
      const style = el.getAttribute("style") || "";
      const heroVar = style.match(/--hero-img:\s*url\([^)]+\)/i);
      if (heroVar) {
        const u = extractUrlFromCssValue(heroVar[0].replace(/^[^:]*:\s*/, ""));
        if (u) urls.add(u);
      }
    });
    return [...urls];
  }

  function resolveUrl(url) {
    if (!url || url.startsWith("data:")) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    try {
      return new URL(url, location.href).href;
    } catch {
      return null;
    }
  }

  function preloadImage(url) {
    const resolved = resolveUrl(url);
    if (!resolved) return Promise.resolve();
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve();
      img.onerror = () => resolve();
      img.src = resolved;
    });
  }

  function criticalImageElements() {
    const seen = new Set();
    const out = [];
    const pushImg = (img) => {
      if (!img || seen.has(img)) return;
      seen.add(img);
      out.push(img);
    };

    document.querySelectorAll(".eb-loader-logo").forEach(pushImg);
    const zones = [
      "[data-hero-push]",
      "[data-hero-push-media]",
      ".hero-push-media",
      ".hero--landing",
      ".detail-hero",
      "[data-detail-hero]",
      "[data-header]",
      "#main",
    ];
    zones.forEach((sel) => {
      const root = document.querySelector(sel);
      if (!root) return;
      const limit = sel === "#main" ? 20 : 12;
      [...root.querySelectorAll("img[src]")].slice(0, limit).forEach(pushImg);
    });
    return out;
  }

  function waitForImg(img) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    if (img.complete) return Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener("load", resolve, { once: true });
      img.addEventListener("error", resolve, { once: true });
    });
  }

  function waitForCriticalImages() {
    const imgs = criticalImageElements();
    const bg = collectHeroBackgroundUrls().map(preloadImage);
    const imgWaits = imgs.map(waitForImg);
    return Promise.all([...imgWaits, ...bg]);
  }

  function waitForFonts() {
    if (!document.fonts?.ready) return Promise.resolve();
    return withTimeout(document.fonts.ready.catch(() => {}), 700);
  }

  function waitUntilReady(scope, weight) {
    const { minMs, maxMs } = timingForScope(scope, weight);
    const started = Date.now();
    let domReady = document.readyState !== "loading";
    let contentReady = scopeContentReady(scope);
    let fontsReady = false;
    let criticalImagesReady = false;

    waitForFonts().then(() => {
      fontsReady = true;
    });

    const refreshCriticalImages = () =>
      withTimeout(waitForCriticalImages(), 650).then(() => {
        criticalImagesReady = true;
      });

    const contentRequired = needsContentEvent(scope);
    const visibleFloor = 1600;
    const safetyMs = Math.max(contentRequired ? Math.max(maxMs, 8000) : maxMs, visibleFloor);

    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        resolve();
      };

      const visibleMs = 1200;

      const animationPlaying = () =>
        Boolean(document.querySelector("[data-site-loader] .eb-loader-stack.is-playing"));

      const tryDone = () => {
        if (settled) return;
        if (!domReady || !layoutReady()) return;
        if (!contentReady) contentReady = scopeContentReady(scope);
        if (!fontsReady || !criticalImagesReady) return;
        const elapsed = Date.now() - started;
        const held = elapsed >= Math.max(minMs, visibleMs);
        if (contentReady && held && animationPlaying()) settle();
        else if (contentReady && elapsed >= Math.max(minMs, visibleMs) + 700) settle();
        else if (!contentRequired && elapsed >= Math.max(maxMs, visibleMs) && animationPlaying()) settle();
      };

      const tick = () => {
        if (!contentReady) contentReady = scopeContentReady(scope);
        tryDone();
      };

      if (!domReady) {
        document.addEventListener(
          "DOMContentLoaded",
          () => {
            domReady = true;
            refreshCriticalImages();
            tick();
          },
          { once: true }
        );
      } else {
        refreshCriticalImages();
      }

      const onContent = () => {
        contentReady = scopeContentReady(scope);
        refreshCriticalImages();
        tick();
      };

      document.addEventListener("site:content-rendered", onContent, { passive: true });
      document.addEventListener("site:layout-ready", onContent, { passive: true });
      document.addEventListener("endemic:media-ready", onContent, { passive: true });

      const poll = window.setInterval(tick, 90);
      window.setTimeout(() => {
        window.clearInterval(poll);
        settle();
      }, safetyMs + 50);
    });
  }

  function init() {
    if (document.documentElement.classList.contains("is-app-ready")) return;
    const loader = document.querySelector("[data-site-loader]");
    if (!loader) return;
    if (loader.classList.contains("is-done")) return;

    const scope = inferScope(loader);
    loader.dataset.loaderScope = scope;

    document.documentElement.classList.add("is-loading", "is-branded-entry");
    ensureLoaderMarkup(loader);

    if (reduceMotion) {
      document.documentElement.classList.add("is-app-ready");
      document.querySelector(".hero-push")?.classList.add("is-ready");
      finish(loader);
      return;
    }

    const weight = pageLoadWeight(scope);
    waitUntilReady(scope, weight).then(() => finish(loader));
  }

  const earlyLoader = document.querySelector("[data-site-loader]");
  if (earlyLoader) ensureLoaderMarkup(earlyLoader);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();