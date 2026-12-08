/**
 * Resize & compress catalogue/** originals for web (card + modal sizes).
 * Outputs catalogue/_opt/{folder}/{basename}.webp and {basename}-lg.webp
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogueDir = path.join(root, "catalogue");
const CARD_WIDTH = 720;
const LARGE_WIDTH = 1280;
const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

function stemFile(filename) {
  let stem = filename;
  while (/\.(jpe?g|png|webp|avif)$/i.test(stem)) {
    stem = stem.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  }
  return stem;
}

function collectCatalogueFiles(dir, relBase = "") {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "_opt") continue;
    const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectCatalogueFiles(abs, rel));
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    out.push({ abs, rel });
  }
  return out;
}

async function writeIfStale(srcAbs, outAbs, width) {
  if (fs.existsSync(outAbs)) {
    const srcM = fs.statSync(srcAbs).mtimeMs;
    const outM = fs.statSync(outAbs).mtimeMs;
    if (outM >= srcM) return { skipped: true, bytes: fs.statSync(outAbs).size };
  }
  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  const pipeline = sharp(srcAbs).rotate().resize({ width, withoutEnlargement: true });
  await pipeline.webp({ quality: width <= CARD_WIDTH ? 80 : 82 }).toFile(outAbs);
  return { skipped: false, bytes: fs.statSync(outAbs).size };
}

async function main() {
  const files = collectCatalogueFiles(catalogueDir);
  let processed = 0;
  let skipped = 0;
  let beforeBytes = 0;
  let afterBytes = 0;

  for (const { abs, rel } of files) {
    const before = fs.statSync(abs).size;
    beforeBytes += before;
    const stem = stemFile(path.basename(rel));
    const folder = path.dirname(rel);
    const optFolder = path.join(catalogueDir, "_opt", folder);
    const cardOut = path.join(optFolder, `${stem}.webp`);
    const largeOut = path.join(optFolder, `${stem}-lg.webp`);

    const card = await writeIfStale(abs, cardOut, CARD_WIDTH);
    const large = await writeIfStale(abs, largeOut, LARGE_WIDTH);
    if (card.skipped && large.skipped) skipped += 1;
    else processed += 1;
    afterBytes += card.bytes + large.bytes;
  }

  console.log(
    `Catalogue images: ${files.length} sources, ${processed} updated, ${skipped} skipped (already fresh).`
  );
  console.log(
    `Approx total: ${(beforeBytes / 1024 / 1024).toFixed(1)} MB originals → ${(afterBytes / 1024 / 1024).toFixed(1)} MB webp variants.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});