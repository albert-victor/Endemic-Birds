(function () {
  const doc = document.documentElement;
  if (doc.dataset.siteLoaderBoot === "1") return;
  doc.dataset.siteLoaderBoot = "1";
  doc.classList.add("is-loading", "is-branded-entry");

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!location.hash || location.hash.length < 2) {
    doc.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
  }

  const script = document.currentScript;
  const marker = "assets/js/site-loader-boot.js";
  const markerAt = script?.src ? script.src.indexOf(marker) : -1;
  const prefix = markerAt > 0 ? script.src.slice(0, markerAt) : "/";

  if (markerAt > 0 && !document.querySelector("link[data-eb-loader-logo-preload]")) {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = `${prefix}assets/images/from-live-site/brand/bird-logo.png`.replace(/\/+/g, "/");
    link.setAttribute("data-eb-loader-logo-preload", "");
    document.head.appendChild(link);
  }

  if (document.body?.dataset?.aboutSub === "gallery" && !window.__galleryBoot) {
    const loadJson = (path) =>
      fetch(prefix + path)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
    window.__galleryBoot = {
      about: loadJson("content/about.json"),
      gallery: loadJson("content/site-gallery.json"),
    };
  }
})();