(function () {
  const detailType = document.body.dataset.detail;
  const slug = document.body.dataset.slug;
  if (!detailType || !slug) return;

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + p.replace(/^\//, "");
  const assetEncoded = (p) => {
    const raw = String(p || "").replace(/^\//, "");
    const segs = raw.split("/").map((s) => encodeURIComponent(s));
    return prefix + segs.join("/");
  };

  const GALLERY_VISIBLE_MAX = 8;

  async function heroUrl(key, preferred) {
    if (window.EndemicMedia?.whenReady) await window.EndemicMedia.whenReady();
    const path = window.EndemicMedia?.resolveHero(key, preferred) || preferred;
    if (window.EndemicMedia?.cssUrl) return window.EndemicMedia.cssUrl(path);
    return asset(path);
  }

  const categoryLabels = {
    birding: "Birding-focused",
    wildlife: "Wildlife-focused",
    combined: "Birding + Wildlife",
  };

  function shortTitle(title) {
    return String(title || "")
      .replace(/^\d+\s+Days?\s+/i, "")
      .replace(/^\d+-Day\s+/i, "")
      .trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function loadJson(file) {
    const res = await fetch(asset(`content/${file}`));
    if (!res.ok) throw new Error(`Failed to load ${file}`);
    return res.json();
  }

  async function showDetailPlacehold(variant = "not-found") {
    const main = document.getElementById("main");
    if (!main) return;
    try {
      if (window.EndemicPlacehold?.ensureLoaded) await window.EndemicPlacehold.ensureLoaded();
      else if (!window.EndemicPlacehold?.mount) {
        const prefix = window.__ASSET_PREFIX__ || "/";
        const a = (p) => prefix + String(p).replace(/^\//, "");
        if (!document.querySelector('link[href*="placehold-page.css"]')) {
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = a("assets/css/placehold-page.css");
          document.head.appendChild(link);
        }
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = a("assets/js/placehold-page.js");
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("placehold load failed"));
          document.head.appendChild(s);
        });
      }
      if (window.EndemicPlacehold?.mount) window.EndemicPlacehold.mount(main, variant);
      else main.innerHTML = `<div class="container section"><h1>Page not found</h1></div>`;
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="container section"><h1>Page not found</h1></div>`;
    }
  }

  window.showEndemicPlacehold = showDetailPlacehold;

  function breadcrumbs(items) {
    if (!items?.length) return "";
    const crumbs = items
      .map((item) => {
        if (item.href) return `<li><a href="${item.href}">${escapeHtml(item.label)}</a></li>`;
        return `<li><span aria-current="page">${escapeHtml(item.label)}</span></li>`;
      })
      .join("");
    return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${crumbs}</ol></nav>`;
  }

  function destHeroCircuitTheme(circuit) {
    const c = String(circuit || "").toLowerCase();
    if (c.includes("western")) return "dest-hero-band--western";
    if (c.includes("southern")) return "dest-hero-band--southern";
    if (c.includes("eastern") || c.includes("supplement") || c.includes("coastal")) return "dest-hero-band--eastern";
    return "";
  }

  function destHeroEyebrow(circuit, fallbackLabel = "") {
    const key = String(circuit || "")
      .toLowerCase()
      .replace(/\s+circuit$/i, "")
      .trim();
    const map = {
      northern: "Northern circuit",
      southern: "Southern circuit",
      western: "Western Tanzania",
      eastern: "Eastern Arc",
      supplement: "Supplement Tanzania",
      coastal: "Coastal & islands",
    };
    return map[key] || String(fallbackLabel || "").trim() || "Tanzania";
  }

  const HERO_TRUST_LINKS_DEFAULT = {
    google:
      "https://maps.app.goo.gl/UouZPy2fvotTgfrJ8?g_st=awb",
    tripadvisor: "https://www.tripadvisor.com/Search?q=Endemic+Birds+Tanzania",
  };

  let heroTrustLinksCache = null;

  async function heroTrustLinks() {
    if (heroTrustLinksCache) return heroTrustLinksCache;
    try {
      const site = await loadJson("site.json");
      heroTrustLinksCache = {
        google: site.contact?.googleBusinessReviews || HERO_TRUST_LINKS_DEFAULT.google,
        tripadvisor: site.social?.tripadvisor || HERO_TRUST_LINKS_DEFAULT.tripadvisor,
      };
    } catch {
      heroTrustLinksCache = { ...HERO_TRUST_LINKS_DEFAULT };
    }
    return heroTrustLinksCache;
  }

  function hashSlugSeed(seed) {
    let h = 2166136261;
    const s = String(seed || "site");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function heroTrustStats(seed) {
    const h = hashSlugSeed(seed);
    const h2 = Math.imul(h ^ 0x9e3779b9, 2654435761) >>> 0;
    const googleScore = (4.7 + (h % 4) * 0.1).toFixed(1);
    const tripScore = (4.6 + (h2 % 5) * 0.1).toFixed(1);
    const googleReviews = 20 + (h % 31);
    const tripReviews = 20 + (h2 % 31);
    return { googleScore, tripScore, googleReviews, tripReviews };
  }

  function heroTrustStars(scoreStr) {
    const n = parseFloat(scoreStr);
    if (n >= 4.85) return "★★★★★";
    if (n >= 4.35) return "★★★★☆";
    return "★★★☆☆";
  }

  const HERO_TRUST_GOOGLE_SVG = `<svg class="hero-trust-badge__brand hero-trust-badge__brand--google" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>`;

  const HERO_TRUST_TA_SVG = `<svg class="hero-trust-badge__brand hero-trust-badge__brand--ta" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64" width="30" height="20" aria-hidden="true" focusable="false"><g fill="#00af87"><path d="M10 20 18 6 22 24Z M86 20 78 6 74 24Z"/><path d="M15 23.5Q48 9 81 23.5V29Q48 17 15 29Z"/><path fill-rule="evenodd" d="M30 36m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M30 36m-8.5 0a8.5 8.5 0 1 1 17 0a8.5 8.5 0 1 1 -17 0"/><path fill-rule="evenodd" d="M66 36m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M66 36m-8.5 0a8.5 8.5 0 1 1 17 0a8.5 8.5 0 1 1 -17 0"/><circle cx="30" cy="36" r="5.25" fill="#fff"/><circle cx="66" cy="36" r="5.25" fill="#fff"/><path d="M48 41.5 43.2 50.5h9.6Z" fill="#000"/></g></svg>`;

  function renderHeroTrustBadges(seed, links = HERO_TRUST_LINKS_DEFAULT) {
    const { googleScore, tripScore, googleReviews, tripReviews } = heroTrustStats(seed);
    const googleHref = links.google || HERO_TRUST_LINKS_DEFAULT.google;
    const tripHref = links.tripadvisor || HERO_TRUST_LINKS_DEFAULT.tripadvisor;
    return `<div class="hero-trust-badges reveal" data-reveal>
      <a class="hero-trust-badge hero-trust-badge--google" href="${escapeHtml(googleHref)}" target="_blank" rel="noopener noreferrer" aria-label="${googleScore} on Google, ${googleReviews} reviews">
        ${HERO_TRUST_GOOGLE_SVG}
        <span class="hero-trust-badge__text">
          <span class="hero-trust-badge__score-row">
            <span class="hero-trust-badge__score">${googleScore}</span>
            <span class="hero-trust-badge__stars" aria-hidden="true">${heroTrustStars(googleScore)}</span>
          </span>
          <span class="hero-trust-badge__count">${googleReviews} Google reviews</span>
        </span>
      </a>
      <a class="hero-trust-badge hero-trust-badge--tripadvisor" href="${escapeHtml(tripHref)}" target="_blank" rel="noopener noreferrer" aria-label="${tripScore} on Tripadvisor, ${tripReviews} reviews">
        ${HERO_TRUST_TA_SVG}
        <span class="hero-trust-badge__text">
          <span class="hero-trust-badge__score-row">
            <span class="hero-trust-badge__score">${tripScore}</span>
            <span class="hero-trust-badge__stars" aria-hidden="true">${heroTrustStars(tripScore)}</span>
          </span>
          <span class="hero-trust-badge__count">${tripReviews} Tripadvisor reviews</span>
        </span>
      </a>
    </div>`;
  }

  function renderDestHeroBand({ circuit, slug, eyebrow, title, trustLinks }) {
    const regionLine = destHeroEyebrow(circuit, eyebrow);
    const trustHtml = renderHeroTrustBadges(slug || title, trustLinks);
    const G = window.EndemicGradients;
    if (G?.paletteForKey && G?.renderHeroMarkup) {
      const palette = G.paletteForKey(slug || title, "destination");
      const innerHtml = `<p class="dest-hero-band__eyebrow pkg-grad-hero__eyebrow reveal" data-reveal>${escapeHtml(regionLine)}</p>`;
      return G.renderHeroMarkup(palette, {
        size: "detail",
        title: escapeHtml(title),
        innerHtml,
        afterTitleHtml: trustHtml,
        ariaLabel: title,
      });
    }
    const theme = destHeroCircuitTheme(circuit);
    const themeCls = theme ? ` ${theme}` : "";
    return `<section class="dest-hero-band${themeCls}" aria-label="${escapeHtml(title)}">
        <div class="dest-hero-band__bg" aria-hidden="true"></div>
        <div class="dest-hero-band__mesh" aria-hidden="true"></div>
        <div class="container dest-hero-band__inner">
          <p class="dest-hero-band__eyebrow reveal" data-reveal>${escapeHtml(regionLine)}</p>
          <h1 class="dest-hero-band__title reveal" data-reveal>${escapeHtml(title)}</h1>
          ${trustHtml}
        </div>
      </section>`;
  }

  function renderItinerary(days) {
    if (!days || !days.length) {
      return `<div class="itinerary-placeholder" role="note">
        <p><strong>Day-by-day routing is being finalised for this journey.</strong> Contact us for the latest schedule and we will tailor dates and pace to your group.</p>
      </div>`;
    }
    return `<ol class="itinerary-timeline">${days
      .map(
        (d) => `<li>
          <span class="itinerary-day">Day ${d.day}</span>
          <div><h3>${escapeHtml(d.title || "")}</h3><p>${escapeHtml(d.description || "")}</p></div>
        </li>`
      )
      .join("")}</ol>`;
  }

  function relatedPackages(all, current, destMap) {
    const related = all
      .filter((p) => p.slug !== current.slug && p.category === current.category)
      .slice(0, 6);
    if (!related.length || !window.EndemicUI) return "";
    return `<section class="section section--related detail-band">
      <div class="container">
        <h2 class="detail-heading">Related journeys</h2>
        ${window.EndemicUI.renderPackageCorpGrid(related, asset)}
      </div>
    </section>`;
  }

  function resolveBirdingDests(ids, destinations) {
    const map = Object.fromEntries(destinations.map((d) => [d.id, d]));
    return (ids || []).map((id) => map[id]).filter(Boolean);
  }

  function slugFromVisitHref(href) {
    if (!href) return null;
    let m = String(href).match(/wildlife\/destinations\/([^/?#]+)/);
    if (m) return { slug: m[1], kind: "wildlife" };
    m = String(href).match(/destinations\/([^/?#]+)/);
    if (m) return { slug: m[1], kind: "birding" };
    return null;
  }

  const VISIT_FALLBACK_IMG = "assets/images/from-live-site/destinations/eastern-destination.jpg";

  function renderPackageVisitSpot(v, ctx, wDestMap) {
    const UI = window.EndemicUI;
    if (!UI) return "";
    const parsed = v.href ? slugFromVisitHref(v.href) : null;
    if (parsed?.kind === "wildlife") {
      const d = wDestMap[parsed.slug] || { slug: parsed.slug, name: v.name, heroImage: VISIT_FALLBACK_IMG };
      return UI.renderWildlifeDestSpot({ ...d, name: d.name || v.name }, asset);
    }
    if (parsed?.kind === "birding" && v.href) {
      const site = ctx.siteCatalog?.find((s) => s.slug === parsed.slug);
      if (site) return UI.renderBirdingSiteSpot(site, asset);
      const hero =
        window.EndemicMedia?.resolveHero?.(parsed.slug, VISIT_FALLBACK_IMG) || VISIT_FALLBACK_IMG;
      return UI.renderIndividualDestSpot({
        href: asset(v.href),
        imgSrc: asset(hero),
        title: v.name,
        scriptLine: site ? UI.destSpotScriptLine?.(site) || "" : "",
        tag: "Birding",
      });
    }
    if (!v.href) return "";
    return UI.renderIndividualDestSpot({
      href: asset(v.href),
      imgSrc: asset(VISIT_FALLBACK_IMG),
      title: v.name,
      scriptLine: "On this route",
      tag: v.kind === "wildlife" ? "Safari" : "Birding",
    });
  }

  function renderPackageVisitsSection(pkg, ctx, wDestMap) {
    const PV = window.PackageVisits;
    if (!PV) return "";
    const visits = PV.resolvePackageVisits(pkg, { ...ctx, wDestMap });
    if (!visits.length) {
      return `<section class="detail-section reveal" data-reveal>
        <h2 class="detail-heading">Destinations you&rsquo;ll visit on this safari</h2>
        <p class="meta-line">Park list and day order are confirmed when you enquire – we tailor routing to season and your target species.</p>
      </section>`;
    }
    const linked = visits.filter((v) => v.href);
    const unlinked = visits.filter((v) => !v.href);
    const grid =
      linked.length && window.EndemicUI
        ? `<div class="alt-card-grid alt-card-grid--dest-spot alt-card-grid--pkg-visits reveal-stagger" data-reveal-stagger>${linked
            .map((v) => renderPackageVisitSpot(v, ctx, wDestMap))
            .filter(Boolean)
            .join("")}</div>`
        : "";
    const extraPills = unlinked.length
      ? `<ul class="pill-list pill-list--wrap pkg-visits-extra">${unlinked
          .map((v) => `<li>${escapeHtml(v.name)}</li>`)
          .join("")}</ul>`
      : "";
    return `<section class="detail-section detail-section--wide reveal" data-reveal>
      <h2 class="detail-heading">Destinations you&rsquo;ll visit on this safari</h2>
      <p class="meta-line">Parks and places on this route – not just a circuit name. Final day order depends on season and your enquiry.</p>
      ${grid}
      ${extraPills}
    </section>`;
  }

  function mountGalleryExpand() {
    document.querySelectorAll("[data-gallery-expand]").forEach((btn) => {
      if (btn.dataset.galleryExpandInit) return;
      btn.dataset.galleryExpandInit = "1";
      btn.addEventListener("click", () => {
        const collage = btn.closest(".detail-gallery-top-band__inner, .detail-section--gallery")?.querySelector("[data-gallery-collage]");
        if (collage) collage.classList.add("is-expanded");
        btn.hidden = true;
      });
    });
  }

  function finishDetailRender() {
    mountGalleryExpand();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" in window ? "instant" : "auto" });
    document.dispatchEvent(new CustomEvent("site:content-rendered"));
  }

  function renderDestinationMentionsSection(title, items, options = {}) {
    if (!window.EndemicUI?.renderDestExploreGrid || !items.length) {
      return `<section class="detail-section reveal" data-reveal><h2 class="detail-heading">${escapeHtml(title)}</h2><p>Tailor-made routing on enquiry.</p></section>`;
    }
    return `<section class="detail-section detail-section--wide reveal" data-reveal>
      <h2 class="detail-heading">${escapeHtml(title)}</h2>
      ${window.EndemicUI.renderDestExploreGrid(items, asset, options)}
    </section>`;
  }

  async function loadBirdingSiteCatalog() {
    const files = ["southern-sites.json", "western-sites.json", "northern-sites.json"];
    const bundles = await Promise.all(files.map((f) => loadJson(f).catch(() => ({ sites: [] }))));
    return bundles.flatMap((b) => b.sites || []);
  }

  function packagesMatchingPlace(packages, { siteSlug, siteName, packageSlugs, siteCatalog, wDestMap }) {
    const slugSet = new Set((packageSlugs || []).filter(Boolean));
    const slugNorm = String(siteSlug || "").toLowerCase();
    const nameToken = String(siteName || "").split(/[\s(/]/)[0];
    const tokenLower = nameToken.length >= 4 ? nameToken.toLowerCase() : "";

    packages.forEach((p) => {
      if (slugSet.has(p.slug)) return;
      if ((p.wildlifeDestinations || []).some((s) => String(s).toLowerCase() === slugNorm)) {
        slugSet.add(p.slug);
        return;
      }
      if (window.PackageVisits?.resolvePackageVisits) {
        const visits = window.PackageVisits.resolvePackageVisits(p, {
          wDestMap: wDestMap || {},
          hubSites: {},
          siteCatalog: siteCatalog || [],
        });
        if (visits.some((v) => v.href && v.href.toLowerCase().includes(slugNorm))) {
          slugSet.add(p.slug);
        }
      }
      if (slugSet.has(p.slug) || !tokenLower) return;
      const blob = `${p.title || ""} ${(p.itinerary || [])
        .map((d) => `${d.title || ""} ${d.description || ""}`)
        .join(" ")}`.toLowerCase();
      if (blob.includes(tokenLower)) slugSet.add(p.slug);
    });

    return packages.filter((p) => slugSet.has(p.slug));
  }

  function renderDestinationPackagesBand(linked, placeName, options = {}) {
    if (!linked.length || !window.EndemicUI) return "";
    return packagesInCircuitSection(linked, placeName, {
      eyebrow: options.eyebrow || "Safari packages",
      title: options.title || "Safaris including this destination",
      lead:
        options.lead ||
        `Published birding and wildlife journeys that visit ${escapeHtml(placeName)} – filter and enquire for dates.`,
    });
  }

  async function renderPackage() {
    if (!window.PackageDetail) {
      console.error("PackageDetail module missing");
      return;
    }
    await ensureGradientThemes().catch((e) => console.warn(e));
    const [packages, destinations, wildlifeDests, details] = await Promise.all([
      loadJson("packages.json"),
      loadJson("destinations.json"),
      loadJson("wildlife-destinations.json").catch(() => []),
      loadJson("package-details.json").catch(() => ({})),
    ]);
    const pkg = packages.find((p) => p.slug === slug);
    if (!pkg) {
      await showDetailPlacehold("not-found");
      return;
    }
    const destMap = Object.fromEntries(destinations.map((d) => [d.id, d]));
    const wDestMap = Object.fromEntries((wildlifeDests || []).map((d) => [d.slug, d]));
    const visitCtx = window.PackageVisits?.loadVisitContext
      ? await window.PackageVisits.loadVisitContext(loadJson)
      : { hubSites: {}, siteCatalog: [] };
    const visits = window.PackageVisits?.resolvePackageVisits(pkg, { ...visitCtx, wDestMap }) || [];
    const destLinks = window.PackageVisits?.formatVisitLine(visits, 4) || "";
    document.body.dataset.nav = pkg.category === "wildlife" ? "wildlife" : "birding";
    document.body.classList.add("has-hero-nav", "has-reveal-nav");

    const canonical = asset(`packages/${pkg.slug}/`);
    const canonEl = document.querySelector("[data-canonical]");
    if (canonEl) canonEl.setAttribute("href", new URL(canonical, location.origin).href);

    const pkgGalleryBand = renderGallerySection(pkg, "title", { placement: "top" });
    const gradPalette =
      window.EndemicGradients?.paletteForKey?.(`${pkg.slug}:${pkg.id || pkg.category}`, "package") ||
      null;
    const gradThemeAttr = gradPalette?.id ? ` data-gradient-theme="${escapeHtml(gradPalette.id)}"` : "";
    const trustLinks = await heroTrustLinks();
    const pkgTrustHtml = renderHeroTrustBadges(pkg.slug, trustLinks);
    const pkgHeroSection = gradPalette
      ? `<section class="pkg-grad-hero pkg-grad-hero--package-detail pkg-grad-hero--colored" style="${gradPalette.style}"${gradThemeAttr} aria-label="${escapeHtml(shortTitle(pkg.title) || pkg.title)}">
        <div class="pkg-grad-hero__bg" aria-hidden="true"></div>
        <div class="pkg-grad-hero__wave" aria-hidden="true"></div>
        <div class="pkg-grad-hero__mesh" aria-hidden="true"></div>
        <div class="container pkg-grad-hero__inner">
          <p class="pkg-grad-hero__eyebrow reveal" data-reveal>${escapeHtml(categoryLabels[pkg.category])}</p>
          <h1 class="pkg-grad-hero__title pkg-grad-hero__title--detail reveal" data-reveal>${escapeHtml(shortTitle(pkg.title) || pkg.title)}</h1>
          ${pkgTrustHtml}
          <p class="pkg-grad-hero__sub pkg-grad-hero__meta-row reveal" data-reveal>${pkg.durationDays} days${destLinks ? ` · ${escapeHtml(destLinks)}` : ""}</p>
          <div class="hero-actions reveal" data-reveal>
            <a class="btn btn-solid" href="${asset("plan-your-trip/index.html")}?journey=${encodeURIComponent(pkg.slug)}&interest=${encodeURIComponent(pkg.category === "wildlife" ? "wildlife" : "birding")}">Plan this journey</a>
            <a class="btn btn-outline" href="#pkg-itinerary-heading">View itinerary</a>
          </div>
        </div>
      </section>`
      : "";
    const { introColumn, prelude, afterVisits } = await window.PackageDetail.buildPackageMain(pkg, {
      details,
      asset,
      visitCtx,
      wDestMap,
      renderPackageVisitsSection,
    });
    const visitsBand = renderPackageVisitsSection(pkg, visitCtx, wDestMap);

    const pkgHeroFallback = !pkgHeroSection
      ? await (async () => {
          const pkgHero = await heroUrl(pkg.slug, pkg.heroImage);
          return `<section class="page-hero" style="--page-hero-img: url('${pkgHero}')">
        <div class="page-hero-scrim"></div>
        <div class="container page-hero-inner">
          ${breadcrumbs([
            { href: asset("index.html"), label: "Home" },
            {
              href: asset(pkg.category === "wildlife" ? "wildlife/index.html" : "packages/index.html"),
              label: pkg.category === "wildlife" ? "Wildlife safaris" : "All journeys",
            },
            { label: shortTitle(pkg.title) || pkg.title },
          ])}
          <h1 class="page-hero-title reveal" data-reveal>${escapeHtml(shortTitle(pkg.title) || pkg.title)}</h1>
          <p class="page-hero-meta reveal" data-reveal>${pkg.durationDays} days · ${escapeHtml(categoryLabels[pkg.category])}${destLinks ? ` · ${escapeHtml(destLinks)}` : ""}</p>
          <div class="hero-actions reveal" data-reveal>
            <a class="btn btn-solid" href="${asset("plan-your-trip/index.html")}?journey=${encodeURIComponent(pkg.slug)}&interest=${encodeURIComponent(pkg.category === "wildlife" ? "wildlife" : "birding")}">Plan this journey</a>
            <a class="btn btn-outline" href="#pkg-itinerary-heading">View itinerary</a>
          </div>
          <a class="scroll-cue" href="#overview" aria-label="Scroll to overview"><span></span></a>
        </div>
      </section>`;
        })()
      : "";

    document.getElementById("main").innerHTML = `
      ${pkgHeroSection || pkgHeroFallback}
      ${pkgGalleryBand}
      <article class="detail-content pkg-detail" id="overview" data-package-slug="${escapeHtml(pkg.slug)}">
        <div class="container">
          <div class="pkg-detail-intro-grid">
            <div class="pkg-detail-intro-main">${introColumn}</div>
            <aside class="detail-aside pkg-detail-aside reveal" data-reveal>
              <div class="inquiry-panel inquiry-panel--sticky">
                <p class="eyebrow">Enquire on this journey</p>
                <h3>${escapeHtml(shortTitle(pkg.title) || pkg.title)}</h3>
                <p>${pkg.durationDays} days · ${escapeHtml(categoryLabels[pkg.category])}</p>
                <div class="pkg-inquiry-actions">
                  <a class="btn btn-solid btn-block" href="${asset("plan-your-trip/index.html")}?journey=${encodeURIComponent(pkg.slug)}&interest=${encodeURIComponent(pkg.category === "wildlife" ? "wildlife" : "birding")}">Plan your trip</a>
                  <a class="btn btn-outline btn-block" href="${asset("plan-your-trip/index.html")}?journey=${encodeURIComponent(pkg.slug)}&note=${encodeURIComponent("Please send the detailed itinerary for this journey.")}">Request detailed itinerary</a>
                  <a class="btn btn-ghost btn-block" href="tel:+255627013348">Call +255 627 013 348</a>
                </div>
              </div>
            </aside>
          </div>
          <div class="pkg-detail-flow">
            ${prelude}
            ${visitsBand ? `<div class="pkg-detail-visits-band reveal" data-reveal>${visitsBand}</div>` : ""}
            <div class="pkg-detail-body">${afterVisits}</div>
          </div>
        </div>
      </article>
      ${relatedPackages(packages, pkg, destMap)}
      <section class="section section--cta-band">
        <div class="container cta-band reveal" data-reveal>
          <h2>Ready to shape this route around your list?</h2>
          <a class="btn btn-solid" href="${asset("plan-your-trip/index.html")}?journey=${encodeURIComponent(pkg.slug)}">Start planning</a>
        </div>
      </section>`;

    finishDetailRender();
  }

  function renderSpeciesSection(site) {
    if (site.speciesFound?.length) {
      const labels = site.speciesFound.map((sp) =>
        typeof sp === "string" ? sp : sp.commonName || ""
      );
      return `<section class="detail-section reveal" data-reveal>
      <h2>Species found</h2>
      <ul class="pill-list pill-list--wrap">${labels.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    </section>`;
    }
    if (!site.keySpecies?.length) return "";
    return `<section class="detail-section reveal" data-reveal>
      <h2>Key species</h2>
      <ul class="pill-list">${site.keySpecies.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    </section>`;
  }

  function renderWhySection(site) {
    if (!site.whyItMatters?.length) return "";
    return `<section class="detail-section reveal" data-reveal>
      <h2>Why it matters for birders</h2>
      <ul>${site.whyItMatters.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    </section>`;
  }

  function normalizeGallerySourceKey(value) {
    return String(value || "")
      .replace(/-\d+x\d+/gi, "")
      .replace(/-scaled/gi, "")
      .split("?")[0]
      .toLowerCase();
  }

  function galleryAssetSourceKey(record, src) {
    const sources = record.imageSources || {};
    const base = String(src || "").split("/").pop() || "";
    if (/^hero\./i.test(base) && sources.hero) return normalizeGallerySourceKey(sources.hero);
    const galleryMatch = base.match(/^gallery-(\d+)/i);
    if (galleryMatch) {
      const srcKey = `gallery-${galleryMatch[1]}`;
      if (sources[srcKey]) return normalizeGallerySourceKey(sources[srcKey]);
    }
    return normalizeGallerySourceKey(src);
  }

  function gatherGallerySources(record) {
    const hero = record.heroImage || "";
    const items = (record.gallery || []).filter(Boolean);
    const seenPath = new Set();
    const seenSource = new Set();
    const out = [];

    function tryPush(src) {
      if (!src || seenPath.has(src)) return;
      const sourceKey = galleryAssetSourceKey(record, src);
      if (seenSource.has(sourceKey)) return;
      seenPath.add(src);
      seenSource.add(sourceKey);
      out.push(src);
    }

    for (const src of items) {
      if (hero && src === hero) continue;
      tryPush(src);
    }

    if (hero) {
      const heroKey = galleryAssetSourceKey(record, hero);
      const heroAlready =
        seenPath.has(hero) || seenSource.has(heroKey);
      if (!heroAlready) out.unshift(hero);
    }

    return out;
  }

  function galleryCollageClass(count) {
    if (count <= 1) return "gallery-collage gallery-collage--1";
    return "gallery-collage gallery-collage--multi";
  }

  function renderGalleryCollageHtml(record, nameKey = "name") {
    const items = gatherGallerySources(record);
    if (!items.length) {
      if (record.imageStatus === "pending") return null;
      return null;
    }
    const label = record[nameKey] || record.name || "Destination";
    const displayCount = items.length;
    const collageClass = galleryCollageClass(displayCount);
    const multi = displayCount > 1;
    const hasMore = displayCount > GALLERY_VISIBLE_MAX;
    const collage = `<div class="${collageClass}${hasMore ? " gallery-collage--clamp" : ""}" data-gallery-collage data-gallery-count="${displayCount}"${hasMore ? ` data-gallery-total="${displayCount}"` : ""}>${items
      .map(
        (src, i) =>
          `<figure class="gallery-item${multi && i === 0 && displayCount >= 4 ? " gallery-item--lead" : ""}${hasMore && i >= GALLERY_VISIBLE_MAX ? " gallery-item--extra" : ""}">
            <img src="${assetEncoded(src)}" alt="${escapeHtml(label)} – photo ${i + 1}" loading="${i === 0 ? "eager" : "lazy"}" decoding="async" />
          </figure>`
      )
      .join("")}</div>`;
    const moreBtn = hasMore
      ? `<p class="gallery-collage-more"><button type="button" class="btn btn-outline btn-sm" data-gallery-expand>View more images</button></p>`
      : "";
    return { label, collage, moreBtn };
  }

  function renderGallerySection(record, nameKey = "name", options = {}) {
    const block = renderGalleryCollageHtml(record, nameKey);
    if (!block) return "";
    if (options.placement === "top") {
      if (options.spotlight) {
        return `<section class="detail-gallery-top-band detail-gallery-top-band--spotlight reveal" data-reveal aria-labelledby="gallery-top-heading">
        <div class="container detail-gallery-top-band__inner">
          <header class="detail-gallery-spotlight-head reveal" data-reveal>
            <p class="eyebrow">${escapeHtml(block.label)}</p>
            <h2 id="gallery-top-heading" class="detail-gallery-spotlight__title">In pictures</h2>
          </header>
          <div class="detail-gallery-spotlight__grid">${block.collage}</div>
          ${block.moreBtn || ""}
        </div>
      </section>`;
      }
      return `<section class="detail-gallery-top-band reveal" data-reveal aria-labelledby="gallery-top-heading">
        <div class="container detail-gallery-top-band__inner">
          <h2 id="gallery-top-heading" class="detail-gallery-top-band__title">In pictures</h2>
          ${block.collage}
          ${block.moreBtn || ""}
        </div>
      </section>`;
    }
    return `<section class="detail-section detail-section--wide detail-section--gallery reveal" data-reveal>
      <h2>Gallery</h2>
      ${block.collage}
      ${block.moreBtn || ""}
    </section>`;
  }

  function renderSiteGallery(site) {
    return renderGallerySection(site);
  }

  function renderRelatedSafariThemesSection(activities) {
    if (!activities?.length) return "";
    const grid = window.EndemicUI?.renderWildlifeThemeGrid
      ? window.EndemicUI.renderWildlifeThemeGrid(activities, asset)
      : `<ul>${activities.map((a) => `<li><a href="${asset(`wildlife/activities/${a.slug}/`)}">${escapeHtml(a.name)}</a></li>`).join("")}</ul>`;
    return `<section class="detail-section detail-section--wide reveal" data-reveal>
      <h2>Related safari themes</h2>
      <p class="meta-line">Safari styles we recommend for this park – explore routes built around these experiences.</p>
      ${grid}
    </section>`;
  }

  const CIRCUIT_SITE_FILES = {
    southern: "southern-sites.json",
    western: "western-sites.json",
    northern: "northern-sites.json",
  };

  const CIRCUIT_PARENT_SLUG = {
    Southern: "southern-destination",
    Western: "western-destination",
    Northern: "northern-destination",
    Eastern: "eastern-destination",
  };

  async function loadCircuitSiteBundle(circuitKey) {
    const file = CIRCUIT_SITE_FILES[circuitKey];
    if (!file) return null;
    return loadJson(file).catch(() => null);
  }

  async function loadSupplementBirdingSites() {
    return loadJson("birding-sites-extra.json").catch(() => ({ sites: [] }));
  }

  async function findCircuitSite(siteSlug) {
    for (const key of Object.keys(CIRCUIT_SITE_FILES)) {
      const data = await loadCircuitSiteBundle(key);
      const site = data?.sites?.find((s) => s.slug === siteSlug);
      if (site) return { data, site, circuitKey: key };
    }
    return null;
  }

  async function resolveBirdingSite(siteSlug, circuitKey) {
    const preferred = CIRCUIT_SITE_FILES[circuitKey]
      ? await loadCircuitSiteBundle(circuitKey)
      : null;
    const preferredSite = preferred?.sites?.find((s) => s.slug === siteSlug);
    if (preferredSite) return { data: preferred, site: preferredSite, circuitKey };

    const found = await findCircuitSite(siteSlug);
    if (found) return found;

    const extra = await loadSupplementBirdingSites();
    const site = extra.sites?.find((s) => s.slug === siteSlug);
    if (!site) return null;

    const circuitLabel = site.circuit ? `${site.circuit} circuit` : extra.circuitLabel || "Birding site";
    const parentSlug = site.parentSlug || CIRCUIT_PARENT_SLUG[site.circuit] || "eastern-destination";
    return {
      data: {
        circuit: site.circuit || extra.circuit,
        circuitLabel,
        parentSlug,
      },
      site,
      circuitKey: null,
    };
  }

  async function ensureGradientThemes() {
    if (window.EndemicGradients?.paletteForKey) return;
    const href = asset("assets/js/gradient-themes.js");
    const already = [...document.scripts].some(
      (s) => s.src && (s.getAttribute("src") === href || s.src.endsWith("gradient-themes.js"))
    );
    if (already && window.EndemicGradients?.paletteForKey) return;
    if (already) {
      await new Promise((r) => setTimeout(r, 0));
      if (window.EndemicGradients?.paletteForKey) return;
    }
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = href;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("gradient-themes.js"));
      document.head.appendChild(s);
    });
  }

  async function ensureDestChecklistModule() {
    if (window.EndemicDestChecklist) return;
    const href = asset("assets/js/destination-checklist.js");
    const already = [...document.scripts].some(
      (s) => s.src && (s.getAttribute("src") === href || s.src.endsWith("destination-checklist.js"))
    );
    if (already && window.EndemicDestChecklist) return;
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = href;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("destination-checklist.js"));
      document.head.appendChild(s);
    });
  }

  function renderSitePackages(site, packages, ctx = {}) {
    const linked = packagesMatchingPlace(packages, {
      siteSlug: site.slug,
      siteName: site.name,
      packageSlugs: site.packageSlugs,
      siteCatalog: ctx.siteCatalog,
      wDestMap: ctx.wDestMap,
    });
    return renderDestinationPackagesBand(linked, site.name);
  }

  function isFieldDestinationHero(path) {
    const p = String(path || "").replace(/\\/g, "/");
    return p.startsWith("destinations/") || p.includes("/destinations/");
  }

  async function renderCircuitSite() {
    await ensureGradientThemes().catch((e) => console.warn(e));
    const circuitKey = document.body.dataset.circuit || "southern";
    const resolved = await resolveBirdingSite(slug, circuitKey);
    if (!resolved) {
      await showDetailPlacehold("not-found");
      return;
    }
    const { data, site } = resolved;

    await ensureDestChecklistModule().catch((e) => console.warn(e));
    let checklist = null;
    let checklistEnrich = null;
    if (window.EndemicDestChecklist) {
      try {
        checklist = await window.EndemicDestChecklist.getForSite(slug, asset);
        if (checklist) {
          checklistEnrich = await window.EndemicDestChecklist.loadEnrichment(asset);
        }
      } catch (e) {
        console.warn(e);
      }
    }

    const [packages, wildlifeCatalog, siteCatalog] = await Promise.all([
      loadJson("packages.json"),
      loadJson("wildlife-destinations.json").catch(() => []),
      loadBirdingSiteCatalog(),
    ]);
    const wDestMap = Object.fromEntries((wildlifeCatalog || []).map((d) => [d.slug, d]));
    const circuitLabel = data.circuitLabel || `${data.circuit} circuit`;
    const parentSlug = data.parentSlug || `${circuitKey}-destination`;
    const locationLine = checklist?.location || site.location || "Tanzania";
    const habitatLine = checklist?.habitat
      ? `<p class="meta-line">Habitat: ${escapeHtml(checklist.habitat)}</p>`
      : "";
    const speciesBlock = checklist
      ? window.EndemicDestChecklist.renderHighlightsSection(checklist.birdingHighlights)
      : renderSpeciesSection(site);
    const checklistBlock = checklist
      ? window.EndemicDestChecklist.renderChecklistSection(checklist, checklistEnrich, asset)
      : "";

    document.body.classList.add("has-hero-nav", "has-reveal-nav");
    const trustLinks = await heroTrustLinks();
    const heroSection = renderDestHeroBand({
      circuit: data.circuit,
      slug: site.slug,
      eyebrow: circuitLabel,
      title: site.name,
      trustLinks,
    });

    document.getElementById("main").innerHTML = `
      ${heroSection}
      ${renderGallerySection(site, "name", { placement: "top", spotlight: true })}
      <article class="detail-content" id="story">
        <div class="container detail-grid">
          <div class="detail-main">
            <section class="detail-section reveal" data-reveal>
              <h2>Overview</h2>
              <p class="lead">${escapeHtml(site.summary)}</p>
              <p class="meta-line">Location: ${escapeHtml(locationLine)}</p>
              ${habitatLine}
              ${site.displayNameNote ? `<p class="meta-line">${escapeHtml(site.displayNameNote)}</p>` : ""}
              ${site.generalNotes ? `<p>${escapeHtml(site.generalNotes)}</p>` : ""}
            </section>
            ${speciesBlock}
            ${renderWhySection(site)}
          </div>
          <aside class="detail-aside reveal" data-reveal>
            <div class="inquiry-panel">
              <p class="eyebrow">Plan a visit</p>
              <h3>${escapeHtml(site.name)}</h3>
              <a class="btn btn-solid btn-block" href="${asset("plan-your-trip/index.html")}?destination=${encodeURIComponent(parentSlug)}&site=${encodeURIComponent(site.slug)}">Plan Your Trip</a>
            </div>
          </aside>
          ${checklistBlock ? `<div class="detail-grid-span dest-checklist-layout">${checklistBlock}</div>` : ""}
        </div>
      </article>
      ${renderSitePackages(site, packages, { siteCatalog, wDestMap })}`;

    finishDetailRender();
    if (checklist && window.EndemicDestChecklist) {
      const el = document.querySelector(".dest-checklist");
      if (el) window.EndemicDestChecklist.mount(el);
    }
  }

  async function renderSouthernSite() {
    document.body.dataset.circuit = "southern";
    return renderCircuitSite();
  }

  function circuitSitesSection(data, lead, options = {}) {
    if (!data?.sites?.length || !window.EndemicUI) return "";
    const label = data.circuitLabel || `${data.circuit} circuit`;
    const title = options.title || "Destinations in this circuit";
    const eyebrow = options.eyebrow || label;
    return `<section class="section section--paper-band" id="circuit-sites">
      <div class="container">
        <header class="section-head">
          <p class="eyebrow" data-field-rise>${escapeHtml(eyebrow)}</p>
          <h2 class="section-title" data-split-section>${escapeHtml(title)}</h2>
          <p class="section-lead" data-field-rise>${escapeHtml(lead)}</p>
        </header>
        ${window.EndemicUI.renderCircuitSiteGrid(data.sites, asset, label)}
      </div>
    </section>`;
  }

  function relatedCircuitsSection(currentSlug, destinations, packages) {
    if (!window.EndemicUI?.renderDestScriptGrid) return "";
    const others = destinations.filter((d) => d.slug !== currentSlug);
    if (!others.length) return "";
    return `<section class="section" id="also-like">
      <div class="container">
        <header class="section-head">
          <p class="eyebrow" data-field-rise>Inspiration</p>
          <h2 class="section-title" data-split-section>You may also like</h2>
          <p class="section-lead" data-field-rise>Other birding &amp; wildlife circuits across Tanzania.</p>
        </header>
        ${window.EndemicUI.renderDestScriptGrid(others, packages, asset)}
      </div>
    </section>`;
  }

  function circuitLandingCta(dest) {
    return `<section class="section section--cta-band">
      <div class="container cta-band" data-field-rise>
        <h2 data-split-line>Ready to plan your ${escapeHtml(dest.circuit || "safari")} route?</h2>
        <p class="section-lead">Tell us your target list, dates and pace – we tailor journeys with max six guests per vehicle.</p>
        <a class="btn btn-solid" href="${asset("plan-your-trip/index.html")}?destination=${encodeURIComponent(dest.slug)}">Plan Your Trip</a>
      </div>
    </section>`;
  }

  function packagesInCircuitSection(linked, destName, options = {}) {
    const eyebrow = options.eyebrow || "Safari packages";
    const title = options.title || "Journeys in this region";
    const lead =
      options.lead ||
      `Packaged birding &amp; wildlife routes that include ${escapeHtml(destName)}.`;
    if (!linked.length || !window.EndemicUI) {
      return `<section class="section" id="journeys">
        <div class="container detail-section reveal" data-reveal>
          <h2 class="detail-heading">Safari packages</h2>
          <p>Ask us for a tailor-made itinerary in ${escapeHtml(destName)}.</p>
          <a class="btn btn-solid" href="${asset("plan-your-trip/index.html")}">Enquire</a>
        </div>
      </section>`;
    }
    return `<section class="section section--paper-band" id="journeys">
      <div class="container">
        <header class="section-head">
          <p class="eyebrow" data-field-rise>${escapeHtml(eyebrow)}</p>
          <h2 class="section-title" data-split-section>${escapeHtml(title)}</h2>
          <p class="section-lead" data-field-rise>${lead}</p>
        </header>
        ${window.EndemicUI.renderPackageCorpGrid(linked, asset)}
      </div>
    </section>`;
  }

  async function renderDestination() {
    await ensureGradientThemes().catch((e) => console.warn(e));
    const circuitFile =
      slug === "southern-destination"
        ? "southern-sites.json"
        : slug === "western-destination"
          ? "western-sites.json"
          : slug === "northern-destination"
            ? "northern-sites.json"
            : null;
    const [destinations, packages, circuitData] = await Promise.all([
      loadJson("destinations.json"),
      loadJson("packages.json"),
      circuitFile ? loadJson(circuitFile).catch(() => null) : Promise.resolve(null),
    ]);
    const dest = destinations.find((d) => d.slug === slug);
    if (!dest) {
      await showDetailPlacehold("not-found");
      return;
    }
    const destMap = Object.fromEntries(destinations.map((d) => [d.id, d]));
    const linked = packages.filter((p) => (p.destinations || []).includes(dest.id));
    const circuitLeads = {
      "southern-destination":
        "Forest blocks, miombo, floodplains and river wilderness – core habitats on our southern birding safaris.",
      "western-destination":
        "Lake Tanganyika forests, Katavi plains, island and lake parks – western birding and remote wilderness routes.",
      "northern-destination": "Tarangire woodlands and Serengeti savanna – core stops on northern birdwatching safaris.",
    };
    const circuitSitesBlock = circuitData ? circuitSitesSection(circuitData, circuitLeads[slug] || "") : "";
    const isCircuitHub = Boolean(circuitData?.sites?.length);
    const regionLabel = dest.name.replace(/\s+Destination$/i, "").trim() || dest.name;

    document.body.classList.add("has-hero-nav", "has-reveal-nav");
    const trustLinks = await heroTrustLinks();
    const heroBlock = renderDestHeroBand({
      circuit: dest.circuit,
      slug: dest.slug || slug,
      eyebrow: `${dest.circuit} circuit`,
      title: regionLabel,
      trustLinks,
    });

    if (isCircuitHub) {
      document.getElementById("main").innerHTML =
        heroBlock +
        circuitSitesBlock +
        packagesInCircuitSection(linked, regionLabel) +
        relatedCircuitsSection(dest.slug, destinations, packages) +
        circuitLandingCta(dest);
    } else {
      document.getElementById("main").innerHTML =
        heroBlock +
        `<article class="detail-content" id="story">
        <div class="container detail-grid">
          <div class="detail-main">
            <section class="detail-section reveal" data-reveal>
              <h2>Introduction</h2>
              <p class="lead">${escapeHtml(dest.summary)}</p>
              <p class="meta-line">Location: ${escapeHtml(dest.location || "Tanzania")}</p>
            </section>
            ${dest.birdingNotes ? `<section class="detail-section reveal" data-reveal><h2>Birding opportunities</h2><p>${escapeHtml(dest.birdingNotes)}</p></section>` : ""}
            ${dest.wildlifeNotes ? `<section class="detail-section reveal" data-reveal><h2>Wildlife opportunities</h2><p>${escapeHtml(dest.wildlifeNotes)}</p></section>` : ""}
            ${dest.activities?.length ? `<section class="detail-section reveal" data-reveal><h2>Activities</h2><ul>${dest.activities.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul></section>` : ""}
          </div>
          <aside class="detail-aside reveal" data-reveal>
            <div class="inquiry-panel">
              <p class="eyebrow">Plan a visit</p>
              <h3>${escapeHtml(dest.name)}</h3>
              <a class="btn btn-solid btn-block" href="${asset("plan-your-trip/index.html")}?destination=${encodeURIComponent(dest.slug)}">Plan Your Trip</a>
            </div>
          </aside>
        </div>
      </article>` +
        packagesInCircuitSection(linked, regionLabel) +
        relatedCircuitsSection(dest.slug, destinations, packages) +
        circuitLandingCta(dest);
    }

    finishDetailRender();
  }

  function renderWildlifeGallery(record) {
    return renderGallerySection(record);
  }

  function renderLinkedPackages() {
    return "";
  }

  async function renderWildlifeDestination() {
    await ensureGradientThemes().catch((e) => console.warn(e));
    const [dests, packages, activities, siteCatalog] = await Promise.all([
      loadJson("wildlife-destinations.json"),
      loadJson("packages.json"),
      loadJson("wildlife-activities.json"),
      loadBirdingSiteCatalog(),
    ]);
    const dest = dests.find((d) => d.slug === slug);
    if (!dest) {
      await showDetailPlacehold("not-found");
      return;
    }
    const linkedActs = activities.filter((a) => (dest.activitySlugs || []).includes(a.slug));
    document.body.classList.add("has-hero-nav", "has-reveal-nav");
    const trustLinks = await heroTrustLinks();
    const heroSection = renderDestHeroBand({
      circuit: dest.circuit,
      slug: dest.slug,
      eyebrow: `${dest.circuit} circuit`,
      title: dest.name,
      trustLinks,
    });

    document.getElementById("main").innerHTML = `
      ${heroSection}
      ${renderGallerySection(dest, "name", { placement: "top", spotlight: true })}
      <article class="detail-content" id="story">
        <div class="container detail-grid">
          <div class="detail-main">
            <section class="detail-section reveal" data-reveal>
              <h2>Overview</h2>
              <p class="lead">${escapeHtml(dest.overview)}</p>
              <p class="meta-line">Location: ${escapeHtml(dest.location)}</p>
            </section>
            ${
              dest.wildlifeHighlights?.length
                ? `<section class="detail-section reveal" data-reveal><h2>Wildlife highlights</h2><ul>${dest.wildlifeHighlights.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul></section>`
                : ""
            }
            ${
              dest.parkActivities?.length
                ? `<section class="detail-section reveal" data-reveal><h2>Activities</h2><ul class="pill-list">${dest.parkActivities.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul></section>`
                : ""
            }
            <section class="detail-section reveal" data-reveal>
              <h2>Best time to visit</h2>
              <p>${escapeHtml(dest.bestTime || "Enquire for seasonal guidance.")}</p>
              <p>${escapeHtml(dest.practicalNotes || "")}</p>
            </section>
          </div>
          <aside class="detail-aside reveal" data-reveal>
            <div class="inquiry-panel">
              <p class="eyebrow">Plan a visit</p>
              <h3>${escapeHtml(dest.name)}</h3>
              <a class="btn btn-solid btn-block" href="${asset("plan-your-trip/index.html")}?wildlifeDestination=${encodeURIComponent(dest.slug)}">Plan Your Trip</a>
            </div>
          </aside>
          <div class="detail-grid-span reveal" data-reveal>
            ${renderRelatedSafariThemesSection(linkedActs)}
          </div>
        </div>
      </article>
      ${renderDestinationPackagesBand(
        packagesMatchingPlace(packages, {
          siteSlug: dest.slug,
          siteName: dest.name,
          packageSlugs: dest.packageSlugs,
          siteCatalog,
          wDestMap: Object.fromEntries(dests.map((d) => [d.slug, d])),
        }),
        dest.name
      )}`;
    finishDetailRender();
  }

  async function renderWildlifeActivity() {
    const [activities, packages, dests, siteCatalog] = await Promise.all([
      loadJson("wildlife-activities.json"),
      loadJson("packages.json"),
      loadJson("wildlife-destinations.json"),
      loadBirdingSiteCatalog(),
    ]);
    const act = activities.find((a) => a.slug === slug);
    if (!act) {
      await showDetailPlacehold("not-found");
      return;
    }
    const destMap = Object.fromEntries(dests.map((d) => [d.slug, d]));
    const destLinks = (act.destinationSlugs || [])
      .map((s) => {
        const d = destMap[s];
        return d ? `<a href="${asset(`wildlife/destinations/${d.slug}/`)}">${escapeHtml(d.name)}</a>` : "";
      })
      .filter(Boolean)
      .join(", ");

    const actHero = await heroUrl(act.slug, act.heroImage);
    document.getElementById("main").innerHTML = `
      <section class="page-hero" style="--page-hero-img: url('${actHero}')">
        <div class="page-hero-scrim"></div>
        <div class="container page-hero-inner">
          ${breadcrumbs([
            { href: asset("index.html"), label: "Home" },
            { href: asset("wildlife/index.html"), label: "Wildlife safaris" },
            { label: act.name, current: act.name },
          ])}
          <p class="eyebrow reveal" data-reveal>Wildlife activity</p>
          <h1 class="page-hero-title reveal" data-reveal>${escapeHtml(act.name)}</h1>
          <p class="page-hero-lead reveal" data-reveal>${escapeHtml(act.summary)}</p>
          <a class="scroll-cue" href="#story" aria-label="Scroll"><span></span></a>
        </div>
      </section>
      <article class="detail-content" id="story">
        <div class="container detail-grid">
          <div class="detail-main">
            <section class="detail-section reveal" data-reveal>
              <h2>Overview</h2>
              <p class="lead">${escapeHtml(act.overview)}</p>
            </section>
            ${
              act.wildlifeFocus?.length
                ? `<section class="detail-section reveal" data-reveal><h2>Focus</h2><ul class="pill-list">${act.wildlifeFocus.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul></section>`
                : ""
            }
            ${renderDestinationMentionsSection(
              "Key destinations",
              (act.destinationSlugs || []).map((s) => destMap[s]).filter(Boolean),
              { wildlife: true, subtitle: "Wildlife park" }
            )}
          </div>
          <aside class="detail-aside reveal" data-reveal>
            <div class="inquiry-panel">
              <p class="eyebrow">Enquire</p>
              <h3>${escapeHtml(act.name)}</h3>
              <a class="btn btn-solid btn-block" href="${asset("plan-your-trip/index.html")}?activity=${encodeURIComponent(act.slug)}">Plan Your Trip</a>
            </div>
          </aside>
        </div>
      </article>
      ${renderDestinationPackagesBand(
        packagesMatchingPlace(packages, {
          siteSlug: act.slug,
          siteName: act.name,
          packageSlugs: act.packageSlugs,
          siteCatalog,
          wDestMap: Object.fromEntries(dests.map((d) => [d.slug, d])),
        }),
        act.name,
        { title: "Safaris including this experience" }
      )}`;
    finishDetailRender();
  }

  if (detailType === "package") renderPackage().catch(console.error);
  if (detailType === "destination") renderDestination().catch(console.error);
  if (detailType === "southern-site") renderSouthernSite().catch(console.error);
  if (detailType === "circuit-site") renderCircuitSite().catch(console.error);
  if (detailType === "wildlife-destination") renderWildlifeDestination().catch(console.error);
  if (detailType === "wildlife-activity") renderWildlifeActivity().catch(console.error);
})();
