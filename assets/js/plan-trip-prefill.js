(function () {
  const CIRCUIT_TO_REGION = {
    Northern: "Northern Tanzania",
    Southern: "Southern miombo",
    Eastern: "Eastern Arc forests",
    Western: "Western lakes & forests",
    "North West": "North West Tanzania",
  };

  const CIRCUIT_LABELS = {
    all: "All destinations",
    Northern: "Northern circuit",
    Southern: "Southern circuit",
    Eastern: "Eastern Arc",
    Western: "Western lakes",
    "North West": "North West",
  };

  const TRAVELER_PARTY = {
    1: "1 guest",
    2: "2 guests",
    3: "3 guests",
    4: "4 guests",
    5: "5+ guests",
  };

  function parseIso(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function tripDurationDays(arrival, departure) {
    if (!arrival) return null;
    const end = departure || arrival;
    const ms = parseIso(end).getTime() - parseIso(arrival).getTime();
    const days = Math.floor(ms / 86400000) + 1;
    return days > 0 ? days : 1;
  }

  function readStored(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function setSelectByText(select, text) {
    if (!select || !text) return;
    for (const opt of select.options) {
      if (opt.value === text || opt.textContent.trim() === text) {
        select.value = opt.value || opt.text;
        return;
      }
    }
  }

  function applyFindMySafariPrefill(form) {
    const params = new URLSearchParams(location.search);
    const fromHero = params.get("source") === "find-my-safari";

    const circuit = params.get("circuit") || readStored("eb_safari_circuit");
    const travelers = params.get("travelers") || readStored("eb_safari_travelers");
    const arrival = params.get("arrival") || readStored("eb_safari_arrival");
    const departure = params.get("departure") || readStored("eb_safari_departure");

    const arrivalEl = form.querySelector('[name="arrival_date"]');
    const departureEl = form.querySelector('[name="departure_date"]');
    const partyEl = form.querySelector('[name="party"]');
    const regionEl = form.querySelector('[name="region"]');
    const messageEl = form.querySelector('[name="message"]');
    const subjectEl = form.querySelector('[name="_subject"]');

    if (arrival && arrivalEl && !arrivalEl.value) arrivalEl.value = arrival;
    if (departure && departureEl && !departureEl.value) departureEl.value = departure;

    if (circuit && circuit !== "all") {
      setSelectByText(regionEl, CIRCUIT_TO_REGION[circuit]);
    } else if (fromHero && regionEl && !regionEl.value) {
      setSelectByText(regionEl, "Multi-region");
    }

    if (partyEl && !partyEl.value.trim()) {
      const guestLabel = TRAVELER_PARTY[travelers] || (travelers ? `${travelers} guests` : "");
      const days = tripDurationDays(arrival, departure);
      if (days && guestLabel) partyEl.value = `${days} days, ${guestLabel}`;
      else if (guestLabel) partyEl.value = guestLabel;
      else if (days) partyEl.value = `${days} days`;
    }

    if (fromHero && subjectEl) {
      subjectEl.value = "Find my safari enquiry – Endemic Birds website";
    }

    if (fromHero && messageEl && !messageEl.value.trim()) {
      const lines = ["Safari preferences (from homepage planner):"];
      if (circuit && circuit !== "all") lines.push(`• Region: ${CIRCUIT_LABELS[circuit] || circuit}`);
      else lines.push("• Region: Open to suggestions");
      if (arrival) {
        const end = departure || arrival;
        lines.push(`• Travel dates: ${arrival}${end !== arrival ? ` to ${end}` : ""}`);
      } else lines.push("• Travel dates: Flexible / to be confirmed");
      if (travelers) lines.push(`• Group size: ${TRAVELER_PARTY[travelers] || travelers + " guests"}`);
      lines.push("", "Please propose matching routes and availability.");
      messageEl.value = lines.join("\n");
    }

    if (fromHero) {
      form.dataset.prefillSource = "find-my-safari";
      showFindSafariNotice(form);
      const nameEl = form.querySelector('[name="name"]');
      if (nameEl) {
        window.requestAnimationFrame(() => {
          nameEl.focus({ preventScroll: false });
          nameEl.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      }
    }
  }

  function showFindSafariNotice(form) {
    const card = form.closest(".booking-card");
    if (!card || card.querySelector("[data-find-safari-notice]")) return;
    const notice = document.createElement("div");
    notice.className = "booking-prefill-notice";
    notice.setAttribute("data-find-safari-notice", "");
    notice.innerHTML =
      "<p><strong>Your safari choices are filled in.</strong> Add your name and email, check the details, then send enquiry.</p>";
    card.insertBefore(notice, form);
  }

  function applySessionDates(form) {
    const arrival = readStored("eb_safari_arrival");
    const departure = readStored("eb_safari_departure");
    const travelers = readStored("eb_safari_travelers");
    const arrivalEl = form.querySelector('[name="arrival_date"]');
    const departureEl = form.querySelector('[name="departure_date"]');
    const partyEl = form.querySelector('[name="party"]');
    if (arrival && arrivalEl && !arrivalEl.value) arrivalEl.value = arrival;
    if (departure && departureEl && !departureEl.value) departureEl.value = departure;
    if (travelers && partyEl && !partyEl.value.trim()) {
      partyEl.value = TRAVELER_PARTY[travelers] || `${travelers} guests`;
    }
  }

  function run() {
    const form = document.querySelector("[data-inquiry-form]");
    if (!form) return;
    applySessionDates(form);
    applyFindMySafariPrefill(form);
  }

  document.addEventListener("site:layout-ready", run);
  if (document.querySelector("[data-inquiry-form]")) run();
})();