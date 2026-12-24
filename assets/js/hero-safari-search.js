(function () {
  const root = document.querySelector("[data-hero-safari-search]");
  if (!root) return;

  const prefix = window.__ASSET_PREFIX__ || "/";

  const CIRCUITS = [
    { value: "all", label: "All destinations" },
    { value: "Northern", label: "Northern circuit" },
    { value: "Southern", label: "Southern circuit" },
    { value: "Eastern", label: "Eastern Arc" },
    { value: "Western", label: "Western lakes" },
    { value: "North West", label: "North West" },
  ];

  const TRAVELERS = [
    { value: "1", label: "1 adult" },
    { value: "2", label: "2 adults" },
    { value: "3", label: "3 adults" },
    { value: "4", label: "4 adults" },
    { value: "5", label: "5+ guests" },
  ];

  const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const WEEKDAY_SHORT = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const state = {
    circuit: "all",
    month: "all",
    travelers: "2",
    dateStart: null,
    dateEnd: null,
    calYear: today.getFullYear(),
    calMonth: today.getMonth(),
  };

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toIso(y, m, d) {
    return `${y}-${pad2(m)}-${pad2(d)}`;
  }

  function parseIso(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function formatShort(iso) {
    if (!iso) return "";
    const d = parseIso(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function isBeforeToday(iso) {
    return parseIso(iso).getTime() < today.getTime();
  }

  function rangeContains(iso, start, end) {
    if (!start) return false;
    const endIso = end || start;
    const t = parseIso(iso).getTime();
    return t >= parseIso(start).getTime() && t <= parseIso(endIso).getTime();
  }

  root.innerHTML = `
    <div class="hero-plan-card">
      <header class="hero-plan-card__intro">
        <span class="hero-plan-card__intro-icon" aria-hidden="true"><i class="fa-regular fa-calendar-check"></i></span>
        <div class="hero-plan-card__intro-copy">
          <h2 class="hero-plan-card__title">Plan your safari</h2>
          <p class="hero-plan-card__tagline">Pick route, month &amp; group – we match packages for you.</p>
        </div>
      </header>
      <form class="hero-plan-card__row" data-hero-safari-form aria-label="Plan your safari">
        <input type="hidden" name="interest" value="all" />
        <input type="hidden" name="circuit" value="all" data-field-circuit />
        <input type="hidden" name="month" value="all" data-field-month />
        <input type="hidden" name="travelers" value="2" data-field-travelers />
        <div class="hero-plan-card__seg">
          <span class="hero-plan-card__seg-icon" aria-hidden="true"><i class="fa-solid fa-location-dot"></i></span>
          <div class="hero-plan-card__field">
            <span class="hero-plan-card__seg-label" id="hero-plan-label-circuit">Where to go?</span>
            <button type="button" class="hero-plan-card__value" data-sheet-open="circuit" aria-labelledby="hero-plan-label-circuit" aria-haspopup="dialog">
              All destinations
            </button>
          </div>
        </div>
        <div class="hero-plan-card__seg">
          <span class="hero-plan-card__seg-icon" aria-hidden="true"><i class="fa-regular fa-calendar"></i></span>
          <div class="hero-plan-card__field">
            <span class="hero-plan-card__seg-label" id="hero-plan-label-when">When?</span>
            <button type="button" class="hero-plan-card__value" data-sheet-open="when" aria-labelledby="hero-plan-label-when" aria-haspopup="dialog">
              Select dates
            </button>
          </div>
        </div>
        <div class="hero-plan-card__seg">
          <span class="hero-plan-card__seg-icon" aria-hidden="true"><i class="fa-solid fa-user-group"></i></span>
          <div class="hero-plan-card__field">
            <span class="hero-plan-card__seg-label" id="hero-plan-label-travelers">Travelers</span>
            <button type="button" class="hero-plan-card__value" data-sheet-open="travelers" aria-labelledby="hero-plan-label-travelers" aria-haspopup="dialog">
              2 adults
            </button>
          </div>
        </div>
        <button type="submit" class="hero-plan-card__cta">
          <span>Find my safari</span>
          <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </button>
      </form>
    </div>
  `;

  const form = root.querySelector("[data-hero-safari-form]");
  const fieldCircuit = form.querySelector("[data-field-circuit]");
  const fieldMonth = form.querySelector("[data-field-month]");
  const fieldTravelers = form.querySelector("[data-field-travelers]");

  const sheet = document.createElement("dialog");
  sheet.className = "hero-plan-sheet";
  sheet.setAttribute("aria-modal", "true");
  sheet.innerHTML = `
    <div class="hero-plan-sheet__panel">
      <header class="hero-plan-sheet__head">
        <h3 class="hero-plan-sheet__title" data-sheet-title>Choose</h3>
        <button type="button" class="hero-plan-sheet__close" data-sheet-close aria-label="Close">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </header>
      <div class="hero-plan-sheet__body" data-sheet-body></div>
    </div>
  `;
  document.body.appendChild(sheet);

  const sheetTitle = sheet.querySelector("[data-sheet-title]");
  const sheetBody = sheet.querySelector("[data-sheet-body]");
  const triggers = root.querySelectorAll("[data-sheet-open]");

  const SHEET_META = {
    circuit: { title: "Where to go?" },
    when: { title: "Travel dates" },
    travelers: { title: "Travelers" },
  };

  function circuitLabel(value) {
    return CIRCUITS.find((c) => c.value === value)?.label || "All destinations";
  }

  function travelersLabel(value) {
    return TRAVELERS.find((t) => t.value === value)?.label || "2 adults";
  }

  function whenLabel() {
    if (!state.dateStart) return "Select dates";
    if (!state.dateEnd || state.dateEnd === state.dateStart) return formatShort(state.dateStart);
    return `${formatShort(state.dateStart)} – ${formatShort(state.dateEnd)}`;
  }

  function syncFormFields() {
    fieldCircuit.value = state.circuit;
    fieldMonth.value = state.month;
    fieldTravelers.value = state.travelers;
  }

  function applyDateFilterMonth() {
    if (!state.dateStart) {
      state.month = "all";
      return;
    }
    state.month = String(parseIso(state.dateStart).getMonth() + 1);
  }

  function syncTriggers() {
    root.querySelector('[data-sheet-open="circuit"]').textContent = circuitLabel(state.circuit);
    root.querySelector('[data-sheet-open="when"]').textContent = whenLabel();
    root.querySelector('[data-sheet-open="travelers"]').textContent = travelersLabel(state.travelers);
    syncFormFields();
  }

  function closeSheet() {
    if (sheet.open) sheet.close();
    else sheet.removeAttribute("open");
    triggers.forEach((t) => t.setAttribute("aria-expanded", "false"));
  }

  function openSheet(kind) {
    const meta = SHEET_META[kind];
    if (!meta) return;
    sheetTitle.textContent = meta.title;
    sheetBody.className = "hero-plan-sheet__body";

    if (kind === "circuit") renderCircuitMenu();
    else if (kind === "when") {
      sheet.classList.add("hero-plan-sheet--wide");
      renderWhenCalendar();
    } else {
      sheet.classList.remove("hero-plan-sheet--wide");
      renderTravelersChips();
    }

    if (kind === "circuit") sheet.classList.remove("hero-plan-sheet--wide");

    triggers.forEach((t) => {
      t.setAttribute("aria-expanded", t.getAttribute("data-sheet-open") === kind ? "true" : "false");
    });

    if (sheet.showModal) sheet.showModal();
    else sheet.setAttribute("open", "");
  }

  function renderCircuitMenu() {
    sheetBody.classList.add("hero-plan-sheet__body--menu");
    sheetBody.innerHTML = `
      <ul class="hero-plan-menu" role="listbox">
        ${CIRCUITS.map(
          (c) => `
          <li role="presentation">
            <button type="button" class="hero-plan-menu__item${state.circuit === c.value ? " is-selected" : ""}" role="option" data-pick-circuit="${c.value}" aria-selected="${state.circuit === c.value}">
              <span>${c.label}</span>
              <i class="fa-solid fa-check" aria-hidden="true"></i>
            </button>
          </li>`
        ).join("")}
      </ul>`;
  }

  function canGoPrevMonth() {
    const probe = new Date(state.calYear, state.calMonth, 1);
    const min = new Date(today.getFullYear(), today.getMonth(), 1);
    return probe.getTime() > min.getTime();
  }

  function canGoNextMonth() {
    const max = new Date(today.getFullYear() + 3, 11, 1);
    const probe = new Date(state.calYear, state.calMonth, 1);
    return probe.getTime() < max.getTime();
  }

  function renderWhenCalendar() {
    const y = state.calYear;
    const m = state.calMonth;
    const monthLabel = new Date(y, m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const startPad = (new Date(y, m, 1).getDay() + 6) % 7;
    const cells = [];

    for (let i = 0; i < startPad; i += 1) {
      cells.push(`<span class="hero-plan-cal__day is-empty" aria-hidden="true"></span>`);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIso(y, m + 1, day);
      const disabled = isBeforeToday(iso);
      const isStart = state.dateStart === iso;
      const isEnd = state.dateEnd === iso;
      const inRange = rangeContains(iso, state.dateStart, state.dateEnd);
      const classes = [
        "hero-plan-cal__day",
        disabled ? "is-disabled" : "",
        isStart ? "is-start" : "",
        isEnd ? "is-end" : "",
        inRange ? "is-in-range" : "",
      ]
        .filter(Boolean)
        .join(" ");

      if (disabled) {
        cells.push(`<span class="${classes}">${day}</span>`);
      } else {
        cells.push(
          `<button type="button" class="${classes}" data-pick-day="${iso}" aria-label="${formatShort(iso)}">${day}</button>`
        );
      }
    }

    sheetBody.classList.add("hero-plan-sheet__body--cal");
    sheetBody.innerHTML = `
      <div class="hero-plan-cal hero-plan-cal--days">
        <div class="hero-plan-cal__nav">
          <button type="button" class="hero-plan-cal__step" data-cal-month-delta="-1" aria-label="Previous month"${canGoPrevMonth() ? "" : " disabled"}>
            <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
          </button>
          <span class="hero-plan-cal__year">${monthLabel}</span>
          <button type="button" class="hero-plan-cal__step" data-cal-month-delta="1" aria-label="Next month"${canGoNextMonth() ? "" : " disabled"}>
            <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
          </button>
        </div>
        <div class="hero-plan-cal__weekdays" aria-hidden="true">
          ${WEEKDAY_SHORT.map((d) => `<span>${d}</span>`).join("")}
        </div>
        <div class="hero-plan-cal__days">${cells.join("")}</div>
        <p class="hero-plan-cal__hint">Tap your arrival day, then your departure day.</p>
        <div class="hero-plan-cal__actions">
          <button type="button" class="hero-plan-cal__flex" data-cal-clear>Clear dates</button>
          <button type="button" class="hero-plan-cal__apply" data-cal-done${state.dateStart ? "" : " disabled"}>Apply</button>
        </div>
      </div>`;
  }

  function renderTravelersChips() {
    sheetBody.classList.add("hero-plan-sheet__body--chips");
    sheetBody.innerHTML = `
      <div class="hero-plan-chips" role="listbox" aria-label="Group size">
        ${TRAVELERS.map(
          (t) =>
            `<button type="button" class="hero-plan-chips__item${state.travelers === t.value ? " is-selected" : ""}" role="option" data-pick-travelers="${t.value}" aria-selected="${state.travelers === t.value}">${t.label}</button>`
        ).join("")}
      </div>`;
  }

  sheetBody.addEventListener("click", (e) => {
    const circuitBtn = e.target.closest("[data-pick-circuit]");
    if (circuitBtn) {
      state.circuit = circuitBtn.dataset.pickCircuit;
      syncTriggers();
      closeSheet();
      return;
    }

    const dayBtn = e.target.closest("[data-pick-day]");
    if (dayBtn) {
      const iso = dayBtn.dataset.pickDay;
      if (!state.dateStart || (state.dateStart && state.dateEnd)) {
        state.dateStart = iso;
        state.dateEnd = null;
      } else if (parseIso(iso).getTime() < parseIso(state.dateStart).getTime()) {
        state.dateEnd = state.dateStart;
        state.dateStart = iso;
      } else {
        state.dateEnd = iso;
      }
      renderWhenCalendar();
      return;
    }

    if (e.target.closest("[data-cal-clear]")) {
      state.dateStart = null;
      state.dateEnd = null;
      state.month = "all";
      syncTriggers();
      renderWhenCalendar();
      return;
    }

    if (e.target.closest("[data-cal-done]") && state.dateStart) {
      if (!state.dateEnd) state.dateEnd = state.dateStart;
      applyDateFilterMonth();
      syncTriggers();
      closeSheet();
      return;
    }

    const monthNav = e.target.closest("[data-cal-month-delta]");
    if (monthNav && !monthNav.disabled) {
      const delta = Number(monthNav.dataset.calMonthDelta);
      const next = new Date(state.calYear, state.calMonth + delta, 1);
      state.calYear = next.getFullYear();
      state.calMonth = next.getMonth();
      renderWhenCalendar();
      return;
    }

    const travBtn = e.target.closest("[data-pick-travelers]");
    if (travBtn) {
      state.travelers = travBtn.dataset.pickTravelers;
      syncTriggers();
      closeSheet();
    }
  });

  sheet.querySelector("[data-sheet-close]")?.addEventListener("click", closeSheet);
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) closeSheet();
  });
  sheet.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeSheet();
  });

  root.querySelectorAll("[data-sheet-open]").forEach((btn) => {
    btn.addEventListener("click", () => openSheet(btn.getAttribute("data-sheet-open")));
  });

  syncTriggers();

  function pulseSubmit(btn) {
    if (!btn) return;
    btn.classList.add("is-searching");
    window.setTimeout(() => btn.classList.remove("is-searching"), 520);
  }

  const planTripUrl = prefix + "plan-your-trip/index.html";

  function persistTripPrefs() {
    try {
      sessionStorage.setItem("eb_safari_travelers", state.travelers);
      sessionStorage.setItem("eb_safari_circuit", state.circuit);
      if (state.dateStart) {
        sessionStorage.setItem("eb_safari_arrival", state.dateStart);
        sessionStorage.setItem("eb_safari_departure", state.dateEnd || state.dateStart);
      } else {
        sessionStorage.removeItem("eb_safari_arrival");
        sessionStorage.removeItem("eb_safari_departure");
      }
    } catch {
      /* ignore */
    }
  }

  function buildPlanTripEnquiryUrl() {
    const params = new URLSearchParams();
    params.set("source", "find-my-safari");
    params.set("interest", "birding");
    if (state.circuit && state.circuit !== "all") params.set("circuit", state.circuit);
    if (state.dateStart) {
      params.set("arrival", state.dateStart);
      params.set("departure", state.dateEnd || state.dateStart);
    }
    if (state.travelers) params.set("travelers", state.travelers);
    return `${planTripUrl}?${params.toString()}`;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    applyDateFilterMonth();
    syncFormFields();
    pulseSubmit(form.querySelector(".hero-plan-card__cta"));
    persistTripPrefs();
    const href = buildPlanTripEnquiryUrl();
    window.setTimeout(() => {
      location.href = href;
    }, 220);
  });
})();