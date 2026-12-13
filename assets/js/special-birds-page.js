(function () {
  const root = document.querySelector("[data-special-birds]");
  if (!root) return;

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");
  const assetEncoded = (p) => {
    const raw = String(p || "").replace(/^\//, "");
    return prefix + raw.split("/").map(encodeURIComponent).join("/");
  };
  const PAGE_SIZE = 48;

  const CARD_FRAME_LIFT_SLUGS = new Set([
    "usambara-akalat",
    "swynnertonia-swynnertoni",
    "zosterops-winifredae",
    "scepomycter-rubehoensis",
    "iringa-akalat",
    "hedydipna-collaris",
    "myrmecocichla-arnotti",
    "merops-boehmi",
    "coracias-spatulatus",
  ]);

  const CARD_FRAME_LIFT_HIGH_SLUGS = new Set([
    "usambara-akalat",
    "iringa-akalat",
    "hedydipna-collaris",
    "myrmecocichla-arnotti",
  ]);

  const EASTERN_ARC_SLUGS = new Set([
    "amani-nature-reserve",
    "west-usambara-magamba",
    "udzungwa-mountains",
    "kilombero-plains",
    "rubeho-mountains",
    "ukaguru-mountains",
    "uluti-mountain",
    "mufindi-forest",
    "rondo-plateau",
    "south-pare-chome",
  ]);

  let species = [];
  let destNameBySlug = new Map();
  let page = 1;
  let searchQuery = "";
  let activeDest = "";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function titleFromSlug(slug) {
    return String(slug || "")
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const SPECIALTY_LABEL = "Specialty";

  const CATALOG_DISPLAY_NAMES = {
    "laniarius-mufumbiri": "Papyrus gonolek – laniarius mufumbiri",
  };

  function catalogDisplayName(meta) {
    return CATALOG_DISPLAY_NAMES[meta.slug] || meta.commonName;
  }

  function galleryImagesForPack(pack) {
    return (pack?.images || []).filter((im) => im.imageRole !== "habitat");
  }

  function buildGallerySpecies(mediaBySlug, indexBySlug) {
    return Object.entries(mediaBySlug || {})
      .map(([slug, pack]) => {
        const images = galleryImagesForPack(pack);
        if (!images.length) return null;
        const meta = indexBySlug[slug] || {};
        const isSpecialty = (meta.sourceLabels || []).includes(SPECIALTY_LABEL);
        return {
          slug,
          commonName: meta.commonName || titleFromSlug(slug),
          scientificName: meta.scientificName || "",
          destinationSlugs: meta.destinationSlugs || [],
          isSpecialty,
          _galleryImages: images,
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        if (a.isSpecialty !== b.isSpecialty) return a.isSpecialty ? -1 : 1;
        return a.commonName.localeCompare(b.commonName, undefined, { sensitivity: "base" });
      });
  }

  function normalizeSearch(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "");
  }

  function matchesSearch(meta, q) {
    if (!q) return true;
    const hay = normalizeSearch([meta.commonName, meta.scientificName].join(" "));
    const toks = q.split(/\s+/).filter(Boolean);
    return toks.every((t) => hay.includes(t));
  }

  function matchesDestination(meta, destSlug) {
    if (!destSlug) return true;
    return (meta.destinationSlugs || []).includes(destSlug);
  }

  function speciesImages(meta) {
    if (meta._galleryImages?.length) return meta._galleryImages;
    const pack = window.__BIRD_SPECIES_MEDIA__?.[meta.slug];
    return galleryImagesForPack(pack);
  }

  function speciesPhoto(meta) {
    const images = speciesImages(meta);
    return images.find((im) => im.primary) || images[0] || null;
  }

  function displaySrc(im, prefer = "card") {
    if (!im) return "";
    if (prefer === "card" && im.srcCard) return im.srcCard;
    if (im.srcLarge) return im.srcLarge;
    return im.src;
  }

  function filteredList() {
    return species
      .filter((s) => matchesSearch(s, searchQuery) && matchesDestination(s, activeDest))
      .sort((a, b) => a.commonName.localeCompare(b.commonName, undefined, { sensitivity: "base" }));
  }

  function renderSpeciesStaggerGrid(items) {
    if (!items.length) return "";
    return `<div class="alt-card-grid alt-card-grid--dest-spot reveal-stagger" data-reveal-stagger data-reveal-stagger-cap="6">${items
      .map((meta, i) => renderCard(meta, i))
      .join("")}</div>`;
  }

  function renderCard(meta, revealIndex) {
    const photo = speciesPhoto(meta);
    if (!photo) return "";
    const revealStyle = typeof revealIndex === "number" ? ` style="--reveal-i:${revealIndex}"` : "";

    const cardSrc = displaySrc(photo, "card");
    const displayName = catalogDisplayName(meta);
    const frameLift = CARD_FRAME_LIFT_HIGH_SLUGS.has(meta.slug)
      ? ' data-frame-lift="2"'
      : CARD_FRAME_LIFT_SLUGS.has(meta.slug)
        ? ' data-frame-lift="1"'
        : "";
    return `<article class="special-bird-card special-bird-card--catalog"${revealStyle}>
      <button type="button" class="special-bird-card__media special-bird-card__media--btn" data-species-open="${escapeHtml(meta.slug)}">
        <img src="${assetEncoded(cardSrc)}" alt="${escapeHtml(photo.alt || displayName)}" loading="lazy" decoding="async" width="400" height="300"${frameLift} />
      </button>
      <div class="special-bird-card__caption">
        <h2 class="special-bird-card__title">${escapeHtml(displayName)}</h2>
        ${
          meta.scientificName && !CATALOG_DISPLAY_NAMES[meta.slug]
            ? `<p class="special-bird-card__sci"><em>${escapeHtml(meta.scientificName)}</em></p>`
            : ""
        }
        <button type="button" class="btn btn-solid btn-sm special-bird-card__more" data-species-open="${escapeHtml(meta.slug)}">View more</button>
      </div>
    </article>`;
  }

  function openSpeciesDetail(slug) {
    if (!slug) return;
    const run = () => window.EndemicSpecies?.open?.(slug);
    if (window.EndemicSpecies?.get?.(slug)) {
      run();
      return;
    }
    const done = window.EndemicSpecies?.load?.();
    if (done?.then) done.then(run);
    else run();
  }

  function bindSpeciesOpenDelegation() {
    if (root.dataset.speciesOpenBound === "1") return;
    root.dataset.speciesOpenBound = "1";
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-species-open]");
      if (!btn || !root.contains(btn)) return;
      e.preventDefault();
      openSpeciesDetail(btn.getAttribute("data-species-open"));
    });
  }

  function afterCatalogRender(scope) {
    window.EndemicUI?.initCardMedia?.(scope || root);
    document.dispatchEvent(new CustomEvent("site:content-rendered"));
    window.initPageMotion?.();
  }

  function scrollToCatalog() {
    const anchor = root.querySelector("[data-catalog-anchor]");
    if (!anchor) return;
    const top = anchor.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top, behavior: "smooth" });
  }

  function renderPagination(totalPages, totalFiltered) {
    if (totalPages <= 1) {
      return `<div class="catalog-pagination catalog-pagination--compact"><span class="catalog-pagination__status">${totalFiltered} species in this gallery</span></div>`;
    }

    const prevDisabled = page <= 1;
    const nextDisabled = page >= totalPages;
    const windowSize = 5;
    let start = Math.max(1, page - Math.floor(windowSize / 2));
    let end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);

    const pageButtons = [];
    for (let i = start; i <= end; i += 1) {
      pageButtons.push(
        `<button type="button" class="catalog-pagination__page${i === page ? " is-current" : ""}" data-page="${i}" aria-label="Page ${i}"${i === page ? ' aria-current="page"' : ""}>${i}</button>`
      );
    }

    return `<nav class="catalog-pagination" aria-label="Gallery pages">
      <button type="button" class="catalog-pagination__nav" data-page-prev ${prevDisabled ? "disabled" : ""}>Previous</button>
      <div class="catalog-pagination__pages">${pageButtons.join("")}</div>
      <span class="catalog-pagination__status">Page ${page} of ${totalPages}</span>
      <button type="button" class="catalog-pagination__nav" data-page-next ${nextDisabled ? "disabled" : ""}>Next</button>
    </nav>`;
  }

  function bindPagination() {
    root.querySelectorAll("[data-page-prev]").forEach((btn) => {
      btn.onclick = () => {
        if (page > 1) {
          page -= 1;
          renderGrid();
          scrollToCatalog();
        }
      };
    });
    root.querySelectorAll("[data-page-next]").forEach((btn) => {
      btn.onclick = () => {
        const totalPages = Math.ceil(filteredList().length / PAGE_SIZE);
        if (page < totalPages) {
          page += 1;
          renderGrid();
          scrollToCatalog();
        }
      };
    });
    root.querySelectorAll("[data-page]").forEach((btn) => {
      btn.onclick = () => {
        const next = parseInt(btn.getAttribute("data-page"), 10);
        if (!Number.isNaN(next) && next !== page) {
          page = next;
          renderGrid();
          scrollToCatalog();
        }
      };
    });
  }

  function renderGrid() {
    const list = filteredList();
    const totalFiltered = list.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    if (page > totalPages) page = totalPages;

    const start = (page - 1) * PAGE_SIZE;
    const pageItems = list.slice(start, start + PAGE_SIZE);

    const gridHost = root.querySelector("[data-catalog-grid]");
    const emptyEl = root.querySelector("[data-empty]");
    const countEl = root.querySelector("[data-catalog-count]");
    const paginationTop = root.querySelector("[data-pagination-top]");
    const paginationBottom = root.querySelector("[data-pagination-bottom]");

    if (gridHost) {
      gridHost.innerHTML = renderSpeciesStaggerGrid(pageItems);
      gridHost.className = "";
      const stagger = gridHost.querySelector("[data-reveal-stagger]");
      if (stagger) {
        stagger.removeAttribute("data-reveal-scroll-bound");
        delete stagger.dataset.revealScrollBound;
      }
    }
    if (emptyEl) emptyEl.hidden = pageItems.length > 0;

    if (countEl) {
      const from = totalFiltered ? start + 1 : 0;
      const to = Math.min(start + PAGE_SIZE, totalFiltered);
      countEl.textContent =
        totalFiltered === 0
          ? "No species match your search"
          : `Showing ${from}–${to} of ${totalFiltered} species`;
    }

    const paginationHtml = renderPagination(totalPages, totalFiltered);
    if (paginationTop) paginationTop.innerHTML = paginationHtml;
    if (paginationBottom) paginationBottom.innerHTML = paginationHtml;

    bindPagination();
    afterCatalogRender(root);
  }

  async function loadDestNames() {
    const files = [
      "content/southern-sites.json",
      "content/western-sites.json",
      "content/northern-sites.json",
      "content/birding-sites-extra.json",
    ];
    const maps = await Promise.all(
      files.map((f) => fetch(asset(f)).then((r) => (r.ok ? r.json() : { sites: [] })))
    );
    maps.forEach((blob) => {
      (blob.sites || []).forEach((s) => {
        if (s.slug && s.name) destNameBySlug.set(s.slug, s.name);
      });
    });
  }

  function destinationOptions() {
    const slugSet = new Set();
    species.forEach((sp) => (sp.destinationSlugs || []).forEach((s) => slugSet.add(s)));
    return [...slugSet]
      .sort((a, b) =>
        (destNameBySlug.get(a) || a).localeCompare(destNameBySlug.get(b) || b, undefined, {
          sensitivity: "base",
        })
      )
      .map(
        (slug) =>
          `<option value="${escapeHtml(slug)}">${escapeHtml(destNameBySlug.get(slug) || titleFromSlug(slug))}</option>`
      )
      .join("");
  }

  function whenSpeciesReady() {
    if (window.EndemicSpecies?.load) return window.EndemicSpecies.load();
    return new Promise((resolve) => {
      document.addEventListener("endemic:species-ready", () => resolve(), { once: true });
    });
  }

  Promise.all([
    fetch(asset("content/bird-species-index.json")).then((r) => r.json()),
    fetch(asset("content/bird-species-media.json")).then((r) => (r.ok ? r.json() : { bySlug: {} })),
    whenSpeciesReady(),
    loadDestNames(),
  ])
    .then(([indexData, mediaData]) => {
      const indexBySlug =
        indexData.lookup?.bySlug || Object.fromEntries((indexData.species || []).map((s) => [s.slug, s]));
      const mediaBySlug = mediaData.bySlug || {};
      species = buildGallerySpecies(mediaBySlug, indexBySlug);

      const params = new URLSearchParams(location.search);
      if (params.get("region") === "eastern-arc") {
        species = species.filter((s) => (s.destinationSlugs || []).some((slug) => EASTERN_ARC_SLUGS.has(slug)));
      }

      const total = species.length;

      root.innerHTML = `
        <div data-catalog-anchor>
          <form class="filters-bar filters-bar--species reveal" data-special-filters data-reveal>
            <label class="filters-bar__grow">
              Species
              <input type="search" name="q" placeholder="e.g. grey-crowned crane" autocomplete="off" />
            </label>
            <label>
              Birding site
              <select name="destination" data-dest-filter>
                <option value="">All birding sites</option>
                ${destinationOptions()}
              </select>
            </label>
            <button type="button" class="btn btn-outline btn-sm" data-clear-filters>Clear</button>
          </form>
          <p class="catalog-meta"><span data-catalog-count aria-live="polite">${total} species in this gallery</span></p>
          <div data-pagination-top></div>
          <div data-catalog-grid></div>
          <p class="catalog-empty" data-empty hidden>No species match this name or site – try clearing your filters.</p>
          <div data-pagination-bottom></div>
        </div>
        <noscript><p>${total} species with field photos. Open this page in a full browser to search the gallery.</p></noscript>`;

      const searchInput = root.querySelector('input[name="q"]');
      const destSelect = root.querySelector("[data-dest-filter]");
      const clearBtn = root.querySelector("[data-clear-filters]");

      let searchTimer;
      searchInput?.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          searchQuery = searchInput.value.trim();
          page = 1;
          renderGrid();
        }, 120);
      });

      destSelect?.addEventListener("change", () => {
        activeDest = destSelect.value;
        page = 1;
        renderGrid();
      });

      clearBtn?.addEventListener("click", () => {
        searchQuery = "";
        activeDest = "";
        page = 1;
        if (searchInput) searchInput.value = "";
        if (destSelect) destSelect.value = "";
        renderGrid();
      });

      bindSpeciesOpenDelegation();
      renderGrid();

      const open = params.get("species");
      if (open) {
        const tryOpen = () => openSpeciesDetail(open);
        if (window.EndemicSpecies?.get?.(open)) tryOpen();
        else document.addEventListener("endemic:species-ready", tryOpen, { once: true });
      }
    })
    .catch(console.error);
})();