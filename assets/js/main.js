(function () {
  let headerBound = false;

  function bindHeader() {
    const headerEl = document.querySelector("[data-header]");
    if (!headerEl) return;
    if (headerBound) {
      window.__refreshHeaderState?.();
      return;
    }
    headerBound = true;
    const mobileMq = window.matchMedia("(max-width: 899px)");
    let ticking = false;

    function getHeader() {
      return document.querySelector("[data-header]");
    }

    function getDrawer() {
      return document.getElementById("nav-drawer");
    }

    function getDrawerBackdrop() {
      return document.querySelector("[data-nav-drawer-backdrop]");
    }

    function getMenuBtn() {
      return document.querySelector("[data-nav-menu-btn]");
    }

    function isDrawerOpen() {
      return Boolean(getDrawer()?.classList.contains("is-open"));
    }

    let wasNavRevealVisible = false;

    function setHeaderState() {
      const header = getHeader();
      if (!header) return;
      header.classList.remove("is-hidden", "is-nav-reveal-hidden");
      header.classList.add("nav-is-ready", "nav-is-visible");
      const hero = document.querySelector(
        ".hero-push, .hero--landing, .hero, .page-hero, .dest-hero-band, .pkg-grad-hero--package-detail, .pkg-grad-hero--hub"
      );
      const heroEnd = hero ? hero.offsetTop + hero.offsetHeight : 0;
      const y = window.scrollY;
      const revealNav = Boolean(document.querySelector(".hero-push"));

      header.dataset.scrolled = y > 24 ? "true" : "false";
      header.classList.toggle("is-compact", y > 48);

      if (revealNav) {
        document.body.classList.add("has-reveal-nav");
        const revealThreshold = Math.min(heroEnd * 0.08, 88);
        const showBar = y > revealThreshold;
        header.classList.toggle("is-nav-reveal-visible", showBar);
        if (showBar && !wasNavRevealVisible) {
          header.classList.remove("nav-rail-enter");
          void header.offsetWidth;
          header.classList.add("nav-rail-enter");
        }
        if (!showBar) {
          header.classList.remove("nav-rail-enter");
        }
        wasNavRevealVisible = showBar;
      } else {
        wasNavRevealVisible = false;
        document.body.classList.remove("has-reveal-nav");
        header.classList.remove("is-nav-reveal-visible");
      }

      const heroThreshold = Math.min(heroEnd * 0.35, 420);
      let navTransparent = false;
      if (hero) {
        if (revealNav) {
          const revealThreshold = Math.min(heroEnd * 0.08, 88);
          navTransparent = y <= revealThreshold;
        } else {
          navTransparent = y <= heroThreshold;
        }
      }
      header.classList.toggle("is-nav-on-dark", navTransparent);
      if (y > heroThreshold) {
        header.classList.add("is-clear-of-hero");
      } else {
        header.classList.remove("is-clear-of-hero");
      }

      if (hero?.classList.contains("hero-push") && document.body.dataset.nav === "home") {
        const pastHero = y >= Math.max(heroEnd - 24, 0);
        document.body.classList.toggle("is-past-home-hero", pastHero);
      } else {
        document.body.classList.remove("is-past-home-hero");
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        setHeaderState();
      });
    }

    function syncHeroNavClass() {
      if (
        document.querySelector(
          ".hero--landing, .hero:not(.hero-push), .page-hero, .hero-push, .dest-hero-band, .pkg-grad-hero--package-detail, .pkg-grad-hero--hub"
        )
      ) {
        document.body.classList.add("has-hero-nav");
      }
    }
    syncHeroNavClass();

    window.__refreshHeaderState = setHeaderState;
    setHeaderState();
    window.addEventListener("scroll", onScroll, { passive: true });

    function closeDropdowns(except) {
      document.querySelectorAll(".nav-item.has-dropdown").forEach((item) => {
        if (except && item === except) return;
        item.classList.remove("is-open", "is-hover");
        item.querySelector(".nav-dropdown-trigger")?.setAttribute("aria-expanded", "false");
      });
      document.body.classList.remove("nav-dropdown-open");
    }

    function openDropdown(item) {
      if (!item) return;
      closeDropdowns(item);
      item.classList.add("is-open");
      item.querySelector(".nav-dropdown-trigger")?.setAttribute("aria-expanded", "true");
      document.body.classList.add("nav-dropdown-open");
      getHeader()?.classList.remove("is-hidden");
    }

    document.querySelectorAll(".nav-dropdown-trigger").forEach((btn) => {
      const item = btn.closest(".nav-item");
      item?.addEventListener("focusout", (e) => {
        if (item.contains(e.relatedTarget)) return;
        if (item.classList.contains("is-hover")) return;
        item.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        if (!document.querySelector(".nav-item.has-dropdown.is-open, .nav-item.has-dropdown.is-hover")) {
          document.body.classList.remove("nav-dropdown-open");
        }
      });
      btn.addEventListener("click", (e) => {
        if (mobileMq.matches) return;
        e.preventDefault();
        e.stopPropagation();
        const item = btn.closest(".nav-item");
        if (!item) return;
        const open = item.classList.contains("is-open") || item.classList.contains("is-hover");
        if (open) {
          item.classList.remove("is-open", "is-hover");
          btn.setAttribute("aria-expanded", "false");
          document.body.classList.remove("nav-dropdown-open");
          return;
        }
        openDropdown(item);
      });
      btn.addEventListener("keydown", (e) => {
        if (mobileMq.matches) return;
        if (e.key !== "ArrowDown") return;
        e.preventDefault();
        const item = btn.closest(".nav-item");
        openDropdown(item);
        item?.querySelector(".nav-dropdown a")?.focus();
      });
    });

    document.addEventListener("click", (e) => {
      const navLink = e.target.closest(".nav-dropdown a[href], .nav-mega a[href], .nav-about-panel a[href]");
      if (navLink?.getAttribute("href")) {
        closeDropdowns();
        return;
      }
      if (!e.target.closest(".nav-item.has-dropdown")) closeDropdowns();
    });

    function setDrawer(open) {
      const header = getHeader();
      const drawer = getDrawer();
      const drawerBackdrop = getDrawerBackdrop();
      const menuBtn = getMenuBtn();
      drawer?.classList.toggle("is-open", open);
      drawerBackdrop?.classList.toggle("is-open", open);
      header?.classList.toggle("nav-is-open", open);
      menuBtn?.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      drawer?.setAttribute("aria-hidden", open ? "false" : "true");
      drawerBackdrop?.setAttribute("aria-hidden", open ? "false" : "true");
      document.body.classList.toggle("nav-drawer-open", open);
      if (open) {
        header?.classList.remove("is-hidden");
        drawer?.classList.remove("nav-drawer-stagger");
        void drawer?.offsetWidth;
        drawer?.classList.add("nav-drawer-stagger");
        window.initNavMotion?.();
      } else {
        drawer?.classList.remove("nav-drawer-stagger");
        setHeaderState();
      }
    }

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (document.getElementById("site-search")?.classList.contains("is-open")) return;
      const current = document.activeElement?.closest(".nav-item.has-dropdown");
      const hadOpen = document.querySelector(".nav-item.has-dropdown.is-open, .nav-item.has-dropdown.is-hover");
      closeDropdowns();
      setDrawer(false);
      if (hadOpen && current) current.querySelector(".nav-dropdown-trigger")?.focus();
    });

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-nav-menu-btn]")) {
        e.stopPropagation();
        setDrawer(!isDrawerOpen());
        return;
      }
      if (e.target.closest("[data-nav-drawer-backdrop], [data-nav-drawer-close]")) {
        setDrawer(false);
        return;
      }
      if (e.target.closest("#nav-drawer a")) {
        setDrawer(false);
      }
    });

    function clearSubReveal(sub) {
      sub?.querySelectorAll(".nav-drawer-sub-reveal").forEach((li) => li.classList.remove("nav-drawer-sub-reveal"));
    }

    function revealSubItems(sub) {
      if (!sub) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      clearSubReveal(sub);
      sub.querySelectorAll(":scope > li").forEach((li, i) => {
        li.style.setProperty("--nav-sub-i", String(i));
        void li.offsetWidth;
        li.classList.add("nav-drawer-sub-reveal");
      });
    }

    function bindDrawerAccordions() {
      getDrawer()?.querySelectorAll("[data-drawer-accordion]").forEach((btn) => {
        if (btn.dataset.drawerAccBound) return;
        btn.dataset.drawerAccBound = "1";
        btn.addEventListener("click", () => {
          const group = btn.closest(".nav-drawer-group");
          if (!group) return;
          const open = !group.classList.contains("is-open");
          getDrawer()?.querySelectorAll(".nav-drawer-group.is-open").forEach((g) => {
            if (g === group) return;
            g.classList.remove("is-open");
            g.querySelector("[data-drawer-accordion]")?.setAttribute("aria-expanded", "false");
            clearSubReveal(g.querySelector(".nav-drawer-sub"));
          });
          if (open) {
            group.classList.add("is-open");
            btn.setAttribute("aria-expanded", "true");
            const sub = group.querySelector(".nav-drawer-sub");
            requestAnimationFrame(() => revealSubItems(sub));
          } else {
            group.classList.remove("is-open");
            btn.setAttribute("aria-expanded", "false");
            clearSubReveal(group.querySelector(".nav-drawer-sub"));
          }
        });
      });
    }

    bindDrawerAccordions();

    document.getElementById("nav-panel")?.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeDropdowns());
    });

    mobileMq.addEventListener("change", () => {
      setDrawer(false);
      closeDropdowns();
    });

    setDrawer(false);
  }

  function bindForms() {
    document.querySelectorAll("[data-inquiry-form]").forEach((form) => {
      const useFormSubmit = form.dataset.formSubmit === "true";
      form.addEventListener("submit", (e) => {
        if (!useFormSubmit) {
          e.preventDefault();
          const prefix = window.__ASSET_PREFIX__ || "/";
          window.location.href = prefix + "plan-your-trip/index.html";
        }
      });
    });
  }

  function prefillInquiry() {
    const form = document.querySelector("[data-inquiry-form]");
    const params = new URLSearchParams(location.search);
    const journey = params.get("journey");
    const accommodation = params.get("accommodation");
    const destination = params.get("destination");
    const interest = params.get("interest");
    const guide = params.get("guide");
    if (!form) return;
    if (interest) {
      const field = form.querySelector(`[name=interest][value="${CSS.escape(interest)}"]`);
      if (field) field.checked = true;
    }
    const messageField = form.querySelector("[name=message]");
    const note = params.get("note");
    if (guide === "alternate") {
      const field = form.querySelector('[name=interest][value="birding"]');
      if (field) field.checked = true;
    }
    const arrival = params.get("arrival");
    const departure = params.get("departure");
    const arrivalField = form.querySelector("[name=arrival_date]");
    const departureField = form.querySelector("[name=departure_date]");
    if (arrivalField && arrival) arrivalField.value = arrival;
    if (departureField && departure) departureField.value = departure;

    const fromFindSafari = params.get("source") === "find-my-safari";
    if (
      messageField &&
      !fromFindSafari &&
      (journey || accommodation || destination || note || guide)
    ) {
      const parts = [];
      if (guide === "leons") parts.push("Request: Leons J. Mlawila as lead guide where possible.");
      if (guide === "alternate") parts.push("Request: A suitable local guide (Leons may be unavailable on these dates).");
      if (journey) parts.push(`Interested in journey: ${journey}`);
      if (accommodation) parts.push(`Accommodation reference: ${accommodation}`);
      if (destination) parts.push(`Preferred destination: ${destination}`);
      if (note) parts.push(note);
      messageField.value = parts.join("\n");
    }
  }

  function applySiteMedia(event) {
    const media = event?.detail?.media;
    if (!media) return;

    const cssUrl = window.EndemicMedia?.cssUrl;
    const url = (path) =>
      cssUrl ? cssUrl(path) : (window.__ASSET_PREFIX__ || "/") + String(path).replace(/^\//, "");

    const aboutHero = document.querySelector("[data-about-hero]");
    if (aboutHero && media.aboutHero) {
      aboutHero.style.setProperty("--page-hero-img", `url('${url(media.aboutHero)}')`);
    }
    const aboutInline = document.querySelector("[data-about-inline-img]");
    if (aboutInline && media.aboutInline) {
      aboutInline.src = url(media.aboutInline);
    }
  }

  function onLayoutReady(e) {
    bindHeader();
    bindForms();
    prefillInquiry();
    applySiteMedia(e);
    window.__refreshHeaderState?.();
  }

  document.addEventListener("site:layout-ready", onLayoutReady);

  document.addEventListener("site:content-rendered", () => {
    if (
      document.querySelector(".hero--landing, .hero:not(.hero-push), .page-hero, .hero-push, .dest-hero-band")
    ) {
      document.body.classList.add("has-hero-nav");
    }
    window.__refreshHeaderState?.();
    window.EndemicMedia?.applyStaticHeroes?.();
  });

  queueMicrotask(() => {
    if (document.querySelector("[data-header]") && !window.__refreshHeaderState) {
      onLayoutReady({ detail: {} });
    }
  });
})();
