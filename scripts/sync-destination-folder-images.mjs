/**
 * Wire destinations/{slug}/* photos into content/*-sites.json (hero + gallery).
 * Merges alias folders (e.g. nyerere-national-park(birding) → nyerere-national-park).
 * Filenames with "wild" / "wildlife" set dual wildlife hero + experienceTypes on birding sites.
 * Updates content/wildlife-destinations.json when a matching slug has folder photos.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const destRoot = path.join(root, "destinations");
const ttbWildlifeRoot = path.join(root, "assets", "images", "wildlife", "destinations");

const SITE_FILES = [
  "southern-sites.json",
  "northern-sites.json",
  "western-sites.json",
  "birding-sites-extra.json",
];

/** Folder name on disk → canonical site slug in JSON */
const FOLDER_ALIASES = {
  "nyerere-national-park(birding)": "nyerere-national-park",
};

const DUAL_BIRDING_WILDLIFE_SLUGS = new Set([
  "serengeti-national-park",
  "ruaha-national-park",
  "nyerere-national-park",
  "mikumi-national-park",
  "katavi-national-park",
  "tarangire-national-park",
]);

/** Birding + wildlife slug but one shared hero for both profiles (no separate wild files). */
const SHARED_DUAL_HERO_SLUGS = new Set(["ruaha-national-park"]);

/** Wildlife profile hero when Tanzania Tourism assets exist on disk. */
const WILDLIFE_HERO_PREFER = {
  "katavi-national-park": "assets/images/wildlife/destinations/katavi-national-park/hero.jpg",
};

const IMAGE_RE = /\.(jpe?g|png|webp|gif|avif)$/i;

function mergeUniquePaths(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    for (const p of list || []) {
      if (!p || seen.has(p)) continue;
      seen.add(p);
      out.push(p);
    }
  }
  return out;
}

function isObviousBirdingPhoto(pathStr) {
  const base = path.basename(String(pathStr || "")).toLowerCase();
  if (!base || isWildlifeFilename(base)) return false;
  if (/^main\.jpe?g$/i.test(base) || /^card-image\.jpe?g$/i.test(base)) return false;
  if (/\([a-z]+ [a-z]+\)/i.test(base)) return true;
  return /chat|roller|babbler|hornbill|sunbird|weaver|thrush|kingfisher|warbler|eagle|falcon|shrike|flycatcher|turaco|bushrike|starling|pipit|cisticola|bee-eater|parrot|owl|vulture|lapwing|sandgrouse|guineafowl|spurfowl|francolin|bustard|heron|egret|stork|ibis|duck|goose|crane|barbet|woodpecker|drongo|oriole|tchagra|waxbill|firefinch|manakin|apalis|prinia|cuckoo|coucal|trogon|pigeon|dove|nightjar|swift|martin|wagtail|accentor|wheatear|robin|thrush|bulbul|greenbul|cameroon|malachite|bishop/.test(
    base
  );
}

function ttbWildlifePaths(slug) {
  const dir = path.join(ttbWildlifeRoot, slug);
  if (!fs.existsSync(dir)) return { hero: null, gallery: [] };
  const relTtb = (...parts) => rel("assets", "images", "wildlife", "destinations", ...parts);
  const heroFs = path.join(dir, "hero.jpg");
  const hero = fs.existsSync(heroFs) ? relTtb(slug, "hero.jpg") : null;
  const gallery = [];
  for (let i = 1; i <= 5; i++) {
    const name = `gallery-${i}.jpg`;
    if (fs.existsSync(path.join(dir, name))) gallery.push(relTtb(slug, name));
  }
  for (const f of listImageFiles(dir)) {
    if (f === "hero.jpg" || /^gallery-\d+\.jpg$/i.test(f)) continue;
    gallery.push(relTtb(slug, f));
  }
  return { hero, gallery };
}

