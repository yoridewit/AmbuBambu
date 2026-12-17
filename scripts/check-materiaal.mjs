// Controleert of pat.materiaal in elke inzet alleen bestaande functie-id's gebruikt (src/lib/materiaal.ts),
// en of de tassen in content/rav-profielen.json naar bestaande functies verwijzen.
// "Wat neem je mee?" is functioneel en RAV-onafhankelijk: noem in een casus nooit een tas of koffer.
//
//   npm run check:materiaal

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lees = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const bron = lees("src/lib/materiaal.ts");
const blok = bron.slice(bron.indexOf("export const FUNCTIES"), bron.indexOf("];", bron.indexOf("export const FUNCTIES")));
const functies = new Set([...blok.matchAll(/\{ id: "([a-z0-9]+)"/g)].map((m) => m[1]));

const fouten = [];
const inzetDir = path.join(ROOT, "content", "inzetten");
for (const f of fs.readdirSync(inzetDir).filter((f) => f.endsWith(".json"))) {
  for (const z of JSON.parse(lees(`content/inzetten/${f}`)).inzetten) {
    const m = z.pat?.materiaal ?? {};
    for (const id of [...(m.kern ?? []), ...(m.nuttig ?? []), ...Object.keys(m.afgeraden ?? {})]) {
      if (!functies.has(id)) fouten.push(`inzetten/${f} ${z.id}: onbekende functie "${id}"`);
    }
  }
}
for (const p of JSON.parse(lees("content/rav-profielen.json")).profielen) {
  for (const t of p.tassen) for (const id of t.functies) if (!functies.has(id)) fouten.push(`rav-profielen.json ${p.id}/${t.id}: onbekende functie "${id}"`);
}

if (fouten.length) {
  console.log(`check-materiaal: ${fouten.length} fout(en). Bekende functies: ${[...functies].join(", ")}`);
  for (const f of fouten) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log(`check-materiaal: alle materiaal-id's bestaan (${functies.size} functies).`);
