/**
 * Wire destinations/{slug}/* photos into content/*-sites.json (hero + gallery).
 * Skips folders with no images (e.g. south-pare-chome placeholder).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const destRoot = path.join(root, "destinations");

const SITE_FILES = [
  "southern-sites.json",
  "northern-sites.json",
  "western-sites.json",
  "birding-sites-extra.json",
];

const IMAGE_RE = /\.(jpe?g|png|webp|gif|avif)$/i;

function rel(...parts) {
  return parts.join("/").replace(/\\/g, "/");
}

function listImages(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => IMAGE_RE.test(f));
  const rank = (name) => {
    const l = name.toLowerCase();
    if (l === "card-image.jpg") return 0;
    if (l === "main image.jpg" || l === "main-image.jpg") return 1;
    if (l === "large-section.jpg") return 2;
    if (/^hero/i.test(name)) return 3;
    return 10;
  };
  return files.sort((a, b) => {
    const dr = rank(a) - rank(b);
    if (dr !== 0) return dr;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

function folderGallery(slug) {
  const files = listImages(path.join(destRoot, slug));
  if (!files.length) return null;
  const paths = files.map((f) => rel("destinations", slug, f));
  const hero =
    paths.find((p) => /card-image\.jpe?g$/i.test(p)) ||
    paths.find((p) => /large-section\.jpe?g$/i.test(p)) ||
    paths[0];
  return { heroImage: hero, gallery: paths };
}

let patched = 0;
for (const file of SITE_FILES) {
  const jsonPath = path.join(root, "content", file);
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  for (const site of data.sites || []) {
    const fromFolder = folderGallery(site.slug);
    if (!fromFolder) continue;
    site.heroImage = fromFolder.heroImage;
    site.gallery = fromFolder.gallery;
    site.imageStatus = "complete";
    if (!site.heroImagePosition) {
      site.heroImagePosition = "center 40%";
    }
    patched += 1;
  }
  fs.writeFileSync(jsonPath, `${JSON.stringify(data, null, 2)}\n`);
}

console.log(`Updated ${patched} birding sites from destinations/{slug} folders.`);