(function () {
  if (document.body.dataset.detail !== "accommodation") return;

  const slug = document.body.dataset.slug;
  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");

  const COMFORT_LABELS = {
    budget: "Budget",
    "mid-range": "Mid-range",
    luxury: "Luxury",
  };

  const TYPE_LABELS = {
    lodge: "Lodge",
    "tented-camp": "Tented camp",
    campsite: "Campsite",
    villa: "Villa",
    "bush-retreat": "Bush retreat",
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function assetEncodeSegments(relPath) {
    return String(relPath)
      .replace(/^\//, "")
      .split("/")
      .map((seg) => encodeURIComponent(seg))
      .join("/");
  }

  const STAY_GALLERY_DIR_ALIASES = {
    "mullas-lodge": ["mullers-lodge"],
    "luala-camp": ["lemala-camps"],
  };

  function isStayFolderPhoto(src, staySlug) {
    const s = String(src || "");
    const dirs = [staySlug, ...(STAY_GALLERY_DIR_ALIASES[staySlug] || [])];
    return dirs.some(
      (dir) =>
        s.includes(`accommodations/${dir}/`) || s.includes(`assets/images/accommodations/${dir}/`)
    );
  }

  function galleryUrlsFromJson(item, galleries) {
    const entries = galleries?.[item.slug];
    if (!entries?.length) return [];
    return entries
      .map((entry) => {
        const src = typeof entry === "string" ? entry : entry?.src;
        if (!src || !isStayFolderPhoto(src, item.slug)) return "";
        const v = typeof entry === "object" && entry?.v ? `?v=${entry.v}` : "";
        return asset(assetEncodeSegments(src) + v);
      })
      .filter(Boolean);
  }

  function photoDedupeKey(url) {
    const s = String(url || "");
    const q = s.indexOf("?");
    return q === -1 ? s : s.slice(0, q);
  }

  function allPhotoUrls(item, galleries) {
    const seen = new Set();
    const urls = [];

    const push = (u) => {
      const key = photoDedupeKey(u);
      if (seen.has(key)) return;
      seen.add(key);
      urls.push(u);
    };

    for (const u of galleryUrlsFromJson(item, galleries)) push(u);

    for (const p of item.photos || []) {
      if (!p?.src) continue;
      push(asset(assetEncodeSegments(p.src)));
    }

    const heroFallback = asset(assetEncodeSegments(`assets/images/accommodations/${item.slug}/hero.jpg`));
    if (!urls.length) push(heroFallback);

    return urls.slice(0, 24);
  }

  function galleryGrid(urls, altBase) {
    if (!urls.length) return "";
    return `<section class="acc-detail-gallery reveal" data-reveal aria-label="Property photos">
      <div class="acc-detail-gallery__grid">
        ${urls
          .map(
            (src, i) => `<figure class="acc-detail-gallery__cell">
          <img src="${src}" alt="${escapeHtml(altBase)}${i ? ` – photo ${i + 1}` : ""}" loading="${i < 4 ? "eager" : "lazy"}" decoding="async" />
        </figure>`
          )
          .join("")}
      </div>
    </section>`;
  }

  async function loadJson(file) {
    const res = await fetch(asset(`content/${file}`));
    if (!res.ok) throw new Error(file);
    return res.json();
  }

  function metaChips(item) {
    const chips = [];
    if (item.circuit) chips.push(`<span class="acc-chip">${escapeHtml(item.circuit)}</span>`);
    if (item.propertyType)
      chips.push(`<span class="acc-chip">${escapeHtml(TYPE_LABELS[item.propertyType] || item.propertyType)}</span>`);
    if (item.comfortLevel)
      chips.push(`<span class="acc-chip">${escapeHtml(COMFORT_LABELS[item.comfortLevel] || item.comfortLevel)}</span>`);
    return chips.join("");
  }

  function linkedPackages(packageSlugs, packagesBySlug) {
    return (packageSlugs || [])
      .map((s) => packagesBySlug.get(s))
      .filter((p) => p && p.verified !== false);
  }

  function packagesMentionSection(linked, stayName) {
    const allHref = asset("packages/index.html");
    const UI = window.EndemicUI;
    if (!linked.length) {
      return `<section class="acc-detail-packages reveal" data-reveal aria-labelledby="acc-packages-heading">
        <h2 class="acc-detail-packages__title" id="acc-packages-heading">Safari packages</h2>
        <p class="acc-detail-packages__lead">Ask us to pair ${escapeHtml(stayName)} with a tailor-made birding or wildlife itinerary.</p>
        <p class="acc-detail-packages__more"><a class="btn btn-outline" href="${allHref}">Browse safari packages</a></p>
      </section>`;
    }
    const cards =
      UI?.renderIndividualPackageGrid
        ? `<div class="acc-detail-packages__grid">${UI.renderIndividualPackageGrid(linked, asset)}</div>`
        : "";
    return `<section class="acc-detail-packages reveal" data-reveal aria-labelledby="acc-packages-heading">
      <h2 class="acc-detail-packages__title" id="acc-packages-heading">Safari packages</h2>
      <p class="acc-detail-packages__lead">Named on these published journeys – mention this stay or a package when you enquire.</p>
      ${cards}
      <p class="acc-detail-packages__more"><a class="btn btn-outline" href="${allHref}">All safari packages</a></p>
    </section>`;
  }

  Promise.all([
    loadJson("accommodations.json"),
    loadJson("accommodation-galleries.json").catch(() => ({ galleries: {} })),
    loadJson("packages.json").catch(() => []),
  ])
    .then(async ([data, galleryData, packagesList]) => {
      const main = document.querySelector("#main");
      const item = (data.accommodations || []).find((a) => a.slug === slug && a.verified);
      if (!main) return;
      if (!item) {
        const show = window.showEndemicPlacehold;
        if (typeof show === "function") {
          await show("not-found");
        } else if (window.EndemicPlacehold?.ensureLoaded && window.EndemicPlacehold?.mount) {
          await window.EndemicPlacehold.ensureLoaded();
          window.EndemicPlacehold.mount(main, "not-found");
        }
        return;
      }

      const galleries = galleryData.galleries || {};
      const photoUrls = allPhotoUrls(item, galleries);
      const packagesBySlug = new Map(
        (Array.isArray(packagesList) ? packagesList : []).map((p) => [p.slug, p])
      );
      const pkgLinked = linkedPackages(item.packageSlugs, packagesBySlug);
      const enquiryNote = pkgLinked.length
        ? `Interested in stay: ${item.name}. Safari package reference welcome – see packages listed on the stay page.`
        : `Interested in stay: ${item.name}. Safari package reference welcome.`;
      const enquiryHref = `${asset("plan-your-trip/index.html")}?accommodation=${encodeURIComponent(item.slug)}&note=${encodeURIComponent(enquiryNote)}`;
      const name = item.displayName || item.name;
      const summary = item.summary || item.tagline || "";
      const tagline = item.tagline && item.tagline !== summary ? item.tagline : "";

      if (item.seo?.title) document.title = item.seo.title;
      const meta = document.querySelector('meta[name="description"]');
      if (meta && item.seo?.description) meta.setAttribute("content", item.seo.description);

      main.innerHTML = `<article class="detail-article acc-detail acc-detail--compact">
        <header class="acc-detail-header">
          <div class="container">
            <nav class="breadcrumbs" aria-label="Breadcrumb"><ol>
              <li><a href="${asset("index.html")}">Home</a></li>
              <li><a href="${asset("accommodations/index.html")}">Accommodation</a></li>
              <li><span aria-current="page">${escapeHtml(name)}</span></li>
            </ol></nav>
            <div class="acc-meta-row">${metaChips(item)}</div>
            <h1 class="detail-title acc-detail-title">${escapeHtml(name)}</h1>
            ${item.location ? `<p class="detail-lead acc-detail-loc">${escapeHtml(item.location)}</p>` : ""}
            ${tagline ? `<p class="acc-detail-tagline"><em>${escapeHtml(tagline)}</em></p>` : ""}
            ${summary ? `<p class="acc-detail-summary">${escapeHtml(summary)}</p>` : ""}
            <p class="acc-disclaimer acc-disclaimer--inline" role="note">Planning reference – not live booking.</p>
            <p class="acc-detail-actions">
              <a class="btn btn-solid" href="${enquiryHref}">Enquire on this stay</a>
              <a class="btn btn-outline" href="${asset("accommodations/index.html")}">All stays</a>
            </p>
          </div>
        </header>
        <div class="container acc-detail-body acc-detail-body--compact">
          ${galleryGrid(photoUrls, name)}
          ${packagesMentionSection(pkgLinked, name)}
        </div>
      </article>`;

      document.dispatchEvent(new CustomEvent("site:content-rendered"));
    })
    .catch(console.error);
})();