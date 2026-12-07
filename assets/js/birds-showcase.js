(function () {
  const mount = document.querySelector("[data-bird-of-day]");
  if (!mount) return;

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const assetEncoded = (p) => {
    const raw = String(p || "").replace(/^\//, "");
    return prefix + raw.split("/").map(encodeURIComponent).join("/");
  };

  function pickSpeciesPhoto(slug, sp, mediaBySlug) {
    const pack = mediaBySlug?.[slug];
    const fromMedia =
      pack?.images?.find((im) => im.verifiedPhoto && im.imageRole !== "habitat") || pack?.images?.[0];
    if (fromMedia) return fromMedia;
    return (sp?.images || []).find((im) => im.verifiedPhoto && im.imageRole !== "habitat") || sp?.images?.[0];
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
          const imgSrc = im ? assetEncoded(im.src) : "";
          const cat = labels[sp.category] || sp.category;
          const isDailySlide = sp.slug === dailySlug;
          return `<article class="birds-showcase__slide${i === 0 ? " is-active" : ""}${isDailySlide ? " birds-showcase__slide--matches-daily" : ""}" data-slide-index="${i}" data-species-slug="${escapeHtml(sp.slug)}" aria-hidden="${i === 0 ? "false" : "true"}">
            <div class="birds-showcase__slide-bg">
              ${imgSrc ? `<img src="${imgSrc}" alt="${escapeHtml(im.alt || sp.commonName)}" loading="${i < 2 ? "eager" : "lazy"}" decoding="async" data-showcase-slide-img />` : ""}
            </div>
            <div class="birds-showcase__slide-scrim" aria-hidden="true"></div>
            <div class="birds-showcase__slide-caption">
              <p class="birds-showcase__slide-cat">${escapeHtml(cat)}</p>
              <h3 class="birds-showcase__slide-title">${escapeHtml(sp.commonName)}</h3>
              <p class="birds-showcase__slide-sci"><em>${escapeHtml(sp.scientificName)}</em></p>
              <p class="birds-showcase__slide-tease">${escapeHtml(sp.whyItMatters || "")}</p>
              <button type="button" class="birds-showcase__info" data-showcase-info="${escapeHtml(sp.slug)}" aria-label="Details for ${escapeHtml(sp.commonName)}">
                <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
              </button>
            </div>
          </article>`;
        })
        .join("");

      const dotsHtml = carouselSpecies.map((_, i) => `<button type="button" class="birds-showcase__dot${i === 0 ? " is-active" : ""}" data-goto-slide="${i}" aria-label="Slide ${i + 1}"></button>`).join("");

      const dailyPack = mediaBySlug[dailySp.slug]?.images?.filter((im) => im.imageRole !== "habitat") || [];
      const dailyImgs = dailyPack.length ? dailyPack : (dailySp.images || []).filter((im) => im.imageRole !== "habitat");
      const dailyCat = labels[dailySp.category] || dailySp.category;
      const dailyMediaSlides = dailyImgs
        .map(
          (im, i) =>
            `<img class="birds-showcase__daily-slide${i === 0 ? " is-active" : ""}" src="${assetEncoded(im.src)}" alt="${escapeHtml(im.alt || dailySp.commonName)}" loading="${i === 0 ? "eager" : "lazy"}" decoding="async" data-showcase-daily-img data-daily-slide="${i}" />`
        )
        .join("");
      const dailyMediaDots =
        dailyImgs.length > 1
          ? `<div class="birds-showcase__daily-dots" role="tablist" aria-label="Daily species photos">${dailyImgs
              .map(
                (_, i) =>
                  `<button type="button" class="birds-showcase__daily-dot${i === 0 ? " is-active" : ""}" data-daily-goto="${i}" aria-label="Photo ${i + 1}"></button>`
              )
              .join("")}</div>`
          : "";

      const head = mount.closest("section")?.querySelector(".birds-showcase-head");
      if (head) {
        const eyebrow = head.querySelector(".eyebrow");
        const lead = head.querySelector(".section-lead");
        if (eyebrow && botd.sectionTitle) eyebrow.textContent = botd.sectionTitle;
        const leadText =
          botd.sectionLead ||
          `${carouselSpecies.length} species with verified field photos from our catalogue – swipe the slideshow or pick a name below.`;
        if (lead) {
          lead.innerHTML = `${escapeHtml(leadText)} <a class="section-lead-link" href="${asset("birding/special-birds/index.html")}">Full catalogue (${carouselSpecies.length}+ specialties)</a>.`;
        }
      }

      const listHtml = `<nav class="birds-showcase__species-list" aria-label="Species in this slideshow">${carouselSpecies
        .map(
          (sp, i) =>
            `<button type="button" class="birds-showcase__species-chip${i === 0 ? " is-active" : ""}" data-goto-slide="${i}">${escapeHtml(sp.commonName)}</button>`
        )
        .join("")}</nav>`;

      mount.innerHTML = `<div class="birds-showcase is-visible" data-birds-showcase>
        <div class="birds-showcase__viewport">
          <div class="birds-showcase__stage container">
            <div class="birds-showcase__carousel" data-showcase-carousel aria-roledescription="carousel" aria-label="Special birds slideshow">
              <div class="birds-showcase__track" data-showcase-track>${slidesHtml}</div>
              <div class="birds-showcase__controls">
                <button type="button" class="birds-showcase__arrow" data-showcase-prev aria-label="Previous bird"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
                <div class="birds-showcase__dots" role="tablist" aria-label="Choose species">${dotsHtml}</div>
                <button type="button" class="birds-showcase__arrow" data-showcase-next aria-label="Next bird"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
              </div>
            </div>
            ${listHtml}

            <aside class="birds-showcase__daily" data-showcase-daily aria-label="Bird of the day">
              <div class="birds-showcase__daily-glow" aria-hidden="true"></div>
              <p class="birds-showcase__daily-badge"><i class="fa-solid fa-sun" aria-hidden="true"></i> Bird of the day</p>
              ${
                dailyMediaSlides
                  ? `<figure class="birds-showcase__daily-media" data-daily-media>
                <div class="birds-showcase__daily-track">${dailyMediaSlides}</div>
                ${dailyMediaDots}
              </figure>`
                  : ""
              }
              <div class="birds-showcase__daily-body">
                <p class="birds-showcase__daily-cat">${escapeHtml(dailyCat)}</p>
                <p class="birds-showcase__daily-name">${escapeHtml(dailySp.commonName)}</p>
                <p class="birds-showcase__daily-sci"><em>${escapeHtml(dailySp.scientificName)}</em></p>
                ${dailySp.whyItMatters ? `<p class="birds-showcase__daily-tease">${escapeHtml(dailySp.whyItMatters)}</p>` : ""}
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
        img.addEventListener("error", () => {
          img.closest(".birds-showcase__slide, .birds-showcase__daily-media")?.classList.add("is-img-error");
        });
      });
      const speciesBySlug = Object.fromEntries(carouselSpecies.map((sp) => [sp.slug, sp]));
      const slides = [...root.querySelectorAll(".birds-showcase__slide")];
      const detail = root.querySelector("[data-showcase-detail]");
      let index = 0;
      let timer = null;
      let imageTimers = new Map();
      let dailyImgTimer = null;
      let dailyImgIndex = 0;

      function goTo(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach((s, j) => {
          const on = j === index;
          s.classList.toggle("is-active", on);
          s.setAttribute("aria-hidden", on ? "false" : "true");
        });
        root.querySelectorAll(".birds-showcase__dot").forEach((d, j) => {
          d.classList.toggle("is-active", j === index);
          d.setAttribute("aria-selected", j === index ? "true" : "false");
        });
        root.querySelectorAll(".birds-showcase__species-chip").forEach((d, j) => {
          d.classList.toggle("is-active", j === index);
        });
        const activeSlug = slides[index]?.dataset.speciesSlug;
        root.querySelector(".birds-showcase__daily")?.classList.toggle("birds-showcase__daily--synced", activeSlug === dailySlug);
      }

      function openDetail(slug, isDaily) {
        const sp = speciesBySlug[slug];
        if (!sp || !detail) return;
        detail.innerHTML = buildDetailHtml(sp, labels, { isDaily });
        detail.hidden = false;
        detail.setAttribute("aria-hidden", "false");
        root.classList.add("birds-showcase--detail-open");
        pauseAutoplay();
        detail.querySelector("[data-showcase-detail-close]")?.focus();
      }

      function setDailyPhoto(i) {
        const media = root.querySelector("[data-daily-media]");
        if (!media) return;
        const frames = [...media.querySelectorAll("[data-daily-slide]")];
        const dots = [...media.querySelectorAll("[data-daily-goto]")];
        if (!frames.length) return;
        dailyImgIndex = (i + frames.length) % frames.length;
        frames.forEach((f, j) => f.classList.toggle("is-active", j === dailyImgIndex));
        dots.forEach((d, j) => d.classList.toggle("is-active", j === dailyImgIndex));
      }

      function startDailyPhotoSlideshow() {
        const media = root.querySelector("[data-daily-media]");
        const frames = media ? [...media.querySelectorAll("[data-daily-slide]")] : [];
        if (frames.length <= 1 || reduceMotion) return;
        if (dailyImgTimer) clearInterval(dailyImgTimer);
        dailyImgTimer = setInterval(() => setDailyPhoto(dailyImgIndex + 1), 4500);
      }

      root.querySelectorAll("[data-daily-goto]").forEach((btn) => {
        btn.addEventListener("click", () => {
          setDailyPhoto(Number(btn.dataset.dailyGoto));
          if (dailyImgTimer) clearInterval(dailyImgTimer);
          startDailyPhotoSlideshow();
        });
      });

      function closeDetail() {
        if (!detail) return;
        detail.hidden = true;
        detail.setAttribute("aria-hidden", "true");
        detail.innerHTML = "";
        root.classList.remove("birds-showcase--detail-open");
        resumeAutoplay();
      }

      function pauseAutoplay() {
        if (timer) clearInterval(timer);
        timer = null;
      }

      function resumeAutoplay() {
        if (reduceMotion || root.classList.contains("birds-showcase--detail-open")) return;
        timer = setInterval(() => goTo(index + 1), 7000);
      }

      root.querySelector("[data-showcase-prev]")?.addEventListener("click", () => {
        pauseAutoplay();
        goTo(index - 1);
        resumeAutoplay();
      });
      root.querySelector("[data-showcase-next]")?.addEventListener("click", () => {
        pauseAutoplay();
        goTo(index + 1);
        resumeAutoplay();
      });
      root.querySelectorAll("[data-goto-slide]").forEach((btn) => {
        btn.addEventListener("click", () => {
          pauseAutoplay();
          goTo(Number(btn.dataset.gotoSlide));
          resumeAutoplay();
        });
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

      slides.forEach((slide) => {
        const slug = slide.dataset.speciesSlug;
        const sp = bySlug[slug];
        const imgs = sp?.images || [];
        if (imgs.length <= 1) return;
        const imgEl = slide.querySelector("img");
        let sub = 0;
        imageTimers.set(
          slug,
          setInterval(() => {
            if (!slide.classList.contains("is-active")) return;
            sub = (sub + 1) % imgs.length;
            const im = imgs[sub];
            if (imgEl && im) {
              imgEl.src = asset(im.src);
              imgEl.alt = im.alt || sp.commonName;
            }
          }, 4500)
        );
      });

      goTo(carouselSpecies.findIndex((s) => s.slug === dailySlug) >= 0 ? carouselSpecies.findIndex((s) => s.slug === dailySlug) : 0);
      resumeAutoplay();
      startDailyPhotoSlideshow();
      document.dispatchEvent(new CustomEvent("site:content-rendered"));
    })
    .catch(console.error);
})();