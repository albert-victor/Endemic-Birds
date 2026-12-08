import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP = new Set(["demo", "node_modules", ".git"]);
const re = /(<script src="[^"]*site-loader\.js"><\/script>)(?:\s*<\/div>\s*)+/gi;

function walk(dir, files = []) {
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, name.name);
    if (name.isDirectory()) {
      if (SKIP.has(name.name)) continue;
      walk(full, files);
    } else if (name.name.endsWith(".html")) files.push(full);
  }
  return files;
}

let n = 0;
for (const file of walk(root)) {
  const before = fs.readFileSync(file, "utf8");
  const after = before.replace(re, "$1\n");
  if (after !== before) {
    fs.writeFileSync(file, after, "utf8");
    n += 1;
  }
}
console.log(`Cleaned orphan divs in ${n} file(s).`);