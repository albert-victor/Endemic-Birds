/**
 * Import content from assets/pages/*.docx (and legacy pages/) into site JSON.
 * - Guest reviews → content/home.json
 * - Photographers → content/photographers.json
 * - Travel insurance → content/travel-insurance.json (embedded on terms of service)
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import JSZip from "jszip";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pagesDirs = [path.join(root, "assets", "pages"), path.join(root, "pages")].filter((d) =>
  fs.existsSync(d)
);
const homePath = path.join(root, "content", "home.json");
const photographersPath = path.join(root, "content", "photographers.json");
const travelInsurancePath = path.join(root, "content", "travel-insurance.json");
const sitePath = path.join(root, "content", "site.json");

const GOOGLE_MAPS_REVIEWS_URL = "https://maps.app.goo.gl/UouZPy2fvotTgfrJ8?g_st=awb";

function normalizeDashes(s) {
  return String(s || "")
    .replace(/\u2014/g, "\u2013")
    .replace(/â€“/g, "\u2013")
    .replace(/â€"/g, "\u2013")
    .trim();
}

function decodeXml(s) {
  return normalizeDashes(
    s
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  );
}

async function docxParagraphs(filePath) {
  const buf = fs.readFileSync(filePath);
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) return [];
  const re = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  const paras = [];
  const chunks = xml.split("</w:p>");
  for (const chunk of chunks) {
    let current = "";
    let m;
    const localRe = new RegExp(re.source, re.flags);
    while ((m = localRe.exec(chunk))) {
      current += decodeXml(m[1]);
    }
    const line = normalizeDashes(current);
    if (line) paras.push(line);
  }
  return paras;
}

function findDocx(matcher) {
  for (const pagesDir of pagesDirs) {
    const files = fs.readdirSync(pagesDir).filter((f) => f.toLowerCase().endsWith(".docx"));
    const hit = files.find((f) => matcher(f.toLowerCase()));
    if (hit) return path.join(pagesDir, hit);
  }
  return null;
}

const REVIEWER_LOCALE = {
  "Philip Johnson": { country: "United States", countryCode: "US" },
  'Bush "Rab" Bode': { country: "United States", countryCode: "US" },
  "Bush “Rab” Bode": { country: "United States", countryCode: "US" },
  "Nao Ota": { country: "Japan", countryCode: "JP" },
  "Andrea Weinzierl": { country: "Germany", countryCode: "DE" },
  "Trevor Jones": { country: "United Kingdom", countryCode: "GB" },
  "Yuval Dax": { country: "Israel", countryCode: "IL" },
};

function isReviewMetaLine(line) {
  return (
    /reviews ·/i.test(line) ||
    /^\d+\s+reviews?$/i.test(line) ||
    /local guide ·/i.test(line) ||
    /^positive ·/i.test(line) ||
    !line.trim()
  );
}

function stripCurlyQuotes(s) {
  return String(s || "")
    .replace(/^[“"']+/, "")
    .replace(/[”"']+$/, "")
    .trim();
}

function parseGuestReviews(paras) {
  const fullIdx = paras.findIndex((p) => /^full reviews/i.test(p));
  const body = fullIdx >= 0 ? paras.slice(fullIdx + 1) : paras;

  /** @type {Array<Record<string, unknown>>} */
  const reviews = [];
  let i = 0;
  while (i < body.length) {
    const line = body[i];
    if (/^reviews are shown/i.test(line)) break;

    if (!/^Trip:/i.test(line)) {
      i += 1;
      continue;
    }

    const tour = line.replace(/^Trip:\s*/i, "").trim();
    let name = "";
    for (let j = i - 1; j >= 0; j -= 1) {
      const prev = body[j];
      if (isReviewMetaLine(prev)) continue;
      if (/^Trip:/i.test(prev) || /^[“"]/.test(prev)) break;
      name = prev;
      break;
    }
    i += 1;
    while (i < body.length && isReviewMetaLine(body[i])) i += 1;

    let text = "";
    if (i < body.length && /^[“"]/.test(body[i])) {
      text = stripCurlyQuotes(body[i]);
      i += 1;
    }

    if (!name || !text) continue;
    const locale = REVIEWER_LOCALE[name] || { country: "International guest", countryCode: "UN" };
    reviews.push({
      name,
      country: locale.country,
      countryCode: locale.countryCode,
      source: "Google",
      tour,
      date: "Google review",
      rating: 5,
      text,
    });
  }

  const highlightOrder = [
    "Philip Johnson",
    "Trevor Jones",
    "Yuval Dax",
    'Bush "Rab" Bode',
    "Bush “Rab” Bode",
    "Andrea Weinzierl",
    "Nao Ota",
  ];
  const rank = (n) => {
    const idx = highlightOrder.indexOf(n);
    return idx >= 0 ? idx : 99;
  };
  reviews.sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));

  const seen = new Set();
  return reviews.filter((r) => {
    if (seen.has(r.name)) return false;
    seen.add(r.name);
    return true;
  });
}

