(function () {
  "use strict";
  /* Deprecated entry – home-field-motion.js owns split + field rise. */
  if (typeof window.initHomeFieldMotion === "function") {
    window.initSectionSplitTitles = window.initHomeFieldMotion;
    return;
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (typeof window.initHomeFieldMotion === "function") window.initHomeFieldMotion();
  });
})();