/**
 * Build content/site-gallery.json from assets/images/main images (folder labels in filenames).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const mainDir = path.join(root, "assets", "images", "main images");
const outPath = path.join(root, "content", "site-gallery.json");
const PREFIX = "assets/images/main images";

const IMAGE_RE = /\.(jpe?g|png|webp|gif)$/i;

const SECTION_RULES = [
  { id: "in-the-field", match: /^(in-filed|in-field)/i, eyebrow: "In the field", title: "In the field" },
  { id: "moments", match: /^moments/i, eyebrow: "Safari moments", title: "Moments on route" },
  { id: "route-highlights", match: /^slideshow/i, eyebrow: "On route", title: "Highlights from the bush" },
  { id: "wildlife", match: /(impala|kudu|eland|mongoose|springer|wildlife)/i, eyebrow: "Wildlife", title: "Wildlife on safari" },
  { id: "featured", match: /upper-section|diamond/i, eyebrow: "Featured", title: "Featured frames" },
];

const DEFAULT_SECTION = { id: "tanzania-scenes", eyebrow: "Tanzania", title: "Scenes from the bush" };

const PUBLIC_ALT = "Tanzania birding and safari – Endemic Birds Tanzania";

function sectionFor(file) {
  const base = path.basename(file);
  for (const rule of SECTION_RULES) {
    if (rule.match.test(base)) return rule;
  }
  return DEFAULT_SECTION;
}

function rel(file) {
  return `${PREFIX}/${file}`.replace(/\\/g, "/");
}

const sectionsMap = new Map();

if (fs.existsSync(mainDir)) {
  const files = fs
    .readdirSync(mainDir)
    .filter((f) => IMAGE_RE.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  for (const file of files) {
    const rule = sectionFor(file);
    if (!sectionsMap.has(rule.id)) {
      sectionsMap.set(rule.id, {
        id: rule.id,
        eyebrow: rule.eyebrow,
        title: rule.title,
        images: [],
      });
    }
    sectionsMap.get(rule.id).images.push({
      src: rel(file),
      alt: PUBLIC_ALT,
    });
  }
}

const sectionOrder = ["in-the-field", "moments", "route-highlights", "tanzania-scenes", "wildlife", "featured"];
const sections = sectionOrder
  .map((id) => sectionsMap.get(id))
  .filter(Boolean)
  .concat([...sectionsMap.values()].filter((s) => !sectionOrder.includes(s.id)));

const total = sections.reduce((n, s) => n + s.images.length, 0);

const doc = {
  generatedAt: new Date().toISOString(),
  source: PREFIX,
  totalImages: total,
  page: {
    eyebrow: "Gallery",
    title: "Safari & field photography",
    lead: "Real frames from our routes – grouped by how we label files in the field archive. No stock fillers.",
  },
  sections,
};

fs.writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`, "utf8");
console.log(`Site gallery: ${total} images in ${sections.length} sections → content/site-gallery.json`);