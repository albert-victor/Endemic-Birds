(function () {
  const prefix = "../../";
  const asset = (p) => prefix + String(p).replace(/^\//, "");

  function pickSamples(packages) {
    const slugs = [
      "10-day-birdwatching-northern",
      "14-days-southern-tanzania-birding-tour",
      "22-days-endemic-birding-tours",
      "15-days-tanzania-birding-tour",
    ];
    const picked = [];
    for (const slug of slugs) {
      const p = packages.find((x) => x.slug === slug);
      if (p) picked.push(p);
    }
    if (picked.length >= 3) return picked.slice(0, 4);
    return packages.filter((p) => p.featured).slice(0, 4);
  }

  function mountLiveCards(packages) {
    const target = document.querySelector("[data-pkg-live]");
    if (!target || !window.EndemicUI?.renderIndividualPackageCard) return false;
    const samples = pickSamples(packages);
    if (!samples.length) return false;
    target.innerHTML = samples
      .map((p, i) => window.EndemicUI.renderIndividualPackageCard(p, asset, i))
      .join("");
    window.EndemicUI.initCardMedia(target);
    return true;
  }

  fetch(asset("content/packages.json"))
    .then((r) => r.json())
    .then((packages) => {
      const err = document.querySelector("[data-pkg-demo-error]");
      const tryMount = () => {
        if (mountLiveCards(packages)) return;
        if (window.EndemicUI) return;
        setTimeout(tryMount, 40);
      };
      if (!mountLiveCards(packages)) {
        document.addEventListener("DOMContentLoaded", tryMount, { once: true });
        if (document.readyState !== "loading") tryMount();
      }
      if (!pickSamples(packages).length && err) {
        err.hidden = false;
        err.textContent = "Could not load sample packages from content/packages.json.";
      }
    })
    .catch((e) => {
      const err = document.querySelector("[data-pkg-demo-error]");
      if (err) {
        err.hidden = false;
        err.textContent = String(e);
      }
    });
})();