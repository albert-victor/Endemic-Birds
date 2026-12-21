(function () {
  const prefix = "../../";
  const asset = (p) => prefix + String(p).replace(/^\//, "");

  const categoryLabels = {
    birding: "Birding journey",
    wildlife: "Wildlife safari",
    combined: "Birding + wildlife",
  };

  /** Many distinct palettes – each package gets one (stable by slug). mode: light | colored */
  const GRADIENT_PALETTE = [
    {
      id: "light-sage",
      mode: "light",
      label: "Light · sage mist",
      style:
        "--pkg-grad-base:#faf8f2;--pkg-grad-mid:#eef3e8;--pkg-grad-deep:#dce8d0;--pkg-grad-glow:rgba(140,185,110,0.42);--pkg-grad-glow-2:rgba(28,74,58,0.06);--pkg-grad-wave:rgba(60,110,80,0.12);--pkg-grad-accent:#1c4a3a;--pkg-grad-ink:#0f261e;--pkg-grad-btn:#1c4a3a",
    },
    {
      id: "light-sand",
      mode: "light",
      label: "Light · warm sand",
      style:
        "--pkg-grad-base:#fbf7f0;--pkg-grad-mid:#f3ebe0;--pkg-grad-deep:#e8dcc8;--pkg-grad-glow:rgba(210,175,120,0.35);--pkg-grad-glow-2:rgba(120,90,50,0.05);--pkg-grad-wave:rgba(160,120,70,0.1);--pkg-grad-accent:#5c4210;--pkg-grad-ink:#2a2318;--pkg-grad-btn:#3d5340",
    },
    {
      id: "light-sky",
      mode: "light",
      label: "Light · cool dawn",
      style:
        "--pkg-grad-base:#f6f9fc;--pkg-grad-mid:#e8f0f4;--pkg-grad-deep:#d4e4ec;--pkg-grad-glow:rgba(120,170,210,0.38);--pkg-grad-glow-2:rgba(40,80,110,0.06);--pkg-grad-wave:rgba(70,120,150,0.1);--pkg-grad-accent:#2a4a5c;--pkg-grad-ink:#142028;--pkg-grad-btn:#2a4a5c",
    },
    {
      id: "colored-forest",
      mode: "colored",
      label: "Colored · forest gold",
      style:
        "--pkg-grad-base:#0f261e;--pkg-grad-mid:#1c4a3a;--pkg-grad-deep:#0a1a14;--pkg-grad-glow:rgba(196,149,42,0.38);--pkg-grad-glow-2:rgba(72,168,130,0.2);--pkg-grad-accent:#e4b84a",
    },
    {
      id: "colored-teal",
      mode: "colored",
      label: "Colored · rift teal",
      style:
        "--pkg-grad-base:#0c2224;--pkg-grad-mid:#1a4d52;--pkg-grad-deep:#081618;--pkg-grad-glow:rgba(80,210,195,0.32);--pkg-grad-glow-2:rgba(40,120,110,0.18);--pkg-grad-accent:#7edfd0",
    },
    {
      id: "colored-amber",
      mode: "colored",
      label: "Colored · sunset amber",
      style:
        "--pkg-grad-base:#2a1810;--pkg-grad-mid:#6b3a22;--pkg-grad-deep:#180c08;--pkg-grad-glow:rgba(240,170,80,0.4);--pkg-grad-glow-2:rgba(180,90,40,0.22);--pkg-grad-accent:#f0c878",
    },
    {
      id: "colored-indigo",
      mode: "colored",
      label: "Colored · lake indigo",
      style:
        "--pkg-grad-base:#121828;--pkg-grad-mid:#283868;--pkg-grad-deep:#0a0e18;--pkg-grad-glow:rgba(120,150,230,0.35);--pkg-grad-glow-2:rgba(60,80,140,0.2);--pkg-grad-accent:#a8c0f0",
    },
    {
      id: "colored-plum",
      mode: "colored",
      label: "Colored · highland plum",
      style:
        "--pkg-grad-base:#1a1020;--pkg-grad-mid:#402858;--pkg-grad-deep:#100818;--pkg-grad-glow:rgba(200,120,200,0.28);--pkg-grad-glow-2:rgba(100,60,120,0.18);--pkg-grad-accent:#d8a8e0",
    },
    {
      id: "colored-rust",
      mode: "colored",
      label: "Colored · rust savanna",
      style:
        "--pkg-grad-base:#241610;--pkg-grad-mid:#5c3828;--pkg-grad-deep:#140a08;--pkg-grad-glow:rgba(220,140,90,0.34);--pkg-grad-glow-2:rgba(120,70,45,0.2);--pkg-grad-accent:#e8b090",
    },
    {
      id: "colored-mint",
      mode: "colored",
      label: "Colored · coastal mint",
      style:
        "--pkg-grad-base:#0e2220;--pkg-grad-mid:#1e5048;--pkg-grad-deep:#081210;--pkg-grad-glow:rgba(100,220,170,0.3);--pkg-grad-glow-2:rgba(50,140,110,0.16);--pkg-grad-accent:#98e8c8",
    },
    {
      id: "light-blush",
      mode: "light",
      label: "Light · blush paper",
      style:
        "--pkg-grad-base:#fdf8f6;--pkg-grad-mid:#f5ebe6;--pkg-grad-deep:#ead8d0;--pkg-grad-glow:rgba(220,160,140,0.28);--pkg-grad-glow-2:rgba(100,60,50,0.04);--pkg-grad-wave:rgba(140,90,80,0.08);--pkg-grad-accent:#5c3028;--pkg-grad-ink:#281818;--pkg-grad-btn:#4a3838",
    },
    {
      id: "colored-crimson",
      mode: "colored",
      label: "Colored · crater dusk",
      style:
        "--pkg-grad-base:#200e14;--pkg-grad-mid:#582030;--pkg-grad-deep:#100608;--pkg-grad-glow:rgba(230,100,120,0.3);--pkg-grad-glow-2:rgba(140,50,70,0.18);--pkg-grad-accent:#f0a0b0",
    },
  ];

  const SHOWCASE = [
    { slug: "15-days-tanzania-birding-tour", paletteIndex: 0 },
    { slug: "10-day-birdwatching-northern", paletteIndex: 3 },
    { slug: "9-days-wildlife-safari-zanzibar", paletteIndex: 5 },
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shortTitle(title) {
    return String(title || "")
      .replace(/^\d+\s+Days?\s+/i, "")
      .replace(/^\d+-Day\s+/i, "");
  }

  function hashSlug(slug) {
    let h = 0;
    const s = String(slug);
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function paletteForPackage(p, overrideIndex) {
    const idx =
      typeof overrideIndex === "number"
        ? overrideIndex % GRADIENT_PALETTE.length
        : hashSlug(p.slug) % GRADIENT_PALETTE.length;
    return { ...GRADIENT_PALETTE[idx], index: idx };
  }

  function comfortLabel(p, meta) {
    const c = meta?.comfort;
    if (c) return c.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
    return "Enquire";
  }

  function cardTags(p) {
    const tags = [categoryLabels[p.category] || p.category];
    if (p.circuits?.length) tags.push(...p.circuits.slice(0, 2));
    if (p.featured) tags.push("Featured");
    tags.push("Max 6 guests");
    return tags.slice(0, 5);
  }

  function renderGradHero(p, palette, { compact = false, showBtn = false } = {}) {
    const modeClass = palette.mode === "light" ? "pkg-grad-hero--light" : "pkg-grad-hero--colored";
    const eyebrow = `${p.durationDays} days · ${categoryLabels[p.category] || p.category}`;
    const btn = showBtn
      ? `<span class="pkg-grad-hero__btn">View itinerary <span aria-hidden="true">→</span></span>`
      : "";
    const paletteKey = compact
      ? ""
      : `<span class="pkg-grad-hero__sub pkg-dest-palette-key">${escapeHtml(palette.label)}</span>`;

    return `<section class="pkg-grad-hero ${modeClass}" style="${palette.style}" aria-label="${escapeHtml(shortTitle(p.title))}">
      <div class="pkg-grad-hero__bg" aria-hidden="true"></div>
      <div class="pkg-grad-hero__wave" aria-hidden="true"></div>
      <div class="pkg-grad-hero__mesh" aria-hidden="true"></div>
      <div class="pkg-grad-hero__inner">
        <p class="pkg-grad-hero__eyebrow">${escapeHtml(eyebrow)}</p>
        <h2 class="pkg-grad-hero__title">${escapeHtml(shortTitle(p.title))}</h2>
        ${paletteKey}
        ${btn}
      </div>
    </section>`;
  }

  function renderJourney(p, meta, paletteOverride) {
    const palette = paletteForPackage(p, paletteOverride);
    const href = asset(`packages/${p.slug}/`);
    const tags = cardTags(p);
    const interest = meta?.safariInterest
      ? meta.safariInterest.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
      : categoryLabels[p.category] || "Safari";
    const circuits = (p.circuits || []).join(" · ") || p.circuit || "Tanzania";
    const summary = String(p.summary || "").trim();

    return `<a class="pkg-dest-journey" href="${href}">
      <div class="pkg-dest-journey__hero">${renderGradHero(p, palette, { compact: true })}</div>
      <div class="pkg-dest-journey__body">
        <dl class="pkg-dest-meta">
          <div><dt>Gradient</dt><dd>${escapeHtml(palette.label)}</dd></div>
          <div><dt>Duration</dt><dd>${p.durationDays} days</dd></div>
          <div><dt>Circuits</dt><dd>${escapeHtml(circuits)}</dd></div>
          <div><dt>Comfort</dt><dd>${escapeHtml(comfortLabel(p, meta))}</dd></div>
        </dl>
        <p class="pkg-dest-summary">${escapeHtml(summary || "Specialist-led route – enquire for a day-by-day proposal.")}</p>
        <div class="pkg-dest-tags" aria-label="Tags">${tags
          .map((t) => `<span class="pkg-dest-tag">${escapeHtml(t)}</span>`)
          .join("")}</div>
        <span class="pkg-dest-cta">View itinerary <span aria-hidden="true">→</span></span>
      </div>
    </a>`;
  }

  function renderShowcaseCard(p, palette) {
    const href = asset(`packages/${p.slug}/`);
    return `<a class="pkg-dest-showcase-card" href="${href}">
      ${renderGradHero(p, palette, { showBtn: true })}
      <p class="pkg-dest-showcase-card__cap"><strong>${escapeHtml(palette.label)}</strong> – ${escapeHtml(shortTitle(p.title))}</p>
    </a>`;
  }

  const list = document.querySelector("[data-pkg-dest-list]");
  const showcase = document.querySelector("[data-pkg-dest-showcase]");
  const errEl = document.querySelector("[data-pkg-dest-error]");
  const hub = document.querySelector("[data-pkg-dest-hub]");

  Promise.all([
    fetch(asset("content/packages.json")).then((r) => {
      if (!r.ok) throw new Error("packages.json");
      return r.json();
    }),
    fetch(asset("content/package-meta.json"))
      .then((r) => (r.ok ? r.json() : { packages: {} }))
      .catch(() => ({ packages: {} })),
  ])
    .then(([packages, metaDoc]) => {
      const metaBySlug = metaDoc.packages || {};
      const bySlug = Object.fromEntries(packages.map((p) => [p.slug, p]));

      if (hub) {
        const hubPalette = GRADIENT_PALETTE[0];
        hub.className = `pkg-grad-hero pkg-grad-hero--${hubPalette.mode} pkg-dest-demo-hub`;
        hub.setAttribute("style", hubPalette.style);
        hub.innerHTML = `
      <div class="pkg-grad-hero__bg" aria-hidden="true"></div>
      <div class="pkg-grad-hero__wave" aria-hidden="true"></div>
      <div class="pkg-grad-hero__mesh" aria-hidden="true"></div>
      <div class="container pkg-grad-hero__inner">
        <p class="pkg-grad-hero__eyebrow">All journeys</p>
        <h1 class="pkg-grad-hero__title">Safari &amp; birding packages</h1>
        <p class="pkg-grad-hero__sub pkg-grad-hero__lead">Kila package gradient yake – light au colored, rangi nyingi tofauti.</p>
      </div>`;
      }

      if (showcase) {
        const cards = SHOWCASE.map(({ slug, paletteIndex }) => {
          const p = bySlug[slug];
          if (!p) return "";
          return renderShowcaseCard(p, paletteForPackage(p, paletteIndex));
        }).join("");
        showcase.innerHTML = cards;
      }

      const pool = packages
        .filter((p) => p.verified !== false)
        .sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          return a.durationDays - b.durationDays;
        })
        .slice(0, 12);

      list.innerHTML = pool.map((p) => renderJourney(p, metaBySlug[p.slug])).join("");
      list.removeAttribute("aria-busy");
    })
    .catch((e) => {
      if (list) list.innerHTML = "";
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = `Could not load packages: ${e.message}`;
      }
    });
})();