/**
 * Copy & resize home page images from assets/images/main images → assets/images/home/
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = path.join(root, "assets", "images", "main images");
const outRoot = path.join(root, "assets", "images", "home");

const MAP = {
  "assets/images/home/hero/slide-birding-1.jpg": "slideshowed.JPG",
  "assets/images/home/hero/slide-birding-2.jpg": "slideshowed2.jpg",
  "assets/images/home/hero/slide-birding-3.jpg": "slideshow2.JPG",
  "assets/images/home/hero/slide-wildlife-1.jpg": "impala(baby).JPG",
  "assets/images/home/hero/slide-wildlife-hero.jpg": "impala(baby).JPG",
  "assets/images/home/diamond/upper-section-diamond.jpg": "upper-section-diamond.JPG",
  "assets/images/home/diamond/moments-01.jpg": "moments-01.JPG",
  "assets/images/home/diamond/moments-side.jpg": "moments3.jpg",
  "assets/images/home/moments/sticky-01.jpg": "moments02.JPG",
  "assets/images/home/moments/sticky-02.jpg": "_MG_6189.JPG",
  "assets/images/home/gallery/01.jpg": "_MG_8258.JPG",
  "assets/images/home/gallery/02.jpg": "_MG_8427.JPG",
  "assets/images/home/gallery/03.jpg": "_MG_9042.JPG",
  "assets/images/home/gallery/04.jpg": "_MG_9095.JPG",
  "assets/images/home/gallery/05.jpg": "_MG_9781.JPG",
  "assets/images/home/gallery/06.jpg": "_MG_9881.JPG",
  "assets/images/home/gallery/07.jpg": "IMG_6772.JPG",
  "assets/images/home/gallery/08.jpg": "IMG_6927.JPG",
};

function hasMagick() {
  try {
    execSync("magick -version", { stdio: "ignore" });
    return true;
  } catch {
    try {
      execSync("convert -version", { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  }
}

async function resize(src, dest, maxW) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    await sharp(src)
      .rotate()
      .resize({ width: maxW, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(dest);
    return;
  } catch {
    /* fall through */
  }
  const magick = hasMagick();
  if (magick) {
    const cmd = `magick "${src}" -auto-orient -resize ${maxW}x${Math.round(maxW * 0.7)}\\> -strip -quality 82 "${dest}"`;
    try {
      execSync(cmd, { stdio: "pipe" });
      return;
    } catch {
      /* fall through */
    }
  }
  fs.copyFileSync(src, dest);
}

const report = [];
for (const [rel, file] of Object.entries(MAP)) {
  const src = path.join(srcRoot, file);
  const dest = path.join(root, rel);
  if (!fs.existsSync(src)) {
    report.push({ rel, error: `missing source ${file}` });
    continue;
  }
  const maxW = rel.includes("/hero/") ? 1920 : rel.includes("/gallery/") ? 960 : 1200;
  const beforeBytes = fs.statSync(src).size;
  await resize(src, dest, maxW);
  const afterBytes = fs.statSync(dest).size;
  report.push({ rel, bytes: afterBytes, beforeBytes, source: file });
}

const manifest = {
  generatedAt: new Date().toISOString(),
  report,
};
fs.writeFileSync(path.join(root, "content", "home-images-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Built ${report.filter((r) => !r.error).length} home images`);
report.filter((r) => r.error).forEach((r) => console.error(r.rel, r.error));