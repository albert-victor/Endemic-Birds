import fs from "fs";

const file = process.argv[2];
const xml = fs.readFileSync(file, "utf8");
const cells = [];
const re = /<w:tc[^>]*>([\s\S]*?)<\/w:tc>/g;
let m;
while ((m = re.exec(xml))) {
  const inner = m[1];
  const tre = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  let t = "";
  let tm;
  while ((tm = tre.exec(inner))) t += tm[1];
  t = t
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
  if (t) cells.push(t);
}
for (const c of cells) console.log(c);
console.error(`TOTAL CELLS: ${cells.length}`);