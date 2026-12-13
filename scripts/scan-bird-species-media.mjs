import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const speciesDir = path.join(root, "assets", "images", "species");
const catalogueDir = path.join(root, "catalogue");
const destinationsDir = path.join(root, "destinations");
const mediaPath = path.join(root, "content", "bird-species-media.json");
const indexPath = path.join(root, "content", "bird-species-index.json");

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

/** Prefer this catalogue filename as primary showcase hero (full bird in frame). */
const CATALOGUE_PRIMARY_FILE = {
  "balearica-regulorum": "_MG_5445.JPG",
  "falco-rupicoloides": "_MG_8245.JPG",
};

const CATALOGUE_DISPLAY_LABEL = {
  "laniarius-mufumbiri": "Papyrus gonolek – laniarius mufumbiri",
  "lissotis-melanogaster": "Black-bellied Bustard",
};

/** Old catalogue aliases – drop so showcase names match the folder mapping. */
const STALE_MEDIA_SLUGS = new Set(["ardeotis-kori", "laniarius-funebris"]);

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
  bustard: "lissotis-melanogaster",
  flamingo: "phoenicopterus-minor",
  hornbill: "tockus-alboterminatus",
  gonolek: "laniarius-mufumbiri",
  courser: "cursorius-rufus",
  "buff-bellied warbler": "phyllolais-pulchella",
};

const DESTINATION_FILE_SLUG_ALIASES = {
  "arnots chat": "myrmecocichla-arnotti",
  bohmsbeeeater5: "merops-boehmi",
  "bohms beeeater5": "merops-boehmi",
};

const SKIP_DEST_BASENAME = /^(main\d*|hero\d*)$/i;
const UUID_BASENAME = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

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

function optCataloguePaths(src) {
  const norm = String(src).replace(/\\/g, "/");
  if (!norm.startsWith("catalogue/") || norm.includes("/_opt/")) return {};
  const sub = norm.slice("catalogue/".length);
  const base = sub.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  const card = `catalogue/_opt/${base}.webp`;
  const large = `catalogue/_opt/${base}-lg.webp`;
  const extra = {};
  if (fs.existsSync(path.join(root, card))) extra.srcCard = card;
  if (fs.existsSync(path.join(root, large))) extra.srcLarge = large;
  return extra;
}

function imagesFromDir(baseRel, folderPath, commonName, speciesSlug = "") {
  const files = fs
    .readdirSync(folderPath)
    .filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
    .sort((a, b) => {
      const score = (name) => (name.startsWith("hero") ? 0 : name.startsWith("01") ? 1 : 2);
      return score(a) - score(b) || a.localeCompare(b);
    });
  const preferred = CATALOGUE_PRIMARY_FILE[speciesSlug];
  if (preferred) {
    const pi = files.findIndex((f) => f.toLowerCase() === preferred.toLowerCase());
    if (pi > 0) {
      const [hit] = files.splice(pi, 1);
      files.unshift(hit);
    }
  }
  if (!files.length) return [];
  return files.map((file, i) => {
    const rel = assetSrc(path.join(baseRel, file));
    const isHero = file.toLowerCase().startsWith("hero");
    return {
      src: rel,
      ...optCataloguePaths(rel),
      alt: commonName,
      verifiedPhoto: true,
      primary: isHero || i === 0,
      imageRole: "species",
    };
  });
}

function stemFromImageFilename(filename) {
  let stem = path.basename(filename);
  while (/\.(jpe?g|png|webp|avif)$/i.test(stem)) {
    stem = stem.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  }
  return stem;
}

function looksLikeSpeciesFilename(filename) {
  const stem = stemFromImageFilename(filename);
  if (UUID_BASENAME.test(stem)) return false;
  if (SKIP_DEST_BASENAME.test(stem)) return false;
  if (/wild\s*life|yerere\s*wild/i.test(stem) && !/(owl|chat|apalis|roller|bee|warbler|bustard)/i.test(stem)) {
    return false;
  }
  return stem.length >= 6;
}

function resolveImageFilenameToSlug(filename) {
  const norm = normalizeLabel(
    stemFromImageFilename(filename)
      .replace(/\([^)]*\)/g, " ")
      .replace(/,/g, " ")
  );
  const compact = norm.replace(/\s/g, "");
  if (DESTINATION_FILE_SLUG_ALIASES[norm]) return DESTINATION_FILE_SLUG_ALIASES[norm];
  if (DESTINATION_FILE_SLUG_ALIASES[compact]) return DESTINATION_FILE_SLUG_ALIASES[compact];

  for (const sp of speciesList) {
    const com = normalizeLabel(sp.commonName);
    if (!com || com.length < 6) continue;
    if (norm === com) return sp.slug;
    if (norm.includes(com) || com.includes(norm)) return sp.slug;
    const comCompact = com.replace(/\s/g, "");
    if (comCompact.length >= 10 && compact.includes(comCompact)) return sp.slug;
    const sci = normalizeLabel(sp.scientificName);
    if (sci.length >= 8 && norm.includes(sci)) return sp.slug;
  }
  return null;
}

