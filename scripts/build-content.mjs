// Leest de LPA-export (content/lpa/export) en maakt daar JSON van voor de site:
//   src/generated/pages.json  -> alle naslagpagina's
//   src/generated/cards.json  -> automatisch gemaakte flashcards
//   src/generated/doses.json  -> losse doseringsregels (quiz + rekentrainer)
// Draait automatisch bij `npm run dev` en `npm run build`.
// Nieuwe export? Vervang content/lpa/export en start opnieuw.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPORT = path.join(ROOT, "content", "lpa", "export");
const OUT = path.join(ROOT, "src", "generated");
const IMG_OUT = path.join(ROOT, "public", "lpa-img");

// map in export -> categorie in de site
const CATEGORIES = [
  { dir: "Protocollen", key: "protocollen", label: "Protocollen", set: "HC" },
  { dir: "Medicatie", key: "medicatie", label: "Medicatie", set: "HC" },
  { dir: "Redeneerhulpen", key: "redeneerhulpen", label: "Redeneerhulpen", set: "HC" },
  { dir: "Verrichtingen", key: "verrichtingen", label: "Verrichtingen", set: "HC" },
  { dir: "Ziektescripts", key: "ziektescripts", label: "Ziektescripts", set: "HC" },
  { dir: "Ingangsklachten", key: "ingangsklachten", label: "Ingangsklachten", set: "HC" },
  { dir: "Verantwoording (VLPA)", key: "vlpa", label: "Verantwoording (VLPA)", set: "HC" },
  { dir: "Begrippenlijsten", key: "begrippen", label: "Begrippenlijsten", set: "HC" },
  { dir: "C2000", key: "c2000", label: "C2000", set: "HC" },
  { dir: "Overig", key: "overig", label: "Overig", set: "HC" },
  { dir: "LPA-MC/Protocollen", key: "mc-protocollen", label: "MC-protocollen", set: "MC" },
  { dir: "LPA-MC/Ingangsklachten", key: "mc-ingangsklachten", label: "MC-ingangsklachten", set: "MC" },
  { dir: "LPA-MC/Redeneerhulpen", key: "mc-redeneerhulpen", label: "MC-redeneerhulpen", set: "MC" },
  { dir: "LPA-LC/Protocollen", key: "lc-protocollen", label: "LC-protocollen", set: "LC" },
  { dir: "LPA-LC/Ingangsklachten", key: "lc-ingangsklachten", label: "LC-ingangsklachten", set: "LC" },
];

const themas = JSON.parse(fs.readFileSync(path.join(ROOT, "content", "themas.json"), "utf8"));

