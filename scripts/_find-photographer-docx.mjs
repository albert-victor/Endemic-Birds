import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import JSZip from "jszip";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

async function peek(filePath) {
  const zip = await JSZip.loadAsync(fs.readFileSync(filePath));
  const parts = [];
  for (const name of Object.keys(zip.files)) {
    if (!name.endsWith(".xml") || !name.startsWith("word/")) continue;
    const xml = await zip.file(name).async("string");
    const re = /<w:t[^>]*>([^<]*)<\/w:t>/g;
    let m;
    while ((m = re.exec(xml))) parts.push(m[1]);
  }
  return parts.join("\n");
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === ".git") continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.docx$/i.test(ent.name)) out.push(p);
  }
  return out;
}

const files = walk(root);
for (const file of files) {
  const text = await peek(file);
  if (/photographer|appreciation|contributors we thank/i.test(text) && !/guest reviews/i.test(text)) {
    console.log("MATCH:", file);
    console.log(text.slice(0, 800));
    console.log("---");
  }
}