function mergeImages(existing, incoming) {
  const out = [...(existing || [])];
  const bySrc = new Map(out.map((im) => [im.src, im]));
  for (const im of incoming) {
    const prev = bySrc.get(im.src);
    if (prev) {
      if (im.srcCard) prev.srcCard = im.srcCard;
      if (im.srcLarge) prev.srcLarge = im.srcLarge;
      if (im.alt) prev.alt = im.alt;
      continue;
    }
    out.push(im);
    bySrc.set(im.src, im);
  }
  if (out.length && !out.some((im) => im.primary)) out[0].primary = true;
  return out;
}

function normalizeCataloguePrimary(images, slug) {
  if (!images?.length) return images;
  const want = CATALOGUE_PRIMARY_FILE[slug];
  let pick = 0;
  if (want) {
    const stem = want.replace(/\.(jpe?g|png|webp|avif)$/i, "").toLowerCase();
    const hit = images.findIndex((im) => String(im.src || "").toLowerCase().includes(stem));
    if (hit >= 0) pick = hit;
  } else {
    const flagged = images.findIndex((im) => im.primary);
    if (flagged >= 0) pick = flagged;
  }
  if (pick > 0) {
    const [hero] = images.splice(pick, 1);
    images.unshift(hero);
  }
  images.forEach((im, i) => {
    im.primary = i === 0;
  });
  return images;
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
    if (!folder.isDirectory() || folder.name.startsWith(".") || folder.name === "_opt") continue;
    const slug = resolveCatalogueSlug(folder.name);
    if (!slug) {
      unlinkedFolders.push(`catalogue/${folder.name}`);
      continue;
    }
    const meta = indexBySlug[slug];
    const commonName = CATALOGUE_DISPLAY_LABEL[slug] || meta?.commonName || titleCase(slug);
    const folderPath = path.join(catalogueDir, folder.name);
    const images = imagesFromDir(path.join("catalogue", folder.name), folderPath, commonName, slug);
    if (!images.length) continue;
    const prev = bySlug[slug]?.images || [];
    bySlug[slug] = { images: mergeImages(prev, images) };
  }
}

if (fs.existsSync(destinationsDir)) {
  for (const dest of fs.readdirSync(destinationsDir, { withFileTypes: true })) {
    if (!dest.isDirectory() || dest.name.startsWith(".")) continue;
    const destPath = path.join(destinationsDir, dest.name);
    for (const entry of fs.readdirSync(destPath, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!IMAGE_EXT.has(ext)) continue;
      if (!looksLikeSpeciesFilename(entry.name)) continue;
      const slug = resolveImageFilenameToSlug(entry.name);
      if (!slug) {
        unlinkedFolders.push(`destinations/${dest.name}/${entry.name}`);
        continue;
      }
      const meta = indexBySlug[slug];
      const commonName = meta?.commonName || titleCase(slug);
      const rel = assetSrc(path.join("destinations", dest.name, entry.name));
      const incoming = [
        {
          src: rel,
          ...optCataloguePaths(rel),
          alt: commonName,
          verifiedPhoto: true,
          primary: false,
          imageRole: "species",
        },
      ];
      const prev = bySlug[slug]?.images || [];
      bySlug[slug] = { images: mergeImages(prev, incoming) };
    }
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
for (const slug of STALE_MEDIA_SLUGS) {
  delete mergedBySlug[slug];
}
for (const [slug, pack] of Object.entries(bySlug)) {
  const images = normalizeCataloguePrimary(mergeImages(mergedBySlug[slug]?.images, pack.images), slug);
  mergedBySlug[slug] = { images };
}

const out = {
  schemaVersion: "1.1.0",
  updatedAt: new Date().toISOString().slice(0, 10),
  folderConvention:
    "assets/images/species/{slug}/, catalogue/{label}/, and species-named files under destinations/{site}/",
  namingHints: [
    "Folder name must match species slug from content/bird-species-index.json",
    "catalogue/ subfolders map by common name (e.g. ruaha chat → myrmecocichla-collaris)",
    "destinations/ photos link when the file name matches the species common or scientific name",
    "Run npm run optimize:catalogue before scan when adding heavy originals under catalogue/",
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