function slugify(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function normMed(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

function themaFor(title) {
  const t = title.toLowerCase();
  for (const th of themas.themas) {
    if (th.match.some((m) => t.includes(m.toLowerCase()))) return th.key;
  }
  return "overig";
}

// ---------- 1. alle bestanden inlezen ----------
const pages = [];
const byFile = new Map(); // absolute path -> page

for (const cat of CATEGORIES) {
  const dir = path.join(EXPORT, cat.dir);
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
    const abs = path.join(dir, file);
    const raw = fs.readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
    const base = file.replace(/\.md$/, "");
    const nrMatch = base.match(/^(\d+)\s+(.*)$/);
    const titleLine = raw.match(/^# (.+)$/m);
    const title = titleLine ? titleLine[1].trim() : nrMatch ? nrMatch[2] : base;
    const rev = raw.match(/_Pagina revisie #(\d+) \/ ([\d-]+)_/);
    const page = {
      id: `${cat.key}/${slugify(base)}`,
      cat: cat.key,
      set: cat.set,
      slug: slugify(base),
      nr: nrMatch ? Number(nrMatch[1]) : 0,
      title,
      revisie: rev ? Number(rev[1]) : null,
      datum: rev ? rev[2] : null,
      regionaal: /## Regionaal protocol/.test(raw),
      thema: cat.key.endsWith("protocollen") ? themaFor(title) : null,
      _abs: abs,
      _raw: raw,
    };
    pages.push(page);
    byFile.set(abs, page);
  }
}

// ---------- 2. markdown opschonen + links herschrijven ----------
fs.mkdirSync(IMG_OUT, { recursive: true });
const imgDir = path.join(EXPORT, "img");
if (fs.existsSync(imgDir)) {
  for (const f of fs.readdirSync(imgDir)) fs.copyFileSync(path.join(imgDir, f), path.join(IMG_OUT, f));
}

function rewriteLinks(md, fromAbs, page) {
  const fromDir = path.dirname(fromAbs);
  // kapotte doi-link uit de export: [doi:URL">URL">doi:URL](<doi:<a href=>)
  md = md.replace(/\[(?:doi:)?(https?:\/\/[^\s"\]]+)">[^\]]*\]\(<doi:<a href=>\)/g, "[doi:$1]($1)");
  return md.replace(/(!?)\[([^\]]*)\]\(<([^>]+)>\)/g, (all, bang, text, target) => {
    const abs = path.resolve(fromDir, target);
    if (bang) {
      return `![${text}](/lpa-img/${encodeURIComponent(path.basename(abs))})`;
    }
    const tgt = byFile.get(abs);
    if (!tgt) return text;
    page._links.add(tgt.id);
    return `[${text}](/naslag/${tgt.cat}/${tgt.slug})`;
  });
}

for (const p of pages) {
  p._links = new Set();
  let body = p._raw
    .replace(/^# .+\n/m, "")
    .replace(/^Categorie: .+\n/m, "")
    .replace(/_Pagina revisie #\d+ \/ [\d-]+_\s*/g, "");
  body = rewriteLinks(body, p._abs, p).trim();
  // Toelichting apart
  const tIdx = body.search(/^## Toelichting\s*$/m);
  if (tIdx >= 0) {
    p.toelichting = body.slice(tIdx).replace(/^## Toelichting\s*\n/, "").trim();
    p.body = body.slice(0, tIdx).trim();
  } else {
    p.body = body;
    p.toelichting = "";
  }
  // losse [VLPA]-link onderaan verwijderen uit de tekst, wel onthouden
  p.body = p.body.replace(/^\[VLPA\]\([^)]+\)\s*$/gm, "").trim();
  p.toelichting = p.toelichting.replace(/^\[VLPA\]\([^)]+\)\s*$/gm, "").trim();
}

// relaties
const medPages = pages.filter((p) => p.cat === "medicatie");
function findMedPage(name) {
  const n = normMed(name);
  return (
    medPages.find((m) => normMed(m.title) === n) ||
    medPages.find((m) => n.startsWith(normMed(m.title)) || normMed(m.title).startsWith(n))
  );
}
for (const p of pages) {
  const links = [...p._links].map((id) => pages.find((x) => x.id === id));
  p.vlpa = links.find((l) => l.cat === "vlpa")?.id ?? null;
  p.verrichtingen = [...new Set(links.filter((l) => l.cat === "verrichtingen").map((l) => l.id))];
  p.redeneerhulpen = [...new Set(links.filter((l) => l.cat === "redeneerhulpen").map((l) => l.id))];
  p.protocollen = [...new Set(links.filter((l) => l.cat.endsWith("protocollen")).map((l) => l.id))];
  const meds = [...p._raw.matchAll(/^\*\*Medicatie: ([^*]+)\*\*/gm)]
    .map((m) => findMedPage(m[1].trim()))
    .filter(Boolean)
    .map((m) => m.id);
  p.medicatie = [...new Set(meds)];
}
// VLPA zonder link: probeer op titel
for (const p of pages.filter((x) => x.cat === "protocollen" && !x.vlpa)) {
  const v = pages.find((x) => x.cat === "vlpa" && normMed(x.title) === normMed(p.title));
  if (v) p.vlpa = v.id;
}
// omgekeerd: medicatie -> protocollen waarin gebruikt
for (const m of medPages) {
  m.gebruiktIn = pages.filter((p) => p.cat === "protocollen" && p.medicatie.includes(m.id)).map((p) => p.id);
}

// ---------- 3. flashcards ----------
const cards = [];
const doses = [];

function stripLinks(s) {
  return s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

const plat = (s) => stripLinks(s).toLowerCase().replace(/[^a-z0-9à-ü]+/g, " ").trim();
let weggelaten = 0;
function addCard(c) {
  const b = plat(c.back);
  if (!b || (b.length > 2 && plat(c.front).includes(b))) {
    weggelaten++;
    return;
  }
  c.front = c.front.replace(/(\p{Extended_Pictographic}|[\u2753\u26d4\u26a0])\uFE0F?\s*/gu, "");
  c.id = c.type + "-" + hash(c.pageId + "|" + c.key);
  delete c.key;
  if (cards.some((x) => x.id === c.id)) return;
  cards.push(c);
}

const GROUP_RE = /^\((kind|volwassene|natte pasgeborene|pasgeborene|zwangere|oudere)\)\s*/i;

function parseMedBlocks(p) {
  const lines = p.body.split("\n");
  const headings = []; // [level, text]
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = line.match(/^(#{2,4}) (.+)$/);
    if (h) {
      const lvl = h[1].length;
      while (headings.length && headings[headings.length - 1][0] >= lvl) headings.pop();
      headings.push([lvl, stripLinks(h[2].trim())]);
      continue;
    }
    const m = line.match(/^\*\*Medicatie: ([^*]+)\*\*/);
    if (!m) continue;
    const med = m[1].trim().replace(/\s+/g, " ");
    const notes = [];
    const bullets = [];
    let j = i + 1;
    let blankAfterNote = false;
    for (; j < lines.length; j++) {
      const l = lines[j];
      if (/^#{1,4} /.test(l) || /^\*\*/.test(l) || /^>/.test(l) || /^→/.test(l)) break;
      if (l.trim() === "") {
        if (notes.length) blankAfterNote = true;
        continue;
      }
      if (!/^- /.test(l) && blankAfterNote && !bullets.length) break;
      if (/^- /.test(l)) {
        const b = stripLinks(l.slice(2).trim());
        // alleen regels die op een dosering/instructie bij het medicijn lijken
        const hoort = /\d/.test(b) || /:/.test(b) || /^(herhaal|overweeg|indien|minimaal|maximaal|titreer|bij )/i.test(b);
        if (!hoort) break;
        bullets.push(b);
      } else if (bullets.length) break;
      else notes.push(stripLinks(l.trim()));
    }
    i = j - 1;
    const context = headings
      .map((x) => x[1])
      .filter((t) => !/^(Landelijk protocol)$/i.test(t));
    // groepen
    const groups = new Map();
    let g = null;
    for (const b of bullets) {
      const gm = b.match(GROUP_RE);
      if (gm) g = gm[1].toLowerCase();
      const text = b.replace(GROUP_RE, "").replace(/^:\s*(.+?)\s*\((i\.v\.|i\.m\.|oraal|intranasaal)\)\s*$/, "$2: $1").replace(/^:\s*/, "");
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(text);
    }
    if (!groups.size && notes.length) groups.set(null, []);
    blocks.push({ med, notes, context, groups });
  }
  return blocks;
}

const protocols = pages.filter((p) => p.cat === "protocollen");
for (const p of protocols) {
  if (p.nr === 1) continue; // verklaring symbolen
  const regionPrefix = (ctx) => (ctx[0] && /Regionaal protocol/i.test(ctx[0]) ? "regionaal" : "landelijk");
  for (const b of parseMedBlocks(p)) {
    const ctxText = b.context.filter((c) => !/Regionaal protocol/i.test(c)).join(" › ");
    const variant = regionPrefix(b.context);
    for (const [group, lines] of b.groups) {
      const medTitle = b.med;
      const front =
        `**${p.title}**` +
        (variant === "regionaal" ? " _(regionaal IJsselland)_" : "") +
        (ctxText ? `\n\n${ctxText}` : "") +
        `\n\n💊 Dosering **${medTitle}**${group ? ` bij **${group}**` : ""}?`;
      const back = [...(b.notes.length ? [b.notes.map((n) => `_${n}_`).join("\n\n")] : []), lines.map((l) => `- ${l}`).join("\n")].join("\n\n").trim();
      addCard({
        type: "dosering",
        pageId: p.id,
        thema: p.thema,
        key: `${variant}|${ctxText}|${medTitle}|${group}`,
        front,
        back,
        variant,
      });
      const isTabel = lines.filter((l) => /^[<≥>]?\s*\d+(,\d+)?\s*(-\s*\d+(,\d+)?\s*)?kg\s*:/.test(l)).length >= 3;
      for (const l of lines) {
        if (isTabel) continue;
        if (!/\d(?:[\d,.\s-]*)\s*(mg|ml|IE|g|microgram|mcg|joule|%)\b/i.test(l)) continue;
        doses.push({
          pageId: p.id,
          protocol: p.title,
          thema: p.thema,
          variant,
          context: ctxText,
          med: medTitle,
          group,
          line: l,
          notes: b.notes,
        });
      }
    }
  }
  // beslistakken
  const branches = [...p.body.matchAll(/^## (.+)$/gm)]
    .map((m) => stripLinks(m[1].trim()))
    .filter((t) => !/^(Landelijk protocol|Regionaal protocol.*)$/i.test(t));
  if (branches.length >= 2) {
    addCard({
      type: "takken",
      pageId: p.id,
      thema: p.thema,
      key: "takken",
      front: `**${p.title}**\n\n🔀 Welke beslistakken / toestandsbeelden kent dit protocol?`,
      back: branches.map((b) => `- ${b}`).join("\n"),
    });
  }
  // start van het protocol
  const intro = p.body.split(/^(?:## |\*\*Medicatie)/m)[0].trim();
  const introClean = stripLinks(intro).replace(/^→.*$/gm, "").trim();
  if (introClean.length >= 15 && introClean.length <= 700) {
    addCard({
      type: "start",
      pageId: p.id,
      thema: p.thema,
      key: "start",
      front: `**${p.title}**\n\n🚦 Waarmee begint dit protocol (ingangsvoorwaarde / eerste stappen)?`,
      back: introClean,
    });
  }
}

// medicatie-eigenschappen
for (const m of medPages) {
  const sections = {};
  let cur = null;
  for (const line of m.body.split("\n")) {
    const h = line.match(/^\*\*([^*:]+):?\*\*\s*$/);
    if (h) {
      cur = h[1].trim().toLowerCase();
      sections[cur] = [];
      continue;
    }
    if (cur && line.trim() && !/^>/.test(line) && !/voor verdere informatie/i.test(line) && !/^\*\*Protocollen/.test(line)) sections[cur].push(stripLinks(line));
  }
  const labels = {
    eigenschappen: "⚙️ Wat zijn de eigenschappen / werking van",
    "contra-indicatie": "⛔ Wat is de contra-indicatie van",
    "contra-indicaties": "⛔ Wat zijn de contra-indicaties van",
    bijwerkingen: "⚠️ Welke bijwerkingen heeft",
    voorzorgen: "🛡️ Welke voorzorgen gelden bij",
  };
  for (const [sec, lbl] of Object.entries(labels)) {
    const txt = (sections[sec] || []).join("\n").trim();
    if (!txt || /^(- )?geen\.?$/i.test(txt) || txt.length > 900) continue;
    addCard({ type: "medicijn", pageId: m.id, thema: "medicatie", key: sec, front: `${lbl} **${m.title}**?`, back: txt });
  }
  m.secties = sections;
}

// ziektescripts + redeneerhulpen + verrichtingen: per sectie
function sectionCards(p, type, emoji, skip = [], only = null) {
  const parts = p.body.split(/^## /m).slice(1);
  for (const part of parts) {
    const [head, ...rest] = part.split("\n");
    const text = stripLinks(rest.join("\n")).replace(/_disclaimer[^_]*_/g, "").trim();
    if (skip.some((s) => head.toLowerCase().includes(s))) continue;
    if (only && !only.some((s) => head.toLowerCase().includes(s))) continue;
    if (text.length < 20 || text.length > 900 || /!\[|afbeelding/.test(text) || /^geen specifieke/i.test(text)) continue;
    addCard({
      type,
      pageId: p.id,
      thema: type,
      key: head,
      front: `${emoji} **${p.title}**\n\n${head.trim()}?`,
      back: text,
    });
  }
}
for (const p of pages.filter((x) => x.cat === "ziektescripts" && !/disclaimer/i.test(x.title)))
  sectionCards(p, "ziektescript", "🧠", [], ["mechanisme", "klinische presentatie", "tijdsaspect", "epidemiologie"]);
for (const p of pages.filter((x) => x.cat === "redeneerhulpen")) sectionCards(p, "redeneerhulp", "🧭");
for (const p of pages.filter((x) => x.cat === "verrichtingen" && !/NIET ACTUEEL|voorwoord/i.test(x.title)))
  sectionCards(p, "verrichting", "🛠️", [], ["verrichting", "complicaties"]);

// eigen kaarten (content/eigen-kaarten.json)
const eigenFile = path.join(ROOT, "content", "eigen-kaarten.json");
if (fs.existsSync(eigenFile)) {
  for (const c of JSON.parse(fs.readFileSync(eigenFile, "utf8")).kaarten) {
    const pg = pages.find((p) => p.id === c.pagina) || null;
    addCard({
      type: c.type || "eigen",
      pageId: pg ? pg.id : c.pagina || "eigen",
      thema: pg?.thema || c.thema || "overig",
      key: c.id || c.voorkant,
      front: c.voorkant,
      back: c.achterkant,
      bron: c.bron || null,
      controleren: c.controleren ?? true,
    });
  }
}

// ---------- 4. wegschrijven ----------
fs.mkdirSync(OUT, { recursive: true });
const outPages = pages.map(({ _abs, _raw, _links, ...rest }) => rest);
fs.writeFileSync(path.join(OUT, "pages.json"), JSON.stringify(outPages));
fs.writeFileSync(path.join(OUT, "cards.json"), JSON.stringify(cards));
fs.writeFileSync(
  path.join(OUT, "index.json"),
  JSON.stringify(outPages.map(({ id, cat, slug, title, thema, set, nr }) => ({ id, cat, slug, title, thema, set, nr }))),
);
const ziekte = pages
  .filter((p) => p.cat === "ziektescripts" && !/disclaimer/i.test(p.title))
  .map((p) => {
    const sec = {};
    for (const part of p.body.split(/^## /m).slice(1)) {
      const [h, ...r] = part.split("\n");
      sec[h.trim()] = stripLinks(r.join("\n")).trim();
    }
    return { id: p.id, title: p.title, secties: sec };
  });
fs.writeFileSync(path.join(OUT, "ziektescripts.json"), JSON.stringify(ziekte));
fs.writeFileSync(path.join(OUT, "doses.json"), JSON.stringify(doses));
fs.writeFileSync(
  path.join(OUT, "categories.json"),
  JSON.stringify(CATEGORIES.map(({ key, label, set }) => ({ key, label, set, count: pages.filter((p) => p.cat === key).length })).filter((c) => c.count)),
);

const byType = cards.reduce((a, c) => ((a[c.type] = (a[c.type] || 0) + 1), a), {});
console.log(`[content] ${pages.length} pagina's, ${cards.length} kaarten (${weggelaten} triviale weggelaten)`, byType, `${doses.length} doseringsregels`);
