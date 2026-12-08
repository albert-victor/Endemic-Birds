(function () {
  const mount = document.querySelector("[data-travel-insurance-mount]");
  if (!mount) return;

  const prefix = window.__ASSET_PREFIX__ || "/";
  const asset = (p) => prefix + String(p).replace(/^\//, "");

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderTable(rows, col1Label, col2Label) {
    if (!rows?.length) return "";
    const head = `<thead><tr><th scope="col">${escapeHtml(col1Label)}</th><th scope="col">${escapeHtml(col2Label)}</th></tr></thead>`;
    const body = rows
      .map(
        (r) =>
          `<tr><td>${escapeHtml(r.col1)}</td><td>${escapeHtml(r.col2)}</td></tr>`
      )
      .join("");
    return `<div class="legal-table-wrap"><table class="legal-table">${head}<tbody>${body}</tbody></table></div>`;
  }

  fetch(asset("content/travel-insurance.json"))
    .then((r) => {
      if (!r.ok) throw new Error("missing travel-insurance.json");
      return r.json();
    })
    .then((data) => {
      const meta = data.meta || {};
      const sections = (data.sections || [])
        .map((sec) => {
          const paras = (sec.paragraphs || [])
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join("");
          const table = sec.table
            ? renderTable(
                sec.table,
                sec.number === "6" ? "Law" : "Name",
                sec.number === "6" ? "What it means for you" : "Role"
              )
            : "";
          return `<section class="legal-travel-insurance__block" aria-labelledby="ti-sec-${escapeHtml(sec.number)}">
            <h2 id="ti-sec-${escapeHtml(sec.number)}">${escapeHtml(sec.number)}. ${escapeHtml(sec.heading)}</h2>
            ${paras}
            ${table}
          </section>`;
        })
        .join("");

      const sources = (data.sources || [])
        .map((s) => `<li>${escapeHtml(s)}</li>`)
        .join("");
      const sourcesBlock = sources
        ? `<section class="legal-travel-insurance__sources" aria-labelledby="ti-sources-heading">
            <h2 id="ti-sources-heading">Sources</h2>
            <ul>${sources}</ul>
          </section>`
        : "";

      mount.innerHTML = `<div class="legal-travel-insurance">
          <p class="legal-travel-insurance__kicker">${escapeHtml(meta.company || "")}</p>
          <h2 class="legal-travel-insurance__title" id="travel-insurance-heading">${escapeHtml(meta.title || "Travel insurance")}</h2>
          ${meta.subtitle ? `<p class="legal-travel-insurance__meta">${escapeHtml(meta.subtitle)}</p>` : ""}
          ${meta.prepared ? `<p class="legal-travel-insurance__meta">${escapeHtml(meta.prepared)}</p>` : ""}
          ${meta.disclaimer ? `<p class="legal-travel-insurance__disclaimer" role="note">${escapeHtml(meta.disclaimer)}</p>` : ""}
          ${sections}
          ${sourcesBlock}
          <p class="legal-travel-insurance__cta"><a class="btn btn-solid" href="${asset("plan-your-trip/index.html")}">Enquire about your safari</a></p>
        </div>`;
      mount.removeAttribute("aria-busy");
    })
    .catch(() => {
      mount.innerHTML = "";
      mount.removeAttribute("aria-busy");
    });
})();