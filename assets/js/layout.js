(function endemicScrollNav() {
  if (window.__endemicScrollNav) return;
  window.__endemicScrollNav = true;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const SCROLL_KEY = "endemic-scroll:";
  function scrollInstant(top) {
    const root = document.documentElement;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, Math.max(0, top));
    requestAnimationFrame(() => {
      root.style.scrollBehavior = "";
    });
  }
  function scrollTopInstant() {
    scrollInstant(0);
  }
  function scrollToHash() {
    const raw = location.hash;
    if (!raw || raw.length < 2) return false;
    let id = raw.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch (_) {}
    const el = document.getElementById(id);
    if (!el) return false;
    const header = document.querySelector("[data-header]");
    const offset = (header?.offsetHeight || 72) + 12;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    scrollInstant(top);
    return true;
  }
  window.endemicScrollToHash = scrollToHash;
  if (!location.hash) scrollTopInstant();

  let userScrolled = false;
  const noteUserScroll = () => {
    userScrolled = true;
  };
  window.addEventListener("wheel", noteUserScroll, { passive: true, once: true });
  window.addEventListener("touchmove", noteUserScroll, { passive: true, once: true });
  window.addEventListener(
    "keydown",
    (e) => {
      if (["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End", " "].includes(e.key)) noteUserScroll();
    },
    { once: true }
  );

  document.addEventListener(
    "click",
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self")) return;
      const raw = a.getAttribute("href") || "";
      if (!/index\.html([?#]|$)/i.test(raw) || /^(https?:|mailto:|tel:)/i.test(raw)) return;
      let next;
      try {
        next = new URL(raw, location.href);
      } catch (_) {
        return;
      }
      if (next.origin !== location.origin) return;
      next.pathname = next.pathname.replace(/index\.html$/i, "");
      if (!next.pathname.endsWith("/")) next.pathname += "/";
      e.preventDefault();
      location.assign(next.pathname + next.search + next.hash);
    },
    true
  );
  window.addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem(SCROLL_KEY + location.href, String(window.scrollY));
    } catch (_) {}
  });
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) {
      if (!location.hash) scrollTopInstant();
      return;
    }
    try {
      const y = parseInt(sessionStorage.getItem(SCROLL_KEY + location.href) || "", 10);
      if (!Number.isNaN(y) && y > 0) {
        requestAnimationFrame(() => scrollInstant(y));
      }
    } catch (_) {}
  });
  document.addEventListener(
    "site:content-rendered",
    () => {
      if (location.hash) scrollToHash();
    },
    { passive: true }
  );
})();

