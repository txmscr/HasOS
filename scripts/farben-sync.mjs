// Kopiert die gemeinsamen Farboptionen (scripts/hasos-farben.js) in alle Karten.
// Aufruf: node scripts/farben-sync.mjs
// In jeder Karte steht der Block zwischen „=== HASOS-FARBEN START“ und „=== HASOS-FARBEN ENDE ===“.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const block = readFileSync(join(ROOT, "scripts", "hasos-farben.js"), "utf8").trim();
const re = /\/\* === HASOS-FARBEN START[\s\S]*?\/\* === HASOS-FARBEN ENDE === \*\//;
let n = 0;
for (const d of readdirSync(ROOT)) {
  const f = join(ROOT, d, `${d}.js`);
  if (!existsSync(f)) continue;
  const src = readFileSync(f, "utf8");
  if (!re.test(src)) continue;
  const neu = src.replace(re, () => block);
  if (neu !== src) writeFileSync(f, neu);
  n++;
  console.log(`${d}: Farben-Block aktuell`);
}
if (!n) console.log("Keine Karte mit Farben-Block gefunden.");
