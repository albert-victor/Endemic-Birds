import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const legalDir = path.join(root, "content", "legal");

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderTable(table) {
  if (!table?.rows?.length) return "";
  const col1 = table.col1 || "Item";
  const col2 = table.col2 || "Detail";
  const head = `<thead><tr><th scope="col">${escapeHtml(col1)}</th><th scope="col">${escapeHtml(col2)}</th></tr></thead>`;
  const body = table.rows
    .map((r) => `<tr><td>${escapeHtml(r.col1)}</td><td>${escapeHtml(r.col2)}</td></tr>`)
    .join("");
  return `<div class="legal-table-wrap"><table class="legal-table">${head}<tbody>${body}</tbody></table></div>`;
}

function renderSection(sec) {
  let html = `<h2>${sec.heading}</h2>`;
  for (const p of sec.paragraphs || []) {
    html += `<p>${p}</p>`;
  }
  if (sec.list?.length) {
    html += `<ul>${sec.list.map((li) => `<li>${li}</li>`).join("")}</ul>`;
  }
  if (sec.table) html += renderTable(sec.table);
  for (const p of sec.after || []) {
    html += `<p>${p}</p>`;
  }
  return html;
}

function renderSummary(summary) {
  if (!summary?.items?.length) return "";
  const rows = summary.items
    .map(
      (row) =>
        `<div class="legal-summary__row"><dt>${row.label}</dt><dd>${row.value}</dd></div>`
    )
    .join("");
  return `<aside class="legal-summary" aria-labelledby="legal-summary-heading">
      <h2 class="legal-summary__title" id="legal-summary-heading">${summary.title || "The short version"}</h2>
      <dl class="legal-summary__list">${rows}</dl>
    </aside>`;
}

function renderPolicyBody(policy) {
  const lead = policy.lead ? `<p class="legal-lead">${policy.lead}</p>` : "";
  const intro = (policy.intro || []).map((p) => `<p>${p}</p>`).join("");
  const sections = (policy.sections || []).map(renderSection).join("\n");
  const hub = policy.hubLink
    ? `<p><a href="${policy.hubLink}">← Terms &amp; policies</a></p>`
    : "";
  const travelBlock = policy.travelInsuranceEmbed
    ? `<hr class="legal-travel-insurance-divider" aria-hidden="true" />
      <div data-travel-insurance-mount class="legal-travel-insurance-mount" aria-busy="true" aria-labelledby="travel-insurance-heading"></div>`
    : "";

  return `<p class="legal-updated"><strong>Last updated:</strong> ${escapeHtml(policy.lastUpdated)}</p>
      <h1>${policy.h1}</h1>
      ${lead}
      ${renderSummary(policy.summary)}
      ${intro}
      <h2 class="legal-prose__full-heading">More detail</h2>
      ${sections}
      ${travelBlock}
      ${hub}`;
}

function legalShell({ title, description, depth, bodyHtml, canonical, extraScripts = [] }) {
  const prefix = "../".repeat(depth);
  const canonicalTag = canonical
    ? `    <link rel="canonical" href="${escapeHtml(canonical)}" />\n`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
${canonicalTag}    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Marck+Script&display=swap" rel="stylesheet" />
    <link rel="icon" href="${prefix}assets/images/from-live-site/brand/bird-logo.png" />
    <link rel="stylesheet" href="${prefix}assets/css/styles.css" />
    <link rel="stylesheet" href="${prefix}assets/css/site-enhancements.css" />
  </head>
  <body class="has-grain" data-nav="about">
    <a class="skip-link" href="#main">Skip to main content</a>
    <div id="site-header"></div>
    <main id="main">
      <section class="section" style="padding-top: 7rem">
        <div class="container legal-prose">
          ${bodyHtml}
        </div>
      </section>
    </main>
    <div id="site-footer"></div>
    <script>window.__ASSET_PREFIX__ = "${prefix}";</script>
    <script src="${prefix}assets/js/layout.js" defer></script>
    <script src="${prefix}assets/js/motion.js" defer></script>
${extraScripts.map((s) => `    <script src="${prefix}${s}" defer></script>`).join("\n")}
    <script src="${prefix}assets/js/main.js" defer></script>
  </body>
</html>`;
}

const company = JSON.parse(fs.readFileSync(path.join(legalDir, "company.json"), "utf8"));
const baseUrl = company.website || "https://endemicbirds.co.tz";

const policyFiles = ["booking-terms.json", "cancellation-refund.json", "terms-of-service.json"];
let generated = 0;

for (const file of policyFiles) {
  const policy = JSON.parse(fs.readFileSync(path.join(legalDir, file), "utf8"));
  const outDir = path.join(root, policy.dir);
  fs.mkdirSync(outDir, { recursive: true });
  const canonical = `${baseUrl}/${policy.dir}/index.html`;
  const extraScripts = policy.travelInsuranceEmbed ? ["assets/js/travel-insurance-section.js"] : [];
  const html = legalShell({
    title: policy.meta.title,
    description: policy.meta.description,
    depth: policy.depth,
    bodyHtml: renderPolicyBody(policy),
    canonical,
    extraScripts,
  });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
  generated += 1;
}

console.log(`Generated ${generated} policy pages from content/legal/*.json.`);