(function () {
  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => {
    if (p.startsWith("http")) return p;
    let url = prefix + p.replace(/^\//, "");
    if (/index\.html([?#]|$)/i.test(url)) {
      url = url.replace(/index\.html(?=$|[?#])/i, "");
      if (!url) url = "./";
    }
    return url;
  };

  (function ensureFieldMotionAssets() {
    if (window.__endemicFieldMotionAssets) return;
    window.__endemicFieldMotionAssets = true;
    if (!document.querySelector('link[href*="home-field-motion.css"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = asset("assets/css/home-field-motion.css");
      document.head.appendChild(link);
    }
    if (!document.querySelector('script[src*="home-field-motion.js"]')) {
      const script = document.createElement("script");
      script.src = asset("assets/js/home-field-motion.js");
      script.defer = true;
      const motion = document.querySelector('script[src*="motion.js"]');
      if (motion?.parentNode) {
        motion.parentNode.insertBefore(script, motion);
      } else {
        document.body.appendChild(script);
      }
    }
  })();

  function rootMediaUrl(path) {
    const raw = String(path || "").replace(/^\//, "");
    if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
    const stripped = raw.replace(/^(\.\.\/)+/, "");
    if (stripped.startsWith("assets/") || stripped.startsWith("endemics/") || stripped.startsWith("destinations/")) {
      return `/${stripped.split("/").map(encodeURIComponent).join("/")}`;
    }
    return asset(raw);
  }

  const DEFAULT_MEDIA = {
    brandLogo: "assets/images/from-live-site/brand/bird-logo.png",
    brandLogoLight: "assets/images/from-live-site/brand/endemic-birds-logo-light.png",
    footerBackground: "assets/images/main images/_MG_6189.JPG",
  };

  let cleanDepth = document.querySelector('link[href*="clean-depth.css"]');
  if (!cleanDepth) {
    cleanDepth = document.createElement("link");
    cleanDepth.rel = "stylesheet";
    cleanDepth.href = asset("assets/css/clean-depth.css");
    document.head.appendChild(cleanDepth);
  } else {
    document.head.appendChild(cleanDepth);
  }

  if (!document.querySelector('link[href*="site-enhancements.css"]')) {
    const enh = document.createElement("link");
    enh.rel = "stylesheet";
    enh.href = asset("assets/css/site-enhancements.css");
    document.head.appendChild(enh);
  }

  if (!document.querySelector('link[href*="preview-luxury/fonts.css"]')) {
    const playfairDm = document.createElement("link");
    playfairDm.rel = "stylesheet";
    playfairDm.href = asset("preview-luxury/fonts.css");
    document.head.appendChild(playfairDm);
  }

  if (!document.querySelector('link[href*="futura-pt.css"]')) {
    const futura = document.createElement("link");
    futura.rel = "stylesheet";
    futura.href = asset("preview-luxury/fonts/futura-pt.css");
    document.head.appendChild(futura);
  }

  if (!document.querySelector('link[href*="typography-site.css"]')) {
    const typo = document.createElement("link");
    typo.rel = "stylesheet";
    typo.href = asset("assets/css/typography-site.css");
    document.head.appendChild(typo);
  }

  if (!document.querySelector('link[href*="fonts.googleapis.com/css2?family=Marck')) {
    const marck = document.createElement("link");
    marck.rel = "stylesheet";
    marck.href =
      "https://fonts.googleapis.com/css2?family=Marck+Script&family=Outfit:wght@700;800&display=swap";
    document.head.appendChild(marck);
  }

  if (!document.querySelector('link[href*="family=Outfit"]')) {
    const outfit = document.createElement("link");
    outfit.rel = "stylesheet";
    outfit.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@700;800&display=swap";
    document.head.appendChild(outfit);
  }

  if (!document.querySelector('link[href*="brand-display-v3.css"]')) {
    const brandV3 = document.createElement("link");
    brandV3.rel = "stylesheet";
    brandV3.href = asset("assets/css/brand-display-v3.css");
    document.head.appendChild(brandV3);
  }

  if (!document.querySelector('link[href*="font-awesome"]')) {
    const fa = document.createElement("link");
    fa.rel = "stylesheet";
    fa.href = "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css";
    fa.crossOrigin = "anonymous";
    document.head.appendChild(fa);
  }

  if (!document.querySelector('link[href*="pattern-accent.css"]')) {
    const pat = document.createElement("link");
    pat.rel = "stylesheet";
    pat.href = asset("assets/css/pattern-accent.css");
    document.head.appendChild(pat);
  }

  if (!document.querySelector('link[href*="placehold-page.css"]')) {
    const ph = document.createElement("link");
    ph.rel = "stylesheet";
    ph.href = asset("assets/css/placehold-page.css");
    document.head.appendChild(ph);
  }

  if (!document.querySelector('link[href*="nav-drawer-rail.css"]')) {
    const railNav = document.createElement("link");
    railNav.rel = "stylesheet";
    railNav.href = asset("assets/css/nav-drawer-rail.css");
    document.head.appendChild(railNav);
  }

  if (!document.querySelector('link[href*="media-clarity.css"]')) {
    const mediaClarity = document.createElement("link");
    mediaClarity.rel = "stylesheet";
    mediaClarity.href = asset("assets/css/media-clarity.css");
    document.head.appendChild(mediaClarity);
  }

  const destinationHubLinks = [
    {
      href: "destinations/birding/index.html",
      label: "Birding destinations",
      desc: "Forests, miombo & endemics – Tanzania birding circuits",
      image: "assets/images/home/hero/slide-hero-01.jpg",
      imagePosition: "52% 38%",
    },
    {
      href: "wildlife/index.html#destinations",
      label: "Wildlife destinations",
      desc: "Iconic parks & conservation areas on tailor-made safaris",
      image: "destinations/serengeti-national-park/serengetiwild-main.jpg",
      imagePosition: "50% 42%",
    },
  ];

  const wildlifeActivities = [
    { href: "wildlife/activities/great-migration-plains/index.html", label: "Great Migration" },
    { href: "wildlife/activities/ngorongoro-northern-icons/index.html", label: "Northern Icons" },
    { href: "wildlife/activities/chimps-lake-forests/index.html", label: "Chimps & Lakes" },
    { href: "wildlife/activities/southern-western-wilderness/index.html", label: "Southern Wilderness" },
    { href: "wildlife/activities/bush-beach-luxury/index.html", label: "Bush & Beach" },
    { href: "wildlife/index.html#activities", label: "All activities" },
  ];

  const drawerUtilLinks = [
    { href: "plan-your-trip/index.html", label: "Enquire" },
    { href: "packages/index.html", label: "Packages" },
    { href: "birding/special-birds/index.html", label: "Special birds" },
    { href: "combined/index.html", label: "Birding + wildlife" },
    { href: "about/index.html#contact", label: "Contact" },
    { href: "about/policies/index.html", label: "Policies" },
  ];

  function drawerIndex(n) {
    return `<span class="nav-drawer-index" aria-hidden="true">${String(n).padStart(2, "0")}</span>`;
  }

  function drawerLinkTile(label, index) {
    return `${drawerIndex(index)}<span class="nav-drawer-tile-label">${label}</span>`;
  }

  function drawerAccordionBtn(label, index) {
    return `${drawerIndex(index)}<span class="nav-drawer-tile-label">${label}</span><span class="nav-drawer-chevron" aria-hidden="true"></span>`;
  }

  const navItems = [
    { href: "index.html", label: "Home", id: "home" },
    { href: "birding/index.html", label: "Birding", id: "birding" },
    {
      label: "Destinations",
      id: "destinations",
      dropdown: destinationHubLinks,
    },
    { href: "accommodations/index.html", label: "Accommodation", id: "accommodations" },
    {
      label: "Wildlife",
      id: "wildlife",
      mega: true,
      columns: [{ title: "Experiences", links: wildlifeActivities }],
      megaCta: { href: "wildlife/index.html", label: "View wildlife safaris →" },
    },
    {
      label: "About",
      id: "about",
      groups: [
        {
          title: "The company",
          links: [
            {
              href: "about/index.html",
              label: "About Us",
              desc: "Southern Tanzania birding, from Iringa",
            },
            {
              href: "about/why-choose-us/index.html",
              label: "Why Choose Us",
              desc: "Private guiding and how a trip is run",
            },
            {
              href: "about/team/index.html",
              label: "Our Team",
              desc: "Who is in the field with you",
            },
          ],
        },
        {
          title: "Field & planning",
          links: [
            {
              href: "about/tour-training/index.html",
              label: "Tour Training",
              desc: "Familiarisation for guides and operators",
            },
            {
              href: "about/trip-reports/index.html",
              label: "Trip Reports",
              desc: "Field notes when routes are published",
            },
            {
              href: "about/trip-considerations/index.html",
              label: "Trip Considerations",
              desc: "Pace, climate, lodging and what to expect",
            },
          ],
        },
        {
          title: "Stories & media",
          links: [
            {
              href: "about/gallery/index.html",
              label: "Gallery",
              desc: "Habitat and wildlife moments from our routes",
            },
            {
              href: "about/photographers/index.html",
              label: "Photographers",
              desc: "Thanks to contributors on our routes",
            },
            {
              href: "about/tour-calendar/index.html",
              label: "Tour Calendar",
              desc: "Seasonal habitat notes and departures",
            },
          ],
        },
        {
          title: "Working with us",
          links: [
            {
              href: "about/partners/index.html",
              label: "Our Partners",
              desc: "Ground support for overseas operators",
            },
            {
              href: "about/travel-insurance/index.html",
              label: "Travel Insurance",
              desc: "Cancellation, medical evacuation and cover before you fly",
            },
            {
              href: "about/policies/index.html",
              label: "Terms & Policies",
              desc: "Privacy, booking terms and policies",
            },
          ],
        },
      ],
      secondary: [
        {
          href: "about/leons-mlawila/index.html",
          label: "Leons J. Mlawila",
          desc: "Lead guide and tour operator",
        },
      ],
    },
  ];

  function isActive(item) {
    const current = document.body.dataset.nav || "";
    return item.id && current === item.id;
  }

  function navHref(href) {
    if (!href) return "";
    if (href.startsWith("http") || href.startsWith("#")) return href;
    return asset(href.replace(/^\//, ""));
  }

  function renderNavLink(item) {
    const active = isActive(item) ? ' aria-current="page"' : "";
    const href = item.href?.startsWith("http") ? item.href : navHref(String(item.href || "").replace(/^(\.\.\/)+/, ""));
    return `<a class="nav-rail-link nav-link-animated" href="${href}"${active}>${item.label}</a>`;
  }

  function renderMegaColumn(col) {
    const links = col.links
      .map((l) => `<li><a href="${asset(l.href)}">${l.label}</a></li>`)
      .join("");
    return `<div class="nav-mega-col"><h3>${col.title}</h3><ul>${links}</ul></div>`;
  }

  function renderAboutLink(link) {
    return `<a class="nav-about-link" href="${asset(link.href)}">
      <span class="nav-about-link-title">${link.label}</span>
      ${link.desc ? `<span class="nav-about-link-desc">${link.desc}</span>` : ""}
    </a>`;
  }

  function renderAboutPanel(item) {
    const groups = item.groups
      .map((group) => {
        const links = group.links.map((link) => `<li>${renderAboutLink(link)}</li>`).join("");
        return `<div class="nav-about-group"><h3>${group.title}</h3><ul>${links}</ul></div>`;
      })
      .join("");
    const secondary = item.secondary || [];
    const footer =
      secondary.length > 0
        ? `<div class="nav-about-footer"><ul class="nav-about-footer-list">${secondary
            .map((link) => `<li>${renderAboutLink(link)}</li>`)
            .join("")}</ul></div>`
        : "";
    return `<div class="nav-about-panel-body"><div class="nav-about-strip">${groups}</div>${footer}</div>`;
  }

  function renderDrawerAbout(item, index) {
    const subs = item.groups
      .map((group) => {
        const links = group.links
          .map(
            (link) =>
              `<li><a href="${asset(link.href)}"><span class="nav-drawer-sub-title">${link.label}</span>${link.desc ? `<span class="nav-drawer-sub-desc">${link.desc}</span>` : ""}</a></li>`
          )
          .join("");
        return `<li class="nav-drawer-kicker">${group.title}</li>${links}`;
      })
      .join("");
    const secondary = (item.secondary || [])
      .map((link) => {
        const href = asset(link.href);
        let tone = "";
        if (/leons-mlawila/i.test(link.href)) tone = " nav-drawer-sub-cta--leon";
        else if (/tour-calendar/i.test(link.href)) tone = " nav-drawer-sub-cta--calendar";
        return `<li><a class="nav-drawer-sub-cta${tone}" href="${href}"><span class="nav-drawer-sub-title">${link.label}</span>${link.desc ? `<span class="nav-drawer-sub-desc">${link.desc}</span>` : ""}</a></li>`;
      })
      .join("");
    return `<li class="nav-drawer-group">
      <button type="button" class="nav-drawer-accordion nav-drawer-tile" aria-expanded="false" aria-controls="nav-drawer-about" data-drawer-accordion>${drawerAccordionBtn(item.label, index)}</button>
      <ul class="nav-drawer-sub" id="nav-drawer-about">${subs}${secondary}</ul>
    </li>`;
  }

  function buildNav(logos, site = {}) {
    const logoOnLight = logos.onLight || DEFAULT_MEDIA.brandLogo;
    const logoOnDark = logos.onDark || DEFAULT_MEDIA.brandLogoLight;
    const drawerMotto = site.tagline || "Specialist birding safaris across Tanzania and East Africa";
    const drawerSocialHtml = buildFooterSocial(site);
    const links = navItems
      .map((item) => {
        if (item.groups) {
          const activeParent = item.id === document.body.dataset.nav ? " is-active" : "";
          return `<li class="nav-item has-dropdown has-mega nav-about${activeParent}">
            <button type="button" class="nav-dropdown-trigger nav-rail-link nav-link-animated" aria-expanded="false" aria-haspopup="true" aria-controls="nav-about-menu">
              <span>${item.label}</span>
              <svg class="nav-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
            </button>
            <div class="nav-dropdown nav-mega nav-about-panel" id="nav-about-menu">${renderAboutPanel(item)}</div>
          </li>`;
        }
        if (item.dropdown) {
          const menuLinks = item.dropdown
            .map((l) => {
              const thumbPos = l.imagePosition ? ` style="object-position:${l.imagePosition}"` : "";
              const thumb = l.image
                ? `<span class="nav-hub-thumb"><img src="${asset(l.image)}" alt="" width="96" height="120" loading="lazy" decoding="async"${thumbPos} /></span>`
                : "";
              return `<li><a class="nav-hub-link" href="${asset(l.href)}" role="menuitem">
                  ${thumb}
                  <span class="nav-hub-text">
                    <span class="nav-hub-link-title">${l.label}</span>
                    ${l.desc ? `<span class="nav-hub-link-desc">${l.desc}</span>` : ""}
                  </span>
                  <span class="nav-hub-arrow nav-hub-arrow--fa" aria-hidden="true"><i class="fa-solid fa-arrow-right"></i></span>
                </a></li>`;
            })
            .join("");
          const activeParent = item.id === document.body.dataset.nav ? " is-active" : "";
          return `<li class="nav-item has-dropdown nav-dest-hub${activeParent}">
            <button type="button" class="nav-dropdown-trigger nav-rail-link nav-link-animated" aria-expanded="false" aria-haspopup="true">
              <span>${item.label}</span>
              <svg class="nav-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
            </button>
            <div class="nav-dropdown nav-dropdown--hub" role="menu"><ul>${menuLinks}</ul></div>
          </li>`;
        }
        if (item.mega) {
          const cols = item.columns.map(renderMegaColumn).join("");
          const cta = item.megaCta
            ? `<a class="nav-mega-cta" href="${asset(item.megaCta.href)}">${item.megaCta.label}</a>`
            : "";
          const megaClass = item.id === "wildlife" ? " nav-wildlife-mega" : "";
          const activeParent = item.id === document.body.dataset.nav ? " is-active" : "";
          return `<li class="nav-item has-dropdown has-mega${megaClass}${activeParent}">
            <button type="button" class="nav-dropdown-trigger nav-rail-link nav-link-animated" aria-expanded="false" aria-haspopup="true">
              <span>${item.label}</span>
              <svg class="nav-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
            </button>
            <div class="nav-dropdown nav-mega" role="menu">${cols}${cta}</div>
          </li>`;
        }
        if (item.href) {
          const active = isActive(item) ? ' class="is-active"' : "";
          return `<li${active}>${renderNavLink(item)}</li>`;
        }
        return "";
      })
      .join("");

    function buildDrawerNav() {
      let drawerSeq = 0;
      const nextDrawerIndex = () => {
        drawerSeq += 1;
        return drawerSeq;
      };

      const primary = navItems
        .map((item) => {
          const index = nextDrawerIndex();
          if (item.groups) return renderDrawerAbout(item, index);
          if (item.href && !item.dropdown && !item.mega) {
            const active = isActive(item) ? ' aria-current="page"' : "";
            const href = item.href?.startsWith("http") ? item.href : navHref(item.href);
            return `<li><a class="nav-drawer-tile" href="${href}"${active}>${drawerLinkTile(item.label, index)}</a></li>`;
          }
          if (item.dropdown) {
            const subs = item.dropdown
              .map(
                (l) =>
                  `<li><a href="${asset(l.href)}"><span class="nav-drawer-sub-title">${l.label}</span>${l.desc ? `<span class="nav-drawer-sub-desc">${l.desc}</span>` : ""}</a></li>`
              )
              .join("");
            return `<li class="nav-drawer-group">
              <button type="button" class="nav-drawer-accordion nav-drawer-tile" aria-expanded="false" data-drawer-accordion>${drawerAccordionBtn(item.label, index)}</button>
              <ul class="nav-drawer-sub">${subs}</ul>
            </li>`;
          }
          if (item.mega) {
            const colTitle = item.columns[0]?.title || "Explore";
            const subs = item.columns
              .flatMap((col) => col.links)
              .map((l) => `<li><a href="${asset(l.href)}">${l.label}</a></li>`)
              .join("");
            const cta = item.megaCta
              ? `<li><a href="${asset(item.megaCta.href)}"><span class="nav-drawer-sub-title">${item.megaCta.label}</span></a></li>`
              : "";
            return `<li class="nav-drawer-group">
              <button type="button" class="nav-drawer-accordion nav-drawer-tile" aria-expanded="false" data-drawer-accordion>${drawerAccordionBtn(item.label, index)}</button>
              <ul class="nav-drawer-sub"><li class="nav-drawer-kicker">${colTitle}</li>${subs}${cta}</ul>
            </li>`;
          }
          return "";
        })
        .join("");

      const util = drawerUtilLinks
        .map((l) => `<a class="nav-drawer-util-link" href="${asset(l.href)}">${l.label}</a>`)
        .join("");

      return { primary, util };
    }

    const drawerNav = buildDrawerNav();

    return `<header id="site-header" class="site-header site-header--rail" data-header>
      <nav class="nav-pill nav-rail" aria-label="Primary">
        <a class="nav-brand" href="${asset("index.html")}" aria-label="Endemic Birds Tanzania home">
          <img class="nav-brand-logo nav-brand-logo--on-light" src="${asset(logoOnLight)}" alt="Endemic Birds Tanzania" width="240" height="56" decoding="async" />
          <img class="nav-brand-logo nav-brand-logo--on-dark" src="${asset(logoOnDark)}" alt="" width="240" height="56" decoding="async" aria-hidden="true" />
        </a>
        <div class="nav-panel" id="nav-panel">
          <ul class="nav-links nav-rail-links">${links}</ul>
        </div>
        <div class="nav-rail-actions">
          <button type="button" class="nav-search" data-site-search-open aria-label="Search site">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          </button>
          <a class="nav-book nav-book--safari" href="${asset("plan-your-trip/index.html")}" aria-label="Book a safari">
            <i class="fa-solid fa-plane-departure nav-book-icon" aria-hidden="true"></i>
            <span class="nav-book-label">Book a safari</span>
          </a>
          <button type="button" class="nav-menu-btn" aria-expanded="false" aria-controls="nav-drawer" data-nav-menu-btn aria-label="Open menu">
            <span class="nav-menu-btn-bars" aria-hidden="true">
              <span class="nav-menu-btn-bar nav-menu-btn-bar--1"></span>
              <span class="nav-menu-btn-bar nav-menu-btn-bar--2"></span>
              <span class="nav-menu-btn-bar nav-menu-btn-bar--3"></span>
            </span>
          </button>
        </div>
      </nav>
    </header>
    <div class="nav-drawer-backdrop" data-nav-drawer-backdrop aria-hidden="true"></div>
    <aside class="nav-drawer nav-drawer--rail nav-drawer--stage" id="nav-drawer" aria-label="Site menu" aria-hidden="true">
      <div class="nav-drawer-head">
        <button type="button" class="nav-drawer-close" data-nav-drawer-close aria-label="Close menu">×</button>
      </div>
      <div class="nav-drawer-stage-layout">
        <ul class="nav-drawer-links nav-drawer-links--primary">${drawerNav.primary}</ul>
        <div class="nav-drawer-explore" aria-label="Quick links">
          <p class="nav-drawer-explore-kicker">Explore more</p>
          <div class="nav-drawer-explore-links">${drawerNav.util}</div>
          <p class="nav-drawer-explore-tagline">Specialist birding safaris – Iringa, Tanzania</p>
        </div>
      </div>
      <div class="nav-drawer-foot">
        <a class="nav-drawer-book btn btn-solid" href="${asset("plan-your-trip/index.html")}"><i class="fa-solid fa-plane-departure" aria-hidden="true"></i> Book a safari</a>
        <div class="nav-drawer-stage-bottom">
          <div class="nav-drawer-social footer-social footer-social--calm" aria-label="Social media">${drawerSocialHtml}</div>
          <p class="nav-drawer-motto">${drawerMotto.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>
        </div>
      </div>
    </aside>`;
  }

  function buildSearchPanel() {
    return `<div class="site-search" id="site-search" aria-hidden="true" role="dialog" aria-label="Search the site">
      <div class="site-search-backdrop" data-site-search-backdrop aria-hidden="true"></div>
      <div class="site-search-panel">
        <div class="site-search-head">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
          <input type="text" data-site-search-input placeholder="Packages, parks, destinations…" autocomplete="off" spellcheck="false" role="searchbox" aria-label="Search packages, parks, and destinations" />
          <button type="button" class="site-search-close" data-site-search-close aria-label="Close search">×</button>
        </div>
        <ul class="site-search-results" data-site-search-results>
          <li class="site-search-hint">Start typing to search all packages and destinations</li>
        </ul>
      </div>
    </div>`;
  }

  function mountWhatsAppFab() {
    if (!document.querySelector(".fab-whatsapp")) {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<a class="fab-whatsapp" href="https://wa.me/255627013348" rel="noopener noreferrer"></a>`
      );
    }
    document.querySelectorAll(".fab-whatsapp").forEach((fab) => {
      if (fab.dataset.fabReady) return;
      fab.dataset.fabReady = "true";
      fab.classList.add("fab-whatsapp--enriched");
      fab.setAttribute("aria-label", "Plan your safari with Leons on WhatsApp");
      const href = fab.getAttribute("href") || "https://wa.me/255627013348";
      fab.setAttribute("href", href);
      fab.innerHTML = `<span class="fab-whatsapp-pulse" aria-hidden="true"></span>
        <span class="fab-whatsapp-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.511-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.881 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        </span>
        <span class="fab-whatsapp-label">Plan with Leons</span>`;
    });
  }

  function footerLink(href, label) {
    return `<li><a href="${href}">${label}</a></li>`;
  }

  const FOOTER_SOCIAL_FALLBACK = {
    facebook: "https://www.facebook.com/search/top?q=endemic%20birds%20tanzania",
    instagram: "https://www.instagram.com/explore/tags/tanzaniabirding/",
    tripadvisor: "https://www.tripadvisor.com/Search?q=Endemic+Birds+Tanzania",
    youtube: "https://www.youtube.com/results?search_query=Endemic+Birds+Tanzania+birding",
  };

  function resolveSocialUrl(social, key) {
    const raw = social?.[key];
    if (raw && String(raw).trim() && raw !== "#") return String(raw).trim();
    return FOOTER_SOCIAL_FALLBACK[key] || "";
  }

  function buildFooterSocial(site) {
    const contact = site?.contact || {};
    const social = site?.social || {};
    const email = contact.email || "info@endemicbirds.co.tz";
    const wa = contact.whatsapp || "https://wa.me/255627013348";

    const items = [
      { brand: "email", href: `mailto:${email}`, icon: "fa-solid fa-envelope", label: "Email us" },
      { brand: "facebook", href: resolveSocialUrl(social, "facebook"), icon: "fa-brands fa-facebook-f", label: "Facebook" },
      { brand: "instagram", href: resolveSocialUrl(social, "instagram"), icon: "fa-brands fa-instagram", label: "Instagram" },
      { brand: "tripadvisor", href: resolveSocialUrl(social, "tripadvisor"), icon: "fa-brands fa-tripadvisor", label: "TripAdvisor" },
      { brand: "youtube", href: resolveSocialUrl(social, "youtube"), icon: "fa-brands fa-youtube", label: "YouTube" },
      { brand: "whatsapp", href: wa, icon: "fa-brands fa-whatsapp", label: "WhatsApp" },
    ].filter((item) => item.href);

    const tripadvisorMark = `<svg class="footer-social-ta" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 64" width="22" height="15" aria-hidden="true" focusable="false"><g fill="currentColor"><path d="M10 20 18 6 22 24Z M86 20 78 6 74 24Z"/><path d="M15 23.5Q48 9 81 23.5V29Q48 17 15 29Z"/><path fill-rule="evenodd" d="M30 36m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M30 36m-8.5 0a8.5 8.5 0 1 1 17 0a8.5 8.5 0 1 1 -17 0"/><path fill-rule="evenodd" d="M66 36m-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0M66 36m-8.5 0a8.5 8.5 0 1 1 17 0a8.5 8.5 0 1 1 -17 0"/><circle cx="30" cy="36" r="5.25"/><circle cx="66" cy="36" r="5.25"/><path d="M48 41.5 43.2 50.5h9.6Z"/></g></svg>`;

    return items
      .map((item, i) => {
        const iconInner =
          item.brand === "tripadvisor"
            ? tripadvisorMark
            : `<i class="${item.icon}" aria-hidden="true"></i>`;
        return `<a class="footer-social-link footer-social-link--${item.brand}" href="${item.href}"${
          item.brand === "email" ? "" : ' target="_blank" rel="noopener noreferrer"'
        } aria-label="${item.label}"><span class="footer-social-link__icon" aria-hidden="true">${iconInner}</span></a>`;
      })
      .join("");
  }

  function buildFooter(site, logoOnDark, footerBg) {
    const year = new Date().getFullYear();
    const footerPhoto = rootMediaUrl(footerBg);
    const contact = site?.contact || {};
    const location = contact.location || "Iringa, Tanzania";
    const phone = contact.phone || "+255 627 013 348";
    const phoneTel = contact.phoneTel || "+255627013348";
    const email = contact.email || "info@endemicbirds.co.tz";
    const blurb =
      site?.footerBlurb ||
      "Specialist birding and wildlife safaris from Tanzania – tailor-made routes across East Africa.";
    const plan = asset("plan-your-trip/index.html");

    const exploreLinks = [
      footerLink(asset("birding/index.html"), "Birding safaris"),
      footerLink(asset("wildlife/index.html"), "Wildlife safaris"),
      footerLink(asset("combined/index.html"), "Birding + wildlife"),
      footerLink(asset("packages/index.html"), "Safari packages"),
      footerLink(asset("destinations/index.html"), "All destinations"),
      footerLink(asset("destinations/birding/index.html"), "Birding circuits"),
      footerLink(asset("about/index.html"), "About us"),
    ].join("");

    const quickLinks = [
      footerLink(asset("plan-your-trip/index.html"), "Plan your trip"),
      footerLink(asset("accommodations/index.html"), "Safari stays"),
      footerLink(asset("birding/special-birds/index.html"), "Special birds"),
      footerLink(asset("about/trip-reports/index.html"), "Trip reports"),
      footerLink(asset("about/gallery/index.html"), "Gallery"),
      footerLink(asset("about/photographers/index.html"), "Photographers"),
      footerLink(asset("about/team/index.html"), "Our team"),
      footerLink(asset("about/why-choose-us/index.html"), "Why choose us"),
      footerLink(asset("about/partners/index.html"), "Our partners"),
      footerLink(asset("about/tour-training/index.html"), "Tour training"),
      footerLink(asset("birding/index.html#journeys"), "Birding journeys"),
      footerLink(asset("wildlife/index.html#activities"), "Safari experiences"),
      footerLink(`${asset("index.html")}#packages`, "Featured packages"),
      footerLink(`${asset("index.html")}#reviews`, "Guest reviews"),
      footerLink(asset("privacy/index.html"), "Privacy policy"),
      footerLink(asset("about/policies/booking-terms/index.html"), "Terms & conditions"),
      footerLink(asset("about/policies/cancellation-refund/index.html"), "Cancellation policy"),
    ].join("");

    return `<footer class="site-footer site-footer--photo" style="--footer-photo: url('${footerPhoto}')">
      <div class="site-footer-scrim" aria-hidden="true"></div>
      <div class="container footer-grid footer-grid--rich reveal-stagger" data-reveal-stagger data-reveal-once>
        <div class="footer-brand footer-brand-col">
          <a class="footer-brand-lockup" href="${asset("index.html")}">
            <img class="footer-brand-logo-full" src="${asset(logoOnDark)}" alt="Endemic Birds Tanzania" width="300" height="72" decoding="async" />
          </a>
          <p class="footer-tagline footer-tagline--soft">Birding &amp; wildlife · East Africa</p>
          <p class="footer-blurb">${blurb}</p>
          <div class="footer-cta-row">
            <a class="footer-cta footer-cta--primary" href="${plan}"><i class="fa-solid fa-plane-departure" aria-hidden="true"></i> Book a safari</a>
            <a class="footer-cta footer-cta--ghost" href="${contact.whatsapp || "https://wa.me/255627013348"}" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> WhatsApp Leons</a>
          </div>
          <div class="footer-social footer-social--calm" aria-label="Social media">${buildFooterSocial(site)}</div>
        </div>
        <div class="footer-links-row">
          <div class="footer-col footer-col--links">
            <p class="footer-col-title">Explore</p>
            <ul class="footer-link-list">${exploreLinks}</ul>
          </div>
          <div class="footer-col footer-col--links">
            <p class="footer-col-title">Quick links</p>
            <ul class="footer-link-list footer-link-list--dense footer-link-list--two-col">${quickLinks}</ul>
          </div>
        </div>
        <div class="footer-col footer-contact">
          <p class="footer-col-title">Contact</p>
          <ul class="footer-contact-list">
            <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${location}</li>
            <li><a href="tel:${phoneTel}"><i class="fa-solid fa-phone" aria-hidden="true"></i> ${phone}</a></li>
            <li><a href="mailto:${email}"><i class="fa-solid fa-envelope" aria-hidden="true"></i> ${email}</a></li>
          </ul>
        </div>
      </div>
      <div class="container footer-bottom footer-bottom--rich reveal-fade-up" data-reveal data-reveal-once>
        <p>© ${year} Endemic Birds &amp; Wildlife Experiences Ltd.</p>
        <nav class="footer-bottom-links" aria-label="Footer legal">
          <a href="${asset("about/index.html")}">About</a>
          <a href="${asset("about/index.html#contact")}">Contact</a>
          <a href="${asset("privacy/index.html")}">Privacy</a>
          <a href="${plan}">Enquire</a>
        </nav>
      </div>
    </footer>`;
  }

  function usesCompactFooter() {
    return Boolean(document.body.dataset.detail);
  }

  function buildFooterCompact(site) {
    const year = new Date().getFullYear();
    const contact = site?.contact || {};
    const location = contact.location || "Iringa, Tanzania";
    const phone = contact.phone || "+255 627 013 348";
    const phoneTel = contact.phoneTel || "+255627013348";
    const email = contact.email || "info@endemicbirds.co.tz";
    const plan = asset("plan-your-trip/index.html");

    return `<footer class="site-footer site-footer--compact" role="contentinfo">
      <div class="container site-footer-compact">
        <div class="site-footer-compact__top">
          <a class="site-footer-compact__brand" href="${asset("index.html")}">Endemic Birds Tanzania</a>
          <p class="site-footer-compact__tagline">Specialist birding &amp; wildlife safaris · ${location}</p>
        </div>
        <ul class="site-footer-compact__contact">
          <li><a href="tel:${phoneTel}"><i class="fa-solid fa-phone" aria-hidden="true"></i> ${phone}</a></li>
          <li><a href="mailto:${email}"><i class="fa-solid fa-envelope" aria-hidden="true"></i> ${email}</a></li>
          <li><a href="${contact.whatsapp || "https://wa.me/255627013348"}" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> WhatsApp</a></li>
        </ul>
        <div class="footer-social footer-social--calm site-footer-compact__social" aria-label="Social media">${buildFooterSocial(site)}</div>
        <nav class="site-footer-compact__legal" aria-label="Footer legal">
          <a href="${asset("about/index.html")}">About</a>
          <a href="${asset("about/index.html#contact")}">Contact</a>
          <a href="${asset("privacy/index.html")}">Privacy</a>
          <a href="${asset("about/policies/booking-terms/index.html")}">Terms &amp; conditions</a>
          <a href="${asset("about/policies/cancellation-refund/index.html")}">Cancellation</a>
          <a href="${plan}">Enquire</a>
        </nav>
        <p class="site-footer-compact__copy">© ${year} Endemic Birds &amp; Wildlife Experiences Ltd.</p>
      </div>
    </footer>`;
  }

  async function ensureSiteSearchScript() {
    if (window.EndemicSearch) return;
    let el = document.querySelector('script[src*="site-search.js"]');
    if (!el) {
      el = document.createElement("script");
      el.src = asset("assets/js/site-search.js");
      document.body.appendChild(el);
    }
    await new Promise((resolve) => {
      if (window.EndemicSearch) return resolve();
      el.addEventListener("load", () => resolve(), { once: true });
      el.addEventListener("error", () => resolve(), { once: true });
      setTimeout(resolve, 150);
    });
  }

  async function loadSite() {
    try {
      const res = await fetch(asset("content/site.json"));
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function mountLayout() {
    const site = (await loadSite()) || {};
    const media = { ...DEFAULT_MEDIA, ...(site.media || {}) };
    const logoOnLight = media.brandLogo || DEFAULT_MEDIA.brandLogo;
    const logoOnDark = media.brandLogoLight || DEFAULT_MEDIA.brandLogoLight;
    const footerBg = media.footerBackground || DEFAULT_MEDIA.footerBackground;

    const headerEl = document.getElementById("site-header");
    const footerEl = document.getElementById("site-footer");
    if (headerEl) headerEl.outerHTML = buildNav({ onLight: logoOnLight, onDark: logoOnDark }, site);
    if (footerEl) {
      if (usesCompactFooter()) {
        document.body.classList.add("has-footer-compact");
        footerEl.outerHTML = buildFooterCompact(site);
      } else {
        footerEl.outerHTML = buildFooter(site, logoOnDark, footerBg);
      }
    }

    const header = document.querySelector("[data-header]");
    if (header && !document.getElementById("site-search")) {
      header.insertAdjacentHTML("afterend", buildSearchPanel());
    }
    header?.classList.add("nav-is-ready", "nav-is-visible");

    mountWhatsAppFab();

    await ensureSiteSearchScript();

    if (!document.querySelector('script[src*="whatsapp-chat.js"]')) {
      const wa = document.createElement("script");
      wa.src = asset("assets/js/whatsapp-chat.js");
      wa.defer = true;
      document.body.appendChild(wa);
    }

    if (!document.querySelector('script[src*="endemic-media.js"]')) {
      const em = document.createElement("script");
      em.src = asset("assets/js/endemic-media.js");
      em.defer = true;
      document.head.appendChild(em);
    }

    if (!document.querySelector('script[src*="nav-motion.js"]')) {
      const navScript = document.createElement("script");
      navScript.src = asset("assets/js/nav-motion.js");
      navScript.defer = true;
      document.body.appendChild(navScript);
    }

    if (!document.querySelector('script[src*="motion.js"]')) {
      const motionScript = document.createElement("script");
      motionScript.src = asset("assets/js/motion.js");
      motionScript.defer = true;
      document.body.appendChild(motionScript);
    }

    const footerBgResolved =
      media.footerBackground && !media.footerBackground.includes("sticky section")
        ? media.footerBackground
        : DEFAULT_MEDIA.footerBackground;

    const layoutDetail = { media: { ...media, footerBackground: footerBgResolved } };
    queueMicrotask(() => {
      document.dispatchEvent(new CustomEvent("site:layout-ready", { detail: layoutDetail }));
      window.initNavMotion?.();
      window.initPageMotion?.();
      window.EndemicSearch?.initSearch?.();
    });
  }

  document.addEventListener("endemic:media-ready", () => {
    if (window.EndemicMedia?.applyStaticHeroes) window.EndemicMedia.applyStaticHeroes();
  });

  mountLayout();
})();
