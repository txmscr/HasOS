// Schreibt die vier Designs als Home-Assistant-Themes nach custom_components/hasos/themes.json
// (aus scripts/hasos-farben.js, damit Karten und Themes dieselben Werte haben).
// Aufruf: node scripts/themes-export.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(ROOT, "scripts", "hasos-farben.js"), "utf8");
const w = {};
const ctx = {
  window: w,
  Element: { prototype: {} },
  document: { addEventListener() {}, documentElement: { style: {} } },
  customElements: { get: () => true, define() {} },
  HTMLElement: class {},
  HTMLDialogElement: { prototype: {} },
  console,
};
vm.createContext(ctx);
const out = vm.runInContext(`${src}\n;({ HD_DESIGNS, HD_VARS, HD_NAMEN })`, ctx);
const themen = {};
for (const key of Object.keys(out.HD_DESIGNS)) {
  const d = out.HD_DESIGNS[key];
  const t = { "hasos-design": key };
  const vars = d ? out.HD_VARS(d) : { "--ha-card-border-radius": "24px" };
  for (const [k, v] of Object.entries(vars)) if (v !== undefined) t[k.replace(/^--/, "")] = v;
  themen[out.HD_NAMEN[key]] = t;
}
writeFileSync(join(ROOT, "custom_components", "hasos", "themes.json"), JSON.stringify(themen, null, 2) + "\n");
console.log("Themes:", Object.keys(themen).join(", "));
