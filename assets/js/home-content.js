(function () {
  const mount = document.querySelector("[data-home-mount]");
  if (!mount) return;

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");
  const assetEncoded = (p) => {
    const raw = String(p || "").replace(/^\//, "");
    return prefix + raw.split("/").map((seg) => encodeURIComponent(seg)).join("/");
  };

  function mediaAsset(path) {
    if (window.EndemicMedia?.mediaUrl && path) {
      const url = window.EndemicMedia.mediaUrl(path);
      if (url) return url;
    }
    return asset(path);
  }

  const iconMap = {
    binoculars: "fa-binoculars",
    users: "fa-people-group",
    map: "fa-route",
    leaf: "fa-leaf",
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function heroSlideImageMarkup(s, index) {
    const pos = s.objectPosition || "52% 42%";
    const posMobile = s.objectPositionMobile || pos;
    const fetch = index === 0 ? ' fetchpriority="high"' : "";
    const decoding = index === 0 ? "sync" : "async";
    const objStyle = `--hero-obj:${pos};--hero-obj-mobile:${posMobile}`;
    const alt = escapeHtml(s.alt || "");
    const raster = asset(s.image);
    return `<img class="hero-push-photo" src="${raster}" alt="${alt}" decoding="${decoding}"${fetch} style="${objStyle}" width="1920" height="1080" />`;
  }

  function renderHeroSlides(slides, mediaHost, heroRoot) {
    if (!mediaHost) return;
    mediaHost.innerHTML = slides
      .map((s, i) => {
        const variant = s.variant === "wildlife" ? " hero-push-slide--wildlife" : "";
        return `<div class="hero-push-slide${i === 0 ? " is-active" : ""}${variant}" data-hero-push-slide data-duration="${s.durationMs || 12000}" data-slide-index="${i}" aria-hidden="${i === 0 ? "false" : "true"}">
        ${heroSlideImageMarkup(s, i)}
        <div class="hero-push-slide-scrim" aria-hidden="true"></div>
      </div>`;
      })
      .join("");
    if (heroRoot) {
      heroRoot.dataset.heroSlideCount = String(slides.length);
      delete heroRoot.dataset.heroPushInit;
    }
    window.__HERO_SLIDES = slides;
    if (window.updateHeroCopy) window.updateHeroCopy(0);
  }

  function renderWhySplit(split) {
    const slotClass = {
      topLeft: "why-diamond--topLeft",
      main: "why-diamond--main",
      bottomLeft: "why-diamond--bottomLeft",
      right: "why-diamond--right",
      top: "why-diamond--main",
      left: "why-diamond--topLeft",
      bottom: "why-diamond--bottomLeft",
    };
    const collageItems = (split?.collage || []).filter((item) => item.slot && slotClass[item.slot]).slice(0, 4);
    const collage = collageItems
      .map(
        (item, i) =>
          `<figure class="why-diamond ${slotClass[item.slot]} reveal-fade-up" data-reveal style="--gem-i:${i}">
          <div class="why-diamond-shape">
            <img src="${assetEncoded(item.src)}" alt="${escapeHtml(item.alt || "")}" loading="lazy" decoding="async"${
            item.objectPosition ? ` style="object-position:${item.objectPosition}"` : ""
          } />
          </div>
        </figure>`
      )
      .join("");

    const ctaPrimary = split?.ctaPrimary;
    const ctaSecondary = split?.ctaSecondary;
    const actions =
      ctaPrimary || ctaSecondary
        ? `<div class="why-split-actions" data-field-rise style="transition-delay: 100ms">
        ${ctaPrimary ? `<a class="btn btn-solid why-cta-primary" href="${asset(ctaPrimary.href)}">${escapeHtml(ctaPrimary.label)}</a>` : ""}
        ${ctaSecondary ? `<a class="why-split-link" href="${asset(ctaSecondary.href)}"><span class="why-split-link-icon" aria-hidden="true">▶</span><span>${escapeHtml(ctaSecondary.label)}</span></a>` : ""}
      </div>`
        : "";

    return `<div class="why-split">
      <div class="why-split-copy">
        <h2 class="why-split-title" data-split-section id="why-us-heading">
          <span class="why-split-title-script">${escapeHtml(split?.titleScript || "Specialist routes")}</span>
          <span class="why-split-title-bold">${escapeHtml(split?.titleBold || "in Tanzania")}</span>
        </h2>
        <p class="why-split-lead" data-field-rise style="transition-delay: 50ms">${escapeHtml(split?.lead || "")}</p>
        ${actions}
      </div>
      <div class="why-diamond-stage reveal-fade-up" data-reveal data-reveal-delay="120" aria-hidden="false">
        <div class="why-diamond-grid why-diamond-grid--cluster">${collage}</div>
      </div>
    </div>`;
  }

  function reviewFlagUrl(countryCode) {
    const map = { UK: "gb", EL: "gr" };
    const raw = String(countryCode || "tz").trim();
    const code = (map[raw.toUpperCase()] || raw).toLowerCase();
    return `https://flagcdn.com/w80/${code}.png`;
  }

  const REVIEW_PROFILE_ICONS = ["fa-solid fa-circle-user", "fa-solid fa-user", "fa-solid fa-user-large"];

  function reviewProfileIcon(index) {
    return REVIEW_PROFILE_ICONS[index % REVIEW_PROFILE_ICONS.length];
  }

  function reviewSourceMeta(source) {
    const s = String(source || "TripAdvisor").toLowerCase();
    if (s.includes("booking")) {
      return { label: "Booking.com", icon: "fa-solid fa-bed", mod: "review-source--booking" };
    }
    if (s.includes("google")) {
      return { label: "Google", icon: "fa-brands fa-google", mod: "review-source--google" };
    }
    if (s.includes("facebook")) {
      return { label: "Facebook", icon: "fa-brands fa-facebook", mod: "review-source--facebook" };
    }
    return { label: "TripAdvisor", icon: "fa-brands fa-tripadvisor", mod: "review-source--tripadvisor" };
  }

  const ACC_LABELS = {
    typeLabels: {
      lodge: "Lodge",
      "tented-camp": "Tented camp",
      campsite: "Campsite",
      villa: "Villa",
      "bush-retreat": "Bush retreat",
    },
  };

  const WILDLIFE_HOME_SLUG_ALIASES = {
    "ngorongoro-crater": "ngorongoro-conservation-area",
  };

  function mergeWildlifeHomeDestinations(homeItems, catalog, birdingSites) {
    const bySlug = new Map((catalog || []).map((d) => [d.slug, d]));
    const birdBySlug = new Map((birdingSites || []).map((s) => [s.slug, s]));
    return (homeItems || []).map((item) => {
      const lookupSlug = WILDLIFE_HOME_SLUG_ALIASES[item.slug] || item.slug;
      const dest = bySlug.get(lookupSlug) || bySlug.get(item.slug);
      const site = birdBySlug.get(dest?.slug || lookupSlug || item.slug);
      if (!dest && !site) return item;
      const wildlifeImage = dest?.heroImage || site?.wildlifeHeroImage || site?.heroImage || item.image;
      return {
        ...item,
        slug: dest?.slug || site?.slug || item.slug,
        name: dest?.name || site?.name || item.name,
        image: wildlifeImage,
        heroImage: site?.heroImage || dest?.heroImage,
        wildlifeHeroImage: site?.wildlifeHeroImage || dest?.heroImage,
        experienceTypes: site?.experienceTypes,
        siteKind: site?.siteKind,
      };
    });
  }

  function mergeBirdingHomeDestinations(homeItems, sites) {
    const bySlug = new Map((sites || []).map((s) => [s.slug, s]));
    return (homeItems || []).map((item) => {
      const site = bySlug.get(item.slug);
      if (!site) return item;
      return {
        ...item,
        slug: site.slug || item.slug,
        name: site.name || item.name,
        image: site.heroImage || item.image,
        heroImage: site.heroImage,
        wildlifeHeroImage: site.wildlifeHeroImage,
        experienceTypes: site.experienceTypes,
        siteKind: site.siteKind,
      };
    });
  }

  function wrapScrollRevealSlot(html) {
    if (!html) return "";
    return `<div class="scroll-reveal-slot">${html}</div>`;
  }

  function renderDestRow(label, items, options = {}) {
    const wildlife = options.wildlife;
    const tiles = items
      .map((d, i) => {
        if (!window.EndemicUI?.renderHomeDestSpot) return "";
        return wrapScrollRevealSlot(window.EndemicUI.renderHomeDestSpot(d, asset, { wildlife, revealIndex: i }));
      })
      .join("");
    return `<div class="dest-row" data-dest-carousel>
      <div class="dest-row-head">
        <p class="dest-row-label" data-split-line>${escapeHtml(label)}</p>
        <div class="carousel-nav carousel-nav--pill" aria-label="${escapeHtml(label)} carousel">
          <button type="button" data-dest-carousel-prev aria-label="Previous"><span aria-hidden="true">‹</span></button>
          <button type="button" data-dest-carousel-next aria-label="Next"><span aria-hidden="true">›</span></button>
        </div>
      </div>
      <div class="dest-row-track dest-row-track--scroll" data-dest-carousel-track data-field-rise-stagger>${tiles}</div>
    </div>`;
  }

  function renderPackageCarousel(packages) {
    if (!window.EndemicUI?.renderIndividualPackageCard) return "";
    return packages
      .map((p, i) => wrapScrollRevealSlot(window.EndemicUI.renderIndividualPackageCard(p, asset, i)))
      .join("");
  }

  function renderPartners(partners) {
    if (!partners?.length) return "";
    const oneSet = partners
      .map(
        (p) =>
          `<div class="partners-flow__item" data-partners-item>
            <img src="${asset(p.logo)}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" />
          </div>`
      )
      .join("");
    const trackHtml = oneSet + oneSet + oneSet;
    return `<div class="partners-flow" data-partners-flow data-partners-interval="2000" data-partners-count="${partners.length}" aria-label="Our partners">
      <div class="partners-flow__viewport">
        <div class="partners-flow__track">${trackHtml}</div>
      </div>
    </div>`;
  }

  const DEFAULT_GOOGLE_REVIEWS_URL =
    "https://maps.app.goo.gl/UouZPy2fvotTgfrJ8?g_st=awb";

  function renderReviews(reviews, googleReviewsUrl) {
    const googleHref = googleReviewsUrl || DEFAULT_GOOGLE_REVIEWS_URL;
    const cards = reviews
      .map((r, i) => {
        const code = r.countryCode || r.country?.slice(0, 2)?.toUpperCase() || "TZ";
        const stars = "★".repeat(r.rating || 5);
        const meta = [r.tour, r.date].filter(Boolean).join(" · ");
        const flagSrc = reviewFlagUrl(code);
        const profileIcon = reviewProfileIcon(i);
        const src = reviewSourceMeta(r.source);
        return `<article class="review-card" data-review-slide data-review-index="${i}">
          <div class="review-card-top">
            <span class="review-card-profile">
              <span class="review-card-avatar" aria-hidden="true"><i class="${profileIcon}"></i></span>
            </span>
            <span class="review-card-stars" aria-label="${r.rating || 5} out of 5">${stars}</span>
          </div>
          <blockquote class="review-card-quote">“${escapeHtml(r.text)}”</blockquote>
          <footer class="review-card-foot">
            <div class="review-card-foot-main">
              <img class="review-card-flag-img review-card-flag-img--foot" src="${flagSrc}" alt="" width="28" height="21" loading="lazy" decoding="async" />
              <div>
                <span class="review-card-name">${escapeHtml(r.name)}</span>
                <span class="review-card-meta">${escapeHtml(r.country)}${meta ? ` · ${escapeHtml(meta)}` : ""}</span>
              </div>
            </div>
            <span class="review-card-source ${src.mod}"><i class="${src.icon}" aria-hidden="true"></i> ${escapeHtml(src.label)}</span>
          </footer>
        </article>`;
      })
      .join("");

    return `<div class="reviews-shell-inner" data-reviews-stage>
      <div class="reviews-shell-bar">
        <span class="reviews-shell-brand">
          <i class="fa-brands fa-google reviews-google-icon" aria-hidden="true"></i>
          Guest reviews on Google
        </span>
        <a class="reviews-shell-cta reviews-shell-cta--google" href="${escapeHtml(googleHref)}" target="_blank" rel="noopener noreferrer">
          <i class="fa-brands fa-google" aria-hidden="true"></i>
          <span>Google Business</span>
        </a>
      </div>
      <div class="reviews-carousel">
        <button type="button" class="reviews-nav reviews-nav--prev" data-reviews-prev aria-label="Previous reviews"><span aria-hidden="true">‹</span></button>
        <div class="reviews-track" data-reviews-track>${cards}</div>
        <button type="button" class="reviews-nav reviews-nav--next" data-reviews-next aria-label="Next reviews"><span aria-hidden="true">›</span></button>
      </div>
      <div class="reviews-shell-foot">
        <div class="reviews-dots" data-reviews-dots role="tablist" aria-label="Review pages"></div>
        <p class="reviews-counter" data-reviews-counter aria-live="polite"></p>
      </div>
    </div>`;
  }

  function renderMomentScroll(panels) {
    if (!panels?.length) return "";
  return `<section class="home-moments-scroll" aria-label="Safari moments in the field">
      ${panels
        .map(
          (p, i) => `<article class="home-moments-scroll__block" data-field-rise style="--moment-i:${i}">
        <div class="home-moments-scroll__sticky" style="--moment-img: url('${asset(p.image)}');${
            p.objectPosition ? ` --moment-pos: ${p.objectPosition};` : ""
          }">
          <div class="home-moments-scroll__scrim" aria-hidden="true"></div>
        </div>
        <div class="container home-moments-scroll__panel-wrap">
          <div class="home-moments-scroll__panel">
            <p class="eyebrow">${escapeHtml(p.eyebrow || "")}</p>
            <h2 class="home-moments-scroll__title" data-split-line>${escapeHtml(p.title || "")}</h2>
            <p class="home-moments-scroll__body">${escapeHtml(p.body || "")}</p>
          </div>
        </div>
      </article>`
        )
        .join("")}
    </section>`;
  }

  function renderFieldGallery(block) {
    if (!block?.images?.length) return "";
    const tiles = block.images
      .map(
        (img, i) => `<figure class="home-field-gallery__card" style="--rise-i:${i}">
        <img src="${asset(img.src)}" alt="${escapeHtml(img.alt || "")}" loading="lazy" decoding="async" width="480" height="360" />
      </figure>`
      )
      .join("");
    return `<div class="container home-field-gallery">
      <header class="home-section-head home-section-head--center">
        <p class="eyebrow" data-field-rise>${escapeHtml(block.eyebrow || "Gallery")}</p>
        <h2 class="section-title" id="field-gallery-heading" data-split-section>${escapeHtml(block.title || "")}</h2>
        <p class="section-lead" data-field-rise>${escapeHtml(block.lead || "")}</p>
      </header>
      <div class="home-field-gallery__grid" data-field-rise-stagger data-field-rise-cap="6">${tiles}</div>
    </div>`;
  }

  function renderQuoteBand(quote, mediaHost, quoteEl, citeEl) {
    if (!quote) return;
    if (mediaHost) {
      mediaHost.style.backgroundImage = `url('${asset(quote.image)}')`;
      if (quote.objectPosition) mediaHost.style.backgroundPosition = quote.objectPosition;
    }
    if (quoteEl) quoteEl.textContent = quote.quote;
    if (citeEl) citeEl.textContent = quote.cite;
  }

  const birdingSitesPromise = window.EndemicBirdingDests?.loadBirdingDestinationSites
    ? window.EndemicBirdingDests.loadBirdingDestinationSites()
    : Promise.resolve([]);

  Promise.all([
    fetch(asset("content/home.json")).then((r) => r.json()),
    fetch(asset("content/packages.json")).then((r) => r.json()),
    fetch(asset("content/wildlife-destinations.json"))
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => []),
    birdingSitesPromise,
    fetch(asset("content/accommodations.json"))
      .then((r) => (r.ok ? r.json() : { accommodations: [] }))
      .catch(() => ({ accommodations: [] })),
    fetch(asset("content/accommodation-galleries.json"))
      .then((r) => (r.ok ? r.json() : { galleries: {} }))
      .catch(() => ({ galleries: {} })),
    fetch(asset("content/site.json"))
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
  ])
    .then(([home, packages, wildlifeCatalog, birdingSites, accData, accGalleries, siteDoc]) => {
      window.__PACKAGE_WDEST_MAP__ = Object.fromEntries((wildlifeCatalog || []).map((d) => [d.slug, d]));
      const heroRoot = mount.querySelector("[data-hero-push]");
      renderHeroSlides(home.heroSlides || [], mount.querySelector("[data-hero-push-media]"), heroRoot);

      const whyHost = mount.querySelector("[data-home-why-split]");
      if (whyHost) whyHost.innerHTML = renderWhySplit(home.whySplit);

      const destHost = mount.querySelector("[data-home-dest-rows]");
      if (destHost) {
        const birdingHome = mergeBirdingHomeDestinations(home.birdingDestinations, birdingSites);
        const wildlifeHome = mergeWildlifeHomeDestinations(home.wildlifeDestinations, wildlifeCatalog, birdingSites);
        destHost.innerHTML =
          renderDestRow("Birding destinations", birdingHome) +
          renderDestRow("Wildlife destinations", wildlifeHome, { wildlife: true });
      }

      const featured = packages.filter((p) => p.featured);
      const birdingHost = mount.querySelector("[data-home-packages-birding]");
      const wildlifeHost = mount.querySelector("[data-home-packages-wildlife]");
      if (birdingHost) {
        const birding = featured.filter((p) => p.category === "birding" || p.category === "combined");
        birdingHost.innerHTML = renderPackageCarousel(birding.length ? birding : featured.slice(0, 6));
      }
      if (wildlifeHost) {
        const wildlife = featured.filter((p) => p.category === "wildlife");
        wildlifeHost.innerHTML = renderPackageCarousel(wildlife.length ? wildlife : packages.filter((p) => p.category === "wildlife").slice(0, 8));
      }

      const accHost = mount.querySelector("[data-home-accommodations]");
      if (accHost && window.EndemicUI?.renderAccommodationGrid) {
        const slugs = home.featuredAccommodations || [];
        const bySlug = new Map((accData.accommodations || []).filter((a) => a.verified).map((a) => [a.slug, a]));
        const featured = slugs.map((s) => bySlug.get(s)).filter(Boolean);
        const fallback = (accData.accommodations || []).filter((a) => a.verified).slice(0, 4);
        const list = featured.length ? featured : fallback;
        accHost.innerHTML = window.EndemicUI.renderAccommodationGrid(
          list,
          asset,
          ACC_LABELS,
          accGalleries.galleries || {},
          { fieldRise: true }
        );
      }

      const momentHost = mount.querySelector("[data-home-moment-scroll]");
      if (momentHost) momentHost.innerHTML = renderMomentScroll(home.momentScrollPanels || []);

      const galleryHost = mount.querySelector("[data-home-field-gallery]");
      if (galleryHost) galleryHost.innerHTML = renderFieldGallery(home.fieldGallery);

      renderQuoteBand(
        home.stickyQuote,
        mount.querySelector("[data-quote-media]"),
        mount.querySelector("[data-sticky-quote-text]"),
        mount.querySelector("[data-sticky-quote-cite]")
      );

      const partnersHost = mount.querySelector("[data-home-partners]");
      const partnersSection = document.querySelector("[data-home-partners-section]");
      const accreditations = (home.partners || []).filter((p) => p.name && p.logo);

      function applyHomePartners(carousel) {
        const html = renderPartners(carousel);
        if (partnersHost) partnersHost.innerHTML = html;
        if (partnersSection) partnersSection.hidden = !carousel.length;
        if (window.initCarousels) window.initCarousels();
      }

      const partnersReady = fetch(asset("content/partners.json"))
        .then((r) => (r.ok ? r.json() : { commercial: { current: [] } }))
        .then((pdata) => {
          const verified = (pdata.commercial?.current || []).filter((p) => p.verified === true);
          const commercial = verified.map((p) => ({ name: p.name, logo: p.logo }));
          const seen = new Set();
          return [...accreditations, ...commercial].filter((p) => {
            const key = p.logo;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        })
        .catch(() => accreditations)
        .then(applyHomePartners);

      const reviewsHost = mount.querySelector("[data-home-reviews]");
      const googleReviewsUrl = siteDoc?.contact?.googleBusinessReviews;
      if (reviewsHost) {
        delete reviewsHost.dataset.reviewsInit;
        reviewsHost.innerHTML = renderReviews(home.reviews || [], googleReviewsUrl);
        if (window.initCarousels) window.initCarousels();
      }

      if (window.initHeroPush) window.initHeroPush();
      if (window.EndemicUI?.initCardMedia) window.EndemicUI.initCardMedia(mount);

      partnersReady.finally(() => {
        document.dispatchEvent(new CustomEvent("site:content-rendered"));
      });
    })
    .catch(console.error);
})();
