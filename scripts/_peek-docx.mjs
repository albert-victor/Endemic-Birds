import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import JSZip from "jszip";

const file = process.argv[2];
const buf = fs.readFileSync(file);
const zip = await JSZip.loadAsync(buf);
const xml = await zip.file("word/document.xml")?.async("string");
const chunks = xml.split("</w:p>");
for (const c of chunks) {
  let t = "";
  const re = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  let m;
  while ((m = re.exec(c))) t += m[1];
  t = t.trim();
  if (t) console.log(t);
}