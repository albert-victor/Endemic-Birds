(function () {
  function bindAccordions(root) {
    root.querySelectorAll("[data-mdemo-acc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const group = btn.closest(".mdemo-group");
        if (!group) return;
        const sub = group.querySelector(".mdemo-sub");
        const open = group.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        if (sub) sub.hidden = !open;
      });
    });
  }

  document.querySelectorAll(".mdemo-drawer").forEach(bindAccordions);

  const picker = document.querySelector("[data-mdemo-picker]");
  const cards = document.querySelectorAll(".mdemo-card[data-mdemo-id]");
  const mq = window.matchMedia("(max-width: 719px)");

  function syncPicker() {
    if (!mq.matches) {
      cards.forEach((c) => {
        c.removeAttribute("data-mdemo-active");
        c.hidden = false;
      });
      return;
    }
    const active =
      picker?.querySelector('[aria-pressed="true"]')?.getAttribute("data-mdemo-pick") || "a";
    cards.forEach((c) => {
      const on = c.getAttribute("data-mdemo-id") === active;
      c.toggleAttribute("data-mdemo-active", on);
      c.hidden = !on;
    });
  }

  picker?.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      picker.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      syncPicker();
    });
  });

  mq.addEventListener("change", syncPicker);
  syncPicker();
})();