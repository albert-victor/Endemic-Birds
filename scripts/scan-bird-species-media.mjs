import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const speciesDir = path.join(root, "assets", "images", "species");
const catalogueDir = path.join(root, "catalogue");
const mediaPath = path.join(root, "content", "bird-species-media.json");
const indexPath = path.join(root, "content", "bird-species-index.json");

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

const CATALOGUE_SLUG_ALIASES = {
  "ruaha chat": "myrmecocichla-collaris",
  "arnot's chat": "myrmecocichla-arnotti",
  "black-loard babbler": "turdoides-gambiensis",
  "black-headed oriole": "oriolus-monacha",
  "grey-headed kingfisher": "halcyon-leucocephala",
  "grey-crowned crane": "balearica-regulorum",
  "greater kestrel": "falco-rupicoloides",
  "angola swallow": "hirundo-angolensis",
  "cardinal woodpecker": "dendropicos-fuscens",
  "fawn-collared lark": "calendulauda-alopex",
  "coqui francoline": "campocolinus-coqui",
  "chested banded plover": "charadrius-tricollaris",
  "chunting goshawk": "melierax-gabar",
  cormoant: "phalacrocorax-carbo",
  bustard: "ardeotis-kori",
  flamingo: "phoenicopterus-minor",
  hornbill: "tockus-alboterminatus",
  gonolek: "laniarius-funebris",
  courser: "cursorius-rufus",
};

function assetSrc(relFromRoot) {
  return relFromRoot.replace(/\\/g, "/");
}

let indexBySlug = {};
let speciesList = [];
if (fs.existsSync(indexPath)) {
  const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));
  indexBySlug = index.lookup?.bySlug || Object.fromEntries((index.species || []).map((s) => [s.slug, s]));
  speciesList = index.species || [];
}

function titleCase(slug) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeLabel(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[_']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveCatalogueSlug(folderName) {
  const norm = normalizeLabel(folderName);
  if (CATALOGUE_SLUG_ALIASES[norm]) return CATALOGUE_SLUG_ALIASES[norm];
  for (const sp of speciesList) {
    const com = normalizeLabel(sp.commonName);
    if (!com) continue;
    if (norm === com || norm.startsWith(com) || com.startsWith(norm)) return sp.slug;
  }
  return null;
}

function imagesFromDir(baseRel, folderPath, commonName) {
  const files = fs
    .readdirSync(folderPath)
    .filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
    .sort((a, b) => {
      const score = (name) => (name.startsWith("hero") ? 0 : name.startsWith("01") ? 1 : 2);
      return score(a) - score(b) || a.localeCompare(b);
    });
  if (!files.length) return [];
  return files.map((file, i) => {
    const rel = assetSrc(path.join(baseRel, file));
    const isHero = file.toLowerCase().startsWith("hero");
    return {
      src: rel,
      alt: commonName,
      verifiedPhoto: true,
      primary: isHero || i === 0,
      imageRole: "species",
    };
  });
}

function mergeImages(existing, incoming) {
  const out = [...(existing || [])];
  const seen = new Set(out.map((im) => im.src));
  for (const im of incoming) {
    if (!seen.has(im.src)) {
      seen.add(im.src);
      out.push(im);
    }
  }
  if (out.length && !out.some((im) => im.primary)) out[0].primary = true;
  return out;
}

const bySlug = {};
const unlinkedFolders = [];

if (fs.existsSync(speciesDir)) {
  for (const folder of fs.readdirSync(speciesDir, { withFileTypes: true })) {
    if (!folder.isDirectory() || folder.name.startsWith(".")) continue;
    const slug = folder.name;
    const folderPath = path.join(speciesDir, slug);
    const meta = indexBySlug[slug];
    const commonName = meta?.commonName || titleCase(slug);
    const images = imagesFromDir(path.join("assets", "images", "species", slug), folderPath, commonName);
    if (!images.length) continue;
    bySlug[slug] = { images };
    if (!meta) unlinkedFolders.push(slug);
  }
}

if (fs.existsSync(catalogueDir)) {
  for (const folder of fs.readdirSync(catalogueDir, { withFileTypes: true })) {
    if (!folder.isDirectory() || folder.name.startsWith(".")) continue;
    const slug = resolveCatalogueSlug(folder.name);
    if (!slug) {
      unlinkedFolders.push(`catalogue/${folder.name}`);
      continue;
    }
    const meta = indexBySlug[slug];
    const commonName = meta?.commonName || titleCase(slug);
    const folderPath = path.join(catalogueDir, folder.name);
    const images = imagesFromDir(path.join("catalogue", folder.name), folderPath, commonName);
    if (!images.length) continue;
    const prev = bySlug[slug]?.images || [];
    bySlug[slug] = { images: mergeImages(prev, images) };
  }
}

let prior = {};
if (fs.existsSync(mediaPath)) {
  try {
    prior = JSON.parse(fs.readFileSync(mediaPath, "utf8"));
  } catch {
    prior = {};
  }
}

const mergedBySlug = { ...(prior.bySlug || {}) };
for (const [slug, pack] of Object.entries(bySlug)) {
  mergedBySlug[slug] = {
    images: mergeImages(mergedBySlug[slug]?.images, pack.images),
  };
}

const out = {
  schemaVersion: "1.1.0",
  updatedAt: new Date().toISOString().slice(0, 10),
  folderConvention: "assets/images/species/{slug}/ and catalogue/{label}/",
  namingHints: [
    "Folder name must match species slug from content/bird-species-index.json",
    "catalogue/ subfolders map by common name (e.g. ruaha chat → myrmecocichla-collaris)",
    "Run npm run build:bird-index after changing checklists, then npm run scan:bird-media",
  ],
  bySlug: mergedBySlug,
  scan: {
    foldersScanned: Object.keys(bySlug).length,
    unlinkedFolders,
  },
};

fs.writeFileSync(mediaPath, `${JSON.stringify(out, null, 2)}\n`, "utf8");
console.log(`Updated ${Object.keys(mergedBySlug).length} species image sets → ${path.relative(root, mediaPath)}`);
if (unlinkedFolders.length) {
  console.warn("Unlinked folders:", unlinkedFolders.slice(0, 12).join(", "), unlinkedFolders.length > 12 ? "…" : "");
}