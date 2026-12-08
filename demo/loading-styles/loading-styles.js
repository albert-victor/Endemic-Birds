(function () {
  const LOGO = "../../assets/images/from-live-site/brand/bird-logo.png";
  const STORAGE_KEY = "eb-loading-style-shimmer";
  const C = ["orange", "green", "charcoal"];

  /** Shimmer family only – horizontal track / scan / fill */
  const STYLES = [
    {
      id: "shimmer-track",
      className: "lx lx--shimmer-track",
      title: "A · Marker track + scan",
      blurb: "Mstari nyembamba, dots 5 juu yake; mwanga unayapita (style uliyopenda awali).",
      build: buildShimmerTrack,
    },
    {
      id: "shimmer-segments",
      className: "lx lx--shimmer-segments",
      title: "B · Segment fill",
      blurb: "Vipande 5 kwenye mstari – kila kimoja kinamaliza/kung’aa kwa mpangilio (progress clean).",
      build: buildShimmerSegments,
    },
    {
      id: "shimmer-beam",
      className: "lx lx--shimmer-beam",
      title: "C · Wide beam pass",
      blurb: "Baa pana yenye glow inayoscan mstari – hakuna dots, minimal zaidi.",
      build: buildShimmerBeam,
    },
  ];

  function logo(cls) {
    return `<img class="lx__logo ${cls || ""}" src="${LOGO}" alt="" width="100" height="100" decoding="async" />`;
  }

  function buildShimmerTrack() {
    const markers = Array.from({ length: 5 }, (_, i) => `<i class="lx__marker" style="--n:${i}"></i>`).join("");
    return `<div class="lx__stack">
      ${logo("lx__logo--soft-in")}
      <div class="lx__track lx__track--markers" role="status" aria-label="Please wait">
        <div class="lx__track-rail">${markers}</div>
        <div class="lx__track-glow" aria-hidden="true"></div>
      </div>
    </div>`;
  }

  function buildShimmerSegments() {
    const segs = Array.from({ length: 5 }, (_, i) => {
      const tone = C[i % 3];
      return `<span class="lx__seg lx__seg--${tone}" style="--n:${i}" aria-hidden="true"></span>`;
    }).join("");
    return `<div class="lx__stack">
      ${logo("lx__logo--soft-in")}
      <div class="lx__seg-row" role="status" aria-label="Please wait">${segs}</div>
    </div>`;
  }

  function buildShimmerBeam() {
    return `<div class="lx__stack">
      ${logo("lx__logo--soft-in")}
      <div class="lx__track lx__track--beam" role="status" aria-label="Please wait">
        <div class="lx__beam-rail" aria-hidden="true"></div>
        <div class="lx__beam-light" aria-hidden="true"></div>
      </div>
    </div>`;
  }

  function restart(root, style) {
    root.classList.remove("lx-play");
    root.innerHTML = style.build();
    void root.offsetWidth;
    root.classList.add("lx-play");
  }

  function buildGrid(grid) {
    const saved = localStorage.getItem(STORAGE_KEY) || "";
    grid.innerHTML = STYLES.map(
      (s) => `
      <article class="ls-card${saved === s.id ? " is-selected" : ""}" data-ls-card="${s.id}">
        <p class="ls-card__tag">${s.id}</p>
        <div class="ls-card__stage">
          <div class="${s.className} lx-play" data-ls-preview>${s.build()}</div>
        </div>
        <div class="ls-card__body">
          <h2>${s.title}</h2>
          <p>${s.blurb}</p>
          <div class="ls-card__actions">
            <button type="button" class="ls-btn" data-ls-replay>Replay</button>
            <button type="button" class="ls-btn ls-btn--primary" data-ls-fullscreen>Full screen</button>
            <button type="button" class="ls-btn ls-btn--pick${saved === s.id ? " is-active" : ""}" data-ls-pick>Chagua hii</button>
          </div>
        </div>
      </article>`
    ).join("");

    grid.querySelectorAll("[data-ls-card]").forEach((card) => {
      const id = card.getAttribute("data-ls-card");
      const style = STYLES.find((x) => x.id === id);
      const preview = card.querySelector("[data-ls-preview]");
      card.querySelector("[data-ls-replay]")?.addEventListener("click", () => restart(preview, style));
      card.querySelector("[data-ls-fullscreen]")?.addEventListener("click", () => playFullscreen(style));
      card.querySelector("[data-ls-pick]")?.addEventListener("click", () => pick(id));
    });

    if (saved) note(saved);
  }

  function pick(id) {
    localStorage.setItem(STORAGE_KEY, id);
    document.querySelectorAll(".ls-card").forEach((c) =>
      c.classList.toggle("is-selected", c.getAttribute("data-ls-card") === id)
    );
    document.querySelectorAll("[data-ls-pick]").forEach((btn) => {
      const card = btn.closest("[data-ls-card]");
      btn.classList.toggle("is-active", card?.getAttribute("data-ls-card") === id);
    });
    note(id);
  }

  function note(id) {
    const el = document.querySelector("[data-ls-pick-note]");
    if (!el) return;
    const t = STYLES.find((s) => s.id === id);
    el.innerHTML = `Ulichagua: <strong>${t?.title || id}</strong> (<code>${id}</code>) – familia ya shimmer/track.`;
  }

  function playFullscreen(style) {
    const overlay = document.querySelector("[data-ls-overlay]");
    const mount = document.querySelector("[data-ls-overlay-mount]");
    if (!overlay || !mount) return;
    mount.className = `${style.className} lx-play`;
    mount.innerHTML = style.build();
    overlay.classList.add("is-visible");
    window.setTimeout(() => {
      overlay.classList.remove("is-visible");
      mount.innerHTML = "";
      mount.className = "";
    }, 4000);
  }

  function init() {
    const grid = document.querySelector("[data-ls-grid]");
    if (grid) buildGrid(grid);
    document.querySelector("[data-ls-overlay]")?.addEventListener("click", (e) => {
      if (e.target?.matches("[data-ls-overlay]")) e.currentTarget.classList.remove("is-visible");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();