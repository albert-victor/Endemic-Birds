(function () {
  const mount = document.querySelector("[data-birding-dest-highlights]");
  if (!mount || !window.EndemicUI?.renderHomeDestSpot) return;

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p || "").replace(/^\//, "");

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mergeHighlights(homeItems, sites) {
    const bySlug = new Map((sites || []).map((s) => [s.slug, s]));
    return (homeItems || [])
      .map((item) => {
        const site = bySlug.get(item.slug);
        if (!site) return null;
        return {
          slug: site.slug || item.slug,
          name: site.name || item.name,
          image: site.heroImage || item.image,
          heroImage: site.heroImage,
          wildlifeHeroImage: site.wildlifeHeroImage,
          experienceTypes: site.experienceTypes,
          siteKind: site.siteKind,
        };
      })
      .filter(Boolean);
  }

  function wrapScrollRevealSlot(html) {
    if (!html) return "";
    return `<div class="scroll-reveal-slot">${html}</div>`;
  }

  function renderRow(label, items) {
    const tiles = items
      .map((d, i) => wrapScrollRevealSlot(window.EndemicUI.renderHomeDestSpot(d, asset, { revealIndex: i })))
      .join("");
    return `<div class="dest-row" data-dest-carousel>
      <div class="dest-row-head">
        <p class="dest-row-label">${escapeHtml(label)}</p>
        <div class="carousel-nav carousel-nav--pill" aria-label="${escapeHtml(label)} carousel">
          <button type="button" data-dest-carousel-prev aria-label="Previous"><span aria-hidden="true">‹</span></button>
          <button type="button" data-dest-carousel-next aria-label="Next"><span aria-hidden="true">›</span></button>
        </div>
      </div>
      <div class="dest-row-track dest-row-track--scroll reveal-stagger" data-dest-carousel-track data-reveal-stagger>${tiles}</div>
    </div>`;
  }

  const loadSites = window.EndemicBirdingDests?.loadBirdingDestinationSites;
  if (!loadSites) return;

  Promise.all([fetch(asset("content/home.json")).then((r) => r.json()), loadSites()])
    .then(([home, sites]) => {
      const items = mergeHighlights(home.birdingDestinations, sites);
      if (!items.length) return;
      mount.innerHTML = renderRow("Iconic birding sites", items);
      document.dispatchEvent(new CustomEvent("site:content-rendered"));
    })
    .catch(console.error);
})();