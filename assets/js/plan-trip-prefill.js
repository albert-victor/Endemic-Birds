(function () {
  const form = document.querySelector("[data-inquiry-form]");
  if (!form) return;

  try {
    const arrival = sessionStorage.getItem("eb_safari_arrival");
    const departure = sessionStorage.getItem("eb_safari_departure");
    const travelers = sessionStorage.getItem("eb_safari_travelers");

    const arrivalEl = form.querySelector('[name="arrival_date"]');
    const departureEl = form.querySelector('[name="departure_date"]');
    const partyEl = form.querySelector('[name="party"]');

    if (arrival && arrivalEl && !arrivalEl.value) arrivalEl.value = arrival;
    if (departure && departureEl && !departureEl.value) departureEl.value = departure;

    if (travelers && partyEl && !partyEl.value) {
      const labels = { 1: "1 guest", 2: "2 guests", 3: "3 guests", 4: "4 guests", 5: "5+ guests" };
      partyEl.value = labels[travelers] || `${travelers} guests`;
    }
  } catch {
    /* ignore */
  }
})();