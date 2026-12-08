(function () {
  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");

  const HUB_IMAGES = {
    birding: {
      src: "assets/images/home/hero/slide-birding-1.jpg",
      objectPosition: "52% 38%",
    },
    wildlife: {
      src: "assets/images/northern-circuit/serengeti/hero.jpg",
      objectPosition: "48% 42%",
    },
  };

  function enhanceDestHubImages() {
    const links = document.querySelectorAll(".nav-item.nav-dest-hub .nav-hub-link");
    links.forEach((link) => {
      const title = link.querySelector(".nav-hub-link-title")?.textContent?.toLowerCase() || "";
      const key = title.includes("wildlife") ? "wildlife" : "birding";
      const spec = HUB_IMAGES[key];
      let thumb = link.querySelector(".nav-hub-thumb img");
      if (!thumb) {
        const wrap = document.createElement("span");
        wrap.className = "nav-hub-thumb nav-hub-thumb--preview";
        thumb = document.createElement("img");
        thumb.alt = "";
        thumb.width = 96;
        thumb.height = 120;
        thumb.loading = "lazy";
        thumb.decoding = "async";
        wrap.appendChild(thumb);
        link.insertBefore(wrap, link.firstChild);
      } else {
        thumb.closest(".nav-hub-thumb")?.classList.add("nav-hub-thumb--preview");
      }
      thumb.src = asset(spec.src);
      thumb.style.objectPosition = spec.objectPosition;
      link.classList.add(`nav-hub-link--${key}`);
    });
  }

  function replaceHubArrows() {
    document.querySelectorAll(".nav-item.nav-dest-hub .nav-hub-arrow").forEach((el) => {
      el.innerHTML = '<i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
      el.classList.add("nav-hub-arrow--fa");
    });
  }

  function watchNavReveal() {
    const header = document.querySelector("[data-header]");
    if (!header) return;

    let wasRevealed = header.classList.contains("is-nav-reveal-visible");

    const tick = () => {
      const revealed = header.classList.contains("is-nav-reveal-visible");
      if (revealed && !wasRevealed) {
        header.classList.remove("preview-nav-enter");
        void header.offsetWidth;
        header.classList.add("preview-nav-enter");
      }
      wasRevealed = revealed;
    };

    window.addEventListener("scroll", tick, { passive: true });
    const mo = new MutationObserver(tick);
    mo.observe(header, { attributes: true, attributeFilter: ["class"] });
    tick();
  }

  function whenHeaderReady() {
    const headerSlot = document.getElementById("site-header");
    if (!headerSlot) return;

    const run = () => {
      if (!document.querySelector(".nav-item.nav-dest-hub")) return false;
      enhanceDestHubImages();
      replaceHubArrows();
      watchNavReveal();
      return true;
    };

    if (run()) return;

    const mo = new MutationObserver(() => {
      if (run()) mo.disconnect();
    });
    mo.observe(headerSlot, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", whenHeaderReady);
  } else {
    whenHeaderReady();
  }
})();