// Controleert of de primary survey (abcde) geen uitkomsten verklapt van metingen die je zelf kiest
// bij "Gericht aanvullend onderzoek" (ONDERZOEK in src/lib/inzet.ts): temperatuur, glucose, pijnscore en EtCO2.
//
//   npm run check:metingen

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const METINGEN = [
  ["temperatuur", /\d\s*°C/],
  ["glucose", /mmol\/l/i],
  ["pijnscore", /\bNRS\b/],
  ["EtCO2", /EtCO2/i],
];

const fouten = [];
const inzetDir = path.join(ROOT, "content", "inzetten");
for (const f of fs.readdirSync(inzetDir).filter((f) => f.endsWith(".json"))) {
  for (const z of JSON.parse(fs.readFileSync(path.join(inzetDir, f), "utf8")).inzetten) {
    for (const [letter, tekst] of Object.entries(z.abcde)) {
      for (const [naam, re] of METINGEN) if (re.test(tekst)) fouten.push(`inzetten/${f} ${z.id}: ${naam} staat al bij ${letter}; zet de uitkomst in "onderzoek"`);
    }
  }
}

if (fouten.length) {
  console.log(`check-metingen: ${fouten.length} fout(en).`);
  for (const f of fouten) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log("check-metingen: de primary survey verklapt geen metingen.");
