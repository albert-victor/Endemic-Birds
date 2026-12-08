(function () {
  const doc = document.documentElement;
  if (doc.dataset.siteLoaderBoot === "1") return;
  doc.dataset.siteLoaderBoot = "1";
  doc.classList.add("is-loading", "is-branded-entry");

  const script = document.currentScript;
  if (script?.src) {
    const marker = "assets/js/site-loader-boot.js";
    const i = script.src.indexOf(marker);
    if (i > 0 && !document.querySelector("link[data-eb-loader-logo-preload]")) {
      const prefix = script.src.slice(0, i);
      const link = document.createElement("link");
      link.rel = "preload";
      link.as = "image";
      link.href = `${prefix}assets/images/from-live-site/brand/bird-logo.png`.replace(/\/+/g, "/");
      link.setAttribute("data-eb-loader-logo-preload", "");
      document.head.appendChild(link);
    }
  }
})();