function wildlifeGalleryFromFolder(slug, fromFolder) {
  if (!fromFolder) return [];
  const wild = fromFolder.wildPaths || [];
  if (wild.length) return wild;
  if (!DUAL_BIRDING_WILDLIFE_SLUGS.has(slug)) return fromFolder.gallery || [];
  return (fromFolder.gallery || []).filter((p) => !isObviousBirdingPhoto(p));
}

function rel(...parts) {
  return parts.join("/").replace(/\\/g, "/");
}

function isWildlifeFilename(name) {
  return /wild|wildlife/i.test(name);
}

function rankBirdingHero(name) {
  const l = name.toLowerCase();
  if (l === "card-image.jpg") return 0;
  if (l === "main image.jpg" || l === "main-image.jpg") return 1;
  if (l === "main.jpg") return 2;
  if (l === "large-section.jpg") return 3;
  if (/^hero/i.test(name)) return 4;
  if (isWildlifeFilename(name)) return 90;
  return 10;
}

function rankWildlifeHero(name) {
  const l = name.toLowerCase();
  if (/wild-main|wildlife-main/i.test(l)) return 0;
  if (/wild-main\.|wildlife-main\./i.test(name)) return 0;
  if (l.includes("wild-main")) return 1;
  if (/\-wild|wildlife/i.test(l)) return 2;
  if (/wild/i.test(l)) return 3;
  return 10;
}

function listImageFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => IMAGE_RE.test(f));
}

function foldersForSlug(slug) {
  const dirs = [path.join(destRoot, slug)];
  for (const [folder, target] of Object.entries(FOLDER_ALIASES)) {
    if (target === slug) dirs.push(path.join(destRoot, folder));
  }
  return dirs;
}

function folderSegmentForDir(dir) {
  return path.basename(dir);
}

