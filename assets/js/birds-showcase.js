(function () {
  const mount = document.querySelector("[data-bird-of-day]");
  if (!mount) return;

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");
  const assetEncoded = (p) => {
    const raw = String(p || "").replace(/^\//, "");
    return prefix + raw.split("/").map(encodeURIComponent).join("/");
  };

  function speciesDisplaySrc(im, prefer = "large") {
    if (!im) return "";
    if (prefer === "card" && im.srcCard) return im.srcCard;
    if (im.srcLarge) return im.srcLarge;
    return im.src;
  }

  function pickSpeciesPhoto(slug, sp, mediaBySlug) {
    const usable = (list) =>
      (list || []).filter((im) => im.imageRole !== "habitat");
    const pack = mediaBySlug?.[slug];
    const fromMedia = usable(pack?.images);
    const pick =
      fromMedia.find((im) => im.primary) ||
      fromMedia.find((im) => im.verifiedPhoto) ||
      fromMedia[0];
    if (pick) return pick;
    const fromSp = usable(sp?.images);
    return fromSp.find((im) => im.primary) || fromSp.find((im) => im.verifiedPhoto) || fromSp[0];
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function dayOfYear(d) {
    const start = new Date(Date.UTC(d.getFullYear(), 0, 0));
    return Math.floor((d - start) / 86400000);
  }

  function pickDailySlug(config, species) {
    const withPhoto = species.filter((sp) => sp._photo);
    const pool = (config.speciesSlugs || []).filter((slug) => withPhoto.some((sp) => sp.slug === slug));
    const list = pool.length ? pool : withPhoto.map((sp) => sp.slug);
    if (!list.length) return withPhoto[0]?.slug;
    const pick = list[dayOfYear(new Date()) % list.length];
    return withPhoto.some((sp) => sp.slug === pick) ? pick : withPhoto[0]?.slug;
  }

  function buildSpeciesRecord(slug, specialBySlug, indexBySlug) {
    if (specialBySlug[slug]) return { ...specialBySlug[slug] };
    const meta = indexBySlug[slug];
    if (!meta) return null;
    const specialty = (meta.sourceLabels || []).includes("Specialty");
    return {
      slug,
      commonName: meta.commonName,
      scientificName: meta.scientificName || "",
      category: specialty ? "specialist" : "range-restricted",
      whyItMatters: specialty
        ? `${meta.commonName} is a checklist specialty on our southern, western and arc routes.`
        : `${meta.commonName} – documented on our destination checklists in Tanzania.`,
      habitatRegion: meta.destinationSlugs?.length
        ? `Recorded at ${meta.destinationSlugs.slice(0, 2).join(", ").replace(/-/g, " ")}`
        : "Tanzania",
      destinationSlugs: meta.destinationSlugs || [],
      packageSlugs: [],
      images: [],
    };
  }

  function titleFromSlug(slug) {
    return String(slug).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const SHOWCASE_CAPTION_OVERRIDES = {
    "laniarius-mufumbiri": {
      title: "Papyrus gonolek – laniarius mufumbiri",
      hideSci: true,
    },
  };

  const SHOWCASE_MOBILE_CONTAIN_SLUGS = new Set(["sheppardia-gunningi"]);

  function showcaseCaption(sp) {
    const ov = SHOWCASE_CAPTION_OVERRIDES[sp.slug];
    if (ov) {
      return {
        title: ov.title,
        sci: "",
        hideSci: Boolean(ov.hideSci),
      };
    }
    return { title: sp.commonName, sci: sp.scientificName || "", hideSci: false };
  }

  /** Species that sit too low in frame with default top-bias – nudge anchor down slightly. */
  const SHOWCASE_FRAME_LIFT_SLUGS = new Set([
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

  const SHOWCASE_FRAME_LIFT_HIGH_SLUGS = new Set([
    "usambara-akalat",
    "iringa-akalat",
    "hedydipna-collaris",
    "myrmecocichla-arnotti",
  ]);

  /** Prefer showing the bird's head; crop empty space or feet at the bottom when using cover. */
  function tuneShowcaseBirdFraming(img, speciesSlug) {
    if (!img?.naturalWidth) return;
    const mobile = window.matchMedia("(max-width: 899px)").matches;
    if (speciesSlug === "sheppardia-gunningi") {
      if (mobile) {
        img.style.setProperty("object-fit", "contain", "important");
        img.style.setProperty("object-position", "center center", "important");
        img.style.transform = "none";
        return;
      }
      img.style.objectFit = "";
      img.style.objectPosition = "30% 40%";
      return;
    }
    const ratio = img.naturalWidth / img.naturalHeight;
    let y;
    if (ratio < 0.95) {
      y = 8;
    } else if (ratio < 1.15) {
      y = 14;
    } else {
      y = 38;
    }
    if (speciesSlug && SHOWCASE_FRAME_LIFT_HIGH_SLUGS.has(speciesSlug)) {
      y = Math.min(y + 20, 52);
    } else if (speciesSlug && SHOWCASE_FRAME_LIFT_SLUGS.has(speciesSlug)) {
      y = Math.min(y + 11, 48);
    }
    img.style.objectPosition = `center ${y}%`;
  }

  function speciesSlugFromShowcaseImg(img) {
    const slide = img.closest(".birds-showcase__slide");
    if (slide) return slide.getAttribute("data-species-slug") || slide.dataset.speciesSlug || "";
    return (
      img.closest("[data-showcase-daily]")?.querySelector("[data-showcase-info]")?.getAttribute("data-showcase-info") ||
      ""
    );
  }

  function bindShowcaseImageFraming(img) {
    const onReady = () => tuneShowcaseBirdFraming(img, speciesSlugFromShowcaseImg(img));
    if (img.complete && img.naturalWidth) onReady();
    else img.addEventListener("load", onReady, { once: true });
  }

  function buildDetailHtml(sp, labels, { isDaily = false } = {}) {
    const cat = labels[sp.category] || sp.category;
    const destPills = (sp.destinationSlugs || [])
      .slice(0, 3)
      .map((s) => `<a class="birds-showcase__pill" href="${asset(`destinations/${s}/`)}">${escapeHtml(titleFromSlug(s))}</a>`)
      .join("");
    const pkgPills = (sp.packageSlugs || [])
      .slice(0, 2)
      .map((s) => `<a class="birds-showcase__pill" href="${asset(`packages/${s}/`)}">${escapeHtml(titleFromSlug(s))}</a>`)
      .join("");

    return `
      <div class="birds-showcase__detail-card birds-showcase__detail-card--compact${isDaily ? " birds-showcase__detail-card--daily" : ""}">
        <button type="button" class="birds-showcase__detail-close" data-showcase-detail-close aria-label="Close details">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
        ${isDaily ? `<p class="birds-showcase__detail-ribbon"><i class="fa-solid fa-sun" aria-hidden="true"></i> Bird of the day</p>` : ""}
        <p class="birds-showcase__detail-cat">${escapeHtml(cat)}</p>
        <h3 id="birds-showcase-detail-title">${escapeHtml(sp.commonName)}</h3>
        <p class="birds-showcase__detail-sci"><em>${escapeHtml(sp.scientificName)}</em></p>
        ${sp.whyItMatters ? `<p class="birds-showcase__detail-lead">${escapeHtml(sp.whyItMatters)}</p>` : ""}
        <dl class="birds-showcase__detail-facts birds-showcase__detail-facts--compact">
          <div><dt>Habitat</dt><dd>${escapeHtml(sp.habitatDistribution || sp.habitatRegion || "")}</dd></div>
          <div><dt>Viewing</dt><dd>${escapeHtml(sp.viewingContext || "Enquire for realistic timing on your route.")}</dd></div>
        </dl>
        ${destPills ? `<div class="birds-showcase__pills birds-showcase__pills--compact">${destPills}</div>` : ""}
        ${pkgPills ? `<div class="birds-showcase__pills birds-showcase__pills--compact">${pkgPills}</div>` : ""}
        <a class="btn btn-solid btn-sm birds-showcase__enquire" href="${asset(`plan-your-trip/index.html?note=${encodeURIComponent(`Interested in ${sp.commonName} on a Tanzania birding safari.`)}`)}">Enquire</a>
      </div>`;
  }

  Promise.all([
    fetch(asset("content/bird-of-day.json")).then((r) => r.json()),
    fetch(asset("content/special-birds.json")).then((r) => r.json()),
    fetch(asset("content/bird-species-index.json"))
      .then((r) => (r.ok ? r.json() : { species: [], lookup: {} }))
      .catch(() => ({ species: [], lookup: {} })),
    fetch(asset("content/bird-species-media.json"))
      .then((r) => (r.ok ? r.json() : { bySlug: {} }))
      .catch(() => ({ bySlug: {} })),
  ])
    .then(([botd, birdsData, indexData, mediaData]) => {
      const mediaBySlug = mediaData.bySlug || {};
      const labels = birdsData.categoryLabels || {};
      const specialBySlug = Object.fromEntries((birdsData.species || []).map((s) => [s.slug, s]));
      const indexBySlug = indexData.lookup?.bySlug || Object.fromEntries((indexData.species || []).map((s) => [s.slug, s]));

      const mediaSlugs = Object.keys(mediaBySlug).filter((slug) => pickSpeciesPhoto(slug, {}, mediaBySlug));
      if (!mediaSlugs.length) return;

      let carouselSpecies = mediaSlugs
        .map((slug) => buildSpeciesRecord(slug, specialBySlug, indexBySlug))
        .filter(Boolean)
        .map((sp) => {
          const photo = pickSpeciesPhoto(sp.slug, sp, mediaBySlug);
          return photo ? { ...sp, _photo: photo } : null;
        })
        .filter(Boolean);

      const priority = botd.speciesSlugs || [];
      carouselSpecies.sort((a, b) => {
        const ai = priority.indexOf(a.slug);
        const bi = priority.indexOf(b.slug);
        if (ai >= 0 && bi >= 0) return ai - bi;
        if (ai >= 0) return -1;
        if (bi >= 0) return 1;
        return a.commonName.localeCompare(b.commonName, undefined, { sensitivity: "base" });
      });

      const dailySlug = pickDailySlug(botd, carouselSpecies);
      const dailySp = carouselSpecies.find((sp) => sp.slug === dailySlug) || carouselSpecies[0];

      const slidesHtml = carouselSpecies
        .map((sp, i) => {
          const im = sp._photo || pickSpeciesPhoto(sp.slug, sp, mediaBySlug);
          const imgSrc = im ? assetEncoded(speciesDisplaySrc(im, "large")) : "";
          const isDailySlide = sp.slug === dailySlug;
          const caption = showcaseCaption(sp);
          const mobileContain = SHOWCASE_MOBILE_CONTAIN_SLUGS.has(sp.slug) ? " birds-showcase__slide--mobile-contain" : "";
          return `<article class="birds-showcase__slide${i === 0 ? " is-active" : ""}${isDailySlide ? " birds-showcase__slide--matches-daily" : ""}${mobileContain}" data-slide-index="${i}" data-species-slug="${escapeHtml(sp.slug)}" aria-hidden="${i === 0 ? "false" : "true"}">
            <div class="birds-showcase__slide-bg">
              ${imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(im.alt || sp.commonName)}" loading="${i < 2 ? "eager" : "lazy"}" decoding="async" data-showcase-slide-img />` : ""}
            </div>
            <div class="birds-showcase__slide-scrim" aria-hidden="true"></div>
            <div class="birds-showcase__slide-caption">
              <h3 class="birds-showcase__slide-title">${escapeHtml(caption.title)}</h3>
              ${caption.hideSci ? "" : `<p class="birds-showcase__slide-sci"><em>${escapeHtml(caption.sci)}</em></p>`}
              <button type="button" class="birds-showcase__info" data-showcase-info="${escapeHtml(sp.slug)}" aria-label="Details for ${escapeHtml(caption.title)}">
                <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              </button>
            </div>
          </article>`;
        })
        .join("");

      const dailyPhoto = pickSpeciesPhoto(dailySp.slug, dailySp, mediaBySlug);
      const dailyMediaSlides = dailyPhoto
        ? `<img class="birds-showcase__daily-slide is-active" src="${assetEncoded(speciesDisplaySrc(dailyPhoto, "large"))}" alt="${escapeHtml(dailyPhoto.alt || dailySp.commonName)}" loading="eager" decoding="async" data-showcase-daily-img />`
        : "";

      const head = mount.closest("section")?.querySelector(".birds-showcase-head");
      if (head) {
        const eyebrow = head.querySelector(".eyebrow");
        const lead = head.querySelector(".section-lead");
        if (eyebrow && botd.sectionTitle) eyebrow.textContent = botd.sectionTitle;
        const leadText =
          botd.sectionLead || "Verified photos from our species catalogue – swipe the slideshow or use the arrows.";
        if (lead) {
          lead.textContent = leadText;
        }
      }

      mount.innerHTML = `<div class="birds-showcase is-visible" data-birds-showcase>
        <div class="birds-showcase__viewport">
          <div class="birds-showcase__stage container">
            <div class="birds-showcase__carousel" data-showcase-carousel aria-roledescription="carousel" aria-label="Special birds slideshow">
              <div class="birds-showcase__track" data-showcase-track>${slidesHtml}</div>
              <div class="birds-showcase__controls">
                <button type="button" class="birds-showcase__arrow birds-showcase__arrow--prev" data-showcase-prev aria-label="Previous bird"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
                <button type="button" class="birds-showcase__arrow birds-showcase__arrow--next" data-showcase-next aria-label="Next bird"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
              </div>
            </div>

            <aside class="birds-showcase__daily" data-showcase-daily aria-label="Bird of the day">
              <div class="birds-showcase__daily-glow" aria-hidden="true"></div>
              <p class="birds-showcase__daily-badge"><i class="fa-solid fa-sun" aria-hidden="true"></i> Bird of the day</p>
              ${
                dailyMediaSlides
                  ? `<figure class="birds-showcase__daily-media" data-daily-media>
                <div class="birds-showcase__daily-track">${dailyMediaSlides}</div>
              </figure>`
                  : ""
              }
              <div class="birds-showcase__daily-body">
                <p class="birds-showcase__daily-name">${escapeHtml(dailySp.commonName)}</p>
                <p class="birds-showcase__daily-sci"><em>${escapeHtml(dailySp.scientificName)}</em></p>
              </div>
              <button type="button" class="birds-showcase__info birds-showcase__info--daily" data-showcase-info="${escapeHtml(dailySp.slug)}" data-daily="1" aria-label="Bird of the day details for ${escapeHtml(dailySp.commonName)}">
                <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              </button>
            </aside>
          </div>

          <div class="birds-showcase__detail" data-showcase-detail hidden aria-hidden="true" aria-labelledby="birds-showcase-detail-title"></div>
        </div>
      </div>`;

      mount.closest("section")?.classList.add("is-visible");

      const root = mount.querySelector("[data-birds-showcase]");
      root.querySelectorAll("[data-showcase-slide-img], [data-showcase-daily-img]").forEach((img) => {
        bindShowcaseImageFraming(img);
        img.addEventListener("error", () => {
          img.closest(".birds-showcase__slide, .birds-showcase__daily-media")?.classList.add("is-img-error");
        });
      });
      const speciesBySlug = Object.fromEntries(carouselSpecies.map((sp) => [sp.slug, sp]));
      const slides = [...root.querySelectorAll(".birds-showcase__slide")];
      const detail = root.querySelector("[data-showcase-detail]");
      let index = 0;

      function goTo(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach((s, j) => {
          const on = j === index;
          s.classList.toggle("is-active", on);
          s.setAttribute("aria-hidden", on ? "false" : "true");
        });
        const activeSlug = slides[index]?.dataset.speciesSlug;
        root.querySelector(".birds-showcase__daily")?.classList.toggle("birds-showcase__daily--synced", activeSlug === dailySlug);
        const activeImg = slides[index]?.querySelector("[data-showcase-slide-img]");
        if (activeImg) bindShowcaseImageFraming(activeImg);
      }

      function openDetail(slug, isDaily) {
        const sp = speciesBySlug[slug];
        if (!sp || !detail) return;
        detail.innerHTML = buildDetailHtml(sp, labels, { isDaily });
        detail.hidden = false;
        detail.setAttribute("aria-hidden", "false");
        root.classList.add("birds-showcase--detail-open");
        detail.querySelector("[data-showcase-detail-close]")?.focus();
      }

      function closeDetail() {
        if (!detail) return;
        detail.hidden = true;
        detail.setAttribute("aria-hidden", "true");
        detail.innerHTML = "";
        root.classList.remove("birds-showcase--detail-open");
      }

      root.querySelector("[data-showcase-prev]")?.addEventListener("click", () => {
        goTo(index - 1);
      });
      root.querySelector("[data-showcase-next]")?.addEventListener("click", () => {
        goTo(index + 1);
      });
      root.querySelectorAll("[data-showcase-info]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openDetail(btn.getAttribute("data-showcase-info"), btn.hasAttribute("data-daily"));
        });
      });

      detail?.addEventListener("click", (e) => {
        if (e.target === detail) closeDetail();
      });
      root.addEventListener("click", (e) => {
        if (e.target.closest("[data-showcase-detail-close]")) closeDetail();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && root.classList.contains("birds-showcase--detail-open")) closeDetail();
      });

      goTo(carouselSpecies.findIndex((s) => s.slug === dailySlug) >= 0 ? carouselSpecies.findIndex((s) => s.slug === dailySlug) : 0);
      let resizeTimer = null;
      window.addEventListener("resize", () => {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          root.querySelectorAll("[data-showcase-slide-img]").forEach((img) => bindShowcaseImageFraming(img));
        }, 120);
      });
      document.dispatchEvent(new CustomEvent("site:content-rendered"));
    })
    .catch(console.error);
})();