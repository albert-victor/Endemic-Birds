import fs from "fs";
import path from "path";
import JSZip from "jszip";

const file = process.argv[2];
const zip = await JSZip.loadAsync(fs.readFileSync(file));
for (const name of Object.keys(zip.files).sort()) {
  if (!name.endsWith(".xml")) continue;
  if (!name.startsWith("word/")) continue;
  const xml = await zip.file(name).async("string");
  const re = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  let m;
  let parts = [];
  while ((m = re.exec(xml))) {
    const t = m[1].trim();
    if (t) parts.push(t);
  }
  if (parts.length) {
    console.log(`\n## ${name}`);
    console.log(parts.join("\n"));
  }
}