/**
 * Compress & resize assets/images/main images/* used on site (gallery, heroes, endemic pool).
 * Outputs assets/images/main-images-opt/{name}.jpg + .webp and content/main-images-opt-manifest.json.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srcDir = path.join(root, "assets", "images", "main images");
const outDir = path.join(root, "assets", "images", "main-images-opt");
const manifestPath = path.join(root, "content", "main-images-opt-manifest.json");

const SRC_PREFIX = "assets/images/main images/";
const OPT_PREFIX = "assets/images/main-images-opt/";

const HERO_NAME_RE = /^(slideshow|_MG_9881|_MG_9042|upper-section|in-field1)/i;

function walkStrings(val, out) {
  if (typeof val === "string") {
    if (val.includes("main images/")) out.add(val);
    return;
  }
  if (Array.isArray(val)) val.forEach((v) => walkStrings(v, out));
  else if (val && typeof val === "object") Object.values(val).forEach((v) => walkStrings(v, out));
}

function collectUsedMainImageRefs() {
  const refs = new Set();
  const jsonFiles = [
    path.join(root, "content", "site-gallery.json"),
    path.join(root, "content", "endemic-images.json"),
    path.join(root, "content", "site.json"),
    path.join(root, "content", "about.json"),
    path.join(root, "content", "home.json"),
  ];
  for (const f of jsonFiles) {
    if (!fs.existsSync(f)) continue;
    walkStrings(JSON.parse(fs.readFileSync(f, "utf8")), refs);
  }
  refs.add(`${SRC_PREFIX}_MG_6189.JPG`);
  refs.add(`${SRC_PREFIX}in-field1.jpg`);

  const files = new Set();
  for (const ref of refs) {
    if (!ref.startsWith(SRC_PREFIX)) continue;
    const base = ref.slice(SRC_PREFIX.length);
    if (base) files.add(base);
  }
  if (fs.existsSync(srcDir)) {
    for (const f of fs.readdirSync(srcDir)) {
      if (/\.(jpe?g|png|webp|gif)$/i.test(f)) files.add(f);
    }
  }
  return files;
}

function maxWidthForFile(base) {
  if (HERO_NAME_RE.test(base)) return 1920;
  return 1280;
}

async function optimizeOne(base) {
  const srcPath = path.join(srcDir, base);
  if (!fs.existsSync(srcPath)) {
    return { base, error: "missing source" };
  }
  const beforeBytes = fs.statSync(srcPath).size;
  const maxW = maxWidthForFile(base);
  fs.mkdirSync(outDir, { recursive: true });

  const jpgName = base.replace(/\.(jpe?g|png|webp)$/i, ".jpg");
  const jpgOut = path.join(outDir, jpgName);
  const webpOut = path.join(outDir, jpgName.replace(/\.jpg$/i, ".webp"));

  const pipeline = sharp(srcPath).rotate().resize({ width: maxW, withoutEnlargement: true });
  await pipeline.clone().jpeg({ quality: 82, mozjpeg: true }).toFile(jpgOut);
  await pipeline.clone().webp({ quality: 82 }).toFile(webpOut);

  const afterJpeg = fs.statSync(jpgOut).size;
  const afterWebp = fs.statSync(webpOut).size;
  return {
    base,
    beforeBytes,
    afterJpegBytes: afterJpeg,
    afterWebpBytes: afterWebp,
    maxWidth: maxW,
    src: `${SRC_PREFIX}${base}`,
    jpeg: `${OPT_PREFIX}${jpgName}`,
    webp: `${OPT_PREFIX}${jpgName.replace(/\.jpg$/i, ".webp")}`,
    savedJpeg: beforeBytes - afterJpeg,
    savedPct: Math.round((1 - afterJpeg / beforeBytes) * 100),
  };
}

function formatMb(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

const used = [...collectUsedMainImageRefs()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
console.log(`Optimizing ${used.length} referenced main-image files…`);

const results = [];
let beforeTotal = 0;
let afterJpegTotal = 0;
let afterWebpTotal = 0;

for (const base of used) {
  try {
    const r = await optimizeOne(base);
    results.push(r);
    if (r.beforeBytes) {
      beforeTotal += r.beforeBytes;
      afterJpegTotal += r.afterJpegBytes;
      afterWebpTotal += r.afterWebpBytes;
    }
  } catch (e) {
    results.push({ base, error: String(e.message || e) });
  }
}

const ok = results.filter((r) => !r.error);
const manifest = {
  generatedAt: new Date().toISOString(),
  sourceDir: SRC_PREFIX,
  outputDir: OPT_PREFIX,
  fileCount: ok.length,
  beforeTotalBytes: beforeTotal,
  afterJpegTotalBytes: afterJpegTotal,
  afterWebpTotalBytes: afterWebpTotal,
  savedBytes: beforeTotal - afterJpegTotal,
  savedPercent: beforeTotal ? Math.round((1 - afterJpegTotal / beforeTotal) * 100) : 0,
  files: results,
};

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log("\n── Before / after (referenced main images) ──");
console.log(`Files:     ${ok.length}`);
console.log(`Original:  ${formatMb(beforeTotal)} (${beforeTotal.toLocaleString()} bytes)`);
console.log(`JPEG opt:  ${formatMb(afterJpegTotal)} (${afterJpegTotal.toLocaleString()} bytes) – ${manifest.savedPercent}% smaller`);
console.log(`WebP opt:  ${formatMb(afterWebpTotal)} (${afterWebpTotal.toLocaleString()} bytes)`);
console.log(`Manifest:  content/main-images-opt-manifest.json`);

const errors = results.filter((r) => r.error);
if (errors.length) {
  console.log(`\n${errors.length} errors:`);
  errors.slice(0, 8).forEach((r) => console.log(`  - ${r.base}: ${r.error}`));
}