// Controleert meerkeuzevragen op 'suggestieve' antwoordlengtes:
// is het goede antwoord duidelijk langer dan de afleiders, dan raad je het zonder kennis.
//
// Bekijkt content/quiz.json (eigen vragen), content/casussen.json en content/inzetten/*.json.
// Draait als waarschuwing bij `npm run build`; met --strict stopt het met exitcode 1.
//
//   npm run check:opties            -> overzicht + waarschuwingen
//   npm run check:opties -- --strict

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STRICT = process.argv.includes("--strict");

// Signaleer als het goede antwoord het langst is én zoveel langer dan het gemiddelde van de afleiders.
const MAX_RATIO = 1.3;
// Over alle vragen samen: bij 3 - 4 opties is het goede antwoord bij toeval in ~25 - 33% het langst.
const MAX_AANDEEL_LANGST = 0.45;

const lees = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const vragen = [];

for (const v of lees("content/quiz.json").vragen) {
  vragen.push({ bron: `quiz.json ${v.id}`, vraag: v.vraag, juist: [v.opties[v.juist]], fout: v.opties.filter((_, i) => i !== v.juist) });
}
for (const c of lees("content/casussen.json").casussen) {
  c.stappen.forEach((s, i) => vragen.push({ bron: `casussen.json ${c.id} stap ${i + 1}`, vraag: s.vraag, ...splits(s.opties) }));
}
const inzetDir = path.join(ROOT, "content", "inzetten");
for (const f of fs.readdirSync(inzetDir).filter((f) => f.endsWith(".json"))) {
  for (const z of lees(`content/inzetten/${f}`).inzetten) {
    z.vragen.forEach((v, i) => vragen.push({ bron: `inzetten/${f} ${z.id} vraag ${i + 1}`, vraag: v.vraag, ...splits(v.opties) }));
  }
}

function splits(opties) {
  return { juist: opties.filter((o) => o.juist).map((o) => o.tekst), fout: opties.filter((o) => !o.juist).map((o) => o.tekst) };
}

let langst = 0;
const waarschuwingen = [];
for (const v of vragen) {
  if (!v.juist.length || !v.fout.length) continue;
  const j = Math.min(...v.juist.map((t) => t.length));
  const fl = v.fout.map((t) => t.length);
  const gem = fl.reduce((a, b) => a + b, 0) / fl.length;
  if (j > Math.max(...fl)) {
    langst++;
    if (j / gem >= MAX_RATIO) waarschuwingen.push({ ...v, ratio: j / gem });
  }
}

const aandeel = langst / vragen.length;
console.log(
  `check-opties: ${vragen.length} vragen, goede antwoord het langst in ${langst} (${Math.round(aandeel * 100)}%, verwacht ~25 - 33%).`,
);
for (const w of waarschuwingen.sort((a, b) => b.ratio - a.ratio)) {
  console.log(`\n⚠ ${w.bron} (goed antwoord ${w.ratio.toFixed(1)}x zo lang als gemiddelde afleider)\n  ${w.vraag}`);
  for (const t of w.juist) console.log(`  + ${t}`);
  for (const t of w.fout) console.log(`  - ${t}`);
}
if (aandeel > MAX_AANDEEL_LANGST) {
  console.log(`\n⚠ Het goede antwoord is te vaak het langste (${Math.round(aandeel * 100)}% > ${MAX_AANDEEL_LANGST * 100}%).`);
}
const fout = waarschuwingen.length > 0 || aandeel > MAX_AANDEEL_LANGST;
if (fout) {
  console.log("\nTip: maak afleiders even concreet (dosering, route, voorwaarde) of zet de uitleg in 'uitleg' in plaats van in het antwoord.");
}
if (fout && STRICT) process.exit(1);
