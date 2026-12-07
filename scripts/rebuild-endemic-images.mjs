/**
 * Rebuild content/endemic-images.json + patch JSON refs:
 * keep endemics/* that still exist on disk; replace missing with assets/images/main images/*.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const endemicsDir = path.join(root, "endemics");
const destRoot = path.join(root, "destinations");
const mainDir = path.join(root, "assets", "images", "main images");
const MAIN_PREFIX = "assets/images/main images";

const LEGACY_MAP = {
  "endemics/slideshow-main.jpg": "slideshowed.JPG",
  "endemics/first-slideshow.jpg": "slideshowed2.jpg",
  "endemics/perfect-moment-bird-watching-1536x872.jpg": "in-field1.jpg",
  "endemics/lilac-breasted-roller-birding-safari-768x602.jpg": "_MG_9042.JPG",
  "endemics/hero-MG_7124-scaled.jpg": "_MG_9881.JPG",
  "endemics/hamerkop-bird-river-tanzania-1536x872.jpg": "IMG_6772.JPG",
  "endemics/kori-bustard-serengeti-savannah-1536x872.jpg": "greater Kudu.JPG",
  "endemics/flamingos-lake-arusha-1536x872.jpg": "IMG_8728.JPG",
  "endemics/serengeti-birds-tanzania-joy-tours.webp": "slideshow2.JPG",
  "endemics/Tanzania-Bird-Watching-Safaris-1536x862.jpg": "slideshow3.JPG",
  "endemics/arusha park.jpg": "IMG_8615.JPG",
  "endemics/western-destination.jpg": "_MG_7899.JPG",
  "endemics/southern-destination.jpg": "_MG_8290.JPG",
  "endemics/slideshow2.jpg": "slideshow2.JPG",
  "endemics/slideshow3.jpg": "slideshow3.JPG",
  "endemics/slide4.jpg": "slideshowed2.jpg",
  "endemics/european-bee-eater-bee-ea.jpeg": "IMG_8740.JPG",
  "endemics/yellow-billed-stork-closeup-tanzania-768x602.jpg": "_MG_8534.JPG",
  "endemics/pelican-lake-natron-768x602.jpg": "IMG_8716.JPG",
  "endemics/arusha.jpg": "IMG_8605.JPG",
  "endemics/FOOTER.jpg": "_MG_6189.JPG",
};

function existsEndemic(rel) {
  if (!rel.startsWith("endemics/")) return false;
  return fs.existsSync(path.join(endemicsDir, rel.slice("endemics/".length)));
}

function mainPath(file) {
  return `${MAIN_PREFIX}/${file}`;
}

function resolveRef(rel) {
  if (!rel || typeof rel !== "string") return rel;
  if (!rel.startsWith("endemics/")) return rel;
  if (existsEndemic(rel)) return rel;
  const mapped = LEGACY_MAP[rel];
  if (mapped && fs.existsSync(path.join(mainDir, mapped))) return mainPath(mapped);
  const files = fs.readdirSync(mainDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  files.sort((a, b) => a.localeCompare(b));
  if (!files.length) return rel;
  let h = 0;
  for (let i = 0; i < rel.length; i++) h = (h * 31 + rel.charCodeAt(i)) | 0;
  return mainPath(files[Math.abs(h) % files.length]);
}

const catalogPath = path.join(root, "content", "endemic-images.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

catalog.footer = resolveRef(catalog.footer || "endemics/FOOTER.jpg");
catalog.pool = [...new Set((catalog.pool || []).map(resolveRef))];

const mainFiles = fs
  .readdirSync(mainDir)
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b));
for (const f of mainFiles) {
  const p = mainPath(f);
  if (!catalog.pool.includes(p)) catalog.pool.push(p);
}
for (const f of fs.readdirSync(endemicsDir)) {
  if (/\.(jpe?g|png|webp|gif)$/i.test(f)) {
    const p = `endemics/${f}`;
    if (!catalog.pool.includes(p)) catalog.pool.push(p);
  }
}

fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);

const sitePath = path.join(root, "content", "site.json");
const site = JSON.parse(fs.readFileSync(sitePath, "utf8"));
if (site.media) {
  site.media.homeHeroSlides = [
    "assets/images/home/hero/slide-birding-1.jpg",
    "assets/images/home/hero/slide-birding-2.jpg",
    "assets/images/home/hero/slide-birding-3.jpg",
    "assets/images/home/hero/slide-wildlife-1.jpg",
  ];
  site.media.footerBackground = catalog.footer;
  site.media.aboutHero = resolveRef(site.media.aboutHero);
  site.media.aboutInline = resolveRef(site.media.aboutInline);
  fs.writeFileSync(sitePath, `${JSON.stringify(site, null, 2)}\n`);
}

const homePath = path.join(root, "content", "home.json");
const home = JSON.parse(fs.readFileSync(homePath, "utf8"));

const CARD_SLUG_ALIAS = {
  "arusha-national-park": "arusha-national-park-birding",
  "ngorongoro-crater": "ngorongoro-birding",
};

const SLUG_FALLBACK_HERO = {
  "serengeti-national-park": "assets/images/northern-circuit/serengeti/hero.jpg",
  "arusha-national-park": "assets/images/wildlife/destinations/arusha-national-park/hero.jpg",
  "ngorongoro-crater": "assets/images/wildlife/destinations/ngorongoro-conservation-area/hero.jpg",
  "mahale-mountains-national-park": "assets/images/western-circuit/mahale/hero.jpg",
  "gombe-stream-national-park": "assets/images/western-circuit/gombe/hero.jpg",
  "nyerere-national-park": "assets/images/southern-circuit/nyerere/hero.jpg",
  "uluti-mountain": "assets/images/southern-circuit/uluti/hero.jpg",
  "mkomazi-national-park": "assets/images/northern-circuit/tarangire/hero.jpg",
  "ruaha-national-park": "assets/images/southern-circuit/ruaha/hero.jpg",
  "tarangire-national-park": "assets/images/northern-circuit/tarangire/hero.jpg",
};

function cardImageForSlug(slug) {
  const folderSlug = CARD_SLUG_ALIAS[slug] || slug;
  const dir = path.join(destRoot, folderSlug);
  if (!fs.existsSync(dir)) {
    return SLUG_FALLBACK_HERO[slug] || resolveRef("endemics/southern-destination.jpg");
  }
  const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  if (files.length) {
    const sorted = files.sort((a, b) => a.localeCompare(b));
    const pick =
      sorted.find((f) => /^card-image/i.test(f)) ||
      sorted.find((f) => /^large-section/i.test(f)) ||
      sorted[0];
    return `destinations/${folderSlug}/${pick}`;
  }
  return SLUG_FALLBACK_HERO[slug] || resolveRef("endemics/southern-destination.jpg");
}

for (const list of [home.birdingDestinations, home.wildlifeDestinations]) {
  if (!list) continue;
  for (const item of list) {
    if (item.image?.startsWith("endemics/") || item.image?.startsWith("assets/images/main images/")) {
      item.image = cardImageForSlug(item.slug);
    }
  }
}
if (home.stickyQuote?.image?.startsWith("endemics/")) {
  home.stickyQuote.image = resolveRef(home.stickyQuote.image);
}

fs.writeFileSync(homePath, `${JSON.stringify(home, null, 2)}\n`);

console.log(`endemic-images pool: ${catalog.pool.length} entries; footer → ${catalog.footer}`);