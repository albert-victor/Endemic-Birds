import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const SKIP_DIR = new Set(["demo", "node_modules", ".git", "content"]);

function depthPrefix(depth) {
  return "../".repeat(depth);
}

function assetDepth(filePath) {
  const rel = path.relative(root, filePath).replace(/\\/g, "/");
  const dir = path.dirname(rel);
  if (dir === ".") return "";
  return depthPrefix(dir.split("/").length);
}

function shouldSkip(fullPath) {
  const rel = path.relative(root, fullPath).replace(/\\/g, "/");
  const top = rel.split("/")[0];
  if (SKIP_DIR.has(top)) return true;
  if (rel.includes("/demo/")) return true;
  return false;
}

function loaderBlock(prefix) {
  const p = prefix || "";
  return `${`
    <script src="${p}assets/js/site-loader-boot.js"></script>
    <div class="site-loader" data-site-loader data-loader-scope="auto" aria-hidden="true">
      <div class="site-loader-inner"></div>
    </div>
    <script src="${p}assets/js/loader-dots.js"></script>
    <script src="${p}assets/js/site-loader.js"></script>`}`.trim();
}

function stripAllLoader(html) {
  let n = html;
  n = n.replace(/<script>\s*document\.documentElement\.classList\.add\("is-loading"[\s\S]*?<\/script>\s*/gi, "");
  n = n.replace(/\s*<link rel="stylesheet" href="[^"]*site-loader-dots\.css" \/>\s*/gi, "\n");
  n = n.replace(/\s*<script src="[^"]*site-loader-boot\.js"><\/script>\s*/gi, "");
  n = n.replace(/\s*<div class="site-loader"[^>]*>\s*<div class="site-loader-inner"><\/div>\s*<\/div>\s*/gi, "");
  n = n.replace(/<\/div>\s*(?=<a class="skip-link")/gi, "");
  n = n.replace(/\s*<script src="[^"]*loader-dots\.js"><\/script>\s*/gi, "");
  n = n.replace(/\s*<script src="[^"]*site-loader\.js"><\/script>\s*/gi, "");
  return n;
}

function injectHeadCss(html, prefix) {
  const link = `    <link rel="stylesheet" href="${prefix}assets/css/site-loader-dots.css" />\n`;
  if (html.includes("site-loader-dots.css")) return html;
  return html.replace(/<\/head>/i, `${link}  </head>`);
}

function cleanOrphanDivsAfterLoader(html) {
  return html.replace(
    /(<script src="[^"]*site-loader\.js"><\/script>)(?:\s*<\/div>\s*)+/gi,
    "$1\n"
  );
}

function injectBodyLoader(html, prefix) {
  let next = stripAllLoader(html);
  next = cleanOrphanDivsAfterLoader(next);
  next = injectHeadCss(next, prefix);
  const block = loaderBlock(prefix);
  if (next.includes("data-site-loader")) return next;
  return next.replace(/(<body[^>]*>)/i, `$1\n${block}\n`);
}

function walk(dir, files = []) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) {
      if (shouldSkip(full)) continue;
      walk(full, files);
    } else if (name.name.endsWith(".html")) {
      if (!shouldSkip(full)) files.push(full);
    }
  }
  return files;
}

let updated = 0;
for (const file of walk(root)) {
  const prefix = assetDepth(file);
  const before = fs.readFileSync(file, "utf8");
  const after = injectBodyLoader(before, prefix);
  if (after !== before) {
    fs.writeFileSync(file, after, "utf8");
    updated += 1;
  }
}

console.log(`Site loader normalized on ${updated} HTML file(s).`);