function parsePhotographersAppreciation(paras) {
  const listIdx = paras.findIndex((p) => /^our photographers/i.test(p));
  const headIdx = paras.findIndex((p) => /^a heartfelt thank you/i.test(p));

  const intro = [];
  const signOff = { quote: "", name: "", role: "" };

  if (headIdx >= 0) {
    const end = listIdx >= 0 ? listIdx : paras.length;
    for (let i = headIdx; i < end; i += 1) {
      const line = paras[i];
      if (/^our photographers/i.test(line)) break;
      if (/^life is short/i.test(line)) {
        signOff.quote = line;
        continue;
      }
      if (line === "Leons J. Mlawila" || /^Leons J\. Mlawila/.test(line)) {
        signOff.name = line;
        continue;
      }
      if (/^founder,/i.test(line)) {
        signOff.role = line;
        continue;
      }
      intro.push(line);
    }
  }

  /** @type {Array<{ name: string; bio: string; website: string }>} */
  const contributors = [];
  if (listIdx >= 0) {
    for (let i = listIdx + 1; i < paras.length; i += 1) {
      const line = paras[i];
      if (/^na\.?$/i.test(line) || /jina la mpiga picha/i.test(line)) continue;
      if (/^\d+$/.test(line.trim())) {
        const nameLine = paras[i + 1];
        if (nameLine && !/^\d+$/.test(nameLine) && !/jina la/i.test(nameLine)) {
          contributors.push({ name: nameLine.trim(), bio: "", website: "" });
        }
        continue;
      }
      if (/^[A-Za-z]/.test(line) && line.length > 2 && line.length < 80 && !/^\d/.test(line)) {
        if (!contributors.some((c) => c.name === line)) {
          contributors.push({ name: line.trim(), bio: "", website: "" });
        }
      }
    }
  }

  const title = headIdx >= 0 ? paras[headIdx] : "Photographers we thank";
  const bodyIntro = intro.filter(
    (p) =>
      p !== title &&
      p !== signOff.quote &&
      p !== signOff.name &&
      p !== signOff.role &&
      !/^life is short/i.test(p)
  );
  const lead = bodyIntro[0] || "";

  return { title, intro: bodyIntro, signOff, contributors, lead };
}

