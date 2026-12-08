(function () {
  const LOGO_SIZE = 124;
  const TRACK_MARKERS = 5;

  function assetPrefix() {
    const explicit = window.__ASSET_PREFIX__;
    if (explicit !== undefined && explicit !== null) return explicit || "";
    const boot = document.querySelector('script[src*="site-loader-boot.js"]');
    if (boot?.src) {
      const marker = "assets/js/site-loader-boot.js";
      const idx = boot.src.indexOf(marker);
      if (idx > 0) return boot.src.slice(0, idx);
    }
    const self = document.currentScript;
    if (self?.src) {
      const marker = "assets/js/loader-dots.js";
      const idx = self.src.indexOf(marker);
      if (idx > 0) return self.src.slice(0, idx);
    }
    return "";
  }

  function assetLogo() {
    const prefix = assetPrefix();
    return `${prefix}assets/images/from-live-site/brand/bird-logo.png`.replace(/\/+/g, "/").replace(":/", "://");
  }

  (function preloadLoaderLogo() {
    const href = assetLogo();
    if (!href || document.querySelector("link[data-eb-loader-logo-preload]")) return;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = href;
    link.setAttribute("data-eb-loader-logo-preload", "");
    document.head.appendChild(link);
  })();

  function trackMarkup({ compact = false } = {}) {
    const markers = Array.from({ length: TRACK_MARKERS }, (_, i) => `<i class="eb-loader-marker" style="--n:${i}"></i>`).join("");
    const trackClass = compact ? " eb-loader-track--compact" : "";
    return `<div class="eb-loader-track${trackClass}" role="status" aria-live="polite" aria-label="Please wait" hidden>
      <div class="eb-loader-track-rail">${markers}</div>
      <div class="eb-loader-track-glow" aria-hidden="true"></div>
    </div>`;
  }

  function stackMarkup(options = {}) {
    const { logoSize = LOGO_SIZE, compact = false } = options;
    const logoSrc = assetLogo();
    return `<div class="eb-loader-stack eb-loader-stack--track">
      <span class="eb-loader-logo-wrap">
        <img class="eb-loader-logo" src="${logoSrc}" alt="" width="${logoSize}" height="${logoSize}" fetchpriority="high" decoding="sync" />
      </span>
      ${trackMarkup({ compact })}
    </div>`;
  }

  function whenLogoReady(img) {
    return new Promise((resolve) => {
      if (!img) {
        resolve();
        return;
      }
      const finish = () => {
        if (typeof img.decode === "function") {
          img.decode().then(resolve).catch(resolve);
        } else {
          resolve();
        }
      };
      if (img.complete && img.naturalWidth > 0) {
        finish();
        return;
      }
      const onDone = () => finish();
      img.addEventListener("load", onDone, { once: true });
      img.addEventListener("error", onDone, { once: true });
    });
  }

  function activate(stack) {
    if (!stack || stack.classList.contains("is-playing")) return;
    stack.classList.add("is-ready");
    const img = stack.querySelector(".eb-loader-logo");
    const track = stack.querySelector(".eb-loader-track");

    whenLogoReady(img).then(() => {
      stack.classList.add("is-logo-ready");
      if (track) {
        track.hidden = false;
        track.removeAttribute("hidden");
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          stack.classList.add("is-playing");
        });
      });
    });
  }

  function inlineMarkup(options = {}) {
    const { compact = true } = options;
    return `<div class="eb-loader-inline">${stackMarkup({ logoSize: compact ? 96 : LOGO_SIZE, compact })}</div>`;
  }

  function dotsMarkup() {
    return trackMarkup();
  }

  window.EndemicLoaderDots = {
    stackMarkup,
    inlineMarkup,
    activate,
    trackMarkup,
    dotsMarkup,
    assetLogo,
  };
})();