function collectSlugImages(slug) {
  const seen = new Set();
  const items = [];
  for (const dir of foldersForSlug(slug)) {
    const segment = folderSegmentForDir(dir);
    for (const f of listImageFiles(dir)) {
      const key = `${segment}/${f}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({ file: f, segment });
    }
  }
  return items;
}

function itemPath(item) {
  return rel("destinations", item.segment, item.file);
}

function buildFromFolders(slug) {
  const items = collectSlugImages(slug);
  if (!items.length) return null;

  const pathByKey = Object.fromEntries(items.map((i) => [`${i.segment}/${i.file}`, itemPath(i)]));
  const pathFor = (item) => pathByKey[`${item.segment}/${item.file}`];

  const birdItem = (() => {
    const pool = items.filter((i) => !isWildlifeFilename(i.file));
    const ranked = (pool.length ? pool : items).sort((a, b) => {
      const dr = rankBirdingHero(a.file) - rankBirdingHero(b.file);
      if (dr !== 0) return dr;
      return a.file.localeCompare(b.file, undefined, { numeric: true });
    });
    return ranked[0];
  })();

  const wildItem = (() => {
    const pool = items.filter((i) => isWildlifeFilename(i.file));
    if (!pool.length) return null;
    return [...pool].sort((a, b) => {
      const dr = rankWildlifeHero(a.file) - rankWildlifeHero(b.file);
      if (dr !== 0) return dr;
      return a.file.localeCompare(b.file, undefined, { numeric: true });
    })[0];
  })();

  const wildPaths = items.filter((i) => isWildlifeFilename(i.file)).map(pathFor);
  const birdPaths = items.filter((i) => !isWildlifeFilename(i.file)).map(pathFor);

  const allGallery = [...birdPaths, ...wildPaths.filter((p) => !birdPaths.includes(p))];
  if (!allGallery.length) items.forEach((i) => allGallery.push(pathFor(i)));

  const dual = wildPaths.length > 0 || DUAL_BIRDING_WILDLIFE_SLUGS.has(slug);
  const birdHero = birdItem ? pathFor(birdItem) : allGallery[0];
  const ttb = ttbWildlifePaths(slug);
  const folderWildlifeGallery = wildlifeGalleryFromFolder(slug, {
    wildPaths,
    gallery: allGallery,
  });
  const mergedWildlifeGallery = mergeUniquePaths(folderWildlifeGallery, ttb.gallery);
  let wildlifeHero =
    WILDLIFE_HERO_PREFER[slug] ||
    (wildItem ? pathFor(wildItem) : null) ||
    ttb.hero ||
    wildPaths[0] ||
    mergedWildlifeGallery[0] ||
    null;
  if (SHARED_DUAL_HERO_SLUGS.has(slug)) wildlifeHero = birdHero;
  let birdingGallery = dual ? [...birdPaths] : [...allGallery];
  if (!birdingGallery.length && birdHero) birdingGallery = [birdHero];

  return {
    heroImage: birdHero,
    wildlifeHeroImage: wildlifeHero,
    gallery: birdingGallery,
    wildlifeGallery: mergedWildlifeGallery,
    wildPaths,
    experienceTypes: dual ? ["birding", "wildlife"] : ["birding"],
    imageStatus: "complete",
    heroImagePosition: "center 40%",
  };
}

function buildWildlifeDestinationMedia(slug, fromFolder, existingDest) {
  const ttb = ttbWildlifePaths(slug);
  const folderWildlife = wildlifeGalleryFromFolder(slug, fromFolder);
  const legacyTtb = (existingDest?.gallery || []).filter((p) =>
    String(p).includes("assets/images/wildlife/destinations/")
  );
  const gallery = mergeUniquePaths(folderWildlife, ttb.gallery, legacyTtb);
  let hero =
    WILDLIFE_HERO_PREFER[slug] ||
    fromFolder?.wildlifeHeroImage ||
    ttb.hero ||
    folderWildlife[0] ||
    existingDest?.heroImage ||
    gallery[0] ||
    null;
  if (SHARED_DUAL_HERO_SLUGS.has(slug)) {
    hero = fromFolder?.wildlifeHeroImage || fromFolder?.heroImage || hero;
  }
  if (hero && !gallery.includes(hero)) gallery.unshift(hero);
  return { heroImage: hero, gallery };
}

let patched = 0;
for (const file of SITE_FILES) {
  const jsonPath = path.join(root, "content", file);
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  for (const site of data.sites || []) {
    const fromFolder = buildFromFolders(site.slug);
    if (!fromFolder) continue;
    site.heroImage = fromFolder.heroImage;
    site.gallery = fromFolder.gallery;
    site.imageStatus = fromFolder.imageStatus;
    if (!site.heroImagePosition) site.heroImagePosition = fromFolder.heroImagePosition;
    if (fromFolder.wildlifeHeroImage) site.wildlifeHeroImage = fromFolder.wildlifeHeroImage;
    else if (SHARED_DUAL_HERO_SLUGS.has(site.slug)) site.wildlifeHeroImage = fromFolder.heroImage;
    if (fromFolder.wildlifeGallery?.length) site.wildlifeGallery = fromFolder.wildlifeGallery;
    else delete site.wildlifeGallery;
    if (fromFolder.experienceTypes?.includes("wildlife")) {
      site.experienceTypes = fromFolder.experienceTypes;
    } else if (site.experienceTypes) {
      delete site.experienceTypes;
    }
    patched += 1;
  }
  fs.writeFileSync(jsonPath, `${JSON.stringify(data, null, 2)}\n`);
}

const wildlifePath = path.join(root, "content", "wildlife-destinations.json");
let wildlifePatched = 0;
if (fs.existsSync(wildlifePath)) {
  const wildlife = JSON.parse(fs.readFileSync(wildlifePath, "utf8"));
  for (const dest of wildlife) {
    const fromFolder = buildFromFolders(dest.slug);
    const media = buildWildlifeDestinationMedia(dest.slug, fromFolder, dest);
    if (media.heroImage) dest.heroImage = media.heroImage;
    if (media.gallery?.length) dest.gallery = media.gallery;
    wildlifePatched += 1;
  }
  fs.writeFileSync(wildlifePath, `${JSON.stringify(wildlife, null, 2)}\n`);
}

console.log(
  `Updated ${patched} birding sites and ${wildlifePatched} wildlife destinations from destinations/{slug} folders.`
);