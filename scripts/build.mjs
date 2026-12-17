// Baut alle Karten aus den Projektordnern zu einer Datei: custom_components/hasos/frontend/hasos.js
// Aufruf: node scripts/build.mjs [version]
//
// - Jede Karte wird in einen eigenen Block gepackt, damit gleiche Namen
//   (z. B. "esc") in verschiedenen Karten nicht kollidieren.
// - Ein Fehler in einer Karte stoppt nicht die anderen.
// - customElements.define wird abgesichert, damit es keine Fehler gibt,
//   wenn eine Karte zusätzlich noch einzeln als Ressource geladen ist.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VERSION = process.argv[2] || "dev";

const ordner = readdirSync(ROOT)
  .filter((d) => !d.startsWith(".") && !["dist", "scripts", "node_modules", "custom_components", "tests"].includes(d))
  .filter((d) => statSync(join(ROOT, d)).isDirectory())
  .filter((d) => existsSync(join(ROOT, d, `${d}.js`)))
  .sort();

if (!ordner.length) {
  console.error("Keine Karten gefunden.");
  process.exit(1);
}

const versionVon = (src) => {
  const m = src.match(/VERSION\s*=\s*['"]([^'"]+)['"]/);
  return m ? m[1] : "?";
};

let out = `/*! HasOS – Home Assistant Karten (Paket ${VERSION})
 *  https://github.com/txmscr/HasOS
 *  Automatisch erzeugt aus: ${ordner.join(", ")}
 *  Nicht direkt bearbeiten – Änderungen in den Projektordnern machen.
 */
const __hasosDefine = (name, klasse) => {
  if (!customElements.get(name)) customElements.define(name, klasse);
};
const __hasosKarten = [];
`;

for (const d of ordner) {
  let src = readFileSync(join(ROOT, d, `${d}.js`), "utf8");
  const v = versionVon(src);
  src = src.replace(/customElements\.define\s*\(/g, "__hasosDefine(");
  out += `
/* ===== ${d} v${v} ===== */
try {
${src}
  __hasosKarten.push("${d} ${v}");
} catch (e) {
  console.error("HasOS: ${d} konnte nicht geladen werden", e);
}
`;
}

out += `
console.info(
  "%c HasOS %c ${VERSION} ",
  "color:#fff;background:#3b82f6;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px",
  "color:#3b82f6;background:#e0ecff;border-radius:0 4px 4px 0;padding:2px 4px",
  __hasosKarten.join(" · ")
);
`;

// Die HasOS-Integration liefert die Datei selbst aus (custom_components/hasos/frontend/hasos.js).
const ZIEL = join(ROOT, "custom_components", "hasos", "frontend");
mkdirSync(ZIEL, { recursive: true });
writeFileSync(join(ZIEL, "hasos.js"), out);
console.log(`custom_components/hasos/frontend/hasos.js gebaut (${ordner.length} Karten, ${Math.round(out.length / 1024)} KB, Version ${VERSION})`);