function fixColonSpacing(s) {
  return String(s || "").replace(/([a-zA-Z]):(?=[A-Za-z(])/g, "$1: ");
}

function parseTravelInsurance(paras) {
  const meta = {
    title: "Travel insurance",
    company: "",
    subtitle: "",
    prepared: "",
    disclaimer: "",
  };
  /** @type {Array<{ number: string; heading: string; paragraphs: string[]; table: Array<{ col1: string; col2: string }> | null }>} */
  const sections = [];
  /** @type {string[]} */
  const sources = [];

  let i = 0;
  while (i < paras.length) {
    const line = paras[i];
    if (line === "TRAVEL INSURANCE") {
      i += 1;
      continue;
    }
    if (line.startsWith("Endemic Birds")) {
      meta.company = line;
      i += 1;
      continue;
    }
    if (line.includes("Prepared")) {
      meta.prepared = line;
      i += 1;
      continue;
    }
    if (line.includes("Website content")) {
      meta.subtitle = line;
      i += 1;
      continue;
    }
    if (line.startsWith("Important:")) {
      meta.disclaimer = fixColonSpacing(line);
      i += 1;
      continue;
    }
    if (line === "Sources") {
      i += 1;
      while (i < paras.length) {
        sources.push(paras[i]);
        i += 1;
      }
      break;
    }

    const sec = line.match(/^(\d+)\.\s+(.+)$/);
    if (!sec) {
      i += 1;
      continue;
    }

    const section = { number: sec[1], heading: sec[2], paragraphs: [], table: null };
    i += 1;

    while (i < paras.length) {
      const next = paras[i];
      if (/^\d+\.\s+/.test(next)) break;
      if (next === "Sources") break;

      if ((next === "Name" && paras[i + 1] === "Role") || (next === "Law" && paras[i + 1]?.includes("means"))) {
        i += 2;
        const rows = [];
        while (i < paras.length) {
          const a = paras[i];
          if (!a || /^\d+\.\s+/.test(a) || a === "Sources") break;
          const b = paras[i + 1];
          if (b && !/^\d+\.\s+/.test(b) && b !== "Sources") {
            rows.push({ col1: a, col2: b });
            i += 2;
          } else {
            break;
          }
        }
        section.table = rows;
        continue;
      }

      section.paragraphs.push(fixColonSpacing(next));
      i += 1;
    }
    sections.push(section);
  }

  if (meta.disclaimer) meta.disclaimer = fixColonSpacing(meta.disclaimer);
  for (const sec of sections) {
    sec.paragraphs = sec.paragraphs.map(fixColonSpacing);
    if (sec.table) {
      sec.table = sec.table.map((r) => ({
        col1: fixColonSpacing(r.col1),
        col2: fixColonSpacing(r.col2),
      }));
    }
  }

  return { meta, sections, sources };
}

async function importGuestReviews() {
  const file =
    findDocx((f) => f.includes("guest") && f.includes("review")) ||
    findDocx((f) => f.includes("review") && f.includes("endemic"));
  if (!file) {
    console.warn("No guest reviews .docx – skipped reviews import.");
    return 0;
  }
  const paras = await docxParagraphs(file);
  const googleReviews = parseGuestReviews(paras);
  if (!googleReviews.length) {
    console.warn("Could not parse reviews from", path.basename(file));
    return 0;
  }

  const guestReviewsPath = path.join(root, "content", "guest-reviews.json");
  fs.writeFileSync(
    guestReviewsPath,
    `${JSON.stringify(
      {
        sourceDocx: path.relative(root, file).replace(/\\/g, "/"),
        googleBusinessUrl: GOOGLE_MAPS_REVIEWS_URL,
        importCommand: "node scripts/import-pages-docx.mjs",
        googleReviews,
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  const home = JSON.parse(fs.readFileSync(homePath, "utf8"));
  const existing = (home.reviews || [])
    .filter((r) => {
      const source = String(r.source || "").toLowerCase();
      const name = String(r.name || "");
      if (source === "google") return false;
      if (name.startsWith("Trip:")) return false;
      if (/^\d+\s+reviews?$/i.test(name)) return false;
      return true;
    })
    .slice(0, 2);
  home.reviews = [...googleReviews, ...existing];
  fs.writeFileSync(homePath, `${JSON.stringify(home, null, 2)}\n`, "utf8");

  if (fs.existsSync(sitePath)) {
    const site = JSON.parse(fs.readFileSync(sitePath, "utf8"));
    site.contact = site.contact || {};
    site.contact.googleBusinessReviews = GOOGLE_MAPS_REVIEWS_URL;
    fs.writeFileSync(sitePath, `${JSON.stringify(site, null, 2)}\n`, "utf8");
  }

  console.log(`Imported ${googleReviews.length} Google reviews from ${path.basename(file)}`);
  return googleReviews.length;
}

async function importPhotographers() {
  const file =
    findDocx((f) => f.includes("piga") || f.includes("shukrani") || f.includes("photograph")) ||
    findDocx((f) => f.includes("appreciat"));
  if (!file) {
    console.warn("No photographers .docx in assets/pages – skipped.");
    return 0;
  }

  const paras = await docxParagraphs(file);
  const { title, intro, signOff, contributors, lead } = parsePhotographersAppreciation(paras);

  const doc = {
    page: {
      seo: {
        title: "Photographer appreciations | Endemic Birds Tanzania",
        description:
          "Thanks to photographers whose images help us show Tanzania's birds and wildlife on endemicbirds.co.tz.",
      },
      eyebrow: "Appreciations",
      title,
      lead,
      intro,
      signOff,
      related: [
        { label: "Field gallery", href: "about/gallery/index.html" },
        { label: "Trip reports", href: "about/trip-reports/index.html" },
        { label: "About overview", href: "about/index.html" },
      ],
    },
    contributors,
    sourceFile: path.basename(file),
  };

  fs.writeFileSync(photographersPath, `${JSON.stringify(doc, null, 2)}\n`, "utf8");
  console.log(`Photographers: ${contributors.length} from ${path.basename(file)}`);
  return contributors.length;
}

async function importTravelInsurance() {
  const file =
    findDocx((f) => f.includes("travel") && f.includes("insurance")) ||
    findDocx((f) => f.includes("travel_insurance"));
  if (!file) {
    console.warn("No travel insurance .docx – skipped.");
    return 0;
  }

  const paras = await docxParagraphs(file);
  const data = parseTravelInsurance(paras);
  data.sourceFile = path.basename(file);
  fs.writeFileSync(travelInsurancePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(`Travel insurance: ${data.sections.length} sections from ${path.basename(file)}`);
  return data.sections.length;
}

const reviewCount = await importGuestReviews();
const photoCount = await importPhotographers();
const insuranceCount = await importTravelInsurance();
console.log(
  `import:pages done (${reviewCount} reviews, ${photoCount} photographers, ${insuranceCount} travel-insurance sections).`
);