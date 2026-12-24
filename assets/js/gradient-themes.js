(function () {
  const GRADIENT_PALETTE = [
    {
      id: "colored-forest",
      mode: "colored",
      style:
        "--pkg-grad-base:#0f261e;--pkg-grad-mid:#1c4a3a;--pkg-grad-deep:#0a1a14;--pkg-grad-glow:rgba(196,149,42,0.38);--pkg-grad-glow-2:rgba(72,168,130,0.2);--pkg-grad-accent:#e4b84a",
    },
    {
      id: "colored-teal",
      mode: "colored",
      style:
        "--pkg-grad-base:#0c2224;--pkg-grad-mid:#1a4d52;--pkg-grad-deep:#081618;--pkg-grad-glow:rgba(80,210,195,0.32);--pkg-grad-glow-2:rgba(40,120,110,0.18);--pkg-grad-accent:#7edfd0",
    },
    {
      id: "colored-indigo",
      mode: "colored",
      style:
        "--pkg-grad-base:#121828;--pkg-grad-mid:#283868;--pkg-grad-deep:#0a0e18;--pkg-grad-glow:rgba(120,150,230,0.35);--pkg-grad-glow-2:rgba(60,80,140,0.2);--pkg-grad-accent:#a8c0f0",
    },
    {
      id: "colored-plum",
      mode: "colored",
      style:
        "--pkg-grad-base:#1a1020;--pkg-grad-mid:#402858;--pkg-grad-deep:#100818;--pkg-grad-glow:rgba(200,120,200,0.28);--pkg-grad-glow-2:rgba(100,60,120,0.18);--pkg-grad-accent:#d8a8e0",
    },
    {
      id: "colored-mint",
      mode: "colored",
      style:
        "--pkg-grad-base:#0e2220;--pkg-grad-mid:#1e5048;--pkg-grad-deep:#081210;--pkg-grad-glow:rgba(100,220,170,0.3);--pkg-grad-glow-2:rgba(50,140,110,0.16);--pkg-grad-accent:#98e8c8",
    },
    {
      id: "colored-crimson",
      mode: "colored",
      style:
        "--pkg-grad-base:#200e14;--pkg-grad-mid:#582030;--pkg-grad-deep:#100608;--pkg-grad-glow:rgba(230,100,120,0.3);--pkg-grad-glow-2:rgba(140,50,70,0.18);--pkg-grad-accent:#f0a0b0",
    },
    {
      id: "colored-azure",
      mode: "colored",
      style:
        "--pkg-grad-base:#0a1628;--pkg-grad-mid:#1e4a78;--pkg-grad-deep:#061018;--pkg-grad-glow:rgba(90,180,255,0.38);--pkg-grad-glow-2:rgba(40,90,160,0.22);--pkg-grad-accent:#90d0ff",
    },
    {
      id: "colored-canopy",
      mode: "colored",
      style:
        "--pkg-grad-base:#142018;--pkg-grad-mid:#2d5a30;--pkg-grad-deep:#0a140c;--pkg-grad-glow:rgba(120,200,100,0.35);--pkg-grad-glow-2:rgba(50,100,45,0.2);--pkg-grad-accent:#b8e878",
    },
    {
      id: "colored-heather",
      mode: "colored",
      style:
        "--pkg-grad-base:#1c1428;--pkg-grad-mid:#4a3868;--pkg-grad-deep:#100a18;--pkg-grad-glow:rgba(180,140,220,0.32);--pkg-grad-glow-2:rgba(90,60,120,0.18);--pkg-grad-accent:#d4b8f0",
    },
    {
      id: "colored-copper",
      mode: "colored",
      style:
        "--pkg-grad-base:#281408;--pkg-grad-mid:#6b4020;--pkg-grad-deep:#140804;--pkg-grad-glow:rgba(255,190,90,0.42);--pkg-grad-glow-2:rgba(180,100,30,0.22);--pkg-grad-accent:#ffd080",
    },
    {
      id: "colored-lagoon",
      mode: "colored",
      style:
        "--pkg-grad-base:#082228;--pkg-grad-mid:#155868;--pkg-grad-deep:#041014;--pkg-grad-glow:rgba(60,210,230,0.34);--pkg-grad-glow-2:rgba(30,120,140,0.2);--pkg-grad-accent:#7ee8f8",
    },
    {
      id: "colored-violet",
      mode: "colored",
      style:
        "--pkg-grad-base:#18082a;--pkg-grad-mid:#442070;--pkg-grad-deep:#0c0418;--pkg-grad-glow:rgba(160,100,240,0.34);--pkg-grad-glow-2:rgba(80,40,140,0.2);--pkg-grad-accent:#c8a0ff",
    },
  ];

  function hashSlug(slug) {
    let h = 2166136261;
    const s = String(slug || "site");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mixHash(h) {
    let x = h >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    return x;
  }

  /** kind: package | destination | hub */
  function paletteForKey(key, kind = "package") {
    const raw = hashSlug(key);
    const h = mixHash(raw);
    const bias = kind === "destination" ? 5 : kind === "hub" ? 0 : 1;
    const idx = (h + bias) % GRADIENT_PALETTE.length;
    const palette = GRADIENT_PALETTE[idx];
    return { ...palette, index: idx };
  }

  function modeClass() {
    return "pkg-grad-hero--colored";
  }

  function renderHeroMarkup(palette, opts = {}) {
    const root = opts.rootTag || "section";
    const size = opts.size || "detail";
    const titleTag = size === "detail" ? "h1" : "h2";
    const titleClass =
      size === "detail"
        ? "pkg-grad-hero__title pkg-grad-hero__title--detail"
        : size === "hub"
          ? "pkg-grad-hero__title pkg-grad-hero__title--hub"
          : "pkg-grad-hero__title pkg-grad-hero__title--card";
    const sectionClass = [
      "pkg-grad-hero",
      "dest-hero-band",
      modeClass(palette),
      `pkg-grad-hero--${size}`,
      opts.extraClass || "",
    ]
      .filter(Boolean)
      .join(" ");
    const aria = opts.ariaLabel
      ? ` aria-label="${String(opts.ariaLabel).replace(/"/g, "&quot;")}"`
      : "";
    const gradAttr = palette.id ? ` data-gradient-theme="${palette.id}"` : "";

    return `<${root} class="${sectionClass}" style="${palette.style}"${gradAttr}${aria}>
      <div class="pkg-grad-hero__bg" aria-hidden="true"></div>
      <div class="pkg-grad-hero__wave" aria-hidden="true"></div>
      <div class="pkg-grad-hero__mesh" aria-hidden="true"></div>
      <div class="${size === "detail" ? "container " : ""}pkg-grad-hero__inner">
        ${opts.innerHtml || ""}
        ${opts.eyebrow ? `<p class="pkg-grad-hero__eyebrow reveal" data-reveal>${opts.eyebrow}</p>` : ""}
        <${titleTag} class="${titleClass} reveal" data-reveal>${opts.title}</${titleTag}>
        ${opts.afterTitleHtml || ""}
        ${opts.subtitle ? `<p class="pkg-grad-hero__sub reveal" data-reveal>${opts.subtitle}</p>` : ""}
      </div>
    </${root}>`;
  }

  function gradientLayersHtml() {
    return `<div class="pkg-grad-hero__bg" aria-hidden="true"></div>
      <div class="pkg-grad-hero__wave" aria-hidden="true"></div>
      <div class="pkg-grad-hero__mesh" aria-hidden="true"></div>`;
  }

  function renderCardGradient(palette, { eyebrow = "", title = "" } = {}) {
    return `<div class="pkg-grad-hero ${modeClass(palette)} pkg-grad-hero--card" style="${palette.style}"${palette.id ? ` data-gradient-theme="${palette.id}"` : ""}>
      ${gradientLayersHtml()}
      <div class="pkg-grad-hero__inner">
        ${eyebrow ? `<p class="pkg-grad-hero__eyebrow">${eyebrow}</p>` : ""}
        ${title ? `<p class="pkg-grad-hero__title pkg-grad-hero__title--card">${title}</p>` : ""}
      </div>
    </div>`;
  }

  window.EndemicGradients = {
    paletteForKey,
    paletteForSlug: paletteForKey,
    renderHeroMarkup,
    renderCardGradient,
    GRADIENT_PALETTE,
  };
})();