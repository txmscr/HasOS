/*! HasOS – Home Assistant Karten (Paket v2.5.0)
 *  https://github.com/txmscr/HasOS
 *  Automatisch erzeugt aus: auto-karte, claude-nutzung-karte, drucker-karte, energie-fluss-karte, frei-raster-ansicht, kalender-karte, kamera-karte, paket-karte, raum-karte, server-karte, wetter-popup-karte
 *  Nicht direkt bearbeiten – Änderungen in den Projektordnern machen.
 */
const __hasosDefine = (name, klasse) => {
  if (!customElements.get(name)) customElements.define(name, klasse);
};
const __hasosKarten = [];

/* ===== auto-karte v1.0.0 ===== */
try {
/*
 * auto-karte.js  –  custom:auto-karte  v1.0.0
 *
 * Kachel:  Bild des Autos (eigenes Bild, Entitätsbild oder eingebaute Zeichnung),
 *          Akkustand mit Balken und Reichweite, dazu frei wählbare Infos
 *          (Status, Standort, Schloss, Laden, Klima, Kilometerstand …).
 * Pop-up:  breites Fenster mit frei anordnenbaren Blöcken:
 *          Akku, Reichweite, Auto mit Infos, Laden, Schlösser/Klappen, Klima,
 *          große Werte (Außentemperatur, Status, Standort), Schalter, Tasten, Listen.
 *          Alles antippbar: jedes Element öffnet ein Detail-Pop-up mit Steuerung,
 *          Verlauf und Attributen.
 *
 * Nicht an einen Hersteller gebunden: alle Entitäten frei zuordnen
 * (Tesla, VW, BMW, Hyundai/Kia, Renault … über die jeweilige Integration).
 *
 * Installation:  /config/www/auto-karte.js
 *                Ressource: /local/auto-karte.js?v=1.0.0   (Typ: JavaScript-Modul)
 */

const AK_VERSION = "1.0.0";

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

/* ---------------- Grunddaten ---------------- */

/* Fahrzeug-Entitäten (Abschnitt „Fahrzeug“ im Editor) */
const AK_FELDER = {
  akku: { label: "Akkustand (%)", kurz: "Akku", icon: "mdi:battery", such: [/battery_level/, /battery$/, /akku/, /state_of_charge/, /_soc$/] },
  reichweite: { label: "Reichweite", kurz: "Reichweite", icon: "mdi:map-marker-distance", such: [/battery_range/, /est.*range/, /_range$/, /reichweite/] },
  laden: { label: "Ladestatus (Sensor oder binary_sensor)", kurz: "Laden", icon: "mdi:ev-station", such: [/charging$/, /charging_state/, /charge_state/, /ladestatus/, /^binary_sensor\..*charging/] },
  ladeleistung: { label: "Ladeleistung", kurz: "Ladeleistung", icon: "mdi:flash", such: [/charger_power/, /charging_power/, /charge_power/, /ladeleistung/] },
  restladezeit: { label: "Zeit bis voll / Ladeende", kurz: "Voll in", icon: "mdi:timer-sand", such: [/time_to_full/, /time_to_full_charge/, /charge_end/, /ladeende/] },
  ladelimit: { label: "Ladelimit (number oder Sensor)", kurz: "Ladelimit", icon: "mdi:battery-arrow-up", such: [/^number\..*charge_limit/, /charge_limit/, /ladelimit/] },
  ladestecker: { label: "Ladestecker (binary_sensor)", kurz: "Stecker", icon: "mdi:ev-plug-type2", such: [/charge_cable/, /plugged/, /charger_connected/, /stecker/] },
  kilometerstand: { label: "Kilometerstand", kurz: "Kilometerstand", icon: "mdi:counter", such: [/odometer/, /mileage/, /kilometerstand/] },
  status: { label: "Fahrzeugstatus", kurz: "Status", icon: "mdi:car-info", such: [/_state$/, /_status$/, /vehicle_state/, /shift_state/] },
  standort: { label: "Standort (device_tracker)", kurz: "Standort", icon: "mdi:map-marker", such: [/^device_tracker\..*location/, /^device_tracker\./] },
  schloss: { label: "Zentralverriegelung (lock)", kurz: "Schloss", icon: "mdi:lock", such: [/^lock\..*_lock$/, /^lock\..*door/, /^lock\./] },
  klima: { label: "Klima (climate)", kurz: "Klima", icon: "mdi:fan", such: [/^climate\./] },
  innen_temp: { label: "Innentemperatur", kurz: "Innen", icon: "mdi:car-seat-heater", such: [/inside_temp/, /interior_temp/, /innen/] },
  aussen_temp: { label: "Außentemperatur", kurz: "Außen", icon: "mdi:thermometer", such: [/outside_temp/, /exterior_temp/, /aussen|außen/] },
  waechter: { label: "Wächtermodus / Alarm (switch)", kurz: "Wächter", icon: "mdi:cctv", such: [/sentry/, /waechter|wächter/, /^alarm_control_panel\./] },
};
const AK_INFO_KEYS = Object.keys(AK_FELDER).filter((k) => k !== "akku");

const AK_TYPEN = {
  akku: "Akku (Halbkreis)",
  reichweite: "Reichweite (Halbkreis)",
  auto: "Auto mit Infos",
  laden: "Laden",
  schloesser: "Schlösser / Klappen",
  klima: "Klima",
  werte: "Große Werte",
  schalter: "Schalter",
  tasten: "Tasten",
  liste: "Liste (Anzeigen)",
  anzeige: "Halbkreis-Anzeige (frei)",
};
const AK_MIT_EINTRAEGEN = ["auto", "laden", "schloesser", "werte", "schalter", "tasten", "liste"];

const AK_DOM_ICON = {
  lock: "mdi:lock", cover: "mdi:car-door", switch: "mdi:toggle-switch", input_boolean: "mdi:toggle-switch",
  button: "mdi:gesture-tap-button", input_button: "mdi:gesture-tap-button", script: "mdi:script-text",
  climate: "mdi:fan", device_tracker: "mdi:map-marker", binary_sensor: "mdi:checkbox-blank-circle-outline",
  number: "mdi:ray-vertex", select: "mdi:format-list-bulleted", light: "mdi:lightbulb", sensor: "mdi:eye",
  alarm_control_panel: "mdi:shield-car",
};

/* ---------------- Hilfsfunktionen ---------------- */

const akClone = (o) => JSON.parse(JSON.stringify(o ?? null));
const akEsc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const akOk = (s) => !!s && !["unavailable", "unknown"].includes(s.state);
const akNum = (s) => {
  if (!akOk(s)) return null;
  const v = parseFloat(s.state);
  return isNaN(v) ? null : v;
};
const akDom = (e) => String(e || "").split(".")[0];
const akName = (hass, e, eigen) => eigen || hass?.states?.[e]?.attributes?.friendly_name || e || "";
const akFmt = (hass, s) => {
  if (!s) return "—";
  if (hass?.formatEntityState) {
    try { return hass.formatEntityState(s); } catch (e) { /* weiter */ }
  }
  const u = s.attributes?.unit_of_measurement;
  return s.state + (u ? " " + u : "");
};
const akAttrFmt = (hass, s, a) => {
  if (hass?.formatEntityAttributeValue) {
    try { return hass.formatEntityAttributeValue(s, a); } catch (e) { /* weiter */ }
  }
  return String(s?.attributes?.[a] ?? "");
};
const akUrl = (u) => String(u || "").replace(/['"()\\\s]/g, (c) => encodeURIComponent(c));
const akRund = (v) => {
  if (v === null || v === undefined || isNaN(v)) return "—";
  const a = Math.abs(v);
  return (a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toLocaleString("de-DE");
};

/* Ist das Element „offen“ (Schloss offen, Klappe auf, Sensor an)? */
function akOffen(s) {
  if (!s) return false;
  const st = String(s.state).toLowerCase();
  const d = akDom(s.entity_id);
  if (d === "lock") return ["unlocked", "open", "opening", "unlocking", "jammed"].includes(st);
  if (d === "cover") return ["open", "opening"].includes(st);
  return ["on", "open", "true"].includes(st);
}
const akAn = (s) => !!s && ["on", "open", "home", "heat", "cool", "heat_cool", "auto", "dry", "fan_only", "armed_away", "armed_home", "armed_custom_bypass", "armed_night", "armed_vacation"].includes(String(s.state).toLowerCase());

function akLaedt(hass, c) {
  const s = hass.states[c.laden];
  if (akOk(s)) {
    const st = String(s.state).toLowerCase();
    if (akDom(c.laden) === "binary_sensor" || ["on", "off"].includes(st)) return st === "on";
    if (["charging", "laden", "lädt", "true", "starting"].includes(st)) return true;
    if (st.length) return false;
  }
  const p = akNum(hass.states[c.ladeleistung]);
  return p !== null && p > 0.05;
}

function akAkkuFarbe(p, laedt) {
  if (laedt) return "var(--ak-gruen)";
  if (p === null) return "var(--ak-grau)";
  if (p >= 50) return "var(--ak-gruen)";
  if (p >= 20) return "var(--ak-gelb)";
  return "var(--ak-rot)";
}
function akAkkuIcon(p, laedt) {
  if (p === null) return "mdi:battery-unknown";
  const st = Math.max(1, Math.min(10, Math.round(p / 10))) * 10;
  if (laedt) return st >= 100 ? "mdi:battery-charging-100" : `mdi:battery-charging-${st}`;
  return st >= 100 ? "mdi:battery" : `mdi:battery-${st}`;
}

/* Bild des Autos: eigenes Bild (URL) > Bild einer Entität > null (eingebaute Zeichnung) */
function akBild(hass, c) {
  if (c.bild) return c.bild;
  const e = c.bild_entity;
  const s = e && hass?.states?.[e];
  if (!s) return "";
  if (akDom(e) === "camera") return s.attributes?.access_token ? `/api/camera_proxy/${e}?token=${s.attributes.access_token}` : "";
  return s.attributes?.entity_picture || "";
}

/* Eingebaute Zeichnung eines Autos (wenn kein Bild gesetzt ist) */
function akAutoSvg(farbe) {
  const f = hfFarbe(farbe) || "#3b6fe0";
  const id = "a" + Math.random().toString(36).slice(2, 8);
  return `<svg class="auto-svg" viewBox="0 0 420 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:color-mix(in srgb, ${f} 70%, #fff)"/>
        <stop offset=".45" style="stop-color:${f}"/>
        <stop offset="1" style="stop-color:color-mix(in srgb, ${f} 55%, #000)"/>
      </linearGradient>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a3442"/><stop offset="1" stop-color="#0d1117"/>
      </linearGradient>
      <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="212" cy="150" rx="190" ry="14" fill="url(#${id}s)"/>
    <path d="M28 118 C26 100 34 92 58 88 L120 80 C146 56 176 42 214 40 L262 40 C298 42 322 58 344 80 L372 86 C394 90 402 100 402 114 L402 124 C402 130 397 134 390 134 L360 134 A34 34 0 0 0 292 134 L146 134 A34 34 0 0 0 78 134 L40 134 C32 134 28 128 28 118 Z" fill="url(#${id}k)"/>
    <path d="M132 80 C154 60 180 50 212 48 L230 48 L226 80 Z" fill="url(#${id}g)"/>
    <path d="M238 48 L262 48 C290 50 310 62 328 80 L234 80 Z" fill="url(#${id}g)"/>
    <path d="M60 98 L392 98" stroke="rgba(255,255,255,.18)" stroke-width="2"/>
    <path d="M230 84 L230 132" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <rect x="200" y="102" width="18" height="4" rx="2" fill="rgba(255,255,255,.45)"/>
    <rect x="300" y="102" width="18" height="4" rx="2" fill="rgba(255,255,255,.45)"/>
    <path d="M384 92 L400 96 L400 104 L386 102 Z" fill="#ffe7a8"/>
    <path d="M30 102 L44 100 L44 110 L30 112 Z" fill="#ff4d4d"/>
    <g><circle cx="112" cy="134" r="28" fill="#111"/><circle cx="112" cy="134" r="17" fill="#3a3f47"/><circle cx="112" cy="134" r="6" fill="#8a9099"/></g>
    <g><circle cx="326" cy="134" r="28" fill="#111"/><circle cx="326" cy="134" r="17" fill="#3a3f47"/><circle cx="326" cy="134" r="6" fill="#8a9099"/></g>
  </svg>`;
}
function akBildHtml(hass, c, klasse = "") {
  const url = akBild(hass, c);
  if (url) return `<img class="auto-img ${klasse}" src="${akEsc(url)}" alt="">`;
  return `<div class="auto-img ${klasse}">${akAutoSvg(c.auto_farbe)}</div>`;
}

/* Halbkreis-Anzeige (Akku, Reichweite, frei) */
function akHalb(anteil, farbe, wert, label, glanz) {
  const p = Math.max(0, Math.min(100, Math.round((anteil || 0) * 1000) / 10));
  return `<div class="halb ${glanz ? "glanz" : ""}" style="--hf:${farbe}">
    <svg viewBox="0 0 200 112">
      <path d="M18 100 A82 82 0 0 1 182 100" class="h-bg" pathLength="100"/>
      ${p > 0 ? `<path d="M18 100 A82 82 0 0 1 182 100" class="h-wert" pathLength="100" stroke-dasharray="${p} 100"/>` : ""}
    </svg>
    <div class="h-mitte"><div class="h-wert-t">${wert}</div>${label ? `<div class="h-label">${akEsc(label)}</div>` : ""}</div>
  </div>`;
}

/* Rundanzeige für Klima (Ist + Soll) */
function akRing(ist, soll, min, max, einheit, unter) {
  const r = 84, cx = 100, cy = 100;
  const pt = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const bogen = (a0, a1) => {
    const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const anteil = (v) => Math.max(0, Math.min(1, ((v ?? min) - min) / ((max - min) || 1)));
  const a0 = 135, a1 = 405;
  const sp = soll !== null && soll !== undefined ? pt(a0 + 270 * anteil(soll)) : null;
  const ai = soll !== null && soll !== undefined ? a0 + 270 * anteil(soll) : a0;
  return `<div class="ring-a">
    <svg viewBox="0 0 200 200">
      <path d="${bogen(a0, a1)}" class="r-bg"/>
      ${sp ? `<path d="${bogen(a0, Math.max(a0 + 0.5, ai))}" class="r-wert"/>` : ""}
      ${sp ? `<circle cx="${sp[0].toFixed(2)}" cy="${sp[1].toFixed(2)}" r="7" class="r-soll"/>` : ""}
    </svg>
    <div class="r-mitte">
      <div class="r-soll-t">${soll !== null && soll !== undefined ? akRund(soll) : "—"}<small>${akEsc(einheit)}</small></div>
      <div class="r-ist">${ist !== null && ist !== undefined ? "Innen " + akRund(ist) + " " + akEsc(einheit) : ""}</div>
      ${unter ? `<div class="r-unter">${akEsc(unter)}</div>` : ""}
    </div>
  </div>`;
}

/* Liniendiagramm aus Verlaufsdaten */
function akGraphSvg(daten, stunden, o = {}) {
  const ende = Date.now(), start = ende - stunden * 3600000;
  const pts = daten.map((p) => ({ t: Math.max(p.t, start), v: parseFloat(p.s) })).filter((p) => !isNaN(p.v));
  if (!pts.length) return `<div class="d-lade">Keine Verlaufsdaten</div>`;
  pts.push({ t: ende, v: pts[pts.length - 1].v });
  const werte = pts.map((p) => p.v);
  const echtMin = Math.min(...werte), echtMax = Math.max(...werte);
  let min = echtMin, max = echtMax;
  if (max - min < 1) { max += 1; min -= 1; }
  const pad = (max - min) * 0.08;
  max += pad; min -= pad;
  const W = 600, H = 150;
  const x = (t) => (((t - start) / (ende - start)) * W).toFixed(1);
  const y = (v) => (H - ((v - min) / (max - min)) * H).toFixed(1);
  let linie = "";
  pts.forEach((p, k) => { linie += (k ? " L" : "M") + x(p.t) + " " + y(p.v); });
  const flaeche = `${linie} L${W} ${H} L${x(pts[0].t)} ${H} Z`;
  let summe = 0, dauer = 0;
  for (let k = 0; k < pts.length - 1; k++) { const dt = pts[k + 1].t - pts[k].t; summe += pts[k].v * dt; dauer += dt; }
  const mittel = dauer ? summe / dauer : pts[0].v;
  const id = "g" + Math.random().toString(36).slice(2, 8);
  const ein = o.einheit ? " " + akEsc(o.einheit) : "";
  const zeitText = (t) => (stunden > 24 ? new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit" }) : new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }));
  return `<div class="graph-wrap">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="graph">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:${o.farbe};stop-opacity:.35"/><stop offset="1" style="stop-color:${o.farbe};stop-opacity:0"/>
      </linearGradient></defs>
      <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" class="g-linie"/>
      <path d="${flaeche}" fill="url(#${id})"/>
      <path d="${linie}" fill="none" style="stroke:${o.farbe}" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    </svg>
    <div class="g-achse-y"><span>${akRund(max)}</span><span>${akRund(min)}</span></div>
    <div class="g-achse-x"><span>${zeitText(start)}</span><span>${zeitText(start + (ende - start) / 2)}</span><span>jetzt</span></div>
    <div class="g-werte"><span>Min <b>${akRund(echtMin)}${ein}</b></span><span>Ø <b>${akRund(mittel)}${ein}</b></span><span>Max <b>${akRund(echtMax)}${ein}</b></span></div>
  </div>`;
}

function akZeit(t) {
  if (!t || isNaN(t)) return "—";
  const d = new Date(t), heute = new Date();
  const z = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const tage = Math.round((new Date(heute.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (tage === 0) return z;
  if (tage === 1) return `gestern ${z}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${z}`;
}

/* Farben (Blöcke + Akzent) als CSS-Variablen */
function akFarbVars(c) {
  const v = {};
  const b = hfBlock(c);
  if (b) v["--ak-blockbg"] = b;
  const a = hfAkzent(c);
  if (a) { v["--ak-akzent"] = a.farbe; v["--ak-akzent-text"] = a.text; }
  return v;
}
const AK_FARBEN_OPT = {
  akzent: "#f1ede4",
  akzentName: "Creme",
  akzentHilfe: "Färbt aktive Knöpfe, Soll-Temperatur, Ladelimit und offene Schlösser auf Kachel und Pop-up.",
};

/* ---------------- Entitäten automatisch finden ---------------- */

function akSuchen(hass, vorhanden = {}) {
  const ids = Object.keys(hass?.states || {});
  const out = {};
  /* Gerätepräfix aus dem Akku-Sensor, damit alles vom selben Auto kommt */
  const akku = vorhanden.akku || ids.find((e) => akDom(e) === "sensor" && AK_FELDER.akku.such.slice(0, 1).some((r) => r.test(e)) && !/phone|handy|watch|tablet/.test(e));
  const praefix = akku ? akku.split(".")[1].replace(/_?(battery_level|battery|akku.*|state_of_charge|soc)$/, "") : "";
  const passt = (e) => !praefix || e.split(".")[1].startsWith(praefix);
  for (const [k, f] of Object.entries(AK_FELDER)) {
    if (vorhanden[k]) continue;
    let treffer = "";
    for (const r of f.such) {
      treffer = ids.find((e) => passt(e) && r.test(e) && (k !== "akku" || akDom(e) === "sensor")) || "";
      if (treffer) break;
    }
    if (k === "akku" && akku) treffer = akku;
    if (treffer) out[k] = treffer;
  }
  const finde = (re, dom) => ids.find((e) => passt(e) && (!dom || akDom(e) === dom) && re.test(e)) || "";
  out._extra = {
    spannung: finde(/charger_voltage|charging_voltage|ladespannung/),
    strom: finde(/charger_current|charge_current|charging_current|ladestrom/),
    energie: finde(/energy_added|charge_energy|geladen/),
    tuer: out.schloss || finde(/door|tuer|tür/, "lock"),
    heck: finde(/trunk|tailgate|heckklappe|kofferraum/),
    frunk: finde(/frunk|front_trunk/),
    klappe: finde(/charge_port|ladeklappe/),
    ladeschalter: finde(/^switch\..*charg/),
    praefix,
  };
  return out;
}

/* Beispiel-Konfiguration: findet die Entitäten selbst, sonst neutrale Platzhalter */
function akStandard(hass) {
  const f = akSuchen(hass);
  const x = f._extra || {};
  const e = (k, ersatz) => f[k] || ersatz;
  return {
    type: "custom:auto-karte",
    name: "Mein Auto",
    icon: "mdi:car-electric",
    akku: e("akku", "sensor.auto_akkustand"),
    reichweite: e("reichweite", "sensor.auto_reichweite"),
    laden: e("laden", "sensor.auto_ladestatus"),
    ladeleistung: e("ladeleistung", "sensor.auto_ladeleistung"),
    restladezeit: e("restladezeit", ""),
    ladelimit: e("ladelimit", ""),
    ladestecker: e("ladestecker", "binary_sensor.auto_ladestecker"),
    kilometerstand: e("kilometerstand", "sensor.auto_kilometerstand"),
    status: e("status", "sensor.auto_status"),
    standort: e("standort", "device_tracker.auto_standort"),
    schloss: e("schloss", "lock.auto_tueren"),
    klima: e("klima", "climate.auto_klima"),
    innen_temp: e("innen_temp", ""),
    aussen_temp: e("aussen_temp", "sensor.auto_aussentemperatur"),
    waechter: e("waechter", ""),
    kachel_infos: ["schloss", "klima", "aussen_temp"],
    bloecke: [
      { typ: "akku", titel: "Akku", breite: 1, hoehe: 1 },
      {
        typ: "auto", titel: "", breite: 2, hoehe: 2,
        eintraege: [
          { entity: e("kilometerstand", "sensor.auto_kilometerstand"), name: "Kilometerstand", icon: "mdi:counter" },
          ...(f.waechter ? [{ entity: f.waechter, name: "Wächtermodus", icon: "mdi:cctv" }] : []),
          { entity: e("ladestecker", "binary_sensor.auto_ladestecker"), name: "Ladestecker", icon: "mdi:ev-plug-type2" },
        ],
      },
      { typ: "klima", titel: "Klima", breite: 1, hoehe: 2 },
      { typ: "reichweite", titel: "Reichweite", breite: 1, hoehe: 1, max: 500 },
      {
        typ: "laden", titel: "Laden", breite: 1, hoehe: 2, ...(x.ladeschalter ? { schalter: x.ladeschalter } : {}),
        eintraege: [
          { entity: e("ladeleistung", "sensor.auto_ladeleistung"), name: "Leistung", icon: "mdi:flash" },
          { entity: x.spannung || "sensor.auto_ladespannung", name: "Spannung", icon: "mdi:flash" },
          { entity: x.strom || "sensor.auto_ladestrom", name: "Strom", icon: "mdi:flash" },
          { entity: x.energie || "sensor.auto_energie_geladen", name: "Energie geladen", icon: "mdi:battery-charging" },
        ],
      },
      {
        typ: "schloesser", titel: "", breite: 2, hoehe: 2,
        eintraege: [
          { entity: x.tuer || "lock.auto_tueren", name: "Türen", icon: "mdi:car-door-lock" },
          { entity: x.heck || "cover.auto_heckklappe", name: "Heckklappe" },
          { entity: x.frunk || "cover.auto_frunk", name: "Frunk" },
          { entity: x.klappe || "cover.auto_ladeklappe", name: "Ladeklappe" },
        ],
      },
      {
        typ: "werte", titel: "", breite: 1, hoehe: 2,
        eintraege: [
          { entity: e("aussen_temp", "sensor.auto_aussentemperatur"), name: "Außentemperatur", icon: "mdi:thermometer" },
          { entity: e("status", "sensor.auto_status"), name: "Status", icon: "mdi:car-info" },
          { entity: e("standort", "device_tracker.auto_standort"), name: "Standort", icon: "mdi:crosshairs-gps" },
        ],
      },
    ],
  };
}

/* ---------------- Styles ---------------- */

const AK_CSS = `
:host {
  --ak-bg: var(--ha-card-background, var(--card-background-color, #1c1c1e));
  --ak-block: rgba(255,255,255,.045);
  --ak-blockbg: var(--ak-block);
  --ak-block2: rgba(255,255,255,.08);
  --ak-rand: rgba(255,255,255,.07);
  --ak-text: var(--primary-text-color, #fff);
  --ak-text2: var(--secondary-text-color, #9a9aa0);
  --ak-akzent: #f1ede4;
  --ak-akzent-text: #1c1c1e;
  --ak-gruen: #34c759;
  --ak-gelb: #ffcc00;
  --ak-rot: #ff453a;
  --ak-blau: #0a9be8;
  --ak-orange: #ff9f0a;
  --ak-grau: #8e8e93;
  --ak-radius: 24px;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

/* ---------- Kachel ---------- */
ha-card.kachel {
  display: block; position: relative; overflow: hidden; height: 100%; min-height: 190px;
  border-radius: var(--ak-radius); cursor: pointer; background: var(--ak-bg);
  border: 1px solid var(--ak-rand); color: var(--ak-text); transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.k-auto { position: absolute; right: 2%; top: 18%; width: 58%; height: 52%; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.k-auto .auto-img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 12px 18px rgba(0,0,0,.45)); }
.k-auto .auto-img svg, .b-auto-bild .auto-img svg, .d-auto-bild .auto-img svg { width: 100%; height: 100%; display: block; }
.inhalt { position: relative; height: 100%; min-height: 190px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgba(255,255,255,.1); color: var(--ak-akzent); --mdc-icon-size: 24px; }
.kopf-text { min-width: 0; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { font-size: 12.5px; color: var(--ak-text2); display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.punkt { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--sf, var(--ak-grau)); box-shadow: 0 0 8px var(--sf, transparent); }
.laedt .punkt { animation: ak-puls 1.6s ease-in-out infinite; }
.k-unten { display: flex; flex-direction: column; gap: 10px; }
.k-akku { display: flex; align-items: flex-end; gap: 12px; max-width: 62%; }
.k-akku-zahl { font-size: 34px; font-weight: 700; line-height: 1; letter-spacing: -.02em; display: flex; align-items: baseline; gap: 2px; }
.k-akku-zahl small { font-size: 15px; font-weight: 600; opacity: .7; }
.k-akku-zahl ha-icon { --mdc-icon-size: 22px; color: var(--hf); align-self: center; margin-right: 4px; }
.k-akku-rest { font-size: 13px; color: var(--ak-text2); padding-bottom: 3px; white-space: nowrap; }
.balken { position: relative; height: 10px; border-radius: 6px; background: rgba(255,255,255,.12); overflow: visible; }
.balken > .fuell { height: 100%; border-radius: inherit; background: var(--hf); transition: width .6s ease; position: relative; overflow: hidden; }
.laedt .balken > .fuell::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent); animation: ak-glanz 2s linear infinite; }
.balken .limit { position: absolute; top: -3px; bottom: -3px; width: 3px; border-radius: 2px; background: var(--ak-akzent); box-shadow: 0 0 6px rgba(0,0,0,.5); }
.k-akku-wrap { max-width: 62%; display: flex; flex-direction: column; gap: 8px; }
.k-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.k-chip { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.08); font-size: 12.5px; font-weight: 500; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; --mdc-icon-size: 15px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.k-chip ha-icon { color: var(--ak-text2); flex: none; }
.k-chip.warn ha-icon { color: var(--ak-orange); }
.k-chip.gut ha-icon { color: var(--ak-gruen); }
.k-chip.akz { background: color-mix(in srgb, var(--ak-akzent) 18%, transparent); }
.k-chip.akz ha-icon { color: var(--ak-akzent); }
.k-chip .k-lbl { color: var(--ak-text2); }
ha-card.kachel.hell { color: #1c1c1e; --ak-text2: rgba(0,0,0,.6); }
ha-card.kachel.hell .ikon, ha-card.kachel.hell .k-chip { background: rgba(0,0,0,.08); }
ha-card.kachel.hell .balken { background: rgba(0,0,0,.12); }
ha-card.kachel.mit-bild { color: #fff; --ak-text2: rgba(255,255,255,.75); }

@keyframes ak-puls { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes ak-glanz { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes ak-blitz { 0%,100% { opacity: 1; } 50% { opacity: .4; } }

/* ---------- Pop-up ---------- */
.overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; transition: opacity .2s ease; font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); }
.overlay.sichtbar { opacity: 1; }
.fenster { width: min(var(--pb, 1300px), 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--ak-bg); color: var(--ak-text); border: 1px solid var(--ak-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; transform: translateY(18px) scale(.98); transition: transform .25s ease; }
.sichtbar .fenster { transform: none; }
.p-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 12px; }
.p-kopf .ikon { background: var(--ak-block2); }
.p-kurz { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.pill { padding: 6px 12px; border-radius: 999px; background: var(--ak-block2); font-size: 13px; font-weight: 600; white-space: nowrap; display: flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.pill ha-icon { color: var(--hf, var(--ak-text2)); }
.zu { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--ak-block2); display: grid; place-items: center; --mdc-icon-size: 20px; }
.p-body { overflow: auto; padding: 4px 18px 18px; }
.raster { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(150px, auto); grid-auto-flow: row dense; gap: 14px; }
.block { position: relative; min-width: 0; background: var(--ak-blockbg); color: var(--ak-text); border: 1px solid var(--ak-rand); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.w1 { grid-column: span 1; } .w2 { grid-column: span 2; } .w3 { grid-column: span 3; } .w4 { grid-column: span 4; }
.h2 { grid-row: span 2; } .h3 { grid-row: span 3; }
.b-titel { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ak-text2); }
.b-titel .rechts { display: flex; gap: 8px; text-transform: none; letter-spacing: 0; font-weight: 500; align-items: center; --mdc-icon-size: 15px; }
.fehlt { opacity: .45; }
.b-leer { flex: 1; display: grid; place-items: center; color: var(--ak-text2); font-size: 13px; text-align: center; }

/* Halbkreis */
.halb { position: relative; width: 100%; max-width: 280px; margin: auto; aspect-ratio: 200 / 120; }
.halb svg { width: 100%; height: auto; display: block; overflow: visible; }
.h-bg { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 22; }
.h-wert { fill: none; stroke: var(--hf); stroke-width: 22; transition: stroke-dasharray .6s ease; }
.glanz .h-wert { animation: ak-sanft 2.4s ease-in-out infinite; }
@keyframes ak-sanft { 0%,100% { opacity: 1; } 50% { opacity: .7; } }
.h-mitte { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.h-wert-t { font-size: 34px; font-weight: 700; letter-spacing: -.02em; line-height: 1; white-space: nowrap; }
.h-wert-t small { font-size: 16px; font-weight: 600; opacity: .7; margin-left: 2px; }
.h-label { font-size: 13px; color: var(--ak-text2); }
.b-halb { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.b-halb-unter { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--ak-text2); }

/* Auto-Block */
.b-auto-bild { flex: 1 1 auto; min-height: 140px; display: flex; align-items: center; justify-content: center; }
.b-auto-bild .auto-img { width: 92%; max-height: 240px; height: 100%; object-fit: contain; filter: drop-shadow(0 18px 24px rgba(0,0,0,.5)); }

/* Listen */
.liste { display: flex; flex-direction: column; gap: 6px; }
.zeile { display: flex; align-items: center; gap: 12px; padding: 10px 10px; border-radius: 14px; min-height: 48px; }
.zeile > ha-icon { flex: none; color: var(--ak-text2); --mdc-icon-size: 22px; }
.zeile.an > ha-icon { color: var(--ak-akzent); }
.zeile.warn > ha-icon { color: var(--ak-orange); }
.z-name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.z-name small { display: block; font-size: 11.5px; color: var(--ak-text2); }
.z-wert { font-size: 14.5px; font-weight: 600; white-space: nowrap; text-align: right; }

/* Laden */
.lade-kopf { display: flex; align-items: center; gap: 10px; }
.lade-ikon { flex: none; width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; background: var(--ak-block2); color: var(--ak-text2); --mdc-icon-size: 22px; }
.laedt .lade-ikon { background: color-mix(in srgb, var(--ak-gruen) 20%, transparent); color: var(--ak-gruen); }
.laedt .lade-ikon ha-icon { animation: ak-blitz 1.6s ease-in-out infinite; }
.lade-text { flex: 1; min-width: 0; }
.lade-text b { display: block; font-size: 15px; }
.lade-text span { font-size: 12px; color: var(--ak-text2); }

/* Schlösser */
.kacheln { flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
.schl { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 14px 8px; border-radius: 18px; background: var(--ak-block); text-align: center; min-height: 110px; transition: background .2s, transform .15s; --mdc-icon-size: 52px; }
.schl ha-icon { color: var(--ak-text); }
.schl .s-name { font-size: 15px; font-weight: 500; }
.schl .s-zu { font-size: 12px; color: var(--ak-text2); margin-top: -4px; }
.schl.offen { background: color-mix(in srgb, var(--ak-orange) 14%, transparent); }
.schl.offen ha-icon { color: var(--ak-orange); }
.schl:hover { background: var(--ak-block2); }
.schl:active { transform: scale(.97); }

/* Klima */
.b-klima { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
.ring-a { position: relative; width: 100%; max-width: 240px; aspect-ratio: 1; margin: 0 auto -12px; }
.ring-a svg { width: 100%; height: 100%; display: block; }
.r-bg { fill: none; stroke: rgba(255,255,255,.1); stroke-width: 6; stroke-linecap: round; }
.r-wert { fill: none; stroke: var(--kf, var(--ak-akzent)); stroke-width: 6; stroke-linecap: round; }
.r-soll { fill: var(--kf, var(--ak-akzent)); stroke: var(--ak-bg); stroke-width: 3; }
.r-mitte { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
.r-soll-t { font-size: 52px; font-weight: 500; letter-spacing: -.03em; line-height: 1; }
.r-soll-t small { font-size: 18px; vertical-align: top; margin-left: 2px; opacity: .8; }
.r-ist { font-size: 14px; }
.r-unter { font-size: 13px; color: var(--ak-text2); }
.k-knoepfe { display: flex; gap: 10px; align-items: center; justify-content: center; }
.k-knoepfe button { width: 42px; height: 42px; border-radius: 14px; background: var(--ak-block2); display: grid; place-items: center; font-size: 22px; line-height: 1; --mdc-icon-size: 22px; transition: background .15s; }
.k-knoepfe button.an { background: var(--ak-akzent); color: var(--ak-akzent-text); }
.k-knoepfe button:active { transform: scale(.95); }
.k-name { font-size: 15px; font-weight: 500; }

/* Große Werte */
.werte { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.wert { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 12px 14px; border-radius: 18px; background: var(--ak-block); position: relative; min-height: 76px; transition: background .2s; }
.wert:hover { background: var(--ak-block2); }
.wert ha-icon { position: absolute; right: 14px; top: 12px; color: var(--ak-text2); --mdc-icon-size: 24px; }
.w-name { font-size: 13px; color: var(--ak-text2); padding-right: 30px; }
.w-wert { font-size: 26px; font-weight: 500; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Schalter */
.schalter-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; flex: 1; align-content: start; }
.schalter { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 16px; background: var(--ak-block); text-align: left; transition: background .2s; min-height: 62px; }
.schalter .s-ikon { flex: none; width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: var(--ak-block2); color: var(--ak-text2); --mdc-icon-size: 22px; transition: all .2s; }
.schalter.an { background: color-mix(in srgb, var(--ak-akzent) 10%, transparent); }
.schalter.an .s-ikon { background: var(--ak-akzent); color: var(--ak-akzent-text); }
.schalter .z-name { font-weight: 500; }

/* Tasten */
.tasten { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; flex: 1; align-content: center; }
.taste { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 16px; background: var(--ak-block); font-size: 13px; font-weight: 500; --mdc-icon-size: 24px; }
.taste:active { background: var(--ak-block2); }

/* Kippschalter */
.kipp { flex: none; position: relative; width: 44px; height: 26px; border-radius: 999px; background: rgba(255,255,255,.14); transition: background .2s; padding: 0; }
.kipp::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); transition: transform .2s; }
.kipp.an { background: var(--ak-gruen); }
.kipp.an::after { transform: translateX(18px); }

/* Pop-up mit Bild */
.fenster.mit-bild { background-size: cover; background-position: center; }
.fenster.mit-bild .block { background: rgba(20,20,22,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: rgba(255,255,255,.1); }
.fenster.mit-bild, .fenster.mit-bild .b-titel { color: #fff; }

/* Klickbar */
[data-detail], .klickbar { cursor: pointer; }
.zeile[data-detail] { transition: background .15s, transform .15s; }
.zeile[data-detail]:hover, .schalter[data-detail]:hover { background: var(--ak-block2); }
.zeile[data-detail]:active, .wert:active { transform: scale(.98); }
.block.klickbar:hover { border-color: rgba(255,255,255,.14); }
.schalter .s-ikon { border: 0; cursor: pointer; }

/* Detail-Pop-up */
.detail { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.45); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); opacity: 0; transition: opacity .2s ease; }
.detail.sichtbar { opacity: 1; }
.d-box { width: min(500px, 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--ak-bg); color: var(--ak-text); border: 1px solid var(--ak-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.6); overflow: hidden; transform: translateY(14px) scale(.97); transition: transform .25s ease; }
.d-box.mittel { width: min(760px, 100%); }
.sichtbar .d-box { transform: none; }
.d-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 10px; }
.d-kopf .ikon { background: var(--ak-block2); color: var(--sf, var(--ak-akzent)); }
.d-kopf .zu { margin-left: auto; }
.d-inhalt { overflow: auto; padding: 6px 18px 20px; display: flex; flex-direction: column; gap: 16px; }
.d-gross { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 6px 0; }
.d-wert { font-size: 40px; font-weight: 700; letter-spacing: -.02em; line-height: 1.05; text-align: center; }
.d-unter { font-size: 13px; color: var(--ak-text2); text-align: center; }
.d-unter:empty { display: none; }
.d-rund { width: 112px; height: 112px; border-radius: 50%; display: grid; place-items: center; background: var(--ak-block2); color: var(--ak-text2); --mdc-icon-size: 52px; transition: all .25s ease; }
.d-rund.an { background: var(--ak-akzent); color: var(--ak-akzent-text); box-shadow: 0 0 40px color-mix(in srgb, var(--ak-akzent) 45%, transparent); }
.d-rund.offen { background: color-mix(in srgb, var(--ak-orange) 22%, transparent); color: var(--ak-orange); }
.d-rund:active { transform: scale(.95); }
.d-knoepfe { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.d-knoepfe button { display: flex; align-items: center; gap: 8px; padding: 12px 18px; border-radius: 16px; background: var(--ak-block2); font-weight: 600; --mdc-icon-size: 20px; }
.d-knoepfe button.akz { background: var(--ak-akzent); color: var(--ak-akzent-text); }
.d-knoepfe button:active { transform: scale(.97); }
.d-regler { display: flex; align-items: center; gap: 12px; }
.d-knopf { flex: none; width: 46px; height: 46px; border-radius: 16px; background: var(--ak-block2); font-size: 24px; line-height: 1; display: grid; place-items: center; }
.d-knopf:active { background: var(--ak-akzent); color: var(--ak-akzent-text); }
input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; width: 100%; height: 10px; border-radius: 6px; outline: none; margin: 4px 0; background: linear-gradient(90deg, var(--ak-akzent) var(--v), rgba(255,255,255,.12) var(--v)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); cursor: pointer; }
input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: #fff; cursor: pointer; }
.d-chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.d-chips:empty { display: none; }
.d-chips button { padding: 8px 14px; border-radius: 999px; background: var(--ak-block); border: 1px solid var(--ak-rand); font-size: 13px; font-weight: 500; transition: all .15s; }
.d-chips button.an { background: var(--ak-akzent); border-color: transparent; color: var(--ak-akzent-text); }
.d-sek { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ak-text2); text-align: center; margin-bottom: -8px; }
.d-auto-bild { height: 200px; display: flex; align-items: center; justify-content: center; }
.d-auto-bild .auto-img { width: 90%; height: 100%; object-fit: contain; }

.d-graph { background: var(--ak-blockbg); color: var(--ak-text); border: 1px solid var(--ak-rand); border-radius: 20px; padding: 12px 14px; }
.d-graph-kopf { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ak-text2); }
.bereich { display: flex; gap: 4px; text-transform: none; letter-spacing: 0; }
.bereich button { padding: 4px 9px; border-radius: 999px; font-size: 12px; background: var(--ak-block2); }
.bereich button.an { background: var(--ak-akzent); color: var(--ak-akzent-text); }
.graph-wrap { position: relative; padding-left: 38px; }
.graph { width: 100%; height: 150px; display: block; overflow: visible; }
.g-linie { stroke: rgba(255,255,255,.06); stroke-dasharray: 4 6; vector-effect: non-scaling-stroke; }
.g-achse-y { position: absolute; left: 0; top: 0; height: 150px; display: flex; flex-direction: column; justify-content: space-between; font-size: 11px; color: var(--ak-text2); }
.g-achse-x { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--ak-text2); }
.g-werte { display: flex; justify-content: space-around; gap: 8px; margin: 12px -38px 0 0; padding-top: 10px; border-top: 1px solid var(--ak-rand); font-size: 12px; color: var(--ak-text2); }
.g-werte b { color: var(--ak-text); font-weight: 600; margin-left: 3px; }
.d-lade { padding: 26px 0; text-align: center; color: var(--ak-text2); font-size: 13px; }
.zeitleiste { display: flex; flex-direction: column; }
.zl { display: flex; align-items: center; gap: 10px; padding: 8px 2px; border-bottom: 1px solid var(--ak-rand); font-size: 13.5px; }
.zl:last-child { border-bottom: 0; }
.zl-punkt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.2); }
.zl.jetzt .zl-punkt { background: var(--ak-akzent); box-shadow: 0 0 8px var(--ak-akzent); }
.zl-wert { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.zl.jetzt .zl-wert { font-weight: 600; }
.zl-zeit { font-size: 12px; color: var(--ak-text2); white-space: nowrap; }
.d-attr { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.d-attr > div { min-width: 0; padding: 10px 12px; border-radius: 14px; background: var(--ak-block); }
.d-attr span { display: block; font-size: 11.5px; color: var(--ak-text2); margin-bottom: 2px; }
.d-attr b { display: block; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mehr { align-self: center; display: flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 999px; background: var(--ak-block); font-size: 13px; color: var(--ak-text2); --mdc-icon-size: 16px; text-decoration: none; }
.mehr:hover { background: var(--ak-block2); color: var(--ak-text); }
.d-links { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }

/* Rückfrage */
.frage { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; background: rgba(0,0,0,.45); }
.frage-box { width: min(340px, 90vw); padding: 22px; border-radius: 24px; background: var(--ak-bg); color: var(--ak-text); border: 1px solid var(--ak-rand); box-shadow: 0 20px 60px rgba(0,0,0,.5); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; --mdc-icon-size: 40px; }
.frage-box ha-icon { color: var(--ak-orange); }
.frage-text { font-size: 15px; font-weight: 500; }
.frage-knoepfe { display: flex; gap: 10px; width: 100%; }
.frage-knoepfe button { flex: 1; padding: 11px; border-radius: 14px; background: var(--ak-block2); font-weight: 600; }
.frage-knoepfe button.ja { background: var(--ak-akzent); color: var(--ak-akzent-text); }

/* Helle Blöcke */
.raster.bl-hell .block, .d-box.bl-hell .d-graph { --ak-text: #1c1c1e; --ak-text2: rgba(0,0,0,.58); --ak-block: rgba(0,0,0,.05); --ak-block2: rgba(0,0,0,.09); --ak-rand: rgba(0,0,0,.08); }
.raster.bl-hell .h-bg, .raster.bl-hell .r-bg { stroke: rgba(0,0,0,.1); }

/* Responsiv */
@media (max-width: 1000px) {
  .raster { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .w3, .w4 { grid-column: span 2; }
}
@media (max-width: 600px) {
  .overlay { padding: 0; align-items: flex-end; }
  .fenster { width: 100%; max-height: 94vh; max-height: 94dvh; border-radius: 28px 28px 0 0; }
  .raster { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; }
  .w1, .w2, .w3, .w4 { grid-column: span 1; }
  .h2, .h3 { grid-row: span 1; }
  .p-kurz { display: none; }
  .p-kopf .zu { margin-left: auto; }
  .detail { padding: 0; align-items: flex-end; }
  .d-box, .d-box.mittel { width: 100%; max-height: 92vh; max-height: 92dvh; border-radius: 28px 28px 0 0; }
}
`;

/* ---------------- Karte ---------------- */

class AutoKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("auto-karte-editor");
  }
  static getStubConfig(hass) {
    return akStandard(hass);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._verlauf = {};
    this._laed = {};
    this._tmp = {};
    this._busy = false;
  }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    this._config = hfNorm({
      ...config,
      bloecke: Array.isArray(config.bloecke) ? config.bloecke : [],
      kachel_infos: Array.isArray(config.kachel_infos) ? config.kachel_infos : ["schloss", "klima", "aussen_temp"],
    });
    this._kSig = null;
    this._popSig = null;
    this._entitaeten = this._sammeln();
    this._kachelBauen();
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  getCardSize() {
    return 4;
  }

  getGridOptions() {
    return { columns: 6, rows: 4, min_columns: 3, min_rows: 3 };
  }

  disconnectedCallback() {
    this._schliessen(true);
  }

  _sammeln() {
    const c = this._config, l = new Set();
    Object.keys(AK_FELDER).forEach((k) => c[k] && l.add(c[k]));
    if (c.bild_entity) l.add(c.bild_entity);
    (c.kachel_extra || []).forEach((e) => e && l.add(typeof e === "string" ? e : e.entity));
    c.bloecke.forEach((b) => {
      ["entity", "schalter", "limit"].forEach((k) => b[k] && l.add(b[k]));
      (b.eintraege || []).forEach((e) => e.entity && l.add(e.entity));
    });
    return [...l].filter(Boolean);
  }

  _sig(liste) {
    const h = this._hass;
    return liste.map((e) => { const s = h.states[e]; return s ? s.state + "|" + s.last_updated : "-"; }).join(";");
  }

  _update() {
    if (!this._hass || !this._config) return;
    const sig = this._sig(this._entitaeten);
    if (sig !== this._kSig) {
      this._kSig = sig;
      this._kachelUpdate();
    }
    if (this._pop) this._popUpdate();
  }

  /* Gemeinsame Werte von Kachel und Pop-up */
  _daten() {
    const c = this._config, h = this._hass;
    const akku = akNum(h.states[c.akku]);
    const laedt = akLaedt(h, c);
    const rs = h.states[c.reichweite];
    const ls = h.states[c.ladelimit];
    const limit = akNum(ls);
    const st = h.states[c.status];
    const ort = h.states[c.standort];
    let statusText = akOk(st) ? akFmt(h, st) : "";
    if (laedt) statusText = "Lädt" + (akOk(h.states[c.ladeleistung]) ? " · " + akFmt(h, h.states[c.ladeleistung]) : "");
    return {
      akku: akku === null ? null : Math.max(0, Math.min(100, Math.round(akku))),
      laedt,
      reichweite: akOk(rs) ? akFmt(h, rs) : "",
      limit: limit !== null && limit > 0 && limit <= 100 ? limit : null,
      status: statusText,
      ort: akOk(ort) ? akFmt(h, ort) : "",
      farbe: akAkkuFarbe(akku, laedt),
    };
  }

  /* Eine Info für die Kachel: { icon, text, klasse } */
  _info(key) {
    const c = this._config, h = this._hass, f = AK_FELDER[key];
    const ent = f ? c[key] : key;
    const s = h.states[ent];
    if (!s) return null;
    let icon = f?.icon || s.attributes?.icon || AK_DOM_ICON[akDom(ent)] || "mdi:information-outline";
    let text = akFmt(h, s), klasse = "";
    const lbl = f ? f.kurz : akName(h, ent);
    if (key === "schloss") {
      const offen = akOffen(s);
      icon = offen ? "mdi:lock-open-variant" : "mdi:lock";
      klasse = offen ? "warn" : "";
    } else if (key === "laden") {
      const l = akLaedt(h, c);
      icon = l ? "mdi:battery-charging" : "mdi:power-plug-off-outline";
      klasse = l ? "gut" : "";
      if (l && akOk(h.states[c.ladeleistung])) text += " · " + akFmt(h, h.states[c.ladeleistung]);
    } else if (key === "ladestecker") {
      const an = akOffen(s);
      icon = an ? "mdi:ev-plug-type2" : "mdi:power-plug-off-outline";
      klasse = an ? "gut" : "";
    } else if (key === "klima") {
      const an = s.state !== "off";
      icon = an ? "mdi:fan" : "mdi:fan-off";
      klasse = an ? "akz" : "";
      const ist = parseFloat(s.attributes?.current_temperature);
      text = akFmt(h, s) + (!isNaN(ist) ? ` · ${akRund(ist)} ${h.config?.unit_system?.temperature || "°C"}` : "");
    } else if (key === "waechter") {
      klasse = akAn(s) ? "akz" : "";
    } else if (key === "standort") {
      icon = s.state === "home" ? "mdi:home-map-marker" : "mdi:map-marker";
    }
    return { icon, text, klasse, lbl, ent };
  }

  /* ---------- Kachel ---------- */

  _kachelBauen() {
    this.shadowRoot.innerHTML = `<style>${AK_CSS}</style><ha-card class="kachel"></ha-card>`;
    this.shadowRoot.querySelector("ha-card").addEventListener("click", () => this._oeffnen());
  }

  _kachelUpdate() {
    const card = this.shadowRoot.querySelector("ha-card");
    if (!card || !this._hass) return;
    const c = this._config, d = this._daten();
    const k = hfKachel(c, AK_FARBEN_OPT);
    card.style.background = k.bg;
    card.className = `kachel ${k.hell ? "hell" : ""} ${k.art === "bild" && c.kachel_bild ? "mit-bild" : ""} ${d.laedt ? "laedt" : ""}`;
    Object.entries({ "--ak-akzent": null, "--ak-akzent-text": null, ...akFarbVars(c) }).forEach(([n, v]) => (v ? card.style.setProperty(n, v) : card.style.removeProperty(n)));
    card.style.setProperty("--hf", d.farbe);
    card.style.setProperty("--sf", d.laedt ? "var(--ak-gruen)" : d.farbe);
    const zeigeAkku = c.kachel_akku !== false && c.akku;
    const infos = [...(c.kachel_infos || []), ...(c.kachel_extra || []).map((e) => (typeof e === "string" ? e : e?.entity))]
      .filter(Boolean).map((key) => this._info(key)).filter(Boolean);
    const unter = [d.status, c.kachel_ort_im_titel !== false ? d.ort : ""].filter(Boolean).join(" · ");
    card.innerHTML = `
      ${c.kachel_bild_zeigen !== false ? `<div class="k-auto">${akBildHtml(this._hass, c)}</div>` : ""}
      <div class="inhalt">
        <div class="kopf">
          <div class="ikon"><ha-icon icon="${akEsc(c.icon || "mdi:car")}"></ha-icon></div>
          <div class="kopf-text">
            <div class="name">${akEsc(c.name || "Auto")}</div>
            ${unter ? `<div class="status"><span class="punkt"></span>${akEsc(unter)}</div>` : ""}
          </div>
        </div>
        <div class="k-unten">
          ${zeigeAkku ? `<div class="k-akku-wrap">
            <div class="k-akku">
              <div class="k-akku-zahl"><ha-icon icon="${akAkkuIcon(d.akku, d.laedt)}"></ha-icon>${d.akku ?? "—"}<small>%</small></div>
              ${d.reichweite ? `<div class="k-akku-rest">${akEsc(d.reichweite)}</div>` : ""}
            </div>
            <div class="balken"><div class="fuell" style="width:${d.akku ?? 0}%"></div>${d.limit !== null ? `<div class="limit" style="left:calc(${d.limit}% - 1px)"></div>` : ""}</div>
          </div>` : ""}
          ${infos.length ? `<div class="k-chips">${infos.map((i) => `<span class="k-chip ${i.klasse}" title="${akEsc(i.lbl)}"><ha-icon icon="${akEsc(i.icon)}"></ha-icon>${c.kachel_beschriftung ? `<span class="k-lbl">${akEsc(i.lbl)}</span>` : ""}${akEsc(i.text)}</span>`).join("")}</div>` : ""}
        </div>
      </div>`;
  }

  /* ---------- Pop-up ---------- */

  _oeffnen() {
    if (this._pop) return;
    const host = document.createElement("div");
    host.className = "auto-karte-popup";
    const sr = host.attachShadow({ mode: "open" });
    const c = this._config, pop = hfPopup(c);
    const breite = parseInt(c.popup_breite) || 1300;
    let ovStil = Object.entries(akFarbVars(c)).map(([k, v]) => `${k}:${v};`).join(""), fStil = `--pb:${breite}px;`, fKlasse = "";
    if (pop.farbe) ovStil += `--ak-bg:${pop.farbe};`;
    else if (pop.bild) { fStil += `background:${pop.bild};`; fKlasse = "mit-bild"; }
    sr.innerHTML = `
      <style>${AK_CSS}</style>
      <div class="overlay" style="${ovStil}">
        <div class="fenster ${fKlasse}" style="${fStil}">
          <div class="p-kopf"></div>
          <div class="p-body"><div class="raster ${hfBlockHell(c) ? "bl-hell" : ""}"></div></div>
        </div>
        <div class="detail-host"></div>
        <div class="frage-host"></div>
      </div>`;
    document.body.appendChild(host);
    this._popHost = host;
    this._pop = sr;
    const ov = sr.querySelector(".overlay");
    ov.addEventListener("click", (e) => { if (e.target === ov) this._schliessen(); });
    sr.addEventListener("click", (e) => this._klick(e));
    sr.addEventListener("change", (e) => this._aenderung(e));
    sr.addEventListener("input", (e) => {
      if (!e.target.matches("input[type=range]")) return;
      const t = e.target, min = parseFloat(t.min) || 0, max = parseFloat(t.max) || 100;
      t.style.setProperty("--v", ((t.value - min) / (max - min)) * 100 + "%");
      const w = t.closest(".d-inhalt")?.querySelector(".live-wert");
      if (w) w.textContent = `${akRund(parseFloat(t.value))}${t.dataset.einheit ? " " + t.dataset.einheit : ""}`;
    });
    sr.addEventListener("pointerdown", (e) => { if (e.target.matches("input[type=range]")) this._busy = true; });
    this._los = () => { if (this._busy) { this._busy = false; setTimeout(() => this._popUpdate(true), 400); } };
    window.addEventListener("pointerup", this._los);
    this._esc = (e) => {
      if (e.key !== "Escape") return;
      if (this._frageFn) return this._frageZu();
      if (this._detail) return this._detailZu();
      this._schliessen();
    };
    document.addEventListener("keydown", this._esc);
    this._popSig = null;
    this._popUpdate(true);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("sichtbar")));
  }

  _schliessen(sofort) {
    if (!this._pop) return;
    const host = this._popHost;
    this._pop = null;
    this._popHost = null;
    this._detail = null;
    this._frageFn = null;
    window.removeEventListener("pointerup", this._los);
    document.removeEventListener("keydown", this._esc);
    const ov = host.shadowRoot.querySelector(".overlay");
    if (sofort || !ov) return host.remove();
    ov.classList.remove("sichtbar");
    setTimeout(() => host.remove(), 220);
  }

  _popUpdate(erzwingen) {
    if (!this._pop || !this._hass || this._busy) return;
    const sig = this._sig(this._entitaeten) + "|" + (this._detail ? this._sig([this._detail.ent]) : "");
    if (!erzwingen && sig === this._popSig) return;
    this._popSig = sig;
    const c = this._config, d = this._daten();
    const kopf = this._pop.querySelector(".p-kopf");
    kopf.className = `p-kopf ${d.laedt ? "laedt" : ""}`;
    kopf.style.setProperty("--sf", d.laedt ? "var(--ak-gruen)" : d.farbe);
    kopf.style.setProperty("--hf", d.farbe);
    const unter = [d.status, d.ort].filter(Boolean).join(" · ");
    kopf.innerHTML = `
      <div class="ikon"><ha-icon icon="${akEsc(c.icon || "mdi:car")}"></ha-icon></div>
      <div class="kopf-text">
        <div class="name">${akEsc(c.name || "Auto")}</div>
        ${unter ? `<div class="status"><span class="punkt"></span>${akEsc(unter)}</div>` : ""}
      </div>
      <div class="p-kurz">
        ${d.akku !== null ? `<span class="pill klickbar" data-detail="${akEsc(c.akku)}"><ha-icon icon="${akAkkuIcon(d.akku, d.laedt)}"></ha-icon>${d.akku} %</span>` : ""}
        ${d.reichweite ? `<span class="pill klickbar" data-detail="${akEsc(c.reichweite)}"><ha-icon icon="mdi:map-marker-distance"></ha-icon>${akEsc(d.reichweite)}</span>` : ""}
      </div>
      <button class="zu" data-akt="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;
    const raster = this._pop.querySelector(".raster");
    raster.innerHTML = c.bloecke.map((b, i) => this._block(b, i, d)).join("") || `<div class="block w4"><div class="b-leer">Noch keine Blöcke. Im Editor unter „Pop-up-Blöcke“ hinzufügen.</div></div>`;
    if (this._detail) this._detailRender();
  }

  _block(b, i, d) {
    const breite = Math.min(4, Math.max(1, parseInt(b.breite) || 1));
    const hoehe = Math.min(3, Math.max(1, parseInt(b.hoehe) || 1));
    const kl = `block w${breite} h${hoehe} t-${b.typ}`;
    const titel = (rechts = "") => (b.titel ? `<div class="b-titel"><span>${akEsc(b.titel)}</span>${rechts}</div>` : "");
    const f = this[`_b_${b.typ}`];
    if (!f) return `<div class="${kl}">${titel()}<div class="b-leer">Unbekannter Typ: ${akEsc(b.typ)}</div></div>`;
    return f.call(this, b, i, kl, titel, d);
  }

  /* Attribut zum Öffnen des Detail-Pop-ups */
  _det(ent, name, icon) {
    if (!ent) return "";
    return `data-detail="${akEsc(ent)}"${name ? ` data-dname="${akEsc(name)}"` : ""}${icon ? ` data-dicon="${akEsc(icon)}"` : ""}`;
  }

  _b_akku(b, i, kl, titel, d) {
    const c = this._config, h = this._hass;
    const ent = b.entity || c.akku;
    const s = h.states[ent];
    const p = ent === c.akku ? d.akku : akNum(s);
    const laedt = d.laedt;
    const unter = [];
    if (laedt) unter.push(`<span style="color:var(--ak-gruen)">⚡ Lädt</span>`);
    if (d.limit !== null && b.limit_zeigen !== false) unter.push(`<span>Limit ${Math.round(d.limit)} %</span>`);
    return `<div class="${kl} klickbar ${s ? "" : "fehlt"}" ${this._det(ent, b.titel || "Akku", "mdi:battery")}>
      <div class="b-halb">${akHalb((p ?? 0) / 100, akAkkuFarbe(p, laedt), `${p ?? "—"}<small>%</small>`, b.titel || "Akku", laedt)}</div>
      ${unter.length ? `<div class="b-halb-unter">${unter.join("")}</div>` : ""}
    </div>`;
  }

  _b_reichweite(b, i, kl) {
    const c = this._config, h = this._hass;
    const ent = b.entity || c.reichweite;
    const s = h.states[ent];
    const v = akNum(s);
    const max = parseFloat(b.max) || 500;
    const farbe = hfFarbe(b.farbe) || "var(--ak-blau)";
    return `<div class="${kl} klickbar ${s ? "" : "fehlt"}" ${this._det(ent, b.titel || "Reichweite", "mdi:map-marker-distance")}>
      <div class="b-halb">${akHalb((v ?? 0) / max, farbe, s ? akEsc(akFmt(h, s)) : "—", b.titel || "Reichweite")}</div>
    </div>`;
  }

  _b_anzeige(b, i, kl) {
    const h = this._hass, s = h.states[b.entity];
    const v = akNum(s);
    const min = parseFloat(b.min) || 0, max = parseFloat(b.max) || 100;
    const farbe = hfFarbe(b.farbe) || "var(--ak-akzent)";
    return `<div class="${kl} klickbar ${s ? "" : "fehlt"}" ${this._det(b.entity, b.titel, b.icon)}>
      <div class="b-halb">${akHalb(((v ?? min) - min) / ((max - min) || 1), farbe, s ? akEsc(akFmt(h, s)) : "—", b.titel || akName(h, b.entity))}</div>
    </div>`;
  }

  _zeile(e, extraKl = "") {
    const h = this._hass, s = h.states[e.entity];
    const dom = akDom(e.entity);
    let icon = e.icon || s?.attributes?.icon || AK_DOM_ICON[dom] || "mdi:information-outline";
    let kl = extraKl;
    if (s && ["lock", "cover"].includes(dom) && akOffen(s)) kl += " warn";
    else if (s && ["switch", "input_boolean", "alarm_control_panel"].includes(dom) && akAn(s)) kl += " an";
    return `<div class="zeile ${kl} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
      <ha-icon icon="${akEsc(icon)}"></ha-icon>
      <div class="z-name">${akEsc(akName(h, e.entity, e.name))}</div>
      <div class="z-wert">${s ? akEsc(akFmt(h, s)) : "—"}</div>
    </div>`;
  }

  _b_auto(b, i, kl, titel) {
    const liste = (b.eintraege || []).filter((e) => e.entity).map((e) => this._zeile(e)).join("");
    return `<div class="${kl}">${titel()}
      <div class="b-auto-bild klickbar" data-akt="auto">${akBildHtml(this._hass, this._config)}</div>
      ${liste ? `<div class="liste">${liste}</div>` : ""}
    </div>`;
  }

  _b_liste(b, i, kl, titel) {
    const liste = (b.eintraege || []).filter((e) => e.entity).map((e) => this._zeile(e)).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${liste || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
  }

  _b_laden(b, i, kl, titel, d) {
    const c = this._config, h = this._hass;
    const ls = h.states[c.laden];
    const stecker = h.states[c.ladestecker];
    const rest = h.states[c.restladezeit];
    let txt = d.laedt ? "Lädt" : akOk(ls) ? akFmt(h, ls) : akOk(stecker) ? (akOffen(stecker) ? "Angesteckt" : "Nicht angesteckt") : "Nicht aktiv";
    const neben = [];
    if (d.laedt && akOk(rest)) neben.push(`Voll: ${akFmt(h, rest)}`);
    if (d.limit !== null) neben.push(`Limit ${Math.round(d.limit)} %`);
    const sch = b.schalter && h.states[b.schalter];
    const liste = (b.eintraege || []).filter((e) => e.entity).map((e) => this._zeile(e)).join("");
    return `<div class="${kl} ${d.laedt ? "laedt" : ""}">${titel()}
      <div class="lade-kopf">
        <div class="lade-ikon klickbar" ${this._det(c.laden || c.ladestecker, "Ladestatus", "mdi:ev-station")}><ha-icon icon="${d.laedt ? "mdi:lightning-bolt" : "mdi:ev-station"}"></ha-icon></div>
        <div class="lade-text klickbar" ${this._det(c.laden || c.ladestecker, "Ladestatus", "mdi:ev-station")}><b>${akEsc(txt)}</b><span>${akEsc(neben.join(" · "))}</span></div>
        ${sch ? `<button class="kipp ${akAn(sch) ? "an" : ""}" data-akt="toggle" data-ent="${akEsc(b.schalter)}" title="Laden an/aus"></button>` : ""}
      </div>
      ${c.akku ? `<div class="balken klickbar" style="--hf:${d.farbe}" ${this._det(c.ladelimit || c.akku, c.ladelimit ? "Ladelimit" : "Akku", "mdi:battery-arrow-up")}><div class="fuell" style="width:${d.akku ?? 0}%"></div>${d.limit !== null ? `<div class="limit" style="left:calc(${d.limit}% - 1px)"></div>` : ""}</div>` : ""}
      <div class="liste">${liste}</div>
    </div>`;
  }

  _schlIcon(e, s) {
    const dom = akDom(e.entity);
    const offen = akOffen(s);
    if (offen) return dom === "cover" && /klappe|port/i.test(e.name || "") ? "mdi:ev-plug-type2" : "mdi:lock-open-variant";
    return e.icon || "mdi:lock";
  }

  _b_schloesser(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const offen = akOffen(s);
      return `<div class="schl ${offen ? "offen" : ""} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, e.icon || "mdi:lock")}>
        <ha-icon icon="${akEsc(this._schlIcon(e, s))}"></ha-icon>
        <div class="s-name">${akEsc(akName(h, e.entity, e.name))}</div>
        ${b.zustand_zeigen !== false ? `<div class="s-zu">${s ? akEsc(akFmt(h, s)) : "nicht gefunden"}</div>` : ""}
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="kacheln">${html}</div></div>`;
  }

  _klimaWerte(ent) {
    const h = this._hass, c = this._config, s = h.states[ent];
    if (!s) return null;
    const a = s.attributes || {};
    const tmp = this._tmp[ent];
    let soll = tmp && Date.now() - tmp.t < 5000 ? tmp.v : parseFloat(a.temperature);
    if (isNaN(soll)) soll = null;
    let ist = parseFloat(a.current_temperature);
    if (isNaN(ist)) ist = akNum(h.states[c.innen_temp]);
    const einheit = h.config?.unit_system?.temperature || "°C";
    const min = parseFloat(a.min_temp) || (einheit === "°F" ? 59 : 15);
    const max = parseFloat(a.max_temp) || (einheit === "°F" ? 82 : 28);
    const schritt = parseFloat(a.target_temp_step) || (einheit === "°F" ? 1 : 0.5);
    const zustand = [akFmt(h, s), a.preset_mode && a.preset_mode !== "none" ? akAttrFmt(h, s, "preset_mode") : ""].filter(Boolean).join(" – ");
    return { s, soll, ist, einheit, min, max, schritt, an: s.state !== "off", zustand };
  }

  _b_klima(b, i, kl, titel) {
    const ent = b.entity || this._config.klima;
    const k = this._klimaWerte(ent);
    if (!k) return `<div class="${kl} fehlt">${titel()}<div class="b-leer">Klima-Entität fehlt</div></div>`;
    return `<div class="${kl}">
      <div class="b-klima" style="--kf:${k.an ? "var(--ak-akzent)" : "var(--ak-grau)"}">
        <div class="klickbar" style="width:100%" ${this._det(ent, b.titel || "Klima", "mdi:fan")}>${akRing(k.ist, k.soll, k.min, k.max, k.einheit, k.zustand)}</div>
        <div class="k-knoepfe">
          <button data-akt="klimaschritt" data-ent="${akEsc(ent)}" data-d="-1" title="Kälter">−</button>
          <button class="${k.an ? "an" : ""}" data-akt="klimaan" data-ent="${akEsc(ent)}" title="Ein/Aus"><ha-icon icon="mdi:power"></ha-icon></button>
          <button data-akt="klimaschritt" data-ent="${akEsc(ent)}" data-d="1" title="Wärmer">+</button>
        </div>
        <div class="k-name">${akEsc(b.titel || "Klima")}</div>
      </div>
    </div>`;
  }

  _b_werte(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || AK_DOM_ICON[akDom(e.entity)] || "mdi:information-outline";
      return `<div class="wert ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <ha-icon icon="${akEsc(icon)}"></ha-icon>
        <div class="w-name">${akEsc(akName(h, e.entity, e.name))}</div>
        <div class="w-wert">${s ? akEsc(akFmt(h, s)) : "—"}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="werte">${html}</div></div>`;
  }

  _b_schalter(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const an = akAn(s);
      const icon = e.icon || s?.attributes?.icon || AK_DOM_ICON[akDom(e.entity)] || "mdi:power";
      return `<div class="schalter ${an ? "an" : ""} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <button class="s-ikon" data-akt="toggle" data-ent="${akEsc(e.entity)}"><ha-icon icon="${akEsc(icon)}"></ha-icon></button>
        <div class="z-name">${akEsc(akName(h, e.entity, e.name))}<small>${s ? akEsc(akFmt(h, s)) : "nicht gefunden"}</small></div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="schalter-liste">${html}</div></div>`;
  }

  _b_tasten(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || AK_DOM_ICON[akDom(e.entity)] || "mdi:gesture-tap-button";
      return `<button class="taste ${s ? "" : "fehlt"}" data-akt="taste" data-i="${i}" data-j="${j}"><ha-icon icon="${akEsc(icon)}"></ha-icon>${akEsc(akName(h, e.entity, e.name))}</button>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="tasten">${html}</div></div>`;
  }

  /* ---------- Detail-Pop-up ---------- */

  _detailOeffnen(ent, name, icon, art) {
    this._detail = { ent, name, icon, art, h: this._detail?.h || 24, neu: !this._detail };
    this._detailRender();
  }

  _detailZu() {
    const host = this._pop?.querySelector(".detail-host");
    this._detail = null;
    if (!host) return;
    const d = host.querySelector(".detail");
    if (!d) return;
    d.classList.remove("sichtbar");
    setTimeout(() => { if (!this._detail) host.innerHTML = ""; }, 200);
  }

  _detailRender() {
    const host = this._pop?.querySelector(".detail-host");
    const D = this._detail;
    if (!host || !D) return;
    const r = D.art === "auto" ? this._d_auto() : this._d_ent(D);
    if (!r) return this._detailZu();
    const neu = D.neu;
    D.neu = false;
    const scroll = host.querySelector(".d-inhalt")?.scrollTop || 0;
    host.innerHTML = `
      <div class="detail ${neu ? "" : "sichtbar"}">
        <div class="d-box ${r.breit || ""} ${hfBlockHell(this._config) ? "bl-hell" : ""}" style="--sf:${r.farbe || "var(--ak-akzent)"}">
          <div class="d-kopf">
            <div class="ikon"><ha-icon icon="${akEsc(r.icon)}"></ha-icon></div>
            <div class="kopf-text"><div class="name">${akEsc(r.titel)}</div><div class="status">${r.unter || ""}</div></div>
            <button class="zu" data-akt="dzu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
          <div class="d-inhalt">${r.html}</div>
        </div>
      </div>`;
    if (neu) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelector(".detail")?.classList.add("sichtbar")));
    const inh = host.querySelector(".d-inhalt");
    if (inh) inh.scrollTop = scroll;
  }

  _mehrKnopf(ent) {
    return ent && this._hass.states[ent]
      ? `<button class="mehr" data-akt="mehr" data-ent="${akEsc(ent)}"><ha-icon icon="mdi:open-in-new"></ha-icon>In Home Assistant öffnen</button>`
      : "";
  }

  _attrListe(s) {
    const weg = new Set(["friendly_name", "icon", "entity_picture", "attribution", "device_class", "unit_of_measurement", "state_class", "supported_features",
      "access_token", "options", "hvac_modes", "preset_modes", "fan_modes", "swing_modes", "min_temp", "max_temp", "target_temp_step", "min", "max", "step", "mode", "editable", "id", "code_format", "changed_by"]);
    if (akDom(s?.entity_id) === "climate") ["current_temperature", "temperature", "preset_mode", "fan_mode", "hvac_action", "target_temp_high", "target_temp_low"].forEach((k) => weg.add(k));
    if (akDom(s?.entity_id) === "device_tracker") ["latitude", "longitude", "gps_accuracy"].forEach((k) => weg.add(k));
    const zeilen = [];
    Object.entries(s?.attributes || {}).forEach(([k, v]) => {
      if (weg.has(k) || v === null || v === "" || typeof v === "object") return;
      let txt = akAttrFmt(this._hass, s, k);
      if (typeof v === "boolean" && txt === String(v)) txt = v ? "Ja" : "Nein";
      let name = k.replace(/_/g, " ");
      if (this._hass.formatEntityAttributeName) { try { name = this._hass.formatEntityAttributeName(s, k); } catch (e) { /* weiter */ } }
      zeilen.push([name, txt]);
    });
    if (!zeilen.length) return "";
    return `<div class="d-attr">${zeilen.map(([k, v]) => `<div><span>${akEsc(k)}</span><b title="${akEsc(v)}">${akEsc(v)}</b></div>`).join("")}</div>`;
  }

  _graph(ent, zahl) {
    if (!ent || !this._hass.states[ent]) return "";
    const std = this._detail?.h || 24;
    const key = ent + "|" + std;
    const c = this._verlauf[key];
    if (!c || Date.now() - c.t > 60000) this._verlaufLaden(ent, std);
    const bereiche = [6, 24, 72, 168].map((x) => `<button class="${x === std ? "an" : ""}" data-akt="dbereich" data-h="${x}">${x < 24 ? x + " h" : x / 24 + " T"}</button>`).join("");
    const einheit = this._hass.states[ent]?.attributes?.unit_of_measurement || "";
    let inhalt;
    if (!c) inhalt = `<div class="d-lade">Lade Verlauf …</div>`;
    else if (c.fehler) inhalt = `<div class="d-lade">Verlauf nicht verfügbar</div>`;
    else if (!zahl) inhalt = this._zeitleiste(c.d, ent);
    else inhalt = akGraphSvg(c.d, std, { farbe: "var(--sf)", einheit });
    return `<div class="d-graph">
      <div class="d-graph-kopf"><span>Verlauf</span><div class="bereich">${bereiche}</div></div>
      ${inhalt}</div>`;
  }

  async _verlaufLaden(ent, std) {
    const key = ent + "|" + std;
    if (this._laed[key]) return;
    this._laed[key] = true;
    try {
      const startMs = Date.now() - std * 3600000;
      const r = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(startMs).toISOString(),
        entity_ids: [ent],
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const d = (r?.[ent] || []).map((p) => ({ t: p.lu != null ? p.lu * 1000 : p.lc != null ? p.lc * 1000 : startMs, s: p.s }));
      this._verlauf[key] = { t: Date.now(), d };
    } catch (e) {
      this._verlauf[key] = { t: Date.now(), d: [], fehler: true };
    }
    this._laed[key] = false;
    if (this._detail && !this._busy) this._detailRender();
  }

  _zeitleiste(daten, ent) {
    const s = this._hass.states[ent];
    const liste = [];
    daten.forEach((p) => { if (!liste.length || liste[liste.length - 1].s !== p.s) liste.push(p); });
    const zeigen = liste.reverse().slice(0, 12);
    if (!zeigen.length) return `<div class="d-lade">Keine Änderungen im Zeitraum</div>`;
    const text = (st) => {
      if (s && this._hass.formatEntityState) { try { return this._hass.formatEntityState({ ...s, state: st }); } catch (e) { /* weiter */ } }
      return st;
    };
    return `<div class="zeitleiste">${zeigen.map((p, k) => `
      <div class="zl ${k === 0 ? "jetzt" : ""}"><span class="zl-punkt"></span><span class="zl-wert">${akEsc(text(p.s))}</span><span class="zl-zeit">${k === 0 ? "seit " : ""}${akZeit(p.t)}</span></div>`).join("")}</div>`;
  }

  /* Detail des ganzen Autos (Tipp aufs Bild) */
  _d_auto() {
    const c = this._config, h = this._hass, d = this._daten();
    const zeilen = Object.keys(AK_FELDER).filter((k) => c[k] && h.states[c[k]]).map((k) =>
      this._zeile({ entity: c[k], name: AK_FELDER[k].kurz, icon: k === "akku" ? akAkkuIcon(d.akku, d.laedt) : AK_FELDER[k].icon }));
    return {
      titel: c.name || "Auto", icon: c.icon || "mdi:car", breit: "mittel",
      unter: akEsc([d.status, d.ort].filter(Boolean).join(" · ")),
      html: `<div class="d-auto-bild">${akBildHtml(h, c)}</div><div class="liste">${zeilen.join("")}</div>`,
    };
  }

  /* Detail einer beliebigen Entität: Steuerung je nach Art, Verlauf, Attribute */
  _d_ent(D) {
    const h = this._hass, ent = D.ent, s = h.states[ent];
    if (!s) return { titel: D.name || ent, icon: D.icon || "mdi:help-circle-outline", unter: "nicht gefunden", html: `<div class="d-lade">Entität „${akEsc(ent)}“ nicht gefunden</div>` };
    const dom = akDom(ent);
    const icon = D.icon || s.attributes?.icon || AK_DOM_ICON[dom] || "mdi:information-outline";
    const seit = `seit ${akZeit(new Date(s.last_changed).getTime())}`;
    const zahl = dom === "sensor" && !isNaN(parseFloat(s.state)) && s.attributes?.unit_of_measurement !== undefined;
    const zahl2 = ["number", "input_number"].includes(dom) || (dom === "sensor" && !isNaN(parseFloat(s.state)) && isFinite(s.state));
    let oben = "", farbe = "var(--ak-akzent)";
    const e = akEsc(ent);
    if (dom === "lock") {
      const offen = akOffen(s);
      oben = `<div class="d-gross">
        <button class="d-rund ${offen ? "offen" : "an"}" data-akt="schloss" data-ent="${e}"><ha-icon icon="${offen ? "mdi:lock-open-variant" : "mdi:lock"}"></ha-icon></button>
        <div class="d-wert">${akEsc(akFmt(h, s))}</div>
        <div class="d-knoepfe">${offen ? `<button class="akz" data-akt="schloss" data-ent="${e}"><ha-icon icon="mdi:lock"></ha-icon>Verriegeln</button>` : `<button data-akt="schloss" data-ent="${e}"><ha-icon icon="mdi:lock-open-variant"></ha-icon>Entriegeln</button>`}</div>
      </div>`;
    } else if (dom === "cover") {
      const offen = akOffen(s);
      const sf = s.attributes?.supported_features ?? 15;
      oben = `<div class="d-gross">
        <div class="d-rund ${offen ? "offen" : "an"}"><ha-icon icon="${offen ? "mdi:lock-open-variant" : (D.icon || "mdi:lock")}"></ha-icon></div>
        <div class="d-wert">${akEsc(akFmt(h, s))}</div>
        <div class="d-knoepfe">
          ${sf & 1 ? `<button data-akt="cover" data-dienst="open_cover" data-ent="${e}"><ha-icon icon="mdi:arrow-up-bold"></ha-icon>Öffnen</button>` : ""}
          ${sf & 8 ? `<button data-akt="cover" data-dienst="stop_cover" data-ent="${e}"><ha-icon icon="mdi:stop"></ha-icon>Stopp</button>` : ""}
          ${sf & 2 ? `<button class="akz" data-akt="cover" data-dienst="close_cover" data-ent="${e}"><ha-icon icon="mdi:arrow-down-bold"></ha-icon>Schließen</button>` : ""}
        </div>
      </div>`;
    } else if (["switch", "input_boolean", "light", "fan", "siren"].includes(dom)) {
      const an = akAn(s);
      oben = `<div class="d-gross">
        <button class="d-rund ${an ? "an" : ""}" data-akt="toggle" data-ent="${e}"><ha-icon icon="${akEsc(icon)}"></ha-icon></button>
        <div class="d-wert">${akEsc(akFmt(h, s))}</div><div class="d-unter">Antippen zum Schalten</div>
      </div>`;
    } else if (dom === "climate") {
      const k = this._klimaWerte(ent);
      const a = s.attributes || {};
      const modi = (a.hvac_modes || []).map((m) => `<button class="${s.state === m ? "an" : ""}" data-akt="hvac" data-ent="${e}" data-v="${akEsc(m)}">${akEsc(h.formatEntityState ? h.formatEntityState({ ...s, state: m }) : m)}</button>`).join("");
      const presets = (a.preset_modes || []).map((m) => `<button class="${a.preset_mode === m ? "an" : ""}" data-akt="preset" data-ent="${e}" data-v="${akEsc(m)}">${akEsc(h.formatEntityAttributeValue ? h.formatEntityAttributeValue(s, "preset_mode", m) : m)}</button>`).join("");
      const lueft = (a.fan_modes || []).map((m) => `<button class="${a.fan_mode === m ? "an" : ""}" data-akt="fanmode" data-ent="${e}" data-v="${akEsc(m)}">${akEsc(h.formatEntityAttributeValue ? h.formatEntityAttributeValue(s, "fan_mode", m) : m)}</button>`).join("");
      oben = `<div class="b-klima" style="--kf:${k.an ? "var(--ak-akzent)" : "var(--ak-grau)"}">
          ${akRing(k.ist, k.soll, k.min, k.max, k.einheit, k.zustand)}
          <div class="k-knoepfe">
            <button data-akt="klimaschritt" data-ent="${e}" data-d="-1">−</button>
            <button class="${k.an ? "an" : ""}" data-akt="klimaan" data-ent="${e}"><ha-icon icon="mdi:power"></ha-icon></button>
            <button data-akt="klimaschritt" data-ent="${e}" data-d="1">+</button>
          </div>
        </div>
        ${modi ? `<div class="d-sek">Modus</div><div class="d-chips">${modi}</div>` : ""}
        ${presets ? `<div class="d-sek">Voreinstellung</div><div class="d-chips">${presets}</div>` : ""}
        ${lueft ? `<div class="d-sek">Lüfter</div><div class="d-chips">${lueft}</div>` : ""}`;
    } else if (["number", "input_number"].includes(dom)) {
      const a = s.attributes || {};
      const min = parseFloat(a.min) || 0, max = parseFloat(a.max) || 100, step = parseFloat(a.step) || 1;
      const v = parseFloat(s.state) || 0;
      const ein = a.unit_of_measurement || "";
      oben = `<div class="d-gross"><div class="d-wert live-wert">${akRund(v)}${ein ? " " + akEsc(ein) : ""}</div></div>
        <div class="d-regler">
          <button class="d-knopf" data-akt="zahlschritt" data-ent="${e}" data-d="-1">−</button>
          <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-akt="zahl" data-ent="${e}" data-einheit="${akEsc(ein)}" style="--v:${((v - min) / ((max - min) || 1)) * 100}%">
          <button class="d-knopf" data-akt="zahlschritt" data-ent="${e}" data-d="1">+</button>
        </div>`;
    } else if (["select", "input_select"].includes(dom)) {
      oben = `<div class="d-gross"><div class="d-wert">${akEsc(akFmt(h, s))}</div></div>
        <div class="d-chips">${(s.attributes?.options || []).map((o) => `<button class="${o === s.state ? "an" : ""}" data-akt="option" data-ent="${e}" data-v="${akEsc(o)}">${akEsc(h.formatEntityState ? h.formatEntityState({ ...s, state: o }) : o)}</button>`).join("")}</div>`;
    } else if (["button", "input_button", "script", "scene"].includes(dom)) {
      oben = `<div class="d-gross">
        <button class="d-rund" data-akt="druecken" data-ent="${e}"><ha-icon icon="${akEsc(icon)}"></ha-icon></button>
        <div class="d-unter">Antippen zum Ausführen</div></div>`;
    } else if (dom === "device_tracker") {
      const a = s.attributes || {};
      const lat = parseFloat(a.latitude), lon = parseFloat(a.longitude);
      const karte = !isNaN(lat) && !isNaN(lon)
        ? `<a class="mehr" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}" target="_blank" rel="noopener noreferrer"><ha-icon icon="mdi:map"></ha-icon>In Karte öffnen</a>` : "";
      oben = `<div class="d-gross"><div class="d-rund an"><ha-icon icon="${s.state === "home" ? "mdi:home-map-marker" : "mdi:map-marker"}"></ha-icon></div>
        <div class="d-wert">${akEsc(akFmt(h, s))}</div>
        ${!isNaN(lat) ? `<div class="d-unter">${lat.toFixed(5)}, ${lon.toFixed(5)}${a.gps_accuracy ? ` · ± ${Math.round(a.gps_accuracy)} m` : ""}</div>` : ""}</div>
        ${karte ? `<div class="d-links">${karte}</div>` : ""}`;
    } else {
      let wertFarbe = "";
      if (ent === this._config.akku) { const d = this._daten(); farbe = d.farbe; wertFarbe = ` style="color:${d.farbe}"`; }
      oben = `<div class="d-gross"><div class="d-wert"${wertFarbe}>${akEsc(akFmt(h, s))}</div><div class="d-unter">${akEsc(seit)}</div></div>`;
    }
    return {
      titel: akName(h, ent, D.name), icon, farbe, breit: zahl || zahl2 ? "mittel" : "",
      unter: akEsc(`${akFmt(h, s)} · ${seit}`),
      html: `${oben}${this._graph(ent, zahl || zahl2)}${this._attrListe(s)}${this._mehrKnopf(ent)}`,
    };
  }

  /* ---------- Bedienung ---------- */

  _klick(e) {
    if (e.target.classList?.contains("detail")) return this._detailZu();
    const b = e.target.closest("[data-akt]");
    if (!b) {
      const d = e.target.closest("[data-detail]");
      if (d) this._detailOeffnen(d.dataset.detail, d.dataset.dname, d.dataset.dicon);
      return;
    }
    e.stopPropagation();
    const a = b.dataset.akt, ent = b.dataset.ent, h = this._hass;
    const name = akName(h, ent, this._detail && this._detail.ent === ent ? this._detail.name : "");
    if (a === "zu") return this._schliessen();
    if (a === "dzu") return this._detailZu();
    if (a === "auto") return this._detailOeffnen("", "", "", "auto");
    if (a === "dbereich") { this._detail.h = +b.dataset.h; return this._detailRender(); }
    if (a === "mehr") {
      this._schliessen();
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
      return;
    }
    if (a === "toggle") return h.callService("homeassistant", "toggle", { entity_id: ent });
    if (a === "schloss") {
      const s = h.states[ent];
      if (akOffen(s)) return h.callService("lock", "lock", { entity_id: ent });
      return this._frage(`„${name}“ entriegeln?`, () => h.callService("lock", "unlock", { entity_id: ent }));
    }
    if (a === "cover") {
      const dienst = b.dataset.dienst;
      if (dienst === "open_cover") return this._frage(`„${name}“ öffnen?`, () => h.callService("cover", dienst, { entity_id: ent }));
      return h.callService("cover", dienst, { entity_id: ent });
    }
    if (a === "klimaan") {
      const s = h.states[ent];
      return h.callService("climate", s?.state === "off" ? "turn_on" : "turn_off", { entity_id: ent });
    }
    if (a === "klimaschritt") {
      const k = this._klimaWerte(ent);
      if (!k) return;
      const neu = Math.max(k.min, Math.min(k.max, Math.round(((k.soll ?? k.ist ?? k.min) + +b.dataset.d * k.schritt) / k.schritt) * k.schritt));
      this._tmp[ent] = { v: neu, t: Date.now() };
      h.callService("climate", "set_temperature", { entity_id: ent, temperature: neu });
      return this._popUpdate(true);
    }
    if (a === "hvac") return h.callService("climate", "set_hvac_mode", { entity_id: ent, hvac_mode: b.dataset.v });
    if (a === "preset") return h.callService("climate", "set_preset_mode", { entity_id: ent, preset_mode: b.dataset.v });
    if (a === "fanmode") return h.callService("climate", "set_fan_mode", { entity_id: ent, fan_mode: b.dataset.v });
    if (a === "option") {
      const dom = akDom(ent) === "input_select" ? "input_select" : "select";
      return h.callService(dom, "select_option", { entity_id: ent, option: b.dataset.v });
    }
    if (a === "zahlschritt") {
      const s = h.states[ent], at = s?.attributes || {};
      const step = parseFloat(at.step) || 1;
      const v = Math.max(parseFloat(at.min) || 0, Math.min(parseFloat(at.max) || 100, (parseFloat(s?.state) || 0) + +b.dataset.d * step));
      return h.callService(akDom(ent), "set_value", { entity_id: ent, value: v });
    }
    if (a === "druecken") return this._druecken(ent);
    if (a === "taste") {
      const en = this._config.bloecke[+b.dataset.i]?.eintraege?.[+b.dataset.j];
      if (!en) return;
      if (en.bestaetigen) return this._frage(`„${akName(h, en.entity, en.name)}“ ausführen?`, () => this._druecken(en.entity));
      return this._druecken(en.entity);
    }
    if (a === "ja") { const f = this._frageFn; this._frageZu(); if (f) f(); return; }
    if (a === "nein") return this._frageZu();
  }

  _aenderung(e) {
    const t = e.target;
    if (t.dataset?.akt === "zahl") this._hass.callService(akDom(t.dataset.ent), "set_value", { entity_id: t.dataset.ent, value: parseFloat(t.value) });
  }

  _druecken(ent) {
    const dom = akDom(ent), h = this._hass;
    if (dom === "button" || dom === "input_button") return h.callService(dom, "press", { entity_id: ent });
    if (dom === "script" || dom === "scene") return h.callService(dom, "turn_on", { entity_id: ent });
    return h.callService("homeassistant", "toggle", { entity_id: ent });
  }

  _frage(text, fn) {
    this._frageFn = fn;
    this._pop.querySelector(".frage-host").innerHTML = `
      <div class="frage"><div class="frage-box">
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <div class="frage-text">${akEsc(text)}</div>
        <div class="frage-knoepfe"><button data-akt="nein">Abbrechen</button><button class="ja" data-akt="ja">Ja</button></div>
      </div></div>`;
  }

  _frageZu() {
    this._frageFn = null;
    if (this._pop) this._pop.querySelector(".frage-host").innerHTML = "";
  }
}

/* ---------------- Editor ---------------- */

const AK_EDITOR_CSS = `
:host { display: block; }
* { box-sizing: border-box; }
.abschnitt { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 14px; padding: 12px; margin-bottom: 14px; }
.abschnitt > h3 { margin: 0 0 10px; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.reihe { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin-bottom: 10px; }
.reihe.klein { grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); }
ha-entity-picker { display: block; width: 100%; }
label.f { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
label.f input, label.f select, .neu select { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--divider-color, rgba(127,127,127,.35)); background: var(--card-background-color, transparent); color: var(--primary-text-color); font: inherit; font-size: 14px; }
label.cb { display: flex; align-items: center; gap: 8px; font-size: 14px; margin-bottom: 6px; }
.infos { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 4px 10px; margin-bottom: 10px; }
.infos label { display: flex; align-items: center; gap: 6px; font-size: 13.5px; padding: 4px 0; }
.infos label.aus { opacity: .45; }
.blk { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 12px; margin-bottom: 10px; overflow: hidden; background: var(--card-background-color); }
.blk.ziel { outline: 2px dashed var(--primary-color, #03a9f4); }
.blk.zieht { opacity: .4; }
.blk-kopf { display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: rgba(127,127,127,.08); }
.griff { cursor: grab; color: var(--secondary-text-color); display: grid; place-items: center; --mdc-icon-size: 20px; }
.blk-name { flex: 1; font-weight: 600; font-size: 14px; cursor: pointer; }
.blk-name small { font-weight: 400; color: var(--secondary-text-color); margin-left: 6px; }
.blk-inhalt { padding: 12px; }
.ib { width: 32px; height: 32px; border-radius: 8px; border: 0; background: transparent; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; --mdc-icon-size: 18px; }
.ib:hover { background: rgba(127,127,127,.15); }
.ib.rot { color: var(--error-color, #ff453a); }
.ein { border: 1px dashed var(--divider-color, rgba(127,127,127,.35)); border-radius: 10px; padding: 10px; margin-bottom: 8px; }
.ein-kopf { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; font-size: 12px; color: var(--secondary-text-color); }
.ein-kopf span { flex: 1; }
.knopf { padding: 9px 14px; border-radius: 10px; border: 0; cursor: pointer; background: var(--primary-color, #03a9f4); color: #fff; font: inherit; font-size: 14px; font-weight: 500; }
.knopf.zweit { background: rgba(127,127,127,.15); color: var(--primary-text-color); }
.knopf.klein { padding: 6px 10px; font-size: 12.5px; }
.neu { display: flex; gap: 8px; }
.neu select { flex: 1; }
.hinweis { font-size: 12.5px; color: var(--secondary-text-color); margin: 0 0 10px; }
`;

class AutoKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._auf = new Set();
  }

  setConfig(config) {
    const neu = akClone(config);
    if (this._config && JSON.stringify(neu) === JSON.stringify(this._config)) return;
    this._config = neu;
    if (!Array.isArray(this._config.bloecke)) this._config.bloecke = [];
    if (!Array.isArray(this._config.kachel_infos)) this._config.kachel_infos = ["schloss", "klima", "aussen_temp"];
    this._render();
  }

  set hass(hass) {
    const erst = !this._hass;
    this._hass = hass;
    this.shadowRoot.querySelectorAll("ha-entity-picker").forEach((p) => (p.hass = hass));
    if (this._farben) this._farben.hass = hass;
    if (erst) this._render();
  }

  connectedCallback() {
    this._helfer();
  }

  async _helfer() {
    if (customElements.get("ha-entity-picker")) return;
    try {
      const h = await window.loadCardHelpers();
      const c = await h.createCardElement({ type: "entities", entities: [] });
      await c.constructor.getConfigElement();
    } catch (e) { /* ignorieren */ }
    await customElements.whenDefined("ha-entity-picker");
    this._render();
  }

  _senden() {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: akClone(this._config) }, bubbles: true, composed: true }));
  }

  _get(pfad) {
    return pfad.split(".").reduce((o, k) => (o == null ? undefined : o[k]), this._config);
  }

  _set(pfad, wert) {
    const k = pfad.split(".");
    let o = this._config;
    for (let i = 0; i < k.length - 1; i++) {
      if (o[k[i]] == null) o[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {};
      o = o[k[i]];
    }
    const last = k[k.length - 1];
    if (wert === "" || wert === null || wert === undefined) {
      if (Array.isArray(o)) o[last] = "";
      else delete o[last];
    } else o[last] = wert;
  }

  _render() {
    if (!this._config) return;
    const c = this._config;
    const pick = (p, l) => `<ha-entity-picker data-p="${p}" data-l="${akEsc(l)}"></ha-entity-picker>`;
    const txt = (p, l, typ = "text", ph = "") =>
      `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === "zahl" ? "number" : "text"}" value="${akEsc(this._get(p) ?? "")}" placeholder="${akEsc(ph)}"></label>`;
    const sel = (p, l, opts, std) => {
      const v = String(this._get(p) ?? std);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="zahl">${opts.map((o) => `<option value="${o}" ${String(o) === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    };
    const cb = (p, l, std = false) => {
      const v = this._get(p);
      return `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${(v === undefined ? std : v) ? "checked" : ""}>${l}</label>`;
    };
    const ib = (akt, icon, i, j = "", extra = "") => `<button class="ib ${extra}" data-akt="${akt}" data-i="${i}" data-j="${j}"><ha-icon icon="${icon}"></ha-icon></button>`;

    const eintragFelder = (b, i, j) => {
      const p = `bloecke.${i}.eintraege.${j}`;
      const art = {
        schloesser: "Schloss / Klappe (lock, cover, binary_sensor)",
        schalter: "Schalter (switch, input_boolean …)",
        tasten: "Taste (button, script …)",
        werte: "Entität (Sensor, Standort …)",
      }[b.typ] || "Entität";
      return `<div class="reihe">${pick(`${p}.entity`, art)}</div>
        <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:…")}</div>
        ${b.typ === "tasten" ? cb(`${p}.bestaetigen`, "Rückfrage vor dem Ausführen") : ""}`;
    };

    const bloecke = c.bloecke.map((b, i) => {
      const offen = this._auf.has(i);
      const p = `bloecke.${i}`;
      let inhalt = "";
      if (offen) {
        inhalt = `<div class="blk-inhalt">
          <div class="reihe klein">
            <label class="f"><span>Typ</span><select data-p="${p}.typ" data-typ="text">${Object.entries(AK_TYPEN).map(([k, v]) => `<option value="${k}" ${k === b.typ ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            ${txt(`${p}.titel`, "Titel")}
            ${sel(`${p}.breite`, "Breite (Spalten)", [1, 2, 3, 4], 1)}
            ${sel(`${p}.hoehe`, "Höhe (Reihen)", [1, 2, 3], 1)}
          </div>`;
        if (b.typ === "akku") inhalt += `<p class="hinweis">Nutzt „Akkustand“ und „Ladestatus“ aus „Fahrzeug“. Optional eine andere Entität:</p><div class="reihe">${pick(`${p}.entity`, "Akkustand (optional)")}</div>`;
        else if (b.typ === "reichweite") inhalt += `<div class="reihe">${pick(`${p}.entity`, "Reichweite (optional, sonst aus „Fahrzeug“)")}</div><div class="reihe klein">${txt(`${p}.max`, "Maximum (für den Bogen)", "zahl", "500")}${txt(`${p}.farbe`, "Farbe", "text", "#0a9be8")}</div>`;
        else if (b.typ === "anzeige") inhalt += `<div class="reihe">${pick(`${p}.entity`, "Entität (Zahl)")}</div><div class="reihe klein">${txt(`${p}.min`, "Min", "zahl", "0")}${txt(`${p}.max`, "Max", "zahl", "100")}${txt(`${p}.farbe`, "Farbe", "text", "#f1ede4")}${txt(`${p}.icon`, "Icon", "text", "mdi:gauge")}</div>`;
        else if (b.typ === "klima") inhalt += `<div class="reihe">${pick(`${p}.entity`, "Klima (optional, sonst aus „Fahrzeug“)")}</div>`;
        if (b.typ === "laden") inhalt += `<p class="hinweis">Kopf zeigt „Ladestatus“, Akku-Balken und Ladelimit aus „Fahrzeug“.</p><div class="reihe">${pick(`${p}.schalter`, "Laden an/aus (switch, optional)")}</div>`;
        if (b.typ === "schloesser") inhalt += cb(`${p}.zustand_zeigen`, "Zustand unter dem Namen anzeigen", true);
        if (AK_MIT_EINTRAEGEN.includes(b.typ)) {
          (b.eintraege || []).forEach((e, j) => {
            inhalt += `<div class="ein"><div class="ein-kopf"><span>Eintrag ${j + 1}</span>
              ${ib("eHoch", "mdi:arrow-up", i, j)}${ib("eRunter", "mdi:arrow-down", i, j)}${ib("eWeg", "mdi:delete-outline", i, j, "rot")}</div>
              ${eintragFelder(b, i, j)}</div>`;
          });
          inhalt += `<button class="knopf zweit" data-akt="eNeu" data-i="${i}">+ Eintrag hinzufügen</button>`;
        }
        inhalt += `</div>`;
      }
      return `<div class="blk" data-blk="${i}">
        <div class="blk-kopf" draggable="true" data-zieh="${i}">
          <span class="griff" title="Ziehen zum Verschieben"><ha-icon icon="mdi:drag"></ha-icon></span>
          ${ib("auf", offen ? "mdi:chevron-down" : "mdi:chevron-right", i)}
          <span class="blk-name" data-akt="auf" data-i="${i}">${akEsc(b.titel || AK_TYPEN[b.typ] || b.typ)}<small>${akEsc(AK_TYPEN[b.typ] || b.typ)} · ${b.breite || 1}×${b.hoehe || 1}</small></span>
          ${ib("bHoch", "mdi:arrow-up", i)}${ib("bRunter", "mdi:arrow-down", i)}${ib("bKopie", "mdi:content-copy", i)}${ib("bWeg", "mdi:delete-outline", i, "", "rot")}
        </div>${inhalt}</div>`;
    }).join("");

    const infos = c.kachel_infos || [];
    const infoListe = [...infos.filter((k) => AK_FELDER[k]), ...AK_INFO_KEYS.filter((k) => !infos.includes(k))].map((k) =>
      `<label class="${c[k] ? "" : "aus"}" title="${c[k] ? "" : "Erst unter „Fahrzeug“ eine Entität wählen"}"><input type="checkbox" data-info="${k}" ${infos.includes(k) ? "checked" : ""}>${akEsc(AK_FELDER[k].kurz)}</label>`).join("");
    const extra = (c.kachel_extra || []).map((e, j) => `<div class="ein"><div class="ein-kopf"><span>Eigene Info ${j + 1}</span>${ib("xWeg", "mdi:delete-outline", "", j, "rot")}</div>${pick(`kachel_extra.${j}`, "Entität")}</div>`).join("");

    this.shadowRoot.innerHTML = `<style>${AK_EDITOR_CSS}</style>
      <div class="abschnitt">
        <h3>Allgemein</h3>
        <div class="reihe">${txt("name", "Name")}${txt("icon", "Icon", "text", "mdi:car-electric")}</div>
        <div class="reihe">${txt("bild", "Bild des Autos (URL, z. B. /local/auto.png)", "text", "/local/auto.png")}${pick("bild_entity", "… oder Bild einer Entität (image, camera …)")}</div>
        <div class="reihe">${txt("auto_farbe", "Farbe der eingebauten Zeichnung (ohne Bild)", "text", "#3b6fe0")}${txt("popup_breite", "Pop-up-Breite (px)", "zahl", "1300")}</div>
        <p class="hinweis">Tipp: Ein Bild mit transparentem Hintergrund (PNG) nach /config/www/ legen und als /local/… eintragen.</p>
      </div>
      <div class="abschnitt">
        <h3>Fahrzeug <button class="knopf zweit klein" data-akt="suchen">Automatisch suchen</button></h3>
        <p class="hinweis">Leere Felder werden beim Suchen aus den Entitäten deines Autos gefüllt (z. B. Tesla, VW, BMW, Kia). Nicht alles ist nötig.</p>
        <div class="reihe">${Object.entries(AK_FELDER).map(([k, f]) => pick(k, f.label)).join("")}</div>
      </div>
      <div class="abschnitt">
        <h3>Kachel</h3>
        ${cb("kachel_bild_zeigen", "Bild des Autos anzeigen", true)}
        ${cb("kachel_akku", "Akkustand groß mit Balken und Reichweite", true)}
        ${cb("kachel_ort_im_titel", "Status und Standort unter dem Namen", true)}
        ${cb("kachel_beschriftung", "Infos mit Beschriftung (z. B. „Standort Zuhause“)")}
        <p class="hinweis">Diese Infos stehen als Chips auf der Kachel (Reihenfolge = Reihenfolge der Haken):</p>
        <div class="infos">${infoListe}</div>
        ${extra}
        <button class="knopf zweit" data-akt="xNeu">+ Eigene Info (beliebige Entität)</button>
      </div>
      <div class="abschnitt" id="farben"></div>
      <div class="abschnitt">
        <h3>Pop-up-Blöcke</h3>
        <p class="hinweis">Reihenfolge mit Ziehen (≡) oder den Pfeilen ändern. Das Pop-up hat 4 Spalten; die Blöcke füllen Lücken automatisch auf.</p>
        ${bloecke}
        <div class="neu">
          <select id="neuTyp">${Object.entries(AK_TYPEN).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
          <button class="knopf" data-akt="bNeu">Block hinzufügen</button>
        </div>
      </div>`;

    this.shadowRoot.querySelectorAll("ha-entity-picker").forEach((el) => {
      el.hass = this._hass;
      el.value = this._get(el.dataset.p) || "";
      el.label = el.dataset.l;
      el.allowCustomEntity = true;
      el.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        const v = e.detail?.value || "";
        if ((this._get(el.dataset.p) || "") === v) return;
        this._set(el.dataset.p, v);
        this._senden();
        if (AK_FELDER[el.dataset.p]) this._render();
      });
    });
    const lesen = (el) => {
      if (el.dataset.typ === "bool") return el.checked;
      if (el.dataset.typ === "zahl") return el.value === "" ? "" : parseFloat(el.value);
      return el.value;
    };
    this.shadowRoot.querySelectorAll("input[data-p], select[data-p]").forEach((el) => {
      const textfeld = el.tagName === "INPUT" && el.type !== "checkbox";
      if (textfeld) {
        ["keydown", "keyup", "keypress"].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
        el.addEventListener("input", () => {
          this._set(el.dataset.p, lesen(el));
          clearTimeout(this._tipp);
          this._tipp = setTimeout(() => this._senden(), 350);
        });
        el.addEventListener("change", () => {
          clearTimeout(this._tipp);
          this._set(el.dataset.p, lesen(el));
          this._senden();
        });
        return;
      }
      el.addEventListener("change", () => {
        this._set(el.dataset.p, lesen(el));
        if (el.dataset.p.endsWith(".typ")) this._typWechsel(+el.dataset.p.split(".")[1]);
        this._senden();
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("input[data-info]").forEach((el) => el.addEventListener("change", () => {
      const k = el.dataset.info;
      const l = (this._config.kachel_infos || []).filter((x) => x !== k);
      if (el.checked) l.push(k);
      this._config.kachel_infos = l;
      this._senden();
      this._render();
    }));
    this.shadowRoot.querySelectorAll("[data-akt]").forEach((el) => el.addEventListener("click", () => this._aktion(el)));
    this._ziehenEinbauen();
    this._farbenEinbauen();
  }

  /* Blöcke per Ziehen verschieben */
  _ziehenEinbauen() {
    const sr = this.shadowRoot;
    sr.querySelectorAll("[data-zieh]").forEach((k) => {
      k.addEventListener("dragstart", (e) => {
        this._zieht = +k.dataset.zieh;
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", String(this._zieht)); } catch (x) { /* egal */ }
        k.closest(".blk").classList.add("zieht");
      });
      k.addEventListener("dragend", () => {
        this._zieht = null;
        sr.querySelectorAll(".blk").forEach((b) => b.classList.remove("zieht", "ziel"));
      });
    });
    sr.querySelectorAll(".blk").forEach((b) => {
      b.addEventListener("dragover", (e) => {
        if (this._zieht === null || this._zieht === undefined) return;
        e.preventDefault();
        sr.querySelectorAll(".blk.ziel").forEach((x) => x !== b && x.classList.remove("ziel"));
        b.classList.add("ziel");
      });
      b.addEventListener("drop", (e) => {
        e.preventDefault();
        const von = this._zieht, nach = +b.dataset.blk;
        this._zieht = null;
        if (von === null || von === undefined || von === nach) return this._render();
        const bl = this._config.bloecke;
        const [x] = bl.splice(von, 1);
        bl.splice(nach, 0, x);
        this._auf = new Set();
        this._senden();
        this._render();
      });
    });
  }

  _farbenEinbauen() {
    const ziel = this.shadowRoot.getElementById("farben");
    if (!ziel) return;
    if (!this._farben) {
      this._farben = document.createElement("hasos-farben-editor");
      this._farben.addEventListener("farben-changed", (e) => {
        hfUebernehmenIn(this._config, e.detail.werte, AK_FARBEN_OPT);
        this._senden();
      });
    }
    this._farben.optionen = AK_FARBEN_OPT;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    ziel.appendChild(this._farben);
  }

  _typWechsel(i) {
    const b = this._config.bloecke[i];
    if (!AK_MIT_EINTRAEGEN.includes(b.typ)) delete b.eintraege;
    else if (!Array.isArray(b.eintraege)) b.eintraege = [{ entity: "" }];
  }

  _aktion(el) {
    const a = el.dataset.akt, i = +el.dataset.i, j = +el.dataset.j;
    const bl = this._config.bloecke;
    const tausch = (arr, x, y) => { if (y < 0 || y >= arr.length) return false; [arr[x], arr[y]] = [arr[y], arr[x]]; return true; };
    switch (a) {
      case "auf":
        this._auf.has(i) ? this._auf.delete(i) : this._auf.add(i);
        return this._render();
      case "suchen": {
        const f = akSuchen(this._hass, this._config);
        let n = 0;
        Object.keys(AK_FELDER).forEach((k) => { if (!this._config[k] && f[k]) { this._config[k] = f[k]; n++; } });
        if (!n) return;
        break;
      }
      case "bHoch":
      case "bRunter": {
        const z = a === "bHoch" ? i - 1 : i + 1;
        if (!tausch(bl, i, z)) return;
        const ai = this._auf.has(i), az = this._auf.has(z);
        this._auf.delete(i); this._auf.delete(z);
        if (ai) this._auf.add(z);
        if (az) this._auf.add(i);
        break;
      }
      case "bKopie":
        bl.splice(i + 1, 0, akClone(bl[i]));
        this._auf = new Set([...this._auf].map((x) => (x > i ? x + 1 : x)));
        break;
      case "bWeg":
        bl.splice(i, 1);
        this._auf = new Set([...this._auf].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
        break;
      case "bNeu": {
        const typ = this.shadowRoot.getElementById("neuTyp").value;
        const neu = { typ, titel: typ === "auto" ? "" : AK_TYPEN[typ].replace(/ \(.*\)$/, ""), breite: ["auto", "schloesser"].includes(typ) ? 2 : 1, hoehe: ["auto", "klima", "laden", "schloesser"].includes(typ) ? 2 : 1 };
        if (AK_MIT_EINTRAEGEN.includes(typ)) neu.eintraege = [{ entity: "" }];
        bl.push(neu);
        this._auf.add(bl.length - 1);
        break;
      }
      case "eNeu":
        (bl[i].eintraege = bl[i].eintraege || []).push({ entity: "" });
        break;
      case "eHoch":
        if (!tausch(bl[i].eintraege, j, j - 1)) return;
        break;
      case "eRunter":
        if (!tausch(bl[i].eintraege, j, j + 1)) return;
        break;
      case "eWeg":
        bl[i].eintraege.splice(j, 1);
        break;
      case "xNeu":
        (this._config.kachel_extra = this._config.kachel_extra || []).push("");
        break;
      case "xWeg":
        this._config.kachel_extra.splice(j, 1);
        if (!this._config.kachel_extra.length) delete this._config.kachel_extra;
        break;
      default:
        return;
    }
    this._senden();
    this._render();
  }
}

/* ---------------- Registrierung ---------------- */

if (!customElements.get("auto-karte")) __hasosDefine("auto-karte", AutoKarte);
if (!customElements.get("auto-karte-editor")) __hasosDefine("auto-karte-editor", AutoKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "auto-karte")) {
  window.customCards.push({
    type: "auto-karte",
    name: "Auto Karte",
    description: "Auto/E-Auto: Bild mit Akku, Reichweite und wählbaren Infos; Pop-up mit Laden, Schlössern, Klima, Standort und mehr",
    preview: false,
  });
}

console.info(`%c AUTO-KARTE %c v${AK_VERSION} `, "background:#f1ede4;color:#1c1c1e;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px");

  __hasosKarten.push("auto-karte 1.0.0");
} catch (e) {
  console.error("HasOS: auto-karte konnte nicht geladen werden", e);
}

/* ===== claude-nutzung-karte v1.5.0 ===== */
try {
/*
 * custom:claude-nutzung-karte
 * Zeigt die Claude-Nutzung (Session 5 h, Woche, optional ein drittes Limit)
 * mit Fortschrittsbalken, Plan-Strich, Reset-Countdown und Prognose.
 * Klick \u00f6ffnet ein Pop-up mit Details und Verlaufsgraph.
 * Version 1.3.0
 */

const CNK_VERSION = '1.5.0';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

const CNK_DEFAULTS = {
  title: 'Claude Nutzung',
  icon: '',
  popup: true,
  session_name: 'Session (5 h)',
  session_window: 5,
  week_name: 'Woche \u00b7 alle Modelle',
  week_window: 168,
  extra_name: 'Woche \u00b7 Sonnet',
  extra_window: 168,
  extra_entities: [],
  warn_threshold: 70,
  bad_threshold: 90,
};
const CNK_FARBEN_OPT = {
  modus: 'status',
  status: 'Nach Status (grün / orange / rot)',
  akzentName: 'Symbolfarbe',
  akzentHilfe: 'Färbt den gewählten Zeitraum in den Verlaufs-Pop-ups. Blöcke sind die Kästen im Pop-up.',
};

const CNK_GRADIENT_POS = {
  oben_rechts: '100% 0%',
  oben_links: '0% 0%',
  unten_rechts: '100% 100%',
  unten_links: '0% 100%',
  oben: '50% 0%',
  unten: '50% 100%',
  mitte: '50% 50%',
};

const CNK_COLORS = {
  ok: '#5fa35a',
  warn: '#e0a63a',
  bad: '#e0584f',
  accent: '#d97757',
};

const CNK_SPARKLE = `
<svg viewBox="0 0 24 24" aria-hidden="true">
  <path fill="currentColor" d="M9 5.5c.55 4 2.6 6.05 6.6 6.6-4 .55-6.05 2.6-6.6 6.6-.55-4-2.6-6.05-6.6-6.6 4-.55 6.05-2.6 6.6-6.6z"/>
  <path fill="currentColor" d="M18 1.8c.28 2 1.3 3.02 3.3 3.3-2 .28-3.02 1.3-3.3 3.3-.28-2-1.3-3.02-3.3-3.3 2-.28 3.02-1.3 3.3-3.3z"/>
  <path fill="currentColor" d="M18.2 15.2c.2 1.45.95 2.2 2.4 2.4-1.45.2-2.2.95-2.4 2.4-.2-1.45-.95-2.2-2.4-2.4 1.45-.2 2.2-.95 2.4-2.4z"/>
</svg>`;

/* ---------- Hilfsfunktionen ---------- */

const cnkFire = (node, type, detail) => {
  node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
};

const cnkClamp = (v, a, b) => Math.max(a, Math.min(b, v));

const cnkEsc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cnkFmtDur(ms) {
  if (ms <= 0) return 'jetzt';
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} Min`;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h < 24) return mm ? `${h} Std ${mm} Min` : `${h} Std`;
  const d = Math.floor(h / 24);
  const hh = h % 24;
  return hh ? `${d} T ${hh} Std` : `${d} T`;
}

function cnkFmtWhen(t) {
  const d = new Date(t);
  let wd = d.toLocaleDateString('de-DE', { weekday: 'short' });
  if (!wd.endsWith('.')) wd += '.';
  const tm = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `${wd}, ${tm}`;
}

function cnkFmtNum(v, digits = 0) {
  return Number(v).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function cnkParseTime(st) {
  if (!st) return null;
  const v = st.state;
  if (v == null || v === 'unknown' || v === 'unavailable' || v === '') return null;
  const n = Number(v);
  if (!isNaN(n) && String(v).trim() !== '') {
    if (n > 1e12) return n; // Epoch ms
    if (n > 1e9) return n * 1000; // Epoch s
    // Restzeit als Zahl (Minuten, Stunden, Sekunden)
    const unit = String(st.attributes?.unit_of_measurement || 'min').toLowerCase();
    let mult = 60000;
    if (unit.startsWith('h') || unit === 'std') mult = 3600000;
    else if (unit === 's' || unit.startsWith('sek') || unit.startsWith('sec')) mult = 1000;
    else if (unit === 'd' || unit.startsWith('tag') || unit.startsWith('day')) mult = 86400000;
    return Date.parse(st.last_updated) + n * mult;
  }
  const t = Date.parse(v);
  return isNaN(t) ? null : t;
}

function cnkColor(v, fallback) {
  if (v == null || v === '') return fallback;
  if (Array.isArray(v) && v.length >= 3) return `rgb(${v[0]}, ${v[1]}, ${v[2]})`;
  return String(v);
}

function cnkAutoFind(hass, include, exclude = []) {
  const ids = Object.keys(hass.states).filter((id) => id.startsWith('sensor.') && id.includes('claude'));
  return ids.find((id) => include.every((k) => id.includes(k)) && !exclude.some((e) => id.includes(e))) || '';
}

/* ---------- Karte ---------- */

class ClaudeNutzungKarte extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._s = 1;
    this._mode = 'full';
    this._nat = {};
    this._sig = '';
    this._hist = {};
    this._popup = null;
    this._popupSig = '';
  }

  static getConfigElement() {
    return document.createElement('claude-nutzung-karte-editor');
  }

  static getStubConfig(hass) {
    return {
      title: 'Claude Nutzung',
      session_entity: cnkAutoFind(hass, ['session'], ['reset', 'limit']),
      session_reset_entity: cnkAutoFind(hass, ['session', 'reset']),
      week_entity: cnkAutoFind(hass, ['week'], ['reset', 'sonnet', 'opus', 'fable', 'limit']),
      week_reset_entity: cnkAutoFind(hass, ['week', 'reset'], ['sonnet', 'opus', 'fable']),
    };
  }

  setConfig(config) {
    if (!config) throw new Error('Keine Konfiguration');
    this._config = hfNorm({ ...CNK_DEFAULTS, ...config });
    this._sig = '';
    this._popupSig = '';
    this._nat = {};
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
    if (this._popup) this._renderPopup();
    if (this._hpop) this._renderHistory();
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 6, rows: 'auto', min_columns: 3, min_rows: 2 };
  }

  connectedCallback() {
    this._timer = setInterval(() => {
      this._sig = '';
      this._render();
      if (this._popup) this._renderPopup();
    }, 30000);
    if (!this._ro) {
      this._ro = new ResizeObserver(() => this._layout());
    }
    this._ro.observe(this);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    if (this._ro) this._ro.disconnect();
    this._closePopup();
    this._closeHistory(true);
  }

  /* ----- Daten ----- */

  _resetFor(resetId, pctState) {
    if (resetId) return cnkParseTime(this._hass.states[resetId]);
    if (pctState && pctState.attributes) {
      for (const k of ['resets_at', 'reset_at', 'reset_time', 'resets', 'reset']) {
        const a = pctState.attributes[k];
        if (a == null) continue;
        const t = typeof a === 'number' ? (a > 1e12 ? a : a * 1000) : Date.parse(a);
        if (!isNaN(t)) return t;
      }
    }
    return null;
  }

  _limit(prefix) {
    const c = this._config;
    const id = c[`${prefix}_entity`];
    if (!id) return null;
    const st = this._hass.states[id];
    const pct = st ? parseFloat(st.state) : NaN;
    const windowMs = (Number(c[`${prefix}_window`]) || CNK_DEFAULTS[`${prefix}_window`]) * 3600000;
    const now = Date.now();
    let reset = this._resetFor(c[`${prefix}_reset_entity`], st);
    if (reset && reset < now - 60000) reset = null; // Reset schon vorbei
    let elapsed = null;
    if (reset) elapsed = cnkClamp(1 - (reset - now) / windowMs, 0, 1);

    let proj = null;
    let fullAt = null;
    if (!isNaN(pct) && elapsed != null && elapsed > 0.02) {
      proj = pct / elapsed;
      if (proj > 100 && pct > 0 && pct < 100) {
        const rate = pct / (elapsed * windowMs);
        fullAt = now + (100 - pct) / rate;
      }
    }

    const okC = this._col('ok_color', CNK_COLORS.ok);
    const warnC = this._col('warn_color', CNK_COLORS.warn);
    const badC = this._col('bad_color', CNK_COLORS.bad);
    const warnT = Number(c.warn_threshold) || 70;
    const badT = Number(c.bad_threshold) || 90;
    let color = okC;
    let status = 'Reicht bis zum Reset';
    if (isNaN(pct)) {
      color = 'var(--cnk-sub)';
      status = st ? 'Keine Daten' : 'Entit\u00e4t nicht gefunden';
    } else if (pct >= 100) {
      color = badC;
      status = reset ? `Limit erreicht \u00b7 frei in ${cnkFmtDur(reset - now)}` : 'Limit erreicht';
    } else if (fullAt && reset && fullAt < reset) {
      color = pct >= badT ? badC : warnC;
      status = `Limit voraussichtlich ${cnkFmtWhen(fullAt)}`;
    } else if (pct >= badT) {
      color = badC;
      status = 'Fast aufgebraucht';
    } else if (pct >= warnT) {
      color = warnC;
    }
    if (!isNaN(pct) && pct < 100 && elapsed == null && status === 'Reicht bis zum Reset') {
      status = reset === null && c[`${prefix}_reset_entity`] ? 'Reset f\u00e4llig' : '';
    }

    const resetText = reset ? `Reset in ${cnkFmtDur(reset - now)} \u00b7 ${cnkFmtWhen(reset)}` : 'Reset unbekannt';

    return {
      prefix,
      name: c[`${prefix}_name`] || CNK_DEFAULTS[`${prefix}_name`],
      entity: id,
      pct,
      windowMs,
      reset,
      elapsed,
      proj,
      fullAt,
      color,
      status,
      resetText,
    };
  }

  _col(key, fallback) {
    return cnkColor(this._config[key], fallback);
  }

  /* Statusfarbe für den Farbverlauf (HASOS-FARBEN, Modus „Nach Status“) */
  _statusFarbe(limits) {
    const valid = (limits || []).filter((l) => !isNaN(l.pct));
    if (!valid.length) return null;
    const badC = this._col('bad_color', CNK_COLORS.bad);
    const warnC = this._col('warn_color', CNK_COLORS.warn);
    if (valid.some((l) => l.color === badC)) return badC;
    if (valid.some((l) => l.color === warnC)) return warnC;
    return this._col('ok_color', CNK_COLORS.ok);
  }

  _themeVars(limits) {
    const c = this._config;
    const opt = { ...CNK_FARBEN_OPT, status: this._statusFarbe(limits) };
    const glow = hfGlow(c, opt);
    const basis = (c.kachel_hintergrund === 'farbe' && hfFarbe(c.kachel_farbe)) || HF_BASIS;
    const pop = hfPopup(c);
    const v = [
      `--cnk-kachel:${hfKachel(c, opt).bg}`,
      `--cnk-pop:${pop.farbe || pop.bild || (glow === 'none' ? basis : `${glow}, ${basis}`)}`,
      `--cnk-accent:${this._col('accent_color', CNK_COLORS.accent)}`,
      `--cnk-track:${this._col('track_color', 'rgba(127, 127, 127, .22)')}`,
      `--cnk-marker:${this._col('marker_color', 'var(--primary-text-color)')}`,
      `--cnk-text:${this._col('text_color', 'var(--primary-text-color)')}`,
      `--cnk-sub:${this._col('secondary_text_color', 'var(--secondary-text-color)')}`,
      `--cnk-bg:${pop.farbe || basis}`,
    ];
    const bl = hfBlock(c);
    if (bl) v.push(`--cnk-blockbg:${bl}`);
    const ak = hfAkzent(c);
    if (ak) v.push(`--cnk-akzent:${ak.farbe}`, `--cnk-akzent-text:${ak.text}`);
    return v.join(';');
  }

  _limits() {
    return ['session', 'week', 'extra'].map((p) => this._limit(p)).filter(Boolean);
  }

  /* ----- Karte rendern ----- */

  _iconHtml() {
    const ic = this._config.icon;
    if (ic) return `<ha-icon icon="${cnkEsc(ic)}"></ha-icon>`;
    return CNK_SPARKLE;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const limits = this._limits();
    const sig = JSON.stringify([this._config, limits.map((l) => [l.pct, l.status, l.resetText, l.elapsed && Math.round(l.elapsed * 500)])]);
    if (sig === this._sig) return;
    this._sig = sig;

    const body = limits.length
      ? limits.map((l) => this._limitHtml(l)).join('')
      : `<div class="empty">Bitte im Editor die Claude-Sensoren ausw\u00e4hlen.</div>`;

    this.shadowRoot.innerHTML = `
      <style>${CNK_CARD_CSS}</style>
      <ha-card class="${this._mode}" style="--s:${this._s};${this._themeVars(limits)}">
        <div class="inner">
          <div class="head">
            <span class="ico">${this._iconHtml()}</span>
            <span class="title">${cnkEsc(this._config.title)}</span>
          </div>
          ${body}
        </div>
      </ha-card>`;

    this.shadowRoot.querySelector('ha-card').addEventListener('click', (e) => {
      const h = e.target.closest && e.target.closest('[data-hist]');
      if (h) {
        e.stopPropagation();
        this._openHistory(h.dataset.hist);
        return;
      }
      this._tap();
    });
    this._layout();
  }

  _limitHtml(l) {
    const w = isNaN(l.pct) ? 0 : cnkClamp(l.pct, 0, 100);
    const mark = l.elapsed != null ? `<div class="mark" style="left:${(l.elapsed * 100).toFixed(2)}%"></div>` : '';
    return `
      <div class="limit">
        <div class="row">
          <span class="name">${cnkEsc(l.name)}</span>
          <span class="pct" data-hist="${l.prefix}" style="color:${l.color}">${isNaN(l.pct) ? '\u2013' : cnkFmtNum(l.pct) + ' %'}</span>
        </div>
        <div class="bar"><div class="fill" style="width:${w}%;background:${l.color}"></div>${mark}</div>
        <div class="sub rs">${cnkEsc(l.resetText)}</div>
        ${l.status ? `<div class="sub st">${cnkEsc(l.status)}</div>` : ''}
      </div>`;
  }

  _tap() {
    if (this._config.popup !== false) {
      this._openPopup();
    } else if (this._config.session_entity) {
      cnkFire(this, 'hass-more-info', { entityId: this._config.session_entity });
    }
  }

  /* ----- Automatische Gr\u00f6\u00dfenanpassung ----- */

  _layout() {
    if (this._layoutQueued) return;
    this._layoutQueued = true;
    requestAnimationFrame(() => {
      this._layoutQueued = false;
      this._doLayout(0);
    });
  }

  _doLayout(depth) {
    const card = this.shadowRoot.querySelector('ha-card');
    const inner = this.shadowRoot.querySelector('.inner');
    if (!card || !inner) return;
    const w = this.clientWidth || card.clientWidth;
    const h = this.clientHeight || card.clientHeight;
    if (!w) return;

    // aktuelle nat\u00fcrliche H\u00f6he (bei Skalierung 1) messen
    const measured = inner.scrollHeight / this._s;
    if (measured > 0) this._nat[this._mode] = measured;

    const n = Math.max(1, this.shadowRoot.querySelectorAll('.limit').length);
    const est = {
      full: 72 + n * 84 + (n - 1) * 16,
      compact: 72 + n * 62 + (n - 1) * 14,
      mini: 72 + n * 40 + (n - 1) * 12,
    };
    const nat = (m) => this._nat[m] || est[m];

    const sw = cnkClamp(w / 380, 0.6, 1.5);
    let mode = 'mini';
    let s = cnkClamp(Math.min(sw, h ? h / nat('mini') : sw), 0.5, 1.5);
    for (const m of ['full', 'compact']) {
      const sm = h ? Math.min(sw, h / nat(m)) : sw;
      if (sm >= Math.min(sw, 0.85) - 0.001) {
        mode = m;
        s = sm;
        break;
      }
    }
    s = Math.round(s * 100) / 100;

    if (mode !== this._mode || Math.abs(s - this._s) > 0.01) {
      this._mode = mode;
      this._s = s;
      card.className = mode;
      card.style.setProperty('--s', s);
      if (depth < 3) requestAnimationFrame(() => this._doLayout(depth + 1));
    }
  }

  /* ----- Pop-up ----- */

  _openPopup() {
    if (this._popup) return;
    const wrap = document.createElement('div');
    wrap.style.position = 'relative';
    wrap.style.zIndex = '9999';
    const root = wrap.attachShadow({ mode: 'open' });
    document.body.appendChild(wrap);
    this._popup = { wrap, root };
    this._popupSig = '';
    this._escHandler = (e) => {
      if (e.key === 'Escape' && !this._hpop) this._closePopup();
    };
    document.addEventListener('keydown', this._escHandler);
    this._renderPopup();
    this._loadAllHistory();
  }

  _closePopup() {
    if (!this._popup) return;
    const { wrap, root } = this._popup;
    const bd = root.querySelector('.bd');
    this._popup = null;
    document.removeEventListener('keydown', this._escHandler);
    if (bd) {
      bd.classList.add('closing');
      setTimeout(() => wrap.remove(), 180);
    } else {
      wrap.remove();
    }
  }

  async _loadAllHistory() {
    const limits = this._limits();
    await Promise.all(
      limits.map(async (l) => {
        const end = l.reset && l.reset > Date.now() ? l.reset : Date.now();
        const start = end - l.windowMs;
        try {
          this._hist[l.entity] = await this._loadHistory(l.entity, start);
        } catch (e) {
          this._hist[l.entity] = [];
        }
      })
    );
    this._popupSig = '';
    this._renderPopup();
  }

  async _loadHistory(id, startMs) {
    const res = await this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(startMs).toISOString(),
      end_time: new Date().toISOString(),
      entity_ids: [id],
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    });
    const arr = (res && res[id]) || [];
    return arr
      .map((p) => ({
        t: p.lu != null ? p.lu * 1000 : Date.parse(p.last_updated || p.last_changed),
        v: parseFloat(p.s != null ? p.s : p.state),
      }))
      .filter((p) => !isNaN(p.t) && !isNaN(p.v))
      .sort((a, b) => a.t - b.t);
  }

  _renderPopup() {
    const p = this._popup;
    if (!p || !this._hass) return;
    const limits = this._limits();
    const extras = (this._config.extra_entities || []).filter(Boolean);
    const sig = JSON.stringify([
      limits.map((l) => [l.pct, l.status, l.resetText, l.elapsed && Math.round(l.elapsed * 1000)]),
      extras.map((e) => this._hass.states[e]?.state),
      Object.keys(this._hist).map((k) => this._hist[k].length),
    ]);
    if (sig === this._popupSig) return;
    this._popupSig = sig;

    const oldDlg = p.root.querySelector('.dlg');
    const scroll = oldDlg ? oldDlg.scrollTop : 0;
    const firstOpen = !oldDlg;

    const extrasHtml = extras.length
      ? `<div class="sec">
           <div class="sec-title">Weitere Werte</div>
           ${extras
             .map((id) => {
               const st = this._hass.states[id];
               const name = st?.attributes?.friendly_name || id;
               let val = st ? st.state : 'nicht gefunden';
               const unit = st?.attributes?.unit_of_measurement || '';
               if (st && st.attributes?.device_class === 'timestamp') {
                 const t = Date.parse(st.state);
                 if (!isNaN(t)) val = cnkFmtWhen(t);
               } else if (st && !isNaN(parseFloat(val)) && isFinite(val)) {
                 val = cnkFmtNum(parseFloat(val), Number(val) % 1 ? 2 : 0) + (unit ? ` ${unit}` : '');
               } else if (unit) {
                 val += ` ${unit}`;
               }
               return `<div class="ex" data-id="${cnkEsc(id)}"><span>${cnkEsc(name)}</span><span class="exv">${cnkEsc(val)}</span></div>`;
             })
             .join('')}
         </div>`
      : '';

    p.root.innerHTML = `
      <style>${CNK_POPUP_CSS}</style>
      <div class="bd ${firstOpen ? 'opening' : ''}" style="${this._themeVars(limits)}">
        <div class="dlg" role="dialog" aria-modal="true">
          <div class="top">
            <span class="ico">${this._iconHtml()}</span>
            <span class="title">${cnkEsc(this._config.title)}</span>
            <button class="x" aria-label="Schlie\u00dfen">
              <svg viewBox="0 0 24 24"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="grid">
            ${limits.map((l) => this._popupLimitHtml(l)).join('')}
          </div>
          ${extrasHtml}
          <div class="legend"><span class="lg-mark"></span> Strich = Stand bei gleichm\u00e4\u00dfigem Verbrauch bis zum Reset</div>
        </div>
      </div>`;

    const dlg = p.root.querySelector('.dlg');
    dlg.scrollTop = scroll;
    p.root.querySelector('.bd').addEventListener('click', (e) => {
      if (e.target.classList.contains('bd')) this._closePopup();
    });
    p.root.querySelector('.x').addEventListener('click', () => this._closePopup());
    this._bindClicks(p.root);
    this._bindTips(p.root);
  }

  /* ----- Klick-Ziele ----- */

  _bindClicks(root) {
    root.querySelectorAll('[data-id]').forEach((el) =>
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        cnkFire(this, 'hass-more-info', { entityId: el.dataset.id });
      })
    );
    root.querySelectorAll('[data-hist]').forEach((el) =>
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this._openHistory(el.dataset.hist, el.dataset.range || 'window');
      })
    );
  }

  _popupLimitHtml(l) {
    const now = Date.now();
    const has = !isNaN(l.pct);
    const w = has ? cnkClamp(l.pct, 0, 100) : 0;
    const mark = l.elapsed != null ? `<div class="mark" style="left:${(l.elapsed * 100).toFixed(2)}%"></div>` : '';
    const resetId = this._config[`${l.prefix}_reset_entity`];

    let tempo = '\u2013';
    let tempoSub = '';
    if (has && l.elapsed != null && l.elapsed > 0.02) {
      const r = l.pct / (l.elapsed * 100);
      tempo = `${cnkFmtNum(r, 1)}\u00d7`;
      tempoSub = r < 0.95 ? 'langsamer als Plan' : r <= 1.05 ? 'im Plan' : 'schneller als Plan';
    }

    const hist = `data-hist="${l.prefix}"`;
    const resetAct = resetId ? `data-id="${cnkEsc(resetId)}"` : hist;

    const stats = [
      ['Verbraucht', has ? `${cnkFmtNum(l.pct)} %` : '\u2013', '', hist],
      ['\u00dcbrig', has ? `${cnkFmtNum(Math.max(0, 100 - l.pct))} %` : '\u2013', '', hist],
      ['Zeit vergangen', l.elapsed != null ? `${cnkFmtNum(l.elapsed * 100)} %` : '\u2013', l.reset ? `noch ${cnkFmtDur(l.reset - now)}` : '', resetAct],
      ['Tempo', tempo, tempoSub, `${hist} data-range="24h"`],
      ['Prognose', l.proj != null ? `${cnkFmtNum(Math.min(l.proj, 999))} %` : '\u2013', l.proj != null ? (l.proj <= 100 ? 'bis Reset, reicht' : 'bis Reset, reicht nicht') : '', hist],
      ['Reset', l.reset ? cnkFmtWhen(l.reset) : '\u2013', l.reset ? `in ${cnkFmtDur(l.reset - now)}` : '', resetAct],
    ];

    return `
      <div class="sec lim">
        <div class="lim-head">
          <span class="name click-t" data-id="${cnkEsc(l.entity)}">${cnkEsc(l.name)}</span>
          <span class="big click-t" ${hist} style="color:${l.color}">${has ? cnkFmtNum(l.pct) + ' %' : '\u2013'}</span>
        </div>
        <div class="bar click-b" ${hist}><div class="fill" style="width:${w}%;background:${l.color}"></div>${mark}</div>
        <div class="status" style="color:${l.color}">${cnkEsc(l.status || '')}</div>
        <div class="stats">
          ${stats
            .map(
              ([k, v, s, act]) => `
            <div class="stat click" ${act}>
              <div class="k">${k}</div>
              <div class="v">${cnkEsc(v)}</div>
              ${s ? `<div class="s">${cnkEsc(s)}</div>` : ''}
            </div>`
            )
            .join('')}
        </div>
        ${this._chartHtml(l)}
      </div>`;
  }

  _chartHtml(l) {
    const pts = this._hist[l.entity];
    if (!pts) return `<div class="chart-load">Lade Verlauf \u2026</div>`;
    const now = Date.now();
    const end = l.reset && l.reset > now ? l.reset : now;
    const start = end - l.windowMs;
    return `<div class="chart-wrap click-b" data-hist="${l.prefix}">${this._chartCore(`p-${l.prefix}`, pts, l.pct, start, end, l.color, true, 130)}</div>
      <div class="xl"><span>${cnkFmtWhen(start)}</span><span>${l.reset ? 'Reset ' + cnkFmtWhen(end) : 'jetzt'}</span></div>`;
  }

  /* Gemeinsamer Graph: Treppenlinie, Fl\u00e4che, Raster, optional Plan-Linie, Jetzt-Linie, Tooltip */
  _chartCore(key, pts, pct, start, end, color, plan, height) {
    const now = Date.now();
    const W = 600;
    const H = 140;
    const X = (t) => cnkClamp(((t - start) / (end - start)) * W, 0, W).toFixed(1);
    const Y = (v) => (H - (cnkClamp(v, 0, 100) / 100) * H).toFixed(1);

    let startVal = 0;
    const before = pts.filter((p) => p.t <= start);
    if (before.length) startVal = before[before.length - 1].v;
    else if (pts.length) startVal = pts[0].v;
    const data = pts.filter((p) => p.t > start && p.t <= now);

    let d = `M0,${Y(startVal)}`;
    for (const p of data) d += ` H${X(p.t)} V${Y(p.v)}`;
    if (!isNaN(pct)) d += ` H${X(now)} V${Y(pct)}`;
    else d += ` H${X(now)}`;
    const nowX = X(now);
    const area = `${d} V${H} H0 Z`;
    const gid = `g-${key}`;

    // Daten f\u00fcr Tooltip merken
    const tip = [{ t: start, v: startVal }, ...data];
    if (!isNaN(pct)) tip.push({ t: now, v: pct });
    this._tipData = this._tipData || {};
    this._tipData[key] = { pts: tip, start, end, now, color };

    return `
      <div class="chart" data-tip="${key}" style="height:${height}px">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <defs>
            <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${color}" stop-opacity=".35"/>
              <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
            </linearGradient>
          </defs>
          ${[25, 50, 75].map((g) => `<line x1="0" x2="${W}" y1="${Y(g)}" y2="${Y(g)}" class="gl"/>`).join('')}
          ${plan ? `<line x1="0" y1="${H}" x2="${W}" y2="0" class="plan"/>` : ''}
          <path d="${area}" fill="url(#${gid})"/>
          <path d="${d}" class="ln" style="stroke:${color}"/>
          ${Number(nowX) < W ? `<line x1="${nowX}" x2="${nowX}" y1="0" y2="${H}" class="now"/>` : ''}
        </svg>
        <div class="yl"><span>100 %</span><span>50 %</span><span>0 %</span></div>
        <div class="cur"></div>
        <div class="dot"></div>
        <div class="tip"></div>
      </div>`;
  }

  _bindTips(root) {
    root.querySelectorAll('.chart[data-tip]').forEach((el) => {
      const info = this._tipData && this._tipData[el.dataset.tip];
      if (!info) return;
      const svg = el.querySelector('svg');
      const cur = el.querySelector('.cur');
      const dot = el.querySelector('.dot');
      const tip = el.querySelector('.tip');
      const hide = () => el.classList.remove('hover');
      const move = (e) => {
        const r = svg.getBoundingClientRect();
        if (!r.width) return;
        const f = cnkClamp((e.clientX - r.left) / r.width, 0, 1);
        let t = info.start + f * (info.end - info.start);
        if (t > info.now) t = info.now;
        let v = info.pts[0] ? info.pts[0].v : NaN;
        for (const p of info.pts) {
          if (p.t <= t) v = p.v;
          else break;
        }
        if (isNaN(v)) return hide();
        const x = ((t - info.start) / (info.end - info.start)) * r.width + (r.left - el.getBoundingClientRect().left);
        const y = r.height - (cnkClamp(v, 0, 100) / 100) * r.height + (r.top - el.getBoundingClientRect().top);
        cur.style.left = `${x}px`;
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        dot.style.background = info.color;
        tip.textContent = `${cnkFmtWhen(t)} \u00b7 ${cnkFmtNum(v)} %`;
        const tw = tip.offsetWidth || 120;
        tip.style.left = `${cnkClamp(x - tw / 2, 0, el.clientWidth - tw)}px`;
        el.classList.add('hover');
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerdown', move);
      el.addEventListener('pointerleave', hide);
    });
  }

  /* ----- Verlaufs-Pop-up ----- */

  _histRange(l, range) {
    const now = Date.now();
    if (range === 'window') {
      const end = l.reset && l.reset > now ? l.reset : now;
      return { start: end - l.windowMs, end, plan: true };
    }
    const ms = { '24h': 86400000, '7d': 604800000, '30d': 2592000000 }[range] || 86400000;
    return { start: now - ms, end: now, plan: false };
  }

  _openHistory(prefix, range = 'window') {
    const l = this._limits().find((x) => x.prefix === prefix);
    if (!l) return;
    this._closeHistory(true);
    const wrap = document.createElement('div');
    wrap.style.position = 'relative';
    wrap.style.zIndex = '10000';
    const root = wrap.attachShadow({ mode: 'open' });
    document.body.appendChild(wrap);
    const h = { wrap, root, prefix, range, data: null, sig: '' };
    this._hpop = h;
    h.esc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this._closeHistory();
      }
    };
    document.addEventListener('keydown', h.esc, true);
    this._renderHistory(true);
    this._loadHistoryRange();
  }

  _closeHistory(instant) {
    const h = this._hpop;
    if (!h) return;
    this._hpop = null;
    document.removeEventListener('keydown', h.esc, true);
    const bd = h.root.querySelector('.bd');
    if (bd && !instant) {
      bd.classList.add('closing');
      setTimeout(() => h.wrap.remove(), 180);
    } else {
      h.wrap.remove();
    }
  }

  async _loadHistoryRange() {
    const h = this._hpop;
    if (!h) return;
    const l = this._limits().find((x) => x.prefix === h.prefix);
    if (!l) return;
    const r = this._histRange(l, h.range);
    h.data = null;
    this._renderHistory(true);
    let data = [];
    try {
      data = await this._loadHistory(l.entity, r.start);
    } catch (e) {
      data = [];
    }
    if (this._hpop !== h) return;
    h.data = data;
    this._renderHistory(true);
  }

  _renderHistory(force) {
    const h = this._hpop;
    if (!h || !this._hass) return;
    const l = this._limits().find((x) => x.prefix === h.prefix);
    if (!l) return this._closeHistory(true);
    const sig = JSON.stringify([l.pct, l.color, h.range, h.data && h.data.length]);
    if (!force && sig === h.sig) return;
    h.sig = sig;

    const r = this._histRange(l, h.range);
    const now = Date.now();
    const ranges = [
      ['window', `Fenster (${cnkFmtDur(l.windowMs)})`],
      ['24h', '24 Std'],
      ['7d', '7 Tage'],
      ['30d', '30 Tage'],
    ];

    // Kennzahlen im gew\u00e4hlten Zeitraum
    let stats = '';
    if (h.data) {
      const inRange = h.data.filter((p) => p.t >= r.start - 1 && p.t <= now).map((p) => p.v);
      if (!isNaN(l.pct)) inRange.push(l.pct);
      if (inRange.length) {
        const min = Math.min(...inRange);
        const max = Math.max(...inRange);
        const avg = inRange.reduce((a, b) => a + b, 0) / inRange.length;
        let resets = 0;
        for (let i = 1; i < inRange.length; i++) if (inRange[i] < inRange[i - 1] - 5) resets++;
        const items = [
          ['Aktuell', isNaN(l.pct) ? '\u2013' : `${cnkFmtNum(l.pct)} %`],
          ['Minimum', `${cnkFmtNum(min)} %`],
          ['Maximum', `${cnkFmtNum(max)} %`],
          ['Durchschnitt', `${cnkFmtNum(avg)} %`],
          ['Resets im Zeitraum', `${resets}`],
          ['Messpunkte', `${h.data.length}`],
        ];
        stats = `<div class="stats">${items
          .map(([k, v]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`)
          .join('')}</div>`;
      }
    }

    const chart = h.data
      ? `${this._chartCore(`h-${l.prefix}`, h.data, l.pct, r.start, r.end, l.color, r.plan, 240)}
         <div class="xl">${this._xTicks(r.start, r.end, h.range)}</div>`
      : `<div class="chart-load" style="height:240px;display:flex;align-items:center;justify-content:center">Lade Verlauf \u2026</div>`;

    const firstOpen = !h.root.querySelector('.dlg');
    h.root.innerHTML = `
      <style>${CNK_POPUP_CSS}</style>
      <div class="bd ${firstOpen ? 'opening' : ''}" style="${this._themeVars(this._limits())}">
        <div class="dlg hist">
          <div class="top">
            <span class="ico">${this._iconHtml()}</span>
            <span class="title">${cnkEsc(l.name)} \u00b7 Verlauf</span>
            <button class="x" aria-label="Schlie\u00dfen">
              <svg viewBox="0 0 24 24"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="ranges">
            ${ranges
              .map(([k, t]) => `<button class="rg ${k === h.range ? 'on' : ''}" data-r="${k}">${t}</button>`)
              .join('')}
            <span class="sp"></span>
            <button class="rg" data-more="${cnkEsc(l.entity)}">Details</button>
          </div>
          <div class="sec">
            ${chart}
          </div>
          ${stats ? `<div class="sec">${stats}</div>` : ''}
          ${r.plan ? '<div class="legend"><span class="lg-dash"></span> gestrichelt = gleichm\u00e4\u00dfiger Verbrauch bis zum Reset</div>' : ''}
        </div>
      </div>`;

    h.root.querySelector('.bd').addEventListener('click', (e) => {
      if (e.target.classList.contains('bd')) this._closeHistory();
    });
    h.root.querySelector('.x').addEventListener('click', () => this._closeHistory());
    h.root.querySelectorAll('[data-r]').forEach((b) =>
      b.addEventListener('click', () => {
        if (h.range === b.dataset.r) return;
        h.range = b.dataset.r;
        this._loadHistoryRange();
      })
    );
    h.root.querySelector('[data-more]').addEventListener('click', () =>
      cnkFire(this, 'hass-more-info', { entityId: l.entity })
    );
    this._bindTips(h.root);
  }

  _xTicks(start, end, range) {
    const n = 5;
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = start + ((end - start) * i) / (n - 1);
      const d = new Date(t);
      let lbl;
      if (range === '24h' || (range === 'window' && end - start <= 86400000)) {
        lbl = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      } else if (range === '30d') {
        lbl = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
      } else {
        lbl = cnkFmtWhen(t);
      }
      out.push(`<span>${lbl}</span>`);
    }
    return out.join('');
  }
}

/* ---------- Styles ---------- */

const CNK_CARD_CSS = `
  :host { display: block; height: 100%; }
  ha-card {
    --s: 1;
    height: 100%;
    box-sizing: border-box;
    overflow: hidden;
    cursor: pointer;
    border-radius: var(--ha-card-border-radius, 16px);
    background: var(--cnk-kachel);
    transition: transform .12s ease;
    -webkit-tap-highlight-color: transparent;
  }
  ha-card:active { transform: scale(.985); }
  .inner {
    padding: calc(var(--s) * 16px) calc(var(--s) * 18px) calc(var(--s) * 16px);
    box-sizing: border-box;
  }
  .head {
    display: flex; align-items: center;
    gap: calc(var(--s) * 10px);
    margin-bottom: calc(var(--s) * 14px);
  }
  .ico { display: flex; color: var(--cnk-accent); }
  .ico svg, .ico ha-icon { width: calc(var(--s) * 26px); height: calc(var(--s) * 26px); --mdc-icon-size: calc(var(--s) * 26px); }
  .title {
    font-size: calc(var(--s) * 17px); font-weight: 600; line-height: 1.25;
    color: var(--cnk-text);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .limit + .limit { margin-top: calc(var(--s) * 16px); }
  .row {
    display: flex; justify-content: space-between; align-items: baseline;
    gap: calc(var(--s) * 8px);
    font-size: calc(var(--s) * 14.5px); font-weight: 600; line-height: 1.3;
    color: var(--cnk-text);
  }
  .name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pct {
    white-space: nowrap; font-variant-numeric: tabular-nums;
    padding: 0 calc(var(--s) * 6px); margin-right: calc(var(--s) * -6px);
    border-radius: calc(var(--s) * 8px);
    transition: background .15s;
  }
  .pct:hover { background: rgba(127, 127, 127, .18); }
  .bar {
    position: relative;
    height: calc(var(--s) * 8px);
    margin: calc(var(--s) * 8px) 0 calc(var(--s) * 7px);
    border-radius: 999px;
    background: var(--cnk-track);
  }
  .fill {
    position: absolute; left: 0; top: 0; bottom: 0;
    border-radius: 999px;
    transition: width .6s ease, background .3s;
  }
  .mark {
    position: absolute;
    top: calc(var(--s) * -3px); bottom: calc(var(--s) * -3px);
    width: 2px; margin-left: -1px;
    border-radius: 1px;
    background: var(--cnk-marker);
    opacity: .9;
  }
  .sub {
    font-size: calc(var(--s) * 12px); line-height: 1.35;
    color: var(--cnk-sub);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .sub.st { margin-top: calc(var(--s) * 5px); }
  .compact .sub.st { display: none; }
  .compact .limit + .limit { margin-top: calc(var(--s) * 12px); }
  .mini .sub { display: none; }
  .mini .head { margin-bottom: calc(var(--s) * 10px); }
  .mini .limit + .limit { margin-top: calc(var(--s) * 10px); }
  .mini .bar { margin-bottom: 0; }
  .empty { font-size: calc(var(--s) * 13px); color: var(--cnk-sub); }
`;

const CNK_POPUP_CSS = `
  .bd {
    position: fixed; inset: 0;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0, 0, 0, .55);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif));
    color: var(--cnk-text);
    z-index: 9999;
  }
  .bd.opening { animation: fade .18s ease; }
  .bd.opening .dlg { animation: pop .2s ease; }
  .bd.closing { animation: fade .18s ease reverse forwards; }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes pop { from { transform: scale(.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  .dlg {
    width: min(94vw, 860px);
    max-height: 90vh;
    overflow: auto;
    box-sizing: border-box;
    padding: 20px 22px 18px;
    border-radius: 22px;
    background: var(--cnk-pop);
    border: 1px solid rgba(127, 127, 127, .18);
    box-shadow: 0 20px 60px rgba(0, 0, 0, .5);
  }
  .top { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
  .ico { display: flex; color: var(--cnk-accent); }
  .ico svg, .ico ha-icon { width: 30px; height: 30px; --mdc-icon-size: 30px; }
  .title { font-size: 20px; font-weight: 600; flex: 1; }
  .x {
    width: 38px; height: 38px; border-radius: 50%;
    border: none; cursor: pointer;
    background: rgba(127, 127, 127, .16); color: var(--cnk-text);
    display: flex; align-items: center; justify-content: center;
  }
  .x:hover { background: rgba(127, 127, 127, .28); }
  .x svg { width: 20px; height: 20px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; align-items: stretch; }
  .sec {
    background: var(--cnk-blockbg, rgba(127, 127, 127, .08));
    border: 1px solid rgba(127, 127, 127, .12);
    border-radius: 16px;
    padding: 14px 16px;
  }
  .grid > .sec { margin: 0; }
  .grid + .sec { margin-top: 14px; }
  .sec-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
  .lim-head { display: flex; justify-content: space-between; align-items: baseline; cursor: pointer; }
  .lim-head .name { font-size: 15px; font-weight: 600; }
  .big { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .bar { position: relative; height: 10px; border-radius: 999px; background: var(--cnk-track); margin: 10px 0 8px; }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; }
  .mark { position: absolute; top: -4px; bottom: -4px; width: 2px; margin-left: -1px; border-radius: 1px; background: var(--cnk-marker); }
  .status { font-size: 13px; font-weight: 500; margin-bottom: 12px; min-height: 1em; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
  .stat { background: var(--cnk-blockbg, rgba(127, 127, 127, .08)); border-radius: 12px; padding: 8px 10px; min-width: 0; }
  .stat .k { font-size: 11px; color: var(--cnk-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .stat .v { font-size: 15px; font-weight: 600; margin-top: 2px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .stat .s { font-size: 11px; color: var(--cnk-sub); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .chart { position: relative; height: 130px; padding-left: 38px; margin-top: 24px; }
  .chart svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .gl { stroke: rgba(127, 127, 127, .18); stroke-width: 1; vector-effect: non-scaling-stroke; }
  .plan { stroke: var(--cnk-sub); stroke-width: 1.2; stroke-dasharray: 5 5; opacity: .6; vector-effect: non-scaling-stroke; }
  .ln { fill: none; stroke-width: 2.2; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .now { stroke: var(--cnk-text); stroke-width: 1; opacity: .5; stroke-dasharray: 2 3; vector-effect: non-scaling-stroke; }
  .yl {
    position: absolute; left: 0; top: -6px; bottom: -6px;
    display: flex; flex-direction: column; justify-content: space-between;
    font-size: 10px; color: var(--cnk-sub);
  }
  .xl { display: flex; justify-content: space-between; padding-left: 38px; margin-top: 6px; font-size: 11px; color: var(--cnk-sub); }
  .click, .click-t, .click-b { cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .click { transition: background .15s, transform .1s; }
  .click:hover { background: rgba(127, 127, 127, .17); }
  .click:active { transform: scale(.97); }
  .click-t { border-radius: 8px; padding: 0 6px; margin: 0 -6px; transition: background .15s; }
  .click-t:hover { background: rgba(127, 127, 127, .17); }
  .click-b { transition: filter .15s; }
  .click-b:hover { filter: brightness(1.15); }
  .lim-head { cursor: default; }
  .cur { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--cnk-text); opacity: 0; pointer-events: none; }
  .dot { position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; border: 2px solid var(--cnk-bg); opacity: 0; pointer-events: none; }
  .tip {
    position: absolute; top: -30px; padding: 3px 8px; border-radius: 8px;
    background: rgba(20, 20, 20, .92); color: #fff; font-size: 11px; white-space: nowrap;
    opacity: 0; pointer-events: none;
  }
  .chart.hover .cur { opacity: .35; }
  .chart.hover .dot, .chart.hover .tip { opacity: 1; }
  .chart { touch-action: pan-y; }
  .dlg.hist { width: min(94vw, 900px); }
  .dlg.hist .chart { margin-top: 30px; }
  .ranges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
  .ranges .sp { flex: 1; }
  .rg {
    border: none; cursor: pointer; font: inherit; font-size: 13px; font-weight: 500;
    padding: 7px 14px; border-radius: 999px;
    background: rgba(127, 127, 127, .14); color: var(--cnk-text);
    transition: background .15s;
  }
  .rg:hover { background: rgba(127, 127, 127, .26); }
  .rg.on { background: var(--cnk-akzent, var(--cnk-accent)); color: var(--cnk-akzent-text, #fff); }
  .lg-dash { width: 16px; height: 0; border-top: 1px dashed var(--cnk-sub); }
  .chart-load { font-size: 12px; color: var(--cnk-sub); padding: 20px 0; text-align: center; }
  .ex {
    display: flex; justify-content: space-between; gap: 12px;
    padding: 8px 0; font-size: 14px; cursor: pointer;
    border-top: 1px solid rgba(127, 127, 127, .14);
  }
  .ex:first-of-type { border-top: none; }
  .exv { font-weight: 600; white-space: nowrap; }
  .legend { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 11px; color: var(--cnk-sub); }
  .lg-mark { width: 2px; height: 12px; background: var(--cnk-marker); border-radius: 1px; }
  @media (max-width: 520px) {
    .dlg { padding: 16px 14px; border-radius: 18px; }
    .grid { grid-template-columns: 1fr; }
    .stats { grid-template-columns: repeat(2, 1fr); }
    .big { font-size: 24px; }
  }
`;

/* ---------- Editor ---------- */

const CNK_LABELS = {
  title: 'Titel',
  icon: 'Symbol (leer = Claude-Funken)',
  popup: 'Pop-up beim Klick \u00f6ffnen',
  session_name: 'Name',
  session_entity: 'Nutzung in % (Sensor)',
  session_reset_entity: 'Reset-Zeitpunkt (Sensor)',
  session_window: 'Zeitfenster',
  week_name: 'Name',
  week_entity: 'Nutzung in % (Sensor)',
  week_reset_entity: 'Reset-Zeitpunkt (Sensor)',
  week_window: 'Zeitfenster',
  extra_name: 'Name',
  extra_entity: 'Nutzung in % (Sensor, leer = ausgeblendet)',
  extra_reset_entity: 'Reset-Zeitpunkt (Sensor)',
  extra_window: 'Zeitfenster',
  accent_color: 'Symbolfarbe',
  ok_color: 'Farbe: reicht',
  warn_color: 'Farbe: Warnung',
  bad_color: 'Farbe: kritisch',
  warn_threshold: 'Warnung ab',
  bad_threshold: 'Kritisch ab',
  track_color: 'Balken-Hintergrund',
  marker_color: 'Plan-Strich',
  background_color: 'Kartenhintergrund',
  text_color: 'Textfarbe',
  secondary_text_color: 'Textfarbe klein',
  gradient: 'Farbverlauf anzeigen',
  gradient_mode: 'Farbe des Verlaufs',
  gradient_color: 'Eigene Verlaufsfarbe',
  gradient_strength: 'St\u00e4rke',
  gradient_position: 'Position',
  extra_entities: 'Zus\u00e4tzliche Werte im Pop-up (z. B. Extra-Credits)',
};

const cnkLimitSchema = (p) => [
  { name: `${p}_name`, selector: { text: {} } },
  { name: `${p}_entity`, selector: { entity: { domain: 'sensor' } } },
  { name: `${p}_reset_entity`, selector: { entity: { domain: 'sensor' } } },
  { name: `${p}_window`, selector: { number: { min: 1, max: 720, step: 1, mode: 'box', unit_of_measurement: 'h' } } },
];

const CNK_SCHEMA = [
  { name: 'title', selector: { text: {} } },
  {
    type: 'grid',
    name: '',
    schema: [
      { name: 'icon', selector: { icon: {} } },
      { name: 'popup', selector: { boolean: {} } },
    ],
  },
  { type: 'expandable', name: '', flatten: true, title: 'Limit 1 \u00b7 Session', icon: 'mdi:timer-sand', expanded: true, schema: cnkLimitSchema('session') },
  { type: 'expandable', name: '', flatten: true, title: 'Limit 2 \u00b7 Woche', icon: 'mdi:calendar-week', schema: cnkLimitSchema('week') },
  { type: 'expandable', name: '', flatten: true, title: 'Limit 3 \u00b7 optional', icon: 'mdi:plus-circle-outline', schema: cnkLimitSchema('extra') },
  {
    type: 'expandable',
    name: '',
    flatten: true,
    title: 'Statusfarben',
    icon: 'mdi:palette-swatch-outline',
    schema: [
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'accent_color', selector: { color_rgb: {} } },
          { name: 'ok_color', selector: { color_rgb: {} } },
          { name: 'warn_color', selector: { color_rgb: {} } },
          { name: 'bad_color', selector: { color_rgb: {} } },
          { name: 'track_color', selector: { color_rgb: {} } },
          { name: 'marker_color', selector: { color_rgb: {} } },
          { name: 'text_color', selector: { color_rgb: {} } },
          { name: 'secondary_text_color', selector: { color_rgb: {} } },
        ],
      },
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'warn_threshold', selector: { number: { min: 0, max: 100, step: 1, mode: 'box', unit_of_measurement: '%' } } },
          { name: 'bad_threshold', selector: { number: { min: 0, max: 100, step: 1, mode: 'box', unit_of_measurement: '%' } } },
        ],
      },
    ],
  },
  {
    type: 'expandable',
    name: '',
    flatten: true,
    title: 'Pop-up',
    icon: 'mdi:open-in-app',
    schema: [{ name: 'extra_entities', selector: { entity: { multiple: true } } }],
  },
];

class ClaudeNutzungKarteEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    else this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => CNK_LABELS[s.name] || s.name;
      this._form.computeHelper = (s) =>
        s.name.endsWith('_reset_entity')
          ? 'Zeitstempel-Sensor oder Restzeit in Minuten'
          : s.name === 'gradient_color'
          ? 'Nur bei Farbe des Verlaufs = Eigene Farbe'
          : s.name.endsWith('_color')
          ? 'leer = Standardfarbe'
          : s.name === 'warn_threshold'
          ? 'Ab diesem Wert wird der Balken orange'
          : s.name === 'bad_threshold'
          ? 'Ab diesem Wert wird der Balken rot'
          : s.name.endsWith('_window')
          ? 'L\u00e4nge des Limits: Session 5 h, Woche 168 h'
          : undefined;
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const v = e.detail.value, neu = { ...this._config };
        const namen = (l) => l.flatMap((x) => (x.schema ? namen(x.schema) : x.name ? [x.name] : []));
        namen(CNK_SCHEMA).forEach((k) => {
          const w = v[k];
          if (w === undefined || w === '' || JSON.stringify(w) === JSON.stringify(CNK_DEFAULTS[k])) delete neu[k];
          else neu[k] = w;
        });
        this._config = neu;
        cnkFire(this, 'config-changed', { config: this._config });
      });
      this.appendChild(this._form);
      /* Farben (einheitlich für alle HasOS-Karten) */
      this._farben = document.createElement('hasos-farben-editor');
      this._farben.addEventListener('farben-changed', (e) => {
        this._config = hfUebernehmen(this._config, e.detail.werte, CNK_FARBEN_OPT);
        cnkFire(this, 'config-changed', { config: this._config });
      });
      this.appendChild(this._farben);
    }
    this._form.hass = this._hass;
    this._form.data = { ...CNK_DEFAULTS, ...this._config };
    this._form.schema = CNK_SCHEMA;
    this._farben.optionen = CNK_FARBEN_OPT;
    this._farben.hass = this._hass;
    this._farben.config = this._config;
  }
}

/* ---------- Registrierung ---------- */

if (!customElements.get('claude-nutzung-karte')) {
  __hasosDefine('claude-nutzung-karte', ClaudeNutzungKarte);
}
if (!customElements.get('claude-nutzung-karte-editor')) {
  __hasosDefine('claude-nutzung-karte-editor', ClaudeNutzungKarteEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'claude-nutzung-karte')) {
  window.customCards.push({
    type: 'claude-nutzung-karte',
    name: 'Claude Nutzung',
    description: 'Session- und Wochen-Limit von Claude mit Prognose, Reset-Countdown und Verlauf im Pop-up.',
    preview: true,
  });
}

console.info(`%c CLAUDE-NUTZUNG-KARTE %c v${CNK_VERSION} `, 'background:#d97757;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px', 'background:#333;color:#fff;border-radius:0 3px 3px 0;padding:2px 4px');

  __hasosKarten.push("claude-nutzung-karte 1.5.0");
} catch (e) {
  console.error("HasOS: claude-nutzung-karte konnte nicht geladen werden", e);
}

/* ===== drucker-karte v1.7.0 ===== */
try {
/*
 * drucker-karte.js  –  custom:drucker-karte  v1.5.0
 *
 * Kachel:  Titelbild des aktuellen Drucks im Hintergrund, Fortschrittsbalken,
 *          verbleibende Zeit und Prozent.
 * Pop-up:  breites Fenster mit frei anordnenbaren Blöcken:
 *          Fortschritt, Live-Kamera, AMS (HT / Pro 2), Beleuchtung/Schalter,
 *          Temperaturen (mit einstellbarer Solltemperatur), Lüfter (mit Regler),
 *          Druckgeschwindigkeit, Sensoren, Steuerungs-Tasten.
 *
 * Installation:  /config/www/drucker-karte.js
 *                Ressource: /local/drucker-karte.js?v=1   (Typ: JavaScript-Modul)
 */

const DK_VERSION = "1.7.0";

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

const DK_TYPEN = {
  fortschritt: "Fortschritt",
  kamera: "Live-Kamera",
  ams: "AMS",
  licht: "Beleuchtung / Schalter",
  temperatur: "Temperaturen",
  luefter: "Lüfter / Regler",
  geschwindigkeit: "Druckgeschwindigkeit",
  sensoren: "Sensoren",
  tasten: "Steuerung (Tasten)",
  sonstiges: "Sonstiges (Schalter + Anzeigen)",
};

const DK_STATUS = {
  running: { text: "Druckt", farbe: "var(--dk-akzent)" },
  printing: { text: "Druckt", farbe: "var(--dk-akzent)" },
  prepare: { text: "Vorbereitung", farbe: "var(--dk-blau)" },
  slicing: { text: "Slicen", farbe: "var(--dk-blau)" },
  pause: { text: "Pausiert", farbe: "var(--dk-gelb)" },
  paused: { text: "Pausiert", farbe: "var(--dk-gelb)" },
  finish: { text: "Fertig", farbe: "var(--dk-gruen)" },
  finished: { text: "Fertig", farbe: "var(--dk-gruen)" },
  idle: { text: "Bereit", farbe: "var(--dk-grau)" },
  failed: { text: "Fehler", farbe: "var(--dk-rot)" },
  offline: { text: "Offline", farbe: "var(--dk-grau)" },
  unavailable: { text: "Nicht verfügbar", farbe: "var(--dk-grau)" },
  unknown: { text: "Unbekannt", farbe: "var(--dk-grau)" },
};
const DK_DRUCKT = ["running", "printing", "prepare", "slicing", "pause", "paused"];

const DK_TEMPO = {
  silent: { text: "Leise", icon: "mdi:speedometer-slow", info: "50 % – leise und schonend" },
  leise: { text: "Leise", icon: "mdi:speedometer-slow", info: "50 % – leise und schonend" },
  standard: { text: "Standard", icon: "mdi:speedometer-medium", info: "100 % – ausgewogen" },
  sport: { text: "Sport", icon: "mdi:speedometer", info: "124 % – schneller" },
  ludicrous: { text: "Turbo", icon: "mdi:rocket-launch", info: "166 % – maximale Geschwindigkeit" },
  wahnsinnig: { text: "Turbo", icon: "mdi:rocket-launch", info: "166 % – maximale Geschwindigkeit" },
};

/* Standard-Konfiguration – Entitätsnamen bitte im Editor an deine anpassen */
const DK_STANDARD = {
  type: "custom:drucker-karte",
  name: "H2D",
  icon: "mdi:printer-3d",
  fortschritt: "sensor.h2d_druckfortschritt",
  restzeit: "sensor.h2d_verbleibende_zeit",
  restzeit_text: "sensor.h2d_restzeit_text",
  status: "sensor.h2d_druckstatus",
  titelbild: "image.h2d_titelbild",
  datei: "sensor.h2d_aufgabenname",
  arbeitsschritt: "sensor.h2d_aktueller_arbeitsschritt",
  schicht: "sensor.h2d_aktuelle_schicht",
  schichten: "sensor.h2d_gesamtanzahl_der_schichten",
  titelbild_fuellen: false,
  popup_breite: 1300,
  kachel_hintergrund: "titelbild",
  kachel_farbe: "#1c1c1e",
  kachel_bild: "",
  popup_hintergrund: "standard",
  popup_farbe: "#1c1c1e",
  popup_bild: "",
  popup_abdunkeln: 55,
  block_hintergrund: "standard",
  block_farbe: "#2c2c2e",
  block_deckkraft: 100,
  akzent: "standard",
  akzent_farbe: "#ff8a3d",
  bloecke: [
    { typ: "fortschritt", titel: "Aktueller Druck", breite: 2, hoehe: 1 },
    { typ: "kamera", titel: "Live-Kamera", breite: 2, hoehe: 2, entity: "camera.h2d_kamera" },
    {
      typ: "temperatur", titel: "Temperaturen", breite: 1, hoehe: 1,
      eintraege: [
        { entity: "sensor.h2d_dusentemperatur_links", soll: "", name: "Düse links", icon: "mdi:printer-3d-nozzle", schritt: 5 },
        { entity: "sensor.h2d_dusentemperatur_rechts", soll: "", name: "Düse rechts", icon: "mdi:printer-3d-nozzle", schritt: 5 },
        { entity: "sensor.h2d_druckbetttemperatur", soll: "", name: "Druckbett", icon: "mdi:radiator", schritt: 5 },
        { entity: "sensor.h2d_druckraumtemperatur", soll: "", name: "Druckraum", icon: "mdi:thermometer", schritt: 1 },
      ],
    },
    {
      typ: "luefter", titel: "Lüfter", breite: 1, hoehe: 1,
      eintraege: [
        { entity: "fan.h2d_bauteillufter", name: "Bauteil" },
        { entity: "fan.h2d_hilfslufter", name: "Hilfslüfter" },
        { entity: "fan.h2d_druckraumlufter", name: "Druckraum" },
      ],
    },
    {
      typ: "ams", titel: "AMS 2 Pro 1", breite: 2, hoehe: 1,
      feuchte: "sensor.h2d_ams_1_luftfeuchtigkeit", temperatur: "sensor.h2d_ams_1_temperatur",
      eintraege: [
        { entity: "sensor.h2d_ams_1_slot_1" }, { entity: "sensor.h2d_ams_1_slot_2" },
        { entity: "sensor.h2d_ams_1_slot_3" }, { entity: "sensor.h2d_ams_1_slot_4" },
      ],
    },
    {
      typ: "ams", titel: "AMS 2 Pro 2", breite: 2, hoehe: 1,
      feuchte: "sensor.h2d_ams_2_luftfeuchtigkeit", temperatur: "sensor.h2d_ams_2_temperatur",
      eintraege: [
        { entity: "sensor.h2d_ams_2_slot_1" }, { entity: "sensor.h2d_ams_2_slot_2" },
        { entity: "sensor.h2d_ams_2_slot_3" }, { entity: "sensor.h2d_ams_2_slot_4" },
      ],
    },
    {
      typ: "ams", titel: "AMS HT 1", breite: 1, hoehe: 1,
      feuchte: "sensor.h2d_ams_ht_1_luftfeuchtigkeit", temperatur: "sensor.h2d_ams_ht_1_temperatur",
      eintraege: [{ entity: "sensor.h2d_ams_ht_1_slot_1" }],
    },
    {
      typ: "ams", titel: "AMS HT 2", breite: 1, hoehe: 1,
      feuchte: "sensor.h2d_ams_ht_2_luftfeuchtigkeit", temperatur: "sensor.h2d_ams_ht_2_temperatur",
      eintraege: [{ entity: "sensor.h2d_ams_ht_2_slot_1" }],
    },
    {
      typ: "licht", titel: "Beleuchtung", breite: 1, hoehe: 1,
      eintraege: [{ entity: "light.h2d_druckraumbeleuchtung", name: "Druckraum", icon: "mdi:lightbulb" }],
    },
    {
      typ: "geschwindigkeit", titel: "Geschwindigkeit", breite: 1, hoehe: 1,
      eintraege: [{ entity: "select.h2d_druckgeschwindigkeit" }],
    },
    {
      typ: "sonstiges", titel: "Sonstiges", breite: 1, hoehe: 1,
      eintraege: [
        { entity: "light.h2d_druckraumbeleuchtung", name: "Druckraum-LED", icon: "mdi:led-strip-variant", art: "schalter" },
        { entity: "sensor.h2d_linke_dusengrosse", name: "Düse links", icon: "mdi:printer-3d-nozzle", art: "anzeige" },
        { entity: "sensor.h2d_rechte_dusengrosse", name: "Düse rechts", icon: "mdi:printer-3d-nozzle", art: "anzeige" },
      ],
    },
  ],
};

/* ---------------- Hilfsfunktionen ---------------- */

const dkClone = (o) => JSON.parse(JSON.stringify(o ?? null));
const dkEsc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dkOk = (s) => !!s && !["unavailable", "unknown"].includes(s.state);
const dkNum = (s) => {
  if (!dkOk(s)) return null;
  const v = parseFloat(s.state);
  return isNaN(v) ? null : v;
};
const dkDom = (e) => String(e || "").split(".")[0];
const dkName = (hass, e, eigen) => eigen || hass?.states?.[e]?.attributes?.friendly_name || e || "";
const dkFmt = (hass, s) => {
  if (!s) return "—";
  if (hass?.formatEntityState) return hass.formatEntityState(s);
  const u = s.attributes?.unit_of_measurement;
  return s.state + (u ? " " + u : "");
};

function dkMinuten(s) {
  const v = dkNum(s);
  if (v === null) return null;
  const u = String(s.attributes?.unit_of_measurement || "min").toLowerCase();
  if (u === "h") return v * 60;
  if (u === "s") return v / 60;
  if (u === "d") return v * 1440;
  return v;
}

function dkDauer(min) {
  if (min === null || min === undefined) return "—";
  min = Math.max(0, Math.round(min));
  const t = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if (t) return `${t}d ${h}h`;
  if (h) return `${h}h ${m}min`;
  return `${m}min`;
}

function dkEnde(min) {
  if (!min || min <= 0) return "";
  const d = new Date(Date.now() + min * 60000);
  const z = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const heute = new Date();
  const tage = Math.round((new Date(d.toDateString()) - new Date(heute.toDateString())) / 86400000);
  if (tage === 0) return `Fertig um ${z} Uhr`;
  if (tage === 1) return `Fertig morgen ${z} Uhr`;
  return `Fertig ${d.toLocaleDateString("de-DE", { weekday: "short" })} ${z} Uhr`;
}

function dkFarbe(c) {
  if (!c) return "#666";
  c = String(c).trim().replace("#", "");
  if (/^[0-9a-f]{8}$/i.test(c)) {
    const a = parseInt(c.slice(6, 8), 16) / 255;
    return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${Math.max(a, 0.2)})`;
  }
  if (/^[0-9a-f]{6}$/i.test(c)) return "#" + c;
  return c;
}

function dkBild(hass, e) {
  const s = e && hass.states[e];
  if (!s) return "";
  if (dkDom(e) === "camera") return s.attributes?.access_token ? `/api/camera_proxy/${e}?token=${s.attributes.access_token}` : "";
  return s.attributes?.entity_picture || "";
}

function dkStatus(hass, c) {
  const s = hass.states[c.status];
  const p = dkNum(hass.states[c.fortschritt]);
  let key = String(s?.state || "").toLowerCase();
  if (!s) key = p !== null && p > 0 && p < 100 ? "running" : "idle";
  const info = DK_STATUS[key] || { text: dkFmt(hass, s), farbe: "var(--dk-akzent)" };
  return { ...info, key, druckt: DK_DRUCKT.includes(key) };
}

function dkDaten(hass, c) {
  const st = dkStatus(hass, c);
  let p = dkNum(hass.states[c.fortschritt]) ?? 0;
  if (st.key === "finish" || st.key === "finished") p = 100;
  p = Math.max(0, Math.min(100, Math.round(p)));
  const min = dkMinuten(hass.states[c.restzeit]);
  let zeit;
  if (st.key === "finish" || st.key === "finished") zeit = "Druck fertig";
  else if (!st.druckt) zeit = "Kein Druck aktiv";
  else if (dkOk(hass.states[c.restzeit_text])) zeit = hass.states[c.restzeit_text].state;
  else zeit = dkDauer(min);
  const ende = st.druckt ? dkEnde(min) : "";
  const sch = dkNum(hass.states[c.schicht]), ges = dkNum(hass.states[c.schichten]);
  const schicht = sch !== null && ges ? `Schicht ${Math.round(sch)} / ${Math.round(ges)}` : "";
  const ds = hass.states[c.datei];
  const datei = dkOk(ds) ? ds.state : "";
  const as = hass.states[c.arbeitsschritt];
  const schritt = dkOk(as) && st.druckt ? dkFmt(hass, as) : "";
  return { st, p, zeit, ende, schicht, datei, schritt, bild: dkBild(hass, c.titelbild) };
}


function dkHell(farbe) {
  const m = String(farbe || "").trim().match(/^#?([0-9a-f]{6})/i);
  if (!m) return false;
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}
/* Gemeinsame Farben (Blöcke + Akzent) als CSS-Variablen */
const dkFarbOk = (f) => /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([^;{}<>"']*\)|var\(--[\w-]+\)|[a-z]+)$/i.test(String(f || "").trim());
function dkFarbVars(c) {
  const v = {};
  const b = hfBlock(c);
  if (b) v["--dk-blockbg"] = b;
  const a = hfAkzent(c);
  if (a) {
    v["--dk-akzent"] = a.farbe;
    v["--dk-akzent2"] = `color-mix(in srgb, ${a.farbe} 78%, #000)`;
  }
  return v;
}
const dkBlockHell = hfBlockHell;
const DK_FARBEN_OPT = {
  standard: "titelbild",
  kachelExtra: [["titelbild", "Titelbild des Drucks"]],
  akzent: "#ff8a3d",
  akzentName: "Orange",
  akzentHilfe: "Färbt Fortschrittsbalken, „Druckt“-Status, aktive Geschwindigkeit, aktiven AMS-Slot und heizende Temperaturen auf Kachel und Pop-up.",
};
const dkUrl = (u) => String(u || "").replace(/['"()\\]/g, (c) => encodeURIComponent(c));

const dkAn = (s) => !!s && ["on", "open", "playing", "home"].includes(s.state);

const DK_ATTR = {
  type: "Typ", name: "Name", remain: "Restmenge", color: "Farbe",
  nozzle_temp_min: "Düsentemp. min", nozzle_temp_max: "Düsentemp. max",
  bed_temp: "Betttemperatur", k: "K-Faktor", k_value: "K-Faktor", n: "N-Faktor",
  tag_uid: "Tag-UID", tray_uuid: "Spulen-ID", filament_id: "Filament-ID",
  active: "Aktiv", in_use: "In Benutzung", empty: "Leer", remain_enabled: "Restmenge erfasst",
  drying_temp: "Trocknungstemp.", drying_time: "Trocknungszeit", tray_weight: "Spulengewicht",
  tray_diameter: "Durchmesser", cols: "Farben", manufacturer: "Hersteller",
};

function dkAttrWert(k, v) {
  if (typeof v === "boolean") return v ? "Ja" : "Nein";
  if (typeof v === "number" && /temp/.test(k)) return `${v} °C`;
  if (typeof v === "number" && k === "drying_time") return `${v} h`;
  if (typeof v === "number" && k === "tray_weight") return `${v} g`;
  if (typeof v === "number" && k === "tray_diameter") return `${v} mm`;
  return String(v);
}

function dkZeit(t) {
  if (!t || isNaN(t)) return "—";
  const d = new Date(t), heute = new Date();
  const z = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const tage = Math.round((new Date(heute.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (tage === 0) return z;
  if (tage === 1) return `gestern ${z}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${z}`;
}

function dkRund(v) {
  if (v === null || v === undefined || isNaN(v)) return "—";
  const a = Math.abs(v);
  return (a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toLocaleString("de-DE");
}

/* Rundanzeige für Temperaturen */
function dkGauge(ist, soll, skala, einheit) {
  const r = 84, cx = 100, cy = 100;
  const pt = (a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const bogen = (a0, a1) => {
    const [x0, y0] = pt(a0), [x1, y1] = pt(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const anteil = (v) => Math.max(0, Math.min(1, (v || 0) / (skala || 1)));
  const a0 = 135, a1 = 405;
  const ai = a0 + 270 * anteil(ist);
  const sp = soll > 0 ? pt(a0 + 270 * anteil(soll)) : null;
  return `<div class="gauge">
    <svg viewBox="0 0 200 200">
      <path d="${bogen(a0, a1)}" class="g-bg"/>
      ${ist > 0 ? `<path d="${bogen(a0, Math.max(a0 + 0.5, ai))}" class="g-wert"/>` : ""}
      ${sp ? `<circle cx="${sp[0].toFixed(2)}" cy="${sp[1].toFixed(2)}" r="7" class="g-soll"/>` : ""}
    </svg>
    <div class="g-mitte">
      <div class="g-ist">${ist !== null && ist !== undefined ? Math.round(ist) : "—"}<small>${dkEsc(einheit)}</small></div>
      ${soll !== null && soll !== undefined ? `<div class="g-sollt live-wert" data-vor="Soll ">Soll ${Math.round(soll)}<small>${dkEsc(einheit)}</small></div>` : ""}
    </div>
  </div>`;
}

/* Liniendiagramm aus Verlaufsdaten */
function dkGraphSvg(daten, stunden, o = {}) {
  const ende = Date.now(), start = ende - stunden * 3600000;
  const pts = daten.map((p) => ({ t: Math.max(p.t, start), v: parseFloat(p.s) })).filter((p) => !isNaN(p.v));
  if (!pts.length) return `<div class="d-lade">Keine Verlaufsdaten</div>`;
  pts.push({ t: ende, v: pts[pts.length - 1].v });
  const werte = pts.map((p) => p.v);
  const echtMin = Math.min(...werte), echtMax = Math.max(...werte);
  let min = echtMin, max = echtMax;
  if (o.min !== undefined) min = Math.min(min, o.min);
  if (max - min < 1) { max += 1; min -= 1; }
  const pad = (max - min) * 0.08;
  max += pad;
  min = o.min !== undefined ? Math.max(o.min, min - pad) : min - pad;
  const W = 600, H = 150;
  const x = (t) => (((t - start) / (ende - start)) * W).toFixed(1);
  const y = (v) => (H - ((v - min) / (max - min)) * H).toFixed(1);
  let linie = "";
  pts.forEach((p, k) => { linie += (k ? " L" : "M") + x(p.t) + " " + y(p.v); });
  const flaeche = `${linie} L${W} ${H} L${x(pts[0].t)} ${H} Z`;
  let summe = 0, dauer = 0;
  for (let k = 0; k < pts.length - 1; k++) { const dt = pts[k + 1].t - pts[k].t; summe += pts[k].v * dt; dauer += dt; }
  const mittel = dauer ? summe / dauer : pts[0].v;
  const id = "g" + Math.random().toString(36).slice(2, 8);
  const ein = o.einheit ? " " + dkEsc(o.einheit) : "";
  const zeitText = (t) => (stunden > 24 ? new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit" }) : new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }));
  return `<div class="graph-wrap">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="graph">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:${o.farbe};stop-opacity:.35"/><stop offset="1" style="stop-color:${o.farbe};stop-opacity:0"/>
      </linearGradient></defs>
      <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" class="g-linie"/>
      <path d="${flaeche}" fill="url(#${id})"/>
      <path d="${linie}" fill="none" style="stroke:${o.farbe}" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    </svg>
    <div class="g-achse-y"><span>${dkRund(max)}</span><span>${dkRund(min)}</span></div>
    <div class="g-achse-x"><span>${zeitText(start)}</span><span>${zeitText(start + (ende - start) / 2)}</span><span>jetzt</span></div>
    <div class="g-werte"><span>Min <b>${dkRund(echtMin)}${ein}</b></span><span>Ø <b>${dkRund(mittel)}${ein}</b></span><span>Max <b>${dkRund(echtMax)}${ein}</b></span></div>
  </div>`;
}

/* ---------------- Styles ---------------- */

const DK_CSS = `
:host {
  --dk-bg: var(--ha-card-background, var(--card-background-color, #1c1c1e));
  --dk-block: rgba(255,255,255,.045);
  --dk-blockbg: var(--dk-block);
  --dk-block2: rgba(255,255,255,.08);
  --dk-rand: rgba(255,255,255,.07);
  --dk-text: var(--primary-text-color, #fff);
  --dk-text2: var(--secondary-text-color, #9a9aa0);
  --dk-akzent: #ff8a3d;
  --dk-akzent2: #ff5f2e;
  --dk-gruen: #34c759;
  --dk-gelb: #ffcc00;
  --dk-rot: #ff453a;
  --dk-blau: #4fc3f7;
  --dk-grau: #8e8e93;
  --dk-radius: 24px;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

/* ---------- Kachel ---------- */
ha-card.kachel {
  position: relative; overflow: hidden; height: 100%; min-height: 170px;
  border-radius: var(--dk-radius); cursor: pointer; background: var(--dk-bg);
  border: 1px solid var(--dk-rand); color: #fff; transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.bg-blur, .bg-bild { position: absolute; inset: 0; background-repeat: no-repeat; pointer-events: none; }
.bg-blur { background-size: cover; background-position: center; filter: blur(22px) saturate(1.3); transform: scale(1.3); opacity: .55; }
.bg-bild { background-size: contain; background-position: right 8% center; opacity: .95; }
.fuellen .bg-bild { background-size: cover; background-position: center; }
.fuellen .bg-blur { display: none; }
.schatten { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,.05) 40%, rgba(0,0,0,.8) 100%); pointer-events: none; }
.kein-bild .schatten { background: none; } /* Verlauf kommt aus hfKachel() */
.kein-bild { color: var(--dk-text); }
.inhalt { position: relative; height: 100%; min-height: 170px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; text-shadow: 0 1px 3px rgba(0,0,0,.45); }
.kein-bild .inhalt { text-shadow: none; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgba(255,255,255,.14); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); color: var(--sf); --mdc-icon-size: 24px; }
.kopf-text { min-width: 0; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { font-size: 12.5px; opacity: .8; display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.punkt { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--sf); box-shadow: 0 0 8px var(--sf); }
.druckt .punkt { animation: dk-puls 1.6s ease-in-out infinite; }
.werte { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; }
.zeit { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 500; --mdc-icon-size: 18px; }
.prozent { font-size: 30px; font-weight: 700; line-height: 1; letter-spacing: -.02em; }
.prozent small { font-size: 15px; font-weight: 600; opacity: .7; margin-left: 1px; }
.balken { height: 10px; border-radius: 6px; background: rgba(255,255,255,.16); overflow: hidden; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.balken > div { position: relative; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--sf2, var(--dk-akzent2)), var(--sf)); transition: width .6s ease; overflow: hidden; }
.druckt .balken > div::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent); animation: dk-glanz 2.2s linear infinite; }
.fuss { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; opacity: .7; margin-top: 8px; white-space: nowrap; }
.fuss span { overflow: hidden; text-overflow: ellipsis; }

@keyframes dk-puls { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes dk-glanz { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes dk-dreh { to { transform: rotate(360deg); } }

/* ---------- Pop-up ---------- */
.overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; transition: opacity .2s ease; font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); }
.overlay.sichtbar { opacity: 1; }
.fenster { width: min(var(--pb, 1300px), 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--dk-bg); color: var(--dk-text); border: 1px solid var(--dk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; transform: translateY(18px) scale(.98); transition: transform .25s ease; }
.sichtbar .fenster { transform: none; }
.p-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 12px; }
.p-kopf .ikon { background: var(--dk-block2); }
.p-kopf .status { opacity: 1; color: var(--dk-text2); }
.p-kurz { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.pill { padding: 6px 12px; border-radius: 999px; background: var(--dk-block2); font-size: 13px; font-weight: 600; white-space: nowrap; display: flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.zu { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--dk-block2); display: grid; place-items: center; --mdc-icon-size: 20px; }
.p-body { overflow: auto; padding: 4px 18px 18px; }
.raster { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(150px, auto); grid-auto-flow: row dense; gap: 14px; }
.block { position: relative; min-width: 0; background: var(--dk-blockbg); color: var(--dk-text); border: 1px solid var(--dk-rand); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.w1 { grid-column: span 1; } .w2 { grid-column: span 2; } .w3 { grid-column: span 3; } .w4 { grid-column: span 4; }
.h2 { grid-row: span 2; } .h3 { grid-row: span 3; }
.b-titel { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--dk-text2); }
.b-titel .rechts { display: flex; gap: 10px; text-transform: none; letter-spacing: 0; font-weight: 500; --mdc-icon-size: 15px; }
.b-titel .rechts span { display: flex; align-items: center; gap: 3px; }
.fehlt { opacity: .45; }

/* Fortschritt-Block */
.fp { display: flex; gap: 16px; flex: 1; min-height: 0; }
.fp-bild { flex: none; width: 38%; max-width: 210px; aspect-ratio: 1; align-self: center; border-radius: 18px; background: var(--dk-block2) center / contain no-repeat; display: grid; place-items: center; color: var(--dk-text2); --mdc-icon-size: 40px; }
.fp-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 8px; }
.fp-datei { font-size: 15px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fp-zeile { display: flex; flex-wrap: wrap; gap: 6px; font-size: 12.5px; color: var(--dk-text2); align-items: center; }
.fp-zeile .pill { color: var(--sf); }
.fp-gross { display: flex; justify-content: space-between; align-items: flex-end; gap: 8px; }
.fp-gross .prozent { font-size: 38px; }
.fp-gross .zeit { font-size: 15px; }
.balken.gross { height: 12px; background: var(--dk-block2); }
.fp-meta { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--dk-text2); }

/* Kamera-Block */
.block.kamera { padding: 0; background: #000; }
.cam { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.cam > * { display: block; width: 100%; }
.cam > .cam-img { height: 100%; object-fit: cover; }
.cam > ha-camera-stream { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; --video-max-height: 100%; }
.cam-lade { color: var(--dk-text2); font-size: 13px; }
.cam > hui-picture-entity-card { --ha-card-border-radius: 0; --ha-card-border-width: 0; --ha-card-background: #000; }
.cam-titel { position: absolute; left: 12px; top: 12px; z-index: 1; padding: 5px 10px; border-radius: 999px; background: rgba(0,0,0,.5); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); color: #fff; font-size: 12px; font-weight: 600; display: flex; align-items: center; gap: 6px; }
.cam-titel::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: var(--dk-rot); animation: dk-puls 1.6s infinite; }
.cam-leer { position: absolute; inset: 0; display: grid; place-items: center; color: var(--dk-text2); --mdc-icon-size: 42px; }

/* AMS */
.spulen { flex: 1; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 8px; align-items: center; }
.spule { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 10px 4px; border-radius: 16px; border: 1px solid transparent; transition: background .2s; }
.spule.aktiv { background: color-mix(in srgb, var(--dk-akzent) 10%, transparent); border-color: color-mix(in srgb, var(--dk-akzent) 55%, transparent); }
.ring { width: 58px; height: 58px; border-radius: 50%; padding: 4px; background: conic-gradient(var(--c) calc(var(--r) * 1%), rgba(255,255,255,.08) 0); }
.scheibe { width: 100%; height: 100%; border-radius: 50%; background: var(--c); display: grid; place-items: center; box-shadow: inset 0 0 0 3px rgba(0,0,0,.25); }
.kern { width: 34%; height: 34%; border-radius: 50%; background: var(--dk-bg); box-shadow: inset 0 1px 3px rgba(0,0,0,.6); }
.spule.leer .ring { background: none; }
.spule.leer .scheibe { background: transparent; border: 2px dashed rgba(255,255,255,.22); box-shadow: none; }
.raster.bl-hell .spule.leer .scheibe { border-color: rgba(0,0,0,.25); }
.typ { font-size: 13px; font-weight: 600; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rest, .fname { font-size: 11.5px; color: var(--dk-text2); max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Listen allgemein */
.liste { display: flex; flex-direction: column; gap: 8px; overflow: auto; flex: 1; }
.zeile { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: var(--dk-block); min-height: 44px; }
.zeile > ha-icon { flex: none; color: var(--dk-text2); --mdc-icon-size: 20px; }
.z-name { flex: 1; min-width: 0; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.z-name small { display: block; font-size: 11.5px; color: var(--dk-text2); }
.z-wert { font-size: 15px; font-weight: 600; white-space: nowrap; }
.z-wert small { font-size: 11px; font-weight: 500; color: var(--dk-text2); margin-left: 1px; }

/* Temperatur */
.zeile.heizt > ha-icon { color: var(--dk-akzent); }
.knoepfe { display: flex; gap: 4px; }
.knoepfe button { width: 30px; height: 30px; border-radius: 10px; background: var(--dk-block2); font-size: 18px; line-height: 1; display: grid; place-items: center; }
.knoepfe button:active { background: var(--dk-akzent); color: #fff; }

/* Lüfter / Regler */
.l-icon { flex: none; width: 34px; height: 34px; border-radius: 11px; background: var(--dk-block2); display: grid; place-items: center; color: var(--dk-text2); --mdc-icon-size: 20px; }
.l-icon.an { background: rgba(79,195,247,.18); color: var(--dk-blau); }
.l-icon.an ha-icon.dreht { animation: dk-dreh linear infinite; }
.l-mitte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 6px; border-radius: 4px; outline: none; margin: 4px 0; background: linear-gradient(90deg, var(--dk-blau) var(--v), rgba(255,255,255,.12) var(--v)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); cursor: pointer; }
input[type=range]::-moz-range-thumb { width: 18px; height: 18px; border: 0; border-radius: 50%; background: #fff; cursor: pointer; }

/* Schalter */
.schalter-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; flex: 1; align-content: start; }
.schalter { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 16px; background: var(--dk-block); text-align: left; transition: background .2s; min-height: 62px; }
.schalter .s-ikon { flex: none; width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: var(--dk-block2); color: var(--dk-text2); --mdc-icon-size: 22px; transition: all .2s; }
.schalter.an { background: rgba(255,204,0,.1); }
.schalter.an .s-ikon { background: var(--dk-gelb); color: #1c1c1e; box-shadow: 0 0 18px rgba(255,204,0,.45); }
.schalter .z-name { font-weight: 500; }

/* Geschwindigkeit */
.chips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; flex: 1; align-content: center; }
.chip { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 6px; border-radius: 14px; background: var(--dk-block); font-size: 13px; font-weight: 500; --mdc-icon-size: 18px; transition: all .2s; }
.chip.an { background: var(--dk-akzent); color: #fff; box-shadow: 0 4px 16px color-mix(in srgb, var(--dk-akzent) 35%, transparent); }
.g-name { font-size: 12px; color: var(--dk-text2); }

/* Tasten */
.tasten { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; flex: 1; align-content: center; }
.taste { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 16px; background: var(--dk-block); font-size: 13px; font-weight: 500; --mdc-icon-size: 24px; }
.taste:active { background: var(--dk-block2); }
.taste.warn ha-icon { color: var(--dk-rot); }

/* Sonstiges */
.zeile.schaltbar { cursor: pointer; transition: background .2s; }
.zeile.schaltbar.an { background: rgba(255,204,0,.08); }
.zeile.schaltbar.an > ha-icon { color: var(--dk-gelb); }
.kipp { flex: none; position: relative; width: 44px; height: 26px; border-radius: 999px; background: rgba(255,255,255,.14); transition: background .2s; }
.kipp::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); transition: transform .2s; }
.an .kipp { background: var(--dk-gruen); }
.an .kipp::after { transform: translateX(18px); }

/* Eigene Hintergründe */
ha-card.kachel.hell { color: #1c1c1e; }
ha-card.kachel.hell .ikon { background: rgba(0,0,0,.08); }
ha-card.kachel.hell .balken { background: rgba(0,0,0,.12); }
ha-card.kachel.hell .status, ha-card.kachel.hell .fuss { opacity: .75; }
.fenster.mit-bild { background-size: cover; background-position: center; }
.fenster.mit-bild .block { background: rgba(20,20,22,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: rgba(255,255,255,.1); }
.fenster.mit-bild .block.kamera { background: #000; }
.fenster.mit-bild, .fenster.mit-bild .b-titel, .fenster.mit-bild .p-kopf .status { color: #fff; }
.fenster.mit-bild .b-titel { color: rgba(255,255,255,.75); }

/* Klickbare Elemente */
.klickbar, [data-detail] { cursor: pointer; }
.zeile[data-detail], .schalter[data-detail], .spule[data-detail], .spule[data-akt] { transition: background .15s, transform .15s; }
.zeile[data-detail]:hover, .schalter[data-detail]:hover { background: var(--dk-block2); }
.spule[data-detail]:hover, .spule[data-akt]:hover { background: var(--dk-block); }
.zeile[data-detail]:active, .schalter[data-detail]:active, .spule[data-detail]:active { transform: scale(.98); }
.b-titel.klickbar { margin: -4px -6px 0; padding: 4px 6px; border-radius: 10px; }
.b-titel.klickbar:hover { background: var(--dk-block); }
.block.t-fortschritt.klickbar:hover { border-color: rgba(255,255,255,.14); }
.schalter .s-ikon { border: 0; cursor: pointer; }
.kipp { border: 0; cursor: pointer; padding: 0; }
.g-name.klickbar { display: flex; align-items: center; gap: 2px; --mdc-icon-size: 16px; }
.cam-gross { position: absolute; right: 12px; top: 12px; z-index: 1; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: rgba(0,0,0,.5); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); color: #fff; --mdc-icon-size: 16px; opacity: .8; }
.block.kamera:hover .cam-gross { opacity: 1; }

/* Detail-Pop-up */
.detail { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.45); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); opacity: 0; transition: opacity .2s ease; }
.detail.sichtbar { opacity: 1; }
.d-box { width: min(480px, 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--dk-bg); color: var(--dk-text); border: 1px solid var(--dk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.6); overflow: hidden; transform: translateY(14px) scale(.97); transition: transform .25s ease; }
.d-box.mittel { width: min(760px, 100%); }
.d-box.breit { width: min(1200px, 100%); }
.sichtbar .d-box { transform: none; }
.d-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 10px; }
.d-kopf .ikon { background: var(--dk-block2); color: var(--sf); }
.d-kopf .status { opacity: 1; color: var(--dk-text2); }
.d-kopf .zu { margin-left: auto; }
.d-inhalt { overflow: auto; padding: 6px 18px 20px; display: flex; flex-direction: column; gap: 16px; }

.gauge { position: relative; width: 230px; max-width: 72%; aspect-ratio: 1; margin: 0 auto -18px; }
.gauge svg { width: 100%; height: 100%; display: block; }
.g-bg { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 14; stroke-linecap: round; }
.g-wert { fill: none; stroke: var(--sf); stroke-width: 14; stroke-linecap: round; filter: drop-shadow(0 0 6px var(--sf)); }
.g-soll { fill: #fff; stroke: var(--sf); stroke-width: 3; }
.g-mitte { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.g-ist { font-size: 48px; font-weight: 700; letter-spacing: -.02em; line-height: 1; }
.g-ist small, .d-wert small { font-size: 18px; font-weight: 600; opacity: .6; margin-left: 2px; }
.g-sollt { font-size: 13px; color: var(--dk-text2); }
.g-sollt small { font-size: 13px; margin-left: 2px; }

.d-regler { display: flex; align-items: center; gap: 12px; }
.d-regler input[type=range] { flex: 1; height: 10px; border-radius: 6px; background: linear-gradient(90deg, var(--sf) var(--v), rgba(255,255,255,.12) var(--v)); }
.d-regler input[type=range]::-webkit-slider-thumb { width: 24px; height: 24px; }
.d-regler input[type=range]::-moz-range-thumb { width: 24px; height: 24px; }
.d-knopf { flex: none; width: 46px; height: 46px; border-radius: 16px; background: var(--dk-block2); font-size: 24px; line-height: 1; display: grid; place-items: center; transition: background .15s; }
.d-knopf:active { background: var(--sf); color: #fff; }
.d-chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.d-chips:empty { display: none; }
.d-chips button { padding: 8px 14px; border-radius: 999px; background: var(--dk-block); border: 1px solid var(--dk-rand); font-size: 13px; font-weight: 500; transition: all .15s; }
.d-chips button.an { background: var(--sf); border-color: transparent; color: #fff; }

.d-gross { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 6px 0; }
.d-rund { width: 112px; height: 112px; border-radius: 50%; display: grid; place-items: center; background: var(--dk-block2); color: var(--dk-text2); --mdc-icon-size: 52px; transition: all .25s ease; }
.d-rund.klein { width: 76px; height: 76px; --mdc-icon-size: 36px; }
.d-rund.an { background: var(--sf); color: #fff; box-shadow: 0 0 40px color-mix(in srgb, var(--sf) 50%, transparent); }
.d-rund.gelb.an { color: #1c1c1e; }
.d-rund:active { transform: scale(.95); }
.d-rund ha-icon.dreht { animation: dk-dreh linear infinite; }
.d-wert { font-size: 40px; font-weight: 700; letter-spacing: -.02em; line-height: 1; text-align: center; }
.d-unter { font-size: 13px; color: var(--dk-text2); text-align: center; }
.d-unter:empty { display: none; }
.d-unter.links { text-align: left; }

.d-graph { background: var(--dk-blockbg); color: var(--dk-text); border: 1px solid var(--dk-rand); border-radius: 20px; padding: 12px 14px; }
.raster.bl-hell .block, .d-box.bl-hell .d-graph { --dk-text: #1c1c1e; --dk-text2: rgba(0,0,0,.58); --dk-block: rgba(0,0,0,.05); --dk-block2: rgba(0,0,0,.09); --dk-rand: rgba(0,0,0,.08); }
.d-graph-kopf { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--dk-text2); }
.bereich { display: flex; gap: 4px; text-transform: none; letter-spacing: 0; }
.bereich button { padding: 4px 9px; border-radius: 999px; font-size: 12px; background: var(--dk-block2); }
.bereich button.an { background: var(--sf); color: #fff; }
.graph-wrap { position: relative; padding-left: 38px; }
.graph { width: 100%; height: 150px; display: block; overflow: visible; }
.g-linie { stroke: rgba(255,255,255,.06); stroke-dasharray: 4 6; vector-effect: non-scaling-stroke; }
.g-achse-y { position: absolute; left: 0; top: 0; height: 150px; display: flex; flex-direction: column; justify-content: space-between; font-size: 11px; color: var(--dk-text2); }
.g-achse-x { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--dk-text2); }
.g-werte { display: flex; justify-content: space-around; gap: 8px; margin: 12px -38px 0 0; padding-top: 10px; border-top: 1px solid var(--dk-rand); font-size: 12px; color: var(--dk-text2); }
.g-werte b { color: var(--dk-text); font-weight: 600; margin-left: 3px; }
.d-lade { padding: 26px 0; text-align: center; color: var(--dk-text2); font-size: 13px; }

.zeitleiste { display: flex; flex-direction: column; }
.zl { display: flex; align-items: center; gap: 10px; padding: 8px 2px; border-bottom: 1px solid var(--dk-rand); font-size: 13.5px; }
.zl:last-child { border-bottom: 0; }
.zl-punkt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.2); }
.zl.jetzt .zl-punkt { background: var(--sf); box-shadow: 0 0 8px var(--sf); }
.zl-wert { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.zl.jetzt .zl-wert { font-weight: 600; }
.zl-zeit { font-size: 12px; color: var(--dk-text2); white-space: nowrap; }

.d-attr { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.d-attr > div { min-width: 0; padding: 10px 12px; border-radius: 14px; background: var(--dk-block); }
.d-attr span { display: block; font-size: 11.5px; color: var(--dk-text2); margin-bottom: 2px; }
.d-attr b { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.farbpunkt { flex: none; width: 14px; height: 14px; border-radius: 50%; background: var(--c); border: 1px solid rgba(255,255,255,.3); }

.d-spule { display: flex; align-items: center; justify-content: center; gap: 22px; padding: 4px 0; }
.spule.gross { padding: 10px; }
.spule.gross .ring { width: 132px; height: 132px; padding: 8px; }
.d-spule-info { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; min-width: 0; }
.d-spule-info .d-wert { text-align: left; }
.d-typ { font-size: 18px; font-weight: 600; }
.pill.akz { background: color-mix(in srgb, var(--dk-akzent) 15%, transparent); color: var(--dk-akzent); }
.d-slots { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 8px; }

.d-tempo { display: flex; flex-direction: column; gap: 8px; }
.d-tempo button { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 18px; background: var(--dk-block); text-align: left; --mdc-icon-size: 26px; transition: all .15s; }
.d-tempo button .z-name { font-size: 15px; font-weight: 600; }
.d-tempo button.an { background: var(--dk-akzent); color: #fff; box-shadow: 0 6px 20px color-mix(in srgb, var(--dk-akzent) 30%, transparent); }
.d-tempo button.an small { color: rgba(255,255,255,.85); }

.d-cam { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 20px; overflow: hidden; background: #000; display: flex; align-items: center; justify-content: center; }
.d-cam > * { width: 100%; }
.d-cam > .cam-img { height: 100%; object-fit: contain; }
.d-cam > ha-camera-stream { height: 100%; display: flex; align-items: center; --video-max-height: 100%; }
.d-fp-bild { width: 100%; aspect-ratio: 16 / 9; max-height: 340px; border-radius: 20px; background: var(--dk-block2) center / contain no-repeat; display: grid; place-items: center; color: var(--dk-text2); --mdc-icon-size: 56px; }
.mehr { align-self: center; display: flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 999px; background: var(--dk-block); font-size: 13px; color: var(--dk-text2); --mdc-icon-size: 16px; }
.mehr:hover { background: var(--dk-block2); color: var(--dk-text); }

/* Rückfrage */
.frage { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; background: rgba(0,0,0,.45); }
.frage-box { width: min(340px, 90vw); padding: 22px; border-radius: 24px; background: var(--dk-bg); border: 1px solid var(--dk-rand); box-shadow: 0 20px 60px rgba(0,0,0,.5); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; --mdc-icon-size: 40px; }
.frage-box ha-icon { color: var(--dk-rot); }
.frage-text { font-size: 15px; font-weight: 500; }
.frage-knoepfe { display: flex; gap: 10px; width: 100%; }
.frage-knoepfe button { flex: 1; padding: 11px; border-radius: 14px; background: var(--dk-block2); font-weight: 600; }
.frage-knoepfe button.rot { background: var(--dk-rot); color: #fff; }

/* Responsiv */
@media (max-width: 1000px) {
  .raster { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .w3, .w4 { grid-column: span 2; }
}
@media (max-width: 600px) {
  .overlay { padding: 0; align-items: flex-end; }
  .fenster { width: 100%; max-height: 94vh; max-height: 94dvh; border-radius: 28px 28px 0 0; }
  .raster { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto; }
  .w1, .w2, .w3, .w4 { grid-column: span 1; }
  .h2, .h3 { grid-row: span 1; }
  .block.kamera { aspect-ratio: 16 / 9; }
  .p-kurz .pill.zeit-pill { display: none; }
  .fp-gross .prozent { font-size: 32px; }
  .detail { padding: 0; align-items: flex-end; }
  .d-box, .d-box.mittel, .d-box.breit { width: 100%; max-height: 92vh; max-height: 92dvh; border-radius: 28px 28px 0 0; }
  .d-slots { grid-template-columns: repeat(min(var(--n), 2), minmax(0, 1fr)); }
  .d-spule { flex-direction: column; gap: 12px; }
  .d-spule-info { align-items: center; }
  .d-spule-info .d-wert, .d-unter.links { text-align: center; }
}
`;

/* ---------------- Karte ---------------- */

class DruckerKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("drucker-karte-editor");
  }
  static getStubConfig() {
    return dkClone(DK_STANDARD);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cams = {};
    this._sollTmp = {};
    this._busy = false;
    this._verlauf = {};
    this._laed = {};
  }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    this._config = hfNorm({ ...config, bloecke: Array.isArray(config.bloecke) ? config.bloecke : [] });
    this._kSig = null;
    this._popSig = null;
    this._cams = {};
    this._entitaeten = this._sammeln();
    this._kachelBauen();
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 6, rows: 3, min_columns: 3, min_rows: 2 };
  }

  disconnectedCallback() {
    this._schliessen(true);
  }

  /* Alle Entitäten, deren Änderung ein Neuzeichnen auslöst */
  _sammeln() {
    const c = this._config, l = new Set();
    ["fortschritt", "restzeit", "restzeit_text", "status", "titelbild", "datei", "arbeitsschritt", "schicht", "schichten"].forEach((k) => c[k] && l.add(c[k]));
    c.bloecke.forEach((b) => {
      if (b.entity && dkDom(b.entity) !== "camera") l.add(b.entity);
      if (b.feuchte) l.add(b.feuchte);
      if (b.temperatur) l.add(b.temperatur);
      (b.eintraege || []).forEach((e) => {
        if (e.entity) l.add(e.entity);
        if (e.soll) l.add(e.soll);
      });
    });
    return [...l];
  }

  _sig(liste) {
    const h = this._hass;
    return liste.map((e) => { const s = h.states[e]; return s ? s.state + "|" + s.last_updated : "-"; }).join(";");
  }

  _update() {
    if (!this._hass || !this._config) return;
    const kSig = this._sig(["fortschritt", "restzeit", "restzeit_text", "status", "titelbild", "schicht", "schichten", "arbeitsschritt"].map((k) => this._config[k]).filter(Boolean));
    const minute = Math.floor(Date.now() / 60000);
    if (kSig + minute !== this._kSig) {
      this._kSig = kSig + minute;
      this._kachelUpdate();
    }
    if (this._pop) this._popUpdate();
  }

  /* ---------- Kachel ---------- */

  _kachelBauen() {
    this.shadowRoot.innerHTML = `<style>${DK_CSS}</style><ha-card class="kachel"></ha-card>`;
    this.shadowRoot.querySelector("ha-card").addEventListener("click", () => this._oeffnen());
  }

  _kachelUpdate() {
    const card = this.shadowRoot.querySelector("ha-card");
    if (!card) return;
    const c = this._config, d = dkDaten(this._hass, c);
    const fertig = d.st.key === "finish" || d.st.key === "finished";
    const k = hfKachel(c, DK_FARBEN_OPT);
    const bildUrl = k.art === "titelbild" ? d.bild : "", fuellen = !!c.titelbild_fuellen, hell = k.hell;
    card.style.background = k.bg;
    card.className = `kachel ${bildUrl ? "" : "kein-bild"} ${hell ? "hell" : ""} ${d.st.druckt ? "druckt" : ""} ${fuellen ? "fuellen" : ""}`;
    const fv = dkFarbVars(c);
    ["--dk-akzent", "--dk-akzent2"].forEach((k) => (fv[k] ? card.style.setProperty(k, fv[k]) : card.style.removeProperty(k)));
    card.style.setProperty("--sf", d.st.farbe);
    card.style.setProperty("--sf2", fertig ? "#1f9e43" : d.st.key.startsWith("pause") ? "#d4a000" : "var(--dk-akzent2)");
    const bild = bildUrl ? `url('${dkUrl(bildUrl)}')` : "none";
    card.innerHTML = `
      ${bildUrl ? `<div class="bg-blur" style="background-image:${bild}"></div><div class="bg-bild" style="background-image:${bild}"></div>` : ""}
      <div class="schatten"></div>
      <div class="inhalt">
        <div class="kopf">
          <div class="ikon"><ha-icon icon="${dkEsc(c.icon || "mdi:printer-3d")}"></ha-icon></div>
          <div class="kopf-text">
            <div class="name">${dkEsc(c.name || "3D-Drucker")}</div>
            <div class="status"><span class="punkt"></span>${dkEsc(d.st.text)}${d.schritt ? " · " + dkEsc(d.schritt) : ""}</div>
          </div>
        </div>
        <div>
          <div class="werte">
            <div class="zeit"><ha-icon icon="${fertig ? "mdi:check-circle" : "mdi:timer-sand"}"></ha-icon>${dkEsc(d.zeit)}</div>
            <div class="prozent">${d.p}<small>%</small></div>
          </div>
          <div class="balken" style="margin-top:10px"><div style="width:${d.p}%"></div></div>
          ${d.ende || d.schicht ? `<div class="fuss"><span>${dkEsc(d.schicht)}</span><span>${dkEsc(d.ende)}</span></div>` : ""}
        </div>
      </div>`;
  }

  /* ---------- Pop-up ---------- */

  _oeffnen() {
    if (this._pop) return;
    const host = document.createElement("div");
    host.className = "drucker-karte-popup";
    const sr = host.attachShadow({ mode: "open" });
    const breite = parseInt(this._config.popup_breite) || 1300;
    const c = this._config, pop = hfPopup(c);
    let ovStil = Object.entries(dkFarbVars(c)).map(([k, v]) => `${k}:${v};`).join(""), fStil = `--pb:${breite}px;`, fKlasse = "";
    if (pop.farbe) {
      ovStil += `--dk-bg:${pop.farbe};`;
    } else if (pop.bild) {
      fStil += `background:${pop.bild};`;
      fKlasse = "mit-bild";
    }
    sr.innerHTML = `
      <style>${DK_CSS}</style>
      <div class="overlay" style="${ovStil}">
        <div class="fenster ${fKlasse}" style="${fStil}">
          <div class="p-kopf"></div>
          <div class="p-body"><div class="raster ${dkBlockHell(c) ? "bl-hell" : ""}"></div></div>
        </div>
        <div class="detail-host"></div>
        <div class="frage-host"></div>
      </div>`;
    document.body.appendChild(host);
    this._popHost = host;
    this._pop = sr;
    const ov = sr.querySelector(".overlay");
    ov.addEventListener("click", (e) => { if (e.target === ov) this._schliessen(); });
    sr.addEventListener("click", (e) => this._klick(e));
    sr.addEventListener("change", (e) => this._aenderung(e));
    sr.addEventListener("input", (e) => {
      if (e.target.matches("input[type=range]")) {
        const v = e.target.value, max = parseFloat(e.target.max) || 100, min = parseFloat(e.target.min) || 0;
        e.target.style.setProperty("--v", ((v - min) / (max - min)) * 100 + "%");
        const box = e.target.closest(".zeile") || e.target.closest(".d-inhalt");
        const w = box?.querySelector(".z-wert, .live-wert");
        if (w) w.innerHTML = `${w.dataset.vor || ""}${v}<small>${dkEsc(e.target.dataset.einheit || "")}</small>`;
      }
    });
    sr.addEventListener("pointerdown", (e) => { if (e.target.matches("input[type=range]")) this._busy = true; });
    this._los = () => { if (this._busy) { this._busy = false; setTimeout(() => this._popUpdate(true), 400); } };
    window.addEventListener("pointerup", this._los);
    this._esc = (e) => {
      if (e.key !== "Escape") return;
      if (this._frageFn) return this._frageZu();
      if (this._detail) return this._detailZu();
      this._schliessen();
    };
    document.addEventListener("keydown", this._esc);
    this._popSig = null;
    this._rasterKey = null;
    this._popUpdate(true);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("sichtbar")));
  }

  _schliessen(sofort) {
    if (!this._pop) return;
    const host = this._popHost;
    this._pop = null;
    this._popHost = null;
    this._cams = {};
    this._rasterKey = null;
    this._detail = null;
    this._dCam = null;
    window.removeEventListener("pointerup", this._los);
    document.removeEventListener("keydown", this._esc);
    const ov = host.shadowRoot.querySelector(".overlay");
    if (sofort || !ov) return host.remove();
    ov.classList.remove("sichtbar");
    setTimeout(() => host.remove(), 220);
  }

  _popUpdate(erzwingen) {
    if (!this._pop || !this._hass) return;
    Object.entries(this._cams).forEach(([key, el]) => {
      if (el.tagName === "IMG") return;
      el.hass = this._hass;
      if (el.tagName === "HA-CAMERA-STREAM") {
        const s = this._hass.states[key.split("|")[1]];
        if (s && s.last_updated !== el._dkStand) { el._dkStand = s.last_updated; el.stateObj = s; }
      }
    });
    if (this._rasterKey) this._pop.querySelectorAll(".cam[data-i]").forEach((ziel) => {
      const el = ziel.firstElementChild;
      if (el && el.tagName === "IMG") this._kamera(+ziel.dataset.i, ziel);
    });
    if (this._dCam && this._dCam.tagName !== "IMG") this._dCam.hass = this._hass;
    if (this._busy) return;
    const sig = this._sig(this._entitaeten) + Math.floor(Date.now() / 60000);
    if (!erzwingen && sig === this._popSig) return;
    this._popSig = sig;

    const c = this._config, h = this._hass, d = dkDaten(h, c);
    const kopf = this._pop.querySelector(".p-kopf");
    kopf.style.setProperty("--sf", d.st.farbe);
    kopf.className = `p-kopf ${d.st.druckt ? "druckt" : ""}`;
    kopf.innerHTML = `
      <div class="ikon"><ha-icon icon="${dkEsc(c.icon || "mdi:printer-3d")}"></ha-icon></div>
      <div class="kopf-text">
        <div class="name">${dkEsc(c.name || "3D-Drucker")}</div>
        <div class="status"><span class="punkt"></span>${dkEsc(d.st.text)}${d.schritt ? " · " + dkEsc(d.schritt) : ""}</div>
      </div>
      <div class="p-kurz">
        ${d.st.druckt ? `<span class="pill zeit-pill"><ha-icon icon="mdi:timer-sand"></ha-icon>${dkEsc(d.zeit)}</span><span class="pill">${d.p}%</span>` : ""}
      </div>
      <button class="zu" data-akt="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;

    const raster = this._pop.querySelector(".raster");
    const aufbau = JSON.stringify(c.bloecke.map((b) => [b.typ, b.entity, b.modus, b.breite, b.hoehe, b.titel, !!(b.entity && h.states[b.entity])]));
    if (this._rasterKey !== aufbau || raster.children.length !== c.bloecke.length) {
      /* Kompletter Aufbau – nur beim Öffnen oder wenn sich die Anordnung ändert */
      this._rasterKey = aufbau;
      raster.innerHTML = c.bloecke.map((b, i) => this._block(b, i, d)).join("");
      raster.querySelectorAll(".cam[data-i]").forEach((ziel) => this._kamera(+ziel.dataset.i, ziel));
    } else {
      /* Nur die Werte-Blöcke erneuern – die Kamera bleibt unangetastet und läuft weiter */
      c.bloecke.forEach((b, i) => {
        if (b.typ === "kamera") return;
        const t = document.createElement("template");
        t.innerHTML = this._block(b, i, d).trim();
        const neu = t.content.firstElementChild;
        if (neu) raster.children[i].replaceWith(neu);
      });
    }
    if (this._detail && this._detail.art !== "kamera") this._detailRender();
  }

  _block(b, i, d) {
    const breite = Math.min(4, Math.max(1, parseInt(b.breite) || 1));
    const hoehe = Math.min(3, Math.max(1, parseInt(b.hoehe) || 1));
    const kl = `block w${breite} h${hoehe} t-${b.typ}`;
    const titel = (rechts = "") => (b.titel ? `<div class="b-titel"><span>${dkEsc(b.titel)}</span>${rechts}</div>` : "");
    const f = this[`_b_${b.typ}`];
    if (b.typ === "kamera") return this._b_kamera(b, i, kl);
    if (!f) return `<div class="${kl}">${titel()}<div class="fehlt">Unbekannter Typ: ${dkEsc(b.typ)}</div></div>`;
    return f.call(this, b, i, kl, titel, d);
  }

  _b_fortschritt(b, i, kl, titel, d) {
    return `<div class="${kl} klickbar" data-detail="fortschritt|${i}" style="--sf:${d.st.farbe}">${titel()}
      <div class="fp ${d.st.druckt ? "druckt" : ""}">
        <div class="fp-bild" style="${d.bild ? `background-image:url('${d.bild}')` : ""}">${d.bild ? "" : `<ha-icon icon="mdi:cube-outline"></ha-icon>`}</div>
        <div class="fp-info">
          <div class="fp-datei">${dkEsc(d.datei || (d.st.druckt ? "Aktueller Druck" : "Kein Druck aktiv"))}</div>
          <div class="fp-zeile"><span class="pill">${dkEsc(d.st.text)}</span>${d.schritt ? `<span>${dkEsc(d.schritt)}</span>` : ""}</div>
          <div class="fp-gross">
            <div class="prozent">${d.p}<small>%</small></div>
            <div class="zeit"><ha-icon icon="mdi:timer-sand"></ha-icon>${dkEsc(d.zeit)}</div>
          </div>
          <div class="balken gross"><div style="width:${d.p}%"></div></div>
          <div class="fp-meta"><span>${dkEsc(d.schicht)}</span><span>${dkEsc(d.ende)}</span></div>
        </div>
      </div></div>`;
  }

  _b_kamera(b, i, kl) {
    const da = b.entity && this._hass.states[b.entity];
    return `<div class="${kl} kamera klickbar" data-detail="kamera|${i}">
      ${b.titel ? `<div class="cam-titel">${dkEsc(b.titel)}</div>` : ""}
      <div class="cam-gross"><ha-icon icon="mdi:arrow-expand"></ha-icon></div>
      ${da ? `<div class="cam" data-i="${i}"><div class="cam-lade">Verbinde …</div></div>` : `<div class="cam-leer"><ha-icon icon="mdi:cctv-off"></ha-icon></div>`}
    </div>`;
  }

  async _kamera(i, ziel) {
    const b = this._config.bloecke[i];
    const ent = b?.entity;
    if (!ent) return;
    const modus = b.modus || "live";
    const key = `${i}|${ent}|${modus}`;
    let el = this._cams[key];
    if (!el) {
      if (modus === "stream" || dkDom(ent) !== "camera") {
        el = document.createElement("img");
        el.alt = "";
        el.className = "cam-img";
      } else if (modus === "live" && (await this._playerLaden())) {
        /* Genau der Player, den Home Assistant im Kamera-Dialog benutzt */
        el = document.createElement("ha-camera-stream");
        el.className = "cam-live";
        el.muted = true;
        el.controls = false;
        el.allowExoplayer = true;
        el.setAttribute("muted", "");
        el.stateObj = this._hass.states[ent];
        el._dkStand = this._hass.states[ent]?.last_updated;
      } else {
        try {
          const helfer = await window.loadCardHelpers();
          el = helfer.createCardElement({
            type: "picture-entity",
            entity: ent,
            camera_view: modus === "bild" ? "auto" : "live",
            show_name: false,
            show_state: false,
            fit_mode: "cover",
            tap_action: { action: "none" },
            hold_action: { action: "none" },
          });
        } catch (e) {
          el = document.createElement("img");
          el.className = "cam-img";
        }
      }
      this._cams[key] = el;
    }
    if (el.tagName === "IMG") {
      const s = this._hass.states[ent];
      const src = dkDom(ent) === "camera" ? `/api/camera_proxy_stream/${ent}?token=${s?.attributes?.access_token}` : s?.attributes?.entity_picture;
      if (src && el.getAttribute("src") !== src) el.src = src;
    } else {
      el.hass = this._hass;
    }
    if (ziel.isConnected && el.parentNode !== ziel) {
      ziel.innerHTML = "";
      ziel.appendChild(el);
    }
  }

  /* Lädt den HA-Kameraplayer (ha-camera-stream), falls er noch nicht geladen ist */
  async _playerLaden() {
    if (customElements.get("ha-camera-stream")) return true;
    try {
      const helfer = await window.loadCardHelpers();
      helfer.createCardElement({ type: "picture-entity", entity: "camera.dummy", camera_view: "live" });
      await customElements.whenDefined("hui-picture-entity-card");
      const karte = document.createElement("hui-picture-entity-card");
      karte.style.display = "none";
      document.body.appendChild(karte);
      setTimeout(() => karte.remove(), 4000);
      await Promise.race([customElements.whenDefined("ha-camera-stream"), new Promise((r) => setTimeout(r, 4000))]);
    } catch (e) { /* ignorieren */ }
    return !!customElements.get("ha-camera-stream");
  }

  /* ---------- Block-Bausteine ---------- */

  _eintrag(D) {
    return this._config.bloecke[D.i]?.eintraege?.[D.j];
  }

  _spuleDaten(e) {
    const s = this._hass.states[e.entity];
    const a = s?.attributes || {};
    const leer = !s || a.empty === true || ["empty", "leer", "unavailable", "unknown"].includes(String(s.state).toLowerCase());
    const aktiv = a.active === true || a.in_use === true;
    const rest = parseFloat(a.remain);
    const restOk = !isNaN(rest) && rest >= 0;
    return {
      s, a, leer, aktiv, rest, restOk,
      farbe: dkFarbe(a.color),
      typ: a.type || (leer ? "Leer" : "—"),
      name: e.name || a.name || (dkOk(s) ? s.state : ""),
    };
  }

  _spuleHtml(e, attr = "") {
    const d = this._spuleDaten(e);
    return `<div class="spule ${d.leer ? "leer" : ""} ${d.aktiv ? "aktiv" : ""}" ${attr} style="--c:${d.farbe};--r:${d.restOk ? d.rest : 100}">
        <div class="ring"><div class="scheibe"><div class="kern"></div></div></div>
        <div class="typ">${dkEsc(d.leer ? "Leer" : d.typ)}</div>
        <div class="rest">${d.leer ? "&nbsp;" : d.restOk ? Math.round(d.rest) + " %" : "—"}</div>
        ${!d.leer && d.name ? `<div class="fname" title="${dkEsc(d.name)}">${dkEsc(d.name)}</div>` : ""}
      </div>`;
  }

  _amsKopf(b) {
    const h = this._hass, fe = h.states[b.feuchte], te = h.states[b.temperatur];
    return `<div class="rechts">
      ${fe ? `<span><ha-icon icon="mdi:water-percent"></ha-icon>${dkEsc(dkFmt(h, fe))}</span>` : ""}
      ${te ? `<span><ha-icon icon="mdi:thermometer"></ha-icon>${dkEsc(dkFmt(h, te))}</span>` : ""}
    </div>`;
  }

  _b_ams(b, i, kl) {
    const liste = (b.eintraege || []).map((e, j) => [e, j]).filter(([e]) => e.entity);
    const html = liste.map(([e, j]) => this._spuleHtml(e, `data-detail="spule|${i}|${j}"`)).join("");
    return `<div class="${kl}">
      <div class="b-titel klickbar" data-detail="ams|${i}"><span>${dkEsc(b.titel || "AMS")}</span>${this._amsKopf(b)}</div>
      <div class="spulen" style="--n:${Math.max(1, liste.length)}">${html}</div></div>`;
  }

  _b_licht(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      const an = dkAn(s);
      const icon = e.icon || s?.attributes?.icon || (dkDom(e.entity) === "light" ? "mdi:lightbulb" : "mdi:power");
      return `<div class="schalter ${an ? "an" : ""} ${s ? "" : "fehlt"}" data-detail="schalter|${i}|${j}">
        <button class="s-ikon" data-akt="toggle" data-ent="${dkEsc(e.entity)}"><ha-icon icon="${dkEsc(icon)}"></ha-icon></button>
        <div class="z-name">${dkEsc(dkName(h, e.entity, e.name))}<small>${s ? (an ? "An" : "Aus") : "nicht gefunden"}</small></div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="schalter-liste">${html}</div></div>`;
  }

  _sollWert(e) {
    const s = this._hass.states[e.soll];
    if (!s) return null;
    const tmp = this._sollTmp[e.soll];
    if (tmp && Date.now() - tmp.t < 5000) return tmp.v;
    const v = dkDom(e.soll) === "climate" ? parseFloat(s.attributes.temperature) : parseFloat(s.state);
    return isNaN(v) ? null : v;
  }

  _sollGrenzen(e) {
    const s = e?.soll && this._hass.states[e.soll];
    if (!s) return null;
    const dom = dkDom(e.soll);
    const min = e.min !== undefined && e.min !== "" ? +e.min : dom === "climate" ? s.attributes.min_temp ?? 0 : s.attributes.min ?? 0;
    const max = e.max !== undefined && e.max !== "" ? +e.max : dom === "climate" ? s.attributes.max_temp ?? 300 : s.attributes.max ?? 300;
    return { min, max, schritt: parseFloat(e.schritt) || 5 };
  }

  _istWert(e) {
    const h = this._hass;
    let ist = dkNum(h.states[e.entity]);
    if (ist === null && e.soll && dkDom(e.soll) === "climate") {
      const v = parseFloat(h.states[e.soll]?.attributes?.current_temperature);
      ist = isNaN(v) ? null : v;
    }
    return ist;
  }

  _b_temperatur(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity && !e.soll) return "";
      const s = h.states[e.entity];
      const ist = this._istWert(e);
      const einheit = s?.attributes?.unit_of_measurement || "°C";
      const soll = e.soll ? this._sollWert(e) : null;
      const heizt = soll !== null && ist !== null && soll > 0 && ist < soll - 3;
      return `<div class="zeile ${heizt ? "heizt" : ""} ${s || e.soll ? "" : "fehlt"}" data-detail="temp|${i}|${j}">
        <ha-icon icon="${dkEsc(e.icon || "mdi:thermometer")}"></ha-icon>
        <div class="z-name">${dkEsc(dkName(h, e.entity || e.soll, e.name))}${soll !== null ? `<small>Soll ${Math.round(soll)} ${dkEsc(einheit)}</small>` : ""}</div>
        <div class="z-wert">${ist !== null ? Math.round(ist) : "—"}<small>${dkEsc(einheit)}</small></div>
        ${e.soll && h.states[e.soll] ? `<div class="knoepfe">
          <button data-akt="temp" data-i="${i}" data-j="${j}" data-d="-1">−</button>
          <button data-akt="temp" data-i="${i}" data-j="${j}" data-d="1">+</button>
        </div>` : ""}
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${html}</div></div>`;
  }

  /* Werte für Lüfter / Regler (fan, number, light, sensor) */
  _regler(e) {
    const s = this._hass.states[e.entity];
    if (!s) return null;
    const dom = dkDom(e.entity);
    let wert = null, min = 0, max = 100, schritt = parseFloat(e.schritt) || 10, einheit = "%", regelbar = false, an = false;
    if (dom === "fan") {
      an = s.state === "on";
      wert = an ? Math.round(s.attributes.percentage ?? 100) : 0;
      schritt = parseFloat(e.schritt) || s.attributes.percentage_step || 10;
      regelbar = true;
    } else if (dom === "number" || dom === "input_number") {
      wert = parseFloat(s.state);
      min = s.attributes.min ?? 0;
      max = s.attributes.max ?? 100;
      schritt = parseFloat(e.schritt) || s.attributes.step || 1;
      einheit = s.attributes.unit_of_measurement || "";
      an = wert > min;
      regelbar = true;
    } else if (dom === "light") {
      an = s.state === "on";
      wert = an ? Math.round(((s.attributes.brightness ?? 255) / 255) * 100) : 0;
      regelbar = true;
    } else {
      wert = dkNum(s);
      an = (wert ?? 0) > 0 || s.state === "on";
      einheit = s.attributes.unit_of_measurement || "";
    }
    if (wert === null || isNaN(wert)) wert = 0;
    const anteil = max > min ? ((wert - min) / (max - min)) * 100 : 0;
    const icon = e.icon || (dom === "number" || dom === "input_number" ? "mdi:tune-variant" : "mdi:fan");
    return {
      s, dom, wert, min, max, schritt, einheit, regelbar, an, anteil, icon,
      dauer: Math.max(0.35, 2.2 - (anteil / 100) * 1.8).toFixed(2),
      drehen: icon.includes("fan") && an,
      schaltbar: ["fan", "light", "switch", "input_boolean"].includes(dom),
    };
  }

  _b_luefter(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const name = dkEsc(dkName(h, e.entity, e.name));
      const r = this._regler(e);
      if (!r) return `<div class="zeile fehlt"><ha-icon icon="mdi:fan-off"></ha-icon><div class="z-name">${name}<small>nicht gefunden</small></div></div>`;
      return `<div class="zeile" data-detail="luefter|${i}|${j}">
        <button class="l-icon ${r.an ? "an" : ""}" ${r.schaltbar ? `data-akt="toggle" data-ent="${dkEsc(e.entity)}"` : ""}>
          <ha-icon icon="${dkEsc(r.icon)}" class="${r.drehen ? "dreht" : ""}" style="animation-duration:${r.dauer}s"></ha-icon>
        </button>
        <div class="l-mitte">
          <div class="z-name">${name}</div>
          ${r.regelbar ? `<input type="range" data-akt="regler" data-ent="${dkEsc(e.entity)}" data-einheit="${dkEsc(r.einheit)}" min="${r.min}" max="${r.max}" step="${r.schritt}" value="${r.wert}" style="--v:${r.anteil}%">` : ""}
        </div>
        <div class="z-wert">${r.regelbar ? `${Math.round(r.wert)}<small>${dkEsc(r.einheit)}</small>` : dkEsc(dkFmt(h, r.s))}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${html}</div></div>`;
  }

  _b_geschwindigkeit(b, i, kl, titel) {
    const h = this._hass;
    const n = (b.eintraege || []).filter((x) => x.entity).length;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      if (!s) return `<div class="fehlt">${dkEsc(e.entity)} nicht gefunden</div>`;
      const opts = s.attributes.options || [];
      return `<div class="g-name klickbar" data-detail="tempo|${i}|${j}">${dkEsc(n > 1 || e.name ? dkName(h, e.entity, e.name) : "Aktuell: " + (DK_TEMPO[String(s.state).toLowerCase()]?.text || s.state))}<ha-icon icon="mdi:chevron-right"></ha-icon></div>
        <div class="chips">${opts.map((o) => {
          const t = DK_TEMPO[String(o).toLowerCase()] || { text: o, icon: "mdi:speedometer" };
          return `<button class="chip ${o === s.state ? "an" : ""}" data-akt="option" data-ent="${dkEsc(e.entity)}" data-opt="${dkEsc(o)}">
            <ha-icon icon="${t.icon}"></ha-icon>${dkEsc(t.text)}</button>`;
        }).join("")}</div>`;
    }).join("");
    return `<div class="${kl}">${titel()}${html}</div>`;
  }

  _b_sensoren(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      return `<div class="zeile ${s ? "" : "fehlt"}" data-detail="sensor|${i}|${j}">
        <ha-icon icon="${dkEsc(e.icon || s?.attributes?.icon || "mdi:information-outline")}"></ha-icon>
        <div class="z-name">${dkEsc(dkName(h, e.entity, e.name))}</div>
        <div class="z-wert">${dkEsc(s ? dkFmt(h, s) : "—")}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${html}</div></div>`;
  }

  _b_tasten(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      return `<button class="taste ${e.bestaetigen ? "warn" : ""} ${s ? "" : "fehlt"}" data-akt="taste" data-i="${i}" data-j="${j}">
        <ha-icon icon="${dkEsc(e.icon || s?.attributes?.icon || "mdi:gesture-tap-button")}"></ha-icon>${dkEsc(dkName(h, e.entity, e.name))}
      </button>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="tasten">${html}</div></div>`;
  }

  _sonstArt(e) {
    const schaltbar = ["light", "switch", "input_boolean", "fan", "siren", "automation"];
    return e.art && e.art !== "auto" ? e.art : schaltbar.includes(dkDom(e.entity)) ? "schalter" : "anzeige";
  }

  _b_sonstiges(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      const dom = dkDom(e.entity);
      const art = this._sonstArt(e);
      const name = dkEsc(dkName(h, e.entity, e.name));
      if (!s) return `<div class="zeile fehlt"><ha-icon icon="${dkEsc(e.icon || "mdi:help-circle-outline")}"></ha-icon><div class="z-name">${name}<small>nicht gefunden</small></div></div>`;
      const icon = dkEsc(e.icon || s.attributes.icon || (dom === "light" ? "mdi:lightbulb" : art === "schalter" ? "mdi:power" : "mdi:information-outline"));
      if (art === "schalter") {
        const an = dkAn(s);
        return `<div class="zeile schaltbar ${an ? "an" : ""}" data-detail="schalter|${i}|${j}">
          <ha-icon icon="${icon}"></ha-icon>
          <div class="z-name">${name}<small>${an ? "An" : "Aus"}</small></div>
          <button class="kipp" data-akt="toggle" data-ent="${dkEsc(e.entity)}" title="Schalten"></button>
        </div>`;
      }
      return `<div class="zeile" data-detail="sensor|${i}|${j}">
        <ha-icon icon="${icon}"></ha-icon>
        <div class="z-name">${name}</div>
        <div class="z-wert">${dkEsc(dkFmt(h, s))}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${html}</div></div>`;
  }

  /* ---------- Detail-Pop-ups ---------- */

  _detailOeffnen(art, i, j) {
    if (art !== "kamera") this._dCam = null;
    this._detail = { art, i, j, h: this._detail?.h || 6, neu: !this._detail };
    this._detailRender();
  }

  _detailZu() {
    const host = this._pop?.querySelector(".detail-host");
    this._detail = null;
    this._dCam = null;
    if (!host) return;
    const d = host.querySelector(".detail");
    if (!d) return;
    d.classList.remove("sichtbar");
    setTimeout(() => { if (!this._detail) host.innerHTML = ""; }, 200);
  }

  _detailRender() {
    const host = this._pop?.querySelector(".detail-host");
    const D = this._detail;
    if (!host || !D) return;
    const f = this[`_d_${D.art}`];
    const r = f ? f.call(this, D) : null;
    if (!r) return this._detailZu();
    const neu = D.neu;
    D.neu = false;
    const scroll = host.querySelector(".d-inhalt")?.scrollTop || 0;
    host.innerHTML = `
      <div class="detail ${neu ? "" : "sichtbar"}">
        <div class="d-box ${r.breit || ""} ${r.klasse || ""} ${dkBlockHell(this._config) ? "bl-hell" : ""}" style="--sf:${r.farbe || "var(--dk-akzent)"}">
          <div class="d-kopf">
            <div class="ikon"><ha-icon icon="${dkEsc(r.icon)}"></ha-icon></div>
            <div class="kopf-text"><div class="name">${dkEsc(r.titel)}</div><div class="status">${r.unter || ""}</div></div>
            <button class="zu" data-akt="dzu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
          <div class="d-inhalt">${r.html}</div>
        </div>
      </div>`;
    if (neu) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelector(".detail")?.classList.add("sichtbar")));
    const inh = host.querySelector(".d-inhalt");
    if (inh) inh.scrollTop = scroll;
    if (r.danach) r.danach(host);
  }

  _mehrKnopf(ent) {
    return ent && this._hass.states[ent]
      ? `<button class="mehr" data-akt="mehr" data-ent="${dkEsc(ent)}"><ha-icon icon="mdi:open-in-new"></ha-icon>In Home Assistant öffnen</button>`
      : "";
  }

  _attrListe(attrs, extra = []) {
    const weg = new Set(["friendly_name", "icon", "entity_picture", "attribution", "device_class", "unit_of_measurement", "state_class", "supported_features", "access_token", "options"]);
    const zeilen = [...extra];
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (weg.has(k) || v === null || v === "" || typeof v === "object") return;
      zeilen.push([DK_ATTR[k] || k.replace(/_/g, " "), dkEsc(dkAttrWert(k, v))]);
    });
    if (!zeilen.length) return "";
    return `<div class="d-attr">${zeilen.map(([k, v]) => `<div><span>${dkEsc(k)}</span><b>${v}</b></div>`).join("")}</div>`;
  }

  /* Verlauf (Graph oder Zeitleiste) */
  _graph(ent, o = {}) {
    if (!ent || !this._hass.states[ent]) return "";
    const std = this._detail?.h || 6;
    const key = ent + "|" + std;
    const c = this._verlauf[key];
    if (!c || Date.now() - c.t > 60000) this._verlaufLaden(ent, std);
    const bereiche = [1, 6, 24, 72].map((x) => `<button class="${x === std ? "an" : ""}" data-akt="dbereich" data-h="${x}">${x < 24 ? x + " h" : x / 24 + " T"}</button>`).join("");
    const einheit = this._hass.states[ent]?.attributes?.unit_of_measurement || "";
    let inhalt;
    if (!c) inhalt = `<div class="d-lade">Lade Verlauf …</div>`;
    else if (c.fehler) inhalt = `<div class="d-lade">Verlauf nicht verfügbar</div>`;
    else if (o.text) inhalt = this._zeitleiste(c.d, ent);
    else inhalt = dkGraphSvg(c.d, std, { farbe: o.farbe || "var(--sf)", einheit, min: o.min });
    return `<div class="d-graph">
      <div class="d-graph-kopf"><span>${dkEsc(o.titel || "Verlauf")}</span><div class="bereich">${bereiche}</div></div>
      ${inhalt}</div>`;
  }

  async _verlaufLaden(ent, std) {
    const key = ent + "|" + std;
    if (this._laed[key]) return;
    this._laed[key] = true;
    try {
      const startMs = Date.now() - std * 3600000;
      const r = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(startMs).toISOString(),
        entity_ids: [ent],
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const d = (r?.[ent] || []).map((p) => ({ t: p.lu != null ? p.lu * 1000 : p.lc != null ? p.lc * 1000 : startMs, s: p.s }));
      this._verlauf[key] = { t: Date.now(), d };
    } catch (e) {
      this._verlauf[key] = { t: Date.now(), d: [], fehler: true };
    }
    this._laed[key] = false;
    if (this._detail && this._detail.art !== "kamera" && !this._busy) this._detailRender();
  }

  _zeitleiste(daten, ent) {
    const s = this._hass.states[ent];
    const liste = [];
    daten.forEach((p) => { if (!liste.length || liste[liste.length - 1].s !== p.s) liste.push(p); });
    const zeigen = liste.reverse().slice(0, 12);
    if (!zeigen.length) return `<div class="d-lade">Keine Änderungen im Zeitraum</div>`;
    const text = (st) => {
      if (!s) return st;
      if (this._hass.formatEntityState) { try { return this._hass.formatEntityState({ ...s, state: st }); } catch (e) { /* weiter */ } }
      return st === "on" ? "An" : st === "off" ? "Aus" : st;
    };
    return `<div class="zeitleiste">${zeigen.map((p, k) => `
      <div class="zl ${k === 0 ? "jetzt" : ""}"><span class="zl-punkt"></span><span class="zl-wert">${dkEsc(text(p.s))}</span><span class="zl-zeit">${k === 0 ? "seit " : ""}${dkZeit(p.t)}</span></div>`).join("")}</div>`;
  }

  /* Einzelne Detail-Ansichten */

  _d_fortschritt() {
    const c = this._config, d = dkDaten(this._hass, c);
    const infos = [
      ["Datei", dkEsc(d.datei || "—")],
      ["Status", dkEsc(d.st.text)],
      ["Arbeitsschritt", dkEsc(d.schritt || "—")],
      ["Schicht", dkEsc(d.schicht ? d.schicht.replace("Schicht ", "") : "—")],
      ["Restzeit", dkEsc(d.zeit)],
      ["Fertig", dkEsc(d.ende ? d.ende.replace(/^Fertig /, "") : "—")],
    ];
    return {
      titel: c.name || "3D-Drucker", icon: c.icon || "mdi:printer-3d", farbe: d.st.farbe, unter: dkEsc(d.st.text),
      breit: "mittel", klasse: d.st.druckt ? "druckt" : "",
      html: `
        <div class="d-fp-bild" style="${d.bild ? `background-image:url('${d.bild}')` : ""}">${d.bild ? "" : `<ha-icon icon="mdi:cube-outline"></ha-icon>`}</div>
        <div class="fp-gross"><div class="prozent">${d.p}<small>%</small></div><div class="zeit"><ha-icon icon="mdi:timer-sand"></ha-icon>${dkEsc(d.zeit)}</div></div>
        <div class="balken gross"><div style="width:${d.p}%"></div></div>
        <div class="d-attr">${infos.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>
        ${this._graph(c.fortschritt, { titel: "Fortschritt", min: 0 })}`,
    };
  }

  _d_kamera(D) {
    const b = this._config.bloecke[D.i];
    if (!b?.entity) return null;
    return {
      titel: b.titel || "Kamera", icon: "mdi:cctv", farbe: "var(--dk-rot)", unter: dkEsc(this._config.name || ""), breit: "breit",
      html: `<div class="d-cam"><div class="cam-lade">Verbinde …</div></div>${this._mehrKnopf(b.entity)}`,
      danach: (host) => this._detailKamera(b, host.querySelector(".d-cam")),
    };
  }

  async _detailKamera(b, ziel) {
    if (!ziel) return;
    let el = this._dCam;
    if (!el) {
      const modus = b.modus || "live";
      if (modus === "live" && dkDom(b.entity) === "camera" && (await this._playerLaden())) {
        el = document.createElement("ha-camera-stream");
        el.muted = true;
        el.controls = true;
        el.allowExoplayer = true;
        el.setAttribute("muted", "");
        el.stateObj = this._hass.states[b.entity];
        el.hass = this._hass;
      } else {
        el = document.createElement("img");
        el.className = "cam-img";
        const s = this._hass.states[b.entity];
        el.src = dkDom(b.entity) === "camera" ? `/api/camera_proxy_stream/${b.entity}?token=${s?.attributes?.access_token}` : s?.attributes?.entity_picture || "";
      }
      if (this._detail?.art !== "kamera") return;
      this._dCam = el;
    }
    if (ziel.isConnected && el.parentNode !== ziel) {
      ziel.innerHTML = "";
      ziel.appendChild(el);
    }
  }

  _d_temp(D) {
    const e = this._eintrag(D);
    if (!e) return null;
    const h = this._hass, s = h.states[e.entity];
    const ist = this._istWert(e);
    const einheit = s?.attributes?.unit_of_measurement || "°C";
    const soll = e.soll ? this._sollWert(e) : null;
    const g = this._sollGrenzen(e);
    const skala = Math.max(g?.max || 0, ist || 0, soll || 0, 50);
    const heizt = soll !== null && ist !== null && soll > 0 && ist < soll - 3;
    const farbe = heizt || (ist || 0) >= 45 || (soll || 0) > 0 ? "var(--dk-akzent)" : "var(--dk-blau)";
    let regler = "";
    if (g) {
      const v = soll ?? g.min;
      const anteil = ((v - g.min) / (g.max - g.min || 1)) * 100;
      const vorgaben = String(e.vorgaben || "").split(",").map((x) => parseFloat(x)).filter((x) => !isNaN(x));
      regler = `<div class="d-regler">
          <button class="d-knopf" data-akt="temp" data-i="${D.i}" data-j="${D.j}" data-d="-1">−</button>
          <input type="range" data-akt="sollregler" data-i="${D.i}" data-j="${D.j}" data-einheit="${dkEsc(einheit)}" min="${g.min}" max="${g.max}" step="${g.schritt}" value="${v}" style="--v:${anteil}%">
          <button class="d-knopf" data-akt="temp" data-i="${D.i}" data-j="${D.j}" data-d="1">+</button>
        </div>
        <div class="d-chips">
          ${g.min <= 0 ? `<button data-akt="sollsetzen" data-i="${D.i}" data-j="${D.j}" data-v="0" class="${soll === 0 ? "an" : ""}">Aus</button>` : ""}
          ${vorgaben.map((x) => `<button data-akt="sollsetzen" data-i="${D.i}" data-j="${D.j}" data-v="${x}" class="${soll === x ? "an" : ""}">${x} ${dkEsc(einheit)}</button>`).join("")}
        </div>`;
    }
    return {
      titel: dkName(h, e.entity || e.soll, e.name), icon: e.icon || "mdi:thermometer", farbe,
      unter: heizt ? "Heizt auf …" : soll ? "Temperatur wird gehalten" : "Aktuelle Temperatur",
      html: dkGauge(ist, soll, skala, einheit) + regler + this._graph(e.entity, { titel: "Temperaturverlauf" }) + this._mehrKnopf(e.soll || e.entity),
    };
  }

  _d_luefter(D) {
    const e = this._eintrag(D);
    if (!e) return null;
    const h = this._hass, r = this._regler(e);
    if (!r) return { titel: e.name || e.entity, icon: "mdi:fan-off", unter: "nicht gefunden", html: "" };
    let chips = "";
    if (r.regelbar) {
      const werte = [...new Set([0, 25, 50, 75, 100].map((p) => Math.round((r.min + ((r.max - r.min) * p) / 100) / r.schritt) * r.schritt))];
      chips = `<div class="d-chips">${werte.map((v) => `<button data-akt="setzen" data-ent="${dkEsc(e.entity)}" data-v="${v}" class="${Math.round(r.wert) === v ? "an" : ""}">${v === r.min && (r.dom === "fan" || r.dom === "light") ? "Aus" : v + " " + dkEsc(r.einheit)}</button>`).join("")}</div>`;
    }
    return {
      titel: dkName(h, e.entity, e.name), icon: r.icon, farbe: "var(--dk-blau)", unter: r.an ? "Läuft" : "Aus",
      html: `
        <div class="d-gross">
          <button class="d-rund ${r.an ? "an" : ""}" ${r.schaltbar ? `data-akt="toggle" data-ent="${dkEsc(e.entity)}"` : ""}>
            <ha-icon icon="${dkEsc(r.icon)}" class="${r.drehen ? "dreht" : ""}" style="animation-duration:${r.dauer}s"></ha-icon>
          </button>
          <div class="d-wert live-wert">${r.regelbar ? `${Math.round(r.wert)}<small>${dkEsc(r.einheit)}</small>` : dkEsc(dkFmt(h, r.s))}</div>
          <div class="d-unter">${r.schaltbar ? "Symbol antippen zum Ein- und Ausschalten" : ""}</div>
        </div>
        ${r.regelbar ? `<div class="d-regler"><input type="range" data-akt="regler" data-ent="${dkEsc(e.entity)}" data-einheit="${dkEsc(r.einheit)}" min="${r.min}" max="${r.max}" step="${r.schritt}" value="${r.wert}" style="--v:${r.anteil}%"></div>` : ""}
        ${chips}
        ${this._graph(e.entity, { text: r.dom === "fan" || r.dom === "light", titel: "Verlauf" })}
        ${this._mehrKnopf(e.entity)}`,
    };
  }

  _d_ams(D) {
    const b = this._config.bloecke[D.i];
    if (!b) return null;
    const h = this._hass;
    const liste = (b.eintraege || []).map((e, j) => [e, j]).filter(([e]) => e.entity);
    const fe = h.states[b.feuchte];
    return {
      titel: b.titel || "AMS", icon: "mdi:tray-full", farbe: "var(--dk-akzent)", breit: liste.length > 1 ? "mittel" : "",
      unter: `${liste.length} ${liste.length === 1 ? "Slot" : "Slots"}${fe ? " · Luftfeuchtigkeit " + dkEsc(dkFmt(h, fe)) : ""}`,
      html: `
        <div class="d-slots" style="--n:${Math.max(1, liste.length)}">${liste.map(([e, j]) => this._spuleHtml(e, `data-akt="dwechsel" data-art="spule" data-i="${D.i}" data-j="${j}"`)).join("")}</div>
        ${this._graph(b.feuchte, { titel: "Luftfeuchtigkeit", farbe: "var(--dk-blau)" })}
        ${this._graph(b.temperatur, { titel: "Temperatur", farbe: "var(--dk-akzent)" })}`,
    };
  }

  _d_spule(D) {
    const b = this._config.bloecke[D.i], e = this._eintrag(D);
    if (!e) return null;
    const d = this._spuleDaten(e);
    const extra = [
      ["Farbe", `<span class="farbpunkt" style="--c:${d.farbe}"></span>${dkEsc(String(d.a.color || "—").replace("#", "").slice(0, 6).toUpperCase())}`],
      ["Restmenge", d.restOk ? Math.round(d.rest) + " %" : "—"],
    ];
    const attrs = { ...d.a };
    ["color", "name", "type", "remain"].forEach((k) => delete attrs[k]);
    return {
      titel: `${b?.titel || "AMS"} · Slot ${D.j + 1}`, icon: "mdi:printer-3d-nozzle", farbe: "var(--dk-akzent)",
      unter: d.leer ? "Leer" : d.aktiv ? "Wird gerade verwendet" : "Bereit",
      html: `
        <div class="d-spule">
          <div class="spule gross ${d.leer ? "leer" : ""} ${d.aktiv ? "aktiv" : ""}" style="--c:${d.farbe};--r:${d.restOk ? d.rest : 100}">
            <div class="ring"><div class="scheibe"><div class="kern"></div></div></div>
          </div>
          <div class="d-spule-info">
            <div class="d-wert">${d.leer ? "—" : d.restOk ? Math.round(d.rest) : "?"}<small>${d.leer ? "" : " % übrig"}</small></div>
            <div class="d-typ">${dkEsc(d.leer ? "Leer" : d.typ)}</div>
            <div class="d-unter links">${dkEsc(d.leer ? "" : d.name)}</div>
            ${d.aktiv ? `<span class="pill akz">Aktiv im Druck</span>` : ""}
          </div>
        </div>
        ${this._attrListe(attrs, extra)}
        ${this._graph(e.entity, { text: true, titel: "Filamentverlauf" })}
        <button class="mehr" data-akt="dwechsel" data-art="ams" data-i="${D.i}" data-j="0"><ha-icon icon="mdi:arrow-left"></ha-icon>Zurück zu ${dkEsc(b?.titel || "AMS")}</button>`,
    };
  }

  _d_schalter(D) {
    const e = this._eintrag(D);
    if (!e) return null;
    const h = this._hass, s = h.states[e.entity];
    if (!s) return { titel: e.name || e.entity, icon: "mdi:help-circle-outline", unter: "nicht gefunden", html: "" };
    const an = dkAn(s), dom = dkDom(e.entity);
    const icon = e.icon || s.attributes.icon || (dom === "light" ? "mdi:lightbulb" : "mdi:power");
    const dimmbar = dom === "light" && (s.attributes.supported_color_modes || []).some((m) => m !== "onoff");
    const hell = an ? Math.round(((s.attributes.brightness ?? 255) / 255) * 100) : 0;
    return {
      titel: dkName(h, e.entity, e.name), icon, farbe: "var(--dk-gelb)", unter: an ? "Eingeschaltet" : "Ausgeschaltet",
      html: `
        <div class="d-gross">
          <button class="d-rund gelb ${an ? "an" : ""}" data-akt="toggle" data-ent="${dkEsc(e.entity)}"><ha-icon icon="${dkEsc(icon)}"></ha-icon></button>
          <div class="d-wert live-wert">${dimmbar && an ? `${hell}<small>%</small>` : an ? "An" : "Aus"}</div>
          <div class="d-unter">${an ? "An" : "Aus"} seit ${dkZeit(Date.parse(s.last_changed))}</div>
        </div>
        ${dimmbar ? `<div class="d-regler"><input type="range" data-akt="regler" data-ent="${dkEsc(e.entity)}" data-einheit="%" min="0" max="100" step="1" value="${hell}" style="--v:${hell}%"></div>` : ""}
        ${this._graph(e.entity, { text: true, titel: "Schaltverlauf" })}
        ${this._mehrKnopf(e.entity)}`,
    };
  }

  _d_sensor(D) {
    const e = this._eintrag(D);
    if (!e) return null;
    const h = this._hass, s = h.states[e.entity];
    if (!s) return { titel: e.name || e.entity, icon: "mdi:help-circle-outline", unter: "nicht gefunden", html: "" };
    const icon = e.icon || s.attributes.icon || "mdi:information-outline";
    const zahl = dkNum(s) !== null;
    return {
      titel: dkName(h, e.entity, e.name), icon, farbe: "var(--dk-blau)", unter: "Geändert " + dkZeit(Date.parse(s.last_changed)),
      html: `
        <div class="d-gross">
          <div class="d-rund klein an"><ha-icon icon="${dkEsc(icon)}"></ha-icon></div>
          <div class="d-wert">${dkEsc(dkFmt(h, s))}</div>
        </div>
        ${this._graph(e.entity, { text: !zahl })}
        ${this._attrListe(s.attributes)}
        ${this._mehrKnopf(e.entity)}`,
    };
  }

  _d_tempo(D) {
    const e = this._eintrag(D);
    if (!e) return null;
    const h = this._hass, s = h.states[e.entity];
    if (!s) return null;
    const opts = s.attributes.options || [];
    const akt = DK_TEMPO[String(s.state).toLowerCase()];
    return {
      titel: dkName(h, e.entity, e.name || "Druckgeschwindigkeit"), icon: akt?.icon || "mdi:speedometer", farbe: "var(--dk-akzent)",
      unter: "Aktuell: " + dkEsc(akt?.text || s.state),
      html: `<div class="d-tempo">${opts.map((o) => {
        const k = String(o).toLowerCase();
        const t = DK_TEMPO[k] || { text: o, icon: "mdi:speedometer" };
        return `<button class="${o === s.state ? "an" : ""}" data-akt="option" data-ent="${dkEsc(e.entity)}" data-opt="${dkEsc(o)}">
          <ha-icon icon="${t.icon}"></ha-icon>
          <div class="z-name">${dkEsc(t.text)}<small>${dkEsc(t.info || "")}</small></div>
          ${o === s.state ? `<ha-icon icon="mdi:check-circle"></ha-icon>` : ""}
        </button>`;
      }).join("")}</div>${this._mehrKnopf(e.entity)}`,
    };
  }

  /* ---------- Aktionen ---------- */

  _klick(e) {
    if (e.target.classList?.contains("detail")) return this._detailZu();
    const b = e.target.closest("[data-akt]");
    if (!b) {
      const d = e.target.closest("[data-detail]");
      if (d) {
        const [art, i, j] = d.dataset.detail.split("|");
        this._detailOeffnen(art, +i, +(j || 0));
      }
      return;
    }
    const a = b.dataset.akt, ent = b.dataset.ent, h = this._hass;
    if (a === "zu") return this._schliessen();
    if (a === "dzu") return this._detailZu();
    if (a === "dbereich") { this._detail.h = +b.dataset.h; return this._detailRender(); }
    if (a === "dwechsel") return this._detailOeffnen(b.dataset.art, +b.dataset.i, +b.dataset.j);
    if (a === "mehr") {
      this._schliessen();
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
      return;
    }
    if (a === "toggle") return h.callService("homeassistant", "toggle", { entity_id: ent });
    if (a === "setzen") return this._wertSetzen(ent, parseFloat(b.dataset.v));
    if (a === "option") {
      const dom = dkDom(ent) === "input_select" ? "input_select" : "select";
      return h.callService(dom, "select_option", { entity_id: ent, option: b.dataset.opt });
    }
    if (a === "temp") return this._temp(+b.dataset.i, +b.dataset.j, +b.dataset.d);
    if (a === "sollsetzen") return this._sollSetzen(this._config.bloecke[+b.dataset.i]?.eintraege?.[+b.dataset.j], parseFloat(b.dataset.v));
    if (a === "taste") {
      const en = this._config.bloecke[+b.dataset.i]?.eintraege?.[+b.dataset.j];
      if (!en) return;
      if (en.bestaetigen) return this._frage(dkName(h, en.entity, en.name), () => this._druecken(en.entity));
      return this._druecken(en.entity);
    }
    if (a === "ja") { const f = this._frageFn; this._frageZu(); if (f) f(); return; }
    if (a === "nein") return this._frageZu();
  }

  _aenderung(e) {
    const t = e.target, akt = t.dataset?.akt;
    if (akt === "regler") return this._wertSetzen(t.dataset.ent, parseFloat(t.value));
    if (akt === "sollregler") return this._sollSetzen(this._config.bloecke[+t.dataset.i]?.eintraege?.[+t.dataset.j], parseFloat(t.value));
  }

  _wertSetzen(ent, v) {
    const dom = dkDom(ent), h = this._hass;
    if (isNaN(v)) return;
    if (dom === "fan") {
      if (v > 0) h.callService("fan", "set_percentage", { entity_id: ent, percentage: v });
      else h.callService("fan", "turn_off", { entity_id: ent });
    } else if (dom === "number" || dom === "input_number") {
      h.callService(dom, "set_value", { entity_id: ent, value: v });
    } else if (dom === "light") {
      if (v > 0) h.callService("light", "turn_on", { entity_id: ent, brightness_pct: v });
      else h.callService("light", "turn_off", { entity_id: ent });
    }
  }

  _sollSetzen(en, wert) {
    const g = this._sollGrenzen(en);
    if (!g || isNaN(wert)) return;
    const neu = Math.max(g.min, Math.min(g.max, wert));
    const dom = dkDom(en.soll);
    this._sollTmp[en.soll] = { v: neu, t: Date.now() };
    if (dom === "climate") this._hass.callService("climate", "set_temperature", { entity_id: en.soll, temperature: neu });
    else this._hass.callService(dom === "input_number" ? "input_number" : "number", "set_value", { entity_id: en.soll, value: neu });
    this._popUpdate(true);
  }

  _temp(i, j, richtung) {
    const en = this._config.bloecke[i]?.eintraege?.[j];
    const g = this._sollGrenzen(en);
    if (!g) return;
    const akt = this._sollWert(en) ?? 0;
    this._sollSetzen(en, Math.round((akt + richtung * g.schritt) / g.schritt) * g.schritt);
  }

  _druecken(ent) {
    const dom = dkDom(ent), h = this._hass;
    if (dom === "button" || dom === "input_button") return h.callService(dom, "press", { entity_id: ent });
    if (dom === "script" || dom === "scene") return h.callService(dom, "turn_on", { entity_id: ent });
    return h.callService("homeassistant", "toggle", { entity_id: ent });
  }

  _frage(text, fn) {
    this._frageFn = fn;
    this._pop.querySelector(".frage-host").innerHTML = `
      <div class="frage"><div class="frage-box">
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <div class="frage-text">„${dkEsc(text)}“ wirklich ausführen?</div>
        <div class="frage-knoepfe"><button data-akt="nein">Abbrechen</button><button class="rot" data-akt="ja">Ja</button></div>
      </div></div>`;
  }

  _frageZu() {
    this._frageFn = null;
    if (this._pop) this._pop.querySelector(".frage-host").innerHTML = "";
  }
}

/* ---------------- Editor ---------------- */

const DK_EDITOR_CSS = `
:host { display: block; }
* { box-sizing: border-box; }
.abschnitt { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 14px; padding: 12px; margin-bottom: 14px; }
.abschnitt > h3 { margin: 0 0 10px; font-size: 15px; font-weight: 600; }
.reihe { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin-bottom: 10px; }
.reihe.klein { grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); }
ha-entity-picker { display: block; width: 100%; }
label.f { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
label.f input, label.f select, .neu select { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--divider-color, rgba(127,127,127,.35)); background: var(--card-background-color, transparent); color: var(--primary-text-color); font: inherit; font-size: 14px; }
label.cb { display: flex; align-items: center; gap: 8px; font-size: 14px; }
.blk { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 12px; margin-bottom: 10px; overflow: hidden; }
.blk-kopf { display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: rgba(127,127,127,.08); }
.blk-name { flex: 1; font-weight: 600; font-size: 14px; cursor: pointer; }
.blk-name small { font-weight: 400; color: var(--secondary-text-color); margin-left: 6px; }
.blk-inhalt { padding: 12px; }
.ib { width: 32px; height: 32px; border-radius: 8px; border: 0; background: transparent; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; --mdc-icon-size: 18px; }
.ib:hover { background: rgba(127,127,127,.15); }
.ib.rot { color: var(--error-color, #ff453a); }
.ein { border: 1px dashed var(--divider-color, rgba(127,127,127,.35)); border-radius: 10px; padding: 10px; margin-bottom: 8px; }
.ein-kopf { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; font-size: 12px; color: var(--secondary-text-color); }
.ein-kopf span { flex: 1; }
.knopf { padding: 9px 14px; border-radius: 10px; border: 0; cursor: pointer; background: var(--primary-color, #03a9f4); color: #fff; font: inherit; font-size: 14px; font-weight: 500; }
.knopf.zweit { background: rgba(127,127,127,.15); color: var(--primary-text-color); }
.neu { display: flex; gap: 8px; }
.neu select { flex: 1; }
.farbwahl { display: flex; gap: 8px; align-items: center; }
.farbwahl input[type=color] { flex: none; width: 46px; height: 42px; padding: 3px; border-radius: 10px; cursor: pointer; }
.farbwahl input[type=text] { flex: 1; }
.hinweis { font-size: 12.5px; color: var(--secondary-text-color); margin: 0 0 10px; }
`;

class DruckerKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._auf = new Set();
  }

  setConfig(config) {
    const neu = dkClone(config);
    if (this._config && JSON.stringify(neu) === JSON.stringify(this._config)) return;
    this._config = neu;
    if (!Array.isArray(this._config.bloecke)) this._config.bloecke = [];
    this._render();
  }

  set hass(hass) {
    const erst = !this._hass;
    this._hass = hass;
    this.shadowRoot.querySelectorAll("ha-entity-picker").forEach((p) => (p.hass = hass));
    if (erst) this._render();
  }

  connectedCallback() {
    this._helfer();
  }

  async _helfer() {
    if (customElements.get("ha-entity-picker")) return;
    try {
      const h = await window.loadCardHelpers();
      const c = await h.createCardElement({ type: "entities", entities: [] });
      await c.constructor.getConfigElement();
    } catch (e) { /* ignorieren */ }
    await customElements.whenDefined("ha-entity-picker");
    this._render();
  }

  _senden() {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: dkClone(this._config) }, bubbles: true, composed: true }));
  }

  _get(pfad) {
    return pfad.split(".").reduce((o, k) => (o == null ? undefined : o[k]), this._config);
  }

  _set(pfad, wert) {
    const k = pfad.split(".");
    let o = this._config;
    for (let i = 0; i < k.length - 1; i++) {
      if (o[k[i]] == null) o[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {};
      o = o[k[i]];
    }
    const last = k[k.length - 1];
    if (wert === "" || wert === null || wert === undefined) {
      if (Array.isArray(o)) o[last] = "";
      else delete o[last];
    } else o[last] = wert;
  }

  _render() {
    if (!this._config) return;
    const c = this._config;
    const pick = (p, l) => `<ha-entity-picker data-p="${p}" data-l="${dkEsc(l)}"></ha-entity-picker>`;
    const txt = (p, l, typ = "text", ph = "") =>
      `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === "zahl" ? "number" : "text"}" value="${dkEsc(this._get(p) ?? "")}" placeholder="${dkEsc(ph)}"></label>`;
    const sel = (p, l, opts, std) => {
      const v = String(this._get(p) ?? std);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="zahl">${opts.map((o) => `<option value="${o}" ${String(o) === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    };
    const cb = (p, l) => `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${this._get(p) ? "checked" : ""}>${l}</label>`;
    const ib = (akt, icon, i, j = "", extra = "") => `<button class="ib ${extra}" data-akt="${akt}" data-i="${i}" data-j="${j}"><ha-icon icon="${icon}"></ha-icon></button>`;

    const eintragFelder = (b, i, j) => {
      const p = `bloecke.${i}.eintraege.${j}`;
      const t = b.typ;
      if (t === "ams") return `<div class="reihe">${pick(`${p}.entity`, `Slot ${j + 1}`)}${txt(`${p}.name`, "Slot-Name (ersetzt den Filamentnamen)", "text", "z. B. Schwarz Ersatzrolle")}</div>`;
      if (t === "sonstiges") {
        const art = this._get(`${p}.art`) || "auto";
        const opt = [["auto", "Automatisch"], ["schalter", "Schalter (an/aus)"], ["anzeige", "Nur anzeigen"]];
        return `<div class="reihe">${pick(`${p}.entity`, "Entität (Licht, Schalter, Sensor …)")}</div>
          <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:led-strip-variant")}
          <label class="f"><span>Art</span><select data-p="${p}.art" data-typ="text">${opt.map(([k, v]) => `<option value="${k}" ${k === art ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>`;
      }
      if (t === "temperatur")
        return `<div class="reihe">${pick(`${p}.entity`, "Ist-Temperatur (Sensor)")}${pick(`${p}.soll`, "Soll-Temperatur (number / climate) – optional")}</div>
          <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:thermometer")}${txt(`${p}.schritt`, "Schritt", "zahl", "5")}${txt(`${p}.min`, "Min", "zahl")}${txt(`${p}.max`, "Max", "zahl")}</div>
          <div class="reihe">${txt(`${p}.vorgaben`, "Schnellwahl im Pop-up (z. B. 220,250,280)", "text", "220,250,280")}</div>`;
      if (t === "luefter")
        return `<div class="reihe">${pick(`${p}.entity`, "Lüfter / Regler (fan, number, light, sensor)")}</div>
          <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:fan")}${txt(`${p}.schritt`, "Schritt", "zahl", "10")}</div>`;
      if (t === "geschwindigkeit") return `<div class="reihe">${pick(`${p}.entity`, "Auswahl (select)")}${txt(`${p}.name`, "Name (optional)")}</div>`;
      if (t === "tasten")
        return `<div class="reihe">${pick(`${p}.entity`, "Taste (button, script, …)")}</div>
          <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:pause")}</div>${cb(`${p}.bestaetigen`, "Rückfrage vor dem Ausführen")}`;
      return `<div class="reihe">${pick(`${p}.entity`, "Entität")}</div>
        <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:…")}</div>`;
    };

    const bloecke = c.bloecke.map((b, i) => {
      const offen = this._auf.has(i);
      const p = `bloecke.${i}`;
      let inhalt = "";
      if (offen) {
        inhalt = `<div class="blk-inhalt">
          <div class="reihe klein">
            <label class="f"><span>Typ</span><select data-p="${p}.typ" data-typ="text">${Object.entries(DK_TYPEN).map(([k, v]) => `<option value="${k}" ${k === b.typ ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            ${txt(`${p}.titel`, b.typ === "ams" ? "AMS-Name" : "Titel", "text", b.typ === "ams" ? "z. B. AMS links" : "")}
            ${sel(`${p}.breite`, "Breite (Spalten)", [1, 2, 3, 4], 1)}
            ${sel(`${p}.hoehe`, "Höhe (Reihen)", [1, 2, 3], 1)}
          </div>`;
        if (b.typ === "fortschritt") inhalt += `<p class="hinweis">Nutzt die Entitäten aus „Allgemein“.</p>`;
        else if (b.typ === "kamera") {
          const m = b.modus || "live";
          inhalt += `<div class="reihe">${pick(`${p}.entity`, "Kamera (camera oder image)")}
            <label class="f"><span>Kamera-Modus</span><select data-p="${p}.modus" data-typ="text">
              <option value="live" ${m === "live" ? "selected" : ""}>Live (wie die normale HA-Bildkarte)</option>
              <option value="bild" ${m === "bild" ? "selected" : ""}>Standbild (alle paar Sekunden neu)</option>
              <option value="stream" ${m === "stream" ? "selected" : ""}>MJPEG-Stream</option>
            </select></label></div>`;
        }
        else {
          if (b.typ === "ams") inhalt += `<div class="reihe">${pick(`${p}.feuchte`, "Luftfeuchtigkeit")}${pick(`${p}.temperatur`, "Temperatur")}</div>`;
          (b.eintraege || []).forEach((e, j) => {
            inhalt += `<div class="ein"><div class="ein-kopf"><span>${b.typ === "ams" ? "Slot" : "Eintrag"} ${j + 1}</span>
              ${ib("eHoch", "mdi:arrow-up", i, j)}${ib("eRunter", "mdi:arrow-down", i, j)}${ib("eWeg", "mdi:delete-outline", i, j, "rot")}</div>
              ${eintragFelder(b, i, j)}</div>`;
          });
          inhalt += `<button class="knopf zweit" data-akt="eNeu" data-i="${i}">+ ${b.typ === "ams" ? "Slot" : "Eintrag"} hinzufügen</button>`;
        }
        inhalt += `</div>`;
      }
      return `<div class="blk">
        <div class="blk-kopf">
          ${ib("auf", offen ? "mdi:chevron-down" : "mdi:chevron-right", i)}
          <span class="blk-name" data-akt="auf" data-i="${i}">${dkEsc(b.titel || DK_TYPEN[b.typ] || b.typ)}<small>${dkEsc(DK_TYPEN[b.typ] || b.typ)} · ${b.breite || 1}×${b.hoehe || 1}</small></span>
          ${ib("bHoch", "mdi:arrow-up", i)}${ib("bRunter", "mdi:arrow-down", i)}${ib("bKopie", "mdi:content-copy", i)}${ib("bWeg", "mdi:delete-outline", i, "", "rot")}
        </div>${inhalt}</div>`;
    }).join("");

    this.shadowRoot.innerHTML = `<style>${DK_EDITOR_CSS}</style>
      <div class="abschnitt">
        <h3>Allgemein</h3>
        <div class="reihe">${txt("name", "Name")}${txt("icon", "Icon", "text", "mdi:printer-3d")}</div>
        <div class="reihe">${pick("fortschritt", "Fortschritt in % (Sensor)")}${pick("restzeit", "Verbleibende Zeit (Sensor)")}</div>
        <div class="reihe">${pick("restzeit_text", "Restzeit als Text (optional, z. B. „2h 15min“)")}${pick("status", "Druckstatus")}</div>
        <div class="reihe">${pick("titelbild", "Titelbild (image / camera)")}${pick("datei", "Dateiname / Aufgabe")}</div>
        <div class="reihe">${pick("arbeitsschritt", "Aktueller Arbeitsschritt")}${pick("schicht", "Aktuelle Schicht")}</div>
        <div class="reihe">${pick("schichten", "Schichten gesamt")}${txt("popup_breite", "Pop-up-Breite (px)", "zahl", "1300")}</div>
        ${cb("titelbild_fuellen", "Titelbild auf der Kachel ganz füllen (statt rechts eingepasst)")}
      </div>
      <div class="abschnitt" id="farben"></div>
      <div class="abschnitt">
        <h3>Pop-up-Blöcke</h3>
        <p class="hinweis">Reihenfolge mit den Pfeilen ändern. Das Pop-up hat 4 Spalten; die Blöcke füllen Lücken automatisch auf.</p>
        ${bloecke}
        <div class="neu">
          <select id="neuTyp">${Object.entries(DK_TYPEN).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
          <button class="knopf" data-akt="bNeu">Block hinzufügen</button>
        </div>
      </div>`;

    this.shadowRoot.querySelectorAll("ha-entity-picker").forEach((el) => {
      el.hass = this._hass;
      el.value = this._get(el.dataset.p) || "";
      el.label = el.dataset.l;
      el.allowCustomEntity = true;
      el.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        const v = e.detail?.value || "";
        if ((this._get(el.dataset.p) || "") === v) return;
        this._set(el.dataset.p, v);
        this._senden();
      });
    });
    const lesen = (el) => {
      if (el.dataset.typ === "bool") return el.checked;
      if (el.dataset.typ === "zahl") return el.value === "" ? "" : parseFloat(el.value);
      return el.value;
    };
    this.shadowRoot.querySelectorAll("input[data-p], select[data-p]").forEach((el) => {
      const textfeld = el.tagName === "INPUT" && el.type !== "checkbox";
      if (textfeld) {
        /* Tastatureingaben nicht an Home Assistant weiterreichen (Tastenkürzel) */
        ["keydown", "keyup", "keypress"].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
        /* Live übernehmen, während getippt wird – ohne Neuaufbau, damit der Fokus bleibt */
        el.addEventListener("input", () => {
          this._set(el.dataset.p, lesen(el));
          this.shadowRoot.querySelectorAll(`[data-p="${el.dataset.p}"]`).forEach((o) => {
            if (o === el) return;
            if (o.type !== "color" || /^#[0-9a-f]{6}$/i.test(el.value)) o.value = el.value;
          });
          if (/^bloecke\.\d+\.titel$/.test(el.dataset.p)) {
            const i = +el.dataset.p.split(".")[1];
            const n = this.shadowRoot.querySelectorAll(".blk-name")[i];
            if (n?.firstChild) n.firstChild.textContent = el.value || DK_TYPEN[this._config.bloecke[i].typ] || "";
          }
          clearTimeout(this._tipp);
          this._tipp = setTimeout(() => this._senden(), 350);
        });
        el.addEventListener("change", () => {
          clearTimeout(this._tipp);
          this._set(el.dataset.p, lesen(el));
          this._senden();
        });
        return;
      }
      el.addEventListener("change", () => {
        this._set(el.dataset.p, lesen(el));
        if (el.dataset.p.endsWith(".typ")) this._typWechsel(+el.dataset.p.split(".")[1]);
        this._senden();
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("[data-akt]").forEach((el) => el.addEventListener("click", () => this._aktion(el)));
    this._farbenEinbauen();
  }

  /* Einheitlicher Abschnitt „Farben“ (HASOS-FARBEN) */
  _farbenEinbauen() {
    const ziel = this.shadowRoot.getElementById("farben");
    if (!ziel) return;
    if (!this._farben) {
      this._farben = document.createElement("hasos-farben-editor");
      this._farben.addEventListener("farben-changed", (e) => {
        hfUebernehmenIn(this._config, e.detail.werte, DK_FARBEN_OPT);
        this._senden();
      });
    }
    this._farben.optionen = DK_FARBEN_OPT;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    ziel.appendChild(this._farben);
  }

  _typWechsel(i) {
    const b = this._config.bloecke[i];
    if (b.typ === "kamera" || b.typ === "fortschritt") delete b.eintraege;
    else if (!Array.isArray(b.eintraege)) b.eintraege = [{ entity: "" }];
  }

  _aktion(el) {
    const a = el.dataset.akt, i = +el.dataset.i, j = +el.dataset.j;
    const bl = this._config.bloecke;
    const tausch = (arr, x, y) => { if (y < 0 || y >= arr.length) return false; [arr[x], arr[y]] = [arr[y], arr[x]]; return true; };
    switch (a) {
      case "auf":
        this._auf.has(i) ? this._auf.delete(i) : this._auf.add(i);
        return this._render();
      case "bHoch":
      case "bRunter": {
        const z = a === "bHoch" ? i - 1 : i + 1;
        if (!tausch(bl, i, z)) return;
        const ai = this._auf.has(i), az = this._auf.has(z);
        this._auf.delete(i); this._auf.delete(z);
        if (ai) this._auf.add(z);
        if (az) this._auf.add(i);
        break;
      }
      case "bKopie":
        bl.splice(i + 1, 0, dkClone(bl[i]));
        this._auf = new Set([...this._auf].map((x) => (x > i ? x + 1 : x)));
        break;
      case "bWeg":
        bl.splice(i, 1);
        this._auf = new Set([...this._auf].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
        break;
      case "bNeu": {
        const typ = this.shadowRoot.getElementById("neuTyp").value;
        const neu = { typ, titel: DK_TYPEN[typ], breite: ["kamera", "ams", "fortschritt"].includes(typ) ? 2 : 1, hoehe: typ === "kamera" ? 2 : 1 };
        if (typ === "ams") neu.eintraege = [{ entity: "" }, { entity: "" }, { entity: "" }, { entity: "" }];
        else if (typ !== "kamera" && typ !== "fortschritt") neu.eintraege = [{ entity: "" }];
        if (typ === "kamera") neu.modus = "live";
        bl.push(neu);
        this._auf.add(bl.length - 1);
        break;
      }
      case "eNeu":
        (bl[i].eintraege = bl[i].eintraege || []).push({ entity: "" });
        break;
      case "eHoch":
        if (!tausch(bl[i].eintraege, j, j - 1)) return;
        break;
      case "eRunter":
        if (!tausch(bl[i].eintraege, j, j + 1)) return;
        break;
      case "eWeg":
        bl[i].eintraege.splice(j, 1);
        break;
      default:
        return;
    }
    this._senden();
    this._render();
  }
}

/* ---------------- Registrierung ---------------- */

if (!customElements.get("drucker-karte")) __hasosDefine("drucker-karte", DruckerKarte);
if (!customElements.get("drucker-karte-editor")) __hasosDefine("drucker-karte-editor", DruckerKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "drucker-karte")) {
  window.customCards.push({
    type: "drucker-karte",
    name: "Drucker Karte",
    description: "3D-Drucker: Fortschritt mit Titelbild, Pop-up mit Kamera, AMS, Temperaturen, Lüftern und mehr",
    preview: false,
  });
}

console.info(`%c DRUCKER-KARTE %c v${DK_VERSION} `, "background:#ff8a3d;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px");

  __hasosKarten.push("drucker-karte 1.7.0");
} catch (e) {
  console.error("HasOS: drucker-karte konnte nicht geladen werden", e);
}

/* ===== energie-fluss-karte v2.9.0 ===== */
try {
/*
 * Energie-Fluss-Karte (custom:energie-fluss-karte)
 * Version 2.6.0
 *
 * Installation:
 *   1. Datei nach /config/www/energie-fluss-karte.js kopieren
 *   2. Einstellungen > Dashboards > ⋮ > Ressourcen > Ressource hinzufügen
 *      URL: /local/energie-fluss-karte.js?v=2.6.0   Typ: JavaScript-Modul
 *   3. Browser neu laden (Strg+F5), Karte "Energie-Fluss-Karte" hinzufügen
 */

const EFK_VERSION = "2.9.0";

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

const EFK_DEFAULTS = {
  netzBezug: "#ff5722",
  netzEinspeisung: "#a78bfa",
  erzeugung: "#7ee04a",
  verbrauch: "#3b5bff",
};

function efkFormat(w) {
  if (w === null || w === undefined || isNaN(w)) return "–";
  const a = Math.abs(w);
  if (a >= 1000) {
    return (
      (w / 1000).toLocaleString("de-DE", {
        minimumFractionDigits: a >= 10000 ? 1 : 2,
        maximumFractionDigits: a >= 10000 ? 1 : 2,
      }) + " kW"
    );
  }
  return Math.round(w).toLocaleString("de-DE") + " W";
}

function efkEntityId(e) {
  return typeof e === "string" ? e : e && e.entity;
}

/* Für jede Gruppe: Index des Stockwerks, mit dem ein Raum verbunden ist (sonst -1). */
function efkParents(gruppen) {
  const idx = {};
  gruppen.forEach((g, i) => {
    if (g && g.id) idx[g.id] = i;
  });
  return gruppen.map((g, i) => {
    if (!g || g.art !== "raum" || !g.verbunden_mit) return -1;
    const p = idx[g.verbunden_mit];
    if (p === undefined || p === i || gruppen[p].art === "raum") return -1;
    return p;
  });
}

/* Liefert alle Netz-Entitäten für "bezug" oder "einspeisung" als Liste {entity, invertieren}.
 * Unterstützt die neue Liste (bezug_entities) und das alte Einzelfeld (bezug_entity). */
function efkNetzListe(n, art) {
  const out = [];
  const liste = n[art + "_entities"];
  if (Array.isArray(liste)) {
    liste.forEach((e) => {
      const id = efkEntityId(e);
      if (id) out.push({ entity: id, invertieren: !!(e && e.invertieren) });
    });
  }
  if (n[art + "_entity"]) out.push({ entity: n[art + "_entity"], invertieren: false });
  return out;
}

/* Schlüssel einer Gruppe für die Kachel-Auswahl */
function efkKey(g, i) {
  return (g && g.id) || "#" + i;
}

/* Welche Kacheln oben im Pop-up stehen (Standard: wie auf der Dashboard-Kachel) */
function efkLeisteKeys(c) {
  if (Array.isArray(c.popup_leiste)) return c.popup_leiste.slice();
  return efkKachelKeys(c);
}

/* Welche Werte auf der Kachel stehen (Standard: Netz, erste Erzeugung, erster Verbrauch) */
function efkKachelKeys(c) {
  if (Array.isArray(c.kachel)) return c.kachel.slice();
  const gr = c.gruppen || [];
  const top = gr.map((g, i) => ({ g, i })).filter(({ g }) => g.art !== "raum");
  const keys = ["netz"];
  const erz = top.find(({ g }) => g.typ === "erzeugung");
  const ver = top.find(({ g }) => g.typ !== "erzeugung");
  if (erz) keys.push(efkKey(erz.g, erz.i));
  if (ver) keys.push(efkKey(ver.g, ver.i));
  return keys;
}

/* =========================================================================
 * DIAGRAMM (wird im Pop-up oder direkt angezeigt)
 * ========================================================================= */
class EnergieFlussDiagramm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._flows = [];
    this._expanded = new Set();
    this._raf = null;
    this._lastTs = null;
  }

  static getConfigElement() {
    return document.createElement("energie-fluss-karte-editor");
  }

  static getStubConfig() {
    return {
      titel: "",
      netz: { name: "Netz" },
      zuhause: { name: "Zuhause" },
      gruppen: [
        {
          name: "PV",
          typ: "erzeugung",
          position: "oben",
          icon: "mdi:solar-power-variant",
          farbe: EFK_DEFAULTS.erzeugung,
          einzel_anzeige: "neben",
          entities: [],
        },
        {
          name: "Dachgeschoss",
          typ: "verbrauch",
          position: "oben",
          icon: "mdi:flash",
          farbe: EFK_DEFAULTS.verbrauch,
          einzel_anzeige: "neben",
          entities: [],
        },
      ],
    };
  }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    this._config = hfNorm(JSON.parse(JSON.stringify(config)));
    this._config.netz = this._config.netz || {};
    this._config.zuhause = this._config.zuhause || {};
    this._config.gruppen = Array.isArray(this._config.gruppen) ? this._config.gruppen : [];
    this._built = false;
    if (this._hass) {
      this._build();
      this._update();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (!this._built) this._build();
    this._update();
  }

  getCardSize() {
    return 5;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  connectedCallback() {
    this._startLoop();
    if (this._el && this._el.wrap && !this._ro) this._observe();
  }

  disconnectedCallback() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
    if (this._ro) this._ro.disconnect();
    this._ro = null;
  }

  /* ---------- Daten ---------- */
  _watt(id) {
    if (!id || !this._hass) return null;
    const st = this._hass.states[id];
    if (!st) return null;
    let v = parseFloat(st.state);
    if (isNaN(v)) return null;
    const u = String(st.attributes.unit_of_measurement || "").toLowerCase();
    if (u === "kw") v *= 1000;
    else if (u === "mw") v *= 1000000;
    return v;
  }

  _friendly(id) {
    const st = this._hass && this._hass.states[id];
    return (st && st.attributes.friendly_name) || id || "";
  }

  _compute() {
    const c = this._config;
    const n = c.netz || {};
    let imp = 0;
    let exp = 0;
    let netzOk = false;

    const bezugIds = efkNetzListe(n, "bezug");
    const einspIds = efkNetzListe(n, "einspeisung");

    if (bezugIds.length || einspIds.length) {
      const sumList = (ids) => {
        let s = 0;
        let ok = false;
        ids.forEach((e) => {
          let v = this._watt(e.entity);
          if (v === null) return;
          if (e.invertieren) v = -v;
          s += v;
          ok = true;
        });
        return ok ? s : null;
      };
      const i = sumList(bezugIds);
      const e = sumList(einspIds);
      imp = Math.max(0, i || 0);
      exp = Math.max(0, e || 0);
      // Ohne eigene Einspeisungs-Sensoren: negativer Bezug = Einspeisung
      if (!einspIds.length && i !== null && i < 0) exp = -i;
      netzOk = i !== null || e !== null;
    } else if (n.entity) {
      let v = this._watt(n.entity);
      if (v !== null) {
        netzOk = true;
        if (n.invertieren) v = -v;
        imp = Math.max(0, v);
        exp = Math.max(0, -v);
      }
    }

    const readItems = (ents) =>
      (ents || []).map((e) => {
        const id = efkEntityId(e);
        let w = this._watt(id);
        if (w !== null && e && e.invertieren) w = -w;
        // Unterpunkte: nur anzeigen, nicht mitrechnen
        const subs = (e && Array.isArray(e.unter) ? e.unter : [])
          .map((u) => {
            const uid = efkEntityId(u);
            let uw = this._watt(uid);
            if (uw !== null && u && u.invertieren) uw = -uw;
            return { id: uid, name: (u && u.name) || this._friendly(uid), w: uw };
          })
          .filter((u) => u.id);
        return { id, name: (e && e.name) || this._friendly(id), w, subs };
      });
    const sumItems = (items) => {
      const valid = items.filter((i) => i.w !== null);
      return valid.length ? valid.reduce((s, i) => s + i.w, 0) : null;
    };

    const gruppen = c.gruppen.map((g) => {
      const items = readItems(g.entities);
      const own = sumItems(items);
      const raeume = (g.raeume || []).map((r) => {
        const ri = readItems(r.entities);
        return { cfg: r, items: ri, total: sumItems(ri) };
      });
      // Gruppensumme = nur eigene Entitäten (Räume werden NICHT dazugezählt)
      return { cfg: g, items, raeume, total: own };
    });

    // Räume, die mit einem Stockwerk verbunden sind, werden NICHT zum Stockwerk addiert
    const parents = efkParents(c.gruppen);
    gruppen.forEach((g, i) => (g.parent = parents[i]));

    const prodSum = gruppen
      .filter((g) => g.parent < 0 && g.cfg.typ === "erzeugung")
      .reduce((s, g) => s + Math.max(0, g.total || 0), 0);

    let home = null;
    if (c.zuhause && c.zuhause.entity) {
      home = this._watt(c.zuhause.entity);
    } else {
      home = Math.max(0, imp - exp + prodSum);
    }

    return { imp, exp, netzOk, gruppen, prodSum, home };
  }

  /* ---------- Aufbau ---------- */
  _build() {
    const c = this._config;
    const root = this.shadowRoot;
    root.innerHTML = "";
    this._flows = [];
    this._el = { groups: [] };

    const style = document.createElement("style");
    style.textContent = EnergieFlussDiagramm.styles;
    root.appendChild(style);

    const card = document.createElement("div");
    card.className = "fluss";
    root.appendChild(card);

    const wrap = document.createElement("div");
    wrap.className = "wrap";
    card.appendChild(wrap);
    this._el.wrap = wrap;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("lines");
    wrap.appendChild(svg);
    this._el.svg = svg;

    const rowTop = this._div("row top");
    const rowMid = this._div("row mid");
    const rowBot = this._div("row bottom");
    wrap.append(rowTop, rowMid, rowBot);

    // Mittlere Reihe: links Netz, Mitte Zuhause, rechts Gruppen "rechts"
    const colLeft = this._div("col left");
    const colCenter = this._div("col center");
    const colRight = this._div("col right");
    rowMid.append(colLeft, colCenter, colRight);

    // Netz
    const n = c.netz || {};
    const netzAlle = [
      ...(n.entity ? [{ entity: n.entity }] : []),
      ...efkNetzListe(n, "bezug"),
      ...efkNetzListe(n, "einspeisung"),
    ];
    if (netzAlle.length) {
      const node = this._div("node netz");
      node.style.setProperty("--c", n.farbe_bezug || EFK_DEFAULTS.netzBezug);
      const circle = this._div("circle");
      const icon = document.createElement("ha-icon");
      icon.setAttribute("icon", n.icon || "mdi:transmission-tower");
      const exp = this._div("sub exp");
      const imp = this._div("sub imp");
      circle.append(icon, exp, imp);
      const label = this._div("label");
      label.textContent = n.name || "Netz";
      node.append(circle, label);
      colLeft.appendChild(node);
      const mi = netzAlle[0].entity;
      circle.addEventListener("click", () => this._moreInfo(mi));
      this._el.netz = { node, circle, imp, exp };
      this._flows.push({ key: "netz", pos: "netz", circle, t: 0, watt: 0 });
    }

    // Zuhause
    {
      const z = c.zuhause || {};
      const node = this._div("node home");
      const circle = this._div("circle ring");
      const inner = this._div("inner");
      const icon = document.createElement("ha-icon");
      icon.setAttribute("icon", z.icon || "mdi:home");
      const val = this._div("val");
      inner.append(icon, val);
      circle.appendChild(inner);
      const label = this._div("label");
      label.textContent = z.name || "Zuhause";
      node.append(circle, label);
      colCenter.appendChild(node);
      if (z.entity) circle.addEventListener("click", () => this._moreInfo(z.entity));
      this._el.home = { node, circle, val };
    }

    // Gruppen (Stockwerke und Räume)
    const parents = efkParents(c.gruppen);
    c.gruppen.forEach((g, gi) => {
      if (parents[gi] >= 0) return; // wird beim Stockwerk gebaut
      const isRaum = g.art === "raum";
      const pos = ["oben", "unten", "rechts", "links"].includes(g.position)
        ? g.position
        : g.typ === "erzeugung"
        ? "oben"
        : "unten";
      const farbe =
        g.farbe || (g.typ === "erzeugung" ? EFK_DEFAULTS.erzeugung : EFK_DEFAULTS.verbrauch);
      const grp = this._makeShape({
        key: "g" + gi,
        form: isRaum ? "rechteck" : "kreis",
        name: g.name || `Gruppe ${gi + 1}`,
        icon: g.icon || (isRaum ? "mdi:door" : g.typ === "erzeugung" ? "mdi:solar-power-variant" : "mdi:flash"),
        color: farbe,
        entities: g.entities || [],
        modus: g.einzel_anzeige || "neben",
        labelPos: pos === "oben" ? "oben" : "unten",
      });
      grp.node.classList.add("gruppe");

      // Cluster aus Gruppe + Räumen
      // Cluster: Stockwerk in der Mitte, Räume oben/unten/links/rechts drumherum
      const cluster = this._div(`cluster pos-${pos}`);
      const boxes = {
        oben: this._div("raeume r-oben"),
        unten: this._div("raeume r-unten"),
        links: this._div("raeume r-links"),
        rechts: this._div("raeume r-rechts"),
      };
      grp.node.classList.add("cnode");
      cluster.append(boxes.oben, boxes.links, grp.node, boxes.rechts, boxes.unten);
      const roomsBox = boxes[pos]; // Standard: vom Haus weg

      const rooms = [];
      (g.raeume || []).forEach((r, ri) => {
        const rf = r.farbe || farbe;
        const room = this._makeShape({
          key: `g${gi}r${ri}`,
          form: r.form === "rechteck" ? "rechteck" : "kreis",
          name: r.name || `Raum ${ri + 1}`,
          icon: r.icon || "mdi:door",
          color: rf,
          entities: r.entities || [],
          modus: r.einzel_anzeige || "klick",
          labelPos: pos === "oben" ? "oben" : "unten",
          klein: true,
        });
        room.node.classList.add("raum");
        roomsBox.appendChild(room.node);
        rooms.push({ val: room.val, items: room.items });
        this._flows.push({
          key: `g${gi}r${ri}`,
          kind: "raum",
          gi,
          ri,
          circle: room.shape,
          target: grp.shape,
          color: rf,
          reverse: g.typ !== "erzeugung",
          t: Math.random(),
          watt: 0,
        });
      });

      // Räume, die mit diesem Stockwerk verbunden sind
      c.gruppen.forEach((cg, ci) => {
        if (parents[ci] !== gi) return;
        const cf = cg.farbe || farbe;
        const ch = this._makeShape({
          key: "g" + ci,
          form: "rechteck",
          name: cg.name || `Raum ${ci + 1}`,
          icon: cg.icon || "mdi:door",
          color: cf,
          entities: cg.entities || [],
          modus: cg.einzel_anzeige || "klick",
          labelPos: pos === "oben" ? "oben" : "unten",
          klein: true,
        });
        ch.node.classList.add("raum");
        const rp = ["oben", "unten", "links", "rechts"].includes(cg.position) ? cg.position : pos;
        boxes[rp].appendChild(ch.node);
        this._el.groups[ci] = { node: ch.node, val: ch.val, items: ch.items, rooms: [] };
        this._flows.push({
          key: "g" + ci,
          kind: "kind",
          gi: ci,
          circle: ch.shape,
          target: grp.shape,
          color: cf,
          reverse: g.typ !== "erzeugung",
          t: Math.random(),
          watt: 0,
        });
      });

      if (pos === "oben") rowTop.appendChild(cluster);
      else if (pos === "unten") rowBot.appendChild(cluster);
      else if (pos === "links") colLeft.appendChild(cluster);
      else colRight.appendChild(cluster);

      this._el.groups[gi] = { node: grp.node, val: grp.val, items: grp.items, rooms };
      this._flows.push({
        key: "g" + gi,
        gi,
        pos,
        circle: grp.shape,
        color: farbe,
        reverse: g.typ !== "erzeugung",
        t: Math.random(),
        watt: 0,
      });
    });

    if (!rowTop.children.length) rowTop.classList.add("empty");
    if (!rowBot.children.length) rowBot.classList.add("empty");

    this._built = true;
    this._observe();
    this._startLoop();
    requestAnimationFrame(() => this._layoutLines());
  }

  /* Baut einen Kreis oder ein abgerundetes Rechteck mit Einzelwert-Liste. */
  _makeShape(o) {
    const node = this._div("node");
    node.style.setProperty("--c", o.color);

    const icon = document.createElement("ha-icon");
    icon.setAttribute("icon", o.icon);
    const val = this._div("val");

    let shape;
    let label = null;
    if (o.form === "rechteck") {
      shape = this._div("rect");
      const t = this._div("t");
      const rn = this._div("rn");
      rn.textContent = o.name;
      t.append(rn, val);
      shape.append(icon, t);
    } else {
      shape = this._div("circle" + (o.klein ? " klein" : ""));
      shape.append(icon, val);
      label = this._div("label");
      label.textContent = o.name;
    }

    const list = this._div("list");
    const items = [];
    o.entities.forEach((e) => {
      const id = efkEntityId(e);
      const it = this._div("item");
      const nm = this._div("n");
      const v = this._div("v");
      it.append(nm, v);
      it.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._moreInfo(id);
      });
      list.appendChild(it);
      items.push({ el: it, n: nm, v });
    });

    const body = this._div(`body modus-${o.modus}`);
    if (o.modus === "oben") body.append(list, shape);
    else body.append(shape, list);
    if (o.modus === "aus" || !o.entities.length) list.classList.add("hidden");
    if (o.modus === "klick" && !this._expanded.has(o.key)) list.classList.add("hidden");

    if (label && o.labelPos === "oben") node.append(label, body);
    else if (label) node.append(body, label);
    else node.append(body);

    shape.addEventListener("click", () => {
      if (o.modus === "klick" && o.entities.length) {
        if (this._expanded.has(o.key)) this._expanded.delete(o.key);
        else this._expanded.add(o.key);
        list.classList.toggle("hidden", !this._expanded.has(o.key));
        requestAnimationFrame(() => this._layoutLines());
      } else if (o.entities.length === 1) {
        this._moreInfo(efkEntityId(o.entities[0]));
      }
    });

    return { node, shape, val, items };
  }

  _div(cls) {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    return d;
  }

  _observe() {
    if (this._ro) this._ro.disconnect();
    if (!window.ResizeObserver || !this._el || !this._el.wrap) return;
    this._ro = new ResizeObserver(() => this._layoutLines());
    this._ro.observe(this._el.wrap);
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    if (typeof this.onMoreInfo === "function") {
      this.onMoreInfo(entityId);
      return;
    }
    this.dispatchEvent(
      new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true })
    );
  }

  /* ---------- Werte aktualisieren ---------- */
  _update() {
    if (!this._el) return;
    const d = this._compute();
    const c = this._config;
    const n = c.netz || {};
    const fBezug = n.farbe_bezug || EFK_DEFAULTS.netzBezug;
    const fEinsp = n.farbe_einspeisung || EFK_DEFAULTS.netzEinspeisung;

    // Netz
    if (this._el.netz) {
      const e = this._el.netz;
      e.exp.innerHTML = `<span class="arrow">←</span>${d.netzOk ? efkFormat(d.exp) : "–"}`;
      e.imp.innerHTML = `<span class="arrow">→</span>${d.netzOk ? efkFormat(d.imp) : "–"}`;
      e.exp.style.color = fEinsp;
      e.imp.style.color = fBezug;
      e.node.style.setProperty("--c", d.exp > d.imp ? fEinsp : fBezug);
    }

    // Gruppen
    d.gruppen.forEach((g, gi) => {
      const r = this._el.groups[gi];
      if (!r) return;
      const fill = (target, data) => {
        target.val.textContent = efkFormat(data.total);
        data.items.forEach((it, j) => {
          const ri = target.items[j];
          if (!ri) return;
          ri.n.textContent = it.name;
          ri.v.textContent = efkFormat(it.w);
          ri.el.classList.toggle("off", it.w === null || Math.abs(it.w) < 1);
        });
      };
      fill(r, g);
      g.raeume.forEach((room, ri) => {
        if (r.rooms && r.rooms[ri]) fill(r.rooms[ri], room);
      });
    });

    // Zuhause
    {
      const h = this._el.home;
      h.val.textContent = efkFormat(d.home);
      const segs = [];
      if (d.imp > 0) segs.push([d.imp, fBezug]);
      const prodToHome = Math.max(0, d.prodSum - d.exp);
      d.gruppen.forEach((g) => {
        if (g.parent >= 0 || g.cfg.typ !== "erzeugung") return;
        const w = Math.max(0, g.total || 0);
        if (w > 0 && d.prodSum > 0) {
          segs.push([
            (w * prodToHome) / d.prodSum,
            g.cfg.farbe || EFK_DEFAULTS.erzeugung,
          ]);
        }
      });
      const sum = segs.reduce((s, x) => s + x[0], 0);
      if (sum <= 0) {
        h.circle.style.background = "var(--divider-color, #444)";
      } else {
        let acc = 0;
        const stops = segs
          .map(([w, col]) => {
            const a = (acc / sum) * 100;
            acc += w;
            const b = (acc / sum) * 100;
            return `${col} ${a}% ${b}%`;
          })
          .join(", ");
        h.circle.style.background = `conic-gradient(${stops})`;
      }
    }

    // Flüsse
    this._flows.forEach((f) => {
      if (f.key === "netz") {
        const exporting = d.exp > d.imp;
        f.watt = exporting ? d.exp : d.imp;
        f.reverse = exporting;
        f.color = exporting ? fEinsp : fBezug;
      } else if (f.kind === "raum") {
        const g = d.gruppen[f.gi];
        const room = g && g.raeume[f.ri];
        f.watt = room ? Math.abs(room.total || 0) : 0;
      } else {
        const g = d.gruppen[f.gi];
        f.watt = g ? Math.abs(g.total || 0) : 0;
      }
      if (f.path) {
        f.path.setAttribute("stroke", f.color);
        f.path.classList.toggle("idle", f.watt < 1);
        f.dot.setAttribute("fill", f.color);
      }
    });

    requestAnimationFrame(() => this._layoutLines());
  }

  /* ---------- Linien ---------- */
  _layoutLines() {
    if (!this._el || !this._el.wrap || !this._el.home) return;
    const W = this._el.wrap.getBoundingClientRect();
    if (!W.width) return;
    const hr = this._el.home.circle.getBoundingClientRect();
    if (!hr.width) return;
    const hc = {
      x: hr.left - W.left + hr.width / 2,
      y: hr.top - W.top + hr.height / 2,
      r: hr.width / 2,
    };
    const svg = this._el.svg;
    const NS = "http://www.w3.org/2000/svg";

    for (const f of this._flows) {
      const R = f.circle.getBoundingClientRect();
      if (!R.width) continue;
      const a = {
        x: R.left - W.left + R.width / 2,
        y: R.top - W.top + R.height / 2,
        r: R.width / 2,
        rx: R.width / 2,
        ry: R.height / 2,
      };
      let d;
      if (f.kind === "raum" || f.kind === "kind") {
        // Raum -> zugehöriger Gruppenkreis
        const T = f.target.getBoundingClientRect();
        if (!T.width) continue;
        const b = {
          x: T.left - W.left + T.width / 2,
          y: T.top - W.top + T.height / 2,
          r: T.width / 2,
        };
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        let s;
        let vertical;
        if (Math.abs(dy) >= Math.abs(dx) * 0.5) {
          vertical = true;
          s = { x: a.x, y: a.y + (dy > 0 ? R.height / 2 : -R.height / 2) };
        } else {
          vertical = false;
          s = { x: a.x + (dx > 0 ? R.width / 2 : -R.width / 2), y: a.y };
        }
        const ang = Math.atan2(s.y - b.y, s.x - b.x);
        const e = { x: b.x + b.r * Math.cos(ang), y: b.y + b.r * Math.sin(ang) };
        if (vertical) {
          const my = (s.y + e.y) / 2;
          d = `M${s.x},${s.y} C${s.x},${my} ${e.x},${my} ${e.x},${e.y}`;
        } else {
          const mx = (s.x + e.x) / 2;
          d = `M${s.x},${s.y} C${mx},${s.y} ${mx},${e.y} ${e.x},${e.y}`;
        }
      } else if (f.pos === "netz" || f.pos === "rechts" || f.pos === "links") {
        const left = a.x < hc.x;
        const s = { x: a.x + (left ? a.rx : -a.rx), y: a.y };
        const e = { x: hc.x + (left ? -hc.r : hc.r), y: hc.y };
        const mx = (s.x + e.x) / 2;
        d = `M${s.x},${s.y} C${mx},${s.y} ${mx},${e.y} ${e.x},${e.y}`;
      } else {
        const top = a.y < hc.y;
        const s = { x: a.x, y: a.y + (top ? a.ry : -a.ry) };
        const ang = Math.atan2(s.y - hc.y, s.x - hc.x);
        const e = { x: hc.x + hc.r * Math.cos(ang), y: hc.y + hc.r * Math.sin(ang) };
        const my = (s.y + e.y) / 2;
        d = `M${s.x},${s.y} C${s.x},${my} ${e.x},${my} ${e.x},${e.y}`;
      }

      if (!f.path) {
        f.path = document.createElementNS(NS, "path");
        f.path.setAttribute("fill", "none");
        f.path.setAttribute("stroke-width", "1.5");
        f.dot = document.createElementNS(NS, "circle");
        f.dot.setAttribute("r", "4.5");
        f.dot.setAttribute("visibility", "hidden");
        svg.append(f.path, f.dot);
        f.path.setAttribute("stroke", f.color || "#888");
        f.dot.setAttribute("fill", f.color || "#888");
        f.path.classList.toggle("idle", f.watt < 1);
      }
      if (f.d !== d) {
        f.path.setAttribute("d", d);
        f.d = d;
        f.len = f.path.getTotalLength();
      }
    }
  }

  /* ---------- Animation ---------- */
  _startLoop() {
    if (this._raf) return;
    this._lastTs = null;
    const tick = (ts) => {
      const dt = this._lastTs ? Math.min(0.1, (ts - this._lastTs) / 1000) : 0;
      this._lastTs = ts;
      for (const f of this._flows) {
        if (!f.path || !f.len) continue;
        if (f.watt < 1) {
          f.dot.setAttribute("visibility", "hidden");
          continue;
        }
        f.dot.setAttribute("visibility", "visible");
        const speed = 15 + 35 * Math.log10(Math.max(1, f.watt)); // px pro Sekunde
        f.t = (f.t + (speed * dt) / f.len) % 1;
        const pos = f.reverse ? 1 - f.t : f.t;
        const p = f.path.getPointAtLength(pos * f.len);
        f.dot.setAttribute("cx", p.x);
        f.dot.setAttribute("cy", p.y);
      }
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  static get styles() {
    return `
      :host { display: block; }
      .fluss { padding: 6px 2px 2px; }
      .wrap { position: relative; display: flex; flex-direction: column; gap: 34px; }
      svg.lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 0; }
      svg.lines path { transition: opacity .4s; }
      svg.lines path.idle { opacity: .25; }
      .row { position: relative; z-index: 1; display: flex; gap: 16px; }
      .row.empty { display: none; }
      .row.top { justify-content: space-around; align-items: flex-end; flex-wrap: wrap; }
      .row.bottom { justify-content: space-around; align-items: flex-start; flex-wrap: wrap; }
      .row.mid { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; }
      .col.left { justify-self: start; display: flex; flex-direction: column; gap: 16px; align-items: flex-start; }
      .col.right { justify-self: end; display: flex; flex-direction: column; gap: 16px; align-items: flex-end; }
      .node { display: flex; flex-direction: column; align-items: center; gap: 6px; }
      .label { font-size: 13px; color: var(--secondary-text-color); white-space: nowrap; }
      .circle {
        width: 80px; height: 80px; border-radius: 50%; box-sizing: border-box;
        border: 2px solid var(--c, var(--divider-color));
        background: var(--ha-card-background, var(--card-background-color, #1c1c1c));
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 2px; cursor: pointer; flex-shrink: 0;
        font-size: 13px; font-weight: 600; color: var(--primary-text-color);
        transition: border-color .4s;
      }
      .circle ha-icon { --mdc-icon-size: 24px; color: var(--c, var(--primary-text-color)); }
      .netz .sub { font-size: 12px; font-weight: 500; line-height: 1.2; white-space: nowrap; }
      .netz .arrow { margin-right: 2px; }
      .home .circle.ring { position: relative; border: none; padding: 3px; }
      .home .inner {
        width: 100%; height: 100%; border-radius: 50%; box-sizing: border-box;
        background: var(--ha-card-background, var(--card-background-color, #1c1c1c));
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      }
      .home .inner ha-icon { color: var(--primary-text-color); }
      .label { background: var(--ha-card-background, var(--card-background-color, #1c1c1c)); padding: 0 6px; border-radius: 6px; }
      .cluster {
        display: grid; grid-template-areas: ". o ." "l n r" ". u .";
        grid-template-columns: auto auto auto; align-items: center; justify-items: center;
      }
      .cluster > .cnode { grid-area: n; }
      .raeume { display: flex; gap: 14px; }
      .raeume:empty { display: none; }
      .r-oben { grid-area: o; margin-bottom: 30px; flex-wrap: wrap; justify-content: center; align-items: flex-end; }
      .r-unten { grid-area: u; margin-top: 30px; flex-wrap: wrap; justify-content: center; align-items: flex-start; }
      .r-links { grid-area: l; margin-right: 34px; flex-direction: column; align-items: flex-end; }
      .r-rechts { grid-area: r; margin-left: 34px; flex-direction: column; align-items: flex-start; }
      .circle.klein { width: 62px; height: 62px; font-size: 12px; }
      .circle.klein ha-icon { --mdc-icon-size: 20px; }
      .rect {
        min-width: 100px; height: 54px; box-sizing: border-box; padding: 0 12px;
        border: 2px solid var(--c, var(--divider-color)); border-radius: 14px;
        background: var(--ha-card-background, var(--card-background-color, #1c1c1c));
        display: flex; align-items: center; gap: 8px; cursor: pointer; flex-shrink: 0;
        color: var(--primary-text-color);
      }
      .rect ha-icon { --mdc-icon-size: 22px; color: var(--c); }
      .rect .t { display: flex; flex-direction: column; line-height: 1.2; }
      .rect .rn { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; }
      .rect .val { font-size: 13px; font-weight: 600; white-space: nowrap; }
      .body { display: flex; align-items: center; gap: 10px; }
      .body.modus-oben { flex-direction: column; }
      .list { display: flex; flex-direction: column; gap: 3px; font-size: 12px; min-width: 0; }
      .list.hidden { display: none; }
      .item {
        display: flex; justify-content: space-between; gap: 10px; align-items: center;
        padding: 3px 9px; border-radius: 10px; cursor: pointer; white-space: nowrap;
        background: color-mix(in srgb, var(--c) 14%, transparent);
        border-left: 3px solid var(--c);
        color: var(--primary-text-color);
        transition: opacity .3s;
      }
      .item:hover { background: color-mix(in srgb, var(--c) 26%, transparent); }
      .item .n { overflow: hidden; text-overflow: ellipsis; max-width: 130px; }
      .item .v { font-weight: 600; }
      .item.off { opacity: .45; }
      @media (max-width: 500px) {
        .circle { width: 70px; height: 70px; font-size: 12px; }
        .item .n { max-width: 90px; }
      }
    `;
  }
}

/* =========================================================================
 * KACHEL + POP-UP (Stil wie raum-karte)
 * ========================================================================= */
const efkEsc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const EFK_TILE_CSS = `
:host{display:block;height:100%}
ha-card{height:100%;min-height:170px;box-sizing:border-box;padding:16px 18px 16px;border-radius:26px;
  background:var(--raum-tile-bg,radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, #f1ede4 8%, transparent), transparent 60%),var(--ha-card-background, var(--card-background-color, #1c1c1e)));
  border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;justify-content:space-between;gap:12px;
  cursor:pointer;color:#f4f4f4;transition:border-color .3s,box-shadow .3s;user-select:none;-webkit-tap-highlight-color:transparent}
ha-card.direkt{cursor:default;justify-content:flex-start;padding:14px 14px 12px}
.top{display:flex;justify-content:space-between;align-items:flex-start}
.ico{width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;--mdc-icon-size:22px;color:#ddd;transition:.3s}
.ico.on{background:#f2cd55;color:#2b2b2b}
.meta{display:flex;gap:10px;align-items:center;font-size:13px;font-weight:600;color:#bdbdbd;--mdc-icon-size:15px;letter-spacing:.3px}
.meta span{display:flex;align-items:center;gap:4px}
.name{font-size:16px;font-weight:700;line-height:1.2}
.sub{font-size:12.5px;color:#9a9a9a;margin-top:3px}
.sub.on{color:#4fae92}
.stats{display:grid;gap:12px;margin-top:12px}
.st{min-width:0;cursor:pointer;border-radius:14px;padding:6px;margin:-6px;transition:background .2s}
.st:hover{background:rgba(255,255,255,.06)}
.st:active{transform:scale(.98)}
.sh{display:flex;align-items:center;gap:6px;font-size:12px;color:#a5a5a5;white-space:nowrap;overflow:hidden}
.si{width:22px;height:22px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:color-mix(in srgb,var(--c) 24%,transparent);color:var(--c);--mdc-icon-size:14px}
.sl{overflow:hidden;text-overflow:ellipsis}
.sv{font-size:18px;font-weight:700;margin-top:6px;letter-spacing:-.2px;white-space:nowrap}
.bar{height:5px;border-radius:3px;background:#6c6c70;margin-top:7px;overflow:hidden}
.bar i{display:block;height:100%;border-radius:3px;background:var(--c);transition:width .6s}
.dname{font-size:16px;font-weight:700;margin:0 0 6px 4px}
`;

const EFK_POPUP_CSS = `
:host{--efk-blockbg:#2a2a2d;--efk-blocksolid:#2a2a2d;--efk-inner:#232325;--efk-akzent:#f1ede4;--efk-akzent-text:#222;position:fixed;inset:0;z-index:6;color:#f2f2f2;font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,Roboto,sans-serif));-webkit-tap-highlight-color:transparent}
*{box-sizing:border-box}
button{font-family:inherit;color:inherit;cursor:pointer}
.backdrop{position:absolute;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:fade .2s ease-out}
.dlg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(var(--efk-w,720px),calc(100vw - 20px));max-height:calc(100vh - 32px);
  overflow:auto;padding:20px 22px 22px;background:var(--efk-popbg,#1d1d1f);border:1px solid rgba(255,255,255,.08);border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.6);
  animation:pop .22s ease-out;scrollbar-width:thin;scrollbar-color:#444 transparent}
@keyframes pop{from{opacity:0;transform:translate(-50%,-47%) scale(.97)}}
@keyframes fade{from{opacity:0}}
.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.title{font-size:20px;font-weight:700}
.subtitle{font-size:12.5px;color:#9a9a9a;margin-top:2px}
.x{width:38px;height:38px;border-radius:50%;border:none;background:rgba(255,255,255,.09);display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
.body{padding:14px 10px 10px;border-radius:24px;background:var(--efk-blockbg);border:1px solid rgba(255,255,255,.08);
  --ha-card-background:var(--efk-blocksolid);--card-background-color:var(--efk-blocksolid);--primary-text-color:#f2f2f2;--secondary-text-color:#a5a5a5;--divider-color:rgba(255,255,255,.12)}
@media (max-width:480px){.dlg{padding:16px 12px 14px}.body{padding:10px 4px 8px}}
/* Helle Block-Farbe: dunkle Schrift in den Blöcken */
:host(.bl-hell) .sc,:host(.bl-hell) .card,:host(.bl-hell) .body{color:#1c1c1e;border-color:rgba(0,0,0,.08);
  --primary-text-color:#1c1c1e;--secondary-text-color:rgba(0,0,0,.6);--divider-color:rgba(0,0,0,.15);--efk-grid:rgba(0,0,0,.08)}
:host(.bl-hell) .sc .t,:host(.bl-hell) .ct,:host(.bl-hell) .chr{color:#2c2c2e}
:host(.bl-hell) .sc .s,:host(.bl-hell) .gh .p,:host(.bl-hell) .ct span,:host(.bl-hell) .mixleg,:host(.bl-hell) .chip,:host(.bl-hell) .en,
:host(.bl-hell) .en.sub,:host(.bl-hell) .empty,:host(.bl-hell) .ch,:host(.bl-hell) .yl,:host(.bl-hell) .xlb,:host(.bl-hell) .leg,:host(.bl-hell) .nodata{color:rgba(0,0,0,.6)}
:host(.bl-hell) .mixleg b,:host(.bl-hell) .chip b,:host(.bl-hell) .en b,:host(.bl-hell) .en.sub b,:host(.bl-hell) .leg .more{color:#1c1c1e}
:host(.bl-hell) .sc .s.ok{color:#2e8a6f}
:host(.bl-hell) .bar,:host(.bl-hell) .mb{background:rgba(0,0,0,.09)}
:host(.bl-hell) .mixbar{background:rgba(0,0,0,.1)}
:host(.bl-hell) .gb{background:rgba(0,0,0,.07);color:#444}
:host(.bl-hell) .gb:hover{background:rgba(0,0,0,.13);color:#000}
:host(.bl-hell) .gh .gi,:host(.bl-hell) .chev,:host(.bl-hell) .en.sub .arr{color:#666}
:host(.bl-hell) .en{border-top-color:rgba(0,0,0,.07)}
:host(.bl-hell) .chip.sub,:host(.bl-hell) .rm.rest{border-color:rgba(0,0,0,.15)}
:host(.bl-hell) .rm.rest .ri{background:rgba(0,0,0,.06);color:#666}
:host(.bl-hell) .seg button{color:#1c1c1e}
:host(.bl-hell) .seg button.on{color:var(--efk-akzent-text)}
:host(.bl-hell) .cur .vl{background:rgba(0,0,0,.35)}
`;

/* Hintergrund der Kachel: Standard, Farbe oder Bild */
function efkBgStyle(c) {
  // einheitlicher HasOS-Hintergrund (HASOS-FARBEN)
  return `background:${hfKachel(c || {}).bg};`;
}
const EFK_FARBEN_OPT = {
  akzentName: "Creme",
  akzentHilfe: "Färbt die aktiven Umschalter im Pop-up (Übersicht/Fluss) und in den Verlaufs-Pop-ups (6 Std./24 Std./7 Tage). Die Schrift darauf passt sich an.",
};

/* Farben für alle Blöcke im Pop-up + Akzentfarbe (als CSS-Variablen am Pop-up) */
const EFK_FARB_KEYS = ["--efk-blockbg", "--efk-blocksolid", "--efk-inner", "--efk-akzent", "--efk-akzent-text", "--efk-popbg"];
const efkFarbOk = (f) => /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([^;{}<>"']*\)|var\(--[\w-]+\)|[a-z]+)$/i.test(String(f || "").trim());
function efkHell(farbe) {
  let m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(farbe || "").trim());
  if (!m) return false;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  const n = parseInt(h, 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}
const efkDeckkraft = (c) => {
  const d = parseFloat(c.block_deckkraft ?? 100);
  return isNaN(d) ? 100 : Math.max(0, Math.min(100, d));
};
const efkBlockHell = hfBlockHell;
function efkFarbVars(c) {
  const v = {};
  const b = hfBlock(c);
  if (b) {
    v["--efk-blockbg"] = b;
    v["--efk-blocksolid"] = /color-mix/.test(b) ? b.replace(/transparent\)$/, "#1d1d1f)") : b;
    v["--efk-inner"] = efkBlockHell(c) ? "rgba(0,0,0,.06)" : "rgba(0,0,0,.18)";
  }
  const a = hfAkzent(c);
  if (a) {
    v["--efk-akzent"] = a.farbe;
    v["--efk-akzent-text"] = a.text;
  }
  const p = hfPopup(c);
  if (p.farbe || p.bild) v["--efk-popbg"] = p.farbe || p.bild;
  return v;
}
function efkFarbenAnwenden(el, c) {
  const v = efkFarbVars(c || {});
  EFK_FARB_KEYS.forEach((k) => (v[k] ? el.style.setProperty(k, v[k]) : el.style.removeProperty(k)));
  el.classList.toggle("bl-hell", efkBlockHell(c || {}));
}

class EnergieFlussKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("energie-fluss-karte-editor");
  }

  static getStubConfig() {
    return { name: "Energie", icon: "mdi:lightning-bolt", ...EnergieFlussDiagramm.getStubConfig() };
  }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    const c = JSON.parse(JSON.stringify(config));
    c.netz = c.netz || {};
    c.zuhause = c.zuhause || {};
    c.gruppen = Array.isArray(c.gruppen) ? c.gruppen : [];
    if (!c.name && c.titel) c.name = c.titel;
    this._config = hfNorm(c);
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (e) => {
        if (this._config.direkt_anzeigen) return;
        const st = e.target.closest && e.target.closest(".st[data-key]");
        if (st) {
          e.stopPropagation();
          this._openGraph(st.dataset.key);
          return;
        }
        this._open();
      });
    }
    this._sig = null;
    this._diag = null;
    if (this._popup) this._popup.config = this._config;
    this._render();
  }

  set hass(h) {
    this._hass = h;
    if (this._config && this._config.direkt_anzeigen) {
      if (!this._diag) this._render();
      else this._diag.hass = h;
    } else {
      const sig = this._signature();
      if (sig !== this._sig) {
        this._sig = sig;
        this._render();
      }
    }
    if (this._popup) this._popup.hass = h;
    if (this._gpopup) this._gpopup.hass = h;
  }

  getCardSize() {
    return this._config && this._config.direkt_anzeigen ? 6 : 3;
  }

  getGridOptions() {
    if (this._config && this._config.direkt_anzeigen) return { columns: 12, min_columns: 6 };
    return { columns: 6, rows: 3, min_rows: 3, min_columns: 4 };
  }

  /* Berechnung wie im Diagramm */
  _watt(id) {
    return EnergieFlussDiagramm.prototype._watt.call(this, id);
  }
  _friendly(id) {
    return EnergieFlussDiagramm.prototype._friendly.call(this, id);
  }
  _compute() {
    return EnergieFlussDiagramm.prototype._compute.call(this);
  }

  _stats(d) {
    return efkKachelKeys(this._config)
      .map((key) => this._statFor(key, d))
      .filter(Boolean);
  }

  /* Wert, Farbe, Icon und Name eines Kachel-Eintrags */
  _statFor(key, d) {
    const c = this._config;
    const n = c.netz || {};
    if (key === "netz") {
      const exporting = d.exp > d.imp;
      return {
        key,
        name: n.name || "Netz",
        label: exporting ? "Einspeisung" : n.name || "Netz",
        value: d.netzOk ? (exporting ? d.exp : d.imp) : null,
        imp: d.netzOk ? d.imp : null,
        exp: d.netzOk ? d.exp : null,
        color: exporting ? n.farbe_einspeisung || EFK_DEFAULTS.netzEinspeisung : n.farbe_bezug || EFK_DEFAULTS.netzBezug,
        colorBezug: n.farbe_bezug || EFK_DEFAULTS.netzBezug,
        colorEinsp: n.farbe_einspeisung || EFK_DEFAULTS.netzEinspeisung,
        icon: n.icon || "mdi:transmission-tower",
      };
    }
    if (key === "zuhause") {
      const z = c.zuhause || {};
      return { key, name: z.name || "Zuhause", label: z.name || "Zuhause", value: d.home, color: "#c9d3ee", icon: z.icon || "mdi:home" };
    }
    const i = c.gruppen.findIndex((g, gi) => efkKey(g, gi) === key);
    if (i < 0) return null;
    const g = d.gruppen[i];
    const parent = g.parent >= 0 ? c.gruppen[g.parent] : null;
    const typ = parent ? parent.typ : g.cfg.typ;
    const name = g.cfg.name || `Gruppe ${i + 1}`;
    return {
      key,
      name,
      label: name,
      value: g.total,
      color:
        g.cfg.farbe ||
        (parent && parent.farbe) ||
        (typ === "erzeugung" ? EFK_DEFAULTS.erzeugung : EFK_DEFAULTS.verbrauch),
      icon:
        g.cfg.icon ||
        (g.cfg.art === "raum" ? "mdi:door" : typ === "erzeugung" ? "mdi:solar-power-variant" : "mdi:flash"),
    };
  }

  /* Welche Sensoren für den Verlauf eines Eintrags gebraucht werden */
  _neededIds(key) {
    if (String(key).startsWith("e:")) return [String(key).slice(2)];
    const c = this._config;
    const n = c.netz || {};
    const netzIds = [
      ...(n.entity ? [n.entity] : []),
      ...efkNetzListe(n, "bezug").map((e) => e.entity),
      ...efkNetzListe(n, "einspeisung").map((e) => e.entity),
    ];
    const ids = (ents) => (ents || []).map(efkEntityId).filter(Boolean);
    let out = [];
    if (key === "netz") out = netzIds;
    else if (key === "zuhause") {
      if (c.zuhause && c.zuhause.entity) out = [c.zuhause.entity];
      else {
        const parents = efkParents(c.gruppen);
        out = [...netzIds];
        c.gruppen.forEach((g, i) => {
          if (parents[i] < 0 && g.typ === "erzeugung") out.push(...ids(g.entities));
        });
      }
    } else {
      const g = c.gruppen.find((x, i) => efkKey(x, i) === key);
      if (g) out = ids(g.entities);
    }
    return [...new Set(out)];
  }

  _signature() {
    if (!this._hass || !this._config) return "";
    const d = this._compute();
    return [d.imp, d.exp, d.home, d.prodSum, ...d.gruppen.map((g) => g.total)]
      .map((v) => (v === null || v === undefined ? "-" : Math.round(v)))
      .join("|");
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const c = this._config;
    const h = this._hass;

    // Direkt-Modus: Diagramm in der Kachel
    if (c.direkt_anzeigen) {
      if (!h) {
        this.shadowRoot.innerHTML = `<style>${EFK_TILE_CSS}</style><ha-card class="direkt" style="${efkBgStyle(c)}"></ha-card>`;
        return;
      }
      this.shadowRoot.innerHTML = `<style>${EFK_TILE_CSS}</style><ha-card class="direkt" style="${efkBgStyle(c)}">${
        c.name ? `<div class="dname">${efkEsc(c.name)}</div>` : ""
      }</ha-card>`;
      const diag = document.createElement("energie-fluss-diagramm");
      diag.setConfig(c);
      diag.hass = h;
      this.shadowRoot.querySelector("ha-card").appendChild(diag);
      this._diag = diag;
      return;
    }

    if (!h) {
      this.shadowRoot.innerHTML = `<style>${EFK_TILE_CSS}</style><ha-card style="${efkBgStyle(c)}"></ha-card>`;
      return;
    }

    const d = this._compute();
    const stats = this._stats(d);
    const max = Math.max(1, ...stats.map((s) => Math.abs(s.value || 0)));
    const pvAn = d.prodSum >= 1;

    let sub;
    let subOn = false;
    if (!d.netzOk && !d.prodSum) sub = "Keine Daten";
    else if (d.exp > d.imp && d.exp >= 1) {
      sub = `Speist ${efkFormat(d.exp)} ins Netz ein`;
      subOn = true;
    } else if (pvAn && d.home > 0) {
      const anteil = Math.min(100, Math.round((Math.max(0, d.prodSum - d.exp) / d.home) * 100));
      sub = `PV deckt ${anteil} % des Verbrauchs`;
      subOn = true;
    } else sub = "Strom kommt aus dem Netz";

    this.shadowRoot.innerHTML = `
      <style>${EFK_TILE_CSS}</style>
      <ha-card style="${efkBgStyle(c)}">
        <div class="top">
          <div class="ico ${pvAn ? "on" : ""}"><ha-icon icon="${efkEsc(c.icon || "mdi:lightning-bolt")}"></ha-icon></div>
        </div>
        <div class="bottom">
          <div class="name">${efkEsc(c.name || "Energie")}</div>
          <div class="sub ${subOn ? "on" : ""}">${efkEsc(sub)}</div>
          <div class="stats" style="grid-template-columns:repeat(${Math.max(1, stats.length)},minmax(0,1fr))">
            ${stats
              .map(
                (s) => `
              <div class="st" data-key="${efkEsc(s.key)}" style="--c:${efkEsc(s.color)}" title="Verlauf anzeigen">
                <div class="sh"><span class="si"><ha-icon icon="${efkEsc(s.icon)}"></ha-icon></span><span class="sl">${efkEsc(s.label)}</span></div>
                <div class="sv">${efkFormat(s.value)}</div>
                <div class="bar"><i style="width:${Math.round((Math.abs(s.value || 0) / max) * 100)}%"></i></div>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </ha-card>`;
  }

  _open() {
    if (this._popup || !this._hass) return;
    const p = document.createElement("energie-fluss-popup");
    p.card = this;
    p.config = this._config;
    p.hass = this._hass;
    document.body.appendChild(p);
    this._popup = p;
  }

  _popupClosed() {
    this._popup = null;
  }

  _openGraph(key, extra) {
    if (this._gpopup || !this._hass) return;
    const p = document.createElement("energie-graph-popup");
    p.card = this;
    p.key = key;
    p.extra = extra || {};
    p.hass = this._hass;
    document.body.appendChild(p);
    this._gpopup = p;
  }

  _graphClosed() {
    this._gpopup = null;
  }

  moreInfo(entityId) {
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId };
    this.dispatchEvent(ev);
  }

  disconnectedCallback() {
    if (this._popup) this._popup.close();
    if (this._gpopup) this._gpopup.close();
  }
}

const EFK_OV_CSS = `
.dlg{width:min(var(--efk-w,940px),calc(100vw - 20px))}
.hr{display:flex;align-items:center;gap:10px}
.vseg{display:flex;gap:4px;padding:4px;border-radius:14px;background:#2a2a2d}
.vseg button{border:none;background:transparent;padding:7px 14px;border-radius:10px;font-size:13px;font-weight:700;transition:.2s}
.vseg button.on{background:var(--efk-akzent);color:var(--efk-akzent-text)}
.ov{display:flex;flex-direction:column;gap:12px}
.sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.sc{position:relative;overflow:hidden;padding:14px 16px 16px;border-radius:22px;background:var(--efk-blockbg);border:1px solid rgba(255,255,255,.06)}
.sc[data-graph]{cursor:pointer}
.sc::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 34px 34px,color-mix(in srgb,var(--c) 30%,transparent),transparent 150px)}
.sc .t{position:relative;display:flex;align-items:center;gap:10px;font-size:13px;color:#cfcfcf;font-weight:600}
.ic{width:38px;height:38px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px;background:color-mix(in srgb,var(--c) 26%,transparent);color:var(--c)}
.sc .v{position:relative;font-size:27px;font-weight:700;letter-spacing:-.5px;margin-top:14px;white-space:nowrap}
.sc .s{position:relative;font-size:12px;color:#9a9a9a;margin-top:2px}
.sc .s.ok{color:#4fae92}
.card{padding:14px 16px;border-radius:22px;background:var(--efk-blockbg);border:1px solid rgba(255,255,255,.06)}
.ct{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;font-weight:700;color:#e2e2e2;margin-bottom:12px}
.ct span{font-weight:600;color:#8f8f8f;font-size:12px}
.mixbar{display:flex;gap:3px;height:16px;border-radius:8px;overflow:hidden;background:#3a3a3e}
.mixbar i{display:block;height:100%;background:var(--c);transition:width .6s}
.mixleg{display:flex;flex-wrap:wrap;gap:6px 20px;margin-top:10px;font-size:12.5px;color:#a5a5a5}
.mixleg span{display:flex;align-items:center;gap:7px}
.mixleg b{color:#f2f2f2}
.dot{width:10px;height:10px;border-radius:3px;background:var(--c)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:12px;align-items:start}
.grid>.card,.sum>.sc{min-width:0}
.gh{display:flex;align-items:center;gap:12px;cursor:pointer}
.gh .nm{min-width:0}
.gh .n{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gh .p{font-size:12px;color:#9a9a9a;margin-top:1px}
.gh .v{margin-left:auto;font-size:21px;font-weight:700;white-space:nowrap}
.gh .gi{--mdc-icon-size:16px;color:#777}
.bar{height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:12px}
.bar i{display:block;height:100%;border-radius:3px;background:var(--c);transition:width .6s}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.chip{display:flex;gap:6px;align-items:center;padding:5px 10px;border-radius:12px;background:var(--efk-inner);font-size:12px;color:#a5a5a5;cursor:pointer}
.chip b{color:#e6e6e6;font-weight:600}
.chip.off{opacity:.5}
.rooms{display:flex;flex-direction:column;gap:6px;margin-top:12px}
.rm{border-radius:16px;background:var(--efk-inner);overflow:hidden}
.rr{display:flex;align-items:center;gap:10px;padding:9px 8px 9px 10px;cursor:pointer}
.ri{width:32px;height:32px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;--mdc-icon-size:18px;background:color-mix(in srgb,var(--c) 22%,transparent);color:var(--c)}
.rn{flex:1;min-width:0}
.rn .t1{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mb{height:4px;border-radius:2px;background:rgba(255,255,255,.07);margin-top:6px;overflow:hidden}
.mb i{display:block;height:100%;background:var(--c);border-radius:2px;transition:width .6s}
.rv{font-size:14px;font-weight:700;white-space:nowrap;min-width:64px;text-align:right}
.gb{width:30px;height:30px;flex:none;border:none;border-radius:50%;background:rgba(255,255,255,.07);display:flex;align-items:center;justify-content:center;--mdc-icon-size:16px;color:#bdbdbd}
.gb:hover{background:rgba(255,255,255,.14);color:#fff}
.chev{display:flex;--mdc-icon-size:18px;color:#777;transition:transform .2s}
.rm.open .chev{transform:rotate(180deg)}
.ents{display:none;padding:0 12px 8px 52px}
.rm.open .ents{display:block}
.en{display:flex;justify-content:space-between;gap:10px;padding:6px 0;font-size:12.5px;color:#bdbdbd;border-top:1px solid rgba(255,255,255,.05);cursor:pointer}
.en span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.en b{color:#e6e6e6;font-weight:600;white-space:nowrap}
.en.off{opacity:.45}
.en.sub{border-top:none;padding:3px 0 3px 18px;font-size:12px;color:#9a9a9a}
.en.sub b{color:#bdbdbd;font-weight:500}
.en.sub .arr{font-style:normal;color:#666;margin-right:6px}
.chip.sub{background:transparent;border:1px dashed rgba(255,255,255,.12)}
.rm.rest{background:transparent;border:1px dashed rgba(255,255,255,.1)}
.rm.rest .rr{cursor:default}
.rm.rest .ri{background:rgba(255,255,255,.06);color:#888}
.empty{font-size:12.5px;color:#777;margin-top:10px}
@media (max-width:600px){.grid{grid-template-columns:minmax(0,1fr)}.sum{gap:8px}.sc{padding:12px}.sum{grid-template-columns:1fr 1fr}.sc .v{font-size:22px}.vseg button{padding:7px 10px}}
`;

class EnergieFlussPopup extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = new Set();
  }

  set hass(h) {
    this._hass = h;
    if (this._diag) this._diag.hass = h;
    if (this._ovEl) this._renderOv();
  }

  set config(c) {
    this._config = c;
    if (this._diag) {
      this._diag.setConfig(c);
      if (this._hass) this._diag.hass = this._hass;
    }
    if (this._ovEl) {
      this._head();
      this._sig = null;
      this._renderOv();
    }
  }
  get config() {
    return this._config;
  }

  connectedCallback() {
    const r = this.shadowRoot;
    this._view = this._config && this._config.popup_ansicht === "fluss" ? "fluss" : "uebersicht";
    r.innerHTML = `<style>${EFK_POPUP_CSS}${EFK_OV_CSS}</style>
      <div class="backdrop" data-act="close"></div>
      <div class="dlg" role="dialog" aria-modal="true">
        <div class="head">
          <div><div class="title"></div><div class="subtitle"></div></div>
          <div class="hr">
            <div class="vseg">
              <button data-act="view" data-v="uebersicht">Übersicht</button>
              <button data-act="view" data-v="fluss">Fluss</button>
            </div>
            <button class="x" data-act="close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
        </div>
        <div class="ov"></div>
        <div class="body"></div>
      </div>`;
    this._ovEl = r.querySelector(".ov");
    this._bodyEl = r.querySelector(".body");
    this._head();

    r.addEventListener("click", (e) => {
      const el = e.target.closest && e.target.closest("[data-act],[data-graph],[data-mi]");
      if (!el) return;
      if (el.dataset.act === "close") return this.close();
      if (el.dataset.act === "view") {
        this._view = el.dataset.v;
        this._applyView();
        return;
      }
      if (el.dataset.act === "toggle") {
        const k = el.dataset.k;
        if (this._open.has(k)) this._open.delete(k);
        else this._open.add(k);
        const rm = el.closest(".rm");
        if (rm) rm.classList.toggle("open", this._open.has(k));
        return;
      }
      if (el.dataset.graph) {
        e.stopPropagation();
        if (this.card) this.card._openGraph(el.dataset.graph);
        return;
      }
      if (el.dataset.mi) {
        e.stopPropagation();
        if (this.card) {
          const col = getComputedStyle(el).getPropertyValue("--c").trim();
          this.card._openGraph("e:" + el.dataset.mi, { name: el.dataset.name, color: col });
        }
      }
    });
    this._key = (e) => {
      if (e.key !== "Escape") return;
      if (this.card && this.card._gpopup) return; // erst den Verlauf schließen
      this.close();
    };
    window.addEventListener("keydown", this._key);
    this._applyView();
  }

  _applyView() {
    const r = this.shadowRoot;
    r.querySelectorAll(".vseg button").forEach((b) => b.classList.toggle("on", b.dataset.v === this._view));
    const fluss = this._view === "fluss";
    this._ovEl.style.display = fluss ? "none" : "";
    this._bodyEl.style.display = fluss ? "" : "none";
    if (fluss && !this._diag) {
      const diag = document.createElement("energie-fluss-diagramm");
      diag.onMoreInfo = (id) => this.card && this.card._openGraph("e:" + id, {});
      diag.setConfig(this._config);
      if (this._hass) diag.hass = this._hass;
      this._bodyEl.appendChild(diag);
      this._diag = diag;
    }
    if (!fluss) {
      this._sig = null;
      this._renderOv();
    }
  }

  _head() {
    const r = this.shadowRoot;
    if (!r || !this._config) return;
    const t = r.querySelector(".title");
    if (t) t.textContent = this._config.name || "Energie";
    const s = r.querySelector(".subtitle");
    if (s) s.textContent = "Aktueller Energiefluss";
    if (this._config.popup_breite) this.style.setProperty("--efk-w", this._config.popup_breite);
    else this.style.removeProperty("--efk-w");
    efkFarbenAnwenden(this, this._config);
  }

  /* ---------- Übersicht ---------- */
  _renderOv() {
    if (!this._ovEl || !this.card || !this._hass || this._view === "fluss") return;
    const card = this.card;
    const c = card._config;
    const d = card._compute();
    const rnd = (v) => (v === null || v === undefined ? "-" : Math.round(v));
    const sig = [
      d.imp,
      d.exp,
      d.home,
      d.prodSum,
      ...d.gruppen.flatMap((g) => [
        g.total,
        ...g.items.flatMap((i) => [i.w, ...(i.subs || []).map((u) => u.w)]),
        ...g.raeume.map((x) => x.total),
      ]),
    ]
      .map(rnd)
      .join("|");
    if (sig === this._sig) return;
    this._sig = sig;

    const E = efkEsc;
    const F = efkFormat;
    const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
    const n = c.netz || {};
    const fB = n.farbe_bezug || EFK_DEFAULTS.netzBezug;
    const fE = n.farbe_einspeisung || EFK_DEFAULTS.netzEinspeisung;
    const home = Math.max(0, d.home || 0);
    const exporting = d.exp > d.imp && d.exp >= 1;
    const pvToHome = Math.max(0, d.prodSum - d.exp);
    const top = d.gruppen.map((g, i) => ({ g, i })).filter(({ g }) => g.parent < 0);
    const prod = top.filter(({ g }) => g.cfg.typ === "erzeugung");
    const cons = top.filter(({ g }) => g.cfg.typ !== "erzeugung");
    const pvColor = (prod[0] && card._statFor(efkKey(prod[0].g.cfg, prod[0].i), d).color) || EFK_DEFAULTS.erzeugung;
    const autark = pct(pvToHome, home);

    /* Zusammenfassung */
    const tile = (o) => `
      <div class="sc" style="--c:${E(o.color)}" ${o.graph ? `data-graph="${E(o.graph)}"` : ""}>
        <div class="t"><div class="ic"><ha-icon icon="${E(o.icon)}"></ha-icon></div>${E(o.label)}</div>
        <div class="v">${o.value}</div>
        <div class="s ${o.ok ? "ok" : ""}">${E(o.sub)}</div>
      </div>`;
    const tiles = efkLeisteKeys(c)
      .map((key) => {
        if (key === "netz") {
          return tile({
            color: exporting ? fE : fB,
            icon: n.icon || "mdi:transmission-tower",
            label: n.name || "Netz",
            value: d.netzOk ? F(exporting ? d.exp : d.imp) : "–",
            sub: exporting ? "Einspeisung ins Netz" : "Bezug aus dem Netz",
            ok: exporting,
            graph: "netz",
          });
        }
        if (key === "zuhause") {
          return tile({
            color: "#c9d3ee",
            icon: (c.zuhause && c.zuhause.icon) || "mdi:home",
            label: (c.zuhause && c.zuhause.name) || "Zuhause",
            value: F(d.home),
            sub: "Verbrauch gesamt",
            graph: "zuhause",
          });
        }
        if (key === "autarkie") {
          return tile({
            color: "#4fae92",
            icon: "mdi:leaf",
            label: "Autarkie",
            value: `${autark} %`,
            sub: "aus eigener Erzeugung",
            ok: autark > 0,
          });
        }
        const i = c.gruppen.findIndex((g, gi) => efkKey(g, gi) === key);
        if (i < 0) return "";
        const g = d.gruppen[i];
        const st = card._statFor(key, d);
        const parent = g.parent >= 0 ? c.gruppen[g.parent] : null;
        const isProd = (parent ? parent.typ : g.cfg.typ) === "erzeugung";
        let sub;
        if (isProd) sub = (g.total || 0) >= 1 ? "Erzeugung jetzt" : "Keine Erzeugung";
        else sub = home > 0 && g.total !== null ? `${pct(Math.max(0, g.total), home)} % vom Hausverbrauch` : "Verbrauch";
        return tile({
          color: st.color,
          icon: st.icon,
          label: st.name,
          value: F(g.total),
          sub,
          ok: isProd && (g.total || 0) >= 1,
          graph: key,
        });
      })
      .filter(Boolean);

    /* Woher kommt der Strom? */
    const srcTotal = pvToHome + d.imp;
    let mix = `<div class="card">
      <div class="ct">Woher kommt der Strom?<span>${F(home)} Verbrauch</span></div>
      <div class="mixbar">
        ${pvToHome >= 1 ? `<i style="--c:${E(pvColor)};width:${pct(pvToHome, srcTotal)}%"></i>` : ""}
        ${d.imp >= 1 ? `<i style="--c:${E(fB)};width:${pct(d.imp, srcTotal)}%"></i>` : ""}
      </div>
      <div class="mixleg">
        ${prod.length ? `<span style="--c:${E(pvColor)}"><i class="dot"></i>Eigene Erzeugung <b>${F(pvToHome)}</b> · ${pct(pvToHome, srcTotal)} %</span>` : ""}
        <span style="--c:${E(fB)}"><i class="dot"></i>Aus dem Netz <b>${F(d.imp)}</b> · ${pct(d.imp, srcTotal)} %</span>
        ${exporting ? `<span style="--c:${E(fE)}"><i class="dot"></i>Überschuss ins Netz <b>${F(d.exp)}</b></span>` : ""}
      </div>
    </div>`;

    /* Gruppen-Karten */
    const chips = (items) =>
      items.length
        ? `<div class="chips">${items
            .map(
              (it) =>
                `<div class="chip ${it.w === null || Math.abs(it.w) < 1 ? "off" : ""}" data-mi="${E(it.id)}" data-name="${E(it.name)}">${E(it.name)} <b>${F(it.w)}</b></div>` +
                (it.subs || [])
                  .map(
                    (u) =>
                      `<div class="chip sub ${u.w === null || Math.abs(u.w) < 1 ? "off" : ""}" data-mi="${E(u.id)}" data-name="${E(u.name)}" title="Unterpunkt – wird nicht mitgerechnet">↳ ${E(u.name)} <b>${F(u.w)}</b></div>`
                  )
                  .join("")
            )
            .join("")}</div>`
        : "";

    const roomRow = (o) => `
      <div class="rm ${o.rest ? "rest" : ""} ${this._open.has(o.k) ? "open" : ""}" style="--c:${E(o.color)}">
        <div class="rr" ${o.rest || !o.items.length ? "" : `data-act="toggle" data-k="${E(o.k)}"`}>
          <div class="ri"><ha-icon icon="${E(o.icon)}"></ha-icon></div>
          <div class="rn"><div class="t1">${E(o.name)}</div><div class="mb"><i style="width:${o.share}%"></i></div></div>
          <div class="rv">${F(o.value)}</div>
          ${o.graph ? `<button class="gb" data-graph="${E(o.graph)}" title="Verlauf"><ha-icon icon="mdi:chart-areaspline"></ha-icon></button>` : ""}
          ${!o.rest && o.items.length ? `<span class="chev"><ha-icon icon="mdi:chevron-down"></ha-icon></span>` : ""}
        </div>
        ${
          o.items.length
            ? `<div class="ents">${o.items
                .map(
                  (it) =>
                    `<div class="en ${it.w === null || Math.abs(it.w) < 1 ? "off" : ""}" data-mi="${E(it.id)}" data-name="${E(it.name)}"><span>${E(it.name)}</span><b>${F(it.w)}</b></div>` +
                    (it.subs || [])
                      .map(
                        (u) =>
                          `<div class="en sub ${u.w === null || Math.abs(u.w) < 1 ? "off" : ""}" data-mi="${E(u.id)}" data-name="${E(u.name)}" title="Unterpunkt – wird nicht mitgerechnet"><span><i class="arr">↳</i>${E(u.name)}</span><b>${F(u.w)}</b></div>`
                      )
                      .join("")
                )
                .join("")}</div>`
            : ""
        }
      </div>`;

    const groupCard = ({ g, i }) => {
      const key = efkKey(g.cfg, i);
      const st = card._statFor(key, d);
      const isProd = g.cfg.typ === "erzeugung";
      const total = g.total;
      const children = d.gruppen
        .map((x, xi) => ({ x, xi }))
        .filter(({ x }) => x.parent === i)
        .map(({ x, xi }) => {
          const k = efkKey(x.cfg, xi);
          const s2 = card._statFor(k, d);
          return { k, name: s2.name, icon: s2.icon, color: s2.color, value: x.total, items: x.items, graph: k };
        });
      // alte, verschachtelte Räume
      g.raeume.forEach((r, ri) =>
        children.push({
          k: `${key}~${ri}`,
          name: r.cfg.name || `Raum ${ri + 1}`,
          icon: r.cfg.icon || "mdi:door",
          color: r.cfg.farbe || st.color,
          value: r.total,
          items: r.items,
        })
      );
      const roomsSum = children.reduce((s, x) => s + Math.max(0, x.value || 0), 0);
      const base = Math.max(1, total || 0, roomsSum);
      let rows = children.map((x) => roomRow({ ...x, share: pct(Math.max(0, x.value || 0), base) }));
      const rest = (total || 0) - roomsSum;
      if (children.length && total !== null && rest >= 5) {
        rows.push(
          roomRow({
            k: key + "~rest",
            rest: true,
            name: "Sonstiges (nicht zugeordnet)",
            icon: "mdi:dots-horizontal",
            color: st.color,
            value: rest,
            items: [],
            share: pct(rest, base),
          })
        );
      }
      const sub = isProd
        ? d.prodSum > 0 && prod.length > 1
          ? `${pct(Math.max(0, total || 0), d.prodSum)} % der Erzeugung`
          : "Erzeugung"
        : home > 0 && total !== null
        ? `${pct(Math.max(0, total), home)} % vom Hausverbrauch`
        : "Verbrauch";
      const barPct = isProd ? pct(Math.max(0, total || 0), Math.max(d.prodSum, 1)) : pct(Math.max(0, total || 0), Math.max(home, 1));
      return `
        <div class="card" style="--c:${E(st.color)}">
          <div class="gh" data-graph="${E(key)}" title="Verlauf anzeigen">
            <div class="ic"><ha-icon icon="${E(st.icon)}"></ha-icon></div>
            <div class="nm"><div class="n">${E(st.name)}</div><div class="p">${E(sub)}</div></div>
            <div class="v">${F(total)}</div>
            <ha-icon class="gi" icon="mdi:chart-areaspline"></ha-icon>
          </div>
          <div class="bar"><i style="width:${barPct}%"></i></div>
          ${chips(g.items)}
          ${rows.length ? `<div class="rooms">${rows.join("")}</div>` : ""}
        </div>`;
    };

    const cards = [...prod, ...cons].map(groupCard).join("");
    this._ovEl.innerHTML = `
      ${tiles.length ? `<div class="sum">${tiles.join("")}</div>` : ""}
      ${mix}
      ${cards ? `<div class="grid">${cards}</div>` : `<div class="card empty">Noch keine Stockwerke oder Räume eingerichtet.</div>`}`;
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this._key);
  }

  close() {
    if (this.card) this.card._popupClosed();
    this.remove();
  }
}

/* =========================================================================
 * VERLAUFS-POP-UP (Graph wie bei der Heizung der raum-karte)
 * ========================================================================= */
const EFK_GRAPH_CSS = `
.dlg{width:min(var(--efk-gw,560px),calc(100vw - 20px))}
.hl{display:flex;align-items:center;gap:12px;min-width:0}
.hl .title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hb{display:flex;gap:8px;flex:none}
.hi{width:42px;height:42px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:22px;
  background:color-mix(in srgb,var(--c) 26%,transparent);color:var(--c)}
.card{padding:12px 16px;border-radius:22px;background:var(--efk-blockbg);border:1px solid rgba(255,255,255,.06)}
.chart{padding-bottom:12px}
.ch{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#a5a5a5;margin-bottom:10px;min-height:22px}
.chr{display:flex;align-items:center;gap:8px;color:#cfcfcf;font-weight:600}
.plotw{display:flex;gap:8px}
.ylw{position:relative;width:46px;flex:none}
.yl{position:absolute;right:0;transform:translateY(-50%);font-size:10.5px;color:#8a8a8a;white-space:nowrap}
.plot{position:relative;flex:1;touch-action:pan-y;cursor:crosshair}
.plot svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}
.cur{display:none;position:absolute;top:0;bottom:0;pointer-events:none}
.cur .vl{position:absolute;top:0;bottom:0;left:0;width:1px;background:rgba(255,255,255,.35)}
.cur .dt{position:absolute;left:0;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3px color-mix(in srgb,var(--c) 30%,transparent)}
.cur .tip{position:absolute;top:-4px;left:8px;padding:6px 9px;border-radius:10px;background:#f1ede4;color:#222;font-size:11.5px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.4);z-index:2}
.cur .tip.left{left:auto;right:8px}
.cur .tip b{font-size:13px}
.cur .tip span{color:#666;margin-left:4px}
.cur .tip div{color:#555;margin-top:1px}
.xlw{position:relative;height:16px;margin:6px 0 0 54px}
.xlb{position:absolute;transform:translateX(-50%);font-size:10.5px;color:#8a8a8a;white-space:nowrap}
.xlb.end{right:0;transform:none}
.leg{display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:11px;color:#8f8f8f;margin:8px 0 0 54px}
.leg span{display:flex;align-items:center;gap:6px}
.leg i{display:inline-block;width:14px;height:0;border-top:2px solid var(--c)}
.leg i.l2{border-top:2px dashed var(--c2)}
.leg .more{margin-left:auto;color:#cfcfcf;font-weight:600}
.nodata{display:flex;align-items:center;justify-content:center;font-size:12px;color:#777}
.seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;margin-top:12px;border-radius:16px;background:var(--efk-inner)}
.seg button{border:none;background:transparent;padding:9px 0;border-radius:12px;font-size:13px;font-weight:700;transition:.2s}
.seg button.on{background:var(--efk-akzent);color:var(--efk-akzent-text)}
`;

class EnergieGraphPopup extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._h = 24;
    this._raw = null;
  }

  set hass(h) {
    this._hass = h;
    if (this._dlg) this._head();
  }

  connectedCallback() {
    const r = this.shadowRoot;
    r.innerHTML = `<style>${EFK_POPUP_CSS}${EFK_GRAPH_CSS}</style>
      <div class="backdrop" data-act="close"></div>
      <div class="dlg" role="dialog" aria-modal="true">
        <div class="head">
          <div class="hl"><div class="hi"><ha-icon></ha-icon></div><div><div class="title"></div><div class="subtitle"></div></div></div>
          <div class="hb">
            ${String(this.key).startsWith("e:") ? `<button class="x" data-act="details" title="Home-Assistant-Einstellungen"><ha-icon icon="mdi:cog-outline"></ha-icon></button>` : ""}
            <button class="x" data-act="close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
        </div>
        <div class="card chart"></div>
      </div>`;
    this._dlg = r.querySelector(".dlg");
    this._chartEl = r.querySelector(".chart");
    const c = this.card && this.card._config;
    if (c && c.graph_breite) this.style.setProperty("--efk-gw", c.graph_breite);
    efkFarbenAnwenden(this, c);

    r.addEventListener("click", (e) => {
      const el = e.target.closest && e.target.closest("[data-act]");
      if (!el) return;
      if (el.dataset.act === "close") this.close();
      else if (el.dataset.act === "details") {
        const id = String(this.key).slice(2);
        const card = this.card;
        this.close();
        if (card) card.moreInfo(id);
      } else if (el.dataset.act === "range") {
        const hh = Number(el.dataset.h);
        if (hh !== this._h) {
          this._h = hh;
          this._raw = null;
          this._renderChart();
          this._load();
        }
      }
    });
    r.addEventListener("pointermove", (e) => {
      if (e.target.closest && e.target.closest(".plot")) this._scrub(e);
    });
    r.addEventListener("pointerdown", (e) => {
      if (e.target.closest && e.target.closest(".plot")) this._scrub(e);
    });
    r.addEventListener("pointerout", (e) => {
      const from = e.target.closest && e.target.closest(".plot");
      if (from && !(e.relatedTarget && from.contains(e.relatedTarget))) this._unscrub();
    });
    this._key = (e) => {
      if (e.key === "Escape") this.close();
    };
    window.addEventListener("keydown", this._key);
    this._timer = setInterval(() => this._load(), 5 * 60e3);

    this._head();
    this._renderChart();
    this._load();
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this._key);
    clearInterval(this._timer);
  }

  close() {
    if (this.card) this.card._graphClosed();
    this.remove();
  }

  _now() {
    const key = String(this.key);
    if (key.startsWith("e:")) {
      const id = key.slice(2);
      const st = this._hass && this._hass.states[id];
      const ex = this.extra || {};
      return {
        key,
        name: ex.name || (st && st.attributes.friendly_name) || id,
        value: this.card._watt(id),
        color: ex.color || "#f0a55a",
        icon: (st && st.attributes.icon) || ex.icon || "mdi:flash",
      };
    }
    return this.card._statFor(this.key, this.card._compute()) || {};
  }

  _head() {
    const s = this._now();
    const r = this.shadowRoot;
    this.style.setProperty("--c", s.color || "#f0a55a");
    if (this.key === "netz") {
      this.style.setProperty("--c", s.colorBezug);
      this.style.setProperty("--c2", s.colorEinsp);
    }
    r.querySelector(".hi ha-icon").setAttribute("icon", s.icon || "mdi:flash");
    r.querySelector(".title").textContent = s.name || "";
    let sub = `Aktuell ${efkFormat(s.value)}`;
    if (this.key === "netz") {
      sub = s.exp > s.imp ? `Aktuell ${efkFormat(s.exp)} Einspeisung` : `Aktuell ${efkFormat(s.imp)} Bezug`;
    }
    r.querySelector(".subtitle").textContent = sub;
  }

  /* ---------- Daten laden ---------- */
  async _load() {
    const hass = this._hass;
    if (!hass || !this.card) return;
    const ids = this.card._neededIds(this.key);
    const hours = this._h;
    const req = (this._req = (this._req || 0) + 1);
    const start = new Date(Date.now() - hours * 3600e3 - (hours === 168 ? 2 : 0.5) * 3600e3).toISOString();
    const raw = {};
    if (!ids.length) {
      this._raw = raw;
      this._renderChart();
      return;
    }
    // 1. Statistik (leicht, bereits als Mittelwerte)
    try {
      const st = await hass.callWS({
        type: "recorder/statistics_during_period",
        start_time: start,
        statistic_ids: ids,
        period: hours === 168 ? "hour" : "5minute",
        types: ["mean"],
        units: { power: "W" },
      });
      ids.forEach((id) => {
        const arr = st && st[id];
        if (arr && arr.length) {
          raw[id] = arr
            .map((p) => ({ t: typeof p.start === "number" ? p.start : Date.parse(p.start), v: p.mean }))
            .filter((p) => p.v !== null && p.v !== undefined && !isNaN(p.t));
          if (!raw[id].length) delete raw[id];
        }
      });
    } catch (e) {
      /* weiter mit Verlauf */
    }
    // 2. Verlauf für Sensoren ohne Statistik
    const missing = ids.filter((id) => !raw[id]);
    if (missing.length) {
      try {
        const res = await hass.callWS({
          type: "history/history_during_period",
          start_time: start,
          entity_ids: missing,
          minimal_response: true,
          no_attributes: true,
          significant_changes_only: false,
        });
        missing.forEach((id) => {
          const stNow = hass.states[id];
          const u = String((stNow && stNow.attributes.unit_of_measurement) || "").toLowerCase();
          const f = u === "kw" ? 1000 : u === "mw" ? 1e6 : 1;
          raw[id] = ((res && res[id]) || [])
            .map((p) => ({ t: (p.lu ?? p.lc ?? 0) * 1000, v: parseFloat(p.s) * f }))
            .filter((p) => !isNaN(p.v) && p.t > 0);
        });
      } catch (e) {
        console.warn("energie-fluss-karte: Verlauf konnte nicht geladen werden", e);
      }
    }
    if (req !== this._req) return;
    this._raw = raw;
    this._renderChart();
  }

  /* Zeitreihe berechnen: an jedem Zeitpunkt dieselbe Rechnung wie auf der Kachel */
  _series() {
    const raw = this._raw || {};
    const card = this.card;
    const hours = this._h;
    const t1 = Date.now();
    const t0 = t1 - hours * 3600e3;
    const step = hours === 168 ? 3600e3 : hours === 6 ? 120e3 : 300e3;
    const ids = Object.keys(raw);
    if (!ids.length) return [];
    const idx = {};
    ids.forEach((id) => {
      raw[id].sort((a, b) => a.t - b.t);
      idx[id] = -1;
    });
    const cur = {};
    const ctx = {
      _config: card._config,
      _hass: this._hass,
      _watt: (id) => (cur[id] === undefined ? null : cur[id]),
      _friendly: () => "",
    };
    const out = [];
    for (let t = t0; t <= t1; t += step) {
      ids.forEach((id) => {
        const a = raw[id];
        while (idx[id] + 1 < a.length && a[idx[id] + 1].t <= t) idx[id]++;
        cur[id] = idx[id] >= 0 ? a[idx[id]].v : undefined;
      });
      if (String(this.key).startsWith("e:")) {
        const v = cur[String(this.key).slice(2)];
        if (v !== undefined) out.push({ t, v });
        continue;
      }
      const d = EnergieFlussDiagramm.prototype._compute.call(ctx);
      const s = card._statFor(this.key, d);
      if (!s) continue;
      if (this.key === "netz") out.push({ t, v: s.imp, v2: s.exp });
      else out.push({ t, v: s.value });
    }
    // aktueller Wert als letzter Punkt
    const now = this._now();
    if (this.key === "netz") out.push({ t: t1, v: now.imp, v2: now.exp });
    else out.push({ t: t1, v: now.value });
    return out.filter((p) => p.v !== null && p.v !== undefined && !isNaN(p.v));
  }

  _axisLabel(v, big) {
    if (big) return `${(v / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} kW`;
    return `${Math.round(v).toLocaleString("de-DE")} W`;
  }

  _renderChart() {
    const el = this._chartEl;
    if (!el) return;
    const hours = this._h;
    const H = 190;
    const title = hours === 6 ? "Letzte 6 Stunden" : hours === 168 ? "Letzte 7 Tage" : "Letzte 24 Stunden";
    const head = (right) => `<div class="ch"><span>${title}</span><span class="chr">${right}</span></div>`;
    const ranges = `<div class="seg">${[
      [6, "6 Std."],
      [24, "24 Std."],
      [168, "7 Tage"],
    ]
      .map(([v, l]) => `<button class="${hours === v ? "on" : ""}" data-act="range" data-h="${v}">${l}</button>`)
      .join("")}</div>`;

    if (!this._raw) {
      el.innerHTML = `${head("")}<div class="nodata" style="height:${H}px">Lade Verlauf …</div>${ranges}`;
      this._cd = null;
      return;
    }
    const pts = this._series();
    if (pts.length < 2) {
      el.innerHTML = `${head("")}<div class="nodata" style="height:${H}px">Keine Daten</div>${ranges}`;
      this._cd = null;
      return;
    }

    const isNetz = this.key === "netz";
    const hasExp = isNetz && pts.some((p) => (p.v2 || 0) >= 1);
    const W = 440;
    const t1 = Date.now();
    const t0 = t1 - hours * 3600e3;
    const vals = pts.map((p) => p.v).concat(hasExp ? pts.map((p) => p.v2 || 0) : []);
    const vmin = Math.min(...pts.map((p) => p.v));
    const vmax = Math.max(...pts.map((p) => p.v));

    // schöne Achse
    let lo = Math.min(0, ...vals);
    let hi = Math.max(...vals);
    if (hi - lo < 10) hi = lo + 10;
    const raw = (hi - lo) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const stepY = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
    lo = Math.floor(lo / stepY) * stepY;
    hi = Math.ceil(hi / stepY) * stepY;
    const kw = Math.max(Math.abs(lo), Math.abs(hi)) >= 2000;
    const yf = (v) => 1 - (v - lo) / (hi - lo);
    const xf = (t) => (Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0);
    const Y = (v) => (yf(v) * H).toFixed(1);
    const X = (t) => (xf(t) * W).toFixed(1);

    const line = (key) => {
      let d = `M ${X(pts[0].t)} ${Y(pts[0][key] || 0)}`;
      for (const p of pts) d += ` L ${X(p.t)} ${Y(p[key] || 0)}`;
      return d;
    };
    const d1 = line("v");
    const area = `${d1} L ${X(pts[pts.length - 1].t)} ${Y(lo)} L ${X(pts[0].t)} ${Y(lo)} Z`;
    const d2 = hasExp ? line("v2") : "";

    let grid = "";
    let ylab = "";
    for (let v = lo; v <= hi + 1e-9; v += stepY) {
      grid += `<line x1="0" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--efk-grid,rgba(255,255,255,.07))" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
      ylab += `<div class="yl" style="top:${yf(v) * 100}%">${this._axisLabel(v, kw)}</div>`;
    }

    let xlab = "";
    const dayN = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    if (hours === 168) {
      const dd = new Date(t0);
      dd.setHours(24, 0, 0, 0);
      for (let t = dd.getTime(); t < t1; t += 86400e3) {
        const f = xf(t);
        if (f > 0.03 && f < 0.97) xlab += `<div class="xlb" style="left:${f * 100}%">${dayN[new Date(t).getDay()]}</div>`;
      }
    } else {
      const stepH = hours === 6 ? 1 : 3;
      const dd = new Date(t0);
      dd.setMinutes(0, 0, 0);
      dd.setHours(Math.ceil((dd.getHours() + 1) / stepH) * stepH);
      for (let t = dd.getTime(); t < t1; t += stepH * 3600e3) {
        const f = xf(t);
        if (f > 0.04 && f < 0.93)
          xlab += `<div class="xlb" style="left:${f * 100}%">${String(new Date(t).getHours()).padStart(2, "0")}:00</div>`;
      }
    }
    xlab += `<div class="xlb end">jetzt</div>`;

    // Energie im Zeitraum (kWh)
    const kwh = (key) => {
      let e = 0;
      for (let i = 1; i < pts.length; i++) e += (Math.max(0, pts[i - 1][key] || 0) * (pts[i].t - pts[i - 1].t)) / 3600e3;
      return (e / 1000).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    };

    this._cd = { pts, t0, t1, lo, hi, hours, hasExp };
    const n1 = isNetz ? "Bezug" : this._now().name || "Leistung";

    el.innerHTML = `${head(`↓ ${efkFormat(vmin)} &nbsp; ↑ ${efkFormat(vmax)}`)}
      <div class="plotw">
        <div class="ylw">${ylab}</div>
        <div class="plot" style="height:${H}px">
          <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
            <defs><linearGradient id="efk-ga" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style="stop-color:var(--c);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--c);stop-opacity:.05"/>
            </linearGradient></defs>
            ${grid}
            <path d="${area}" fill="url(#efk-ga)"/>
            ${d2 ? `<path d="${d2}" fill="none" style="stroke:var(--c2)" stroke-dasharray="5 4" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>` : ""}
            <path d="${d1}" fill="none" style="stroke:var(--c)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
          </svg>
          <div class="cur"><div class="vl"></div><div class="dt"></div><div class="tip"></div></div>
        </div>
      </div>
      <div class="xlw">${xlab}</div>
      <div class="leg"><span><i></i>${efkEsc(n1)}</span>${hasExp ? `<span><i class="l2"></i>Einspeisung</span>` : ""}
        <span class="more">≈ ${kwh("v")} kWh${hasExp ? ` · ${kwh("v2")} kWh eingespeist` : ""}</span></div>
      ${ranges}`;
  }

  _scrub(e) {
    const plot = e.target.closest(".plot");
    const cd = this._cd;
    if (!plot || !cd) return;
    const r = plot.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const t = cd.t0 + f * (cd.t1 - cd.t0);
    let i = cd.pts.findIndex((p) => p.t > t);
    if (i === -1) i = cd.pts.length;
    const p = cd.pts[Math.max(0, i - 1)];
    if (!p) return;
    const dt = new Date(t);
    const hhmm = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
    const day =
      cd.hours === 168 || dt.toDateString() !== new Date().toDateString()
        ? `${["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][dt.getDay()]} `
        : "";
    const cur = plot.querySelector(".cur");
    cur.style.display = "block";
    cur.style.left = `${f * 100}%`;
    cur.querySelector(".dt").style.top = `${(1 - (p.v - cd.lo) / (cd.hi - cd.lo)) * 100}%`;
    const tip = cur.querySelector(".tip");
    tip.innerHTML = `<b>${efkFormat(p.v)}</b>${
      cd.hasExp && (p.v2 || 0) >= 1 ? ` <span>Einspeisung ${efkFormat(p.v2)}</span>` : ""
    }<div>${day}${hhmm} Uhr</div>`;
    tip.classList.toggle("left", f > 0.6);
  }

  _unscrub() {
    const cur = this.shadowRoot.querySelector(".plot .cur");
    if (cur) cur.style.display = "none";
  }
}

/* =========================================================================
 * EDITOR
 * ========================================================================= */
class EnergieFlussKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = new Set([0]);
    this._openRooms = new Set();
    this._rendering = false;
  }

  set hass(hass) {
    this._hass = hass;
    this.shadowRoot
      .querySelectorAll("ha-entity-picker, ha-icon-picker")
      .forEach((p) => (p.hass = hass));
    if (!this._rendered && this._config) this._render();
  }

  setConfig(config) {
    const s = JSON.stringify(config);
    if (this._rendered && s === this._lastFired) return;
    this._config = JSON.parse(s);
    this._config.netz = this._config.netz || {};
    this._config.zuhause = this._config.zuhause || {};
    this._config.gruppen = Array.isArray(this._config.gruppen) ? this._config.gruppen : [];
    this._render();
  }

  _fire() {
    const cfg = JSON.parse(JSON.stringify(this._config));
    if (cfg.netz) {
      ["bezug_entities", "einspeisung_entities"].forEach((k) => {
        if (Array.isArray(cfg.netz[k])) {
          cfg.netz[k] = cfg.netz[k].filter((e) => e && e.entity !== undefined);
          if (!cfg.netz[k].length) delete cfg.netz[k];
        }
      });
    }
    (cfg.gruppen || []).forEach((g) => {
      if (Array.isArray(g.raeume) && !g.raeume.length) delete g.raeume;
      (g.entities || []).forEach((e) => {
        if (e && Array.isArray(e.unter) && !e.unter.length) delete e.unter;
      });
    });
    this._lastFired = JSON.stringify(cfg);
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config: cfg }, bubbles: true, composed: true })
    );
  }

  _set(obj, key, val) {
    if (val === "" || val === undefined || val === null || val === false) delete obj[key];
    else obj[key] = val;
  }

  async _ensurePickers() {
    if (customElements.get("ha-entity-picker") && customElements.get("ha-icon-picker")) return;
    try {
      const helpers = await window.loadCardHelpers();
      const c = await helpers.createCardElement({ type: "entities", entities: [] });
      if (c && c.constructor && c.constructor.getConfigElement) {
        await c.constructor.getConfigElement();
      }
    } catch (e) {
      /* Fallback auf normale Eingabefelder */
    }
  }

  async _render() {
    if (!this._config || !this._hass) return;
    if (this._rendering) {
      this._again = true;
      return;
    }
    this._rendering = true;
    await this._ensurePickers();
    this._rendering = false;
    this._rendered = true;

    const c = this._config;
    const root = this.shadowRoot;
    root.innerHTML = "";

    const style = document.createElement("style");
    style.textContent = EnergieFlussKarteEditor.styles;
    root.appendChild(style);

    // Datalist als Fallback
    const dl = document.createElement("datalist");
    dl.id = "efk-ents";
    Object.keys(this._hass.states)
      .sort()
      .forEach((id) => {
        const o = document.createElement("option");
        o.value = id;
        dl.appendChild(o);
      });
    root.appendChild(dl);

    const ver = document.createElement("div");
    ver.className = "version";
    ver.textContent = `Energie-Fluss-Karte v${EFK_VERSION}`;
    root.appendChild(ver);

    /* --- Allgemein --- */
    const allg = this._section("Kachel");
    if (c.titel && !c.name) {
      c.name = c.titel;
      delete c.titel;
    }
    allg.appendChild(
      this._grid([
        this._text("Name", c.name || "", (v) => {
          this._set(c, "name", v);
          this._fire();
        }, "Energie"),
        this._iconPicker("Icon", c.icon, (v) => {
          this._set(c, "icon", v);
          this._fire();
        }),
      ])
    );
    allg.appendChild(
      this._grid([
        this._text("Pop-up-Breite", c.popup_breite || "", (v) => {
          this._set(c, "popup_breite", v);
          this._fire();
        }, "940px"),
        document.createElement("div"),
      ])
    );

    allg.appendChild(
      this._grid([
        this._select(
          "Pop-up öffnet mit",
          c.popup_ansicht || "uebersicht",
          [
            ["uebersicht", "Übersicht"],
            ["fluss", "Fluss-Diagramm"],
          ],
          (v) => {
            if (v === "uebersicht") delete c.popup_ansicht;
            else c.popup_ansicht = v;
            this._fire();
          }
        ),
        document.createElement("div"),
      ])
    );
    allg.appendChild(
      this._check("Diagramm direkt im Dashboard anzeigen (ohne Kachel und Pop-up)", !!c.direkt_anzeigen, (v) => {
        this._set(c, "direkt_anzeigen", v);
        this._fire();
      })
    );
    const kh = document.createElement("div");
    kh.className = "subhead";
    kh.textContent = "Auf der Kachel anzeigen";
    allg.appendChild(kh);
    const aktiv = efkKachelKeys(c);
    const optionen = [
      ["netz", (c.netz && c.netz.name) || "Netz"],
      ["zuhause", (c.zuhause && c.zuhause.name) || "Zuhause"],
      ...c.gruppen.map((g, i) => [efkKey(g, i), g.name || `Gruppe ${i + 1}`]),
    ];
    optionen.forEach(([key, label]) => {
      allg.appendChild(
        this._check(label, aktiv.includes(key), (v) => {
          let liste = efkKachelKeys(c).filter((k) => k !== key);
          if (v) liste.push(key);
          const reihenfolge = optionen.map((o) => o[0]);
          liste.sort((a, b) => reihenfolge.indexOf(a) - reihenfolge.indexOf(b));
          c.kachel = liste;
          this._fire();
        })
      );
    });

    const lh = document.createElement("div");
    lh.className = "subhead";
    lh.textContent = "Oben im Pop-up anzeigen";
    allg.appendChild(lh);
    const optLeiste = [
      ["netz", (c.netz && c.netz.name) || "Netz"],
      ["zuhause", (c.zuhause && c.zuhause.name) || "Zuhause"],
      ["autarkie", "Autarkie"],
      ...c.gruppen.map((g, i) => [efkKey(g, i), g.name || `Gruppe ${i + 1}`]),
    ];
    const aktivL = efkLeisteKeys(c);
    optLeiste.forEach(([key, label]) => {
      allg.appendChild(
        this._check(label, aktivL.includes(key), (v) => {
          let liste = efkLeisteKeys(c).filter((k) => k !== key);
          if (v) liste.push(key);
          const reihenfolge = optLeiste.map((o) => o[0]);
          liste.sort((a, b) => reihenfolge.indexOf(a) - reihenfolge.indexOf(b));
          c.popup_leiste = liste;
          this._fire();
        })
      );
    });
    root.appendChild(allg);

    /* --- Farben (einheitlich für alle HasOS-Karten) --- */
    if (!this._farben) {
      this._farben = document.createElement("hasos-farben-editor");
      this._farben.addEventListener("farben-changed", (e) => {
        hfUebernehmenIn(this._config, e.detail.werte, EFK_FARBEN_OPT);
        this._fire();
      });
    }
    this._farben.optionen = EFK_FARBEN_OPT;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    root.appendChild(this._farben);

    /* --- Netz --- */
    const n = c.netz;
    const netz = this._section("Netz");
    netz.appendChild(
      this._hint("Entweder ein Sensor (+ Bezug / − Einspeisung) oder getrennte Sensoren für Bezug und Einspeisung.")
    );
    netz.appendChild(
      this._grid([
        this._text("Name", n.name || "", (v) => {
          this._set(n, "name", v);
          this._fire();
        }, "Netz"),
        this._iconPicker("Icon", n.icon, (v) => {
          this._set(n, "icon", v);
          this._fire();
        }),
      ])
    );
    netz.appendChild(
      this._entityPicker("Netz-Leistung (kombiniert)", n.entity, (v) => {
        this._set(n, "entity", v);
        this._fire();
      })
    );
    netz.appendChild(
      this._check("Vorzeichen umkehren (wenn Einspeisung positiv ist)", !!n.invertieren, (v) => {
        this._set(n, "invertieren", v);
        this._fire();
      })
    );
    // Alte Einzelfelder in Listen übernehmen
    ["bezug", "einspeisung"].forEach((art) => {
      if (n[art + "_entity"]) {
        n[art + "_entities"] = n[art + "_entities"] || [];
        n[art + "_entities"].unshift({ entity: n[art + "_entity"] });
        delete n[art + "_entity"];
      }
    });
    n.bezug_entities = n.bezug_entities || [];
    n.einspeisung_entities = n.einspeisung_entities || [];

    const bh = document.createElement("div");
    bh.className = "subhead";
    bh.textContent = "Bezug (getrennt) – werden zusammengerechnet";
    netz.appendChild(bh);
    this._entityList(netz, n.bezug_entities, false, () => {
      if (!n.bezug_entities.length) delete n.bezug_entities;
    });

    const eh = document.createElement("div");
    eh.className = "subhead";
    eh.textContent = "Einspeisung (getrennt) – werden zusammengerechnet";
    netz.appendChild(eh);
    this._entityList(netz, n.einspeisung_entities, false, () => {
      if (!n.einspeisung_entities.length) delete n.einspeisung_entities;
    });
    const sp = document.createElement("div");
    sp.style.height = "10px";
    netz.appendChild(sp);
    netz.appendChild(
      this._grid([
        this._color("Farbe Bezug", n.farbe_bezug || EFK_DEFAULTS.netzBezug, (v) => {
          this._set(n, "farbe_bezug", v);
          this._fire();
        }),
        this._color("Farbe Einspeisung", n.farbe_einspeisung || EFK_DEFAULTS.netzEinspeisung, (v) => {
          this._set(n, "farbe_einspeisung", v);
          this._fire();
        }),
      ])
    );
    root.appendChild(netz);

    /* --- Zuhause --- */
    const z = c.zuhause;
    const home = this._section("Zuhause");
    home.appendChild(this._hint("Ohne Sensor wird der Hausverbrauch berechnet: Bezug − Einspeisung + Erzeugung."));
    home.appendChild(
      this._grid([
        this._text("Name", z.name || "", (v) => {
          this._set(z, "name", v);
          this._fire();
        }, "Zuhause"),
        this._iconPicker("Icon", z.icon, (v) => {
          this._set(z, "icon", v);
          this._fire();
        }),
      ])
    );
    home.appendChild(
      this._entityPicker("Hausverbrauch (optional)", z.entity, (v) => {
        this._set(z, "entity", v);
        this._fire();
      })
    );
    root.appendChild(home);

    /* --- Gruppen: Stockwerke & Räume --- */
    let changed = false;
    c.gruppen.forEach((g) => {
      if (!g.id) {
        g.id = this._newId();
        changed = true;
      }
    });
    // Alte, in Gruppen verschachtelte Räume in eigene Raum-Einträge umwandeln
    for (let i = 0; i < c.gruppen.length; i++) {
      const g = c.gruppen[i];
      if (Array.isArray(g.raeume)) {
        const kids = g.raeume.map((r) => ({
          id: this._newId(),
          art: "raum",
          verbunden_mit: g.id,
          name: r.name,
          icon: r.icon,
          farbe: r.farbe,
          einzel_anzeige: r.einzel_anzeige || "klick",
          entities: r.entities || [],
        }));
        delete g.raeume;
        c.gruppen.splice(i + 1, 0, ...kids);
        i += kids.length;
        changed = true;
      }
    }
    if (changed) this._fire();

    const gs = this._section("Stockwerke & Räume");
    gs.appendChild(
      this._hint(
        "Stockwerke sind rund und mit Zuhause verbunden. Räume sind eckig und können mit einem Stockwerk verbunden werden. Der Verbrauch der Räume wird nicht zum Stockwerk dazugezählt."
      )
    );
    c.gruppen.forEach((g, gi) => gs.appendChild(this._groupEditor(g, gi)));
    const addS = this._button("+ Stockwerk / Gruppe hinzufügen", "add", () => {
      c.gruppen.push({
        id: this._newId(),
        art: "stockwerk",
        name: "Neues Stockwerk",
        typ: "verbrauch",
        position: "oben",
        icon: "mdi:home-floor-1",
        farbe: EFK_DEFAULTS.verbrauch,
        einzel_anzeige: "neben",
        entities: [],
      });
      this._open = new Set([c.gruppen.length - 1]);
      this._fire();
      this._render();
    });
    const addR = this._button("+ Raum hinzufügen", "add", () => {
      const erstes = c.gruppen.find((x) => x.art !== "raum" && x.typ !== "erzeugung");
      const neu = {
        id: this._newId(),
        art: "raum",
        name: "Neuer Raum",
        icon: "mdi:door",
        einzel_anzeige: "klick",
        entities: [],
      };
      if (erstes) neu.verbunden_mit = erstes.id;
      c.gruppen.push(neu);
      this._open = new Set([c.gruppen.length - 1]);
      this._fire();
      this._render();
    });
    const btns = this._grid([addS, addR]);
    gs.appendChild(btns);
    root.appendChild(gs);

    if (this._again) {
      this._again = false;
      this._render();
    }
  }

  _groupEditor(g, gi) {
    const c = this._config;
    g.entities = g.entities || [];
    const det = document.createElement("details");
    det.className = "gruppe";
    det.open = this._open.has(gi);
    det.style.setProperty("--c", g.farbe || EFK_DEFAULTS.verbrauch);
    det.addEventListener("toggle", () => {
      if (det.open) this._open.add(gi);
      else this._open.delete(gi);
    });

    const sum = document.createElement("summary");
    const title = document.createElement("span");
    title.className = "gtitle";
    title.textContent = this._groupTitle(g);
    const tools = document.createElement("span");
    tools.className = "tools";
    tools.append(
      this._iconBtn("mdi:arrow-up", "Nach oben", gi === 0, () => this._move(c.gruppen, gi, -1, true)),
      this._iconBtn("mdi:arrow-down", "Nach unten", gi === c.gruppen.length - 1, () =>
        this._move(c.gruppen, gi, 1, true)
      ),
      this._iconBtn("mdi:delete", "Löschen", false, () => {
        c.gruppen.splice(gi, 1);
        this._open = new Set();
        this._openRooms.clear();
        this._fire();
        this._render();
      })
    );
    sum.append(title, tools);
    det.appendChild(sum);

    const box = document.createElement("div");
    box.className = "gbox";

    box.appendChild(
      this._grid([
        this._text("Name", g.name || "", (v) => {
          this._set(g, "name", v);
          title.textContent = this._groupTitle(g);
          this._fire();
        }),
        this._iconPicker("Icon", g.icon, (v) => {
          this._set(g, "icon", v);
          this._fire();
        }),
      ])
    );
    const isRaum = g.art === "raum";
    const stockwerke = c.gruppen.filter((x) => x !== g && x.art !== "raum");
    const verbunden = isRaum && stockwerke.some((x) => x.id === g.verbunden_mit);

    // Zeile 1: Art + Position (immer sichtbar)
    const posOptions = [
      ["oben", "Oben"],
      ["unten", "Unten"],
      ["links", "Links"],
      ["rechts", "Rechts"],
    ];
    box.appendChild(
      this._grid([
        this._select(
          "Art",
          isRaum ? "raum" : "stockwerk",
          [
            ["stockwerk", "Stockwerk / Gruppe (rund)"],
            ["raum", "Raum (eckig, runde Ecken)"],
          ],
          (v) => {
            g.art = v;
            if (v !== "raum") delete g.verbunden_mit;
            this._fire();
            this._render();
          }
        ),
        verbunden
          ? this._select(
              "Position am Stockwerk",
              g.position || "",
              [["", "Automatisch (vom Haus weg)"], ...posOptions],
              (v) => {
                this._set(g, "position", v);
                this._fire();
              }
            )
          : this._select("Position", g.position || "oben", posOptions, (v) => {
              g.position = v;
              this._fire();
            }),
      ])
    );

    // Zeile 2: Verbunden mit (nur Raum) + Typ (nicht bei verbundenen Räumen)
    const typSelect = this._select(
      "Typ",
      g.typ || "verbrauch",
      [
        ["erzeugung", "Erzeugung (fließt zum Haus)"],
        ["verbrauch", "Verbrauch (fließt vom Haus)"],
      ],
      (v) => {
        g.typ = v;
        this._fire();
      }
    );
    const zeile2 = [];
    if (isRaum) {
      zeile2.push(
        this._select(
          "Verbunden mit",
          g.verbunden_mit || "",
          [["", "— direkt mit Zuhause —"], ...stockwerke.map((x) => [x.id, x.name || "Stockwerk"])],
          (v) => {
            this._set(g, "verbunden_mit", v);
            this._fire();
            this._render();
          }
        )
      );
    }
    if (!verbunden) zeile2.push(typSelect);
    if (zeile2.length === 1) zeile2.push(document.createElement("div"));
    box.appendChild(this._grid(zeile2));

    box.appendChild(
      this._grid([
        this._select(
          "Einzelwerte",
          g.einzel_anzeige || (isRaum ? "klick" : "neben"),
          [
            ["neben", "Neben der Form"],
            ["oben", "Über der Form"],
            ["klick", "Per Klick ausklappen"],
            ["aus", "Ausblenden"],
          ],
          (v) => {
            g.einzel_anzeige = v;
            this._fire();
          }
        ),
        this._color("Farbe", g.farbe || EFK_DEFAULTS.verbrauch, (v) => {
          g.farbe = v;
          det.style.setProperty("--c", v);
          this._fire();
        }),
      ])
    );

    const lt = document.createElement("div");
    lt.className = "subhead";
    lt.textContent = "Entitäten (werden zusammengerechnet)";
    box.appendChild(lt);

    this._entityList(box, g.entities, true, null);

    det.appendChild(box);
    return det;
  }

  /* Liste von Entitäten mit breitem Auswahlfeld (volle Breite),
   * darunter Anzeigename (optional) und Werkzeuge. */
  _entityList(parent, arr, withName, onEmpty) {
    arr.forEach((e, ei) => {
      if (typeof e === "string") arr[ei] = e = { entity: e };
      const row = document.createElement("div");
      row.className = "erow" + (withName ? "" : " noname");

      const picker = this._entityPicker("", e.entity, (v) => {
        this._set(e, "entity", v);
        this._fire();
      });
      picker.classList.add("ep");
      row.appendChild(picker);

      if (withName) {
        const name = this._text("Anzeigename", e.name || "", (v) => {
          this._set(e, "name", v);
          this._fire();
        }, "Anzeigename (optional)");
        name.classList.add("en");
        row.appendChild(name);
      }

      const tools = document.createElement("div");
      tools.className = "etools";
      tools.append(
        this._iconBtn(
          "mdi:swap-vertical",
          e.invertieren ? "Vorzeichen wird umgekehrt" : "Vorzeichen umkehren",
          false,
          () => {
            this._set(e, "invertieren", !e.invertieren);
            this._fire();
            this._render();
          },
          !!e.invertieren
        ),
        this._iconBtn("mdi:arrow-up", "Nach oben", ei === 0, () => this._move(arr, ei, -1)),
        this._iconBtn("mdi:arrow-down", "Nach unten", ei === arr.length - 1, () => this._move(arr, ei, 1)),
        this._iconBtn("mdi:close", "Entfernen", false, () => {
          arr.splice(ei, 1);
          if (!arr.length && onEmpty) onEmpty();
          this._fire();
          this._render();
        })
      );
      if (withName) {
        tools.prepend(
          this._iconBtn("mdi:subdirectory-arrow-right", "Unterpunkt hinzufügen (wird nicht mitgerechnet)", false, () => {
            e.unter = e.unter || [];
            e.unter.push({ entity: "" });
            this._fire();
            this._render();
          })
        );
      }
      row.appendChild(tools);
      parent.appendChild(row);

      // Unterpunkte (nur Anzeige)
      if (withName && Array.isArray(e.unter) && e.unter.length) {
        const box = document.createElement("div");
        box.className = "subbox";
        const lab = document.createElement("div");
        lab.className = "sublabel";
        lab.textContent = `Unterpunkte von „${e.name || e.entity || "Entität"}“ – nur Anzeige, werden nicht mitgerechnet`;
        box.appendChild(lab);
        e.unter.forEach((u, ui) => {
          if (typeof u === "string") e.unter[ui] = u = { entity: u };
          const sr = document.createElement("div");
          sr.className = "erow sub";
          const sp = this._entityPicker("", u.entity, (v) => {
            this._set(u, "entity", v);
            this._fire();
          });
          sp.classList.add("ep");
          sr.appendChild(sp);
          const sn = this._text("Anzeigename", u.name || "", (v) => {
            this._set(u, "name", v);
            this._fire();
          }, "Anzeigename (optional)");
          sn.classList.add("en");
          sr.appendChild(sn);
          const st = document.createElement("div");
          st.className = "etools";
          st.append(
            this._iconBtn("mdi:arrow-up", "Nach oben", ui === 0, () => this._move(e.unter, ui, -1)),
            this._iconBtn("mdi:arrow-down", "Nach unten", ui === e.unter.length - 1, () => this._move(e.unter, ui, 1)),
            this._iconBtn("mdi:close", "Unterpunkt entfernen", false, () => {
              e.unter.splice(ui, 1);
              if (!e.unter.length) delete e.unter;
              this._fire();
              this._render();
            })
          );
          sr.appendChild(st);
          box.appendChild(sr);
        });
        parent.appendChild(box);
      }
    });

    parent.appendChild(
      this._button("+ Entität hinzufügen", "add small", () => {
        arr.push({ entity: "" });
        this._fire();
        this._render();
      })
    );
  }

  _newId() {
    return "g" + Math.random().toString(36).slice(2, 8);
  }

  _groupTitle(g) {
    const ne = (g.entities || []).length;
    const gruppen = (this._config && this._config.gruppen) || [];
    let art;
    if (g.art === "raum") {
      const p = gruppen.find((x) => x.id === g.verbunden_mit && x.art !== "raum");
      art = p ? `Raum → ${p.name || "Stockwerk"}` : "Raum";
    } else {
      const nk = gruppen.filter((x) => x.art === "raum" && x.verbunden_mit === g.id).length;
      art = nk ? `Stockwerk · ${nk} Raum${nk === 1 ? "" : "e"}` : "Stockwerk";
    }
    return `${g.name || "Gruppe"} · ${art} · ${ne} Entität${ne === 1 ? "" : "en"}`;
  }

  _move(arr, i, dir, isGroup) {
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    if (isGroup) {
      this._openRooms.clear();
      const wasOpen = this._open.has(i);
      const otherOpen = this._open.has(j);
      this._open.delete(i);
      this._open.delete(j);
      if (wasOpen) this._open.add(j);
      if (otherOpen) this._open.add(i);
    }
    this._fire();
    this._render();
  }

  /* ---------- Bausteine ---------- */
  _section(title) {
    const s = document.createElement("div");
    s.className = "section";
    const h = document.createElement("div");
    h.className = "stitle";
    h.textContent = title;
    s.appendChild(h);
    return s;
  }

  _hint(text) {
    const d = document.createElement("div");
    d.className = "hint";
    d.textContent = text;
    return d;
  }

  _grid(children) {
    const d = document.createElement("div");
    d.className = "grid";
    children.forEach((ch) => d.appendChild(ch));
    return d;
  }

  _field(label, input) {
    const l = document.createElement("label");
    l.className = "field";
    const s = document.createElement("span");
    s.textContent = label;
    l.append(s, input);
    return l;
  }

  _text(label, value, onChange, placeholder) {
    const i = document.createElement("input");
    i.type = "text";
    i.value = value || "";
    if (placeholder) i.placeholder = placeholder;
    i.addEventListener("change", () => onChange(i.value.trim()));
    return this._field(label, i);
  }

  _select(label, value, options, onChange) {
    const s = document.createElement("select");
    options.forEach(([v, t]) => {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = t;
      if (v === value) o.selected = true;
      s.appendChild(o);
    });
    s.addEventListener("change", () => onChange(s.value));
    return this._field(label, s);
  }

  _color(label, value, onChange) {
    const i = document.createElement("input");
    i.type = "color";
    i.value = /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#888888";
    i.addEventListener("change", () => onChange(i.value));
    return this._field(label, i);
  }

  _farbe(label, value, onChange, placeholder) {
    const w = document.createElement("div");
    w.className = "farbwahl";
    const p = document.createElement("input");
    p.type = "color";
    p.value = /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#888888";
    const t = document.createElement("input");
    t.type = "text";
    t.value = value || "";
    if (placeholder) t.placeholder = placeholder;
    p.addEventListener("change", () => {
      t.value = p.value;
      onChange(p.value);
    });
    t.addEventListener("change", () => {
      const v = t.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(v)) p.value = v;
      onChange(v);
    });
    w.append(p, t);
    return this._field(label, w);
  }

  _check(label, value, onChange) {
    const l = document.createElement("label");
    l.className = "check";
    const i = document.createElement("input");
    i.type = "checkbox";
    i.checked = !!value;
    i.addEventListener("change", () => onChange(i.checked));
    const s = document.createElement("span");
    s.textContent = label;
    l.append(i, s);
    return l;
  }

  _entityPicker(label, value, onChange) {
    if (customElements.get("ha-entity-picker")) {
      const p = document.createElement("ha-entity-picker");
      p.hass = this._hass;
      p.value = value || "";
      p.label = label;
      p.allowCustomEntity = true;
      p.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        onChange((ev.detail && ev.detail.value) || "");
      });
      const w = document.createElement("div");
      w.className = "pickwrap";
      w.appendChild(p);
      return w;
    }
    const i = document.createElement("input");
    i.type = "text";
    i.value = value || "";
    i.placeholder = "sensor.…";
    i.setAttribute("list", "efk-ents");
    i.addEventListener("change", () => onChange(i.value.trim()));
    return this._field(label, i);
  }

  _iconPicker(label, value, onChange) {
    if (customElements.get("ha-icon-picker")) {
      const p = document.createElement("ha-icon-picker");
      p.hass = this._hass;
      p.value = value || "";
      p.label = label;
      p.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        onChange((ev.detail && ev.detail.value) || "");
      });
      const w = document.createElement("div");
      w.className = "pickwrap";
      w.appendChild(p);
      return w;
    }
    return this._text(label, value, onChange, "mdi:…");
  }

  _button(text, cls, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn " + (cls || "");
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
  }

  _iconBtn(icon, title, disabled, onClick, active) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ibtn" + (active ? " active" : "");
    b.title = title;
    b.disabled = !!disabled;
    const i = document.createElement("ha-icon");
    i.setAttribute("icon", icon);
    b.appendChild(i);
    b.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onClick();
    });
    return b;
  }

  static get styles() {
    return `
      :host { display: block; }
      .version { font-size: 12px; font-weight: 600; color: var(--primary-color); text-align: right; margin-bottom: 8px; }
      .section { margin-bottom: 18px; }
      .stitle { font-size: 15px; font-weight: 600; margin: 0 0 8px; color: var(--primary-text-color); }
      .subhead { font-size: 13px; font-weight: 600; margin: 12px 0 6px; color: var(--secondary-text-color); }
      .hint { font-size: 12px; color: var(--secondary-text-color); margin-bottom: 8px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; align-items: end; }
      .field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
      .field input[type=text], .field select {
        font: inherit; font-size: 14px; color: var(--primary-text-color);
        background: var(--input-fill-color, var(--secondary-background-color));
        border: 1px solid var(--divider-color); border-radius: 8px; padding: 9px 10px; box-sizing: border-box; width: 100%;
      }
      .field input[type=color] { width: 100%; height: 40px; border: 1px solid var(--divider-color); border-radius: 8px; background: none; padding: 2px; box-sizing: border-box; cursor: pointer; }
      .farbwahl { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 8px; align-items: center; }
      .check { display: flex; gap: 8px; align-items: center; font-size: 13px; color: var(--primary-text-color); margin-bottom: 10px; cursor: pointer; }
      .pickwrap { margin-bottom: 10px; }
      .grid .pickwrap { margin-bottom: 0; }
      details.gruppe {
        border: 1px solid var(--divider-color); border-left: 4px solid var(--c);
        border-radius: 12px; margin-bottom: 10px; overflow: hidden;
      }
      details.gruppe summary {
        list-style: none; display: flex; align-items: center; justify-content: space-between;
        padding: 8px 10px; cursor: pointer; font-weight: 600; color: var(--primary-text-color);
        background: color-mix(in srgb, var(--c) 10%, transparent);
      }
      details.gruppe summary::-webkit-details-marker { display: none; }
      details.raum {
        border: 1px solid var(--divider-color); border-left: 4px solid var(--c);
        border-radius: 10px; margin-bottom: 8px; overflow: hidden;
      }
      details.raum summary {
        list-style: none; display: flex; align-items: center; justify-content: space-between;
        padding: 6px 8px; cursor: pointer; font-weight: 600; font-size: 14px; color: var(--primary-text-color);
        background: color-mix(in srgb, var(--c) 8%, transparent);
      }
      details.raum summary::-webkit-details-marker { display: none; }
      .grid .btn.small { height: 40px; }
      .gtitle { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .tools, .etools { display: flex; gap: 2px; flex-shrink: 0; }
      .gbox { padding: 12px 10px 10px; }
      .erow {
        display: grid; grid-template-columns: 1fr auto; gap: 6px 8px; align-items: center;
        padding: 8px; margin-bottom: 8px; border-radius: 10px;
        border: 1px solid var(--divider-color);
        background: color-mix(in srgb, var(--secondary-background-color) 40%, transparent);
      }
      .erow .ep { grid-column: 1 / -1; width: 100%; }
      .subbox { margin: -4px 0 10px 26px; padding-left: 10px; border-left: 2px dashed var(--divider-color); }
      .sublabel { font-size: 11.5px; color: var(--secondary-text-color); margin: 2px 0 6px; }
      .erow.sub { border-style: dashed; background: transparent; }
      .erow .ep ha-entity-picker { display: block; width: 100%; }
      .erow.noname .etools { grid-column: 1 / -1; justify-self: end; }
      .erow .pickwrap { margin-bottom: 0; }
      .erow .field span { display: none; }
      .pickwrap ha-entity-picker, .pickwrap ha-icon-picker { display: block; width: 100%; }
      .btn {
        font: inherit; font-size: 14px; border: 1px dashed var(--divider-color); border-radius: 10px;
        padding: 9px 12px; width: 100%; background: none; color: var(--primary-color); cursor: pointer;
      }
      .btn:hover { background: color-mix(in srgb, var(--primary-color) 10%, transparent); }
      .btn.small { padding: 7px 10px; font-size: 13px; }
      .ibtn {
        border: none; background: none; color: var(--secondary-text-color); cursor: pointer;
        width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
      }
      .ibtn ha-icon { --mdc-icon-size: 18px; }
      .ibtn:hover:not(:disabled) { background: var(--secondary-background-color); color: var(--primary-text-color); }
      .ibtn:disabled { opacity: .3; cursor: default; }
      .ibtn.active { color: var(--primary-color); }
      @media (max-width: 450px) {
        .grid { grid-template-columns: 1fr; }
        .erow { grid-template-columns: 1fr; }
      }
    `;
  }
}

__hasosDefine("energie-fluss-diagramm", EnergieFlussDiagramm);
__hasosDefine("energie-fluss-popup", EnergieFlussPopup);
__hasosDefine("energie-graph-popup", EnergieGraphPopup);
__hasosDefine("energie-fluss-karte", EnergieFlussKarte);
__hasosDefine("energie-fluss-karte-editor", EnergieFlussKarteEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "energie-fluss-karte",
  name: "Energie-Fluss-Karte",
  description: "Kachel mit Netz, PV und Verbrauch – Klick öffnet den Energiefluss als Pop-up.",
  preview: true,
});

console.info(
  `%c ENERGIE-FLUSS-KARTE %c v${EFK_VERSION} `,
  "color:#fff;background:#ff5722;font-weight:700;border-radius:4px 0 0 4px",
  "color:#ff5722;background:#1c1c1c;border-radius:0 4px 4px 0"
);

  __hasosKarten.push("energie-fluss-karte 2.9.0");
} catch (e) {
  console.error("HasOS: energie-fluss-karte konnte nicht geladen werden", e);
}

/* ===== frei-raster-ansicht v3.5.0 ===== */
try {
/*
 * frei-raster-ansicht.js  –  eigener Ansichtstyp für Home Assistant
 *
 * Karten wie gewohnt über "+" hinzufügen, im Bearbeitungsmodus frei auf einem
 * feinen Raster verschieben und in der Größe ändern. Lücken sind erlaubt.
 *
 * Das PC-Raster hat eine FESTE Zellgröße in Pixeln (zellen_breite x zeilen_hoehe).
 * Karten sind dadurch bei jeder Fenstergröße gleich groß. Ist das Fenster zu
 * schmal, kann seitlich gescrollt werden.
 * Außerhalb des Bearbeitungsmodus wird der Block aller Karten mittig
 * ausgerichtet (leere Spalten links/rechts entfallen, Abstände zwischen den
 * Karten und ihre Positionen zueinander bleiben gleich).
 *
 * Handy: Standard = alle Karten in voller Breite untereinander (Reihenfolge wie
 * am PC, von oben links nach unten rechts), einfach nach unten scrollen.
 * Mit "mobil_frei: true" kann das Handy ein eigenes freies Layout bekommen.
 *
 * Zwei getrennte Layouts:
 *   - PC     (Fenster breiter als mobil_unter)  -> view_layout: spalte/zeile/breite/hoehe
 *   - Handy  (Fenster schmaler als mobil_unter) -> view_layout.mobil: spalte/zeile/breite/hoehe
 * Ohne eigenes Handy-Layout stehen die Karten am Handy automatisch untereinander.
 *
 * Datei:      /config/www/frei-raster-ansicht.js
 * Ressource:  /local/frei-raster-ansicht.js   (JavaScript-Modul)
 * Ansicht:    type: custom:frei-raster-ansicht
 */

const FRA_VERSION = "3.5.0";

class FreiRasterAnsicht extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cards = [];
    this._pending = {};   // lokale Positionen bis die neue Konfig da ist
    this._computed = [];  // berechnete Positionen (auch automatische)
    this._raf = null;
    this._built = false;
    this._profile = null;
  }

  /* ---------- Properties von Home Assistant ---------- */

  setConfig(config) {
    this._cfg = {
      zellen_breite: 20,    // feste Breite einer Rasterzelle am PC in px
      mobil_spalten: 12,    // Raster Handy (nur bei mobil_frei: true)
      mobil_frei: false,    // false = Handy: Karten untereinander | true = eigenes freies Handy-Layout
      mobil_unter: 800,     // unter dieser Breite gilt das Handy-Layout (0 = nie)
      zeilen_hoehe: 16,
      abstand: 8,
      rand: 12,
      max_breite: 0,
      mittig: true,         // außerhalb des Bearbeitungsmodus Karten mittig ausrichten
      std_breite: 16,       // Breite neuer Karten am PC in Zellen (16 x 20 px = 320 px)
      raster_farbe: "rgba(255,255,255,0.07)",
      ...config,
    };
    this._schedule();
  }
  set hass(h) { this._hass = h; }
  set lovelace(l) { this._lovelace = l; this._schedule(); }
  get lovelace() { return this._lovelace; }
  set index(i) { this._index = i; this._schedule(); }
  set cards(c) { this._cards = c || []; this._pending = {}; this._schedule(); }
  set badges(b) { this._badges = b || []; }
  set narrow(n) { this._narrow = n; this._schedule(); }
  set isStrategy(v) { this._isStrategy = v; }

  connectedCallback() {
    this._onWin = this._onWin || (() => this._onResize());
    window.addEventListener("resize", this._onWin);
    this._schedule();
  }
  disconnectedCallback() {
    window.removeEventListener("resize", this._onWin);
    if (this._ro) { this._ro.disconnect(); this._ro = null; this._built = false; }
  }

  /* ---------- Hilfen ---------- */

  get _edit() { return !!(this._lovelace && this._lovelace.editMode); }
  get _mobil() { return this._profile === "mobil"; }
  get _stack() { return this._mobil && !this._cfg.mobil_frei; }
  // Am PC gibt es keine feste Spaltenzahl – das Raster geht nach rechts beliebig weiter
  get _cols() { return this._mobil ? this._cfg.mobil_spalten : 100000; }
  get _stdW() { return this._mobil ? this._cfg.mobil_spalten : this._cfg.std_breite; }

  _viewConf() {
    const l = this._lovelace;
    return (l && l.config && l.config.views && l.config.views[this._index]) || {};
  }

  _fire(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  _toast(message) { this._fire("hass-notification", { message }); }

  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this._render(); });
  }

  _profileFor(width) {
    const c = this._cfg;
    // Bildschirmbreite zählt – nicht die (evtl. durch das Raster verbreiterte) Fläche
    const w = window.innerWidth || document.documentElement.clientWidth || width;
    return c.mobil_unter > 0 && w < c.mobil_unter ? "mobil" : "pc";
  }

  /* ---------- Aufbau ---------- */

  _buildShell() {
    const c = this._cfg;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; width:100%; max-width:100vw; min-width:0; overflow:hidden; box-sizing:border-box; }
        .outer { padding: ${c.rand}px; box-sizing:border-box; overflow-x:auto; }
        .outer.stack { overflow-x:hidden; }
        .grid.stack { display:flex; flex-direction:column; gap:${c.abstand}px; background:none !important; width:auto !important; min-height:0 !important; }
        .grid.stack .item { position:relative !important; left:auto !important; top:auto !important; width:auto !important; height:auto !important; }
        .grid.stack .item > :first-child, .grid.stack .item > :first-child > * { height:auto; }
        .grid.stack .item { overflow:visible !important; }
        .grid.stack .rs { display:none; }
        .grid.stack .ov { cursor:default; touch-action:auto; }
        .grid.stack .add { position:relative !important; left:auto !important; top:auto !important; width:auto !important; order:999999; }
        .wrap { position:relative; margin:0 auto; min-width:0; }
        .grid { position:relative; min-height: 120px; }
        .grid.raster {
          background-image:
            linear-gradient(to right, var(--fra-line) 1px, transparent 1px),
            linear-gradient(to bottom, var(--fra-line) 1px, transparent 1px);
          background-size: var(--fra-cell) var(--fra-row);
        }
        .item { position:absolute; box-sizing:border-box; }
        .item > * { display:block; }
        .item.fixh > :first-child { height:100%; }
        /* Karte füllt ihren Kasten exakt -> überall gleicher Abstand */
        .item.fixh > :first-child > * { height:100%; display:block; box-sizing:border-box; }
        .grid:not(.edit) .item.fixh {
          overflow:hidden;
          border-radius: var(--ha-card-border-radius, 16px);
        }

        .ov {
          position:absolute; inset:-2px; z-index:5;
          border:2px dashed var(--primary-color, #03a9f4); border-radius:16px;
          background: rgba(0,0,0,0.001);
          cursor:grab; touch-action:none;
        }
        .ov.active { cursor:grabbing; background: rgba(3,169,244,0.15); }
        .tools { position:absolute; top:6px; right:6px; display:flex; gap:4px; }
        .tools button, .add, .topbtn {
          border:none; cursor:pointer; color:#fff;
          background: rgba(30,30,30,0.85);
          display:flex; align-items:center; justify-content:center;
        }
        .tools button { width:32px; height:32px; border-radius:50%; }
        .tools button:hover { background: var(--primary-color, #03a9f4); }
        .tools button.del:hover { background: #e53935; }
        .rs {
          position:absolute; right:-2px; bottom:-2px; width:28px; height:28px;
          border-radius:0 0 16px 0; background: var(--primary-color, #03a9f4);
          cursor:nwse-resize; touch-action:none; color:#fff; font-size:15px;
          display:flex; align-items:center; justify-content:center;
        }
        .pos {
          position:absolute; left:8px; bottom:8px; padding:2px 8px; border-radius:8px;
          background: rgba(0,0,0,0.7); color:#fff; font-size:11px; pointer-events:none;
          display:none;
        }
        .ov.active .pos { display:block; }
        .add {
          position:absolute; height:54px; border-radius:14px;
          border:2px dashed var(--primary-color, #03a9f4); background:transparent;
          color: var(--primary-text-color, #fff);
        }
        .add:hover { background: rgba(3,169,244,0.12); }
        .top { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:10px; }
        .top:empty { display:none; }
        .badge {
          padding:6px 12px; border-radius:12px; font-size:13px;
          background: rgba(3,169,244,0.18); color: var(--primary-text-color,#fff);
        }
        .topbtn { padding:8px 14px; border-radius:12px; font-size:13px; }
        .topbtn.primary { background: var(--primary-color, #03a9f4); }
      </style>
      <div class="outer">
        <div class="wrap">
          <div class="top"></div>
          <div class="grid"></div>
        </div>
      </div>
    `;
    this._outer = this.shadowRoot.querySelector(".outer");
    this._wrapEl = this.shadowRoot.querySelector(".wrap");
    this._top = this.shadowRoot.querySelector(".top");
    this._grid = this.shadowRoot.querySelector(".grid");
    this._ro = new ResizeObserver(() => this._onResize());
    this._ro.observe(this._wrapEl);
    this._built = true;
  }

  _onResize() {
    if (!this._wrapEl) return;
    const prof = this._profileFor(this._wrapEl.clientWidth);
    if (prof !== this._profile) {
      this._profile = prof;
      this._render();           // anderes Layout -> Overlays/Kopfzeile neu
    } else {
      this._layout();
    }
  }

  _render() {
    if (!this._cfg) return;
    if (!this._built) this._buildShell();
    const c = this._cfg;

    this._grid.style.setProperty("--fra-line", c.raster_farbe);
    this._grid.classList.toggle("edit", this._edit);
    this._wrapEl.style.maxWidth = c.max_breite ? `${c.max_breite}px` : "";
    if (this._wrapEl.clientWidth) this._profile = this._profileFor(this._wrapEl.clientWidth);
    if (!this._profile) this._profile = this._profileFor(window.innerWidth);

    this._renderTop();

    // Karten-Wrapper neu aufbauen
    this._grid.innerHTML = "";
    this._items = this._cards.map((card, i) => {
      const wrap = document.createElement("div");
      wrap.className = "item";
      wrap.appendChild(card);
      if (this._edit) this._addOverlay(wrap, i);
      this._grid.appendChild(wrap);
      new ResizeObserver(() => this._layoutSoon()).observe(wrap);
      return { wrap, i };
    });

    // Plus-Knopf
    this._addBtn = null;
    if (this._edit) {
      const add = document.createElement("button");
      add.className = "add";
      add.innerHTML = `<ha-icon icon="mdi:plus"></ha-icon>`;
      add.title = "Karte hinzufügen";
      add.addEventListener("click", () => this._fire("ll-create-card", {}));
      this._grid.appendChild(add);
      this._addBtn = add;
    }

    this._layout();
  }

  _renderTop() {
    this._top.innerHTML = "";
    if (!this._edit) return;
    const vc = this._viewConf();

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = this._stack
      ? "Handy: Karten untereinander (Reihenfolge wie am PC)"
      : (this._mobil ? "Du bearbeitest: Handy-Layout" : "Du bearbeitest: PC-Layout");
    badge.textContent += ` · v${FRA_VERSION}`;
    this._top.appendChild(badge);

    if (this._mobil && !this._stack) {
      const hasMobil = (vc.cards || []).some((cc) => cc && cc.view_layout && cc.view_layout.mobil);
      if (hasMobil) {
        const b = document.createElement("button");
        b.className = "topbtn";
        b.textContent = "Handy-Layout zurücksetzen";
        b.addEventListener("click", () => this._resetMobil());
        this._top.appendChild(b);
      }
    }

    const secCount = (vc.sections || []).reduce((n, s) => n + ((s.cards || []).length), 0);
    if (secCount > 0) {
      const b = document.createElement("button");
      b.className = "topbtn primary";
      b.textContent = `Karten aus Abschnitten übernehmen (${secCount})`;
      b.addEventListener("click", () => this._migrate());
      this._top.appendChild(b);
    }
  }

  _layoutSoon() {
    if (this._drag) return;
    if (this._lraf) return;
    this._lraf = requestAnimationFrame(() => { this._lraf = null; this._layout(); });
  }

  /* ---------- Positionen ---------- */

  _confPos(i) {
    if (this._pending[i]) return this._pending[i];
    const cc = (this._viewConf().cards || [])[i];
    const base = cc && cc.view_layout;
    const vl = this._mobil ? (base && base.mobil) : base;
    if (vl && Number.isFinite(vl.spalte) && Number.isFinite(vl.zeile)) {
      return {
        x: vl.spalte, y: vl.zeile,
        w: Number.isFinite(vl.breite) ? vl.breite : this._stdW,
        h: Number.isFinite(vl.hoehe) ? vl.hoehe : null,
      };
    }
    return null;
  }

  // Reihenfolge der Karten nach PC-Layout (für automatisches Handy-Layout)
  _pcOrder() {
    const cards = this._viewConf().cards || [];
    return this._items.map((it) => {
      const vl = cards[it.i] && cards[it.i].view_layout;
      const has = vl && Number.isFinite(vl.zeile);
      return { it, y: has ? vl.zeile : 1e9, x: has ? (vl.spalte || 0) : 0, i: it.i };
    }).sort((a, b) => a.y - b.y || a.x - b.x || a.i - b.i).map((o) => o.it);
  }

  _layout() {
    if (!this._grid || !this._items) return;
    const c = this._cfg;
    const W = this._wrapEl.clientWidth;
    if (!W) return;

    // Handy: einfach untereinander, nach unten scrollen
    const stack = this._stack;
    this._outer.classList.toggle("stack", stack);
    this._grid.classList.toggle("stack", stack);
    if (stack) {
      this._grid.classList.remove("raster");
      this._pcOrder().forEach((it, n) => {
        it.wrap.style.order = String(n);
        it.wrap.classList.remove("fixh");
      });
      this._grid.style.width = "";
      this._grid.style.minHeight = "";
      return;
    }
    this._items.forEach((it) => { it.wrap.style.order = ""; });

    const cols = this._cols;
    // PC: feste Zellbreite in px  |  Handy: an Bildschirmbreite angepasst
    this._cell = this._mobil ? W / cols : c.zellen_breite;
    this._grid.style.width = "";
    this._grid.classList.toggle("raster", this._edit);
    this._grid.style.setProperty("--fra-cell", `${this._cell}px`);
    this._grid.style.setProperty("--fra-row", `${c.zeilen_hoehe}px`);

    const rowH = c.zeilen_hoehe;
    let bottom = 0;
    this._computed = [];

    // 1) Karten mit fester Position
    const autos = [];
    const order = this._mobil ? this._pcOrder() : this._items;
    order.forEach((it) => {
      const p = this._confPos(it.i);
      if (!p) { autos.push(it); return; }
      p.w = Math.min(Math.max(1, p.w), cols);
      p.x = Math.min(Math.max(0, p.x), cols - p.w);
      this._computed[it.i] = { ...p };
      this._place(it.wrap, p);
    });
    let right = 0;
    this._items.forEach((it) => {
      if (!this._computed[it.i]) return;
      bottom = Math.max(bottom, it.wrap.offsetTop + it.wrap.offsetHeight);
      right = Math.max(right, it.wrap.offsetLeft + it.wrap.offsetWidth);
    });

    // 2) Karten ohne Position automatisch darunter einreihen
    let y = bottom ? Math.ceil((bottom + c.abstand) / rowH) : 0;
    let x = 0, rowMax = 0;
    // Wie viele Zellen passen nebeneinander (nur für automatisches Einreihen)
    const fitCols = this._mobil ? cols : Math.max(this._stdW, Math.floor(W / this._cell));
    autos.forEach((it) => {
      const w = Math.min(this._stdW, cols);
      if (x > 0 && x + w > fitCols) {
        y += Math.ceil((rowMax + c.abstand) / rowH);
        x = 0; rowMax = 0;
      }
      const p = { x, y, w, h: null };
      this._computed[it.i] = p;
      this._place(it.wrap, p);
      rowMax = Math.max(rowMax, it.wrap.offsetHeight);
      bottom = Math.max(bottom, it.wrap.offsetTop + it.wrap.offsetHeight);
      right = Math.max(right, it.wrap.offsetLeft + it.wrap.offsetWidth);
      x += w;
    });

    // Ansicht (nicht bearbeiten): ganzen Kartenblock waagerecht mittig setzen
    if (!this._edit && !this._mobil && c.mittig && this._items.length) {
      let minL = Infinity, maxR = 0;
      this._items.forEach((it) => {
        if (it.wrap.offsetWidth === 0 && it.wrap.offsetHeight === 0) return; // ausgeblendete Karten
        minL = Math.min(minL, it.wrap.offsetLeft);
        maxR = Math.max(maxR, it.wrap.offsetLeft + it.wrap.offsetWidth);
      });
      if (minL !== Infinity) {
        const blockW = maxR - minL;
        const shift = Math.max(0, (W - blockW) / 2) - minL;
        this._items.forEach((it) => {
          it.wrap.style.left = `${parseFloat(it.wrap.style.left) + shift}px`;
        });
        right = maxR + shift;
      }
    }

    // Plus-Knopf unter den Karten
    let extra = c.abstand;
    if (this._addBtn) {
      const top = Math.ceil((bottom + c.abstand) / rowH) * rowH;
      const bw = this._mobil ? W - c.abstand : this._cell * this._stdW - c.abstand;
      Object.assign(this._addBtn.style, {
        left: `${c.abstand / 2}px`,
        top: `${top}px`,
        width: `${bw}px`,
      });
      bottom = top + 54;
      extra = rowH * 10; // Platz zum Runterziehen
    }
    this._grid.style.minHeight = `${Math.max(120, bottom + extra)}px`;
    // PC: Fläche wächst nach rechts mit, wenn Karten über den Rand hinausgehen
    if (!this._mobil) {
      const needW = right + (this._edit ? this._cell * 10 : c.abstand);
      if (needW > W) this._grid.style.width = `${needW}px`;
    }
  }

  _place(wrap, p) {
    const c = this._cfg;
    const g = c.abstand / 2;
    const s = wrap.style;
    s.left = `${p.x * this._cell + g}px`;
    s.top = `${p.y * c.zeilen_hoehe + g}px`;
    s.width = `${p.w * this._cell - c.abstand}px`;
    if (p.h) { s.height = `${p.h * c.zeilen_hoehe - c.abstand}px`; wrap.classList.add("fixh"); }
    else { s.height = ""; wrap.classList.remove("fixh"); }
  }

  _measureH(wrap) {
    const c = this._cfg;
    return Math.max(2, Math.round((wrap.offsetHeight + c.abstand) / c.zeilen_hoehe));
  }

  /* ---------- Bearbeiten ---------- */

  _addOverlay(wrap, i) {
    const ov = document.createElement("div");
    ov.className = "ov";
    ov.innerHTML = `
      <div class="tools">
        <button class="edit" title="Bearbeiten"><ha-icon icon="mdi:pencil" style="--mdc-icon-size:18px"></ha-icon></button>
        <button class="dup" title="Duplizieren"><ha-icon icon="mdi:content-copy" style="--mdc-icon-size:18px"></ha-icon></button>
        <button class="del" title="Löschen"><ha-icon icon="mdi:delete" style="--mdc-icon-size:18px"></ha-icon></button>
      </div>
      <div class="pos"></div>
      <div class="rs" title="Größe ändern (Doppelklick = Höhe automatisch)">⤡</div>
    `;
    const stop = (e) => e.stopPropagation();
    ov.querySelectorAll(".tools button").forEach((b) => b.addEventListener("pointerdown", stop));
    ov.querySelector(".edit").addEventListener("click", (e) => {
      e.stopPropagation(); this._fire("ll-edit-card", { path: [this._index, i] });
    });
    ov.querySelector(".dup").addEventListener("click", (e) => { e.stopPropagation(); this._duplicate(i); });
    ov.querySelector(".del").addEventListener("click", (e) => {
      e.stopPropagation(); this._fire("ll-delete-card", { path: [this._index, i], confirm: true });
    });
    ov.addEventListener("dblclick", (e) => {
      if (e.target.closest(".rs")) return;
      this._fire("ll-edit-card", { path: [this._index, i] });
    });

    const rs = ov.querySelector(".rs");
    rs.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      this._commit(i, { ...this._computed[i], h: null });
    });
    ov.addEventListener("pointerdown", (e) => this._startDrag(e, wrap, ov, i, "move"));
    rs.addEventListener("pointerdown", (e) => { e.stopPropagation(); this._startDrag(e, wrap, ov, i, "resize"); });
    ov.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); });
    wrap.appendChild(ov);
  }

  _startDrag(e, wrap, ov, i, mode) {
    if (e.button > 0 || this._stack) return;
    e.preventDefault();
    const c = this._cfg;
    const cols = this._cols;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    ov.classList.add("active");
    const start = { ...this._computed[i] };
    // Höhe wird immer fest gespeichert -> Layout bleibt bei jeder Fenstergröße gleich
    if (!start.h) start.h = this._measureH(wrap);
    const sx = e.clientX, sy = e.clientY;
    const p = { ...start };
    const posEl = ov.querySelector(".pos");
    const info = () => { posEl.textContent = `Spalte ${p.x} · Zeile ${p.y} · Breite ${p.w} · Höhe ${p.h}`; };
    info();
    this._drag = true;
    wrap.style.zIndex = "20";
    let moved = false;

    const move = (ev) => {
      const dx = (ev.clientX - sx) / this._cell;
      const dy = (ev.clientY - sy) / c.zeilen_hoehe;
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) moved = true;
      if (mode === "move") {
        p.x = Math.min(Math.max(0, Math.round(start.x + dx)), cols - p.w);
        p.y = Math.max(0, Math.round(start.y + dy));
      } else {
        p.w = Math.min(Math.max(1, Math.round(start.w + dx)), cols - p.x);
        p.h = Math.max(2, Math.round(start.h + dy));
      }
      this._place(wrap, p);
      info();
      const need = wrap.offsetTop + wrap.offsetHeight + c.zeilen_hoehe * 10;
      if (need > this._grid.offsetHeight) this._grid.style.minHeight = `${need}px`;
      const needW = wrap.offsetLeft + wrap.offsetWidth + this._cell * 10;
      if (!this._mobil && needW > this._grid.offsetWidth) this._grid.style.width = `${needW}px`;
    };
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      ov.classList.remove("active");
      wrap.style.zIndex = "";
      this._drag = false;
      const old = this._computed[i];
      const changed = moved && (p.x !== old.x || p.y !== old.y || p.w !== old.w || p.h !== old.h);
      if (changed) this._commit(i, p);
      else this._place(wrap, old);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  }

  /* ---------- Speichern ---------- */

  async _save(mutator) {
    const l = this._lovelace;
    if (!l || !l.saveConfig) { this._toast("Speichern nicht möglich"); return; }
    try {
      const raw = l.rawConfig || l.config;
      const cfg = JSON.parse(JSON.stringify(raw));
      const view = cfg.views[this._index];
      mutator(view);
      await l.saveConfig(cfg);
    } catch (err) {
      this._toast("Fehler beim Speichern: " + (err.message || err));
      this._pending = {};
      this._layout();
    }
  }

  _toVl(p) {
    // deutsche Schlüssel: "y" würde in YAML als true gelesen
    const vl = { spalte: p.x, zeile: p.y, breite: p.w };
    if (p.h) vl.hoehe = p.h;
    return vl;
  }

  _commit(i, p) {
    const mobil = this._mobil;
    this._pending[i] = { ...p };
    this._layout();
    this._save((view) => {
      view.cards = view.cards || [];
      const cc = view.cards[i];
      if (!cc) return;
      const old = cc.view_layout || {};
      if (mobil) {
        cc.view_layout = { ...old, mobil: this._toVl(p) };
      } else {
        const keep = old.mobil ? { mobil: old.mobil } : {};
        cc.view_layout = { ...keep, ...this._toVl(p) };
      }
    });
  }

  _duplicate(i) {
    this._save((view) => {
      const cc = JSON.parse(JSON.stringify(view.cards[i]));
      delete cc.view_layout;     // Kopie landet unten und kann verschoben werden
      view.cards.push(cc);
    });
  }

  _resetMobil() {
    this._save((view) => {
      (view.cards || []).forEach((cc) => {
        if (cc && cc.view_layout && cc.view_layout.mobil) {
          delete cc.view_layout.mobil;
          if (!Object.keys(cc.view_layout).length) delete cc.view_layout;
        }
      });
    });
  }

  _migrate() {
    this._save((view) => {
      const moved = [];
      (view.sections || []).forEach((s) => (s.cards || []).forEach((cc) => {
        const copy = JSON.parse(JSON.stringify(cc));
        delete copy.grid_options;
        delete copy.layout_options;
        delete copy.view_layout;
        moved.push(copy);
      }));
      view.cards = [...(view.cards || []), ...moved];
      delete view.sections;
      delete view.max_columns;
      delete view.dense_section_placement;
    });
  }
}

__hasosDefine("frei-raster-ansicht", FreiRasterAnsicht);

console.info(
  `%c FREI-RASTER-ANSICHT %c v${FRA_VERSION} `,
  "background:#03a9f4;color:#fff", "background:#333;color:#fff"
);

  __hasosKarten.push("frei-raster-ansicht 3.5.0");
} catch (e) {
  console.error("HasOS: frei-raster-ansicht konnte nicht geladen werden", e);
}

/* ===== kalender-karte v1.1.0 ===== */
try {
/*
 * kalender-karte.js  –  v1.0.0
 * Home Assistant Custom Card: custom:kalender-karte
 *
 * Kachel:  anstehende Termine aus einem oder mehreren Kalendern (z. B. Google Kalender),
 *          gruppiert nach Tag, laufender Termin hervorgehoben.
 * Pop-up:  Monatsansicht mit Blättern, Tagesliste daneben, Termin-Details,
 *          neuen Termin anlegen (wenn der Kalender das unterstützt), Kalender ein-/ausblenden.
 *
 * Datenquelle: beliebige calendar.*-Entitäten (offizielle Google-Calendar-Integration,
 *              Remote Calendar/iCal, CalDAV, lokaler Kalender …) über die Kalender-API von HA.
 *
 * Installation:  /config/www/kalender-karte.js
 *                Ressource: /local/kalender-karte.js?v=1.0.0   (Typ: JavaScript-Modul)
 */
(() => {
  const VERSION = '1.1.0';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

  /* ---------- Hilfsfunktionen ---------- */
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const klon = (o) => JSON.parse(JSON.stringify(o ?? {}));
  const urlSicher = (u) => String(u || '').replace(/['"()\\]/g, (c) => encodeURIComponent(c));
  const farbOk = (f) => /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([^;{}<>"']*\)|var\(--[\w-]+\)|[a-z]+)$/i.test(String(f || '').trim());
  const hell = (farbe) => {
    const m = String(farbe || '').trim().match(/^#?([0-9a-f]{6})/i);
    if (!m) return false;
    const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
  };

  const PALETTE = ['#4f9dff', '#ff8a3d', '#34c759', '#bf5af2', '#ffcc00', '#ff453a', '#64d2ff', '#ff6bb5'];
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WT_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const tagStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const plusTage = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const gleicherTag = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const tagKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const uhr = (d) => d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const datumLang = (d) => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

  const tagLabel = (d) => {
    const heute = tagStart(new Date());
    const diff = Math.round((tagStart(d) - heute) / 86400000);
    if (diff === 0) return 'Heute';
    if (diff === 1) return 'Morgen';
    if (diff === 2) return 'Übermorgen';
    return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
  };

  const dauerText = (ms) => {
    const min = Math.max(1, Math.round(ms / 60000));
    if (min < 60) return `${min} Min.`;
    const h = Math.floor(min / 60), m = min % 60;
    if (h < 24) return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
    const t = Math.round(h / 24);
    return t === 1 ? '1 Tag' : `${t} Tagen`;
  };

  /* Datum aus der Kalender-API: {date:"YYYY-MM-DD"} oder {dateTime:"…"} */
  const parseZeit = (z) => {
    if (!z) return null;
    if (typeof z === 'string') z = z.length <= 10 ? { date: z } : { dateTime: z };
    if (z.dateTime) return { d: new Date(z.dateTime), ganz: false };
    if (z.date) { const [y, m, t] = z.date.split('-').map(Number); return { d: new Date(y, m - 1, t), ganz: true }; }
    return null;
  };

  /* Zeittext eines Termins, bezogen auf einen Tag (für mehrtägige Termine) */
  const zeitText = (e, tag) => {
    if (e.ganz) {
      const tage = Math.round((tagStart(e.ende) - tagStart(e.start)) / 86400000);
      if (tage > 1 && tag) {
        const n = Math.round((tagStart(tag) - tagStart(e.start)) / 86400000) + 1;
        return `Ganztägig · Tag ${n}/${tage}`;
      }
      return 'Ganztägig';
    }
    if (tag && !gleicherTag(e.start, tag)) {
      if (e.ende - plusTage(tagStart(tag), 1) >= 0) return 'Ganztägig';
      return `bis ${uhr(e.ende)}`;
    }
    if (tag && e.ende > plusTage(tagStart(tag), 1)) return `ab ${uhr(e.start)}`;
    return `${uhr(e.start)} – ${uhr(e.ende)}`;
  };

  const zeitraumLang = (e) => {
    if (e.ganz) {
      const letzter = plusTage(e.ende, -1);
      if (gleicherTag(e.start, letzter) || letzter < e.start) return `${datumLang(e.start)} · ganztägig`;
      return `${datumLang(e.start)} – ${datumLang(letzter)}`;
    }
    if (gleicherTag(e.start, e.ende)) return `${datumLang(e.start)} · ${uhr(e.start)} – ${uhr(e.ende)} Uhr`;
    return `${datumLang(e.start)}, ${uhr(e.start)} – ${datumLang(e.ende)}, ${uhr(e.ende)} Uhr`;
  };

  /* Termine eines Tages (inkl. mehrtägiger), Ganztägige zuerst */
  const termineAm = (liste, tag) => {
    const a = tagStart(tag), b = plusTage(a, 1);
    return liste
      .filter((e) => e.start < b && e.ende > a)
      .sort((x, y) => (y.ganz - x.ganz) || (x.start - y.start) || x.titel.localeCompare(y.titel));
  };

  const STANDARD = {
    type: 'custom:kalender-karte',
    name: 'Kalender',
    icon: 'mdi:calendar-month',
    kalender: [{ entity: 'calendar.privat', name: 'Privat', farbe: '#4f9dff' }],
    anzahl: 5,
    tage: 14,
    ort_zeigen: true,
    termin_erstellen: true,
    popup_breite: 1150,
    kachel_hintergrund: 'standard',
    kachel_farbe: '#1c1c1e',
    kachel_bild: '',
    kachel_abdunkeln: 45,
    popup_hintergrund: 'standard',
    popup_farbe: '#1c1c1e',
    popup_bild: '',
    popup_abdunkeln: 55,
    block_hintergrund: 'standard',
    block_farbe: '#2c2c2e',
    block_deckkraft: 100,
    akzent: 'standard',
    akzent_farbe: '#f1ede4',
  };

  /* Gemeinsame Farben (Blöcke + Akzent) als CSS-Variablen – siehe HASOS-FARBEN */
  const farbVars = (c) => {
    const v = {};
    const b = hfBlock(c);
    if (b) v['--kk-blockbg'] = b;
    const a = hfAkzent(c);
    if (a) { v['--kk-akzent'] = a.farbe; v['--kk-akzent-text'] = a.text; }
    return v;
  };
  const blockHell = hfBlockHell;
  const FARBEN_OPT = { akzentName: 'Creme', akzentHilfe: 'Färbt Kalender-Symbol, „Heute“, laufenden Termin, gewählten Tag, aktive Filter und den „+ Termin“-Knopf. Blöcke sind die Termin-Zeilen auf der Kachel und die Blöcke im Pop-up.' };

  /* ---------- Styles ---------- */
  const CSS = `
:host {
  --kk-bg: var(--ha-card-background, var(--card-background-color, #1c1c1e));
  --kk-block: rgba(255,255,255,.045);
  --kk-blockbg: var(--kk-block);
  --kk-block2: rgba(255,255,255,.08);
  --kk-rand: rgba(255,255,255,.07);
  --kk-text: var(--primary-text-color, #fff);
  --kk-text2: var(--secondary-text-color, #9a9aa0);
  --kk-akzent: #f1ede4;
  --kk-akzent-text: #1c1c1e;
  --kk-rot: #ff453a;
  --kk-radius: 24px;
  display: block; height: 100%;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

/* ---------- Kachel ---------- */
ha-card.kachel {
  position: relative; overflow: hidden; height: 100%; min-height: 180px;
  border-radius: var(--kk-radius); cursor: pointer; background: var(--kk-bg); background-size: cover; background-position: center;
  border: 1px solid var(--kk-rand); color: var(--kk-text); transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.glanz { display: none; } /* Verlauf kommt jetzt aus hfKachel() */
.k-inhalt { position: relative; height: 100%; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: var(--kk-block2); color: var(--kk-akzent); --mdc-icon-size: 24px; }
.kopf-text { min-width: 0; flex: 1; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.unter { font-size: 12.5px; color: var(--kk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.datum-gross { flex: none; text-align: center; line-height: 1; }
.datum-gross b { display: block; font-size: 28px; font-weight: 700; letter-spacing: -.02em; }
.datum-gross small { font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--kk-akzent); }
.liste { display: flex; flex-direction: column; gap: 4px; min-height: 0; }
.tag-titel { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--kk-text2); margin: 6px 0 2px; }
.tag-titel:first-child { margin-top: 0; }
.tag-titel.heute { color: var(--kk-akzent); }
.termin { display: flex; align-items: stretch; gap: 10px; padding: 7px 10px 7px 8px; border-radius: 12px; background: var(--kk-blockbg); min-width: 0; }
.termin .farbe { flex: none; width: 4px; border-radius: 3px; background: var(--kf); }
.termin .t-text { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 1px; }
.termin .t-titel { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.termin .t-zeit { font-size: 12px; color: var(--kk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.termin.laeuft { background: color-mix(in srgb, var(--kk-akzent) 14%, var(--kk-blockbg)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--kk-akzent) 35%, transparent); }
.laeuft-text { color: var(--kk-akzent); font-weight: 600; }
.leer { display: flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--kk-text2); padding: 10px 2px; --mdc-icon-size: 20px; }
.mehr { font-size: 12px; color: var(--kk-text2); padding: 2px 2px 0; }
.bl-hell { --kk-text: #1c1c1e; --kk-text2: #555; }
.kachel.mit-bild { color: #fff; --kk-text: #fff; --kk-text2: rgba(255,255,255,.75); }
.kachel.hell { --kk-text: #1c1c1e; --kk-text2: #555; --kk-block2: rgba(0,0,0,.08); }

/* ---------- Pop-up ---------- */
.overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; transition: opacity .2s ease; font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); color: var(--kk-text); }
.overlay.sichtbar { opacity: 1; }
.fenster { width: min(var(--pb, 1150px), 100%); height: min(860px, calc(100vh - 32px)); height: min(860px, calc(100dvh - 32px)); display: flex; flex-direction: column; background: var(--kk-bg); background-size: cover; background-position: center; color: var(--kk-text); border: 1px solid var(--kk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; transform: translateY(18px) scale(.98); transition: transform .25s ease; }
.sichtbar .fenster { transform: none; }
.p-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 12px; flex-wrap: wrap; }
.p-kopf .kopf { flex: 1; min-width: 200px; }
.nav { display: flex; align-items: center; gap: 6px; }
.rund { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--kk-block2); display: grid; place-items: center; --mdc-icon-size: 20px; }
.rund:hover, .pill:hover { filter: brightness(1.25); }
.pill { padding: 8px 14px; border-radius: 999px; background: var(--kk-block2); font-size: 13px; font-weight: 600; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.pill.akzent { background: var(--kk-akzent); color: var(--kk-akzent-text); }
.zu-m { display: none; }
.monat-titel { font-size: 20px; font-weight: 700; letter-spacing: -.01em; min-width: 170px; text-align: center; }
.filter { display: flex; gap: 8px; flex-wrap: wrap; padding: 0 18px 12px; }
.chip { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px 6px 9px; border-radius: 999px; background: var(--kk-block2); font-size: 12.5px; font-weight: 600; opacity: .5; }
.chip .punkt { width: 9px; height: 9px; border-radius: 50%; background: var(--kf); }
.chip.an { opacity: 1; background: color-mix(in srgb, var(--kk-akzent) 16%, var(--kk-block2)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--kk-akzent) 45%, transparent); }
.p-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 14px; padding: 0 18px 18px; }
.p-body.links { grid-template-columns: 340px minmax(0, 1fr); }
.p-body.links .b-tag { order: -1; }
.block { min-width: 0; min-height: 0; background: var(--kk-blockbg); border: 1px solid var(--kk-rand); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.b-titel { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--kk-text2); }

.gitter { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); grid-template-rows: auto repeat(var(--wochen, 6), minmax(0, 1fr)); gap: 4px; }
.wt { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--kk-text2); text-align: center; padding: 2px 0 4px; }
.zelle { min-width: 0; min-height: 0; border-radius: 12px; padding: 5px; display: flex; flex-direction: column; gap: 2px; overflow: hidden; text-align: left; align-items: stretch; justify-content: flex-start; border: 1px solid transparent; }
.zelle:hover { background: var(--kk-block2); }
.zelle.fremd { opacity: .38; }
.zelle.wochenende .nr { color: var(--kk-text2); }
.zelle.gewaehlt { border-color: color-mix(in srgb, var(--kk-akzent) 70%, transparent); background: color-mix(in srgb, var(--kk-akzent) 8%, transparent); }
.nr { align-self: flex-start; min-width: 24px; height: 24px; padding: 0 6px; border-radius: 12px; display: grid; place-items: center; font-size: 13px; font-weight: 600; }
.zelle.heute .nr { background: var(--kk-akzent); color: var(--kk-akzent-text); }
.ev { font-size: 11.5px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-radius: 6px; padding: 1px 5px; display: flex; align-items: center; gap: 4px; }
.ev.ganz { background: color-mix(in srgb, var(--kf) 30%, transparent); font-weight: 600; }
.ev .p { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--kf); }
.ev .z { color: var(--kk-text2); }
.ev-mehr { font-size: 11px; color: var(--kk-text2); padding: 0 5px; }
.punkte { display: none; gap: 3px; justify-content: center; flex-wrap: wrap; }
.punkte i { width: 5px; height: 5px; border-radius: 50%; background: var(--kf); }

.b-tag .tag-kopf { display: flex; align-items: baseline; gap: 10px; }
.b-tag .tag-nr { font-size: 34px; font-weight: 700; line-height: 1; letter-spacing: -.02em; }
.b-tag .tag-name { font-size: 14px; font-weight: 600; }
.b-tag .tag-name small { display: block; font-size: 12px; font-weight: 500; color: var(--kk-text2); }
.tag-liste { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; gap: 6px; margin: 0 -4px; padding: 0 4px; }
.tag-liste .termin { cursor: pointer; padding: 10px 12px 10px 9px; }
.tag-liste .termin:hover { filter: brightness(1.2); }
.tag-liste .termin { background: var(--kk-block2); }
.tag-liste .termin.laeuft { background: color-mix(in srgb, var(--kk-akzent) 14%, var(--kk-block2)); }
.t-ort { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--kk-text2); --mdc-icon-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lade { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--kk-text2); }
.fehler { font-size: 12.5px; color: var(--kk-rot); }

/* Detail-/Formular-Pop-up */
.detail { position: fixed; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.45); }
.d-box { width: min(480px, 100%); max-height: calc(100vh - 32px); overflow: auto; background: var(--kk-bg); border: 1px solid var(--kk-rand); border-radius: 26px; padding: 18px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 24px 60px rgba(0,0,0,.5); }
.d-kopf { display: flex; align-items: flex-start; gap: 12px; }
.d-kopf .farbe { flex: none; width: 6px; align-self: stretch; border-radius: 3px; background: var(--kf); }
.d-titel { flex: 1; font-size: 19px; font-weight: 700; line-height: 1.25; word-break: break-word; }
.d-zeile { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; --mdc-icon-size: 19px; }
.d-zeile ha-icon { flex: none; color: var(--kk-text2); margin-top: 1px; }
.d-zeile a { color: var(--kk-akzent); }
.d-text { white-space: pre-wrap; word-break: break-word; font-size: 13.5px; color: var(--kk-text); background: var(--kk-blockbg); border-radius: 14px; padding: 10px 12px; max-height: 240px; overflow: auto; }
.form { display: flex; flex-direction: column; gap: 10px; }
.form label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--kk-text2); }
.form input, .form select, .form textarea { width: 100%; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--kk-rand); background: var(--kk-block2); color: var(--kk-text); font: inherit; font-size: 14px; color-scheme: dark; }
.form textarea { min-height: 70px; resize: vertical; }
.form .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.form label.cb { flex-direction: row; align-items: center; gap: 8px; font-size: 14px; color: var(--kk-text); }
.form label.cb input { width: auto; }
.d-knoepfe { display: flex; gap: 10px; }
.d-knoepfe button { flex: 1; padding: 11px; border-radius: 14px; background: var(--kk-block2); font-weight: 600; }
.d-knoepfe button.akzent { background: var(--kk-akzent); color: var(--kk-akzent-text); }
.d-knoepfe button:disabled { opacity: .5; }

@media (max-width: 900px) {
  .p-body, .p-body.links { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; overflow: auto; }
  .p-body.links .b-tag { order: 0; }
  .b-monat { min-height: 380px; }
  .tag-liste { overflow: visible; }
  .fenster { height: auto; max-height: calc(100dvh - 32px); }
  .p-body { flex: 1 1 auto; }
}
@media (max-width: 600px) {
  .overlay { padding: 0; align-items: flex-end; }
  .fenster { width: 100%; max-height: 94vh; max-height: 94dvh; border-radius: 28px 28px 0 0; }
  .ev, .ev-mehr { display: none; }
  .punkte { display: flex; }
  .zelle { align-items: center; padding: 4px 2px; }
  .nr { align-self: center; }
  .b-monat { min-height: 330px; }
  .monat-titel { min-width: 0; font-size: 17px; }
  .p-kopf { gap: 8px; }
  .p-kopf .kopf { min-width: 100%; }
  .zu-m { display: grid; }
  .zu-d { display: none; }
  .nav { flex: 1; justify-content: space-between; }
  .pill span { display: none; }
  .pill { width: 38px; height: 38px; padding: 0; justify-content: center; --mdc-icon-size: 20px; }
  .detail { padding: 0; align-items: flex-end; }
  .d-box { width: 100%; border-radius: 26px 26px 0 0; }
}
`;

  /* ---------- Karte ---------- */
  class KalenderKarte extends HTMLElement {
    static getConfigElement() { return document.createElement('kalender-karte-editor'); }
    static getStubConfig(hass) {
      const c = klon(STANDARD);
      const kal = Object.keys(hass?.states || {}).filter((e) => e.startsWith('calendar.')).slice(0, 3);
      if (kal.length) c.kalender = kal.map((e, i) => ({ entity: e, farbe: PALETTE[i % PALETTE.length] }));
      return c;
    }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._cache = {};      // Bereich -> {zeit, termine}
      this._laed = {};
      this._aus = new Set(); // ausgeblendete Kalender (Index)
    }

    setConfig(config) {
      if (!config) throw new Error('Keine Konfiguration');
      const kal = Array.isArray(config.kalender) ? config.kalender : config.entity ? [{ entity: config.entity }] : [];
      this._config = hfNorm({ ...STANDARD, ...config, kalender: kal.filter((k) => k && (typeof k === 'string' || k.entity)).map((k) => (typeof k === 'string' ? { entity: k } : k)) });
      this._cache = {};
      this._kSig = null;
      this._bauen();
      if (this._hass) this._update();
    }

    set hass(hass) {
      this._hass = hass;
      this._update();
    }

    getCardSize() { return 4; }
    getGridOptions() { return { columns: 6, rows: 4, min_columns: 3, min_rows: 2 }; }

    connectedCallback() {
      clearInterval(this._timer);
      this._timer = setInterval(() => { this._kSig = null; this._update(); }, 60000);
    }
    disconnectedCallback() {
      clearInterval(this._timer);
      this._schliessen(true);
    }

    _farbe(i) {
      const k = this._config.kalender[i];
      return k && farbOk(k.farbe) ? String(k.farbe).trim() : PALETTE[i % PALETTE.length];
    }
    _kalName(i) {
      const k = this._config.kalender[i];
      const st = this._hass?.states[k?.entity];
      return k?.name || st?.attributes?.friendly_name || k?.entity || 'Kalender';
    }

    /* Termine laden – gecacht pro Zeitraum, 5 Minuten gültig */
    async _laden(start, ende, schluessel, erzwingen) {
      const alt = this._cache[schluessel];
      if (!erzwingen && alt && Date.now() - alt.zeit < 300000) return alt.termine;
      if (this._laed[schluessel]) return this._laed[schluessel];
      const h = this._hass, kal = this._config.kalender;
      const qs = `?start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(ende.toISOString())}`;
      const p = Promise.all(kal.map(async (k, i) => {
        try {
          const daten = await h.callApi('GET', `calendars/${k.entity}${qs}`);
          return (daten || []).map((e) => {
            const s = parseZeit(e.start), en = parseZeit(e.end) || s;
            if (!s) return null;
            let ende2 = en.d;
            if (s.ganz && ende2 <= s.d) ende2 = plusTage(s.d, 1);
            if (!s.ganz && ende2 < s.d) ende2 = s.d;
            return {
              kal: i, titel: e.summary || '(ohne Titel)', start: s.d, ende: ende2, ganz: s.ganz,
              ort: e.location || '', text: e.description || '', uid: e.uid || '', rec: e.recurrence_id || '',
            };
          }).filter(Boolean);
        } catch (err) {
          console.warn('kalender-karte: Laden fehlgeschlagen', k.entity, err);
          this._fehler = `„${this._kalName(i)}“ konnte nicht geladen werden.`;
          return [];
        }
      })).then((teile) => {
        const termine = teile.flat().sort((a, b) => a.start - b.start);
        this._cache[schluessel] = { zeit: Date.now(), termine };
        delete this._laed[schluessel];
        return termine;
      });
      this._laed[schluessel] = p;
      return p;
    }

    _sig() {
      const h = this._hass;
      return this._config.kalender.map((k) => { const s = h.states[k.entity]; return s ? s.state + '|' + s.last_updated : '-'; }).join(';');
    }

    _update() {
      if (!this._hass || !this._config) return;
      const sig = this._sig() + '|' + Math.floor(Date.now() / 60000);
      if (sig === this._kSig) return;
      const kalGeaendert = this._kSig && this._kSig.split('|').slice(0, -1).join('|') !== sig.split('|').slice(0, -1).join('|');
      this._kSig = sig;
      if (kalGeaendert) this._cache = {};
      this._kachelLaden();
      if (this._pop) this._popRender(kalGeaendert);
    }

    /* ---------- Kachel ---------- */
    _bauen() {
      this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card class="kachel"><div class="glanz"></div><div class="k-inhalt"></div></ha-card>`;
      this.shadowRoot.querySelector('ha-card').addEventListener('click', () => this._oeffnen());
    }

    async _kachelLaden() {
      const c = this._config;
      const jetzt = new Date(), start = tagStart(jetzt);
      const tage = Math.max(1, Math.min(365, parseInt(c.tage) || 14));
      const ende = plusTage(start, tage + 1);
      const termine = await this._laden(start, ende, 'kachel:' + tagKey(start) + ':' + tage);
      this._kachelZeichnen(termine);
    }

    _kachelZeichnen(termine) {
      const card = this.shadowRoot.querySelector('ha-card');
      if (!card) return;
      const c = this._config, jetzt = new Date();
      const k = hfKachel(c);
      card.style.background = k.bg;
      let kl = 'kachel';
      if (k.hell) kl += ' hell';
      if (k.art === 'bild') kl += ' mit-bild';
      if (blockHell(c)) kl += ' bl-hell';
      card.className = kl;
      const fv = farbVars(c);
      ['--kk-akzent', '--kk-akzent-text', '--kk-blockbg'].forEach((k) => (fv[k] ? card.style.setProperty(k, fv[k]) : card.style.removeProperty(k)));

      const anzahl = Math.max(1, Math.min(20, parseInt(c.anzahl) || 5));
      const offen = termine.filter((e) => e.ende > jetzt && !this._aus.has(e.kal));
      const zeigen = offen.slice(0, anzahl);
      const heuteAnz = termineAm(offen, jetzt).length;

      let liste = '', letzterTag = '';
      zeigen.forEach((e) => {
        const tag = e.start < tagStart(jetzt) ? tagStart(jetzt) : tagStart(e.start);
        const key = tagKey(tag);
        if (key !== letzterTag) {
          letzterTag = key;
          liste += `<div class="tag-titel ${gleicherTag(tag, jetzt) ? 'heute' : ''}">${esc(tagLabel(tag))}</div>`;
        }
        const laeuft = !e.ganz && e.start <= jetzt && e.ende > jetzt;
        let zeit = laeuft ? `<span class="laeuft-text">Läuft · noch ${esc(dauerText(e.ende - jetzt))}</span>` : esc(zeitText(e, tag));
        if (c.ort_zeigen !== false && e.ort) zeit += ` · ${esc(e.ort.split('\n')[0])}`;
        liste += `<div class="termin ${laeuft ? 'laeuft' : ''}" style="--kf:${this._farbe(e.kal)}">
          <div class="farbe"></div>
          <div class="t-text"><div class="t-titel">${esc(e.titel)}</div><div class="t-zeit">${zeit}</div></div>
        </div>`;
      });
      if (!zeigen.length) liste = `<div class="leer"><ha-icon icon="mdi:calendar-check-outline"></ha-icon>Keine Termine in den nächsten ${parseInt(c.tage) || 14} Tagen</div>`;
      else if (offen.length > zeigen.length) liste += `<div class="mehr">+ ${offen.length - zeigen.length} weitere</div>`;
      if (!c.kalender.length) liste = `<div class="leer"><ha-icon icon="mdi:calendar-alert"></ha-icon>Bitte im Editor einen Kalender auswählen</div>`;

      const unter = heuteAnz === 0 ? 'Heute keine Termine mehr' : heuteAnz === 1 ? 'Heute noch 1 Termin' : `Heute noch ${heuteAnz} Termine`;
      this.shadowRoot.querySelector('.k-inhalt').innerHTML = `
        <div class="kopf">
          <div class="ikon"><ha-icon icon="${esc(c.icon || 'mdi:calendar-month')}"></ha-icon></div>
          <div class="kopf-text"><div class="name">${esc(c.name || 'Kalender')}</div><div class="unter">${esc(unter)}</div></div>
          <div class="datum-gross"><b>${jetzt.getDate()}</b><small>${esc(jetzt.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''))}</small></div>
        </div>
        <div class="liste">${liste}</div>`;
    }

    /* ---------- Pop-up ---------- */
    _oeffnen() {
      if (this._pop) return;
      const c = this._config;
      const host = document.createElement('div');
      host.className = 'kalender-karte-popup';
      const sr = host.attachShadow({ mode: 'open' });
      let ovStil = Object.entries(farbVars(c)).map(([k, v]) => `${k}:${v};`).join('');
      let fStil = `--pb:${parseInt(c.popup_breite) || 1150}px;`;
      const pop = hfPopup(c);
      if (pop.farbe) ovStil += `--kk-bg:${pop.farbe};`;
      else if (pop.bild) fStil += `background:${pop.bild};`;
      sr.innerHTML = `<style>${CSS}</style>
        <div class="overlay" style="${ovStil}">
          <div class="fenster" style="${fStil}">
            <div class="p-kopf"></div>
            <div class="filter"></div>
            <div class="p-body ${c.tagesliste === 'links' ? 'links' : ''} ${blockHell(c) ? 'bl-hell' : ''}">
              <div class="block b-monat"><div class="gitter"></div></div>
              <div class="block b-tag"></div>
            </div>
          </div>
          <div class="detail-host"></div>
        </div>`;
      document.body.appendChild(host);
      this._popHost = host;
      this._pop = sr;
      const heute = new Date();
      this._monat = new Date(heute.getFullYear(), heute.getMonth(), 1);
      this._gewaehlt = tagStart(heute);
      const ov = sr.querySelector('.overlay');
      ov.addEventListener('click', (e) => { if (e.target === ov) this._schliessen(); });
      sr.addEventListener('click', (e) => this._klick(e));
      this._esc = (e) => {
        if (e.key !== 'Escape') return;
        if (this._detailOffen) return this._detailZu();
        this._schliessen();
      };
      document.addEventListener('keydown', this._esc);
      this._popRender(true);
      requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('sichtbar')));
    }

    _schliessen(sofort) {
      if (!this._pop) return;
      const host = this._popHost;
      this._pop = null;
      this._popHost = null;
      this._detailOffen = false;
      document.removeEventListener('keydown', this._esc);
      const ov = host.shadowRoot.querySelector('.overlay');
      if (sofort || !ov) return host.remove();
      ov.classList.remove('sichtbar');
      setTimeout(() => host.remove(), 220);
    }

    _gridStart() {
      const m = this._monat;
      const wt = (m.getDay() + 6) % 7; // Montag = 0
      return plusTage(m, -wt);
    }

    async _popRender(erzwingen) {
      if (!this._pop) return;
      const sr = this._pop, c = this._config, jetzt = new Date();
      const m = this._monat;
      const gs = this._gridStart();
      const letzter = new Date(m.getFullYear(), m.getMonth() + 1, 0);
      const wochen = Math.ceil((Math.round((letzter - gs) / 86400000) + 1) / 7);
      const ge = plusTage(gs, wochen * 7);
      const schluessel = 'monat:' + tagKey(gs) + ':' + wochen;

      /* Kopf */
      sr.querySelector('.p-kopf').innerHTML = `
        <div class="kopf">
          <div class="ikon"><ha-icon icon="${esc(c.icon || 'mdi:calendar-month')}"></ha-icon></div>
          <div class="kopf-text"><div class="name">${esc(c.name || 'Kalender')}</div><div class="unter">${esc(datumLang(jetzt))}</div></div>
          <button class="rund zu-m" data-akt="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        <div class="nav">
          <button class="rund" data-akt="zurueck" title="Vorheriger Monat"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
          <div class="monat-titel">${MONATE[m.getMonth()]} ${m.getFullYear()}</div>
          <button class="rund" data-akt="vor" title="Nächster Monat"><ha-icon icon="mdi:chevron-right"></ha-icon></button>
        </div>
        <button class="pill" data-akt="heute" title="Heute"><ha-icon icon="mdi:calendar-today"></ha-icon><span>Heute</span></button>
        ${this._kannErstellen().length ? `<button class="pill akzent" data-akt="neu" title="Neuer Termin"><ha-icon icon="mdi:plus"></ha-icon><span>Termin</span></button>` : ''}
        <button class="rund zu-d" data-akt="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;

      /* Kalender-Filter (nur bei mehr als einem Kalender) */
      sr.querySelector('.filter').innerHTML = c.kalender.length > 1
        ? c.kalender.map((k, i) => `<button class="chip ${this._aus.has(i) ? '' : 'an'}" data-akt="filter" data-i="${i}" style="--kf:${this._farbe(i)}"><span class="punkt"></span>${esc(this._kalName(i))}</button>`).join('')
        : '';
      sr.querySelector('.filter').style.display = c.kalender.length > 1 ? '' : 'none';

      const gitter = sr.querySelector('.gitter');
      gitter.style.setProperty('--wochen', wochen);
      const cached = this._cache[schluessel];
      if (cached) this._monatZeichnen(cached.termine, gs, wochen);
      else {
        this._monatZeichnen([], gs, wochen);
        sr.querySelector('.b-tag').innerHTML = `<div class="lade">Termine werden geladen …</div>`;
      }
      this._fehler = '';
      const termine = await this._laden(gs, ge, schluessel, erzwingen && !!cached);
      if (!this._pop || schluessel !== 'monat:' + tagKey(this._gridStart()) + ':' + wochen) return;
      this._monatZeichnen(termine, gs, wochen);
    }

    _monatZeichnen(termine, gs, wochen) {
      const sr = this._pop;
      if (!sr) return;
      const sichtbar = termine.filter((e) => !this._aus.has(e.kal));
      this._sichtbar = sichtbar;
      const m = this._monat, jetzt = new Date();
      let html = WT_KURZ.map((w) => `<div class="wt">${w}</div>`).join('');
      for (let i = 0; i < wochen * 7; i++) {
        const tag = plusTage(gs, i);
        const liste = termineAm(sichtbar, tag);
        const kl = ['zelle'];
        if (tag.getMonth() !== m.getMonth()) kl.push('fremd');
        if (gleicherTag(tag, jetzt)) kl.push('heute');
        if (this._gewaehlt && gleicherTag(tag, this._gewaehlt)) kl.push('gewaehlt');
        if (i % 7 >= 5) kl.push('wochenende');
        const max = 4;
        const evs = liste.slice(0, liste.length > max ? max - 1 : max).map((e) => {
          const f = this._farbe(e.kal);
          const ganz = e.ganz || (!gleicherTag(e.start, tag) && e.ende >= plusTage(tagStart(tag), 1));
          return ganz
            ? `<div class="ev ganz" style="--kf:${f}">${esc(e.titel)}</div>`
            : `<div class="ev" style="--kf:${f}"><span class="p"></span>${gleicherTag(e.start, tag) ? `<span class="z">${uhr(e.start)}</span>` : ''}${esc(e.titel)}</div>`;
        }).join('');
        const mehr = liste.length > max ? `<div class="ev-mehr">+ ${liste.length - (max - 1)} weitere</div>` : '';
        const punkte = liste.length ? `<div class="punkte">${liste.slice(0, 4).map((e) => `<i style="--kf:${this._farbe(e.kal)}"></i>`).join('')}</div>` : '';
        html += `<button class="${kl.join(' ')}" data-akt="tag" data-tag="${tagKey(tag)}"><span class="nr">${tag.getDate()}</span>${evs}${mehr}${punkte}</button>`;
      }
      sr.querySelector('.gitter').innerHTML = html;
      this._tagZeichnen();
    }

    _tagZeichnen() {
      const sr = this._pop;
      if (!sr) return;
      const tag = this._gewaehlt || tagStart(new Date());
      const liste = termineAm(this._sichtbar || [], tag);
      const jetzt = new Date();
      this._tagListe = liste;
      const eintraege = liste.map((e, i) => {
        const laeuft = !e.ganz && e.start <= jetzt && e.ende > jetzt;
        return `<div class="termin ${laeuft ? 'laeuft' : ''}" data-akt="termin" data-i="${i}" style="--kf:${this._farbe(e.kal)}">
          <div class="farbe"></div>
          <div class="t-text">
            <div class="t-titel">${esc(e.titel)}</div>
            <div class="t-zeit">${laeuft ? `<span class="laeuft-text">Läuft · noch ${esc(dauerText(e.ende - jetzt))}</span>` : esc(zeitText(e, tag))}${this._config.kalender.length > 1 ? ' · ' + esc(this._kalName(e.kal)) : ''}</div>
            ${e.ort ? `<div class="t-ort"><ha-icon icon="mdi:map-marker-outline"></ha-icon>${esc(e.ort.split('\n')[0])}</div>` : ''}
          </div>
        </div>`;
      }).join('');
      const diff = Math.round((tagStart(tag) - tagStart(jetzt)) / 86400000);
      const rel = diff === 0 ? 'Heute' : diff === 1 ? 'Morgen' : diff === -1 ? 'Gestern' : diff > 0 ? `in ${diff} Tagen` : `vor ${-diff} Tagen`;
      sr.querySelector('.b-tag').innerHTML = `
        <div class="b-titel"><span>Termine</span><span>${liste.length || 'Keine'}</span></div>
        <div class="tag-kopf">
          <div class="tag-nr">${tag.getDate()}</div>
          <div class="tag-name">${esc(tag.toLocaleDateString('de-DE', { weekday: 'long' }))}<small>${esc(MONATE[tag.getMonth()] + ' ' + tag.getFullYear() + ' · ' + rel)}</small></div>
        </div>
        <div class="tag-liste">${eintraege || `<div class="leer"><ha-icon icon="mdi:calendar-blank-outline"></ha-icon>Keine Termine an diesem Tag</div>`}</div>
        ${this._fehler ? `<div class="fehler">${esc(this._fehler)}</div>` : ''}`;
    }

    _kannErstellen() {
      if (this._config.termin_erstellen === false || !this._hass) return [];
      return this._config.kalender
        .map((k, i) => ({ k, i, st: this._hass.states[k.entity] }))
        .filter((x) => x.st && ((x.st.attributes.supported_features || 0) & 1))
        .map((x) => x.i);
    }

    _klick(e) {
      const el = e.composedPath().find((n) => n.dataset && n.dataset.akt);
      if (!el) return;
      const a = el.dataset.akt;
      if (a === 'zu') return this._schliessen();
      if (a === 'zurueck' || a === 'vor') {
        this._monat = new Date(this._monat.getFullYear(), this._monat.getMonth() + (a === 'vor' ? 1 : -1), 1);
        return this._popRender();
      }
      if (a === 'heute') {
        const h = new Date();
        this._monat = new Date(h.getFullYear(), h.getMonth(), 1);
        this._gewaehlt = tagStart(h);
        return this._popRender();
      }
      if (a === 'tag') {
        const [y, mo, d] = el.dataset.tag.split('-').map(Number);
        this._gewaehlt = new Date(y, mo - 1, d);
        if (mo - 1 !== this._monat.getMonth()) {
          this._monat = new Date(y, mo - 1, 1);
          return this._popRender();
        }
        this._pop.querySelectorAll('.zelle.gewaehlt').forEach((z) => z.classList.remove('gewaehlt'));
        el.classList.add('gewaehlt');
        return this._tagZeichnen();
      }
      if (a === 'filter') {
        const i = +el.dataset.i;
        this._aus.has(i) ? this._aus.delete(i) : this._aus.add(i);
        this._popRender();
        return this._kachelLaden();
      }
      if (a === 'termin') return this._detail(this._tagListe[+el.dataset.i]);
      if (a === 'neu') return this._formular();
      if (a === 'd-zu') return this._detailZu();
      if (a === 'speichern') return this._speichern();
    }

    _detailZu() {
      this._detailOffen = false;
      const h = this._pop?.querySelector('.detail-host');
      if (h) h.innerHTML = '';
    }

    _detail(e) {
      if (!e) return;
      this._detailOffen = true;
      const ort = e.ort ? `<div class="d-zeile"><ha-icon icon="mdi:map-marker-outline"></ha-icon><div>${esc(e.ort)}<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.ort)}" target="_blank" rel="noopener noreferrer">In Karten öffnen</a></div></div>` : '';
      this._pop.querySelector('.detail-host').innerHTML = `
        <div class="detail" data-akt="d-hg">
          <div class="d-box" style="--kf:${this._farbe(e.kal)}">
            <div class="d-kopf"><div class="farbe"></div><div class="d-titel">${esc(e.titel)}</div>
              <button class="rund" data-akt="d-zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>
            <div class="d-zeile"><ha-icon icon="mdi:clock-outline"></ha-icon><div>${esc(zeitraumLang(e))}</div></div>
            ${ort}
            <div class="d-zeile"><ha-icon icon="mdi:calendar-blank"></ha-icon><div>${esc(this._kalName(e.kal))}</div></div>
            ${e.text ? `<div class="d-text">${esc(e.text.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))}</div>` : ''}
          </div>
        </div>`;
      this._detailHintergrund();
    }

    _detailHintergrund() {
      const d = this._pop.querySelector('.detail');
      d.addEventListener('click', (ev) => { if (ev.target === d) this._detailZu(); });
    }

    _formular() {
      const erlaubt = this._kannErstellen();
      if (!erlaubt.length) return;
      this._detailOffen = true;
      const tag = this._gewaehlt || tagStart(new Date());
      const jetzt = new Date();
      let sh = gleicherTag(tag, jetzt) ? Math.min(22, jetzt.getHours() + 1) : 9;
      const z = (h) => `${String(h).padStart(2, '0')}:00`;
      this._pop.querySelector('.detail-host').innerHTML = `
        <div class="detail">
          <div class="d-box">
            <div class="d-kopf"><div class="d-titel">Neuer Termin</div>
              <button class="rund" data-akt="d-zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>
            <div class="form">
              <label>Titel<input id="f-titel" type="text" placeholder="z. B. Zahnarzt"></label>
              ${erlaubt.length > 1 ? `<label>Kalender<select id="f-kal">${erlaubt.map((i) => `<option value="${i}">${esc(this._kalName(i))}</option>`).join('')}</select></label>` : `<input id="f-kal" type="hidden" value="${erlaubt[0]}">`}
              <label class="cb"><input id="f-ganz" type="checkbox">Ganztägig</label>
              <div class="zwei">
                <label>Beginn<input id="f-sd" type="date" value="${tagKey(tag)}"></label>
                <label class="zeit">Uhrzeit<input id="f-st" type="time" value="${z(sh)}"></label>
                <label>Ende<input id="f-ed" type="date" value="${tagKey(tag)}"></label>
                <label class="zeit">Uhrzeit<input id="f-et" type="time" value="${z(Math.min(23, sh + 1))}"></label>
              </div>
              <label>Ort (optional)<input id="f-ort" type="text"></label>
              <label>Beschreibung (optional)<textarea id="f-text"></textarea></label>
              <div class="fehler" id="f-fehler"></div>
            </div>
            <div class="d-knoepfe"><button data-akt="d-zu">Abbrechen</button><button class="akzent" data-akt="speichern">Speichern</button></div>
          </div>
        </div>`;
      const sr = this._pop;
      sr.getElementById('f-ganz').addEventListener('change', (ev) => {
        sr.querySelectorAll('.form label.zeit').forEach((l) => (l.style.visibility = ev.target.checked ? 'hidden' : ''));
      });
      sr.getElementById('f-sd').addEventListener('change', (ev) => {
        const ed = sr.getElementById('f-ed');
        if (ed.value < ev.target.value) ed.value = ev.target.value;
      });
      this._detailHintergrund();
      setTimeout(() => sr.getElementById('f-titel')?.focus(), 50);
    }

    async _speichern() {
      const sr = this._pop, w = (id) => sr.getElementById(id)?.value?.trim() || '';
      const fehler = sr.getElementById('f-fehler');
      const titel = w('f-titel');
      if (!titel) { fehler.textContent = 'Bitte einen Titel eingeben.'; return; }
      const i = parseInt(w('f-kal')) || 0;
      const k = this._config.kalender[i];
      const ganz = sr.getElementById('f-ganz').checked;
      const sd = w('f-sd'), ed = w('f-ed') || sd;
      const daten = { summary: titel };
      if (ganz) {
        const [y, m, d] = ed.split('-').map(Number);
        daten.start_date = sd;
        daten.end_date = tagKey(new Date(y, m - 1, d + 1)); // Ende ist exklusiv
      } else {
        const st = w('f-st') || '09:00', et = w('f-et') || st;
        if (`${ed} ${et}` <= `${sd} ${st}`) { fehler.textContent = 'Das Ende muss nach dem Beginn liegen.'; return; }
        daten.start_date_time = `${sd} ${st}:00`;
        daten.end_date_time = `${ed} ${et}:00`;
      }
      if (w('f-ort')) daten.location = w('f-ort');
      if (w('f-text')) daten.description = w('f-text');
      const knopf = sr.querySelector('[data-akt="speichern"]');
      knopf.disabled = true;
      knopf.textContent = 'Speichere …';
      try {
        await this._hass.callService('calendar', 'create_event', daten, { entity_id: k.entity });
        this._detailZu();
        this._cache = {};
        const [y, m, d] = sd.split('-').map(Number);
        this._gewaehlt = new Date(y, m - 1, d);
        this._monat = new Date(y, m - 1, 1);
        this._popRender();
        this._kachelLaden();
      } catch (err) {
        fehler.textContent = 'Speichern fehlgeschlagen: ' + (err?.message || err);
        knopf.disabled = false;
        knopf.textContent = 'Speichern';
      }
    }
  }

  /* ---------- Editor ---------- */
  const EDITOR_CSS = `
:host { display: block; }
* { box-sizing: border-box; }
.abschnitt { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 14px; padding: 12px; margin-bottom: 14px; }
.abschnitt > h3 { margin: 0 0 10px; font-size: 15px; font-weight: 600; }
.reihe { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin-bottom: 10px; }
.reihe.klein { grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); }
ha-entity-picker { display: block; width: 100%; }
label.f { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
label.f input, label.f select { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--divider-color, rgba(127,127,127,.35)); background: var(--card-background-color, transparent); color: var(--primary-text-color); font: inherit; font-size: 14px; }
label.cb { display: flex; align-items: center; gap: 8px; font-size: 14px; margin-bottom: 8px; }
.ein { border: 1px dashed var(--divider-color, rgba(127,127,127,.35)); border-radius: 10px; padding: 10px; margin-bottom: 8px; }
.ein-kopf { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; font-size: 12px; color: var(--secondary-text-color); }
.ein-kopf span { flex: 1; display: flex; align-items: center; gap: 6px; }
.ein-kopf i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.ib { width: 32px; height: 32px; border-radius: 8px; border: 0; background: transparent; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; --mdc-icon-size: 18px; }
.ib:hover { background: rgba(127,127,127,.15); }
.ib.rot { color: var(--error-color, #ff453a); }
.knopf { padding: 9px 14px; border-radius: 10px; border: 0; cursor: pointer; background: rgba(127,127,127,.15); color: var(--primary-text-color); font: inherit; font-size: 14px; font-weight: 500; }
.farbwahl { display: flex; gap: 8px; align-items: center; }
.farbwahl input[type=color] { flex: none; width: 46px; height: 42px; padding: 3px; border-radius: 10px; cursor: pointer; }
.farbwahl input[type=text] { flex: 1; }
.hinweis { font-size: 12.5px; color: var(--secondary-text-color); margin: 0 0 10px; }
`;

  class KalenderKarteEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
    }

    setConfig(config) {
      const neu = klon(config);
      if (this._config && JSON.stringify(neu) === JSON.stringify(this._config)) return;
      this._config = neu;
      if (!Array.isArray(this._config.kalender)) this._config.kalender = [];
      this._render();
    }

    set hass(hass) {
      const erst = !this._hass;
      this._hass = hass;
      this.shadowRoot.querySelectorAll('ha-entity-picker').forEach((p) => (p.hass = hass));
      if (erst) this._render();
    }

    connectedCallback() { this._helfer(); }

    async _helfer() {
      if (customElements.get('ha-entity-picker')) return;
      try {
        const h = await window.loadCardHelpers();
        const c = await h.createCardElement({ type: 'entities', entities: [] });
        await c.constructor.getConfigElement();
      } catch (e) { /* ignorieren */ }
      await customElements.whenDefined('ha-entity-picker');
      this._render();
    }

    _senden() {
      this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: klon(this._config) }, bubbles: true, composed: true }));
    }

    _get(pfad) { return pfad.split('.').reduce((o, k) => (o == null ? undefined : o[k]), this._config); }

    _set(pfad, wert) {
      const k = pfad.split('.');
      let o = this._config;
      for (let i = 0; i < k.length - 1; i++) {
        if (o[k[i]] == null) o[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {};
        o = o[k[i]];
      }
      const last = k[k.length - 1];
      if (wert === '' || wert === null || wert === undefined) { if (Array.isArray(o)) o[last] = ''; else delete o[last]; }
      else o[last] = wert;
    }

    _render() {
      if (!this._config) return;
      const c = this._config;
      const pick = (p, l) => `<ha-entity-picker data-p="${p}" data-l="${esc(l)}"></ha-entity-picker>`;
      const txt = (p, l, typ = 'text', ph = '') =>
        `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === 'zahl' ? 'number' : 'text'}" value="${esc(this._get(p) ?? '')}" placeholder="${esc(ph)}"></label>`;
      const cb = (p, l, std) => `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${(this._get(p) ?? std) ? 'checked' : ''}>${l}</label>`;
      const wahl = (p, l, opt, std) => {
        const m = this._get(p) || std;
        return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="text">${opt.map(([k, v]) => `<option value="${k}" ${k === m ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;
      };
      const farbwahl = (p, std, ph) => {
        const f = this._get(p) || std;
        return `<div class="farbwahl">
          <input type="color" data-p="${p}" data-typ="text" value="${esc(/^#[0-9a-f]{6}$/i.test(f) ? f : std)}">
          <input type="text" data-p="${p}" data-typ="text" value="${esc(f)}" placeholder="${ph}">
        </div>`;
      };
      const ib = (akt, icon, i, extra = '') => `<button class="ib ${extra}" data-akt="${akt}" data-i="${i}"><ha-icon icon="${icon}"></ha-icon></button>`;

      const kal = c.kalender.map((k, i) => {
        const std = PALETTE[i % PALETTE.length];
        return `<div class="ein">
          <div class="ein-kopf"><span><i style="background:${esc(farbOk(k.farbe) ? k.farbe : std)}"></i>Kalender ${i + 1}</span>
            ${ib('hoch', 'mdi:arrow-up', i)}${ib('runter', 'mdi:arrow-down', i)}${ib('weg', 'mdi:delete-outline', i, 'rot')}</div>
          <div class="reihe">${pick(`kalender.${i}.entity`, 'Kalender (calendar.…)')}</div>
          <div class="reihe">${txt(`kalender.${i}.name`, 'Name (optional)')}<label class="f"><span>Farbe</span>${farbwahl(`kalender.${i}.farbe`, std, std)}</label></div>
        </div>`;
      }).join('');


      this.shadowRoot.innerHTML = `<style>${EDITOR_CSS}</style>
        <div class="abschnitt">
          <h3>Allgemein</h3>
          <div class="reihe">${txt('name', 'Name', 'text', 'Kalender')}${txt('icon', 'Icon', 'text', 'mdi:calendar-month')}</div>
          <div class="reihe klein">${txt('anzahl', 'Termine auf der Kachel', 'zahl', '5')}${txt('tage', 'Tage im Voraus', 'zahl', '14')}${txt('popup_breite', 'Pop-up-Breite (px)', 'zahl', '1150')}</div>
          <div class="reihe">${wahl('tagesliste', 'Tagesliste im Pop-up', [['rechts', 'Rechts neben dem Monat'], ['links', 'Links neben dem Monat']], 'rechts')}</div>
          ${cb('ort_zeigen', 'Ort auf der Kachel anzeigen', true)}
          ${cb('termin_erstellen', 'Knopf „+ Termin“ im Pop-up (nur bei Kalendern, die das unterstützen)', true)}
        </div>
        <div class="abschnitt">
          <h3>Kalender</h3>
          <p class="hinweis">Jede calendar-Entität geht, z. B. aus der Google-Kalender-Integration. Die Farbe färbt die Termine auf der Kachel und im Monat.</p>
          ${kal}
          <button class="knopf" data-akt="neu">+ Kalender hinzufügen</button>
        </div>
        <div class="abschnitt" id="farben"></div>`;

      this.shadowRoot.querySelectorAll('ha-entity-picker').forEach((el) => {
        el.hass = this._hass;
        el.value = this._get(el.dataset.p) || '';
        el.label = el.dataset.l;
        el.includeDomains = ['calendar'];
        el.addEventListener('value-changed', (e) => {
          e.stopPropagation();
          const v = e.detail?.value || '';
          if ((this._get(el.dataset.p) || '') === v) return;
          this._set(el.dataset.p, v);
          this._senden();
        });
      });
      this.shadowRoot.querySelectorAll('input[data-p], select[data-p]').forEach((el) => {
        el.addEventListener('change', () => {
          const typ = el.dataset.typ;
          let v = typ === 'bool' ? el.checked : el.value.trim();
          if (typ === 'zahl' && v !== '') v = Number(v);
          this._set(el.dataset.p, v);
          this._senden();
          if (el.tagName === 'SELECT' || el.type === 'color' || el.dataset.p.endsWith('farbe')) this._render();
        });
      });
      this.shadowRoot.querySelectorAll('[data-akt]').forEach((el) => el.addEventListener('click', () => this._aktion(el)));
      this._farbenEinbauen();
    }

    /* Einheitlicher Abschnitt „Farben“ (HASOS-FARBEN) */
    _farbenEinbauen() {
      const ziel = this.shadowRoot.getElementById('farben');
      if (!ziel) return;
      if (!this._farben) {
        this._farben = document.createElement('hasos-farben-editor');
        this._farben.addEventListener('farben-changed', (e) => {
          hfUebernehmenIn(this._config, e.detail.werte, FARBEN_OPT);
          this._senden();
        });
      }
      this._farben.optionen = FARBEN_OPT;
      if (this._hass) this._farben.hass = this._hass;
      this._farben.config = this._config;
      ziel.appendChild(this._farben);
    }

    _aktion(el) {
      const a = el.dataset.akt, i = +el.dataset.i, l = this._config.kalender;
      const tausch = (x, y) => { if (y < 0 || y >= l.length) return false; [l[x], l[y]] = [l[y], l[x]]; return true; };
      if (a === 'neu') l.push({ entity: '', farbe: PALETTE[l.length % PALETTE.length] });
      else if (a === 'weg') l.splice(i, 1);
      else if (a === 'hoch') { if (!tausch(i, i - 1)) return; }
      else if (a === 'runter') { if (!tausch(i, i + 1)) return; }
      else return;
      this._senden();
      this._render();
    }
  }

  if (!customElements.get('kalender-karte')) __hasosDefine('kalender-karte', KalenderKarte);
  if (!customElements.get('kalender-karte-editor')) __hasosDefine('kalender-karte-editor', KalenderKarteEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === 'kalender-karte')) {
    window.customCards.push({
      type: 'kalender-karte',
      name: 'Kalender-Karte',
      description: 'Anstehende Termine (z. B. Google Kalender) auf der Kachel, Monatsansicht mit Tagesliste und neuem Termin im Pop-up',
      preview: false,
    });
  }

  console.info(`%c KALENDER-KARTE %c v${VERSION} `, 'background:#4f9dff;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#333;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
})();

  __hasosKarten.push("kalender-karte 1.1.0");
} catch (e) {
  console.error("HasOS: kalender-karte konnte nicht geladen werden", e);
}

/* ===== kamera-karte v1.5.0 ===== */
try {
/*
 * kamera-karte.js – Home Assistant Custom Card
 * Live-Kamera als Kachel-Hintergrund, Klick öffnet Pop-up mit allen Kameras.
 * Stil passend zu raum-karte / server-karte / energie-fluss-karte.
 * Version 1.3.0
 */
const KK_VERSION = '1.5.0';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

const KK_FORMATE = {
  '16:9': '16 / 9',
  '4:3': '4 / 3',
  '3:2': '3 / 2',
  '21:9': '21 / 9',
  '32:9': '32 / 9',
  '1:1': '1 / 1',
  '9:16': '9 / 16',
};

const KK_STANDARD = {
  titel: 'Kameras',
  symbol: 'mdi:cctv',
  kachel_breite: 'normal',      // normal | doppelt
  kachel_hoehe: 190,            // px
  kachel_ansicht: 'live',       // live | auto (Standbild alle 10 s)
  spalten: 2,                   // Spalten im Pop-up
  spalten_mobil: 1,             // Spalten im Pop-up auf dem Handy
  abstand: 10,                  // px zwischen den Kameras
  popup_breite: 1400,           // px (max.)
  popup_anpassung: 'cover',     // cover (füllen) | contain (ganzes Bild)
  popup_ansicht: 'live',        // live | auto
  luecken_fuellen: true,        // Lücken im Raster automatisch auffüllen
  namen_anzeigen: true,
};

const KK_KAMERA_STANDARD = { breite: 1, format: 'auto', spalte: 0, zeile: 0 };

/* Farben (HASOS-FARBEN) */
const KK_FARBEN_OPT = {
  standard: 'live',
  kachelExtra: [['live', 'Live-Kamerabild']],
  akzent: '#e6c463',
  akzentName: 'Gelb',
  akzentHilfe: 'Färbt das Symbol, wenn eine Kamera Bewegung meldet. Blöcke sind die Kamera-Kacheln im Pop-up.',
};
const KK_FARB_KEYS = ['--kk-popbg', '--kk-blockbg', '--kk-akzent', '--kk-akzent-text'];
function kkFarbenAnwenden(el, c) {
  const v = {};
  const p = hfPopup(c);
  if (p.farbe || p.bild) v['--kk-popbg'] = p.farbe || p.bild;
  const b = hfBlock(c);
  if (b) v['--kk-blockbg'] = b;
  const a = hfAkzent(c);
  if (a) { v['--kk-akzent'] = a.farbe; v['--kk-akzent-text'] = a.text; }
  KK_FARB_KEYS.forEach((k) => (v[k] ? el.style.setProperty(k, v[k]) : el.style.removeProperty(k)));
}

/* ---------------- Hilfsfunktionen ---------------- */

function kkKameraListe(config) {
  return (config.kameras || [])
    .map((k) => (typeof k === 'string' ? { entity: k } : { ...k }))
    .filter((k) => k && k.entity);
}

function kkBreite(k, spalten) {
  return Math.max(1, Math.min(parseInt(k.breite, 10) || 1, spalten));
}

function kkFormat(k, breite) {
  const f = k.format;
  if (f && f !== 'auto') {
    if (KK_FORMATE[f]) return KK_FORMATE[f];
    const m = String(f).match(/^\s*(\d+(?:\.\d+)?)\s*[:/x]\s*(\d+(?:\.\d+)?)\s*$/);
    if (m) return `${m[1]} / ${m[2]}`;
  }
  return breite >= 2 ? '32 / 9' : '16 / 9';
}

function kkFormatZahl(formatString) {
  const [a, b] = formatString.split('/').map((x) => parseFloat(x));
  return a && b ? a / b : 16 / 9;
}

function kkName(hass, k) {
  if (k.name) return k.name;
  const st = hass && hass.states[k.entity];
  return (st && st.attributes.friendly_name) || k.entity;
}

function kkOnline(hass, entity) {
  const st = hass && hass.states[entity];
  return !!st && st.state !== 'unavailable' && st.state !== 'unknown';
}

let kkHuiImagePromise = null;
async function kkLadeHuiImage() {
  if (customElements.get('hui-image')) return;
  if (!kkHuiImagePromise) {
    kkHuiImagePromise = (async () => {
      try {
        const helpers = await window.loadCardHelpers();
        await helpers.createCardElement({ type: 'picture-entity', entity: 'camera.kk_laden' });
      } catch (e) { /* egal */ }
      await Promise.race([
        customElements.whenDefined('hui-image'),
        new Promise((r) => setTimeout(r, 4000)),
      ]);
    })();
  }
  await kkHuiImagePromise;
}

let kkEditorPromise = null;
async function kkLadeEditorElemente() {
  if (customElements.get('ha-selector')) return;
  if (!kkEditorPromise) {
    kkEditorPromise = (async () => {
      try {
        const helpers = await window.loadCardHelpers();
        await helpers.createCardElement({ type: 'entities', entities: ['sun.sun'] });
        const cls = customElements.get('hui-entities-card');
        if (cls && cls.getConfigElement) await cls.getConfigElement();
      } catch (e) { /* egal */ }
      await Promise.race([
        customElements.whenDefined('ha-selector'),
        new Promise((r) => setTimeout(r, 4000)),
      ]);
    })();
  }
  await kkEditorPromise;
}

function kkAktualisiereBild(img, hass) {
  const st = hass && hass.states[img._kkEntity];
  if (!st) return;
  const token = st.attributes.access_token;
  const jetzt = Date.now();
  if (img._kkToken === token && img._kkZeit && jetzt - img._kkZeit < 10000) return;
  img._kkToken = token;
  img._kkZeit = jetzt;
  img.src = `/api/camera_proxy/${img._kkEntity}?token=${token}&t=${jetzt}`;
}

function kkErzeugeStream(hass, entity, ansicht, anpassung) {
  let el;
  if (customElements.get('hui-image')) {
    el = document.createElement('hui-image');
    el.hass = hass;
    el.cameraImage = entity;
    el.cameraView = ansicht === 'auto' ? 'auto' : 'live';
    el.fitMode = anpassung === 'contain' ? 'contain' : 'cover';
  } else {
    // Rückfall: Standbild über camera_proxy
    el = document.createElement('img');
    el._kkEntity = entity;
    el.style.objectFit = anpassung === 'contain' ? 'contain' : 'cover';
    kkAktualisiereBild(el, hass);
  }
  el.classList.add('kk-stream');
  return el;
}

function kkErzeugeStandbild(hass, entity, anpassung) {
  const img = document.createElement('img');
  img._kkEntity = entity;
  img.alt = '';
  img.classList.add('kk-stream', 'kk-standbild');
  img.style.objectFit = anpassung === 'contain' ? 'contain' : 'cover';
  kkAktualisiereBild(img, hass);
  return img;
}

function kkAktualisiereStream(el, hass) {
  if (!el || !hass) return;
  if (el.tagName === 'IMG') kkAktualisiereBild(el, hass);
  else el.hass = hass;
}

/* ---------------- CSS ---------------- */

const KK_STREAM_CSS = `
  .kk-stream {
    position: absolute; inset: 0; width: 100%; height: 100%;
    display: block; object-fit: cover;
  }
  .kk-stream img, .kk-stream video { width: 100%; height: 100%; }
`;

const KK_KARTE_CSS = `
  :host { display: block; height: 100%; }
  ha-card.karte {
    position: relative; height: 100%; min-height: var(--kk-h, 190px);
    overflow: hidden; border-radius: 22px;
    border: 1px solid rgba(255,255,255,0.12);
    background: radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, #f1ede4 8%, transparent), transparent 60%), var(--ha-card-background, var(--card-background-color, #1c1c1e));
    box-shadow: none; cursor: pointer; isolation: isolate; outline: none;
    color: #fff; box-sizing: border-box;
    transition: border-color .2s ease, transform .15s ease;
  }
  ha-card.karte:hover { border-color: rgba(255,255,255,0.22); }
  ha-card.karte:active { transform: scale(0.99); }
  ha-card.karte:focus-visible { border-color: rgba(120,150,255,0.7); }
  .bg { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
  ${KK_STREAM_CSS}
  .schleier {
    position: absolute; inset: 0; z-index: 1; pointer-events: none;
    background: linear-gradient(180deg,
      rgba(25,25,27,0.55) 0%, rgba(25,25,27,0.05) 35%,
      rgba(25,25,27,0.15) 55%, rgba(25,25,27,0.88) 100%);
  }
  .inhalt {
    position: relative; z-index: 2; height: 100%; min-height: var(--kk-h, 190px);
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 18px; box-sizing: border-box;
  }
  .oben { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .icon {
    width: 44px; height: 44px; border-radius: 50%; flex: none;
    display: flex; align-items: center; justify-content: center;
    background: rgba(255,255,255,0.14); color: #e8e8e8;
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  }
  .icon.aktiv { background: var(--kk-akzent, #e6c463); color: var(--kk-akzent-text, #3b3220); }
  .icon ha-icon { --mdc-icon-size: 24px; }
  .info { display: flex; gap: 6px; align-items: center; }
  .pille {
    display: flex; align-items: center; gap: 5px;
    padding: 4px 9px; border-radius: 999px;
    background: rgba(20,20,22,0.45);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    font-size: 13px; font-weight: 700; color: #d6d6d6;
  }
  .pille ha-icon { --mdc-icon-size: 15px; }
  .live { font-size: 11px; letter-spacing: 0.6px; }
  .live[hidden] { display: none; }
  .punkt {
    width: 7px; height: 7px; border-radius: 50%; background: #ff5252;
    animation: puls 2s infinite;
  }
  @keyframes puls {
    0% { box-shadow: 0 0 0 0 rgba(255,82,82,0.6); }
    70% { box-shadow: 0 0 0 6px rgba(255,82,82,0); }
    100% { box-shadow: 0 0 0 0 rgba(255,82,82,0); }
  }
  .unten { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
  .texte { min-width: 0; }
  .titel {
    font-size: 16px; font-weight: 700; color: #fff;
    text-shadow: 0 1px 3px rgba(0,0,0,0.5);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .sub {
    font-size: 13px; color: #a8a8a8; margin-top: 3px;
    text-shadow: 0 1px 3px rgba(0,0,0,0.5);
  }
  .sub.aktiv { color: #7fcf9f; }
  .knopf {
    width: 42px; height: 42px; border-radius: 50%; border: none; padding: 0; flex: none;
    background: rgba(255,255,255,0.14); color: #e8e8e8; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    transition: background .2s ease;
  }
  .knopf:hover { background: rgba(255,255,255,0.24); }
  .knopf ha-icon { --mdc-icon-size: 22px; }
  dialog.kk-dialog {
    position: fixed; inset: 0; margin: 0; padding: 0; border: none;
    width: 100vw; height: 100vh; max-width: 100vw; max-height: 100vh;
    background: transparent; overflow: hidden; color: #fff;
  }
  dialog.kk-dialog::backdrop { background: transparent; }
  .kk-popup-host { position: fixed; inset: 0; display: block; }
`;

const KK_POPUP_CSS = `
  * { box-sizing: border-box; }
  ${KK_STREAM_CSS}
  .schatten {
    position: fixed; inset: 0; background: rgba(0,0,0,0.55);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    opacity: 0; transition: opacity .2s ease;
  }
  .fenster {
    position: fixed; left: 50%; top: 50%;
    transform: translate(-50%, -48%) scale(0.98); opacity: 0;
    transition: opacity .2s ease, transform .2s ease;
    width: min(var(--kk-breite, 1400px), 96vw); max-height: 94vh; overflow: auto;
    background: var(--kk-popbg, linear-gradient(145deg, rgba(58,58,60,0.97), rgba(36,36,38,0.97)));
    border: 1px solid rgba(255,255,255,0.12); border-radius: 28px;
    padding: 20px; color: #fff;
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", sans-serif));
    box-shadow: 0 30px 80px rgba(0,0,0,0.5);
    scrollbar-width: thin;
  }
  :host(.offen) .schatten { opacity: 1; }
  :host(.offen) .fenster { opacity: 1; transform: translate(-50%, -50%) scale(1); }

  .kopf { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
  .kopf .icon {
    width: 44px; height: 44px; border-radius: 50%; flex: none;
    display: flex; align-items: center; justify-content: center;
    background: rgba(255,255,255,0.14); color: #e8e8e8;
  }
  .kopf .icon.aktiv { background: var(--kk-akzent, #e6c463); color: var(--kk-akzent-text, #3b3220); }
  .kopf .texte { flex: 1; min-width: 0; }
  .kopf .titel { font-size: 18px; font-weight: 700; }
  .kopf .sub { font-size: 13px; color: #a8a8a8; margin-top: 2px; }
  .kopf .sub.aktiv { color: #7fcf9f; }
  .rund {
    width: 42px; height: 42px; border-radius: 50%; border: none; padding: 0; flex: none;
    background: rgba(255,255,255,0.1); color: #e8e8e8; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: background .2s ease;
  }
  .rund:hover { background: rgba(255,255,255,0.2); }

  .raster {
    display: grid;
    grid-template-columns: repeat(var(--kk-spalten, 2), minmax(0, 1fr));
    gap: var(--kk-abstand, 10px);
    grid-auto-flow: row;
  }
  .raster.dicht { grid-auto-flow: row dense; }
  .kam {
    position: relative; overflow: hidden; align-self: start;
    border-radius: 16px; background: var(--kk-blockbg, #111);
    border: 1px solid rgba(255,255,255,0.1);
    cursor: zoom-in; transition: border-color .2s ease;
  }
  .kam:hover { border-color: rgba(255,255,255,0.28); }
  .kam .stream { position: absolute; inset: 0; }
  .kam .leer {
    position: absolute; inset: 0; display: none;
    align-items: center; justify-content: center; color: #777;
  }
  .kam .leer ha-icon { --mdc-icon-size: 36px; }
  .kam.offline .leer { display: flex; }
  .kam.offline .stream { opacity: 0.25; }
  .name {
    position: absolute; left: 10px; bottom: 10px; max-width: calc(100% - 20px);
    display: flex; align-items: center; gap: 6px;
    padding: 5px 11px; border-radius: 999px;
    background: rgba(20,20,22,0.55);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    font-size: 12px; font-weight: 600; color: #eee; pointer-events: none;
  }
  .name .txt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .name .p { width: 7px; height: 7px; border-radius: 50%; background: #7fcf9f; flex: none; }
  .kam.offline .name .p { background: #888; }
  .ohne-namen .name { display: none; }
  .gross {
    position: absolute; top: 10px; right: 10px;
    width: 34px; height: 34px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: rgba(20,20,22,0.55); color: #eee;
    opacity: 0; transition: opacity .2s ease; pointer-events: none;
  }
  .gross ha-icon { --mdc-icon-size: 20px; }
  .kam:hover .gross { opacity: 1; }

  .vollbild {
    position: fixed; inset: 0; display: none;
    align-items: center; justify-content: center;
    background: rgba(0,0,0,0.85);
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  .vollbild.offen { display: flex; }
  .vb-rahmen {
    position: relative; overflow: hidden; border-radius: 20px; background: #000;
    border: 1px solid rgba(255,255,255,0.12);
  }
  .vb-stream { position: absolute; inset: 0; }
  .vb-zu { position: absolute; top: 12px; right: 12px; background: rgba(20,20,22,0.6); }
  .vollbild .name { left: 14px; bottom: 14px; font-size: 13px; }

  .hinweis { color: #a8a8a8; font-size: 14px; padding: 30px; text-align: center; }

  @media (max-width: 700px) {
    .fenster {
      left: 0; top: 0; transform: none !important;
      width: 100vw; height: 100%; max-height: 100%;
      border-radius: 0; padding: 14px;
    }
    .raster { grid-template-columns: repeat(var(--kk-spalten-mobil, 1), minmax(0, 1fr)); }
    .kam { grid-column: auto / span var(--kk-bm, 1) !important; grid-row: auto !important; }
  }
`;

const KK_EDITOR_CSS = `
  .ed { display: flex; flex-direction: column; gap: 14px; }
  .abschnitt {
    border: 1px solid var(--divider-color, rgba(255,255,255,0.12));
    border-radius: 14px; padding: 12px;
  }
  .ab-kopf {
    display: flex; align-items: center; gap: 8px;
    font-weight: 600; font-size: 15px; margin-bottom: 12px;
  }
  .ab-kopf ha-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }
  .ab-inhalt { display: flex; flex-direction: column; gap: 10px; }
  .reihe { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: center; }
  .reihe.drei { grid-template-columns: 1fr 1fr 1fr; }
  ha-selector { display: block; width: 100%; }
  .kam-box {
    background: var(--secondary-background-color, rgba(255,255,255,0.04));
    border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 10px;
  }
  .kam-kopf { display: flex; align-items: center; gap: 8px; }
  .kam-nr {
    width: 26px; height: 26px; border-radius: 50%; flex: none;
    display: flex; align-items: center; justify-content: center;
    background: #e6c463; color: #3b3220; font-weight: 700; font-size: 13px;
  }
  .kam-titel { flex: 1; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ib {
    width: 32px; height: 32px; border-radius: 50%; border: none; padding: 0;
    background: transparent; color: var(--primary-text-color); cursor: pointer;
    display: flex; align-items: center; justify-content: center;
  }
  .ib:hover { background: rgba(127,127,127,0.18); }
  .ib:disabled { opacity: 0.3; cursor: default; }
  .ib.rot { color: var(--error-color, #db4437); }
  .ib ha-icon { --mdc-icon-size: 20px; }
  .hinzu {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    border: 1px dashed var(--divider-color, rgba(255,255,255,0.25));
    background: transparent; color: var(--primary-text-color);
    border-radius: 12px; padding: 10px; cursor: pointer; font-size: 14px;
  }
  .hinzu:hover { background: rgba(127,127,127,0.12); }
  .tipp { font-size: 12px; color: var(--secondary-text-color); line-height: 1.4; }
  .vorschau-titel { font-size: 13px; color: var(--secondary-text-color); margin-top: 4px; }
  .vorschau {
    display: grid; gap: 4px; padding: 8px; border-radius: 10px;
    background: rgba(0,0,0,0.25);
  }
  .vorschau.dicht { grid-auto-flow: row dense; }
  .vk {
    border-radius: 6px; background: rgba(230,196,99,0.22);
    border: 1px solid rgba(230,196,99,0.6); align-self: start;
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 600; color: var(--primary-text-color);
    overflow: hidden; padding: 2px; text-align: center; min-height: 18px;
  }
`;

/* ---------------- Pop-up ---------------- */

class KameraPopup {
  constructor(karte) {
    this.karte = karte;
    this.kacheln = [];
    this.streams = [];
    this.standbilder = [];
    this.vbStream = null;
    this.vbBild = null;
    this.host = null;
    this.dialog = null;
    this._esc = (e) => {
      if (e.key !== 'Escape') return;
      if (this.vbOffen) this.schliesseVollbild();
      else this.schliessen();
    };
  }

  oeffnen() {
    const c = this.karte._config;
    const kameras = this.karte._kameras;
    const spalten = Math.max(1, parseInt(c.spalten, 10) || 2);
    const spaltenMobil = Math.max(1, parseInt(c.spalten_mobil, 10) || 1);
    const abstand = Number.isFinite(Number(c.abstand)) ? Number(c.abstand) : 10;

    // Pop-up bleibt im Home-Assistant-Baum (wichtig für die Streams)
    // und liegt dank <dialog>.showModal() trotzdem über allem.
    const dialog = document.createElement('dialog');
    dialog.className = 'kk-dialog';
    const host = document.createElement('div');
    host.className = 'kk-popup-host';
    dialog.appendChild(host);
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this._esc({ key: 'Escape' });
    });
    dialog.addEventListener('click', (e) => e.stopPropagation());
    this.dialog = dialog;
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>${KK_POPUP_CSS}</style>
      <div class="schatten"></div>
      <div class="fenster" role="dialog" aria-modal="true">
        <div class="kopf">
          <div class="icon"><ha-icon></ha-icon></div>
          <div class="texte"><div class="titel"></div><div class="sub"></div></div>
          <button class="rund zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        <div class="raster"></div>
      </div>
      <div class="vollbild">
        <div class="vb-rahmen">
          <div class="vb-stream"></div>
          <div class="name"><span class="p"></span><span class="txt"></span></div>
          <button class="rund vb-zu" title="Zurück"><ha-icon icon="mdi:arrow-collapse-all"></ha-icon></button>
        </div>
      </div>`;

    this.host = host;
    this.root = root;
    kkFarbenAnwenden(host, c);
    root.querySelector('.fenster').style.setProperty('--kk-breite', `${Number(c.popup_breite) || 1400}px`);
    root.querySelector('.kopf .icon ha-icon').setAttribute('icon', c.symbol || 'mdi:cctv');
    root.querySelector('.kopf .titel').textContent = c.titel || 'Kameras';
    root.querySelector('.schatten').addEventListener('click', () => this.schliessen());
    root.querySelector('.zu').addEventListener('click', () => this.schliessen());

    const vollbild = root.querySelector('.vollbild');
    vollbild.addEventListener('click', (e) => { if (e.target === vollbild) this.schliesseVollbild(); });
    root.querySelector('.vb-zu').addEventListener('click', (e) => { e.stopPropagation(); this.schliesseVollbild(); });

    const raster = root.querySelector('.raster');
    raster.style.setProperty('--kk-spalten', spalten);
    raster.style.setProperty('--kk-spalten-mobil', spaltenMobil);
    raster.style.setProperty('--kk-abstand', `${abstand}px`);
    if (c.luecken_fuellen !== false) raster.classList.add('dicht');
    if (c.namen_anzeigen === false) raster.classList.add('ohne-namen');

    if (!kameras.length) {
      raster.innerHTML = '<div class="hinweis">Noch keine Kameras eingetragen.</div>';
    }

    kameras.forEach((k) => {
      const b = kkBreite(k, spalten);
      const kachel = document.createElement('div');
      kachel.className = 'kam';
      const sp = Math.min(parseInt(k.spalte, 10) || 0, spalten);
      const ze = parseInt(k.zeile, 10) || 0;
      if (sp > 0) {
        kachel.style.gridColumn = `${sp} / span ${Math.min(b, spalten - sp + 1)}`;
      } else {
        kachel.style.gridColumn = `span ${b}`;
      }
      if (ze > 0) kachel.style.gridRow = `${ze}`;
      kachel.style.setProperty('--kk-bm', Math.min(b, spaltenMobil));
      kachel.style.aspectRatio = kkFormat(k, b);
      kachel.innerHTML = `
        <div class="stream"></div>
        <div class="leer"><ha-icon icon="mdi:video-off-outline"></ha-icon></div>
        <div class="name"><span class="p"></span><span class="txt"></span></div>
        <div class="gross"><ha-icon icon="mdi:fullscreen"></ha-icon></div>`;
      kachel.addEventListener('click', () => this.oeffneVollbild(k, b));
      raster.appendChild(kachel);
      this.kacheln.push({ k, kachel });
    });

    this.karte.shadowRoot.appendChild(dialog);
    try {
      dialog.showModal();
    } catch (e) {
      dialog.setAttribute('open', '');
      dialog.style.zIndex = '10000';
    }
    requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('offen')));

    const hass = this.karte._hass;
    // Sofort ein Standbild anzeigen, der Live-Stream legt sich darüber
    this.kacheln.forEach(({ k, kachel }) => {
      const bild = kkErzeugeStandbild(hass, k.entity, c.popup_anpassung);
      kachel.querySelector('.stream').appendChild(bild);
      this.standbilder.push(bild);
    });

    this.setHass(hass);

    kkLadeHuiImage().then(() => {
      if (!this.host) return;
      const h = this.karte._hass;
      this.kacheln.forEach(({ k, kachel }) => {
        const s = kkErzeugeStream(h, k.entity, c.popup_ansicht, c.popup_anpassung);
        kachel.querySelector('.stream').appendChild(s);
        this.streams.push(s);
      });
    });
  }

  oeffneVollbild(k, b) {
    if (!this.root) return;
    const c = this.karte._config;
    const vb = this.root.querySelector('.vollbild');
    const rahmen = this.root.querySelector('.vb-rahmen');
    const ziel = this.root.querySelector('.vb-stream');
    const format = kkFormat(k, b);
    const verh = kkFormatZahl(format);
    rahmen.style.aspectRatio = format;
    rahmen.style.width = `min(96vw, calc(88vh * ${verh}))`;
    ziel.innerHTML = '';
    this.vbKamera = k;
    rahmen.querySelector('.name .txt').textContent = kkName(this.karte._hass, k);
    rahmen.querySelector('.name').style.display = c.namen_anzeigen === false ? 'none' : '';
    vb.classList.add('offen');
    this.vbOffen = true;
    this.vbBild = kkErzeugeStandbild(this.karte._hass, k.entity, 'contain');
    ziel.appendChild(this.vbBild);
    kkLadeHuiImage().then(() => {
      if (!this.vbOffen || this.vbKamera !== k) return;
      this.vbStream = kkErzeugeStream(this.karte._hass, k.entity, 'live', 'contain');
      ziel.appendChild(this.vbStream);
    });
  }

  schliesseVollbild() {
    if (!this.root) return;
    this.root.querySelector('.vollbild').classList.remove('offen');
    this.root.querySelector('.vb-stream').innerHTML = '';
    this.vbStream = null;
    this.vbBild = null;
    this.vbKamera = null;
    this.vbOffen = false;
  }

  setHass(hass) {
    if (!this.root || !hass) return;
    this.streams.forEach((s) => kkAktualisiereStream(s, hass));
    this.standbilder.forEach((b) => kkAktualisiereBild(b, hass));
    if (this.vbStream) kkAktualisiereStream(this.vbStream, hass);
    if (this.vbBild) kkAktualisiereBild(this.vbBild, hass);
    let online = 0;
    this.kacheln.forEach(({ k, kachel }) => {
      const on = kkOnline(hass, k.entity);
      if (on) online += 1;
      kachel.classList.toggle('offline', !on);
      kachel.querySelector('.name .txt').textContent = kkName(hass, k);
    });
    const n = this.kacheln.length;
    const sub = this.root.querySelector('.kopf .sub');
    sub.textContent = n ? `${online} von ${n} online` : 'Keine Kameras';
    sub.classList.toggle('aktiv', online > 0);
    this.root.querySelector('.kopf .icon').classList.toggle('aktiv', online > 0);
  }

  schliessen() {
    if (this.host) {
      const host = this.host;
      const dialog = this.dialog;
      host.classList.remove('offen');
      setTimeout(() => {
        try { if (dialog.open) dialog.close(); } catch (e) { /* egal */ }
        dialog.remove();
      }, 200);
    }
    this.host = null;
    this.dialog = null;
    this.root = null;
    this.streams = [];
    this.standbilder = [];
    this.kacheln = [];
    this.vbStream = null;
    this.vbBild = null;
    if (this.karte._popup === this) {
      this.karte._popup = null;
      this.karte._popupGeschlossen();
    }
  }
}

/* ---------------- Karte ---------------- */

class KameraKarte extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._popup = null;
    this._bgStream = null;
    this._bgLaedt = false;
    this._gerendert = false;
  }

  static getConfigElement() {
    return document.createElement('kamera-karte-editor');
  }

  static getStubConfig(hass) {
    const kameras = hass
      ? Object.keys(hass.states).filter((e) => e.startsWith('camera.')).slice(0, 4)
      : [];
    return { titel: 'Kameras', kameras: kameras.map((e) => ({ entity: e })) };
  }

  setConfig(config) {
    if (!config) throw new Error('Keine Konfiguration');
    this._config = hfNorm({ ...KK_STANDARD, ...config });
    this._kameras = kkKameraListe(config);
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._gerendert) return;
    if (this._bgStream) kkAktualisiereStream(this._bgStream, hass);
    else if (!this._popup) this._baueHintergrund();
    this._aktualisiereTexte();
    if (this._popup) this._popup.setHass(hass);
  }

  connectedCallback() {
    if (this._gerendert && this._hass && !this._bgStream) this._baueHintergrund();
  }

  disconnectedCallback() {
    this._entferneHintergrund();
    if (this._popup) this._popup.schliessen();
  }

  getCardSize() {
    return Math.max(2, Math.ceil((Number(this._config && this._config.kachel_hoehe) || 190) / 50));
  }

  getGridOptions() {
    const doppelt = this._config && this._config.kachel_breite === 'doppelt';
    return { columns: doppelt ? 12 : 6, min_columns: doppelt ? 6 : 3 };
  }

  getLayoutOptions() {
    const doppelt = this._config && this._config.kachel_breite === 'doppelt';
    return { grid_columns: doppelt ? 4 : 2 };
  }

  _hintergrundEntity() {
    if ((this._config.kachel_hintergrund || 'live') !== 'live') return null;
    return this._config.hintergrund_kamera || (this._kameras[0] && this._kameras[0].entity) || null;
  }

  _render() {
    const c = this._config;
    this._entferneHintergrund();
    this.shadowRoot.innerHTML = `
      <style>${KK_KARTE_CSS}</style>
      <ha-card class="karte" tabindex="0">
        <div class="bg"></div>
        <div class="schleier"></div>
        <div class="inhalt">
          <div class="oben">
            <div class="icon"><ha-icon></ha-icon></div>
            <div class="info">
              <span class="pille live" hidden><span class="punkt"></span>LIVE</span>
            </div>
          </div>
          <div class="unten">
            <div class="texte"><div class="titel"></div><div class="sub"></div></div>
            <button class="knopf" title="Alle Kameras öffnen"><ha-icon icon="mdi:arrow-expand-all"></ha-icon></button>
          </div>
        </div>
      </ha-card>`;

    const card = this.shadowRoot.querySelector('ha-card');
    card.style.setProperty('--kk-h', `${Number(c.kachel_hoehe) || 190}px`);
    card.style.background = hfKachel(c, KK_FARBEN_OPT).bg;
    kkFarbenAnwenden(card, c);
    card.addEventListener('click', () => this._oeffnePopup());
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this._oeffnePopup();
      }
    });
    this.shadowRoot.querySelector('.icon ha-icon').setAttribute('icon', c.symbol || 'mdi:cctv');
    this.shadowRoot.querySelector('.titel').textContent = c.titel || 'Kameras';
    this._gerendert = true;
    if (this._hass) {
      this._baueHintergrund();
      this._aktualisiereTexte();
    }
  }

  _baueHintergrund() {
    if (this._bgStream || this._bgLaedt || !this._hass) return;
    if (!this._hintergrundEntity()) return;
    this._bgLaedt = true;
    kkLadeHuiImage().then(() => {
      this._bgLaedt = false;
      const bg = this.shadowRoot.querySelector('.bg');
      const ent = this._hintergrundEntity();
      if (!bg || !ent || this._bgStream || !this.isConnected) return;
      this._bgStream = kkErzeugeStream(this._hass, ent, this._config.kachel_ansicht, 'cover');
      bg.appendChild(this._bgStream);
      this._aktualisiereTexte();
    });
  }

  _entferneHintergrund() {
    if (this._bgStream) this._bgStream.remove();
    this._bgStream = null;
  }

  _aktualisiereTexte() {
    const r = this.shadowRoot;
    if (!r || !this._hass) return;
    const n = this._kameras.length;
    const online = this._kameras.filter((k) => kkOnline(this._hass, k.entity)).length;
    const sub = r.querySelector('.sub');
    if (!sub) return;
    sub.textContent = n ? `${online} von ${n} online` : 'Keine Kameras';
    sub.classList.toggle('aktiv', online > 0);
    r.querySelector('.icon').classList.toggle('aktiv', online > 0);
    const bgEnt = this._hintergrundEntity();
    const live = r.querySelector('.live');
    live.hidden = !(bgEnt && this._config.kachel_ansicht !== 'auto' && kkOnline(this._hass, bgEnt));
  }

  _oeffnePopup() {
    if (this._popup) return;
    // Hintergrund-Stream pausieren, damit der Browser genug Verbindungen
    // für die Streams im Pop-up frei hat
    this._entferneHintergrund();
    this._popup = new KameraPopup(this);
    this._popup.oeffnen();
  }

  _popupGeschlossen() {
    if (this._hass && this.isConnected) this._baueHintergrund();
  }
}

/* ---------------- Editor ---------------- */

class KameraKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._felder = [];
    this._kamTitel = [];
    this._signatur = null;
  }

  set hass(hass) {
    this._hass = hass;
    this._felder.forEach((f) => { f.hass = hass; });
    if (this._config && this._signatur === null) this._render();
    else this._aktualisiereTitel();
  }

  setConfig(config) {
    this._config = JSON.parse(JSON.stringify(config || {}));
    this._config.kameras = (this._config.kameras || []).map((k) =>
      typeof k === 'string' ? { entity: k } : k
    );
    this._render();
  }

  async _render() {
    if (!this._config) return;
    await kkLadeEditorElemente();
    const sig = String(this._config.kameras.length);
    if (sig === this._signatur) {
      this._aktualisiereWerte();
      return;
    }
    this._signatur = sig;
    this._felder = [];
    this._kamTitel = [];

    const r = this.shadowRoot;
    r.innerHTML = `<style>${KK_EDITOR_CSS}</style><div class="ed"></div>`;
    const ed = r.querySelector('.ed');

    const abschnitt = (titel, icon) => {
      const s = document.createElement('div');
      s.className = 'abschnitt';
      s.innerHTML = `<div class="ab-kopf"><ha-icon icon="${icon}"></ha-icon><span>${titel}</span></div><div class="ab-inhalt"></div>`;
      ed.appendChild(s);
      return s.querySelector('.ab-inhalt');
    };
    const reihe = (ziel, els, klasse = '') => {
      const d = document.createElement('div');
      d.className = `reihe ${klasse}`;
      els.forEach((e) => d.appendChild(e));
      ziel.appendChild(d);
    };
    const auswahl = (optionen, eigene = false) => ({
      select: {
        mode: 'dropdown',
        custom_value: eigene,
        options: optionen.map(([value, label]) => ({ value, label })),
      },
    });
    const zahl = (min, max, step = 1, einheit) => ({
      number: { min, max, step, mode: 'box', ...(einheit ? { unit_of_measurement: einheit } : {}) },
    });

    // Kachel
    const a1 = abschnitt('Kachel im Dashboard', 'mdi:card-outline');
    reihe(a1, [
      this._feld('titel', { text: {} }, 'Titel'),
      this._feld('symbol', { icon: {} }, 'Symbol'),
    ]);
    a1.appendChild(this._feld('hintergrund_kamera', { entity: { domain: 'camera' } }, 'Live-Hintergrund (leer = erste Kamera)'));
    reihe(a1, [
      this._feld('kachel_breite', auswahl([['normal', 'Normal'], ['doppelt', 'Doppelte Breite']]), 'Kachelbreite'),
      this._feld('kachel_hoehe', zahl(120, 600, 10, 'px'), 'Kachelhöhe'),
    ]);
    a1.appendChild(this._feld('kachel_ansicht', auswahl([['live', 'Live-Stream'], ['auto', 'Standbild (alle 10 s, spart Leistung)']]), 'Hintergrund-Ansicht'));

    // Pop-up & Anordnung
    const a2 = abschnitt('Pop-up & Anordnung', 'mdi:view-grid-outline');
    reihe(a2, [
      this._feld('spalten', zahl(1, 6), 'Spalten'),
      this._feld('spalten_mobil', zahl(1, 3), 'Spalten am Handy'),
    ]);
    reihe(a2, [
      this._feld('abstand', zahl(0, 40, 1, 'px'), 'Abstand'),
      this._feld('popup_breite', zahl(500, 3000, 50, 'px'), 'Pop-up-Breite (max.)'),
    ]);
    reihe(a2, [
      this._feld('popup_anpassung', auswahl([['cover', 'Füllen (zuschneiden)'], ['contain', 'Ganzes Bild']]), 'Bildanpassung'),
      this._feld('popup_ansicht', auswahl([['live', 'Live-Stream'], ['auto', 'Standbild (alle 10 s)']]), 'Ansicht im Pop-up'),
    ]);
    reihe(a2, [
      this._feld('luecken_fuellen', { boolean: {} }, 'Lücken automatisch füllen'),
      this._feld('namen_anzeigen', { boolean: {} }, 'Namen anzeigen'),
    ]);
    const vt = document.createElement('div');
    vt.className = 'vorschau-titel';
    vt.textContent = 'Vorschau der Anordnung im Pop-up';
    a2.appendChild(vt);
    this._vorschau = document.createElement('div');
    this._vorschau.className = 'vorschau';
    a2.appendChild(this._vorschau);

    // Farben (einheitlich für alle HasOS-Karten)
    if (!this._farben) {
      this._farben = document.createElement('hasos-farben-editor');
      this._farben.addEventListener('farben-changed', (e) => {
        hfUebernehmenIn(this._config, e.detail.werte, KK_FARBEN_OPT);
        this._feuer();
      });
    }
    this._farben.optionen = KK_FARBEN_OPT;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    ed.appendChild(this._farben);

    // Kameras
    const a3 = abschnitt('Kameras', 'mdi:cctv');
    const tipp = document.createElement('div');
    tipp.className = 'tipp';
    tipp.textContent = 'Breite = wie viele Spalten die Kamera belegt (z. B. 2 für die breite Doppel-Kamera). Spalte/Zeile = feste Position, 0 = automatisch. Mit den Pfeilen änderst du die Reihenfolge.';
    a3.appendChild(tipp);

    const formate = [['auto', 'Automatisch'], ...Object.keys(KK_FORMATE).map((f) => [f, f])];
    this._config.kameras.forEach((k, i) => {
      const box = document.createElement('div');
      box.className = 'kam-box';
      const kopf = document.createElement('div');
      kopf.className = 'kam-kopf';
      kopf.innerHTML = `
        <div class="kam-nr">${i + 1}</div>
        <div class="kam-titel"></div>
        <button class="ib hoch" title="Nach oben"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
        <button class="ib runter" title="Nach unten"><ha-icon icon="mdi:arrow-down"></ha-icon></button>
        <button class="ib rot weg" title="Entfernen"><ha-icon icon="mdi:delete-outline"></ha-icon></button>`;
      const hoch = kopf.querySelector('.hoch');
      const runter = kopf.querySelector('.runter');
      hoch.disabled = i === 0;
      runter.disabled = i === this._config.kameras.length - 1;
      hoch.addEventListener('click', () => this._verschiebe(i, -1));
      runter.addEventListener('click', () => this._verschiebe(i, 1));
      kopf.querySelector('.weg').addEventListener('click', () => this._entferne(i));
      this._kamTitel.push({ i, el: kopf.querySelector('.kam-titel') });
      box.appendChild(kopf);

      box.appendChild(this._feld(`kameras.${i}.entity`, { entity: { domain: 'camera' } }, 'Kamera'));
      reihe(box, [
        this._feld(`kameras.${i}.name`, { text: {} }, 'Name (optional)'),
        this._feld(`kameras.${i}.format`, auswahl(formate, true), 'Seitenverhältnis'),
      ]);
      reihe(box, [
        this._feld(`kameras.${i}.breite`, zahl(1, 6), 'Breite (Spalten)'),
        this._feld(`kameras.${i}.spalte`, zahl(0, 6), 'Spalte (0 = auto)'),
        this._feld(`kameras.${i}.zeile`, zahl(0, 30), 'Zeile (0 = auto)'),
      ], 'drei');
      a3.appendChild(box);
    });

    const hinzu = document.createElement('button');
    hinzu.className = 'hinzu';
    hinzu.innerHTML = '<ha-icon icon="mdi:plus"></ha-icon><span>Kamera hinzufügen</span>';
    hinzu.addEventListener('click', () => this._hinzufuegen());
    a3.appendChild(hinzu);

    this._aktualisiereTitel();
    this._aktualisiereVorschau();
  }

  _feld(pfad, selector, label) {
    const el = document.createElement('ha-selector');
    el.hass = this._hass;
    el.selector = selector;
    el.label = label;
    el.value = this._wert(pfad);
    el._kkPfad = pfad;
    el.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      this._setze(pfad, ev.detail.value);
    });
    this._felder.push(el);
    return el;
  }

  _wert(pfad) {
    const teile = pfad.split('.');
    let obj = this._config;
    for (const t of teile) {
      if (obj === undefined || obj === null) break;
      obj = obj[t];
    }
    if (obj !== undefined && obj !== null) return obj;
    if (teile.length === 1) return KK_STANDARD[pfad];
    if (teile[0] === 'kameras') return KK_KAMERA_STANDARD[teile[2]];
    return undefined;
  }

  _setze(pfad, wert) {
    const teile = pfad.split('.');
    let obj = this._config;
    for (let i = 0; i < teile.length - 1; i += 1) obj = obj[teile[i]];
    const key = teile[teile.length - 1];
    if (wert === undefined || wert === null || wert === '') delete obj[key];
    else obj[key] = wert;
    this._feuer();
    this._aktualisiereTitel();
  }

  _verschiebe(i, richtung) {
    const ziel = i + richtung;
    const k = this._config.kameras;
    if (ziel < 0 || ziel >= k.length) return;
    [k[i], k[ziel]] = [k[ziel], k[i]];
    this._feuer();
    this._aktualisiereWerte();
  }

  _entferne(i) {
    this._config.kameras.splice(i, 1);
    this._feuer();
    this._render();
  }

  _hinzufuegen() {
    this._config.kameras.push({ entity: '' });
    this._feuer();
    this._render();
  }

  _feuer() {
    this._aktualisiereVorschau();
    const config = JSON.parse(JSON.stringify(this._config));
    config.kameras = config.kameras.map((k) => {
      const sauber = {};
      Object.keys(k).forEach((key) => {
        if (k[key] !== '' && k[key] !== undefined && k[key] !== null) sauber[key] = k[key];
      });
      return sauber;
    });
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config }, bubbles: true, composed: true,
    }));
  }

  _aktualisiereWerte() {
    this._felder.forEach((f) => {
      const v = this._wert(f._kkPfad);
      if (f.value !== v) f.value = v;
    });
    this._aktualisiereTitel();
    this._aktualisiereVorschau();
  }

  _aktualisiereTitel() {
    if (!this._config) return;
    this._kamTitel.forEach(({ i, el }) => {
      const k = this._config.kameras[i];
      if (!k) return;
      el.textContent = k.entity ? kkName(this._hass, k) : 'Neue Kamera';
    });
  }

  _aktualisiereVorschau() {
    const v = this._vorschau;
    if (!v || !this._config) return;
    const c = { ...KK_STANDARD, ...this._config };
    const spalten = Math.max(1, parseInt(c.spalten, 10) || 2);
    v.style.gridTemplateColumns = `repeat(${spalten}, minmax(0, 1fr))`;
    v.classList.toggle('dicht', c.luecken_fuellen !== false);
    v.innerHTML = '';
    this._config.kameras.forEach((k, i) => {
      if (!k.entity) return;
      const b = kkBreite(k, spalten);
      const d = document.createElement('div');
      d.className = 'vk';
      const sp = Math.min(parseInt(k.spalte, 10) || 0, spalten);
      const ze = parseInt(k.zeile, 10) || 0;
      d.style.gridColumn = sp > 0 ? `${sp} / span ${Math.min(b, spalten - sp + 1)}` : `span ${b}`;
      if (ze > 0) d.style.gridRow = `${ze}`;
      d.style.aspectRatio = kkFormat(k, b);
      d.textContent = `${i + 1} · ${kkName(this._hass, k)}`;
      v.appendChild(d);
    });
    if (!v.children.length) {
      v.innerHTML = '<div class="tipp">Noch keine Kameras.</div>';
    }
  }
}

/* =====================================================================
 * Bewegungs-Pop-up: custom:kamera-bewegung-karte
 * Unsichtbar im Dashboard. Bei Bewegung öffnet sich ein Pop-up mit
 * einem einzigen Kamerastream und schließt nach X Sekunden wieder.
 * ===================================================================== */

const KB_STANDARD = {
  dauer: 20,               // Sekunden
  format: 'auto',          // Seitenverhältnis der Kamera
  anpassung: 'cover',      // cover | contain
  verlaengern: true,       // neue Bewegung startet die Zeit neu
  ansicht: 'live',         // live | auto
};

const KB_KARTE_CSS = `
  :host { display: block; }
  :host([hidden]) { display: none !important; }
  .platz {
    display: flex; align-items: center; gap: 14px;
    padding: 14px 16px; border-radius: 22px;
    border: 1px dashed rgba(255,255,255,0.25);
    background: linear-gradient(145deg, rgba(80,80,82,0.45), rgba(50,50,52,0.45));
    color: #fff; cursor: pointer; box-sizing: border-box;
    font-family: var(--ha-font-family-body, Roboto, sans-serif);
  }
  .platz[hidden] { display: none; }
  .platz:hover { border-color: rgba(255,255,255,0.4); }
  .icon {
    width: 44px; height: 44px; border-radius: 50%; flex: none;
    display: flex; align-items: center; justify-content: center;
    background: #e6c463; color: #3b3220;
  }
  .icon.fehler { background: rgba(255,82,82,0.25); color: #ff8a8a; }
  .texte { flex: 1; min-width: 0; }
  .titel { font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 12px; color: #a8a8a8; margin-top: 2px; }
  .test {
    border: none; border-radius: 999px; padding: 8px 14px; flex: none;
    background: rgba(255,255,255,0.14); color: #eee; cursor: pointer;
    font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 6px;
  }
  .test:hover { background: rgba(255,255,255,0.24); }
  .test ha-icon { --mdc-icon-size: 18px; }
  dialog.kk-dialog {
    position: fixed; inset: 0; margin: 0; padding: 0; border: none;
    width: 100vw; height: 100vh; max-width: 100vw; max-height: 100vh;
    background: transparent; overflow: hidden; color: #fff;
  }
  dialog.kk-dialog::backdrop { background: transparent; }
  .kk-popup-host { position: fixed; inset: 0; display: block; }
`;

const KB_POPUP_CSS = `
  * { box-sizing: border-box; }
  ${KK_STREAM_CSS}
  .schatten {
    position: fixed; inset: 0; background: rgba(0,0,0,0.7);
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    opacity: 0; transition: opacity .25s ease;
  }
  .rahmen {
    position: fixed; left: 50%; top: 50%;
    transform: translate(-50%, -50%) scale(0.97); opacity: 0;
    transition: opacity .25s ease, transform .25s ease;
    overflow: hidden; border-radius: 24px; background: #000;
    border: 1px solid rgba(255,255,255,0.14);
    box-shadow: 0 30px 80px rgba(0,0,0,0.6);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", sans-serif));
    color: #fff;
  }
  :host(.offen) .schatten { opacity: 1; }
  :host(.offen) .rahmen { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  .stream { position: absolute; inset: 0; }
  .kopf {
    position: absolute; top: 14px; left: 14px; right: 14px;
    display: flex; justify-content: space-between; align-items: center; gap: 10px;
  }
  .rechts { display: flex; gap: 8px; align-items: center; }
  .pille {
    display: flex; align-items: center; gap: 8px; min-width: 0;
    padding: 8px 14px; border-radius: 999px;
    background: rgba(20,20,22,0.6);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    font-size: 14px; font-weight: 700; color: #eee;
  }
  .pille .txt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pille ha-icon { --mdc-icon-size: 18px; }
  .zeit { font-variant-numeric: tabular-nums; }
  .punkt {
    width: 9px; height: 9px; border-radius: 50%; background: #ff5252; flex: none;
    animation: puls 1.6s infinite;
  }
  @keyframes puls {
    0% { box-shadow: 0 0 0 0 rgba(255,82,82,0.6); }
    70% { box-shadow: 0 0 0 8px rgba(255,82,82,0); }
    100% { box-shadow: 0 0 0 0 rgba(255,82,82,0); }
  }
  .zu {
    width: 42px; height: 42px; border-radius: 50%; border: none; padding: 0; flex: none;
    background: rgba(20,20,22,0.6); color: #eee; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
  }
  .zu:hover { background: rgba(60,60,62,0.8); }
  .balken {
    position: absolute; left: 0; right: 0; bottom: 0; height: 4px;
    background: rgba(255,255,255,0.12);
  }
  .balken i {
    display: block; height: 100%; background: #e6c463;
    transform-origin: left center;
  }
  @media (max-width: 700px) {
    .rahmen { border-radius: 16px; }
    .pille { font-size: 12px; padding: 6px 10px; }
  }
`;

class KameraBewegungPopup {
  constructor(karte) {
    this.karte = karte;
    this.stream = null;
    this.bild = null;
    this.timer = null;
    this.tick = null;
  }

  oeffnen() {
    const c = this.karte._config;
    const hass = kbHass(this.karte);
    const k = { entity: c.kamera, format: c.format, breite: 1 };
    const format = kkFormat(k, 1);
    const verh = kkFormatZahl(format);

    const dialog = document.createElement('dialog');
    dialog.className = 'kk-dialog';
    // Inline-Stil, da das Pop-up außerhalb der (ausgeblendeten) Karte hängt
    dialog.style.cssText = 'position:fixed;inset:0;margin:0;padding:0;border:none;' +
      'width:100vw;height:100vh;max-width:100vw;max-height:100vh;' +
      'background:transparent;overflow:hidden;color:#fff;';
    const host = document.createElement('div');
    host.className = 'kk-popup-host';
    host.style.cssText = 'position:fixed;inset:0;display:block;';
    dialog.appendChild(host);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); this.schliessen(); });
    dialog.addEventListener('click', (e) => e.stopPropagation());
    this.dialog = dialog;
    this.host = host;

    const root = host.attachShadow({ mode: 'open' });
    this.root = root;
    root.innerHTML = `
      <style>${KB_POPUP_CSS}</style>
      <div class="schatten"></div>
      <div class="rahmen">
        <div class="stream"></div>
        <div class="kopf">
          <div class="pille"><span class="punkt"></span><span class="txt"></span></div>
          <div class="rechts">
            <div class="pille zeit"><ha-icon icon="mdi:timer-outline"></ha-icon><span class="sek"></span></div>
            <button class="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
        </div>
        <div class="balken"><i></i></div>
      </div>`;

    const rahmen = root.querySelector('.rahmen');
    rahmen.style.aspectRatio = format;
    rahmen.style.width = `min(96vw, calc(86vh * ${verh}))`;
    root.querySelector('.txt').textContent = c.titel || `Bewegung · ${kkName(hass, k)}`;
    root.querySelector('.schatten').addEventListener('click', () => this.schliessen());
    root.querySelector('.zu').addEventListener('click', () => this.schliessen());

    const ziel = root.querySelector('.stream');
    this.bild = kkErzeugeStandbild(hass, c.kamera, c.anpassung);
    ziel.appendChild(this.bild);

    kbMountPunkt().appendChild(dialog);
    try {
      dialog.showModal();
    } catch (e) {
      dialog.setAttribute('open', '');
      dialog.style.zIndex = '10000';
    }
    requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('offen')));

    kkLadeHuiImage().then(() => {
      if (!this.root) return;
      this.stream = kkErzeugeStream(kbHass(this.karte), c.kamera, c.ansicht, c.anpassung);
      ziel.appendChild(this.stream);
    });

    // Stream und Standbild regelmäßig mit dem aktuellen hass versorgen
    this.auffrischen = setInterval(() => this.setHass(kbHass(this.karte)), 2000);

    this.neustart();
  }

  neustart() {
    if (!this.root) return;
    const dauer = Math.max(3, Number(this.karte._config.dauer) || 20);
    this.ende = Date.now() + dauer * 1000;
    clearTimeout(this.timer);
    clearInterval(this.tick);
    this.timer = setTimeout(() => this.schliessen(), dauer * 1000);

    const balken = this.root.querySelector('.balken i');
    balken.style.transition = 'none';
    balken.style.transform = 'scaleX(1)';
    void balken.offsetWidth; // Neustart der Animation erzwingen
    balken.style.transition = `transform ${dauer}s linear`;
    balken.style.transform = 'scaleX(0)';

    const sek = this.root.querySelector('.sek');
    const zeige = () => {
      const rest = Math.max(0, Math.ceil((this.ende - Date.now()) / 1000));
      sek.textContent = `${rest} s`;
    };
    zeige();
    this.tick = setInterval(zeige, 250);
  }

  setHass(hass) {
    if (!hass) return;
    if (this.stream) kkAktualisiereStream(this.stream, hass);
    if (this.bild) kkAktualisiereBild(this.bild, hass);
  }

  schliessen() {
    clearTimeout(this.timer);
    clearInterval(this.tick);
    clearInterval(this.auffrischen);
    if (this.host) {
      const host = this.host;
      const dialog = this.dialog;
      host.classList.remove('offen');
      setTimeout(() => {
        try { if (dialog.open) dialog.close(); } catch (e) { /* egal */ }
        dialog.remove();
      }, 250);
    }
    this.host = null;
    this.dialog = null;
    this.root = null;
    this.stream = null;
    this.bild = null;
    if (this.karte._popup === this) {
      this.karte._popup = null;
    }
  }
}

/* Globale Erkennung: eigenes Abo auf Zustandsänderungen, unabhängig davon,
 * ob Home Assistant die unsichtbare Karte gerade ausblendet. */
const KB = { karten: new Map(), abo: null, aboFehler: false };

function kbHass(karte) {
  const ha = document.querySelector('home-assistant');
  return (ha && ha.hass) || (karte && karte._hass) || null;
}

function kbMountPunkt() {
  const ha = document.querySelector('home-assistant');
  const main = ha && ha.shadowRoot && ha.shadowRoot.querySelector('home-assistant-main');
  return (main && main.shadowRoot) || (ha && ha.shadowRoot) || document.body;
}

function kbStarteAbo(hass) {
  if (KB.abo || KB.aboFehler || !hass || !hass.connection) return;
  KB.abo = hass.connection
    .subscribeEvents((ev) => kbEreignis(ev), 'state_changed')
    .catch((e) => {
      KB.aboFehler = true;
      KB.abo = null;
      console.warn('kamera-bewegung-karte: Abo fehlgeschlagen, nutze Rückfall', e);
    });
}

function kbEreignis(ev) {
  const d = ev && ev.data;
  if (!d) return;
  const neu = d.new_state && d.new_state.state;
  const alt = d.old_state && d.old_state.state;
  if (neu !== 'on' || alt === 'on') return;
  const pfad = window.location.pathname;
  new Set(KB.karten.values()).forEach((karte) => {
    if (karte._pfad === pfad && karte._bewegungListe().includes(d.entity_id)) {
      karte._ausloesen();
    }
  });
}

class KameraBewegungKarte extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._zustaende = {};
    this._editMode = false;
    this._preview = false;
    this._popup = null;
    this._sichtbarAlt = null;
    this._schluessel = null;
  }

  static getConfigElement() {
    return document.createElement('kamera-bewegung-karte-editor');
  }

  static getStubConfig(hass) {
    const ids = Object.keys((hass && hass.states) || {});
    const kamera = ids.find((e) => e.startsWith('camera.')) || '';
    const bewegung = ids.find((e) => e.startsWith('binary_sensor.') &&
      (hass.states[e].attributes.device_class === 'motion' || /motion|bewegung/i.test(e)));
    return { kamera, bewegung: bewegung ? [bewegung] : [], dauer: 20 };
  }

  setConfig(config) {
    if (!config) throw new Error('Keine Konfiguration');
    this._config = { ...KB_STANDARD, ...config };
    this._zustaende = {};
    this._registrieren();
    this._render();
  }

  set editMode(v) { this._editMode = !!v; this._sichtbarkeit(); }
  get editMode() { return this._editMode; }
  set preview(v) {
    this._preview = !!v;
    if (this._preview) this._abmelden();
    else this._registrieren();
    this._sichtbarkeit();
  }
  get preview() { return this._preview; }

  connectedCallback() {
    this._registrieren();
    this._sichtbarkeit();
  }

  // Absichtlich kein Abmelden in disconnectedCallback: Home Assistant nimmt
  // ausgeblendete Karten teils aus der Seite, die Erkennung soll trotzdem laufen.

  getCardSize() { return this._bearbeiten() ? 1 : 0; }
  getGridOptions() { return { columns: 6, rows: 'auto' }; }

  _bearbeiten() {
    return this._editMode || this._preview || /[?&]edit=1/.test(window.location.search);
  }

  _bewegungListe() {
    const b = this._config && this._config.bewegung;
    if (!b) return [];
    return (Array.isArray(b) ? b : [b]).filter(Boolean);
  }

  _registrieren() {
    if (!this._config || this._preview) return;
    this._abmelden();
    this._pfad = window.location.pathname;
    this._schluessel = `${this._pfad}|${this._config.kamera || ''}|${this._bewegungListe().join(',')}`;
    KB.karten.set(this._schluessel, this);
    kbStarteAbo(kbHass(this));
  }

  _abmelden() {
    if (this._schluessel && KB.karten.get(this._schluessel) === this) {
      KB.karten.delete(this._schluessel);
    }
  }

  set hass(hass) {
    const erster = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    kbStarteAbo(hass);
    // Rückfall, falls das eigene Abo nicht klappt
    if (KB.aboFehler && !this._preview) {
      let ausgeloest = false;
      this._bewegungListe().forEach((e) => {
        const st = hass.states[e];
        const neu = st ? st.state : undefined;
        const alt = this._zustaende[e];
        if (!erster && alt !== undefined && alt !== 'on' && neu === 'on') ausgeloest = true;
        this._zustaende[e] = neu;
      });
      if (ausgeloest) this._ausloesen();
    }
    this._aktualisierePlatzhalter();
  }

  _ausloesen() {
    if (!this._config || !this._config.kamera) return;
    if (this._popup) {
      if (this._config.verlaengern !== false) this._popup.neustart();
      return;
    }
    this._oeffne();
  }

  _oeffne() {
    if (this._popup || !this._config.kamera || !kbHass(this)) return;
    this._popup = new KameraBewegungPopup(this);
    this._popup.oeffnen();
  }

  _sichtbarkeit() {
    const sichtbar = this._bearbeiten();
    this.hidden = !sichtbar;
    const platz = this.shadowRoot.querySelector('.platz');
    if (platz) platz.hidden = !sichtbar;
    if (this._sichtbarAlt !== sichtbar) {
      this._sichtbarAlt = sichtbar;
      this.dispatchEvent(new CustomEvent('card-visibility-changed', {
        detail: { value: sichtbar }, bubbles: true, composed: true,
      }));
    }
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>${KB_KARTE_CSS}</style>
      <div class="platz" title="Nur im Bearbeitungsmodus sichtbar">
        <div class="icon"><ha-icon icon="mdi:motion-sensor"></ha-icon></div>
        <div class="texte"><div class="titel"></div><div class="sub"></div></div>
        <button class="test"><ha-icon icon="mdi:play"></ha-icon>Testen</button>
      </div>`;
    this.shadowRoot.querySelector('.platz').addEventListener('click', (e) => {
      e.stopPropagation();
      this._oeffne();
    });
    this._aktualisierePlatzhalter();
    this._sichtbarkeit();
  }

  _aktualisierePlatzhalter() {
    const r = this.shadowRoot;
    const titel = r.querySelector('.titel');
    if (!titel || !this._config) return;
    const c = this._config;
    const fehlt = !c.kamera ? 'Keine Kamera gewählt' : (!this._bewegungListe().length ? 'Kein Bewegungsmelder gewählt' : '');
    r.querySelector('.icon').classList.toggle('fehler', !!fehlt);
    titel.textContent = c.titel || 'Bewegungs-Pop-up';
    const name = c.kamera ? kkName(this._hass, { entity: c.kamera }) : '';
    r.querySelector('.sub').textContent = fehlt ||
      `${name} · ${Math.max(3, Number(c.dauer) || 20)} s · im Dashboard unsichtbar`;
  }
}

class KameraBewegungEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._felder = [];
    this._gebaut = false;
  }

  set hass(hass) {
    this._hass = hass;
    this._felder.forEach((f) => { f.hass = hass; });
    if (this._config && !this._gebaut) this._render();
  }

  setConfig(config) {
    this._config = JSON.parse(JSON.stringify(config || {}));
    this._render();
  }

  async _render() {
    if (!this._config) return;
    await kkLadeEditorElemente();
    if (this._gebaut) {
      this._felder.forEach((f) => {
        const v = this._wert(f._kkPfad);
        if (f.value !== v) f.value = v;
      });
      return;
    }
    this._gebaut = true;
    const r = this.shadowRoot;
    r.innerHTML = `<style>${KK_EDITOR_CSS}</style><div class="ed"></div>`;
    const ed = r.querySelector('.ed');

    const abschnitt = (titel, icon) => {
      const s = document.createElement('div');
      s.className = 'abschnitt';
      s.innerHTML = `<div class="ab-kopf"><ha-icon icon="${icon}"></ha-icon><span>${titel}</span></div><div class="ab-inhalt"></div>`;
      ed.appendChild(s);
      return s.querySelector('.ab-inhalt');
    };
    const reihe = (ziel, els) => {
      const d = document.createElement('div');
      d.className = 'reihe';
      els.forEach((e) => d.appendChild(e));
      ziel.appendChild(d);
    };
    const auswahl = (optionen, eigene = false) => ({
      select: {
        mode: 'dropdown', custom_value: eigene,
        options: optionen.map(([value, label]) => ({ value, label })),
      },
    });

    const a1 = abschnitt('Kamera & Bewegung', 'mdi:motion-sensor');
    a1.appendChild(this._feld('kamera', { entity: { domain: 'camera' } }, 'Kamera'));
    a1.appendChild(this._feld('bewegung', { entity: { domain: 'binary_sensor', multiple: true } }, 'Bewegungsmelder (einer oder mehrere)'));
    reihe(a1, [
      this._feld('dauer', { number: { min: 3, max: 600, step: 1, mode: 'box', unit_of_measurement: 's' } }, 'Anzeigedauer'),
      this._feld('verlaengern', { boolean: {} }, 'Bei neuer Bewegung Zeit neu starten'),
    ]);

    const a2 = abschnitt('Pop-up', 'mdi:fullscreen');
    a2.appendChild(this._feld('titel', { text: {} }, 'Titel (leer = „Bewegung · Kameraname“)'));
    const formate = [['auto', 'Automatisch (16:9)'], ...Object.keys(KK_FORMATE).map((f) => [f, f])];
    reihe(a2, [
      this._feld('format', auswahl(formate, true), 'Seitenverhältnis'),
      this._feld('anpassung', auswahl([['cover', 'Füllen (zuschneiden)'], ['contain', 'Ganzes Bild']]), 'Bildanpassung'),
    ]);
    a2.appendChild(this._feld('ansicht', auswahl([['live', 'Live-Stream'], ['auto', 'Standbild (alle 10 s)']]), 'Ansicht'));

    const tipp = document.createElement('div');
    tipp.className = 'tipp';
    tipp.textContent = 'Die Karte ist im Dashboard unsichtbar und nur im Bearbeitungsmodus als Platzhalter zu sehen. Mit „Testen“ auf dem Platzhalter kannst du das Pop-up ausprobieren. Sie reagiert nur in der Dashboard-Ansicht, die gerade offen ist.';
    a2.appendChild(tipp);
  }

  _feld(pfad, selector, label) {
    const el = document.createElement('ha-selector');
    el.hass = this._hass;
    el.selector = selector;
    el.label = label;
    el.value = this._wert(pfad);
    el._kkPfad = pfad;
    el.addEventListener('value-changed', (ev) => {
      ev.stopPropagation();
      const wert = ev.detail.value;
      if (wert === undefined || wert === null || wert === '' || (Array.isArray(wert) && !wert.length)) {
        delete this._config[pfad];
      } else {
        this._config[pfad] = wert;
      }
      this.dispatchEvent(new CustomEvent('config-changed', {
        detail: { config: JSON.parse(JSON.stringify(this._config)) },
        bubbles: true, composed: true,
      }));
    });
    this._felder.push(el);
    return el;
  }

  _wert(pfad) {
    const v = this._config[pfad];
    if (v !== undefined && v !== null) {
      if (pfad === 'bewegung' && !Array.isArray(v)) return [v];
      return v;
    }
    return KB_STANDARD[pfad];
  }
}

/* ---------------- Registrierung ---------------- */

if (!customElements.get('kamera-karte')) __hasosDefine('kamera-karte', KameraKarte);
if (!customElements.get('kamera-karte-editor')) __hasosDefine('kamera-karte-editor', KameraKarteEditor);

if (!customElements.get('kamera-bewegung-karte')) __hasosDefine('kamera-bewegung-karte', KameraBewegungKarte);
if (!customElements.get('kamera-bewegung-karte-editor')) __hasosDefine('kamera-bewegung-karte-editor', KameraBewegungEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'kamera-bewegung-karte')) {
  window.customCards.push({
    type: 'kamera-bewegung-karte',
    name: 'Kamera Bewegungs-Pop-up',
    description: 'Unsichtbar im Dashboard. Öffnet bei Bewegung einen Kamerastream als Pop-up und schließt ihn automatisch.',
    preview: false,
  });
}
if (!window.customCards.some((c) => c.type === 'kamera-karte')) {
  window.customCards.push({
    type: 'kamera-karte',
    name: 'Kamera-Karte',
    description: 'Live-Kamera als Hintergrund, Klick öffnet alle Kameras im Pop-up.',
    preview: true,
  });
}

console.info(`%c KAMERA-KARTE %c v${KK_VERSION} `, 'background:#e6c463;color:#3b3220;font-weight:700', 'background:#333;color:#fff');

  __hasosKarten.push("kamera-karte 1.5.0");
} catch (e) {
  console.error("HasOS: kamera-karte konnte nicht geladen werden", e);
}

/* ===== paket-karte v1.6.0 ===== */
try {
/*
 * paket-karte.js  –  v1.4.0
 * Home Assistant Custom Card: custom:paket-karte
 *
 * Datenquelle: HasOS-Integration (Domain hasos), E-Mail-Import für Pakete
 *              – liest alle sensor.paket_<nummer> automatisch ein.
 *
 * Kachel:  nur zwei Zahlen: Pakete „Versendet“ und „In Zustellung“.
 *          Klick auf eine Zahl öffnet das Pop-up mit genau dieser Gruppe.
 * Pop-up:  alle Pakete genau aufgelistet (In Zustellung, Abholbereit,
 *          Versendet nach Liefertag, Problem, Zugestellt, Verschickt),
 *          Filter oben, jedes Paket anklickbar.
 * Paket-Pop-up: Liefertag + Zeitfenster, Fortschritt, Standort, Abholpunkt,
 *          Zoll, kompletter Sendungsverlauf, Sendungsverfolgung öffnen,
 *          Aktualisieren, „Erhalten“ (mit Rückfrage).
 */
(() => {
  const VERSION = '1.6.0';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

  /* ---------- Hilfsfunktionen ---------- */
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fire = (node, type, detail) =>
    node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const toCssColor = (c, fallback) => {
    if (Array.isArray(c) && c.length >= 3) return `rgb(${c[0]},${c[1]},${c[2]})`;
    if (typeof c === 'string' && c.trim()) return c.trim();
    return fallback;
  };

  /* Helligkeit einer Farbe (#hex oder [r,g,b]) – für dunkle Schrift auf hellen Blöcken */
  const isLight = (c) => {
    let r, g, b;
    if (Array.isArray(c) && c.length >= 3) [r, g, b] = c;
    else {
      const m = String(c || '').trim().match(/^#?([0-9a-f]{6})/i);
      if (!m) return false;
      const n = parseInt(m[1], 16);
      r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
    }
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
  };
  const colorOk = (c) => Array.isArray(c)
    || /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([^;{}<>"']*\)|var\(--[\w-]+\)|[a-z]+)$/i.test(String(c || '').trim());

  const COLORS = {
    shipped: '#5b9bd5',
    delivery: '#e8a33d',
    pickup: '#a77fd8',
    delivered: '#6dbf94',
    problem: '#d65454',
    accent: '#e8c766',
  };

  const GRADIENT_POS = {
    oben_rechts: '100% 0%',
    oben_links: '0% 0%',
    unten_rechts: '100% 100%',
    unten_links: '0% 100%',
    oben: '50% 0%',
    unten: '50% 100%',
    mitte: '50% 50%',
  };

  /* Status der Integration -> Gruppe, Text, Farbe, Symbol */
  const STATUS = {
    pre_transit: { group: 'shipped', label: 'Angekündigt', icon: 'mdi:email-fast-outline' },
    in_transit: { group: 'shipped', label: 'Unterwegs', icon: 'mdi:truck-fast-outline' },
    at_delivery_depot: { group: 'shipped', label: 'Im Zustelldepot', icon: 'mdi:warehouse' },
    out_for_delivery: { group: 'delivery', label: 'In Zustellung', icon: 'mdi:truck-delivery' },
    awaiting_pickup: { group: 'pickup', label: 'Abholbereit', icon: 'mdi:store-marker-outline' },
    delivered: { group: 'delivered', label: 'Zugestellt', icon: 'mdi:package-variant-closed-check' },
    exception: { group: 'problem', label: 'Problem', icon: 'mdi:alert-circle-outline' },
    cancelled: { group: 'cancelled', label: 'Storniert', icon: 'mdi:cancel' },
    unknown: { group: 'problem', label: 'Unbekannt', icon: 'mdi:help-circle-outline' },
  };

  const GROUPS = {
    delivery: { title: 'In Zustellung', icon: 'mdi:truck-delivery' },
    pickup: { title: 'Abholbereit', icon: 'mdi:store-marker-outline' },
    shipped: { title: 'Versendet', icon: 'mdi:truck-fast-outline' },
    problem: { title: 'Problem', icon: 'mdi:alert-circle-outline' },
    delivered: { title: 'Zugestellt', icon: 'mdi:package-variant-closed-check' },
    outgoing: { title: 'Von dir verschickt', icon: 'mdi:package-up' },
    cancelled: { title: 'Storniert', icon: 'mdi:cancel' },
  };
  /* Zähler auf der Kachel (Option zaehler) – Reihenfolge = Anzeige */
  const ZAEHLER = {
    shipped: { label: 'Versendet', sub: 'versendet', icon: 'mdi:truck-fast-outline', color: 'var(--pk-shipped)', filter: 'shipped' },
    delivery: { label: 'In Zustellung', sub: 'in Zustellung', icon: 'mdi:truck-delivery', color: 'var(--pk-delivery)', filter: 'delivery' },
    pickup: { label: 'Abholbereit', sub: 'abholbereit', icon: 'mdi:store-marker-outline', color: 'var(--pk-pickup)', filter: 'pickup' },
    delivered: { label: 'Zugestellt', sub: 'zugestellt', icon: 'mdi:package-variant-closed-check', color: 'var(--pk-delivered)', filter: 'delivered' },
    problem: { label: 'Problem', sub: 'mit Problem', icon: 'mdi:alert-circle-outline', color: 'var(--pk-problem)', filter: 'problem' },
    unterwegs: { label: 'Unterwegs', sub: 'unterwegs', icon: 'mdi:package-variant', color: 'var(--pk-accent)', filter: 'all' },
  };
  const ZAEHLER_STD = ['shipped', 'delivery'];
  const zaehlerListe = (c) => {
    const w = Array.isArray(c.zaehler) ? c.zaehler : typeof c.zaehler === 'string' ? c.zaehler.split(',') : ZAEHLER_STD;
    const l = Object.keys(ZAEHLER).filter((k) => w.map((x) => String(x).trim()).includes(k));
    return l.length ? l : ZAEHLER_STD;
  };

  const GROUP_ORDER = ['delivery', 'pickup', 'shipped', 'problem', 'delivered', 'outgoing', 'cancelled'];

  /* Paketdienste: Abzeichen-Farben */
  const CARRIERS = {
    dhl: { bg: '#ffcc00', fg: '#d40511', txt: 'DHL', name: 'DHL' },
    dpd: { bg: '#dc0032', fg: '#fff', txt: 'DPD', name: 'DPD' },
    gls: { bg: '#061ab1', fg: '#ffd100', txt: 'GLS', name: 'GLS' },
    hermes: { bg: '#0091cd', fg: '#fff', txt: 'H', name: 'Hermes' },
    ups: { bg: '#351c15', fg: '#ffb500', txt: 'UPS', name: 'UPS' },
    amazon: { bg: '#232f3e', fg: '#ff9900', txt: 'a', name: 'Amazon' },
    ebay: { bg: '#f5f5f5', fg: '#e53238', txt: 'eb', name: 'eBay' },
    aliexpress: { bg: '#e43225', fg: '#fff', txt: 'AE', name: 'AliExpress' },
    eventim: { bg: '#002b55', fg: '#ffd500', txt: 'EV', name: 'Eventim' },
    other: { bg: 'rgba(255,255,255,0.14)', fg: '#d6d6d6', icon: 'mdi:package-variant', name: 'Sonstige' },
  };
  const carrierInfo = (k) => CARRIERS[(k || '').toLowerCase()] || CARRIERS.other;

  const badge = (key, cls = '') => {
    const c = carrierInfo(key);
    const inner = c.icon ? `<ha-icon icon="${c.icon}"></ha-icon>` : esc(c.txt);
    return `<div class="badge ${cls} ${c.txt && c.txt.length >= 3 ? 'long' : ''}" style="background:${c.bg};color:${c.fg}">${inner}</div>`;
  };

  /* ---------- Datum & Zeit ---------- */
  const DAYS = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const DAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  /* "YYYY-MM-DD" als lokales Datum, sonst Date.parse */
  const parseDay = (s) => {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(s);
    return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  const parseTime = (s) => {
    if (!s) return null;
    const d = new Date(s);
    return isNaN(d) ? null : d;
  };
  const startOfToday = () => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  const dayDiff = (d) => (d ? Math.round((d - startOfToday()) / 86400e3) : null);

  const fmtDayShort = (d) => `${DAYS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
  const fmtDay = (d) => {
    if (!d) return '';
    const diff = dayDiff(d);
    if (diff === 0) return 'Heute';
    if (diff === 1) return 'Morgen';
    if (diff === 2) return 'Übermorgen';
    if (diff === -1) return 'Gestern';
    return fmtDayShort(d);
  };
  const fmtClock = (d) => (d ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '');
  const fmtWindow = (from, to) => {
    const f = parseTime(from), t = parseTime(to);
    if (f && t) return `${fmtClock(f)}–${fmtClock(t)} Uhr`;
    if (f) return `ab ${fmtClock(f)} Uhr`;
    if (t) return `bis ${fmtClock(t)} Uhr`;
    return '';
  };
  const fmtStamp = (s) => {
    const d = parseTime(s);
    if (!d) return '';
    return `${fmtDay(new Date(d.getFullYear(), d.getMonth(), d.getDate()))}, ${fmtClock(d)}`;
  };
  const ago = (s) => {
    const d = parseTime(s);
    if (!d) return '–';
    const sec = (Date.now() - d.getTime()) / 1000;
    if (sec < 60) return 'gerade eben';
    const m = Math.floor(sec / 60);
    if (m < 60) return `vor ${m} Min.`;
    const h = Math.floor(m / 60);
    if (h < 48) return `vor ${h} Std.`;
    return `vor ${Math.floor(h / 24)} Tagen`;
  };

  /* ---------- Paket aus Sensor lesen ---------- */
  function readParcel(id, st) {
    const a = st.attributes || {};
    const status = STATUS[st.state] ? st.state : 'unknown';
    const s = STATUS[status];
    const eta = parseDay(a.eta_date);
    const etaLast = parseDay(a.eta_latest);
    let group = s.group;
    if (a.outgoing) group = 'outgoing';
    return {
      id,
      status,
      group,
      label: s.label,
      icon: s.icon,
      carrier: a.carrier || 'other',
      carrierName: a.carrier_name || carrierInfo(a.carrier).name,
      viaCarrier: a.tracking_carrier && a.tracking_carrier !== a.carrier ? a.tracking_carrier : null,
      number: a.number || '',
      trackingRef: a.tracking_ref || '',
      name: a.name || a.number || st.attributes.friendly_name || id,
      more: Number(a.more_items) || 0,
      gift: !!a.gift,
      outgoing: !!a.outgoing,
      eta,
      etaLast: etaLast && eta && etaLast.getTime() !== eta.getTime() ? etaLast : null,
      etaFrom: a.eta_from,
      etaTo: a.eta_to,
      daysUntil: a.days_until ?? (eta ? dayDiff(eta) : null),
      location: a.location || '',
      pickupPoint: a.pickup_point || '',
      pickupUntil: parseDay(a.pickup_until),
      statusText: a.status_text || '',
      lastUpdate: a.last_update,
      stale: !!a.stale,
      progress: Number(a.progress) || 0,
      deliveredAt: a.delivered_at,
      manualDelivered: !!a.manual_delivered,
      assumedDelivered: !!a.assumed_delivered,
      events: Array.isArray(a.events) ? a.events : [],
      trackingUrl: a.tracking_url || '',
      customsAmount: a.customs_amount,
      customsCurrency: a.customs_currency || 'EUR',
      customsCash: !!a.customs_cash,
      hasCode: !!a.has_delivery_code,
      owner: a.owner || '',
    };
  }

  /* Liefertext: "Heute · 10:00–12:00 Uhr", "Fr. 19.12. – Mo. 22.12." */
  function etaText(p) {
    if (p.group === 'delivered') {
      return p.deliveredAt ? `Zugestellt ${fmtStamp(p.deliveredAt)}` : p.assumedDelivered ? 'Abgeschlossen (ohne Zustellbestätigung)' : 'Zugestellt';
    }
    if (p.group === 'pickup') {
      return p.pickupUntil ? `Abholbar bis ${fmtDay(p.pickupUntil)}` : 'Liegt zur Abholung bereit';
    }
    if (p.status === 'out_for_delivery' && !p.eta) {
      const w = fmtWindow(p.etaFrom, p.etaTo);
      return w ? `Heute · ${w}` : 'Heute';
    }
    if (!p.eta) return p.status === 'pre_transit' ? 'Liefertag noch offen' : 'Kein Liefertag bekannt';
    let t = p.etaLast ? `${fmtDay(p.eta)} – ${fmtDay(p.etaLast)}` : fmtDay(p.eta);
    const w = fmtWindow(p.etaFrom, p.etaTo);
    if (w) t += ` · ${w}`;
    return t;
  }

  /* ---------- Styles ---------- */
  const TILE_CSS = `
    :host { display:block; height:100%; }
    ha-card.tile {
      --s:1;
      position:relative; height:100%; min-height:150px; box-sizing:border-box;
      padding:calc(var(--s) * 14px); border-radius:22px; cursor:pointer; overflow:hidden;
      background:var(--pk-bg, var(--ha-card-background, var(--card-background-color, #1c1c1e)));
      border:1px solid rgba(255,255,255,0.06);
      display:flex; flex-direction:column; justify-content:space-between; gap:calc(var(--s) * 10px);
      color:#fff; -webkit-tap-highlight-color:transparent; transition:transform .12s ease, border-color .3s;
    }
    ha-card.tile::before {
      content:""; position:absolute; inset:0; pointer-events:none;
      background:var(--pk-glow, none); transition:background .4s;
    }
    ha-card.tile:active { transform:scale(.985); }
    ha-card.tile > * { position:relative; }
    .top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
    .icon {
      width:calc(var(--s) * 44px); height:calc(var(--s) * 44px); border-radius:50%; flex:0 0 auto;
      display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.12); color:#bdbdbd; transition:all .25s;
    }
    .icon.on { background:var(--pk-accent); color:#2b2b2b; }
    .icon ha-icon { --mdc-icon-size:calc(var(--s) * 24px); }
    .stale { display:flex; align-items:center; gap:4px; font-size:calc(var(--s) * 12px); font-weight:600; color:#e0a63a; }
    .stale ha-icon { --mdc-icon-size:calc(var(--s) * 15px); }
    .stale[hidden] { display:none; }

    .counts { display:grid; grid-template-columns:1fr 1fr; gap:calc(var(--s) * 8px); }
    .counts.c3 .ci { display:none; }
    .counts.c3 .cnt { padding:calc(var(--s) * 9px) calc(var(--s) * 11px); }
    .cnt {
      border-radius:calc(var(--s) * 16px); padding:calc(var(--s) * 9px) calc(var(--s) * 10px);
      background:var(--pk-blockbg, rgba(255,255,255,0.06)); border:1.5px solid rgba(255,255,255,0.05);
      display:flex; align-items:center; gap:calc(var(--s) * 9px); min-width:0; transition:all .25s;
    }
    .cnt:hover { border-color:rgba(255,255,255,0.16); }
    .cnt .ci {
      width:calc(var(--s) * 34px); height:calc(var(--s) * 34px); border-radius:50%; flex:0 0 auto;
      display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.08); color:#8d8d8d;
    }
    .cnt .ci ha-icon { --mdc-icon-size:calc(var(--s) * 19px); }
    .cnt .cv { min-width:0; }
    .cnt .n { font-size:calc(var(--s) * 24px); font-weight:800; line-height:1; color:#8d8d8d; }
    .cnt .l { font-size:calc(var(--s) * 11.5px); color:#9a9a9a; margin-top:calc(var(--s) * 3px); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .cnt.act { background:color-mix(in srgb, var(--c) 14%, var(--pk-blockbg, transparent)); border-color:var(--c); box-shadow:0 0 10px color-mix(in srgb, var(--c) 28%, transparent); }
    .cnt.act .ci { background:color-mix(in srgb, var(--c) 24%, transparent); color:var(--c); }
    .cnt.act .n { color:#fff; }
    .cnt.act .l { color:#d6d6d6; }

    .bottom { display:flex; justify-content:space-between; align-items:flex-end; gap:10px; min-width:0; }
    .bottom > div { min-width:0; }
    .name { font-size:calc(var(--s) * 17px); font-weight:700; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sub { font-size:calc(var(--s) * 13px); margin-top:calc(var(--s) * 3px); color:#9a9a9a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sub.on { color:var(--pk-delivery); }
    .sub.sh { color:var(--pk-shipped); }
    .sub[hidden] { display:none; }
    .empty { font-size:13px; color:#9a9a9a; }
    .bl-hell .cnt .n, .bl-hell .cnt.act .n { color:#1e1e1e; }
    .bl-hell .cnt .l, .bl-hell .cnt.act .l { color:#4a4a4a; }
    .bl-hell .cnt .ci { background:rgba(0,0,0,0.08); color:#555; }
  `;

  const POPUP_CSS = `
    * { box-sizing:border-box; }
    .backdrop {
      position:fixed; inset:0; z-index:9999; background:rgba(0,0,0,0.55);
      backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
      display:flex; align-items:center; justify-content:center; padding:16px;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff;
      animation:fade .18s ease;
    }
    @keyframes fade { from{opacity:0} to{opacity:1} }
    @keyframes pop { from{transform:scale(.96);opacity:0} to{transform:scale(1);opacity:1} }
    .dlg {
      position:relative; width:min(820px,96vw); max-height:92vh; overflow:auto;
      background:#2a2a2c; border-radius:26px; padding:22px;
      border:1px solid rgba(255,255,255,0.07); box-shadow:0 20px 60px rgba(0,0,0,0.5);
      animation:pop .2s ease;
    }
    .dlg::before { content:""; position:absolute; inset:0; pointer-events:none; border-radius:inherit; background:var(--pk-glow,none); }
    .dlg > * { position:relative; }
    .head { display:flex; align-items:center; gap:14px; margin-bottom:16px; }
    .h-ic { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex:0 0 auto;
      background:rgba(255,255,255,0.12); color:#bdbdbd; }
    .h-ic.on { background:var(--pk-accent); color:#2b2b2b; }
    .h-txt { flex:1; min-width:0; }
    .h-name { font-size:20px; font-weight:700; }
    .h-sub { font-size:13px; color:#9a9a9a; margin-top:2px; }
    .h-sub b { color:#e6e6e6; font-weight:600; }
    .hbtn {
      height:40px; border-radius:20px; border:none; cursor:pointer; padding:0 14px; flex:0 0 auto;
      display:flex; align-items:center; gap:6px; font-size:13px; font-weight:600;
      background:rgba(255,255,255,0.1); color:#e0e0e0; font-family:inherit;
    }
    .hbtn:hover { background:rgba(255,255,255,0.16); }
    .hbtn.close { width:40px; padding:0; justify-content:center; }
    .hbtn ha-icon { --mdc-icon-size:20px; }
    .hbtn.spin ha-icon { animation:spin 1s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }

    .flt { display:flex; gap:6px; background:#1d1d1f; border-radius:16px; padding:5px; margin-bottom:16px; overflow-x:auto; scrollbar-width:none; }
    .flt::-webkit-scrollbar { display:none; }
    .fb { flex:1 0 auto; height:38px; border:none; border-radius:12px; cursor:pointer; font-size:13px; font-weight:700; padding:0 12px;
      font-family:inherit; background:none; color:#e6e6e6; transition:all .15s; display:flex; align-items:center; justify-content:center; gap:6px; white-space:nowrap; }
    .fb:hover { background:rgba(255,255,255,0.06); }
    .fb.act { background:var(--pk-akzent,#efeae2); color:var(--pk-akzent-text,#222); }
    .fb i { font-style:normal; min-width:20px; height:20px; border-radius:10px; padding:0 6px; font-size:11.5px;
      display:inline-flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.12); }
    .fb.act i { background:rgba(0,0,0,0.12); }

    .sec { margin-bottom:18px; }
    .sec:last-child { margin-bottom:0; }
    .sec-h { display:flex; align-items:center; gap:8px; font-size:13px; font-weight:700; color:#bdbdbd; margin:0 4px 8px;
      text-transform:uppercase; letter-spacing:.5px; }
    .sec-h ha-icon { --mdc-icon-size:17px; color:var(--c,#bdbdbd); }
    .sec-h span { margin-left:auto; font-weight:600; color:#8a8a8e; text-transform:none; letter-spacing:0; }
    .day { font-size:12px; font-weight:700; color:#8a8a8e; margin:10px 4px 6px; }
    .list { display:flex; flex-direction:column; gap:8px; }

    .pk { display:flex; align-items:center; gap:12px; padding:12px; border-radius:18px; cursor:pointer;
      background:var(--pk-blockbg, rgba(255,255,255,0.05)); border:1px solid rgba(255,255,255,0.05); transition:border-color .15s, background .15s; }
    .pk:hover { border-color:rgba(255,255,255,0.16); background:var(--pk-blockbg, rgba(255,255,255,0.07)); }
    .pk.g-delivery { border-color:color-mix(in srgb, var(--pk-delivery) 45%, transparent); background:color-mix(in srgb, var(--pk-delivery) 8%, var(--pk-blockbg, rgba(255,255,255,0.04))); }
    .pk.g-pickup { border-color:color-mix(in srgb, var(--pk-pickup) 40%, transparent); }
    .pk.g-problem { border-color:color-mix(in srgb, var(--pk-problem) 45%, transparent); }
    .pk.g-delivered, .pk.g-cancelled { opacity:.72; }
    .badge { width:42px; height:42px; border-radius:13px; flex:0 0 auto; display:flex; align-items:center; justify-content:center;
      font-weight:900; font-size:18px; letter-spacing:-.5px; font-family:Arial, sans-serif; box-shadow:inset 0 0 0 1px rgba(255,255,255,0.08); }
    .badge.long { font-size:13px; }
    .badge ha-icon { --mdc-icon-size:22px; }
    .badge.big { width:52px; height:52px; border-radius:16px; font-size:22px; }
    .badge.big.long { font-size:16px; }
    .pk-txt { flex:1; min-width:0; }
    .pk-name { font-size:15px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pk-name small { color:#9a9a9a; font-weight:600; font-size:12.5px; margin-left:4px; }
    .pk-name ha-icon { --mdc-icon-size:15px; color:#e0a63a; vertical-align:-2px; margin-right:3px; }
    .pk-eta { font-size:13px; color:#d6d6d6; margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pk-eta b { color:#fff; }
    .pk-meta { font-size:12px; color:#8d8d8d; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .prog { display:grid; grid-template-columns:repeat(5,1fr); gap:3px; margin-top:8px; max-width:260px; }
    .prog i { height:4px; border-radius:2px; background:rgba(255,255,255,0.1); }
    .prog i.on { background:var(--c); }
    .pill { flex:0 0 auto; display:flex; align-items:center; gap:5px; height:28px; padding:0 10px; border-radius:14px; font-size:12px; font-weight:700;
      background:color-mix(in srgb, var(--c) 18%, transparent); color:var(--c); white-space:nowrap; }
    .pill ha-icon { --mdc-icon-size:15px; }
    .chev { color:#6d6d70; --mdc-icon-size:20px; flex:0 0 auto; }
    .none { text-align:center; color:#8d8d8d; font-size:14px; padding:34px 10px; }
    .none ha-icon { --mdc-icon-size:42px; color:#5f5f62; display:block; margin:0 auto 10px; }
    .foot { margin-top:16px; text-align:center; font-size:12px; color:#7d7d80; }
    .foot button { background:none; border:none; color:#9a9a9a; font:inherit; text-decoration:underline; cursor:pointer; }

    /* Paket-Pop-up */
    .dt-back { position:fixed; inset:0; z-index:10000; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff; }
    .dt { width:min(640px,96vw); max-height:92vh; overflow:auto; background:#2a2a2c; border-radius:28px; padding:22px;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 60px rgba(0,0,0,0.6); animation:pop .18s ease; }
    .dt-head { display:flex; align-items:center; gap:14px; margin-bottom:16px; }
    .dt-txt { flex:1; min-width:0; }
    .dt-name { font-size:19px; font-weight:700; line-height:1.25; }
    .dt-name small { color:#9a9a9a; font-weight:600; font-size:13px; }
    .dt-sub { font-size:13px; color:#9a9a9a; margin-top:3px; }
    .dt-close { width:40px; height:40px; border-radius:50%; border:none; cursor:pointer; flex:0 0 auto;
      background:rgba(255,255,255,0.1); color:#e0e0e0; display:flex; align-items:center; justify-content:center; }

    .hero { border-radius:22px; padding:16px; margin-bottom:12px; position:relative; overflow:hidden;
      background:var(--pk-blockbg, #232325); border:1px solid rgba(255,255,255,0.05); }
    .hero::before { content:""; position:absolute; inset:0; pointer-events:none;
      background:radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--c) 30%, transparent) 0%, transparent 70%); }
    .hero > * { position:relative; }
    .hero-top { display:flex; justify-content:space-between; align-items:center; gap:10px; }
    .hero-l { font-size:12.5px; color:#9a9a9a; }
    .hero-d { font-size:26px; font-weight:800; margin-top:4px; line-height:1.15; }
    .hero-w { font-size:14px; color:#d6d6d6; margin-top:3px; }
    .steps { display:grid; grid-template-columns:repeat(5,1fr); gap:4px; margin-top:16px; }
    .st { text-align:center; font-size:10.5px; color:#7d7d80; }
    .st i { display:block; height:6px; border-radius:3px; background:rgba(255,255,255,0.1); margin-bottom:6px; }
    .st.on { color:#d6d6d6; }
    .st.on i { background:var(--c); }
    .st.cur { color:#fff; font-weight:700; }
    .st.cur i { box-shadow:0 0 10px var(--c); }

    .info { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; margin-bottom:12px; }
    .it { background:var(--pk-blockbg, #232325); border-radius:16px; padding:11px 12px; border:1px solid rgba(255,255,255,0.05); min-width:0; }
    .it.click { cursor:pointer; }
    .it.click:hover { border-color:rgba(255,255,255,0.16); }
    .it .k { font-size:11.5px; color:#8d8d8d; display:flex; align-items:center; gap:5px; }
    .it .k ha-icon { --mdc-icon-size:14px; }
    .it .v { font-size:14px; font-weight:600; margin-top:4px; word-break:break-word; }
    .it.warn { border-color:rgba(224,166,58,0.5); }
    .it.warn .v { color:#e0a63a; }

    .tl-box { background:var(--pk-blockbg, #232325); border-radius:20px; padding:14px 14px 6px; border:1px solid rgba(255,255,255,0.05); margin-bottom:12px; }
    .tl-h { font-size:13px; color:#bdbdbd; font-weight:700; margin-bottom:10px; display:flex; justify-content:space-between; }
    .tl-h span { font-weight:600; color:#8d8d8d; }
    .tl { position:relative; }
    .ev { position:relative; padding:0 0 12px 22px; }
    .ev::before { content:""; position:absolute; left:5px; top:6px; bottom:-6px; width:2px; background:rgba(255,255,255,0.08); }
    .ev:last-child::before { display:none; }
    .ev::after { content:""; position:absolute; left:1px; top:3px; width:10px; height:10px; border-radius:50%;
      background:#4a4a4d; border:2px solid var(--pk-blockbg, #232325); }
    .ev:first-child::after { background:var(--c); box-shadow:0 0 8px var(--c); }
    .ev .et { font-size:13.5px; color:#e6e6e6; line-height:1.35; }
    .ev:not(:first-child) .et { color:#bdbdbd; }
    .ev .es { font-size:11.5px; color:#8d8d8d; margin-top:2px; }
    .ev-more { display:block; width:100%; background:none; border:none; color:#9a9a9a; font:inherit; font-size:12.5px;
      text-decoration:underline; cursor:pointer; padding:2px 0 10px; }
    .tl-empty { color:#7d7d80; font-size:13px; padding:6px 0 12px; }

    .acts { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:8px; }
    .act { height:46px; white-space:nowrap; overflow:hidden; padding:0 12px; border-radius:23px; border:none; cursor:pointer; font-family:inherit; font-size:13.5px; font-weight:700;
      display:flex; align-items:center; justify-content:center; gap:7px; background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .act:hover { background:rgba(255,255,255,0.16); }
    .act ha-icon { --mdc-icon-size:19px; }
    .act.pri { background:var(--pk-akzent,#efeae2); color:var(--pk-akzent-text,#222); }
    .act.ok { background:color-mix(in srgb, var(--pk-delivered) 22%, transparent); color:var(--pk-delivered); }
    .act.spin ha-icon { animation:spin 1s linear infinite; }

    /* Rückfrage */
    .cf-back { position:fixed; inset:0; z-index:10001; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff; }
    .cf { width:min(380px,92vw); background:#2f2f31; border-radius:24px; padding:24px 22px 20px; text-align:center;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 50px rgba(0,0,0,0.55); animation:pop .18s ease; }
    .cf-ic { width:56px; height:56px; border-radius:50%; margin:0 auto 14px; display:flex; align-items:center; justify-content:center;
      background:color-mix(in srgb, var(--pk-delivered) 20%, transparent); color:var(--pk-delivered); }
    .cf-ic ha-icon { --mdc-icon-size:28px; }
    .cf-t { font-size:18px; font-weight:700; margin-bottom:6px; }
    .cf-s { font-size:13.5px; color:#a8a8a8; line-height:1.45; margin-bottom:20px; }
    .cf-s b { color:#e6e6e6; }
    .cf-b { display:flex; gap:10px; }
    .cf-b button { flex:1; height:44px; border-radius:22px; border:none; cursor:pointer; font-size:14px; font-weight:600; font-family:inherit; }
    .cf-no { background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .cf-yes { background:var(--pk-delivered); color:#1e1e1e; }

    /* Helle Block-Farbe: dunkle Schrift in den Blöcken */
    .bl-hell .pk, .bl-hell .hero, .bl-hell .it, .bl-hell .tl-box { color:#1e1e1e; border-color:rgba(0,0,0,0.12); }
    .bl-hell .pk-eta, .bl-hell .hero-w, .bl-hell .ev .et, .bl-hell .ev:not(:first-child) .et, .bl-hell .tl-h { color:#2e2e2e; }
    .bl-hell .pk-eta b { color:#000; }
    .bl-hell .pk-name small, .bl-hell .pk-meta, .bl-hell .hero-l, .bl-hell .it .k, .bl-hell .ev .es, .bl-hell .tl-h span, .bl-hell .st { color:#5a5a5a; }
    .bl-hell .st.on, .bl-hell .st.cur { color:#1e1e1e; }
    .bl-hell .prog i, .bl-hell .st i, .bl-hell .ev::before { background:rgba(0,0,0,0.12); }

    @media (max-width:560px) {
      .backdrop, .dt-back { padding:8px; }
      .dlg, .dt { padding:16px; border-radius:22px; max-height:94vh; }
      .h-name { font-size:18px; }
      .hbtn.rf span { display:none; }
      .hbtn.rf { width:40px; padding:0; justify-content:center; }
      .pk { padding:10px; gap:10px; }
      .badge { width:38px; height:38px; font-size:16px; }
      .badge.long { font-size:12px; }
      .pill span { display:none; }
      .pill { padding:0 7px; }
      .hero-d { font-size:22px; }
    }
  `;

  /* ---------- Karte ---------- */
  class PaketKarte extends HTMLElement {
    static getConfigElement() {
      return document.createElement('paket-karte-editor');
    }

    static getStubConfig() {
      return { name: 'Pakete', icon: 'mdi:package-variant-closed' };
    }

    setConfig(config) {
      if (!config) throw new Error('Keine Konfiguration angegeben');
      this._config = hfNorm({
        name: 'Pakete',
        icon: 'mdi:package-variant-closed',
        entity_prefix: 'sensor.paket_',
        count_announced: true,
        show_next: true,
        show_delivered: true,
        show_outgoing: true,
        show_cancelled: false,
        hide_gifts: false,
        ...config,
      });
      this._sig = null;
      this._built = false;
      this._renderTile();
      if (this._popup) this._renderPopup();
    }

    set hass(h) {
      this._hass = h;
      if (!this._config) return;
      const sig = this._signature();
      if (sig !== this._sig) {
        this._sig = sig;
        this._renderTile();
        if (this._popup) {
          this._renderPopup();
          this._renderDetail();
        }
      }
    }

    getCardSize() { return 3; }
    getGridOptions() { return { columns: 6, rows: 3, min_columns: 4, min_rows: 2 }; }

    connectedCallback() {
      if (!this._ro) this._ro = new ResizeObserver(() => this._layout());
      this._ro.observe(this);
      // Relative Tage ("Heute", "Morgen") nach Mitternacht aktualisieren
      this._tick = setInterval(() => {
        this._sig = null;
        if (this._hass) this.hass = this._hass;
      }, 60 * 1000);
    }

    disconnectedCallback() {
      clearInterval(this._tick);
      if (this._ro) this._ro.disconnect();
      this._closePopup();
    }

    /* ----- Daten ----- */
    _parcelIds() {
      const pre = this._config.entity_prefix || 'sensor.paket_';
      if (!this._hass) return [];
      return Object.keys(this._hass.states).filter((id) => {
        if (!id.startsWith(pre)) return false;
        const a = this._hass.states[id].attributes;
        return a && a.number != null && a.carrier != null;
      });
    }

    _signature() {
      const ids = this._parcelIds();
      this._ids = ids;
      return ids.map((id) => {
        const st = this._hass.states[id];
        return `${id}|${st.state}|${st.last_updated}`;
      }).join(';') + `|${startOfToday().getTime()}`;
    }

    _parcels() {
      if (!this._hass) return [];
      const c = this._config;
      return (this._ids || this._parcelIds())
        .map((id) => this._hass.states[id])
        .filter((st) => st && st.state !== 'unavailable')
        .map((st) => readParcel(st.entity_id, st))
        .filter((p) => !(c.hide_gifts && p.gift));
    }

    _summary(list) {
      const all = list || this._parcels();
      const inc = all.filter((p) => !p.outgoing);
      const shipped = inc.filter((p) => p.group === 'shipped' && (this._config.count_announced !== false || p.status !== 'pre_transit'));
      const delivery = inc.filter((p) => p.group === 'delivery');
      const next = shipped
        .filter((p) => p.eta)
        .sort((a, b) => a.eta - b.eta)[0];
      const stale = all.some((p) => p.stale && p.group !== 'delivered');
      const grp = (g) => inc.filter((p) => p.group === g).length;
      const counts = {
        shipped: shipped.length,
        delivery: delivery.length,
        pickup: grp('pickup'),
        delivered: grp('delivered'),
        problem: grp('problem'),
      };
      counts.unterwegs = counts.shipped + counts.delivery + counts.pickup;
      return { all, shipped, delivery, next, stale, counts };
    }

    _col(key, fallback) { return toCssColor(this._config[key], fallback); }

    /* Statusfarbe für den Farbverlauf (HASOS-FARBEN, Modus „Nach Status“) */
    _statusFarbe(sum) {
      if (sum.delivery.length) return this._col('delivery_color', COLORS.delivery);
      if (sum.shipped.length) return this._col('shipped_color', COLORS.shipped);
      return null;
    }

    _glow(sum) {
      return hfGlow(this._config, { ...PK_FARBEN_OPT, status: this._statusFarbe(sum) });
    }

    /* Grund der Kachel ohne Verlauf (der liegt per ::before darüber) */
    _bg() {
      return hfKachel({ ...this._config, verlauf: false }).bg;
    }

    _vars(sum) {
      const v = {
        '--pk-accent': this._col('accent_color', COLORS.accent),
        '--pk-shipped': this._col('shipped_color', COLORS.shipped),
        '--pk-delivery': this._col('delivery_color', COLORS.delivery),
        '--pk-pickup': this._col('pickup_color', COLORS.pickup),
        '--pk-delivered': this._col('delivered_color', COLORS.delivered),
        '--pk-problem': this._col('problem_color', COLORS.problem),
        '--pk-glow': this._glow(sum),
      };
      const bg = this._bg();
      if (bg) v['--pk-bg'] = bg;
      const c = this._config;
      const bl = hfBlock(c);
      if (bl) v['--pk-blockbg'] = bl;
      const ak = hfAkzent(c);
      if (ak) { v['--pk-akzent'] = ak.farbe; v['--pk-akzent-text'] = ak.text; }
      return v;
    }

    _blockHell() {
      return hfBlockHell(this._config);
    }

    /* Variablen setzen und alte (nicht mehr gesetzte) entfernen */
    _applyVars(el, v) {
      ['--pk-bg', '--pk-blockbg', '--pk-akzent', '--pk-akzent-text'].forEach((k) => { if (!(k in v)) el.style.removeProperty(k); });
      Object.entries(v).forEach(([k, val]) => el.style.setProperty(k, val));
      el.classList.toggle('bl-hell', this._blockHell());
    }

    _groupColor(g) {
      return {
        delivery: 'var(--pk-delivery)',
        shipped: 'var(--pk-shipped)',
        pickup: 'var(--pk-pickup)',
        delivered: 'var(--pk-delivered)',
        problem: 'var(--pk-problem)',
        outgoing: 'var(--pk-shipped)',
        cancelled: '#8d8d8d',
      }[g] || '#8d8d8d';
    }

    /* ----- Kachel ----- */
    _buildTile() {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `
        <style>${TILE_CSS}</style>
        <ha-card class="tile">
          <div class="top">
            <div class="icon"><ha-icon></ha-icon></div>
            <div class="stale" title="Letzte Abfrage fehlgeschlagen – älterer Stand"><ha-icon icon="mdi:cloud-alert"></ha-icon><span>Alter Stand</span></div>
          </div>
          <div class="counts">
          </div>
          <div class="bottom">
            <div>
              <div class="name"></div>
              <div class="sub"></div>
            </div>
          </div>
        </ha-card>`;
      const card = this.shadowRoot.querySelector('ha-card');
      card.addEventListener('click', (e) => {
        const cnt = e.composedPath().find((n) => n.classList && n.classList.contains('cnt'));
        this._openPopup(cnt ? cnt.dataset.g : 'all');
      });
      this._built = true;
      this._layout();
    }

    _renderTile() {
      if (!this._config) return;
      if (!this._built) this._buildTile();
      const r = this.shadowRoot;
      const c = this._config;
      const sum = this._summary();
      const card = r.querySelector('ha-card');
      this._applyVars(card, this._vars(sum));

      const ic = r.querySelector('.icon');
      ic.classList.toggle('on', sum.delivery.length + sum.shipped.length > 0);
      ic.querySelector('ha-icon').setAttribute('icon', c.icon || 'mdi:package-variant-closed');
      r.querySelector('.stale').hidden = !sum.stale;

      // Zähler (Option zaehler)
      const liste = zaehlerListe(c);
      const box = r.querySelector('.counts');
      const key = liste.join(',');
      if (box.dataset.k !== key) {
        box.dataset.k = key;
        const n = liste.length;
        box.style.gridTemplateColumns = `repeat(${n <= 3 ? n : n === 4 ? 2 : 3}, minmax(0, 1fr))`;
        box.classList.toggle('c3', n === 3 || n > 4);
        box.innerHTML = liste.map((k) => {
          const z = ZAEHLER[k];
          return `<div class="cnt" data-z="${k}" data-g="${z.filter}" style="--c:${z.color}">
              <div class="ci"><ha-icon icon="${z.icon}"></ha-icon></div>
              <div class="cv"><div class="n">0</div><div class="l">${z.label}</div></div>
            </div>`;
        }).join('');
      }
      box.querySelectorAll('.cnt').forEach((el) => {
        const n = sum.counts[el.dataset.z] || 0;
        el.classList.toggle('act', n > 0);
        el.querySelector('.n').textContent = n;
      });

      r.querySelector('.name').textContent = c.name || 'Pakete';
      const sub = r.querySelector('.sub');
      sub.hidden = c.show_next === false;
      sub.classList.remove('on', 'sh');
      if (!this._hass) {
        sub.textContent = '';
      } else if (!this._ids || !this._ids.length) {
        sub.textContent = 'Keine Pakete gefunden';
      } else if (sum.delivery.length) {
        sub.textContent = sum.delivery.length === 1 ? 'Kommt heute' : `${sum.delivery.length} kommen heute`;
        sub.classList.add('on');
      } else if (sum.next) {
        const d = fmtDay(sum.next.eta);
        sub.textContent = `Nächstes: ${d}`;
        sub.classList.add('sh');
      } else if (sum.shipped.length) {
        sub.textContent = 'Liefertag noch offen';
      } else {
        sub.textContent = 'Nichts unterwegs';
      }
    }

    /* automatische Größenanpassung */
    _layout() {
      const card = this.shadowRoot && this.shadowRoot.querySelector('ha-card');
      if (!card) return;
      const w = this.clientWidth, h = this.clientHeight;
      if (!w) return;
      let s = w / 300;
      if (h > 60) s = Math.min(s, h / 200);
      s = Math.round(clamp(s, 0.72, 1.45) * 100) / 100;
      if (s !== this._s) {
        this._s = s;
        card.style.setProperty('--s', s);
      }
    }

    /* ----- Pop-up ----- */
    _openPopup(filter = 'all') {
      this._filter = filter;
      if (this._popup) { this._renderPopup(); return; }
      const host = document.createElement('div');
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>${POPUP_CSS}</style>
        <div class="backdrop">
          <div class="dlg">
            <div class="head"></div>
            <div class="flt"></div>
            <div class="body"></div>
            <div class="foot"></div>
          </div>
        </div>
        <div class="dt-layer"></div>
        <div class="cf-layer"></div>`;
      document.body.appendChild(host);
      this._popup = { host, root };

      root.addEventListener('click', (e) => this._popupClick(e));
      this._onKey = (e) => {
        if (e.key !== 'Escape') return;
        if (this._pending) this._closeConfirm();
        else if (this._detail) this._closeDetail();
        else this._closePopup();
      };
      document.addEventListener('keydown', this._onKey);
      this._renderPopup();
    }

    _closePopup() {
      if (!this._popup) return;
      document.removeEventListener('keydown', this._onKey);
      this._popup.host.remove();
      this._popup = null;
      this._pending = null;
      this._detail = null;
    }

    _popupClick(e) {
      const path = e.composedPath();
      const target = path[0];
      const find = (cls) => path.find((n) => n.classList && n.classList.contains(cls));
      const isBg = (cls) => target.classList && target.classList.contains(cls);

      // Rückfrage
      if (find('cf-yes')) {
        const num = this._pending;
        this._closeConfirm();
        if (num) this._service('mark_delivered', { number: num }, 'Als erhalten markiert');
        return;
      }
      if (find('cf-no') || isBg('cf-back')) { this._closeConfirm(); return; }
      if (find('cf')) return;

      // Paket-Pop-up
      if (find('dt-close') || isBg('dt-back')) { this._closeDetail(); return; }
      const act = find('act');
      if (act) { this._detailAction(act.dataset.a); return; }
      if (find('ev-more')) { this._detail.all = true; this._renderDetail(); return; }
      const it = find('it');
      if (it && it.dataset.copy) { this._copy(it.dataset.copy); return; }
      if (find('dt')) return;

      // Haupt-Pop-up
      if (find('close')) { this._closePopup(); return; }
      if (find('rf')) { this._refresh(); return; }
      const fb = find('fb');
      if (fb) { this._filter = fb.dataset.f; this._renderPopup(); return; }
      const pk = find('pk');
      if (pk) { this._openDetail(pk.dataset.id); return; }
      if (find('ha-link')) {
        const id = 'sensor.pakete_unterwegs';
        this._closePopup();
        fire(this, 'hass-more-info', { entityId: id });
        return;
      }
      if (isBg('backdrop')) this._closePopup();
    }

    /* Domain der Integration (hasos; ältere Installationen: hasos_pakete, parcel_tracker) */
    _domain() {
      const sv = (this._hass && this._hass.services) || {};
      return ['hasos', 'hasos_pakete', 'parcel_tracker'].find((d) => sv[d]) || 'hasos';
    }

    _service(service, data, okMsg) {
      if (!this._hass) return Promise.resolve();
      return this._hass
        .callService(this._domain(), service, data)
        .then(() => { if (okMsg) fire(this, 'hass-notification', { message: okMsg }); })
        .catch((err) => fire(this, 'hass-notification', { message: `Fehler: ${err && err.message ? err.message : err}` }));
    }

    _refresh(number) {
      if (this._busy) return;
      this._busy = number || 'all';
      this._renderPopup();
      this._renderDetail();
      this._service('refresh', number ? { number } : {}).finally(() => {
        setTimeout(() => {
          this._busy = null;
          this._renderPopup();
          this._renderDetail();
        }, 1200);
      });
    }

    _copy(text) {
      const done = () => fire(this, 'hass-notification', { message: `Kopiert: ${text}` });
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => this._copyFallback(text, done));
      } else this._copyFallback(text, done);
    }

    _copyFallback(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* egal */ }
      ta.remove();
    }

    _visible(all) {
      const c = this._config;
      return all.filter((p) => {
        if (p.group === 'delivered' && c.show_delivered === false) return false;
        if (p.group === 'outgoing' && c.show_outgoing === false) return false;
        if (p.group === 'cancelled' && !c.show_cancelled) return false;
        return true;
      });
    }

    _renderPopup() {
      if (!this._popup || !this._hass) return;
      const c = this._config;
      const r = this._popup.root;
      const all = this._parcels();
      const sum = this._summary(all);
      const vis = this._visible(all);
      const dlg = r.querySelector('.dlg');
      const vars = this._vars(sum);
      [dlg, r.querySelector('.dt-layer'), r.querySelector('.cf-layer')].forEach((el) => this._applyVars(el, vars));
      const pop = hfPopup(c);
      dlg.style.background = pop.farbe || pop.bild || '';

      const liste = zaehlerListe(c);
      const parts = liste.map((k) => `<b>${sum.counts[k] || 0}</b> ${ZAEHLER[k].sub}`);
      if (!liste.includes('pickup') && !liste.includes('unterwegs') && sum.counts.pickup) parts.push(`<b>${sum.counts.pickup}</b> abholbereit`);

      r.querySelector('.head').innerHTML = `
        <div class="h-ic ${sum.shipped.length + sum.delivery.length ? 'on' : ''}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
        <div class="h-txt">
          <div class="h-name">${esc(c.name || 'Pakete')}</div>
          <div class="h-sub">${parts.join(' · ')}</div>
        </div>
        <button class="hbtn rf ${this._busy === 'all' ? 'spin' : ''}" title="Alle Pakete und das Postfach jetzt abfragen"><ha-icon icon="mdi:refresh"></ha-icon><span>Aktualisieren</span></button>
        <button class="hbtn close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;

      // Filter
      const count = (g) => vis.filter((p) => p.group === g).length;
      const filters = [
        { f: 'all', label: 'Alle', n: vis.length },
        { f: 'delivery', label: 'In Zustellung', n: count('delivery') },
        { f: 'shipped', label: 'Versendet', n: count('shipped') },
        { f: 'pickup', label: 'Abholbereit', n: count('pickup'), hide: true },
        { f: 'problem', label: 'Problem', n: count('problem'), hide: true },
        { f: 'delivered', label: 'Zugestellt', n: count('delivered'), hide: true },
        { f: 'outgoing', label: 'Verschickt', n: count('outgoing'), hide: true },
      ].filter((x) => !x.hide || x.n > 0 || this._filter === x.f);
      if (!filters.some((x) => x.f === this._filter)) this._filter = 'all';
      r.querySelector('.flt').innerHTML = filters
        .map((x) => `<button class="fb ${x.f === this._filter ? 'act' : ''}" data-f="${x.f}">${x.label}<i>${x.n}</i></button>`)
        .join('');

      // Liste
      const groups = this._filter === 'all' ? GROUP_ORDER : [this._filter];
      let html = '';
      groups.forEach((g) => {
        let list = vis.filter((p) => p.group === g);
        if (!list.length) return;
        list = this._sort(g, list);
        const col = this._groupColor(g);
        html += `<div class="sec" style="--c:${col}">
          <div class="sec-h"><ha-icon icon="${GROUPS[g].icon}"></ha-icon>${GROUPS[g].title}<span>${list.length}</span></div>`;
        if (g === 'shipped') {
          // nach Liefertag gruppieren
          let last = null;
          html += '<div class="list">';
          list.forEach((p) => {
            const key = p.eta ? fmtDay(p.eta) : 'Ohne Liefertag';
            if (key !== last) {
              if (last !== null) html += '</div><div class="list">';
              html += `<div class="day">${esc(key)}</div>`;
              last = key;
            }
            html += this._row(p);
          });
          html += '</div>';
        } else {
          html += `<div class="list">${list.map((p) => this._row(p)).join('')}</div>`;
        }
        html += '</div>';
      });
      if (!html) {
        const msg = !this._ids || !this._ids.length
          ? 'Keine Pakete gefunden.<br>Ist in der HasOS-Integration der E-Mail-Import eingerichtet?'
          : this._filter === 'all' ? 'Gerade ist nichts unterwegs.' : 'In dieser Gruppe ist gerade nichts.';
        html = `<div class="none"><ha-icon icon="mdi:package-variant"></ha-icon>${msg}</div>`;
      }
      r.querySelector('.body').innerHTML = html;

      const lu = all.map((p) => parseTime(p.lastUpdate)).filter(Boolean).sort((a, b) => b - a)[0];
      r.querySelector('.foot').innerHTML = lu
        ? `Letzte Abfrage ${ago(lu.toISOString())} · <button class="ha-link">In Home Assistant öffnen</button>`
        : '';
    }

    _sort(g, list) {
      const t = (d) => (d ? d.getTime() : Infinity);
      if (g === 'delivered') {
        return list.sort((a, b) => (parseTime(b.deliveredAt) || 0) - (parseTime(a.deliveredAt) || 0));
      }
      if (g === 'pickup') return list.sort((a, b) => t(a.pickupUntil) - t(b.pickupUntil));
      return list.sort((a, b) => {
        const d = t(a.eta) - t(b.eta);
        if (d) return d;
        const fa = parseTime(a.etaFrom), fb = parseTime(b.etaFrom);
        if (fa && fb) return fa - fb;
        return (b.progress || 0) - (a.progress || 0);
      });
    }

    _row(p) {
      const col = this._groupColor(p.group);
      const meta = [];
      meta.push(p.viaCarrier ? `${p.carrierName} · via ${carrierInfo(p.viaCarrier).name}` : p.carrierName);
      if (p.group === 'pickup' && p.pickupPoint) meta.push(p.pickupPoint);
      else if (p.location) meta.push(p.location);
      else if (p.statusText && p.group !== 'delivered') meta.push(p.statusText);
      const steps = p.progress > 0 && p.group !== 'delivered'
        ? `<div class="prog" style="--c:${col}">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= p.progress ? 'on' : ''}"></i>`).join('')}</div>`
        : '';
      const name = `${p.gift ? '<ha-icon icon="mdi:gift"></ha-icon>' : ''}${esc(p.name)}${p.more ? `<small>(+${p.more})</small>` : ''}`;
      const eta = esc(etaText(p)).replace(/^(Heute|Morgen)/, '<b>$1</b>');
      return `
        <div class="pk g-${p.group}" data-id="${esc(p.id)}" style="--c:${col}">
          ${badge(p.carrier)}
          <div class="pk-txt">
            <div class="pk-name">${name}</div>
            <div class="pk-eta">${eta}</div>
            <div class="pk-meta">${esc(meta.join(' · '))}</div>
            ${steps}
          </div>
          <div class="pill"><ha-icon icon="${p.icon}"></ha-icon><span>${esc(p.label)}</span></div>
          <ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>
        </div>`;
    }

    /* ----- Paket-Pop-up ----- */
    _openDetail(id) {
      this._detail = { id, all: false };
      this._renderDetail();
    }

    _closeDetail() {
      this._detail = null;
      if (this._popup) this._popup.root.querySelector('.dt-layer').innerHTML = '';
    }

    _detailAction(a) {
      const st = this._hass && this._detail && this._hass.states[this._detail.id];
      if (!st) return;
      const p = readParcel(st.entity_id, st);
      if (a === 'track' && p.trackingUrl) window.open(p.trackingUrl, '_blank', 'noopener');
      else if (a === 'refresh') this._refresh(p.number);
      else if (a === 'got') this._openConfirm(p);
      else if (a === 'info') {
        const id = p.id;
        this._closePopup();
        fire(this, 'hass-more-info', { entityId: id });
      }
    }

    _renderDetail() {
      if (!this._popup || !this._detail || !this._hass) return;
      const st = this._hass.states[this._detail.id];
      if (!st) return this._closeDetail();
      const p = readParcel(st.entity_id, st);
      const col = this._groupColor(p.group);

      // Hero: Liefertag
      let heroL = 'Voraussichtliche Zustellung';
      let heroD = '';
      let heroW = '';
      if (p.group === 'delivered') {
        heroL = p.manualDelivered ? 'Von Hand als erhalten markiert' : 'Zugestellt';
        const d = parseTime(p.deliveredAt);
        heroD = d ? fmtDay(new Date(d.getFullYear(), d.getMonth(), d.getDate())) : 'Zugestellt';
        heroW = d ? `${fmtClock(d)} Uhr` : '';
      } else if (p.group === 'pickup') {
        heroL = 'Liegt zur Abholung bereit';
        heroD = p.pickupPoint || 'Abholbereit';
        heroW = p.pickupUntil ? `Abholbar bis ${fmtDay(p.pickupUntil)}${dayDiff(p.pickupUntil) > 2 ? '' : ` (${fmtDayShort(p.pickupUntil)})`}` : '';
      } else if (p.group === 'outgoing') {
        heroL = 'Von dir verschickt';
        heroD = p.eta ? (p.etaLast ? `${fmtDay(p.eta)} – ${fmtDay(p.etaLast)}` : fmtDay(p.eta)) : p.label;
        heroW = fmtWindow(p.etaFrom, p.etaTo);
      } else if (p.status === 'out_for_delivery' && !p.eta) {
        heroD = 'Heute';
        heroW = fmtWindow(p.etaFrom, p.etaTo);
      } else if (p.eta) {
        const win = fmtWindow(p.etaFrom, p.etaTo);
        if (p.etaLast) {
          heroD = `${fmtDay(p.eta)} – ${fmtDay(p.etaLast)}`;
          heroW = win || 'Lieferspanne';
        } else if (dayDiff(p.eta) >= 0 && dayDiff(p.eta) <= 2) {
          heroD = fmtDay(p.eta);
          heroW = `${fmtDayShort(p.eta)} · ${win || 'Zeitfenster noch offen'}`;
        } else {
          heroD = `${DAYS_LONG[p.eta.getDay()]}, ${p.eta.getDate()}.${p.eta.getMonth() + 1}.`;
          heroW = win || (dayDiff(p.eta) < 0 ? 'Liefertag überschritten' : 'Zeitfenster noch offen');
        }
      } else {
        heroD = p.status === 'pre_transit' ? 'Noch offen' : 'Unbekannt';
        heroW = p.status === 'pre_transit' ? 'Der Versender hat das Paket angekündigt' : '';
      }

      const stepNames = ['Angekündigt', 'Unterwegs', 'Depot', p.status === 'awaiting_pickup' ? 'Abholbereit' : 'Zustellung', 'Zugestellt'];
      const steps = p.progress > 0
        ? `<div class="steps">${stepNames.map((n, k) => `<div class="st ${k + 1 <= p.progress ? 'on' : ''} ${k + 1 === p.progress ? 'cur' : ''}"><i></i>${n}</div>`).join('')}</div>`
        : '';

      // Infos
      const info = [];
      const add = (k, icon, v, extra = '') => { if (v) info.push(`<div class="it ${extra}"><div class="k"><ha-icon icon="${icon}"></ha-icon>${k}</div><div class="v">${v}</div></div>`); };
      info.push(`<div class="it click" data-copy="${esc(p.trackingRef || p.number)}" title="Antippen zum Kopieren"><div class="k"><ha-icon icon="mdi:barcode"></ha-icon>${p.trackingRef ? 'Sendungsnummer' : 'Nummer'}</div><div class="v">${esc(p.trackingRef || p.number)}</div></div>`);
      add('Paketdienst', 'mdi:truck-outline', esc(p.viaCarrier ? `${p.carrierName} · via ${carrierInfo(p.viaCarrier).name}` : p.carrierName));
      add('Status', 'mdi:information-outline', esc(p.statusText || p.label));
      add('Standort', 'mdi:map-marker-outline', esc(p.location));
      if (p.group !== 'pickup') add('Abholpunkt', 'mdi:store-marker-outline', esc(p.pickupPoint));
      if (p.customsAmount != null && p.customsAmount !== '') {
        const amt = Number(p.customsAmount).toLocaleString('de-DE', { style: 'currency', currency: p.customsCurrency || 'EUR' });
        add('Zoll bei Zustellung', 'mdi:cash', `${esc(amt)}${p.customsCash ? ' · bar' : ''}`, 'warn');
      }
      if (p.hasCode) add('Zustell-Code', 'mdi:key-outline', 'Vorhanden (in der HasOS-Paketübersicht aufdecken)');
      if (p.owner && this._hass.states[p.owner]) add('Gehört', 'mdi:account-outline', esc(this._hass.states[p.owner].attributes.friendly_name || p.owner));
      add('Letzte Abfrage', p.stale ? 'mdi:cloud-alert' : 'mdi:update', esc(ago(p.lastUpdate)) + (p.stale ? ' · fehlgeschlagen' : ''), p.stale ? 'warn' : '');

      // Verlauf
      const evs = [...p.events].sort((a, b) => (parseTime(b.timestamp) || 0) - (parseTime(a.timestamp) || 0));
      const shown = this._detail.all ? evs : evs.slice(0, 6);
      const tl = evs.length
        ? `<div class="tl">${shown.map((ev) => `
            <div class="ev"><div class="et">${esc(ev.text)}</div>
              <div class="es">${esc([fmtStamp(ev.timestamp), ev.location].filter(Boolean).join(' · '))}</div></div>`).join('')}</div>
           ${evs.length > shown.length ? `<button class="ev-more">Alle ${evs.length} Ereignisse anzeigen</button>` : ''}`
        : '<div class="tl-empty">Noch keine Ereignisse vom Paketdienst.</div>';

      const acts = [];
      if (p.trackingUrl) acts.push('<button class="act pri" data-a="track"><ha-icon icon="mdi:open-in-new"></ha-icon>Verfolgen</button>');
      if (p.group !== 'delivered' && p.group !== 'cancelled') {
        acts.push(`<button class="act ${this._busy === p.number ? 'spin' : ''}" data-a="refresh"><ha-icon icon="mdi:refresh"></ha-icon>Aktualisieren</button>`);
        if (!p.outgoing) acts.push('<button class="act ok" data-a="got"><ha-icon icon="mdi:check"></ha-icon>Erhalten</button>');
      }
      acts.push('<button class="act" data-a="info"><ha-icon icon="mdi:information-outline"></ha-icon>Details</button>');

      const name = `${esc(p.name)}${p.more ? ` <small>(+${p.more})</small>` : ''}`;
      this._popup.root.querySelector('.dt-layer').innerHTML = `
        <div class="dt-back">
          <div class="dt" style="--c:${col}">
            <div class="dt-head">
              ${badge(p.carrier, 'big')}
              <div class="dt-txt">
                <div class="dt-name">${p.gift ? '🎁 ' : ''}${name}</div>
                <div class="dt-sub">${esc(p.carrierName)} · ${esc(p.label)}</div>
              </div>
              <button class="dt-close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
            </div>
            <div class="hero">
              <div class="hero-top">
                <div>
                  <div class="hero-l">${esc(heroL)}</div>
                  <div class="hero-d">${esc(heroD)}</div>
                  ${heroW ? `<div class="hero-w">${esc(heroW)}</div>` : ''}
                </div>
                <div class="pill"><ha-icon icon="${p.icon}"></ha-icon><span>${esc(p.label)}</span></div>
              </div>
              ${steps}
            </div>
            <div class="info">${info.join('')}</div>
            <div class="tl-box">
              <div class="tl-h">Sendungsverlauf<span>${evs.length ? evs.length + ' Ereignisse' : ''}</span></div>
              ${tl}
            </div>
            <div class="acts">${acts.join('')}</div>
          </div>
        </div>`;
    }

    /* ----- Rückfrage "Erhalten" ----- */
    _openConfirm(p) {
      this._pending = p.number;
      this._popup.root.querySelector('.cf-layer').innerHTML = `
        <div class="cf-back">
          <div class="cf">
            <div class="cf-ic"><ha-icon icon="mdi:package-variant-closed-check"></ha-icon></div>
            <div class="cf-t">Paket erhalten?</div>
            <div class="cf-s"><b>${esc(p.name)}</b> wird als zugestellt markiert und nicht mehr abgefragt.</div>
            <div class="cf-b">
              <button class="cf-no">Abbrechen</button>
              <button class="cf-yes">Erhalten</button>
            </div>
          </div>
        </div>`;
    }

    _closeConfirm() {
      this._pending = null;
      if (this._popup) this._popup.root.querySelector('.cf-layer').innerHTML = '';
    }
  }

  /* ---------- Editor ---------- */
  const SCHEMA = [
    { name: 'name', selector: { text: {} } },
    { name: 'icon', selector: { icon: {} } },
    {
      type: 'expandable', name: '', flatten: true, title: 'Anzeige', icon: 'mdi:eye-outline',
      schema: [
        { name: 'zaehler', selector: { select: { multiple: true, mode: 'list', options: [
          { value: 'shipped', label: 'Versendet' },
          { value: 'delivery', label: 'In Zustellung' },
          { value: 'pickup', label: 'Abholbereit' },
          { value: 'delivered', label: 'Zugestellt' },
          { value: 'problem', label: 'Problem' },
          { value: 'unterwegs', label: 'Unterwegs (alle offenen)' },
        ] } } },
        { name: 'count_announced', selector: { boolean: {} } },
        { name: 'show_next', selector: { boolean: {} } },
        { name: 'show_delivered', selector: { boolean: {} } },
        { name: 'show_outgoing', selector: { boolean: {} } },
        { name: 'show_cancelled', selector: { boolean: {} } },
        { name: 'hide_gifts', selector: { boolean: {} } },
        { name: 'entity_prefix', selector: { text: {} } },
      ],
    },
    {
      type: 'expandable', name: '', flatten: true, title: 'Statusfarben', icon: 'mdi:palette-swatch-outline',
      schema: [
        {
          type: 'grid', name: '',
          schema: [
            { name: 'accent_color', selector: { color_rgb: {} } },
            { name: 'shipped_color', selector: { color_rgb: {} } },
            { name: 'delivery_color', selector: { color_rgb: {} } },
            { name: 'pickup_color', selector: { color_rgb: {} } },
            { name: 'delivered_color', selector: { color_rgb: {} } },
            { name: 'problem_color', selector: { color_rgb: {} } },
          ],
        },
      ],
    },
  ];

  const schemaFor = () => SCHEMA;
  const schemaNamen = (list = SCHEMA) => list.flatMap((x) => (x.schema ? schemaNamen(x.schema) : x.name ? [x.name] : []));
  const PK_FARBEN_OPT = {
    modus: 'status',
    status: 'Nach Status (Versendet / In Zustellung)',
    akzent: '#efeae2',
    akzentName: 'Creme',
    akzentHilfe: 'Färbt den aktiven Filter und den „Verfolgen“-Knopf im Paket-Pop-up. Blöcke sind die Zahlen auf der Kachel, Paketzeilen und alle Kästen im Pop-up.',
  };

  const LABELS = {
    name: 'Name',
    icon: 'Symbol',
    zaehler: 'Zähler auf der Kachel',
    count_announced: '„Angekündigt“ bei Versendet mitzählen',
    show_next: 'Unter dem Namen den nächsten Liefertag zeigen',
    show_delivered: 'Zugestellte Pakete im Pop-up zeigen',
    show_outgoing: 'Von dir verschickte Pakete im Pop-up zeigen',
    show_cancelled: 'Stornierte Bestellungen im Pop-up zeigen',
    hide_gifts: 'Geschenke ausblenden',
    entity_prefix: 'Sensor-Präfix',
    bg_type: 'Hintergrund',
    bg_color: 'Hintergrundfarbe',
    bg_image: 'Bild-URL (z. B. /local/pakete.jpg)',
    bg_dim: 'Bild abdunkeln',
    bg_popup: 'Hintergrund auch im Pop-up verwenden',
    gradient: 'Farbverlauf anzeigen',
    gradient_mode: 'Farbe des Verlaufs',
    gradient_color: 'Eigene Verlaufsfarbe',
    gradient_position: 'Position',
    gradient_strength: 'Stärke',
    accent_color: 'Symbolfarbe',
    shipped_color: 'Versendet',
    delivery_color: 'In Zustellung',
    pickup_color: 'Abholbereit',
    delivered_color: 'Zugestellt',
    problem_color: 'Problem',
    block_hintergrund: 'Block-Hintergrund',
    block_farbe: 'Block-Farbe',
    block_deckkraft: 'Deckkraft',
    akzent: 'Akzentfarbe',
    akzent_farbe: 'Akzent-Farbe',
  };

  const HELPERS = {
    zaehler: 'Was auf der Kachel gezählt wird (Standard: Versendet und In Zustellung). Antippen öffnet das Pop-up mit dieser Gruppe.',
    count_announced: 'Aus: nur Pakete, die wirklich unterwegs sind',
    entity_prefix: 'Standard: sensor.paket_ (nur ändern, wenn du die Sensoren umbenannt hast)',
    gradient_color: 'Nur bei Farbe des Verlaufs = Eigene Farbe',
    bg_color: 'Nur bei Hintergrund = Farbe',
    bg_image: 'Nur bei Hintergrund = Bild',
    block_hintergrund: 'Gilt für alle Blöcke: Zahlen auf der Kachel, Paketzeilen und alle Kästen im Paket-Pop-up',
    akzent_farbe: 'Aktiver Filter und „Verfolgen“-Knopf im Paket-Pop-up, die Schrift darauf passt sich an',
  };

  const EDITOR_DEFAULTS = {
    name: 'Pakete',
    icon: 'mdi:package-variant-closed',
    zaehler: ['shipped', 'delivery'],
    count_announced: true,
    show_next: true,
    show_delivered: true,
    show_outgoing: true,
    show_cancelled: false,
    hide_gifts: false,
    entity_prefix: 'sensor.paket_',
  };

  class PaketKarteEditor extends HTMLElement {
    setConfig(config) {
      this._config = { ...config };
      this._render();
    }

    set hass(h) {
      this._hass = h;
      if (this._form) this._form.hass = h;
      else this._render();
    }

    _render() {
      if (!this._hass || !this._config) return;
      if (!this._form) {
        this._form = document.createElement('ha-form');
        this._form.computeLabel = (s) => LABELS[s.name] || s.name;
        this._form.computeHelper = (s) => HELPERS[s.name] || (s.name.endsWith('_color') ? 'leer = Standardfarbe' : undefined);
        this._form.addEventListener('value-changed', (e) => {
          e.stopPropagation();
          const v = e.detail.value, neu = { ...this._config };
          schemaNamen().forEach((k) => {
            const w = v[k];
            if (w === undefined || w === '' || JSON.stringify(w) === JSON.stringify(EDITOR_DEFAULTS[k])) delete neu[k];
            else neu[k] = w;
          });
          this._config = neu;
          fire(this, 'config-changed', { config: this._config });
        });
        this.appendChild(this._form);
        /* Farben (einheitlich für alle HasOS-Karten) */
        this._farben = document.createElement('hasos-farben-editor');
        this._farben.addEventListener('farben-changed', (e) => {
          this._config = hfUebernehmen(this._config, e.detail.werte, PK_FARBEN_OPT);
          fire(this, 'config-changed', { config: this._config });
        });
        this.appendChild(this._farben);
      }
      this._form.hass = this._hass;
      this._form.data = { ...EDITOR_DEFAULTS, ...this._config };
      this._form.schema = schemaFor();
      this._farben.optionen = PK_FARBEN_OPT;
      this._farben.hass = this._hass;
      this._farben.config = this._config;
    }
  }

  /* ---------- Registrierung ---------- */
  if (!customElements.get('paket-karte')) __hasosDefine('paket-karte', PaketKarte);
  if (!customElements.get('paket-karte-editor')) __hasosDefine('paket-karte-editor', PaketKarteEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.find((c) => c.type === 'paket-karte')) {
    window.customCards.push({
      type: 'paket-karte',
      name: 'Paket-Karte',
      description: 'Pakete „Versendet“ und „In Zustellung“ auf der Kachel, alle Sendungen mit Liefertag und Verlauf im Pop-up (HasOS)',
      preview: true,
    });
  }

  console.info(`%c PAKET-KARTE %c v${VERSION} `, 'background:#e8a33d;color:#222;font-weight:700', 'background:#333;color:#fff');
})();

  __hasosKarten.push("paket-karte 1.6.0");
} catch (e) {
  console.error("HasOS: paket-karte konnte nicht geladen werden", e);
}

/* ===== raum-karte v1.11.0 ===== */
try {
/*
 * Raum-Karte für Home Assistant – v1.9.1
 * Kachel mit Status + Pop-up (Heizung, Licht, Schalter, Rollos) + Thermostat-Pop-up
 * Einbinden: /config/www/raum-karte.js  ->  Ressource: /local/raum-karte.js?v=16 (JavaScript-Modul)
 */

const RK_VERSION = "1.11.0";

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

/* ---------------- Hilfsfunktionen ---------------- */
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (v) => {
  const n = parseFloat(v);
  return isNaN(n) ? null : n;
};
const fmt = (v, d = 1) =>
  v == null ? "–" : v.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtShort = (v) => (v == null ? "–" : Number.isInteger(v) ? String(v) : fmt(v, 1));
const ago = (iso) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "jetzt";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} Std.`;
  return `${Math.floor(h / 24)} Tg.`;
};
const UNAVAIL = ["unavailable", "unknown"];
const fname = (st, id) => st?.attributes?.friendly_name || id;
const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []);

const START = 135;
const SWEEP = 270;
const polar = (cx, cy, r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const arc = (cx, cy, r, a0, a1) => {
  if (a1 - a0 < 0.5) a1 = a0 + 0.5;
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};
const frac = (v, min, max) => Math.min(1, Math.max(0, (v - min) / (max - min || 1)));

function climateInfo(hass, cfg) {
  const st = hass.states[cfg.climate];
  if (!st) return null;
  const a = st.attributes;
  let current = num(a.current_temperature);
  if (cfg.temperature_sensor) {
    const s = num(hass.states[cfg.temperature_sensor]?.state);
    if (s != null) current = s;
  }
  return {
    st,
    a,
    target: num(a.temperature),
    current,
    min: num(a.min_temp) ?? 7,
    max: num(a.max_temp) ?? 30,
    step: num(a.target_temp_step) ?? 0.5,
    action: a.hvac_action,
    mode: st.state,
  };
}

function coverPos(hass, ids) {
  const vals = ids
    .map((id) => hass.states[id])
    .filter((s) => s && !UNAVAIL.includes(s.state))
    .map((s) => {
      const p = num(s.attributes.current_position);
      if (p != null) return p;
      return s.state === "open" || s.state === "opening" ? 100 : 0;
    });
  if (!vals.length) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

const ACTIONS = {
  heating: { label: "Heizt", icon: "mdi:fire" },
  cooling: { label: "Kühlt", icon: "mdi:snowflake" },
  idle: { label: "Hält", icon: "mdi:pause-circle-outline" },
  off: { label: "Aus", icon: "mdi:power" },
  drying: { label: "Trocknet", icon: "mdi:water-percent" },
  fan: { label: "Lüftet", icon: "mdi:fan" },
};
const HVAC = {
  auto: { label: "Zeitplan", icon: "mdi:calendar-clock" },
  heat: { label: "Heizen", icon: "mdi:fire" },
  cool: { label: "Kühlen", icon: "mdi:snowflake" },
  heat_cool: { label: "Auto", icon: "mdi:sun-snowflake-variant" },
  off: { label: "Aus", icon: "mdi:power" },
  dry: { label: "Trocknen", icon: "mdi:water-percent" },
  fan_only: { label: "Lüften", icon: "mdi:fan" },
};
const PRESET = {
  boost: { label: "Boost", icon: "mdi:rocket-launch-outline" },
  eco: { label: "Eco", icon: "mdi:leaf" },
  comfort: { label: "Komfort", icon: "mdi:sofa-outline" },
  away: { label: "Abwesend", icon: "mdi:home-export-outline" },
  home: { label: "Zuhause", icon: "mdi:home" },
  sleep: { label: "Schlafen", icon: "mdi:sleep" },
  none: { label: "Keins", icon: "mdi:tune-variant" },
};
const presetInfo = (p) =>
  PRESET[String(p).toLowerCase()] || { label: String(p).charAt(0).toUpperCase() + String(p).slice(1), icon: "mdi:tune-variant" };

const TOGGLE_DOMAINS = ["light", "switch", "input_boolean", "fan", "automation", "script", "group"];

const DOMAIN_ICON = {
  switch: "mdi:power-socket-de",
  input_boolean: "mdi:toggle-switch-outline",
  light: "mdi:lightbulb-outline",
  fan: "mdi:fan",
  automation: "mdi:robot-outline",
  script: "mdi:script-text-outline",
};

/* ---------------- Styles: Kachel ---------------- */
const TILE_CSS = `
:host{display:block;height:100%;min-width:0;container-type:inline-size;container-name:rk}
ha-card{height:100%;min-height:110px;min-width:0;overflow:hidden;box-sizing:border-box;padding:16px 18px 16px;border-radius:26px;
  background:var(--raum-tile-bg,radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, #f1ede4 8%, transparent), transparent 60%),var(--ha-card-background, var(--card-background-color, #1c1c1e)));
  border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;justify-content:space-between;
  cursor:pointer;color:#f4f4f4;transition:border-color .3s,box-shadow .3s;user-select:none;-webkit-tap-highlight-color:transparent}
ha-card.active{border-color:rgba(120,160,255,.6);box-shadow:0 0 0 1px rgba(120,160,255,.12),0 0 18px rgba(120,160,255,.08)}
.top{display:flex;justify-content:space-between;align-items:flex-start}
.ico{width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;--mdc-icon-size:22px;color:#ddd;transition:.3s}
.ico.on{background:#f2cd55;color:#2b2b2b}
.meta{display:flex;gap:10px;align-items:center;font-size:13px;font-weight:600;color:#bdbdbd;--mdc-icon-size:15px;letter-spacing:.3px}
.meta span{display:flex;align-items:center;gap:4px}
.bottom{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;min-width:0}
.bottom>div:first-child{min-width:0;flex:1}
.name{font-size:16px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:12.5px;color:#9a9a9a;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub.on{color:#4fae92}
.dashes{display:flex;gap:4px;margin-top:9px;flex-wrap:wrap;max-width:220px}
.dashes i{width:15px;height:5px;border-radius:3px;background:#6c6c70}
.dashes i.on{background:#4fae92}
.btns{display:flex;gap:8px;flex:none}
.top{gap:8px;min-width:0}
.meta{min-width:0;overflow:hidden;white-space:nowrap}
.rb{width:42px;height:42px;border-radius:50%;border:none;background:rgba(255,255,255,.13);color:#e6e6e6;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px;padding:0;cursor:pointer;transition:.25s}
.rb.power.on{background:#f2f2f2;color:#222}
ha-card.imgbg .name,ha-card.imgbg .sub,ha-card.imgbg .meta{text-shadow:0 1px 4px rgba(0,0,0,.6)}
ha-card.imgbg .rb:not(.on){background:rgba(0,0,0,.35);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
ha-card.imgbg .ico:not(.on){background:rgba(0,0,0,.35);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
ha-card.lightbg{color:#1d1d1f}
ha-card.lightbg .meta,ha-card.lightbg .sub{color:rgba(0,0,0,.6)}
ha-card.lightbg .sub.on{color:#1f7a5f}
ha-card.lightbg .ico:not(.on),ha-card.lightbg .rb:not(.on){background:rgba(0,0,0,.1);color:#222}
ha-card.lightbg .dashes i{background:rgba(0,0,0,.2)}
ha-card.lightbg .dashes i.on{background:#1f9a74}
.rb.power:active{transform:scale(.92)}
/* schmale Kacheln */
@container rk (max-width:260px){
  ha-card{padding:13px 14px}
  .ico,.rb{width:36px;height:36px;--mdc-icon-size:19px}
  .name{font-size:15px}
  .sub{font-size:12px}
  .meta{font-size:12px;gap:7px;--mdc-icon-size:13px}
  .dashes i{width:11px;height:4px}
  .dashes{gap:3px}
}
@container rk (max-width:190px){
  ha-card{padding:11px 12px;border-radius:20px}
  .ico,.rb{width:32px;height:32px;--mdc-icon-size:17px}
  .name{font-size:14px}
  .sub{font-size:11px}
  .meta span:first-child:not(:only-child){display:none}
  .dashes i{width:8px}
}
@container rk (max-width:130px){
  .meta,.dashes{display:none}
  ha-card{position:relative}
  .btns{position:absolute;top:11px;right:12px}
}
`;

/* ---------------- Styles: Pop-up ---------------- */
const POPUP_CSS = `
:host{position:fixed;inset:0;z-index:6;color:#f2f2f2;font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,Roboto,sans-serif));-webkit-tap-highlight-color:transparent}
*{box-sizing:border-box}
button{font-family:inherit;color:inherit;cursor:pointer}
.backdrop{position:absolute;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:fade .2s ease-out}
.dlg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(var(--rk-w,540px),calc(100vw - 20px));max-height:calc(100vh - 32px);
  overflow:auto;padding:20px 22px 22px;background:var(--rk-popbg,#1d1d1f);border:1px solid rgba(255,255,255,.08);border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.6);
  animation:pop .22s ease-out;scrollbar-width:thin;scrollbar-color:#444 transparent}
.dlg>*+*{margin-top:10px}
@keyframes pop{from{opacity:0;transform:translate(-50%,-47%) scale(.97)}}
@keyframes fade{from{opacity:0}}
.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.title{font-size:20px;font-weight:700}
.subtitle{font-size:12.5px;color:#9a9a9a;margin-top:2px}
.x{width:38px;height:38px;border-radius:50%;border:none;background:rgba(255,255,255,.09);display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}

/* Heizung (klein) */
.thermo{position:relative;overflow:hidden;display:flex;align-items:center;gap:24px;padding:18px 20px;border-radius:24px;background:var(--rk-blockbg,#2a2a2d);border:1px solid rgba(255,255,255,.08);cursor:pointer}
.thermo::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 90px 50%,rgba(120,140,200,.20),transparent 150px)}
.thermo.heat::before{background:radial-gradient(circle at 90px 50%,rgba(225,85,35,.55),transparent 160px)}
.ring{position:relative;width:140px;height:140px;flex:none}
.ring svg{width:100%;height:100%;overflow:visible}
.trk{fill:none;stroke:rgba(255,255,255,.12);stroke-width:9;stroke-linecap:round}
.val{fill:none;stroke-width:9;stroke-linecap:round}
.cen{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
.big{font-size:31px;font-weight:700;letter-spacing:-.5px}
.soll{font-size:12px;color:#b5b5b5;margin-top:1px}
.act{position:relative;display:flex;gap:12px;align-items:flex-start;--mdc-icon-size:20px;color:#bbb}
.act .t{font-size:15px;font-weight:700;color:#f2f2f2}
.act .s{font-size:12px;color:#9a9a9a;margin-top:2px}

/* Kacheln */
.tile{position:relative;overflow:hidden;padding:14px 16px;border-radius:22px;background:var(--rk-blockbg,#2a2a2d);border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:border-color .3s}
.tile.lit{border-color:rgba(232,84,30,.65);background:radial-gradient(circle at 40px 50%,rgba(225,80,30,.42),transparent 220px),var(--rk-blockbg,#2a2a2d)}
.trow{display:flex;justify-content:space-between;align-items:flex-start}
.brow{display:flex;justify-content:space-between;align-items:flex-end;margin-top:14px}
.hrow{display:flex;align-items:center;gap:16px}
.hrow .grow{flex:1;min-width:0}
.ic{width:40px;height:40px;flex:none;border-radius:50%;background:rgba(255,255,255,.11);display:flex;align-items:center;justify-content:center;--mdc-icon-size:21px;color:#ddd;transition:.3s}
.ic.orange{background:#e8541e;color:#fff}
.ic.yellow{background:#f2cd55;color:#2e2e2e}
.ic.sm{width:34px;height:34px;--mdc-icon-size:18px}
.ic.glow{background:var(--c);color:#1b1b1b;box-shadow:0 0 14px var(--c)}
.pw{width:40px;height:40px;flex:none;border-radius:50%;border:none;background:rgba(255,255,255,.11);display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px;transition:.25s}
.pw.on{background:#f2f2f2;color:#222}
.pw:active{transform:scale(.92)}
.tn{font-size:15px;font-weight:700}
.ts{font-size:12px;color:#a5a5a5;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chev{color:#aaa;--mdc-icon-size:20px;transition:transform .25s;flex:none}
.chev.open{transform:rotate(180deg)}
.chevb{border:none;background:none;padding:4px;display:flex}

/* Heizung + Rollos nebeneinander */
.toprow{display:grid;grid-template-columns:1fr 150px;gap:10px}
.toprow.solo{grid-template-columns:1fr}
.rtile{display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:16px;
  background:repeating-linear-gradient(180deg,rgba(255,255,255,.05) 0 3px,transparent 3px 10px),var(--rk-blockbg,#2a2a2d)}
.rtile .rtop{display:flex;justify-content:space-between;align-items:flex-start}
.rtile .rpct{font-size:22px;font-weight:700;letter-spacing:-.3px}
.rtile .rpct small{font-size:13px;color:#a5a5a5;font-weight:600;margin-left:1px}
.rbar{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
.rbar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#9fb0d8,#c9d3ee)}

/* Fenster-Grafik */
.win{position:relative;flex:none;width:46px;height:56px;border-radius:10px;overflow:hidden;
  background:linear-gradient(160deg,#5f7fa8 0%,#8fb1d6 55%,#d8c69a 100%);border:2px solid rgba(255,255,255,.22)}
.win::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;background:rgba(255,255,255,.22);transform:translateX(-50%)}
.win .sl{position:absolute;left:0;right:0;top:0;z-index:1;transition:height .5s ease;
  background:repeating-linear-gradient(180deg,#5a5a5f 0 4px,#46464a 4px 6px);box-shadow:0 2px 4px rgba(0,0,0,.4)}

/* Rollo-Pop-up */
.ccard{padding:14px 16px 16px;border-radius:22px;background:var(--rk-blockbg,#2a2a2d);border:1px solid rgba(255,255,255,.08)}
.ccard+.ccard{margin-top:10px}
.ccard.all{background:radial-gradient(circle at 12% 0%,rgba(160,180,225,.16),transparent 60%),var(--rk-blockbg,#2a2a2d)}
.chd{display:flex;align-items:center;gap:14px}
.chd .pct{font-size:24px;font-weight:700;letter-spacing:-.4px}
.chd .pct small{font-size:13px;color:#a5a5a5;font-weight:600}
.seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px;margin-top:12px;border-radius:16px;background:#232325}
.seg button{border:none;background:transparent;padding:9px 0;border-radius:12px;font-size:13px;font-weight:700;transition:.2s}
.seg button.on{background:var(--rk-akzent,#f1ede4);color:var(--rk-akzent-text,#222)}
.cbtns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px}
.cbtns button{height:42px;border:none;border-radius:14px;background:#343437;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px;transition:.15s}
.cbtns button:active{transform:scale(.96);background:#3e3e42}
.cbig{width:100%;height:40px !important;border-radius:14px !important;margin-top:8px !important;--f1:#8fa2cf;--f2:#c3cdea;--tr:#232325}
.cbig::-webkit-slider-thumb{width:5px !important;height:22px !important;border-radius:3px !important;background:#fff !important;box-shadow:0 0 6px rgba(0,0,0,.4)}
.cbig::-moz-range-thumb{width:5px !important;height:22px !important;border-radius:3px !important;background:#fff !important}

/* Listen */
.list{display:grid;gap:8px}
.item{padding:10px 14px;border-radius:16px;background:#262628}
.irow{display:flex;align-items:center;gap:13px}
.itxt{flex:1;min-width:0}
.in{font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.is{font-size:11.5px;color:#9a9a9a;margin-top:1px}
.tg{position:relative;width:46px;height:27px;flex:none;border:none;border-radius:14px;background:#4a4a4e;padding:0;transition:background .25s}
.tg span{position:absolute;left:3px;top:3px;width:21px;height:21px;border-radius:50%;background:#fff;transition:transform .25s;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.tg.on{background:#5b8def}
.tg.on span{transform:translateX(19px)}
.tg:disabled{opacity:.45;cursor:default}
.mini{display:flex;gap:6px}
.mini button{width:32px;height:32px;border:none;border-radius:50%;background:rgba(255,255,255,.09);display:flex;align-items:center;justify-content:center;--mdc-icon-size:18px}

/* Slider */
input[type=range]{-webkit-appearance:none;appearance:none;height:8px;border-radius:4px;margin:0;outline:none;cursor:pointer;
  background:linear-gradient(90deg,var(--f1),var(--f2)) 0/var(--p) 100% no-repeat,var(--tr)}
.bri{width:100%;margin-top:10px !important;--f1:#f6dca6;--f2:#f3c77b;--tr:#3a3a3d}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:4px;height:14px;border-radius:2px;background:rgba(255,255,255,.0)}
input[type=range]::-moz-range-thumb{width:4px;height:14px;border:none;border-radius:2px;background:rgba(255,255,255,0)}

.wide{width:100%;height:48px;border-radius:24px;border:1px solid rgba(255,255,255,.16);background:transparent;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;--mdc-icon-size:17px}
.warn{padding:14px;border-radius:16px;background:#3a2626;color:#f3b4b4;font-size:13px}

/* Lampen-Pop-up */
.ic.tap{cursor:pointer;transition:transform .15s}
.ic.tap:hover{transform:scale(1.08)}
.lp{display:flex;flex-direction:column;align-items:center;padding:4px 0 4px}
.lpct{font-size:40px;font-weight:700;letter-spacing:-1px;margin-bottom:14px;min-height:48px}
.lpct small{font-size:18px;color:#a5a5a5;font-weight:600}
.vs{position:relative;width:118px;height:min(300px,42vh);border-radius:34px;background:#2f2f33;overflow:hidden;cursor:pointer;touch-action:none;
  border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 2px 10px rgba(0,0,0,.35)}
.vs.dis{opacity:.4;cursor:default}
.vf{position:absolute;left:0;right:0;bottom:0;background:var(--c);transition:height .12s ease-out;
  box-shadow:0 0 30px var(--c);background-image:linear-gradient(180deg,rgba(255,255,255,.18),rgba(0,0,0,.08))}
.vf i{position:absolute;top:12px;left:50%;width:44px;height:5px;margin-left:-22px;border-radius:3px;background:rgba(255,255,255,.85)}
.bigpw{width:140px;height:140px;border-radius:50%;border:1px solid rgba(255,255,255,.08);background:#2f2f33;display:flex;align-items:center;justify-content:center;--mdc-icon-size:48px}
.bigpw.on{background:var(--c);color:#1b1b1b;box-shadow:0 0 40px var(--c)}
.lctl{display:flex;gap:10px;margin:18px 0 6px;padding:6px;border-radius:26px;background:var(--rk-blockbg,#2a2a2d)}
.sw{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 16px;margin-top:14px;width:100%;padding:14px 10px;border-radius:22px;background:var(--rk-blockbg,#2a2a2d)}
.swb{display:flex;flex-direction:column;align-items:center;gap:6px;border:none;background:none;padding:0;cursor:pointer;width:52px}
.swb span{position:relative;width:44px;height:44px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.12),0 4px 12px rgba(0,0,0,.4);transition:transform .15s;overflow:hidden}
.swb:hover span{transform:scale(1.08)}
.swb:active span{transform:scale(.94)}
.swb em{font-style:normal;font-size:11px;color:#b5b5b5;white-space:nowrap}
.wheel{background:conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)}
.wheel input{position:absolute;inset:-8px;width:60px;height:60px;opacity:0;cursor:pointer;border:none;padding:0}

/* Ebene 2: Thermostat */
.l2{position:absolute;inset:0;display:none}
.l2.open{display:block}
.l2 .backdrop{background:rgba(0,0,0,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.tdlg{width:min(520px,calc(100vw - 20px))}
.dialrow{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;justify-items:center;margin:6px 0 4px}
.dial{position:relative;width:min(290px,62vw);aspect-ratio:1;touch-action:none}
.dial svg{width:100%;height:100%;overflow:visible;cursor:grab}
.dial .cen .big{font-size:54px;letter-spacing:-1.5px}
.dial .cen .soll{font-size:13px}
.tick{stroke:rgba(255,255,255,.22);stroke-width:1.4}
.tick.l{stroke:rgba(255,255,255,.4)}
.knob{fill:#fff;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5))}
.pm{width:48px;height:48px;border-radius:50%;border:none;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;--mdc-icon-size:22px}
.pm:active{transform:scale(.92)}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 6px;padding:8px;border-radius:24px;background:var(--rk-blockbg,#2a2a2d)}
.chip{border:none;background:transparent;padding:6px 12px;border-radius:15px;font-size:13px;font-weight:600;display:flex;align-items:center;gap:6px;--mdc-icon-size:15px;transition:.2s}
.chip.on{background:var(--rk-akzent,#f1ede4);color:var(--rk-akzent-text,#222)}
.card{padding:12px 16px;border-radius:16px;background:var(--rk-blockbg,#2a2a2d);border:1px solid rgba(255,255,255,.06)}
.roomnow{display:flex;align-items:center;gap:14px;--mdc-icon-size:18px;color:#aaa}
.roomnow .v{font-size:15px;font-weight:700;color:#f2f2f2}
.roomnow .l{font-size:11.5px;color:#9a9a9a}
.chart{cursor:pointer;padding-bottom:10px}
.chart.big{cursor:default}
.chart .ch{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#a5a5a5;margin-bottom:10px;min-height:22px}
.chart .chr{display:flex;align-items:center;gap:8px;color:#cfcfcf;font-weight:600}
.chart .cb{border:none;background:rgba(255,255,255,.08);width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:15px}
.plotw{display:flex;gap:8px}
.ylw{position:relative;width:26px;flex:none}
.yl{position:absolute;right:0;transform:translateY(-50%);font-size:10.5px;color:#8a8a8a;white-space:nowrap}
.plot{position:relative;flex:1;touch-action:pan-y}
.plot svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:visible}
.cur{display:none;position:absolute;top:0;bottom:0;pointer-events:none}
.cur .vl{position:absolute;top:0;bottom:0;left:0;width:1px;background:rgba(255,255,255,.35)}
.cur .dt{position:absolute;left:0;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#f0a55a;box-shadow:0 0 0 3px rgba(240,165,90,.25)}
.cur .tip{position:absolute;top:-4px;left:8px;padding:6px 9px;border-radius:10px;background:#f1ede4;color:#222;font-size:11.5px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.4)}
.cur .tip.left{left:auto;right:8px}
.cur .tip b{font-size:13px}
.cur .tip span{color:#666;margin-left:4px}
.cur .tip div{color:#555;margin-top:1px}
.xlw{position:relative;height:16px;margin:6px 0 0 34px}
.xlb{position:absolute;transform:translateX(-50%);font-size:10.5px;color:#8a8a8a;white-space:nowrap}
.xlb.end{right:0;transform:none}
.leg{display:flex;gap:14px;align-items:center;font-size:11px;color:#8f8f8f;margin:8px 0 0 34px}
.leg span{display:flex;align-items:center;gap:6px}
.leg i{display:inline-block;width:14px;height:0;border-top:2px solid #f0a55a}
.leg i.ls{border-top:1.5px dashed rgba(255,255,255,.6)}
.leg .more{margin-left:auto;color:#a5a5a5}
.rng{margin-top:12px}
.nodata{display:flex;align-items:center;justify-content:center;font-size:12px;color:#777}
@media (max-width:480px){.dlg{padding:16px 14px 16px}.thermo{gap:12px;padding:14px}.ring{width:116px;height:116px}.big{font-size:26px}
  .toprow{grid-template-columns:1fr 118px}.act .s{display:none}.rtile{padding:14px}}
`;

/* =====================================================================
 *  Kachel
 * ===================================================================== */
class RaumKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("raum-karte-editor");
  }

  static getStubConfig() {
    return { name: "Wohnzimmer", icon: "mdi:texture-box", lights: [], switches: [], covers: [] };
  }

  setConfig(config) {
    this._config = hfNorm({
      name: "Raum",
      icon: "mdi:texture-box",
      ...config,
      lights: asList(config.lights),
      switches: asList(config.switches),
      covers: asList(config.covers),
    });
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (e) => this._onClick(e));
    }
    this._sig = null;
    if (this._popup) {
      this._popup.config = this._config;
      rkFarbenAnwenden(this._popup, this._config);
    }
    this._render();
  }

  set hass(h) {
    this._hass = h;
    const sig = this._signature();
    if (sig !== this._sig) {
      this._sig = sig;
      this._render();
    }
    if (this._popup) this._popup.hass = h;
  }

  getCardSize() {
    return 4;
  }
  getGridOptions() {
    return { columns: 6, rows: 4, min_rows: 1, min_columns: 1 };
  }

  _ids() {
    const c = this._config;
    return [...c.lights, ...c.switches, ...c.covers, c.climate, c.temperature_sensor].filter(Boolean);
  }
  _signature() {
    if (!this._hass || !this._config) return "";
    return this._ids()
      .map((id) => {
        const s = this._hass.states[id];
        return s ? s.state + s.last_updated : "-";
      })
      .join("|");
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;
    const c = this._config;
    const h = this._hass;
    if (!h) {
      this.shadowRoot.innerHTML = `<style>${TILE_CSS}</style><ha-card></ha-card>`;
      return;
    }
    const lights = c.lights.map((id) => h.states[id]);
    const lOn = lights.filter((s) => s?.state === "on").length;
    const sOn = c.switches.filter((id) => h.states[id]?.state === "on").length;
    const ci = c.climate ? climateInfo(h, c) : null;
    const pos = c.covers.length ? coverPos(h, c.covers) : null;
    const any = lOn + sOn > 0;

    let sub;
    if (!any) sub = "Alles aus";
    else {
      const parts = [];
      if (c.lights.length) parts.push(`${lOn} von ${c.lights.length} an`);
      if (sOn) parts.push(`${sOn} Schalter`);
      sub = parts.join(" · ");
    }

    const meta = [];
    if (pos != null) meta.push(`<span><ha-icon icon="mdi:window-shutter"></ha-icon>${pos} %</span>`);
    if (ci && ci.target != null) meta.push(`<span>${fmtShort(ci.target)}°</span>`);

    this.shadowRoot.innerHTML = `
      <style>${TILE_CSS}</style>
      <ha-card class="${this._bgClass()}" style="${this._bgStyle()}">
        <div class="top">
          <div class="ico ${lOn ? "on" : ""}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
          <div class="meta">${meta.join("")}</div>
        </div>
        <div class="bottom">
          <div>
            <div class="name">${esc(c.name)}</div>
            <div class="sub ${any ? "on" : ""}">${esc(sub)}</div>
            ${
              c.lights.length
                ? `<div class="dashes">${lights.map((s) => `<i class="${s?.state === "on" ? "on" : ""}"></i>`).join("")}</div>`
                : ""
            }
          </div>
          <div class="btns">
            ${
              c.lights.length
                ? `<button class="rb power ${lOn ? "on" : ""}" data-act="power" title="Alle Lichter an/aus"><ha-icon icon="mdi:power"></ha-icon></button>`
                : ""
            }
          </div>
        </div>
      </ha-card>`;
  }

  _bgStyle() {
    return `background:${hfKachel(this._config).bg}`;
  }


  _bgClass() {
    const k = hfKachel(this._config);
    return k.hell ? "lightbg" : k.art === "bild" ? "imgbg" : "";
  }


  _onClick(e) {
    if (e.target.closest('[data-act="power"]')) {
      e.stopPropagation();
      this._toggleLights();
      return;
    }
    this._open();
  }

  _toggleLights() {
    const h = this._hass;
    const ids = this._config.lights.filter((id) => h.states[id] && !UNAVAIL.includes(h.states[id].state));
    if (!ids.length) return;
    const anyOn = ids.some((id) => h.states[id].state === "on");
    h.callService("homeassistant", anyOn ? "turn_off" : "turn_on", {}, { entity_id: ids });
  }

  _open() {
    if (this._popup) return;
    const p = document.createElement("raum-karte-popup");
    p.card = this;
    p.config = this._config;
    p.hass = this._hass;
    rkFarbenAnwenden(p, this._config);
    document.body.appendChild(p);
    this._popup = p;
  }

  _popupClosed() {
    this._popup = null;
  }

  moreInfo(entityId) {
    const ev = new Event("hass-more-info", { bubbles: true, composed: true });
    ev.detail = { entityId };
    this.dispatchEvent(ev);
  }

  disconnectedCallback() {
    if (this._popup) this._popup.close();
  }
}

/* Farben fürs Pop-up (HASOS-FARBEN): Hintergrund, Blöcke, Akzent */
const RK_FARB_KEYS = ["--rk-popbg", "--rk-blockbg", "--rk-akzent", "--rk-akzent-text"];
const RK_FARBEN_OPT = {
  akzentName: "Creme",
  akzentHilfe: "Färbt die aktiven Knöpfe im Pop-up (z. B. Rollo-Schnellwahl, Zeitraum, Chips). Die Schrift darauf passt sich an.",
};
function rkFarbenAnwenden(el, c) {
  const v = {};
  const p = hfPopup(c);
  if (p.farbe || p.bild) v["--rk-popbg"] = p.farbe || p.bild;
  const b = hfBlock(c);
  if (b) v["--rk-blockbg"] = b;
  const a = hfAkzent(c);
  if (a) { v["--rk-akzent"] = a.farbe; v["--rk-akzent-text"] = a.text; }
  RK_FARB_KEYS.forEach((k) => (v[k] ? el.style.setProperty(k, v[k]) : el.style.removeProperty(k)));
}

/* =====================================================================
 *  Pop-up
 * ===================================================================== */
class RaumKartePopup extends HTMLElement {
  constructor() {
    super();
    this._exp = { lights: false, switches: false };
    this._l2mode = null;
    this._dragging = false;
    this._history = null;
    this.attachShadow({ mode: "open" });
  }

  set hass(h) {
    this._hass = h;
    if (!this._dlg) return;
    const sig = this._signature();
    if (sig !== this._sig) {
      this._sig = sig;
      this._render();
    }
  }
  get hass() {
    return this._hass;
  }

  _signature() {
    const c = this.config;
    const ids = [...c.lights, ...c.switches, ...c.covers, c.climate, c.temperature_sensor].filter(Boolean);
    return ids
      .map((id) => {
        const s = this._hass.states[id];
        return s ? s.state + s.last_updated : "-";
      })
      .join("|");
  }

  _nm(id, st) {
    const n = this.config.names && this.config.names[id];
    return n && String(n).trim() ? n : fname(st, id);
  }

  connectedCallback() {
    const r = this.shadowRoot;
    r.innerHTML = `<style>${POPUP_CSS}</style>
      <div class="backdrop" data-act="close"></div>
      <div class="dlg" role="dialog" aria-modal="true"></div>
      <div class="l2"><div class="backdrop" data-act="close-l2"></div><div class="dlg tdlg" role="dialog" aria-modal="true"></div></div>`;
    this._dlg = r.querySelector(".dlg");
    this._l2 = r.querySelector(".l2");
    this._tdlg = r.querySelector(".tdlg");
    if (this.config.popup_width) this.style.setProperty("--rk-w", this.config.popup_width);

    r.addEventListener("click", (e) => this._onClick(e));
    r.addEventListener("input", (e) => this._onInput(e));
    r.addEventListener("change", (e) => this._onChange(e));
    r.addEventListener("pointerdown", (e) => this._onPointerDown(e));
    r.addEventListener("pointermove", (e) => {
      if (e.target.closest && e.target.closest(".plot")) this._scrub(e);
    });
    r.addEventListener("pointerout", (e) => {
      const from = e.target.closest && e.target.closest(".plot");
      if (from && !(e.relatedTarget && from.contains(e.relatedTarget))) this._unscrub();
    });
    this._l2.addEventListener("pointermove", (e) => this._onPointerMove(e));
    this._l2.addEventListener("pointerup", (e) => this._onPointerUp(e));
    this._l2.addEventListener("pointercancel", (e) => this._onPointerUp(e));

    this._key = (e) => {
      if (e.key === "Escape") this._l2mode ? this._closeL2() : this.close();
    };
    window.addEventListener("keydown", this._key);
    this._timer = setInterval(() => this._render(true), 30000);
    this._sig = this._signature();
    this._render(true);
  }

  disconnectedCallback() {
    window.removeEventListener("keydown", this._key);
    clearInterval(this._timer);
    clearTimeout(this._tempTimer);
  }

  close() {
    if (this.card) this.card._popupClosed();
    this.remove();
  }

  /* ---------- Rendering ---------- */
  _render(force) {
    if (!this._dlg || !this._hass) return;
    if (this._dragging && !force) return;
    this._renderMain();
    this._renderL2();
  }

  _renderL2() {
    if (this._l2mode === "thermo") this._renderThermo();
    else if (this._l2mode === "covers") this._renderCovers();
    else if (this._l2mode === "light") this._renderLight();
  }

  _renderMain() {
    const c = this.config;
    let html = `<div class="head"><div class="title">${esc(c.name)}</div>
      <button class="x" data-act="close" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>`;

    const th = c.climate ? this._thermoCard() : "";
    const ct = c.covers.length ? this._coverTile() : "";
    if (th && ct) html += `<div class="toprow">${th}${ct}</div>`;
    else html += th + ct;

    const lt = c.lights.length ? this._lightTile() : "";
    html += lt;
    if (lt && this._exp.lights) html += `<div class="list">${c.lights.map((id) => this._lightRow(id)).join("")}</div>`;

    if (c.switches.length) {
      html += this._switchTile();
      if (this._exp.switches) html += `<div class="list">${c.switches.map((id) => this._switchRow(id)).join("")}</div>`;
    }


    this._dlg.innerHTML = html;
  }

  _ringSvg(ci, size, r, sw, gid, extra = "") {
    const cx = size / 2;
    const cy = size / 2;
    const t = this._dragT ?? ci.target ?? ci.min;
    const aT = START + SWEEP * frac(t, ci.min, ci.max);
    return `<svg viewBox="0 0 ${size} ${size}">
      <defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="${size}" x2="0" y2="0">
        <stop offset="0" stop-color="#7cc7ea"/><stop offset=".45" stop-color="#a6d6c4"/>
        <stop offset=".75" stop-color="#f4c56e"/><stop offset="1" stop-color="#f08a3c"/></linearGradient></defs>
      <path class="trk" style="stroke-width:${sw}" d="${arc(cx, cy, r, START, START + SWEEP)}"/>
      ${extra}
      <path class="val" style="stroke-width:${sw}" stroke="url(#${gid})" d="${arc(cx, cy, r, START, aT)}"/>
    </svg>`;
  }

  _thermoCard() {
    const ci = climateInfo(this._hass, this.config);
    if (!ci) return `<div class="warn">Heizung nicht gefunden: ${esc(this.config.climate)}</div>`;
    const t = ci.target ?? ci.min;
    const [kx, ky] = polar(70, 70, 54, START + SWEEP * frac(t, ci.min, ci.max));
    const act = ACTIONS[ci.action] || (ci.mode === "off" ? ACTIONS.off : ACTIONS.idle);
    const svg = this._ringSvg(ci, 140, 54, 9, "rk-gs", "").replace(
      "</svg>",
      `<circle cx="${kx}" cy="${ky}" r="6" fill="#fff" stroke="#2a2a2d" stroke-width="2"/></svg>`
    );
    return `<div class="thermo ${ci.action === "heating" ? "heat" : ""}" data-act="thermo">
      <div class="ring">${svg}
        <div class="cen"><div class="big">${fmt(ci.current)}°</div><div class="soll">Soll ${fmt(ci.target)}°</div></div>
      </div>
      <div class="act"><ha-icon icon="${act.icon}"></ha-icon>
        <div><div class="t">${act.label}</div><div class="s">Ring antippen zum Einstellen</div></div></div>
    </div>`;
  }

  _lightTile() {
    const h = this._hass;
    const ids = this.config.lights;
    const on = ids.map((i) => h.states[i]).filter((s) => s?.state === "on");
    const br = on.map((s) => s.attributes.brightness).filter((b) => b != null);
    const avg = br.length ? Math.round(br.reduce((a, b) => a + b, 0) / br.length / 2.55) : null;
    const sub = on.length ? `${on.length}/${ids.length}${avg != null ? ` · ${avg} %` : ""}` : "Aus";
    return `<div class="tile ${on.length ? "lit" : ""}" data-act="exp" data-k="lights">
      <div class="hrow"><div class="ic ${on.length ? "orange" : ""}"><ha-icon icon="mdi:ceiling-light-multiple-outline"></ha-icon></div>
        <div class="grow"><div class="tn">Licht</div><div class="ts">${sub}</div></div>
        <button class="pw ${on.length ? "on" : ""}" data-act="lights-power" aria-label="Alle Lichter"><ha-icon icon="mdi:power"></ha-icon></button>
        <ha-icon class="chev ${this._exp.lights ? "open" : ""}" icon="mdi:chevron-down"></ha-icon></div>
    </div>`;
  }

  _toggleBtn(id, on, disabled) {
    return `<button class="tg ${on ? "on" : ""}" ${disabled ? "disabled" : ""} data-act="toggle" data-id="${esc(id)}"><span></span></button>`;
  }

  _lightRow(id) {
    const s = this._hass.states[id];
    if (!s) return `<div class="item"><div class="irow"><div class="itxt"><div class="in">${esc(id)}</div><div class="is">Nicht gefunden</div></div></div></div>`;
    const un = UNAVAIL.includes(s.state);
    const on = s.state === "on";
    const a = s.attributes;
    const pct = a.brightness != null ? Math.max(1, Math.round(a.brightness / 2.55)) : null;
    const modes = a.supported_color_modes || [];
    const dimmable = id.startsWith("light.") && (modes.some((m) => m !== "onoff") || a.brightness != null);
    let col = "#e8541e";
    if (on && Array.isArray(a.rgb_color) && a.color_mode && !["color_temp", "brightness", "onoff"].includes(a.color_mode))
      col = `rgb(${a.rgb_color.join(",")})`;
    else if (on && a.color_mode === "color_temp" && num(a.color_temp_kelvin) > 4800) col = "#f4f4f4";
    const status = un ? "Nicht verfügbar" : on ? `${pct != null ? pct + " %" : "An"} · ${ago(s.last_changed)}` : `Aus · ${ago(s.last_changed)}`;
    return `<div class="item">
      <div class="irow">
        <div class="ic sm ${on ? "glow" : ""} ${id.startsWith("light.") && !un ? "tap" : ""}" style="--c:${col}" ${id.startsWith("light.") && !un ? `data-act="light-pop" data-id="${esc(id)}"` : ""}><ha-icon icon="${on ? "mdi:lightbulb-on" : "mdi:lightbulb-outline"}"></ha-icon></div>
        <div class="itxt"><div class="in">${esc(this._nm(id, s))}</div><div class="is">${status}</div></div>
        ${this._toggleBtn(id, on, un)}
      </div>
      ${on && dimmable ? `<input type="range" class="bri" min="1" max="100" value="${pct ?? 100}" style="--p:${pct ?? 100}%" data-id="${esc(id)}">` : ""}
    </div>`;
  }

  _switchTile() {
    const h = this._hass;
    const ids = this.config.switches;
    const on = ids.filter((i) => h.states[i]?.state === "on").length;
    return `<div class="tile" data-act="exp" data-k="switches">
      <div class="hrow"><div class="ic ${on ? "yellow" : ""}"><ha-icon icon="mdi:power-socket-de"></ha-icon></div>
        <div class="grow"><div class="tn">Schalter</div><div class="ts">${on ? `${on} von ${ids.length} an` : "Aus"}</div></div>
        <ha-icon class="chev ${this._exp.switches ? "open" : ""}" icon="mdi:chevron-down"></ha-icon></div>
    </div>`;
  }

  _switchRow(id) {
    const s = this._hass.states[id];
    if (!s) return `<div class="item"><div class="irow"><div class="itxt"><div class="in">${esc(id)}</div><div class="is">Nicht gefunden</div></div></div></div>`;
    const un = UNAVAIL.includes(s.state);
    const on = s.state === "on";
    const icon = s.attributes.icon || DOMAIN_ICON[id.split(".")[0]] || "mdi:toggle-switch-outline";
    const status = un ? "Nicht verfügbar" : `${on ? "Ein" : "Aus"} · ${ago(s.last_changed)}`;
    return `<div class="item"><div class="irow">
      <div class="ic sm ${on ? "yellow" : ""}"><ha-icon icon="${esc(icon)}"></ha-icon></div>
      <div class="itxt"><div class="in">${esc(this._nm(id, s))}</div><div class="is">${status}</div></div>
      ${this._toggleBtn(id, on, un)}
    </div></div>`;
  }

  _coverTile() {
    const pos = coverPos(this._hass, this.config.covers);
    const p = pos ?? 0;
    let txt = "Nicht verfügbar";
    if (pos != null) txt = pos === 0 ? "Geschlossen" : pos === 100 ? "Geöffnet" : `${pos} % offen`;
    return `<div class="tile rtile" data-act="covers">
      <div class="rtop">
        <div class="win"><div class="sl" style="height:${100 - p}%"></div></div>
        <ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>
      </div>
      <div>
        <div class="tn">Rollos</div>
        <div class="ts">${txt}</div>
      </div>
      <div class="rbar"><i style="width:${p}%"></i></div>
    </div>`;
  }

  /* ---------- Rollo-Pop-up ---------- */
  _coverStatus(s, p) {
    if (!s || UNAVAIL.includes(s.state)) return "Nicht verfügbar";
    const map = { opening: "Öffnet", closing: "Schließt", open: "Geöffnet", closed: "Geschlossen" };
    let t = map[s.state] || s.state;
    if (p != null) t += ` · ${p} %`;
    return `${t} · ${ago(s.last_changed)}`;
  }

  _coverCard(id, label, p, status, all) {
    const presets = asList(this.config.cover_presets).length ? asList(this.config.cover_presets) : [5, 50, 75, 100];
    const pv = p ?? 0;
    return `<div class="ccard ${all ? "all" : ""}">
      <div class="chd">
        <div class="win"><div class="sl" style="height:${100 - pv}%"></div></div>
        <div class="itxt"><div class="in">${esc(label)}</div><div class="is">${esc(status)}</div></div>
        <div class="pct">${p != null ? `${p}<small> %</small>` : "–"}</div>
      </div>
      <div class="seg">${presets
        .map((v) => `<button class="${p === Number(v) ? "on" : ""}" data-act="cpreset" data-id="${esc(id)}" data-v="${v}">${v} %</button>`)
        .join("")}</div>
      <div class="cbtns">
        <button data-act="cov" data-svc="open_cover" data-id="${esc(id)}" aria-label="Auf"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
        <button data-act="cov" data-svc="stop_cover" data-id="${esc(id)}" aria-label="Stopp"><ha-icon icon="mdi:stop"></ha-icon></button>
        <button data-act="cov" data-svc="close_cover" data-id="${esc(id)}" aria-label="Zu"><ha-icon icon="mdi:arrow-down"></ha-icon></button>
      </div>
      <input type="range" class="cbig" min="0" max="100" value="${pv}" style="--p:${pv}%" data-id="${esc(id)}" aria-label="Position">
    </div>`;
  }

  _renderCovers() {
    const h = this._hass;
    const ids = this.config.covers;
    let html = `<div class="head" style="margin-bottom:14px"><div><div class="title">Rollos</div><div class="subtitle">${esc(this.config.name)}</div></div>
      <button class="x" data-act="close-l2" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>`;
    if (ids.length > 1) {
      const p = coverPos(h, ids);
      const moving = ids.some((i) => ["opening", "closing"].includes(h.states[i]?.state));
      const st =
        p == null
          ? "Nicht verfügbar"
          : `${moving ? "In Bewegung" : p === 0 ? "Alle geschlossen" : p === 100 ? "Alle geöffnet" : "Durchschnitt"} · ${ids.length} Rollos`;
      html += this._coverCard("__all", "Alle Rollos", p, st, true);
    }
    for (const id of ids) {
      const s = h.states[id];
      let p = s ? num(s.attributes.current_position) : null;
      if (s && p == null && !UNAVAIL.includes(s.state)) p = s.state === "open" ? 100 : 0;
      html += this._coverCard(id, this._nm(id, s), p, s ? this._coverStatus(s, p) : "Nicht gefunden", false);
    }
    this._tdlg.innerHTML = html;
  }

  _coverTargets(id) {
    const h = this._hass;
    const ids = id === "__all" ? this.config.covers : [id];
    return ids.filter((i) => h.states[i] && !UNAVAIL.includes(h.states[i].state));
  }

  _setCoverPos(id, v) {
    const h = this._hass;
    for (const i of this._coverTargets(id)) {
      const s = h.states[i];
      if ((s.attributes.supported_features ?? 0) & 4) h.callService("cover", "set_cover_position", { entity_id: i, position: v });
      else h.callService("cover", v > 50 ? "open_cover" : "close_cover", { entity_id: i });
    }
  }

  /* ---------- Lampen-Pop-up ---------- */
  _lightPresets(st) {
    const list = [
      "warm_white",
      "cold_white",
      { name: "Rot", rgb: [255, 0, 0], color: "#ff2a2a" },
      { name: "Grün", rgb: [0, 255, 0], color: "#2fe05a" },
      { name: "Blau", rgb: [0, 0, 255], color: "#2f5bff" },
    ];
    const a = st?.attributes || {};
    const modes = a.supported_color_modes || [];
    const hasColor = modes.some((m) => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(m));
    const out = [];
    for (const p of list) {
      const o = typeof p === "string" ? { [p]: true } : p || {};
      let data = null;
      let col = o.color;
      let label = o.name;
      if (o.warm_white) {
        label = label || "Warmweiß";
        col = col || "#ffbe73";
        if (modes.includes("rgbww")) data = { rgbww_color: [0, 0, 0, 0, 255] };
        else if (modes.includes("color_temp")) data = { color_temp_kelvin: num(a.min_color_temp_kelvin) || 2700 };
        else if (modes.includes("rgbw")) data = { rgbw_color: [0, 0, 0, 255] };
        else if (hasColor) data = { rgb_color: [255, 170, 90] };
      } else if (o.cold_white) {
        label = label || "Kaltweiß";
        col = col || "#eef3ff";
        if (modes.includes("rgbww")) data = { rgbww_color: [0, 0, 0, 255, 0] };
        else if (modes.includes("color_temp")) data = { color_temp_kelvin: num(a.max_color_temp_kelvin) || 6500 };
        else if (modes.includes("rgbw")) data = { rgbw_color: [0, 0, 0, 255] };
        else if (hasColor) data = { rgb_color: [255, 255, 255] };
      } else if (o.kelvin) {
        label = label || `${o.kelvin} K`;
        const k = Number(o.kelvin);
        col = col || (k < 3200 ? "#ffbe73" : k < 4800 ? "#ffe2b8" : "#eef3ff");
        if (modes.includes("color_temp")) data = { color_temp_kelvin: k };
      } else if (o.rgbww) {
        label = label || "RGBWW";
        col = col || "#ffd9a0";
        if (modes.includes("rgbww")) data = { rgbww_color: o.rgbww };
      } else if (o.rgbw) {
        label = label || "RGBW";
        col = col || "#ffe2b8";
        if (modes.includes("rgbw")) data = { rgbw_color: o.rgbw };
      } else if (o.rgb) {
        label = label || "Farbe";
        col = col || `rgb(${o.rgb.join(",")})`;
        if (modes.includes("rgbww")) data = { rgbww_color: [...o.rgb, 0, 0] };
        else if (modes.includes("rgbw")) data = { rgbw_color: [...o.rgb, 0] };
        else if (hasColor) data = { rgb_color: o.rgb };
      }
      if (data) out.push({ data, col, label });
    }
    return out;
  }

  _lightCol(st) {
    const a = st?.attributes || {};
    if (st?.state !== "on") return "#4a4a4e";
    if (Array.isArray(a.rgb_color)) return `rgb(${a.rgb_color.join(",")})`;
    return "#f3c77b";
  }

  _renderLight() {
    const id = this._lightId;
    const st = this._hass.states[id];
    if (!st) {
      this._tdlg.innerHTML = `<div class="warn">Lampe nicht gefunden: ${esc(id)}</div>`;
      return;
    }
    const a = st.attributes;
    const on = st.state === "on";
    const un = UNAVAIL.includes(st.state);
    const pct = this._dragB ?? (on ? (a.brightness != null ? Math.max(1, Math.round(a.brightness / 2.55)) : 100) : 0);
    const modes = a.supported_color_modes || [];
    const dimmable = modes.some((m) => m !== "onoff") || a.brightness != null;
    const col = this._lightCol(st);
    const presets = this._lightPresets(st);
    const hasColor = modes.some((m) => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(m));
    const sub = un ? "Nicht verfügbar" : `${on ? (dimmable ? `${pct} %` : "An") : "Aus"} · ${ago(st.last_changed)}`;
    const hex = Array.isArray(a.rgb_color) ? "#" + a.rgb_color.map((v) => v.toString(16).padStart(2, "0")).join("") : "#ffffff";

    this._tdlg.innerHTML = `
      <div class="head" style="margin-bottom:8px"><div><div class="title">${esc(this._nm(id, st))}</div><div class="subtitle">${esc(sub)}</div></div>
        <button class="x" data-act="close-l2" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="lp">
        <div class="lpct">${on || this._dragB != null ? `${pct}<small> %</small>` : "Aus"}</div>
        ${
          dimmable
            ? `<div class="vs ${un ? "dis" : ""}" style="--c:${col}" data-id="${esc(id)}">
                 <div class="vf" style="height:${pct}%"><i></i></div>
               </div>`
            : `<button class="bigpw ${on ? "on" : ""}" data-act="toggle" data-id="${esc(id)}" style="--c:${col}"><ha-icon icon="mdi:power"></ha-icon></button>`
        }
        <div class="lctl">
          <button class="pw ${on ? "on" : ""}" data-act="toggle" data-id="${esc(id)}" aria-label="An/Aus"><ha-icon icon="mdi:power"></ha-icon></button>
        </div>
        ${
          presets.length
            ? `<div class="sw">
                 ${presets
                   .map(
                     (p, i) =>
                       `<button class="swb" data-act="lpreset" data-i="${i}" title="${esc(p.label)}"><span style="background:${p.col}"></span><em>${esc(p.label)}</em></button>`
                   )
                   .join("")}
                 ${
                   hasColor
                     ? `<label class="swb" title="Eigene Farbe"><span class="wheel"><input type="color" class="lcolor" value="${hex}" data-id="${esc(id)}"></span><em>Farbe</em></label>`
                     : ""
                 }
               </div>`
            : ""
        }
      </div>`;
  }

  /* ---------- Thermostat-Pop-up ---------- */
  _renderThermo() {
    const ci = climateInfo(this._hass, this.config);
    if (!ci) {
      this._tdlg.innerHTML = `<div class="warn">Heizung nicht gefunden</div>`;
      return;
    }
    if (this._pendingT != null && ci.target === this._pendingT) this._pendingT = null;
    const t = this._dragT ?? this._pendingT ?? ci.target ?? ci.min;
    const S = 300;
    const C = 150;
    const R = 122;

    // Ticks
    let ticks = "";
    for (let i = 0; i <= 54; i++) {
      const a = START + (SWEEP * i) / 54;
      const long = i % 6 === 0;
      const [x0, y0] = polar(C, C, 102, a);
      const [x1, y1] = polar(C, C, long ? 92 : 96, a);
      ticks += `<line class="tick ${long ? "l" : ""}" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`;
    }
    let curDot = "";
    if (ci.current != null) {
      const [dx, dy] = polar(C, C, R, START + SWEEP * frac(ci.current, ci.min, ci.max));
      curDot = `<circle cx="${dx}" cy="${dy}" r="5" fill="#c9c9c9"/>`;
    }
    const aT = START + SWEEP * frac(t, ci.min, ci.max);
    const [kx, ky] = polar(C, C, R, aT);
    const svg = `<svg viewBox="0 0 ${S} ${S}" data-act="dial">
      <defs>
        <linearGradient id="rk-gb" gradientUnits="userSpaceOnUse" x1="0" y1="${S}" x2="0" y2="0">
          <stop offset="0" stop-color="#7cc7ea"/><stop offset=".45" stop-color="#a6d6c4"/>
          <stop offset=".75" stop-color="#f4c56e"/><stop offset="1" stop-color="#f08a3c"/></linearGradient>
        <filter id="rk-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
      </defs>
      ${ticks}
      <path class="trk" style="stroke-width:16;stroke:rgba(255,255,255,.1)" d="${arc(C, C, R, START, START + SWEEP)}"/>
      ${curDot}
      <path fill="none" stroke="url(#rk-gb)" stroke-width="16" stroke-linecap="round" opacity=".6" filter="url(#rk-glow)" d="${arc(C, C, R, START, aT)}"/>
      <path fill="none" stroke="url(#rk-gb)" stroke-width="16" stroke-linecap="round" d="${arc(C, C, R, START, aT)}"/>
      <circle class="knob" cx="${kx}" cy="${ky}" r="17"/>
    </svg>`;

    // Chips
    const modes = (ci.a.hvac_modes || []).filter((m) => m !== "off" || this.config.show_off_mode);
    const presets = ci.a.preset_modes || [];
    const chips =
      modes
        .map((m) => {
          const i = HVAC[m] || { label: m, icon: "mdi:thermostat" };
          return `<button class="chip ${ci.mode === m ? "on" : ""}" data-act="hvac" data-v="${esc(m)}"><ha-icon icon="${i.icon}"></ha-icon>${esc(i.label)}</button>`;
        })
        .join("") +
      presets
        .map((p) => {
          const i = presetInfo(p);
          return `<button class="chip ${ci.a.preset_mode === p ? "on" : ""}" data-act="preset" data-v="${esc(p)}"><ha-icon icon="${i.icon}"></ha-icon>${esc(i.label)}</button>`;
        })
        .join("");

    const st = ci.st;
    const area = this.config.name;
    this._tdlg.innerHTML = `
      <div class="head" style="margin-bottom:6px"><div><div class="title">${esc(this._nm(this.config.climate, st))}</div><div class="subtitle">${esc(area)}</div></div>
        <button class="x" data-act="close-l2" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>
      <div class="dialrow">
        <button class="pm" data-act="temp" data-d="-1" aria-label="Kälter"><ha-icon icon="mdi:minus"></ha-icon></button>
        <div class="dial">${svg}
          <div class="cen"><div class="big">${fmt(t)}°</div><div class="soll">jetzt ${fmt(ci.current)}°</div></div></div>
        <button class="pm" data-act="temp" data-d="1" aria-label="Wärmer"><ha-icon icon="mdi:plus"></ha-icon></button>
      </div>
      ${chips ? `<div class="chips">${chips}</div>` : ""}
      <div class="card roomnow"><ha-icon icon="mdi:thermometer"></ha-icon><div><div class="v">${fmt(ci.current)}°</div><div class="l">Raum jetzt</div></div></div>
      <div class="card chart ${this._chartBig ? "big" : ""}" ${this._chartBig ? "" : 'data-act="chart-big"'}>${this._chart(ci)}</div>`;
  }

  _chartTitle() {
    const h = this._histH || 24;
    return h === 6 ? "Letzte 6 Stunden" : h === 168 ? "Letzte 7 Tage" : "Letzte 24 Stunden";
  }

  _chart(ci) {
    const big = !!this._chartBig;
    const H = big ? 190 : 96;
    const hours = this._histH || 24;
    const head = (right) => `<div class="ch"><span>${this._chartTitle()}</span><span class="chr">${right}${
      big ? `<button class="cb" data-act="chart-small" aria-label="Verkleinern"><ha-icon icon="mdi:arrow-collapse"></ha-icon></button>` : ""
    }</span></div>`;
    const ranges = big
      ? `<div class="seg rng">${[
          [6, "6 Std."],
          [24, "24 Std."],
          [168, "7 Tage"],
        ]
          .map(([v, l]) => `<button class="${hours === v ? "on" : ""}" data-act="range" data-h="${v}">${l}</button>`)
          .join("")}</div>`
      : "";
    const data = this._history;
    if (!data) return `${head("")}<div class="nodata" style="height:${H}px">Lade Verlauf …</div>${ranges}`;
    const pts = data.temp;
    if (pts.length < 2) return `${head("")}<div class="nodata" style="height:${H}px">Keine Daten</div>${ranges}`;

    const W = 440;
    const t1 = Date.now();
    const t0 = t1 - hours * 3600e3;
    const sp = data.sp.length ? data.sp : ci.target != null ? [{ t: t0, v: ci.target }] : [];
    const vis = pts.filter((p) => p.t >= t0);
    const vv = (vis.length ? vis : pts.slice(-1)).map((p) => p.v);
    const spVis = sp.filter((p, i) => p.t >= t0 || i === sp.length - 1 || (sp[i + 1] && sp[i + 1].t > t0));
    const vals = vv.concat(spVis.map((p) => p.v));
    const vmin = Math.min(...vv);
    const vmax = Math.max(...vv);
    // schöne Achse
    let lo = Math.floor(Math.min(...vals) - 0.2);
    let hi = Math.ceil(Math.max(...vals) + 0.2);
    if (hi - lo < 2) hi = lo + 2;
    const span = hi - lo;
    const step = span <= 4 ? 1 : span <= 10 ? 2 : span <= 25 ? 5 : 10;
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const yf = (v) => 1 - (v - lo) / (hi - lo); // 0..1 von oben
    const xf = (t) => (Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0);
    const Y = (v) => (yf(v) * H).toFixed(1);
    const X = (t) => (xf(t) * W).toFixed(1);

    // Linie (für 7 Tage ausdünnen)
    const p2 = pts.filter((p) => p.t >= t0 - 3600e3);
    const stepN = Math.max(1, Math.floor(p2.length / 500));
    const pp = p2.filter((_, i) => i % stepN === 0 || i === p2.length - 1);
    let d = `M 0 ${Y(pp[0].v)}`;
    for (const p of pp) d += ` L ${X(p.t)} ${Y(p.v)}`;
    const area = `${d} L ${W} ${Y(pp[pp.length - 1].v)} L ${W} ${H} L 0 ${H} Z`;

    // Soll-Verlauf (Stufenlinie)
    let spd = "";
    if (sp.length) {
      const s2 = sp.filter((p) => p.t >= t0);
      const before = sp.filter((p) => p.t < t0).pop();
      const seq = before ? [{ t: t0, v: before.v }, ...s2] : s2.length ? [{ t: t0, v: s2[0].v }, ...s2] : [];
      if (seq.length) {
        spd = `M 0 ${Y(seq[0].v)}`;
        for (let i = 1; i < seq.length; i++) spd += ` L ${X(seq[i].t)} ${Y(seq[i - 1].v)} L ${X(seq[i].t)} ${Y(seq[i].v)}`;
        spd += ` L ${W} ${Y(seq[seq.length - 1].v)}`;
      }
    }

    // Gitter + Y-Beschriftung
    let grid = "";
    let ylab = "";
    for (let v = lo; v <= hi + 1e-9; v += step) {
      const yy = yf(v) * 100;
      grid += `<line x1="0" x2="${W}" y1="${(yf(v) * H).toFixed(1)}" y2="${(yf(v) * H).toFixed(1)}" stroke="rgba(255,255,255,.07)" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
      ylab += `<div class="yl" style="top:${yy}%">${v}°</div>`;
    }

    // X-Beschriftung
    let xlab = "";
    const dayN = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    if (hours === 168) {
      const dd = new Date(t0);
      dd.setHours(24, 0, 0, 0);
      for (let t = dd.getTime(); t < t1; t += 86400e3) {
        const f = xf(t);
        if (f > 0.03 && f < 0.97) xlab += `<div class="xlb" style="left:${f * 100}%">${dayN[new Date(t).getDay()]}</div>`;
      }
    } else {
      const stepH = hours === 6 ? 1 : big ? 3 : 6;
      const dd = new Date(t0);
      dd.setMinutes(0, 0, 0);
      dd.setHours(Math.ceil((dd.getHours() + 1) / stepH) * stepH);
      for (let t = dd.getTime(); t < t1; t += stepH * 3600e3) {
        const f = xf(t);
        if (f > 0.04 && f < 0.93) xlab += `<div class="xlb" style="left:${f * 100}%">${String(new Date(t).getHours()).padStart(2, "0")}:00</div>`;
      }
    }
    xlab += `<div class="xlb end">jetzt</div>`;

    this._cd = { pts: p2, sp, t0, t1, lo, hi, hours };

    return `${head(`↓ ${fmt(vmin)}° &nbsp;↑ ${fmt(vmax)}°`)}
      <div class="plotw">
        <div class="ylw">${ylab}</div>
        <div class="plot" style="height:${H}px">
          <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
            ${grid}
            <path d="${area}" fill="url(#rk-ga)"/>
            <defs><linearGradient id="rk-ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(240,165,90,.45)"/><stop offset="1" stop-color="rgba(240,165,90,.06)"/></linearGradient></defs>
            ${spd ? `<path d="${spd}" fill="none" stroke="rgba(255,255,255,.5)" stroke-dasharray="4 4" stroke-width="1.2" vector-effect="non-scaling-stroke"/>` : ""}
            <path d="${d}" fill="none" stroke="#f0a55a" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
          </svg>
          <div class="cur"><div class="vl"></div><div class="dt"></div><div class="tip"></div></div>
        </div>
      </div>
      <div class="xlw">${xlab}</div>
      <div class="leg"><span><i class="lt"></i>Raum</span>${spd ? `<span><i class="ls"></i>Soll</span>` : ""}${
        big ? "" : `<span class="more">Antippen für Details</span>`
      }</div>
      ${ranges}`;
  }

  _valAt(arr, t, step) {
    if (!arr.length) return null;
    let i = arr.findIndex((p) => p.t > t);
    if (i === -1) return arr[arr.length - 1].v;
    if (i === 0) return arr[0].v;
    const a = arr[i - 1];
    const b = arr[i];
    if (step) return a.v;
    return a.v + ((b.v - a.v) * (t - a.t)) / (b.t - a.t || 1);
  }

  _scrub(e) {
    const plot = e.target.closest(".plot");
    const cd = this._cd;
    if (!plot || !cd) return;
    const r = plot.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const t = cd.t0 + f * (cd.t1 - cd.t0);
    const v = this._valAt(cd.pts, t, false);
    if (v == null) return;
    const s = this._valAt(cd.sp, t, true);
    const dt = new Date(t);
    const hhmm = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
    const day = cd.hours === 168 || dt.toDateString() !== new Date().toDateString()
      ? `${["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][dt.getDay()]} ` : "";
    const cur = plot.querySelector(".cur");
    cur.style.display = "block";
    cur.style.left = `${f * 100}%`;
    const yy = (1 - (v - cd.lo) / (cd.hi - cd.lo)) * 100;
    cur.querySelector(".dt").style.top = `${yy}%`;
    const tip = cur.querySelector(".tip");
    tip.innerHTML = `<b>${fmt(v)}°</b>${s != null ? ` <span>Soll ${fmt(s)}°</span>` : ""}<div>${day}${hhmm} Uhr</div>`;
    tip.classList.toggle("left", f > 0.6);
  }

  _unscrub() {
    const cur = this._tdlg.querySelector(".plot .cur");
    if (cur) cur.style.display = "none";
  }

  async _loadHistory() {
    const c = this.config;
    const hours = this._histH || 24;
    const ids = [c.climate];
    if (c.temperature_sensor) ids.push(c.temperature_sensor);
    const req = (this._histReq = (this._histReq || 0) + 1);
    try {
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(Date.now() - hours * 3600e3 - 3600e3).toISOString(),
        entity_ids: ids,
        minimal_response: false,
        no_attributes: false,
        significant_changes_only: false,
      });
      if (req !== this._histReq) return;
      const tOf = (r) => (r.lu ?? r.lc ?? 0) * 1000;
      const cl = res?.[c.climate] || [];
      let temp;
      if (c.temperature_sensor) {
        temp = (res?.[c.temperature_sensor] || []).map((r) => ({ t: tOf(r), v: num(r.s) }));
      } else {
        temp = cl.map((r) => ({ t: tOf(r), v: num(r.a?.current_temperature) }));
      }
      temp = temp.filter((p) => p.v != null && p.t > 0);
      const sp = [];
      for (const r of cl) {
        const v = num(r.a?.temperature);
        if (v == null) continue;
        if (!sp.length || sp[sp.length - 1].v !== v) sp.push({ t: tOf(r), v });
      }
      const ci = climateInfo(this._hass, c);
      if (ci?.current != null) temp.push({ t: Date.now(), v: ci.current });
      this._history = { temp, sp };
    } catch (err) {
      console.warn("raum-karte: Verlauf konnte nicht geladen werden", err);
      this._history = { temp: [], sp: [] };
    }
    if (this._l2mode === "thermo") this._renderThermo();
  }

  _openL2(mode) {
    this._l2mode = mode;
    this._l2.classList.add("open");
    this._tdlg.scrollTop = 0;
    this._renderL2();
    if (mode === "thermo") this._loadHistory();
  }
  _closeL2() {
    this._dragB = null;
    if (this._l2mode === "thermo") {
      this._chartBig = false;
      this._histH = 24;
      this._history = null;
    }
    this._l2mode = null;
    this._dragT = null;
    this._l2.classList.remove("open");
  }

  _setTemp(v) {
    const ci = climateInfo(this._hass, this.config);
    if (!ci) return;
    v = Math.min(ci.max, Math.max(ci.min, Math.round(v / ci.step) * ci.step));
    v = Math.round(v * 10) / 10;
    this._pendingT = v;
    this._hass.callService("climate", "set_temperature", { entity_id: this.config.climate, temperature: v });
    clearTimeout(this._pendTimer);
    this._pendTimer = setTimeout(() => {
      this._pendingT = null;
      if (this._l2mode === "thermo") this._renderThermo();
    }, 5000);
  }

  _angleToTemp(e) {
    const svg = this._tdlg.querySelector(".dial svg");
    const ci = climateInfo(this._hass, this.config);
    if (!svg || !ci) return null;
    const r = svg.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    let rel = (deg - START + 360) % 360;
    if (rel > SWEEP) rel = rel > SWEEP + (360 - SWEEP) / 2 ? 0 : SWEEP;
    const v = ci.min + (rel / SWEEP) * (ci.max - ci.min);
    return Math.round(Math.round(v / ci.step) * ci.step * 10) / 10;
  }

  /* ---------- Events ---------- */
  _briFromEvent(e) {
    const vs = this._tdlg.querySelector(".vs");
    if (!vs) return null;
    const r = vs.getBoundingClientRect();
    const f = 1 - (e.clientY - r.top) / r.height;
    return Math.round(Math.min(100, Math.max(0, f * 100)));
  }
  _showBri(v) {
    const vf = this._tdlg.querySelector(".vf");
    const lp = this._tdlg.querySelector(".lpct");
    if (vf) vf.style.height = `${v}%`;
    if (lp) lp.innerHTML = v > 0 ? `${v}<small> %</small>` : "Aus";
  }

  _onPointerDown(e) {
    if (e.target.closest(".plot")) {
      this._scrub(e);
      return;
    }
    const vs = e.target.closest(".vs");
    if (vs && !vs.classList.contains("dis")) {
      e.preventDefault();
      this._dragging = "bri";
      this._l2.setPointerCapture(e.pointerId);
      this._dragB = this._briFromEvent(e);
      this._showBri(this._dragB);
      return;
    }
    if (!e.target.closest(".dial svg")) return;
    e.preventDefault();
    this._dragging = true;
    this._l2.setPointerCapture(e.pointerId);
    const v = this._angleToTemp(e);
    if (v != null) {
      this._dragT = v;
      this._renderThermo();
    }
  }
  _onPointerMove(e) {
    if (!this._dragging) return;
    if (this._dragging === "bri") {
      const v = this._briFromEvent(e);
      if (v != null && v !== this._dragB) {
        this._dragB = v;
        this._showBri(v);
      }
      return;
    }
    const v = this._angleToTemp(e);
    if (v != null && v !== this._dragT) {
      this._dragT = v;
      this._renderThermo();
    }
  }
  _onPointerUp(e) {
    if (!this._dragging) return;
    const kind = this._dragging;
    this._dragging = false;
    try {
      this._l2.releasePointerCapture(e.pointerId);
    } catch (_) {}
    if (kind === "bri") {
      const v = this._dragB;
      if (v != null) {
        if (v <= 0) this._hass.callService("light", "turn_off", { entity_id: this._lightId });
        else this._hass.callService("light", "turn_on", { entity_id: this._lightId, brightness_pct: v });
      }
      clearTimeout(this._briTimer);
      this._briTimer = setTimeout(() => {
        this._dragB = null;
        this._render(true);
      }, 1500);
      return;
    }
    if (this._dragT != null) this._setTemp(this._dragT);
    this._dragT = null;
    this._render(true);
  }

  _onInput(e) {
    const el = e.target;
    if (el.type !== "range") return;
    this._dragging = true;
    el.style.setProperty("--p", `${el.value}%`);
  }

  _onChange(e) {
    const el = e.target;
    if (el.type === "color") {
      const hx = el.value.replace("#", "");
      const rgb = [0, 2, 4].map((i) => parseInt(hx.substr(i, 2), 16));
      const modes = this._hass.states[el.dataset.id]?.attributes?.supported_color_modes || [];
      const data = modes.includes("rgbww")
        ? { rgbww_color: [...rgb, 0, 0] }
        : modes.includes("rgbw")
          ? { rgbw_color: [...rgb, 0] }
          : { rgb_color: rgb };
      this._hass.callService("light", "turn_on", { entity_id: el.dataset.id, ...data });
      return;
    }
    if (el.type !== "range") return;
    this._dragging = false;
    const v = Number(el.value);
    if (el.classList.contains("bri")) {
      this._hass.callService("light", "turn_on", { entity_id: el.dataset.id, brightness_pct: v });
    } else if (el.classList.contains("cbig")) {
      this._setCoverPos(el.dataset.id, v);
    }
  }

  _onClick(e) {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    const h = this._hass;
    const id = el.dataset.id;
    switch (act) {
      case "close":
        this.close();
        break;
      case "close-l2":
        this._closeL2();
        break;
      case "thermo":
        this._openL2("thermo");
        break;
      case "covers":
        this._openL2("covers");
        break;
      case "cpreset":
        this._setCoverPos(id, Number(el.dataset.v));
        break;
      case "exp":
        {
          const k = el.dataset.k;
          const wasOpen = this._exp[k];
          Object.keys(this._exp).forEach((x) => (this._exp[x] = false));
          this._exp[k] = !wasOpen;
        }
        this._renderMain();
        break;
      case "lights-power":
        e.stopPropagation();
        this.card._toggleLights();
        break;
      case "toggle": {
        const s = h.states[id];
        if (!s) break;
        const dom = id.split(".")[0];
        const svc = s.state === "on" ? "turn_off" : "turn_on";
        if (["light", "switch", "input_boolean", "fan", "automation"].includes(dom)) h.callService(dom, svc, { entity_id: id });
        else h.callService("homeassistant", svc, { entity_id: id });
        break;
      }
      case "cov": {
        const t = this._coverTargets(id);
        if (t.length) h.callService("cover", el.dataset.svc, { entity_id: t });
        break;
      }
      case "temp": {
        const ci = climateInfo(h, this.config);
        if (!ci) break;
        const base = this._pendingT ?? ci.target ?? ci.min;
        const v = base + Number(el.dataset.d) * ci.step;
        this._pendingT = Math.min(ci.max, Math.max(ci.min, Math.round(v * 10) / 10));
        this._renderThermo();
        clearTimeout(this._tempTimer);
        this._tempTimer = setTimeout(() => this._setTemp(this._pendingT), 600);
        break;
      }
      case "light-pop":
        this._lightId = id;
        this._openL2("light");
        break;
      case "lpreset": {
        const st = h.states[this._lightId];
        const p = this._lightPresets(st)[Number(el.dataset.i)];
        if (p) h.callService("light", "turn_on", { entity_id: this._lightId, ...p.data });
        break;
      }
      case "chart-big":
        this._chartBig = true;
        this._renderThermo();
        break;
      case "chart-small":
        e.stopPropagation();
        this._chartBig = false;
        if (this._histH !== 24) {
          this._histH = 24;
          this._history = null;
          this._loadHistory();
        }
        this._renderThermo();
        break;
      case "range": {
        const hh = Number(el.dataset.h);
        if (hh !== this._histH) {
          this._histH = hh;
          this._history = null;
          this._renderThermo();
          this._loadHistory();
        }
        break;
      }
      case "hvac":
        h.callService("climate", "set_hvac_mode", { entity_id: this.config.climate, hvac_mode: el.dataset.v });
        break;
      case "preset":
        h.callService("climate", "set_preset_mode", { entity_id: this.config.climate, preset_mode: el.dataset.v });
        break;
      case "more": {
        const card = this.card;
        this.close();
        card.moreInfo(id);
        break;
      }
      default:
        break;
    }
  }
}

/* =====================================================================
 *  Editor (mit Sortieren per Ziehen oder Pfeilen)
 * ===================================================================== */
const EDITOR_CSS = `
:host{display:block}
.sec{margin-top:20px}
.sec h3{margin:0 0 8px;font-size:15px;font-weight:500;color:var(--primary-text-color)}
.hint{font-size:12px;color:var(--secondary-text-color);margin:-4px 0 8px}
.list{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
.row{display:flex;align-items:center;gap:10px;padding:6px 8px 6px 6px;border-radius:10px;
  background:var(--secondary-background-color,#2a2a2a);border:1px solid var(--divider-color,rgba(255,255,255,.08));transition:background .15s}
.row.drag{opacity:.4}
.row.over{outline:2px dashed var(--primary-color);outline-offset:1px}
.handle{cursor:grab;color:var(--secondary-text-color);--mdc-icon-size:20px;padding:4px;touch-action:none}
.ent{--mdc-icon-size:20px;color:var(--state-icon-color,var(--secondary-text-color))}
.txt{flex:1;min-width:0}
.nm{width:100%;box-sizing:border-box;font:inherit;font-size:14px;color:var(--primary-text-color);background:transparent;border:none;border-bottom:1px solid transparent;padding:2px 0;outline:none}
.nm:hover{border-bottom-color:var(--divider-color,rgba(255,255,255,.2))}
.nm:focus{border-bottom-color:var(--primary-color)}
.nm::placeholder{color:var(--primary-text-color);opacity:.85}
.id{font-size:11.5px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.b{border:none;background:none;color:var(--secondary-text-color);cursor:pointer;padding:4px;display:flex;border-radius:50%;--mdc-icon-size:20px}
.b:hover{background:rgba(127,127,127,.15);color:var(--primary-text-color)}
.b[disabled]{opacity:.25;cursor:default;background:none}
.empty{font-size:13px;color:var(--secondary-text-color);padding:6px 2px}
`;

class RaumKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    const next = {
      ...config,
      lights: asList(config.lights),
      switches: asList(config.switches),
      covers: asList(config.covers),
    };
    if (this._config && JSON.stringify(next) === JSON.stringify(this._config)) return;
    this._config = next;
    this._render();
  }

  set hass(h) {
    this._hass = h;
    this.shadowRoot.querySelectorAll("ha-form").forEach((f) => (f.hass = h));
    if (!this._built && this._config) this._render();
    else this._updateNames();
  }

  _emit() {
    const ev = new Event("config-changed", { bubbles: true, composed: true });
    const cfg = { ...this._config };
    ["lights", "switches", "covers"].forEach((k) => {
      if (!cfg[k].length) delete cfg[k];
    });
    ev.detail = { config: cfg };
    this.dispatchEvent(ev);
  }

  _form(schema, data, onChange) {
    const f = document.createElement("ha-form");
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = (s) => s.label || s.name;
    f.addEventListener("value-changed", (e) => {
      e.stopPropagation();
      onChange(e.detail.value, f);
    });
    return f;
  }

  _render() {
    if (!this._config || !this._hass) return;
    this._built = true;
    const r = this.shadowRoot;
    r.innerHTML = `<style>${EDITOR_CSS}</style><div class="base"></div>`;

    const baseSchema = [
      { name: "name", label: "Name", selector: { text: {} } },
      { name: "icon", label: "Icon", selector: { icon: {} } },
      { name: "climate", label: "Heizung (Thermostat)", selector: { entity: { domain: "climate" } } },
      {
        name: "temperature_sensor",
        label: "Temperatursensor (optional)",
        selector: { entity: { domain: "sensor", device_class: "temperature" } },
      },
      { name: "popup_width", label: "Breite Pop-up (z. B. 540px)", selector: { text: {} } },
    ];
    const baseData = {};
    baseSchema.forEach((s) => {
      if (this._config[s.name] != null) baseData[s.name] = this._config[s.name];
    });
    r.querySelector(".base").appendChild(
      this._form(baseSchema, baseData, (v) => {
        baseSchema.forEach((s) => {
          if (v[s.name] === undefined || v[s.name] === "") delete this._config[s.name];
          else this._config[s.name] = v[s.name];
        });
        this._emit();
      })
    );

    /* Farben (einheitlich für alle HasOS-Karten) */
    if (!this._farben) {
      this._farben = document.createElement("hasos-farben-editor");
      this._farben.addEventListener("farben-changed", (e) => {
        hfUebernehmenIn(this._config, e.detail.werte, RK_FARBEN_OPT);
        this._emit();
      });
    }
    this._farben.optionen = RK_FARBEN_OPT;
    this._farben.hass = this._hass;
    this._farben.config = this._config;
    r.querySelector(".base").appendChild(this._farben);

    const sections = [
      { k: "lights", title: "Lichter", domains: TOGGLE_DOMAINS },
      { k: "switches", title: "Schalter", domains: TOGGLE_DOMAINS },
      { k: "covers", title: "Rollos", domains: ["cover"] },
    ];
    for (const sec of sections) {
      const wrap = document.createElement("div");
      wrap.className = "sec";
      wrap.innerHTML = `<h3>${sec.title}</h3><div class="hint">Name antippen zum Umbenennen · am Griff ziehen oder Pfeile zum Sortieren</div><div class="list" data-k="${sec.k}"></div>`;
      const list = wrap.querySelector(".list");
      this._fillList(list, sec.k);
      const add = this._form(
        [{ name: "add", label: "Entität hinzufügen", selector: { entity: { domain: sec.domains } } }],
        {},
        (v, f) => {
          if (!v.add) return;
          if (!this._config[sec.k].includes(v.add)) {
            this._config[sec.k] = [...this._config[sec.k], v.add];
            this._fillList(list, sec.k);
            this._emit();
          }
          f.data = {};
        }
      );
      wrap.appendChild(add);
      r.appendChild(wrap);
    }
  }

  _fillList(list, k) {
    const ids = this._config[k];
    if (!ids.length) {
      list.innerHTML = `<div class="empty">Noch nichts ausgewählt</div>`;
      return;
    }
    list.innerHTML = ids
      .map((id, i) => {
        const st = this._hass?.states[id];
        const icon = st?.attributes?.icon || DOMAIN_ICON[id.split(".")[0]] || (id.startsWith("cover.") ? "mdi:window-shutter" : "mdi:help-circle-outline");
        return `<div class="row" draggable="true" data-i="${i}">
          <ha-icon class="handle" icon="mdi:drag"></ha-icon>
          <ha-icon class="ent" icon="${esc(icon)}"></ha-icon>
          <div class="txt"><input class="nm" data-id="${esc(id)}" value="${esc((this._config.names || {})[id] || "")}" placeholder="${esc(fname(st, id))}" title="Eigener Name (leer = Standardname)"><div class="id">${esc(id)}</div></div>
          <button class="b" data-mv="-1" ${i === 0 ? "disabled" : ""} title="Nach oben"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
          <button class="b" data-mv="1" ${i === ids.length - 1 ? "disabled" : ""} title="Nach unten"><ha-icon icon="mdi:arrow-down"></ha-icon></button>
          <button class="b" data-rm="1" title="Entfernen"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>`;
      })
      .join("");

    const move = (from, to) => {
      if (to < 0 || to >= ids.length || from === to) return;
      const arr = [...this._config[k]];
      const [it] = arr.splice(from, 1);
      arr.splice(to, 0, it);
      this._config[k] = arr;
      this._fillList(list, k);
      this._emit();
    };

    list.querySelectorAll(".row").forEach((row) => {
      const i = Number(row.dataset.i);
      row.querySelector('[data-mv="-1"]').onclick = () => move(i, i - 1);
      row.querySelector('[data-mv="1"]').onclick = () => move(i, i + 1);
      const inp = row.querySelector(".nm");
      inp.addEventListener("input", () => {
        const names = { ...(this._config.names || {}) };
        const v = inp.value.trim();
        if (v) names[inp.dataset.id] = v;
        else delete names[inp.dataset.id];
        if (Object.keys(names).length) this._config.names = names;
        else delete this._config.names;
        this._emit();
      });
      ["mousedown", "touchstart", "pointerdown", "dragstart"].forEach((ev) => inp.addEventListener(ev, (e) => e.stopPropagation()));
      inp.addEventListener("focus", () => (row.draggable = false));
      inp.addEventListener("blur", () => (row.draggable = true));
      row.querySelector("[data-rm]").onclick = () => {
        const gone = this._config[k][i];
        this._config[k] = this._config[k].filter((_, j) => j !== i);
        if (this._config.names && this._config.names[gone] && !["lights", "switches", "covers"].some((x) => this._config[x].includes(gone))) {
          const names = { ...this._config.names };
          delete names[gone];
          if (Object.keys(names).length) this._config.names = names;
          else delete this._config.names;
        }
        this._fillList(list, k);
        this._emit();
      };
      // Maus: HTML-Drag & Drop
      row.addEventListener("dragstart", (e) => {
        this._drag = { k, i };
        row.classList.add("drag");
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(i));
      });
      row.addEventListener("dragend", () => {
        row.classList.remove("drag");
        list.querySelectorAll(".over").forEach((x) => x.classList.remove("over"));
      });
      row.addEventListener("dragover", (e) => {
        if (!this._drag || this._drag.k !== k) return;
        e.preventDefault();
        row.classList.add("over");
      });
      row.addEventListener("dragleave", () => row.classList.remove("over"));
      row.addEventListener("drop", (e) => {
        e.preventDefault();
        row.classList.remove("over");
        if (this._drag && this._drag.k === k) move(this._drag.i, i);
        this._drag = null;
      });
      // Touch: am Griff ziehen
      const handle = row.querySelector(".handle");
      handle.addEventListener("touchstart", (e) => {
        this._touch = { i, k };
        row.classList.add("drag");
        e.preventDefault();
      }, { passive: false });
      handle.addEventListener("touchmove", (e) => {
        if (!this._touch) return;
        e.preventDefault();
        const t = e.touches[0];
        const el = this.shadowRoot.elementFromPoint(t.clientX, t.clientY)?.closest(".row");
        list.querySelectorAll(".over").forEach((x) => x.classList.remove("over"));
        if (el && el.parentElement === list) {
          el.classList.add("over");
          this._touch.to = Number(el.dataset.i);
        }
      }, { passive: false });
      handle.addEventListener("touchend", () => {
        const t = this._touch;
        this._touch = null;
        row.classList.remove("drag");
        if (t && t.to != null) move(t.i, t.to);
      });
    });
  }

  _updateNames() {
    this.shadowRoot.querySelectorAll(".nm[data-id]").forEach((el) => {
      el.placeholder = fname(this._hass?.states[el.dataset.id], el.dataset.id);
    });
  }

}

customElements.get("raum-karte") || __hasosDefine("raum-karte", RaumKarte);
customElements.get("raum-karte-popup") || __hasosDefine("raum-karte-popup", RaumKartePopup);
customElements.get("raum-karte-editor") || __hasosDefine("raum-karte-editor", RaumKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "raum-karte"))
  window.customCards.push({
    type: "raum-karte",
    name: "Raum-Karte",
    description: "Raumkachel mit Pop-up für Heizung, Licht, Schalter und Rollos",
    preview: false,
  });

console.info(`%c RAUM-KARTE %c v${RK_VERSION} `, "background:#e8541e;color:#fff;border-radius:3px 0 0 3px", "background:#333;color:#fff;border-radius:0 3px 3px 0");

  __hasosKarten.push("raum-karte 1.11.0");
} catch (e) {
  console.error("HasOS: raum-karte konnte nicht geladen werden", e);
}

/* ===== server-karte v1.5.0 ===== */
try {
/*
 * server-karte.js  –  v1.3.0
 * Home Assistant Custom Card: custom:server-karte
 *
 * Kachel:  zeigt alle Server (An/Aus + aktueller Verbrauch), NICHT schaltbar.
 *          Nur der Licht-Knopf unten rechts schaltet. Klick sonst = Pop-up.
 * Pop-up:  Server nebeneinander, Einschalten direkt, Ausschalten mit Rückfrage,
 *          darunter je ein Verbrauchsgraph der letzten X Stunden.
 */
(() => {
  const VERSION = '1.5.0';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */

  /* ---------- Hilfsfunktionen ---------- */
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const fire = (node, type, detail) =>
    node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));

  const unitFactor = (st) =>
    ((st?.attributes?.unit_of_measurement || '').toLowerCase() === 'kw' ? 1000 : 1);

  const watt = (st) => {
    if (!st) return NaN;
    const v = parseFloat(st.state);
    return isNaN(v) ? NaN : v * unitFactor(st);
  };

  const fmtW = (v) => {
    if (v == null || isNaN(v)) return '– W';
    if (Math.abs(v) >= 1000) return (v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' kW';
    if (Math.abs(v) < 10) return v.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' W';
    return Math.round(v).toLocaleString('de-DE') + ' W';
  };

  const fmtAxis = (v) =>
    v >= 1000 ? (v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' kW' : Math.round(v) + ' W';

  const niceStep = (raw) => {
    if (!(raw > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / p;
    const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return m * p;
  };

  const toCssColor = (c) => {
    if (Array.isArray(c) && c.length >= 3) return `rgb(${c[0]},${c[1]},${c[2]})`;
    if (typeof c === 'string' && c.trim()) return c.trim();
    return null;
  };

  /* Hintergrund und Pop-up-Farben (HASOS-FARBEN) */
  const bgStyle = (c) => hfKachel(c).bg;
  const SK_FARBEN_OPT = {
    akzentName: 'Creme',
    akzentHilfe: 'Färbt den gewählten Zeitraum in den Verlaufs-Pop-ups. Blöcke sind die Server-Kästen und Graphen im Pop-up.',
  };
  const SK_FARB_KEYS = ['--sk-popbg', '--sk-blockbg', '--sk-akzent', '--sk-akzent-text'];
  const skFarbenAnwenden = (el, c) => {
    const v = {};
    const p = hfPopup(c);
    if (p.farbe || p.bild) v['--sk-popbg'] = p.farbe || p.bild;
    const b = hfBlock(c);
    if (b) v['--sk-blockbg'] = b;
    const a = hfAkzent(c);
    if (a) { v['--sk-akzent'] = a.farbe; v['--sk-akzent-text'] = a.text; }
    SK_FARB_KEYS.forEach((k) => (v[k] ? el.style.setProperty(k, v[k]) : el.style.removeProperty(k)));
  };

  const isOn = (st) => !!st && st.state === 'on';
  const isUnavail = (st) => !st || st.state === 'unavailable' || st.state === 'unknown';

  /* ---------- Graph (SVG) ---------- */
  function buildChart(points, start, end, gid, hours, size = {}) {
    const W = size.W || 320, H = size.H || 150, L = 46, R = 8, T = 8, B = 20;
    const color = size.color || '#e8b04a';
    const iw = W - L - R, ih = H - T - B;
    const N = size.N || 144;
    const dt = (end - start) / N;
    const pts = [...points].sort((a, b) => a.t - b.t);

    let j = 0, cur = null;
    const vals = [];
    for (let b = 0; b <= N; b++) {
      const tb = start + b * dt;
      let mx = null;
      while (j < pts.length && pts[j].t <= tb) {
        cur = pts[j].v;
        mx = mx == null ? cur : Math.max(mx, cur);
        j++;
      }
      vals.push(mx != null ? mx : cur);
    }

    const valid = vals.filter((v) => v != null);
    if (valid.length < 2) {
      return { svg: '<div class="g-empty">Noch keine Verlaufsdaten</div>', min: null, max: null };
    }
    const max = Math.max(...valid);
    const min = Math.min(...valid);
    const step = Math.max(1, niceStep((max > 0 ? max : 1) / 4));
    const top = step * 4;

    const x = (b) => L + (b / N) * iw;
    const y = (v) => T + ih - (Math.max(0, v) / top) * ih;

    let line = '', first = null, last = null;
    vals.forEach((v, b) => {
      if (v == null) return;
      const px = x(b).toFixed(1), py = y(v).toFixed(1);
      line += (first == null ? 'M' : 'L') + px + ' ' + py + ' ';
      if (first == null) first = px;
      last = px;
    });
    const area = `${line}L${last} ${T + ih} L${first} ${T + ih} Z`;

    let grid = '';
    for (let k = 0; k <= 4; k++) {
      const yy = y(step * k).toFixed(1);
      grid += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="gl"/>`;
      grid += `<text x="${L - 6}" y="${yy}" class="yl">${fmtAxis(step * k)}</text>`;
    }

    const interval = hours <= 6 ? 1 : hours <= 12 ? 3 : hours <= 24 ? 6 : hours <= 48 ? 12 : 24;
    const days = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
    let xl = '';
    const t = new Date(start);
    t.setMinutes(0, 0, 0);
    t.setHours(t.getHours() + 1);
    for (; t.getTime() < end; t.setHours(t.getHours() + 1)) {
      if (t.getHours() % interval) continue;
      if (end - t.getTime() < (hours / 16) * 3600e3) continue;
      const xx = (L + ((t.getTime() - start) / (end - start)) * iw).toFixed(1);
      const lbl = interval === 24 ? days[t.getDay()] : String(t.getHours()).padStart(2, '0') + ':00';
      xl += `<text x="${xx}" y="${H - 5}" class="xl">${lbl}</text>`;
    }
    xl += `<text x="${L + iw}" y="${H - 5}" class="xl" style="text-anchor:end">jetzt</text>`;

    const svg = `
      <svg viewBox="0 0 ${W} ${H}" class="chart">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.04"/>
          </linearGradient>
        </defs>
        ${grid}
        <path d="${area}" fill="url(#${gid})" stroke="none"/>
        <path d="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
        ${xl}
      </svg>`;
    return { svg, min, max };
  }

  /* Energie aus Leistungsverlauf (zeitgewichtet), Ergebnis in kWh */
  function energyKWh(points, start, end) {
    const pts = [...points].sort((a, b) => a.t - b.t);
    let wh = 0;
    for (let k = 0; k < pts.length; k++) {
      const t0 = Math.max(pts[k].t, start);
      const t1 = Math.min(k + 1 < pts.length ? pts[k + 1].t : end, end);
      if (t1 > t0 && !isNaN(pts[k].v)) wh += Math.max(0, pts[k].v) * ((t1 - t0) / 3600e3);
    }
    return wh / 1000;
  }

  const fmtKWh = (v) =>
    v < 1
      ? '≈ ' + Math.round(v * 1000).toLocaleString('de-DE') + ' Wh'
      : '≈ ' + v.toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' kWh';

  const RANGES = [
    { h: 6, label: '6 Std.' },
    { h: 24, label: '24 Std.' },
    { h: 168, label: '7 Tage' },
  ];

  /* ---------- Styles ---------- */
  const TILE_CSS = `
    :host { display:block; height:100%; }
    ha-card.tile {
      position:relative; height:100%; min-height:165px; box-sizing:border-box;
      padding:14px; border-radius:22px; cursor:pointer; overflow:hidden;
      background:var(--ha-card-background, var(--card-background-color, #1c1c1e));
      border:1px solid rgba(255,255,255,0.06);
      display:flex; flex-direction:column; justify-content:space-between; gap:10px;
      color:#fff; -webkit-tap-highlight-color:transparent;
    }
    .top { display:flex; justify-content:space-between; align-items:flex-start; }
    .icon {
      width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.12); color:#bdbdbd; transition:all .25s;
    }
    .icon.on { background:#e8c766; color:#3a3a3a; }
    .icon ha-icon { --mdc-icon-size:24px; }
    .total { display:flex; align-items:center; gap:4px; font-size:13px; font-weight:600; color:#d6d6d6; }
    .total ha-icon { --mdc-icon-size:15px; color:#bdbdbd; }

    .servers { display:grid; grid-template-columns:repeat(var(--n,3),minmax(0,1fr)); gap:6px; }
    .chip {
      background:rgba(255,255,255,0.06); border-radius:12px; padding:7px 4px;
      display:flex; flex-direction:column; align-items:center; gap:2px; min-width:0;
      border:1.5px solid rgba(255,255,255,0.05); transition:all .25s;
    }
    .chip.on { background:rgba(109,191,148,0.12); border-color:#6dbf94; box-shadow:0 0 8px rgba(109,191,148,0.25); }
    .chip.na { border-color:rgba(194,91,91,0.7); }
    .chip .w { font-size:13px; font-weight:700; color:#e6e6e6; white-space:nowrap; }
    .chip.off .w { color:#8d8d8d; }
    .chip .n { font-size:11px; color:#cfcfcf; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; }
    .chip.off .n { color:#9a9a9a; }

    .bottom { display:flex; justify-content:space-between; align-items:flex-end; gap:10px; }
    .name { font-size:17px; font-weight:700; line-height:1.2; }
    .sub { font-size:13px; margin-top:3px; color:#9a9a9a; }
    .sub.on { color:#6dbf94; }
    .light {
      width:44px; height:44px; border-radius:50%; border:none; flex:0 0 auto; cursor:pointer;
      display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.14); color:#cfcfcf; transition:all .2s;
    }
    .light.on { background:#f1f1f1; color:#e0a92e; box-shadow:0 0 14px rgba(232,199,102,0.45); }
    .light ha-icon { --mdc-icon-size:22px; }
    .light[hidden] { display:none; }
  `;

  const POPUP_CSS = `
    * { box-sizing:border-box; }
    .backdrop {
      position:fixed; inset:0; z-index:9999; background:rgba(0,0,0,0.55);
      backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
      display:flex; align-items:center; justify-content:center; padding:16px;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff;
      animation:fade .18s ease;
    }
    @keyframes fade { from{opacity:0} to{opacity:1} }
    @keyframes pop { from{transform:scale(.96);opacity:0} to{transform:scale(1);opacity:1} }
    .dlg {
      width:min(1150px,96vw); max-height:92vh; overflow:auto;
      background:var(--sk-popbg, #2a2a2c); border-radius:26px; padding:22px;
      border:1px solid rgba(255,255,255,0.07); box-shadow:0 20px 60px rgba(0,0,0,0.5);
      animation:pop .2s ease;
    }
    .head { display:flex; align-items:center; gap:14px; margin-bottom:18px; }
    .h-ic { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.12); color:#bdbdbd; }
    .h-ic.on { background:#e8c766; color:#3a3a3a; }
    .h-txt { flex:1; min-width:0; }
    .h-name { font-size:20px; font-weight:700; }
    .h-sub { font-size:13px; color:#9a9a9a; margin-top:2px; }
    .h-sub b { color:#e6e6e6; font-weight:600; }
    .hbtn {
      height:40px; border-radius:20px; border:none; cursor:pointer; padding:0 14px;
      display:flex; align-items:center; gap:6px; font-size:13px; font-weight:600;
      background:rgba(255,255,255,0.1); color:#e0e0e0; font-family:inherit;
    }
    .hbtn.close { width:40px; padding:0; justify-content:center; }
    .hbtn.lgt.on { background:#f1f1f1; color:#3a3a3a; }
    .hbtn.lgt.on ha-icon { color:#e0a92e; }
    .hbtn ha-icon { --mdc-icon-size:20px; }

    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); gap:14px; }
    .srv { background:var(--sk-blockbg, rgba(255,255,255,0.05)); border-radius:20px; padding:14px; border:1px solid rgba(255,255,255,0.05); }
    .srv.on { border-color:rgba(109,191,148,0.3); }
    .srv-head { display:flex; align-items:center; gap:12px; margin-bottom:12px; }
    .srv-ic { width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.1); color:#9a9a9a; flex:0 0 auto; }
    .srv.on .srv-ic { background:rgba(109,191,148,0.2); color:#6dbf94; }
    .srv-txt { flex:1; min-width:0; }
    .srv-name { font-size:15px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .srv-state { font-size:12.5px; color:#9a9a9a; margin-top:2px; }
    .srv.on .srv-state { color:#6dbf94; }
    .srv-w { font-size:18px; font-weight:700; margin-right:4px; white-space:nowrap; }
    .srv:not(.on) .srv-w { color:#8d8d8d; }

    .tgl { width:50px; height:28px; border-radius:14px; border:none; cursor:pointer; position:relative;
      background:rgba(255,255,255,0.18); transition:background .2s; flex:0 0 auto; padding:0; }
    .tgl span { position:absolute; top:3px; left:3px; width:22px; height:22px; border-radius:50%;
      background:#fff; transition:left .2s; box-shadow:0 1px 3px rgba(0,0,0,0.4); }
    .tgl.on { background:#6dbf94; }
    .tgl.on span { left:25px; }
    .tgl:disabled { opacity:.35; cursor:not-allowed; }

    .graph { background:var(--sk-blockbg, #232325); border-radius:16px; padding:12px 12px 10px; cursor:pointer;
      border:1px solid rgba(255,255,255,0.05); }
    .graph:hover { border-color:rgba(255,255,255,0.14); }
    .g-head { display:flex; justify-content:space-between; align-items:center; font-size:12.5px; color:#bdbdbd; margin-bottom:6px; }
    .g-head .mm { color:#e6e6e6; font-weight:700; white-space:nowrap; }
    .chart { width:100%; height:auto; display:block; }
    .gl { stroke:rgba(255,255,255,0.06); stroke-width:1; }
    .yl { fill:#8a8a8e; font-size:9px; text-anchor:end; dominant-baseline:middle; }
    .xl { fill:#8a8a8e; font-size:9px; text-anchor:middle; }
    .g-empty { height:120px; display:flex; align-items:center; justify-content:center; color:#7d7d7d; font-size:13px; }
    .g-foot { display:flex; justify-content:space-between; align-items:center; font-size:11.5px; color:#9a9a9a; margin-top:6px; }
    .leg { display:flex; align-items:center; gap:6px; }
    .leg i { width:14px; height:2px; background:#e8b04a; border-radius:2px; display:inline-block; }

    .dt-back { position:fixed; inset:0; z-index:10000; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease; }
    .dt { width:min(640px,96vw); max-height:92vh; overflow:auto; background:var(--sk-popbg, #2a2a2c); border-radius:28px; padding:22px;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 60px rgba(0,0,0,0.6); animation:pop .18s ease; }
    .dt-head { display:flex; align-items:center; gap:14px; margin-bottom:18px; }
    .dt-ic { width:48px; height:48px; border-radius:50%; display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.1); color:#9a9a9a; flex:0 0 auto; }
    .dt-ic.on { background:rgba(109,191,148,0.2); color:#6dbf94; }
    .dt-ic ha-icon { --mdc-icon-size:26px; }
    .dt-txt { flex:1; min-width:0; }
    .dt-name { font-size:20px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .dt-sub { font-size:13px; color:#9a9a9a; margin-top:2px; }
    .dt-close { width:40px; height:40px; border-radius:50%; border:none; cursor:pointer; flex:0 0 auto;
      background:rgba(255,255,255,0.1); color:#e0e0e0; display:flex; align-items:center; justify-content:center; }
    .dt-box { background:var(--sk-blockbg, #232325); border-radius:20px; padding:14px 14px 12px; border:1px solid rgba(255,255,255,0.05); }
    .dt-box .g-head { font-size:13px; margin-bottom:8px; }
    .dt-box .g-foot { font-size:12px; margin-top:8px; }
    .dt-box .g-foot b { color:#e6e6e6; }
    .dt-box .g-empty { height:200px; }
    .dt-box .yl, .dt-box .xl { font-size:10px; }
    .rng-row { display:flex; gap:6px; background:#1d1d1f; border-radius:16px; padding:5px; margin-top:14px; }
    .rng { flex:1; height:38px; border:none; border-radius:12px; cursor:pointer; font-size:13.5px; font-weight:700;
      font-family:inherit; background:none; color:#e6e6e6; transition:all .15s; }
    .rng:hover { background:rgba(255,255,255,0.06); }
    .rng.act { background:var(--sk-akzent, #efeae2); color:var(--sk-akzent-text, #222); }
    .dt-link { display:block; margin:12px auto 0; background:none; border:none; cursor:pointer; color:#9a9a9a;
      font-size:12px; font-family:inherit; text-decoration:underline; }

    .cf-back { position:fixed; inset:0; z-index:10000; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease; }
    .cf { width:min(380px,92vw); background:#2f2f31; border-radius:24px; padding:24px 22px 20px; text-align:center;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 50px rgba(0,0,0,0.55); animation:pop .18s ease; }
    .cf-ic { width:56px; height:56px; border-radius:50%; margin:0 auto 14px; display:flex; align-items:center; justify-content:center;
      background:rgba(214,84,84,0.18); color:#e06a6a; }
    .cf-ic ha-icon { --mdc-icon-size:28px; }
    .cf-t { font-size:18px; font-weight:700; margin-bottom:6px; }
    .cf-s { font-size:13.5px; color:#a8a8a8; line-height:1.45; margin-bottom:20px; }
    .cf-s b { color:#e6e6e6; }
    .cf-b { display:flex; gap:10px; }
    .cf-b button { flex:1; height:44px; border-radius:22px; border:none; cursor:pointer; font-size:14px; font-weight:600; font-family:inherit; }
    .cf-no { background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .cf-yes { background:#d65454; color:#fff; }
  `;

  /* ---------- Karte ---------- */
  class ServerKarte extends HTMLElement {
    static getConfigElement() {
      return document.createElement('server-karte-editor');
    }

    static getStubConfig() {
      return {
        name: 'Serverraum',
        icon: 'mdi:server-network',
        light: '',
        hours: 24,
        bg_type: 'standard',
        server: [
          { name: 'Server 01', switch: 'switch.server_01_switch', power: 'sensor.server_01_power' },
          { name: 'Server 02', switch: 'switch.server_02_switch', power: 'sensor.server_02_power' },
          { name: 'Server 03', switch: 'switch.server_03_switch', power: 'sensor.server_03_power' },
        ],
      };
    }

    setConfig(config) {
      if (!config) throw new Error('Keine Konfiguration angegeben');
      this._config = hfNorm({
        name: 'Serverraum',
        icon: 'mdi:server-network',
        light_icon: 'mdi:lightbulb',
        hours: 24,
        ...config,
        server: (config.server || []).map((s) => ({ ...s })),
      });
      this._history = {};
      this._built = false;
      this._renderTile();
      if (this._popup) {
        this._renderPopup();
        this._loadHistory();
      }
    }

    set hass(h) {
      const old = this._hass;
      this._hass = h;
      if (!this._config) return;
      if (!old || this._changed(old, h)) {
        this._renderTile();
        if (this._popup) {
          this._renderPopup();
          this._renderDetail();
        }
      }
    }

    getCardSize() { return 4; }
    getGridOptions() { return { columns: 6, rows: 4, min_columns: 6, min_rows: 3 }; }

    disconnectedCallback() { this._closePopup(); }

    _ids() {
      const ids = [];
      this._config.server.forEach((s) => { if (s.switch) ids.push(s.switch); if (s.power) ids.push(s.power); });
      if (this._config.light) ids.push(this._config.light);
      return ids;
    }

    _changed(o, n) { return this._ids().some((id) => o.states[id] !== n.states[id]); }

    _st(id) { return id && this._hass ? this._hass.states[id] : undefined; }

    _summary() {
      const srv = this._config.server;
      const on = srv.filter((s) => isOn(this._st(s.switch))).length;
      const total = srv.reduce((sum, s) => {
        const v = watt(this._st(s.power));
        return isNaN(v) ? sum : sum + v;
      }, 0);
      return { on, count: srv.length, total };
    }

    /* ----- Kachel ----- */
    _buildTile() {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `
        <style>${TILE_CSS}</style>
        <ha-card class="tile">
          <div class="top">
            <div class="icon"><ha-icon></ha-icon></div>
            <div class="total"><ha-icon icon="mdi:flash"></ha-icon><span></span></div>
          </div>
          <div class="servers"></div>
          <div class="bottom">
            <div>
              <div class="name"></div>
              <div class="sub"></div>
            </div>
            <button class="light" title="Licht"><ha-icon></ha-icon></button>
          </div>
        </ha-card>`;
      const card = this.shadowRoot.querySelector('ha-card');
      card.addEventListener('click', () => this._openPopup());
      this.shadowRoot.querySelector('.light').addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleLight();
      });
      this._built = true;
    }

    _renderTile() {
      if (!this._config) return;
      if (!this._built) this._buildTile();
      const r = this.shadowRoot;
      const c = this._config;
      const { on, count, total } = this._summary();

      r.querySelector('ha-card').style.background = bgStyle(c);

      const ic = r.querySelector('.icon');
      ic.classList.toggle('on', on > 0);
      ic.querySelector('ha-icon').setAttribute('icon', c.icon);
      r.querySelector('.total span').textContent = fmtW(total);
      r.querySelector('.name').textContent = c.name;
      const sub = r.querySelector('.sub');
      sub.textContent = on > 0 ? `${on} von ${count} an` : 'Alle aus';
      sub.classList.toggle('on', on > 0);

      const box = r.querySelector('.servers');
      box.style.setProperty('--n', Math.max(1, count));
      box.innerHTML = c.server.map((s) => {
        const st = this._st(s.switch);
        const cls = isUnavail(st) ? 'na off' : isOn(st) ? 'on' : 'off';
        return `
          <div class="chip ${cls}" title="${esc(s.name || s.switch || 'Server')}">
            <div class="w">${fmtW(watt(this._st(s.power)))}</div>
            <div class="n">${esc(s.name || s.switch || 'Server')}</div>
          </div>`;
      }).join('');

      const lb = r.querySelector('.light');
      if (c.light) {
        lb.hidden = false;
        lb.classList.toggle('on', isOn(this._st(c.light)));
        lb.querySelector('ha-icon').setAttribute('icon', c.light_icon || 'mdi:lightbulb');
      } else {
        lb.hidden = true;
      }
    }

    _toggleLight() {
      const id = this._config.light;
      if (!id || !this._hass) return;
      const domain = id.split('.')[0];
      this._hass.callService(domain, 'toggle', { entity_id: id });
    }

    /* ----- Pop-up ----- */
    _openPopup() {
      if (this._popup) return;
      const host = document.createElement('div');
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>${POPUP_CSS}</style>
        <div class="backdrop">
          <div class="dlg">
            <div class="head"></div>
            <div class="grid"></div>
          </div>
        </div>
        <div class="dt-layer"></div>
        <div class="cf-layer"></div>`;
      document.body.appendChild(host);
      this._popup = { host, root };

      root.addEventListener('click', (e) => this._popupClick(e));
      this._onKey = (e) => {
        if (e.key !== 'Escape') return;
        if (this._pending != null) this._closeConfirm();
        else if (this._detail) this._closeDetail();
        else this._closePopup();
      };
      document.addEventListener('keydown', this._onKey);

      this._renderPopup();
      this._loadHistory();
      this._timer = setInterval(() => this._loadHistory(), 5 * 60 * 1000);
    }

    _closePopup() {
      if (!this._popup) return;
      clearInterval(this._timer);
      document.removeEventListener('keydown', this._onKey);
      this._popup.host.remove();
      this._popup = null;
      this._pending = null;
      this._detail = null;
    }

    _popupClick(e) {
      const path = e.composedPath();
      const target = path[0];
      const find = (cls) => path.find((n) => n.classList && n.classList.contains(cls));

      if (find('cf-yes')) {
        const s = this._config.server[this._pending];
        if (s) this._call(s.switch, 'turn_off');
        this._closeConfirm();
        return;
      }
      if (find('cf-no') || (target.classList && target.classList.contains('cf-back'))) {
        this._closeConfirm();
        return;
      }
      if (find('cf')) return;

      // Verlaufs-Pop-up
      if (find('dt-close') || (target.classList && target.classList.contains('dt-back'))) {
        this._closeDetail();
        return;
      }
      const rng = find('rng');
      if (rng) { this._openDetail(this._detail.i, +rng.dataset.h); return; }
      if (find('dt-link')) {
        const s = this._config.server[this._detail.i];
        this._closePopup();
        if (s && s.power) fire(this, 'hass-more-info', { entityId: s.power });
        return;
      }
      if (find('dt')) return;

      if (find('close')) { this._closePopup(); return; }
      if (find('lgt')) { this._toggleLight(); return; }

      const tgl = find('tgl');
      if (tgl) {
        if (!tgl.disabled) this._toggleServer(+tgl.dataset.i);
        return;
      }
      const g = find('graph');
      if (g) {
        const s = this._config.server[+g.dataset.i];
        if (s && s.power) this._openDetail(+g.dataset.i, Number(this._config.hours) || 24);
        return;
      }
      if (target.classList && target.classList.contains('backdrop')) this._closePopup();
    }

    _call(id, service) {
      if (!id || !this._hass) return;
      this._hass.callService(id.split('.')[0], service, { entity_id: id });
    }

    _toggleServer(i) {
      const s = this._config.server[i];
      const st = this._st(s?.switch);
      if (!st || isUnavail(st)) return;
      if (isOn(st)) this._openConfirm(i);
      else this._call(s.switch, 'turn_on');
    }

    _openConfirm(i) {
      const s = this._config.server[i];
      this._pending = i;
      const name = esc(s.name || s.switch);
      this._popup.root.querySelector('.cf-layer').innerHTML = `
        <div class="cf-back">
          <div class="cf">
            <div class="cf-ic"><ha-icon icon="mdi:power"></ha-icon></div>
            <div class="cf-t">${name} ausschalten?</div>
            <div class="cf-s">Willst du <b>${name}</b> wirklich ausschalten?<br>Laufende Dienste werden dabei unterbrochen.</div>
            <div class="cf-b">
              <button class="cf-no">Abbrechen</button>
              <button class="cf-yes">Ausschalten</button>
            </div>
          </div>
        </div>`;
    }

    _closeConfirm() {
      this._pending = null;
      if (this._popup) this._popup.root.querySelector('.cf-layer').innerHTML = '';
    }

    _renderPopup() {
      if (!this._popup || !this._hass) return;
      const c = this._config;
      const r = this._popup.root;
      const { on, count, total } = this._summary();
      const hours = Number(c.hours) || 24;

      const lightBtn = c.light
        ? `<button class="hbtn lgt ${isOn(this._st(c.light)) ? 'on' : ''}"><ha-icon icon="${esc(c.light_icon || 'mdi:lightbulb')}"></ha-icon>Licht</button>`
        : '';

      skFarbenAnwenden(this._popup.host, c);

      r.querySelector('.head').innerHTML = `
        <div class="h-ic ${on > 0 ? 'on' : ''}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
        <div class="h-txt">
          <div class="h-name">${esc(c.name)}</div>
          <div class="h-sub">${on} von ${count} an · Gesamt <b>${fmtW(total)}</b></div>
        </div>
        ${lightBtn}
        <button class="hbtn close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;

      const now = Date.now();
      const start = now - hours * 3600e3;

      r.querySelector('.grid').innerHTML = c.server.map((s, i) => {
        const st = this._st(s.switch);
        const pst = this._st(s.power);
        const onState = isOn(st);
        const na = isUnavail(st);
        const cur = watt(pst);

        let chartHtml = '<div class="g-empty">Kein Verbrauchssensor gewählt</div>';
        let mm = '';
        if (s.power) {
          const f = unitFactor(pst);
          const pts = (this._history[s.power] || []).map((p) => ({ t: Math.max(p.t, start), v: p.v * f }));
          if (!isNaN(cur)) pts.push({ t: now, v: cur });
          const ch = buildChart(pts, start, now, `grad${i}`, hours);
          chartHtml = ch.svg;
          if (ch.min != null) mm = `↓ ${fmtW(ch.min)}&nbsp;&nbsp;↑ ${fmtW(ch.max)}`;
        }

        return `
          <div class="srv ${onState ? 'on' : ''}">
            <div class="srv-head">
              <div class="srv-ic"><ha-icon icon="${esc(s.icon || 'mdi:server')}"></ha-icon></div>
              <div class="srv-txt">
                <div class="srv-name">${esc(s.name || s.switch || 'Server')}</div>
                <div class="srv-state">${na ? 'Nicht verfügbar' : onState ? 'Eingeschaltet' : 'Ausgeschaltet'}</div>
              </div>
              <div class="srv-w">${fmtW(cur)}</div>
              <button class="tgl ${onState ? 'on' : ''}" data-i="${i}" ${na ? 'disabled' : ''} title="${onState ? 'Ausschalten' : 'Einschalten'}"><span></span></button>
            </div>
            <div class="graph" data-i="${i}">
              <div class="g-head"><span>Letzte ${hours} Stunden</span><span class="mm">${mm}</span></div>
              ${chartHtml}
              <div class="g-foot"><span class="leg"><i></i>Verbrauch</span><span>Antippen für Details</span></div>
            </div>
          </div>`;
      }).join('');
    }

    /* ----- Verlaufs-Pop-up ----- */
    _openDetail(i, hours) {
      if (!this._popup) return;
      this._detail = { i, hours };
      this._renderDetail();
      const s = this._config.server[i];
      const key = `${s.power}|${hours}`;
      this._dHist = this._dHist || {};
      const cached = this._dHist[key];
      if (!cached || Date.now() - cached.ts > 5 * 60 * 1000) {
        this._fetchHistory([s.power], hours).then((res) => {
          if (!res) return;
          this._dHist[key] = { ts: Date.now(), pts: res[s.power] || [] };
          if (this._detail && this._detail.i === i && this._detail.hours === hours) this._renderDetail();
        });
      }
    }

    _closeDetail() {
      this._detail = null;
      if (this._popup) this._popup.root.querySelector('.dt-layer').innerHTML = '';
    }

    _renderDetail() {
      if (!this._popup || !this._detail || !this._hass) return;
      const { i, hours } = this._detail;
      const s = this._config.server[i];
      if (!s) return this._closeDetail();
      const st = this._st(s.switch);
      const pst = this._st(s.power);
      const cur = watt(pst);
      const name = esc(s.name || s.switch || 'Server');
      const now = Date.now();
      const start = now - hours * 3600e3;

      const cached = (this._dHist || {})[`${s.power}|${hours}`];
      let chartHtml = '<div class="g-empty">Verlauf wird geladen …</div>';
      let mm = '';
      let kwh = '';
      if (cached) {
        const f = unitFactor(pst);
        const pts = cached.pts.map((p) => ({ t: Math.max(p.t, start), v: p.v * f }));
        if (!isNaN(cur)) pts.push({ t: now, v: cur });
        const ch = buildChart(pts, start, now, 'dgrad', hours, { W: 560, H: 240, N: 240 });
        chartHtml = ch.svg;
        if (ch.min != null) {
          mm = `↓ ${fmtW(ch.min)}&nbsp;&nbsp;↑ ${fmtW(ch.max)}`;
          kwh = fmtKWh(energyKWh(pts, start, now));
        }
      }
      const title = hours >= 168 ? 'Letzte 7 Tage' : `Letzte ${hours} Stunden`;
      const ranges = RANGES.some((r) => r.h === hours) ? RANGES : [...RANGES, { h: hours, label: `${hours} Std.` }].sort((a, b) => a.h - b.h);

      this._popup.root.querySelector('.dt-layer').innerHTML = `
        <div class="dt-back">
          <div class="dt">
            <div class="dt-head">
              <div class="dt-ic ${isOn(st) ? 'on' : ''}"><ha-icon icon="${esc(s.icon || 'mdi:server')}"></ha-icon></div>
              <div class="dt-txt">
                <div class="dt-name">${name}</div>
                <div class="dt-sub">Aktuell ${fmtW(cur)} · ${isUnavail(st) ? 'Nicht verfügbar' : isOn(st) ? 'Eingeschaltet' : 'Ausgeschaltet'}</div>
              </div>
              <button class="dt-close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
            </div>
            <div class="dt-box">
              <div class="g-head"><span>${title}</span><span class="mm">${mm}</span></div>
              ${chartHtml}
              <div class="g-foot"><span class="leg"><i></i>${name}</span><b>${kwh}</b></div>
              <div class="rng-row">
                ${ranges.map((r) => `<button class="rng ${r.h === hours ? 'act' : ''}" data-h="${r.h}">${r.label}</button>`).join('')}
              </div>
            </div>
            <button class="dt-link">In Home Assistant öffnen</button>
          </div>
        </div>`;
    }

    async _fetchHistory(ids, hours) {
      if (!this._hass || !ids.length) return null;
      const end = new Date();
      const start = new Date(end.getTime() - hours * 3600e3);
      try {
        const res = await this._hass.callWS({
          type: 'history/history_during_period',
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          entity_ids: ids,
          minimal_response: true,
          no_attributes: true,
          significant_changes_only: false,
        });
        const out = {};
        ids.forEach((id) => {
          out[id] = (res[id] || [])
            .map((e) => {
              let t = e.lu ?? e.lc;
              t = t != null ? t * 1000 : Date.parse(e.last_updated || e.last_changed);
              return { t, v: parseFloat(e.s ?? e.state) };
            })
            .filter((p) => !isNaN(p.t) && !isNaN(p.v));
        });
        return out;
      } catch (err) {
        console.warn('server-karte: Verlauf konnte nicht geladen werden', err);
        return null;
      }
    }

    async _loadHistory() {
      if (!this._hass) return;
      const ids = [...new Set(this._config.server.map((s) => s.power).filter(Boolean))];
      if (!ids.length) return;
      const hours = Number(this._config.hours) || 24;
      const res = await this._fetchHistory(ids, hours);
      if (!res) return;
      Object.assign(this._history, res);
      if (this._popup) this._renderPopup();
    }
  }

  /* ---------- Editor ---------- */
  const mainSchema = () => [
    { name: 'name', selector: { text: {} } },
    { name: 'icon', selector: { icon: {} } },
    { name: 'light', selector: { entity: { domain: ['light', 'switch'] } } },
    { name: 'light_icon', selector: { icon: {} } },
    { name: 'hours', selector: { number: { min: 1, max: 168, mode: 'box', unit_of_measurement: 'h' } } },
  ];
  const SRV_SCHEMA = [
    { name: 'name', selector: { text: {} } },
    { name: 'switch', selector: { entity: { domain: ['switch', 'input_boolean'] } } },
    { name: 'power', selector: { entity: { domain: 'sensor' } } },
    { name: 'icon', selector: { icon: {} } },
  ];
  const LABELS = {
    name: 'Name',
    icon: 'Symbol',
    light: 'Licht (auf der Kachel schaltbar)',
    light_icon: 'Licht-Symbol',
    hours: 'Zeitraum Graph',
    switch: 'Schalter',
    power: 'Verbrauchssensor (W)',
  };

  const EDITOR_CSS = `
    .wrap { display:flex; flex-direction:column; gap:16px; }
    .box { border:1px solid var(--divider-color,#444); border-radius:12px; padding:12px; }
    .bh { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; font-weight:600; }
    .bh .btns { display:flex; gap:4px; }
    button.ib { background:none; border:none; cursor:pointer; color:var(--secondary-text-color); padding:4px; border-radius:50%; }
    button.ib:hover { background:rgba(127,127,127,0.15); }
    button.ib:disabled { opacity:.3; cursor:default; }
    button.add { padding:10px; border-radius:10px; border:1px dashed var(--divider-color,#555); background:none;
      color:var(--primary-color); cursor:pointer; font-size:14px; font-weight:600; }
    h3 { margin:4px 0 0; font-size:15px; }
  `;

  class ServerKarteEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
    }

    setConfig(c) {
      const n = { ...c, server: (c.server || []).map((s) => ({ ...s })) };
      const structural = !this._config || this._config.server.length !== n.server.length;
      this._config = n;
      if (structural || !this._built) this._render();
      else this._sync();
    }

    set hass(h) {
      this._hass = h;
      this.shadowRoot.querySelectorAll('ha-form').forEach((f) => (f.hass = h));
      if (this._farben) this._farben.hass = h;
    }

    _emit() {
      fire(this, 'config-changed', { config: this._config });
    }

    _sync() {
      const main = this.shadowRoot.querySelector('ha-form.main');
      if (main) {
        main.schema = mainSchema(this._config);
        main.data = this._mainData();
      }
      if (this._farben) this._farben.config = this._config;
      this.shadowRoot.querySelectorAll('ha-form.srv').forEach((f) => {
        f.data = this._config.server[+f.dataset.i] || {};
      });
    }

    _mainData() {
      const { server, type, ...rest } = this._config;
      return rest;
    }

    _form(cls, schema, data, onChange) {
      const f = document.createElement('ha-form');
      f.className = cls;
      f.hass = this._hass;
      f.schema = schema;
      f.data = data;
      f.computeLabel = (s) => LABELS[s.name] || s.name;
      f.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        onChange(e.detail.value);
      });
      return f;
    }

    _render() {
      const r = this.shadowRoot;
      r.innerHTML = `<style>${EDITOR_CSS}</style><div class="wrap"></div>`;
      const wrap = r.querySelector('.wrap');

      const mainForm = this._form('main', mainSchema(this._config), this._mainData(), (v) => {
        const neu = { ...this._config, server: this._config.server };
        mainSchema().forEach((s) => { if (v[s.name] === undefined || v[s.name] === '') delete neu[s.name]; else neu[s.name] = v[s.name]; });
        this._config = neu;
        this._emit();
      });
      wrap.appendChild(mainForm);

      /* Farben (einheitlich für alle HasOS-Karten) */
      if (!this._farben) {
        this._farben = document.createElement('hasos-farben-editor');
        this._farben.addEventListener('farben-changed', (e) => {
          this._config = hfUebernehmen(this._config, e.detail.werte, SK_FARBEN_OPT);
          this._emit();
        });
      }
      this._farben.optionen = SK_FARBEN_OPT;
      if (this._hass) this._farben.hass = this._hass;
      this._farben.config = this._config;
      wrap.appendChild(this._farben);

      const h = document.createElement('h3');
      h.textContent = 'Server';
      wrap.appendChild(h);

      this._config.server.forEach((s, i) => {
        const box = document.createElement('div');
        box.className = 'box';
        const last = this._config.server.length - 1;
        box.innerHTML = `
          <div class="bh">
            <span>${esc(s.name || 'Server ' + (i + 1))}</span>
            <span class="btns">
              <button class="ib up" title="Nach oben" ${i === 0 ? 'disabled' : ''}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
              <button class="ib down" title="Nach unten" ${i === last ? 'disabled' : ''}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
              <button class="ib del" title="Entfernen"><ha-icon icon="mdi:delete"></ha-icon></button>
            </span>
          </div>`;
        const form = this._form('srv', SRV_SCHEMA, s, (v) => {
          const server = [...this._config.server];
          server[i] = v;
          this._config = { ...this._config, server };
          box.querySelector('.bh > span').textContent = v.name || 'Server ' + (i + 1);
          this._emit();
        });
        form.dataset.i = i;
        box.appendChild(form);

        const move = (d) => {
          const server = [...this._config.server];
          const [it] = server.splice(i, 1);
          server.splice(i + d, 0, it);
          this._config = { ...this._config, server };
          this._render();
          this._emit();
        };
        box.querySelector('.up').addEventListener('click', () => move(-1));
        box.querySelector('.down').addEventListener('click', () => move(1));
        box.querySelector('.del').addEventListener('click', () => {
          const server = this._config.server.filter((_, k) => k !== i);
          this._config = { ...this._config, server };
          this._render();
          this._emit();
        });
        wrap.appendChild(box);
      });

      const add = document.createElement('button');
      add.className = 'add';
      add.textContent = '+ Server hinzufügen';
      add.addEventListener('click', () => {
        const n = this._config.server.length + 1;
        const server = [...this._config.server, { name: `Server ${String(n).padStart(2, '0')}` }];
        this._config = { ...this._config, server };
        this._render();
        this._emit();
      });
      wrap.appendChild(add);
      this._built = true;
    }
  }

  /* ---------- Registrierung ---------- */
  if (!customElements.get('server-karte')) __hasosDefine('server-karte', ServerKarte);
  if (!customElements.get('server-karte-editor')) __hasosDefine('server-karte-editor', ServerKarteEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.find((c) => c.type === 'server-karte')) {
    window.customCards.push({
      type: 'server-karte',
      name: 'Server-Karte',
      description: 'Server-Übersicht mit Pop-up, Ausschalt-Bestätigung, Verbrauchsgraph und Licht',
      preview: true,
    });
  }

  console.info(`%c SERVER-KARTE %c v${VERSION} `, 'background:#6dbf94;color:#222;font-weight:700', 'background:#333;color:#fff');
})();

  __hasosKarten.push("server-karte 1.5.0");
} catch (e) {
  console.error("HasOS: server-karte konnte nicht geladen werden", e);
}

/* ===== wetter-popup-karte v1.4.0 ===== */
try {
/*
 * Wetter Pop-up Karte – custom:wetter-popup-karte
 * Kachel: große Uhr, Datum, aktuelle Temperatur, animiertes Wettersymbol
 *         passt sich automatisch an, wenn die Karte kleiner gezogen wird
 * Pop-up: Kopfbereich, Stundenverlauf (Temperatur + Regen), nächste Tage, Details
 *         alles anklickbar: Verlaufsgraphen, Stunden-Details, Tages-Details
 * Alles über den visuellen Editor anpassbar.
 */
const WPK_VERSION = '1.4.0';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.0.0';
const HF_BASIS = 'var(--ha-card-background, var(--card-background-color, #1c1c1e))';
const HF_POS = { oben_rechts: '100% 0%', oben_links: '0% 0%', unten_rechts: '100% 100%', unten_links: '0% 100%', oben: '50% 0%', unten: '50% 100%', mitte: '50% 50%' };
const hfZahl = (v, std, min, max) => {
  const n = parseFloat(v);
  return Math.max(min, Math.min(max, isNaN(n) ? std : n));
};
/* Farbe aus [r, g, b], #hex oder rgb()/rgba() – sonst null */
const hfFarbe = (c) => {
  if (Array.isArray(c) && c.length >= 3) return `rgb(${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Number(x) || 0))).join(',')})`;
  if (typeof c === 'string') {
    const s = c.trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s) || /^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
  }
  return null;
};
const hfRgb = (c) => {
  if (Array.isArray(c) && c.length >= 3) return c.slice(0, 3).map((x) => Number(x) || 0);
  const s = String(c || '').trim();
  let m = /^#([0-9a-f]{6})/i.exec(s);
  if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map((x) => parseInt(x + x, 16));
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s);
  if (m) return [m[1], m[2], m[3]].map(Number);
  return null;
};
const hfHex = (c) => {
  const r = hfRgb(c);
  return r ? '#' + r.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : null;
};
const hfHell = (c) => {
  const r = hfRgb(c);
  return !!r && (0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]) / 255 > 0.62;
};
const hfUrl = (u) => String(u || '').trim().replace(/["'()\\<>\s]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
const hfDa = (v) => v !== undefined && v !== null && v !== '';

/* Alte Schlüssel (bg_*, background_*, hintergrund{…}, gradient_*) auf die neuen umrechnen */
const HF_ALT = ['bg_type', 'bg_color', 'bg_image', 'bg_dim', 'bg_popup', 'background_type', 'background_color', 'background_image', 'background_dim',
  'gradient', 'gradient_mode', 'gradient_color', 'gradient_strength', 'gradient_position'];
const hfNorm = (cfg) => {
  const c = { ...(cfg || {}) };
  const art = { color: 'farbe', image: 'bild', standard: 'standard', farbe: 'farbe', bild: 'bild' };
  const von = (typ, farbe, bild, dim) => {
    if (!hfDa(c.kachel_hintergrund) && hfDa(c[typ])) c.kachel_hintergrund = art[c[typ]] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(c[farbe])) c.kachel_farbe = c[farbe];
    if (!hfDa(c.kachel_bild) && hfDa(c[bild])) c.kachel_bild = c[bild];
    if (!hfDa(c.kachel_abdunkeln) && hfDa(c[dim])) c.kachel_abdunkeln = c[dim];
  };
  von('bg_type', 'bg_color', 'bg_image', 'bg_dim');
  von('background_type', 'background_color', 'background_image', 'background_dim');
  if (c.hintergrund && typeof c.hintergrund === 'object') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund) && hfDa(h.art)) c.kachel_hintergrund = art[h.art] || 'standard';
    if (!hfDa(c.kachel_farbe) && hfDa(h.farbe)) c.kachel_farbe = h.farbe;
    if (!hfDa(c.kachel_bild) && hfDa(h.bild)) c.kachel_bild = h.bild;
    if (!hfDa(c.kachel_abdunkeln) && hfDa(h.abdunkeln)) c.kachel_abdunkeln = h.abdunkeln;
  }
  if (!hfDa(c.kachel_hintergrund) && hfDa(c.background_color)) c.kachel_hintergrund = 'farbe';
  if (c.bg_popup === true && !hfDa(c.popup_hintergrund) && ['farbe', 'bild'].includes(c.kachel_hintergrund)) {
    c.popup_hintergrund = c.kachel_hintergrund;
    if (!hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
    if (!hfDa(c.popup_bild)) c.popup_bild = c.kachel_bild;
    if (!hfDa(c.popup_abdunkeln) && hfDa(c.kachel_abdunkeln)) c.popup_abdunkeln = c.kachel_abdunkeln;
  }
  if (typeof c.verlauf !== 'boolean' && typeof c.gradient === 'boolean') c.verlauf = c.gradient;
  if (!hfDa(c.verlauf_modus) && hfDa(c.gradient_mode)) c.verlauf_modus = { status: 'status', akzent: 'standard', eigene: 'eigene' }[c.gradient_mode] || 'standard';
  if (!hfDa(c.verlauf_farbe) && hfDa(c.gradient_color)) c.verlauf_farbe = c.gradient_color;
  if (!hfDa(c.verlauf_staerke) && hfDa(c.gradient_strength)) c.verlauf_staerke = c.gradient_strength;
  if (!hfDa(c.verlauf_position) && hfDa(c.gradient_position)) c.verlauf_position = c.gradient_position;
  return c;
};

/* Akzent: { farbe, text } bei eigener Akzentfarbe, sonst null */
const hfAkzent = (c) => {
  const f = c.akzent === 'farbe' && hfFarbe(c.akzent_farbe);
  return f ? { farbe: f, text: hfHell(c.akzent_farbe) ? '#1c1c1e' : '#fff' } : null;
};
/* Einheitlicher HasOS-Farbverlauf: weicher Schein aus der Ecke (Standard oben rechts) */
const hfGlow = (c, o = {}) => {
  if (c.verlauf === false) return 'none';
  const modus = c.verlauf_modus || o.modus || 'standard';
  let col = null;
  if (modus === 'eigene') col = hfFarbe(c.verlauf_farbe);
  else if (modus === 'status') col = o.status || null;
  if (!col) col = (hfAkzent(c) || {}).farbe || o.akzent || '#f1ede4';
  const st = hfZahl(c.verlauf_staerke, 30, 0, 100);
  const pos = HF_POS[c.verlauf_position] || HF_POS.oben_rechts;
  return `radial-gradient(120% 90% at ${pos}, color-mix(in srgb, ${col} ${Math.round(st * 0.27)}%, transparent), transparent 60%)`;
};
/* Kachel-Hintergrund: { bg, hell, art } – art ist standard, farbe, bild oder eine Karten-eigene Art */
const hfKachel = (c, o = {}) => {
  const art = c.kachel_hintergrund || o.standard || 'standard';
  const glow = hfGlow(c, o);
  const g = glow === 'none' ? '' : glow + ', ';
  if (art === 'farbe' && hfFarbe(c.kachel_farbe)) return { bg: g + hfFarbe(c.kachel_farbe), hell: hfHell(c.kachel_farbe), art, glow };
  if (art === 'bild' && hfDa(c.kachel_bild)) {
    const a = hfZahl(c.kachel_abdunkeln, 40, 0, 95) / 100;
    return { bg: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.kachel_bild)}') center / cover no-repeat`, hell: false, art, glow };
  }
  return { bg: g + HF_BASIS, hell: false, art: art === 'farbe' || art === 'bild' ? 'standard' : art, glow };
};
/* Pop-up-Hintergrund: { farbe, bild, hell } – leer bei Standard */
const hfPopup = (c) => {
  const art = c.popup_hintergrund || 'standard';
  if (art === 'farbe' && hfFarbe(c.popup_farbe)) return { farbe: hfFarbe(c.popup_farbe), hell: hfHell(c.popup_farbe) };
  if (art === 'bild' && hfDa(c.popup_bild)) {
    const a = hfZahl(c.popup_abdunkeln, 55, 0, 95) / 100;
    return { bild: `linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a})), url('${hfUrl(c.popup_bild)}') center / cover no-repeat`, hell: false };
  }
  return {};
};
/* Block-Farbe im Pop-up (mit Deckkraft) oder null */
const hfBlock = (c) => {
  const f = c.block_hintergrund === 'farbe' && hfFarbe(c.block_farbe);
  if (!f) return null;
  const d = hfZahl(c.block_deckkraft, 100, 0, 100);
  return d >= 100 ? f : `color-mix(in srgb, ${f} ${d}%, transparent)`;
};
const hfBlockHell = (c) => c.block_hintergrund === 'farbe' && hfHell(c.block_farbe) && hfZahl(c.block_deckkraft, 100, 0, 100) >= 50;

/* Alle Farbschlüssel mit Standardwerten */
const HF_STANDARD = {
  kachel_hintergrund: 'standard', kachel_farbe: '', kachel_bild: '', kachel_abdunkeln: 40,
  verlauf: true, verlauf_modus: 'standard', verlauf_farbe: '', verlauf_staerke: 30, verlauf_position: 'oben_rechts',
  popup_hintergrund: 'standard', popup_farbe: '', popup_bild: '', popup_abdunkeln: 55,
  block_hintergrund: 'standard', block_farbe: '', block_deckkraft: 100,
  akzent: 'standard', akzent_farbe: '',
};
const HF_FARBFELDER = ['kachel_farbe', 'verlauf_farbe', 'popup_farbe', 'block_farbe', 'akzent_farbe'];

/* Werte aus dem Farben-Editor in eine Konfiguration übernehmen (alte Schlüssel fliegen raus) */
const hfUebernehmen = (cfg, werte, o = {}) => {
  const out = { ...cfg };
  HF_ALT.forEach((k) => delete out[k]);
  if (out.hintergrund && typeof out.hintergrund === 'object') delete out.hintergrund;
  const std = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
  for (const k of Object.keys(HF_STANDARD)) {
    let v = werte[k];
    if (HF_FARBFELDER.includes(k)) v = hfDa(v) ? hfHex(v) || v : '';
    if (!hfDa(v) || v === std[k]) delete out[k];
    else out[k] = v;
  }
  return out;
};
/* Wie hfUebernehmen, ändert aber das übergebene Objekt selbst (für Editoren mit Verweisen darauf) */
const hfUebernehmenIn = (cfg, werte, o = {}) => {
  const neu = hfUebernehmen(cfg, werte, o);
  Object.keys(cfg).forEach((k) => delete cfg[k]);
  Object.assign(cfg, neu);
  return cfg;
};

const HF_LABEL = {
  kachel_hintergrund: 'Hintergrund', kachel_farbe: 'Farbe', kachel_bild: 'Bild (URL, z. B. /local/bild.jpg)', kachel_abdunkeln: 'Bild abdunkeln',
  verlauf: 'Farbverlauf anzeigen', verlauf_modus: 'Farbe des Verlaufs', verlauf_farbe: 'Eigene Verlaufsfarbe', verlauf_staerke: 'Stärke', verlauf_position: 'Position',
  popup_hintergrund: 'Hintergrund', popup_farbe: 'Farbe', popup_bild: 'Bild (URL, z. B. /local/bild.jpg)', popup_abdunkeln: 'Bild abdunkeln',
  block_hintergrund: 'Block-Hintergrund', block_farbe: 'Block-Farbe', block_deckkraft: 'Deckkraft',
  akzent: 'Akzentfarbe', akzent_farbe: 'Akzent-Farbe',
};

/* Einheitlicher Editor-Abschnitt „Farben“ für alle Karten.
 * Eigenschaften: hass, optionen, config. Meldet Änderungen mit dem Ereignis „farben-changed“ (detail.werte). */
class HasosFarbenEditor extends HTMLElement {
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  set optionen(o) { this._o = o || {}; this._render(); }
  set config(c) { this._c = hfNorm(c || {}); this._render(); }

  _schema(d) {
    const o = this._o || {};
    const wahl = (name, opts) => ({ name, selector: { select: { mode: 'dropdown', options: opts.map(([value, label]) => ({ value, label })) } } });
    const farbe = (name) => ({ name, selector: { color_rgb: {} } });
    const prozent = (name, max = 100, step = 5) => ({ name, selector: { number: { min: 0, max, step, mode: 'slider', unit_of_measurement: '%' } } });
    const bild = (name) => ({ name, selector: { text: {} } });
    const teil = (titel, icon, schema) => ({ type: 'expandable', name: '', flatten: true, title: titel, icon, schema });

    const kachel = [wahl('kachel_hintergrund', [['standard', o.standardText || 'Standard (dunkel mit Schein)'], ...(o.kachelExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
    if (d.kachel_hintergrund === 'farbe') kachel.push(farbe('kachel_farbe'));
    if (d.kachel_hintergrund === 'bild') kachel.push(bild('kachel_bild'), prozent('kachel_abdunkeln', 95));

    const verlauf = [{ name: 'verlauf', selector: { boolean: {} } }];
    if (d.verlauf !== false) {
      verlauf.push(wahl('verlauf_modus', [['standard', 'Akzentfarbe'], ...(o.status ? [['status', o.status]] : []), ['eigene', 'Eigene Farbe']]));
      if (d.verlauf_modus === 'eigene') verlauf.push(farbe('verlauf_farbe'));
      verlauf.push(prozent('verlauf_staerke', 100, 1), wahl('verlauf_position', [['oben_rechts', 'Oben rechts'], ['oben_links', 'Oben links'], ['oben', 'Oben'],
        ['mitte', 'Mitte'], ['unten', 'Unten'], ['unten_rechts', 'Unten rechts'], ['unten_links', 'Unten links']]));
    }

    const teile = [teil('Kachel', 'mdi:card-outline', kachel), teil('Farbverlauf', 'mdi:gradient-horizontal', verlauf)];
    if (o.popup !== false) {
      const popup = [wahl('popup_hintergrund', [['standard', 'Standard'], ...(o.popupExtra || []), ['farbe', 'Eigene Farbe'], ['bild', 'Bild']])];
      if (d.popup_hintergrund === 'farbe') popup.push(farbe('popup_farbe'));
      if (d.popup_hintergrund === 'bild') popup.push(bild('popup_bild'), prozent('popup_abdunkeln', 95));
      const block = [wahl('block_hintergrund', [['standard', 'Standard (leicht transparent)'], ['farbe', 'Eigene Farbe']])];
      if (d.block_hintergrund === 'farbe') block.push(farbe('block_farbe'), prozent('block_deckkraft'));
      teile.push(teil('Pop-up', 'mdi:arrow-expand', popup), teil('Blöcke im Pop-up', 'mdi:view-grid-outline', block));
    }
    const akzent = [wahl('akzent', [['standard', `Standard (${o.akzentName || 'Creme'})`], ['farbe', 'Eigene Farbe']])];
    if (d.akzent === 'farbe') akzent.push(farbe('akzent_farbe'));
    teile.push(teil('Akzentfarbe', 'mdi:palette-outline', akzent));
    return [{ type: 'expandable', name: '', flatten: true, title: 'Farben', icon: 'mdi:palette', schema: teile }];
  }

  _daten() {
    const o = this._o || {};
    const d = { ...HF_STANDARD, kachel_hintergrund: o.standard || 'standard', popup_hintergrund: o.popupStandard || 'standard', verlauf_modus: o.modus || 'standard' };
    for (const k of Object.keys(HF_STANDARD)) if (hfDa(this._c[k])) d[k] = this._c[k];
    HF_FARBFELDER.forEach((k) => { if (hfDa(d[k])) { const r = hfRgb(d[k]); if (r) d[k] = r; else delete d[k]; } else delete d[k]; });
    return d;
  }

  _render() {
    if (!this._c || !this._o) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => HF_LABEL[s.name] ?? s.title ?? s.name;
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : undefined);
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const werte = { ...e.detail.value };
        this._c = { ...this._c, ...werte };
        this._render();
        this.dispatchEvent(new CustomEvent('farben-changed', { detail: { werte }, bubbles: false, composed: false }));
      });
      this.appendChild(this._form);
    }
    if (this._hass) this._form.hass = this._hass;
    const d = this._daten();
    this._form.schema = this._schema(d);
    this._form.data = d;
  }
}
if (!customElements.get('hasos-farben-editor')) __hasosDefine('hasos-farben-editor', HasosFarbenEditor);
/* === HASOS-FARBEN ENDE === */
const WPK_TAG = 'wetter-popup-karte';

const WPK_DEFAULTS = {
  entity: '',
  name: '',
  temperatur_sensor: '',
  luftfeuchte_sensor: '',
  wind_sensor: '',
  luftdruck_sensor: '',
  sonnen_entitaet: 'sun.sun',
  zeitformat: '24',
  sekunden: false,
  datum_anzeigen: true,
  kachel_layout: 'standard',
  kachel_infos: true,
  partikel: true,
  animationen: true,
  auto_anpassen: true,
  kachel_hoehe: 180,
  uhr_groesse: 64,
  icon_groesse: 84,
  nachkommastellen: 0,
  popup_breite: 880,
  popup_bereiche: ['kopf', 'stunden', 'tage', 'details'],
  stunden: 24,
  stunden_regen: 'auto',
  tage: 7,
  verlauf_zeitraum: '24',
  details: ['gefuehlt', 'luftfeuchte', 'wind', 'luftdruck', 'uv', 'sichtweite', 'taupunkt', 'sonne'],
};

/* Messwerte, für die es einen Verlauf gibt */
const WPK_METRICS = {
  temperatur: { l: 'Temperatur', i: 'mdi:thermometer', attr: 'temperature', sensor: 'temperatur_sensor', d: 1, temp: true },
  gefuehlt: { l: 'Gefühlte Temperatur', i: 'mdi:thermometer-lines', attr: 'apparent_temperature', d: 1, temp: true },
  taupunkt: { l: 'Taupunkt', i: 'mdi:water-thermometer-outline', attr: 'dew_point', d: 1, temp: true },
  luftfeuchte: { l: 'Luftfeuchte', i: 'mdi:water-percent', attr: 'humidity', sensor: 'luftfeuchte_sensor', u: '%', d: 0 },
  wind: { l: 'Wind', i: 'mdi:weather-windy', attr: 'wind_speed', sensor: 'wind_sensor', ua: 'wind_speed_unit', du: 'km/h', d: 0 },
  boeen: { l: 'Böen', i: 'mdi:weather-windy-variant', attr: 'wind_gust_speed', ua: 'wind_speed_unit', du: 'km/h', d: 0 },
  luftdruck: { l: 'Luftdruck', i: 'mdi:gauge', attr: 'pressure', sensor: 'luftdruck_sensor', ua: 'pressure_unit', du: 'hPa', d: 0 },
  uv: { l: 'UV-Index', i: 'mdi:sun-wireless-outline', attr: 'uv_index', u: '', d: 1 },
  sichtweite: { l: 'Sichtweite', i: 'mdi:eye-outline', attr: 'visibility', ua: 'visibility_unit', du: 'km', d: 0 },
  bewoelkung: { l: 'Bewölkung', i: 'mdi:cloud-percent-outline', attr: 'cloud_coverage', u: '%', d: 0 },
};

/* ---------------------------------------------------------------- Helfer */

const WPK_COND = {
  'clear-night': 'Klar',
  cloudy: 'Bewölkt',
  exceptional: 'Unwetter',
  fog: 'Nebel',
  hail: 'Hagel',
  lightning: 'Gewitter',
  'lightning-rainy': 'Gewitter mit Regen',
  partlycloudy: 'Teilweise bewölkt',
  pouring: 'Starkregen',
  rainy: 'Regen',
  snowy: 'Schnee',
  'snowy-rainy': 'Schneeregen',
  sunny: 'Sonnig',
  windy: 'Windig',
  'windy-variant': 'Windig & bewölkt',
  unavailable: 'Nicht verfügbar',
  unknown: 'Unbekannt',
};
const condLabel = (c) => WPK_COND[c] || (c ? String(c) : '–');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---------- Farben (HASOS-FARBEN) */
const WPK_FARBEN_OPT = {
  kachelExtra: [['transparent', 'Transparent']],
  popupStandard: 'wetter',
  popupExtra: [['wetter', 'Wetterfarbe (je nach Wetter)']],
  akzentName: 'Weiß bzw. Theme',
  akzentHilfe: 'Färbt die aktiven Zeitraum-Knöpfe im Verlauf. Blöcke sind die Kästen im Pop-up.',
};
/* Alte Option „hintergrund“ (dynamisch / karte / farbe / transparent) umrechnen */
function wpkNorm(cfg) {
  const c = hfNorm(cfg);
  if (typeof c.hintergrund === 'string') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund)) c.kachel_hintergrund = h === 'farbe' ? 'farbe' : h === 'transparent' ? 'transparent' : 'standard';
    if (!hfDa(c.popup_hintergrund)) c.popup_hintergrund = h === 'dynamisch' ? 'wetter' : h === 'farbe' ? 'farbe' : 'standard';
    if (h === 'farbe' && !hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
  }
  if (typeof c.gradient === 'boolean' && typeof c.verlauf !== 'boolean') c.verlauf = c.gradient;
  return c;
}
/* Variablen fürs Pop-up: Hintergrund, Blöcke und Akzent */
function wpkPopVars(c) {
  let v = '';
  const p = hfPopup(c);
  if (p.farbe || p.bild) v += `--wpk-popbg:${p.farbe || p.bild};`;
  const b = hfBlock(c);
  if (b) v += `--wpk-blockbg:${b};`;
  const a = hfAkzent(c);
  if (a) v += `--wpk-akzent:${a.farbe};--wpk-akzent-text:${a.text};`;
  return v;
}

const isNum = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));

const fmtNum = (v, d = 0) =>
  isNum(v) ? Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const unitHtml = (u) => (u === '°' ? '°' : u ? ` <small>${esc(u)}</small>` : '');

const rgb = (a) => `rgb(${a.map((v) => Math.round(v)).join(',')})`;
const WPK_TSTOPS = [
  [-15, [130, 150, 255]],
  [-5, [110, 185, 255]],
  [3, [100, 215, 230]],
  [12, [120, 220, 150]],
  [20, [255, 210, 90]],
  [28, [255, 145, 80]],
  [36, [255, 85, 110]],
];
function tempColor(t, isF) {
  t = Number(t);
  if (isNaN(t)) return '#cccccc';
  if (isF) t = ((t - 32) * 5) / 9;
  if (t <= WPK_TSTOPS[0][0]) return rgb(WPK_TSTOPS[0][1]);
  for (let i = 1; i < WPK_TSTOPS.length; i++) {
    const [t1, c1] = WPK_TSTOPS[i];
    if (t <= t1) {
      const [t0, c0] = WPK_TSTOPS[i - 1];
      const k = (t - t0) / (t1 - t0);
      return rgb(c0.map((v, j) => v + (c1[j] - v) * k));
    }
  }
  return rgb(WPK_TSTOPS[WPK_TSTOPS.length - 1][1]);
}

const WPK_BG = {
  sunny: ['#1f63c6', '#4b9ae8'],
  night: ['#0c1631', '#263461'],
  partly: ['#2c62a3', '#6890bf'],
  partlyN: ['#141d38', '#36425f'],
  cloudy: ['#3b4757', '#5f6b7c'],
  cloudyN: ['#1f2631', '#3a4353'],
  rain: ['#24364a', '#44596f'],
  rainN: ['#161f2b', '#2e3c4d'],
  storm: ['#1f1f36', '#4a4263'],
  snow: ['#4b6080', '#93a8c4'],
  snowN: ['#26324a', '#55678a'],
  fog: ['#4a5361', '#7d8695'],
  fogN: ['#262c36', '#4a525f'],
  wind: ['#2b5a78', '#5089a6'],
  windN: ['#16293a', '#2f4f66'],
};
function bgFor(cond, night) {
  let k;
  switch (cond) {
    case 'sunny': k = night ? 'night' : 'sunny'; break;
    case 'clear-night': k = 'night'; break;
    case 'partlycloudy': k = night ? 'partlyN' : 'partly'; break;
    case 'rainy': case 'pouring': k = night ? 'rainN' : 'rain'; break;
    case 'lightning': case 'lightning-rainy': case 'exceptional': k = 'storm'; break;
    case 'snowy': case 'snowy-rainy': case 'hail': k = night ? 'snowN' : 'snow'; break;
    case 'fog': k = night ? 'fogN' : 'fog'; break;
    case 'windy': case 'windy-variant': k = night ? 'windN' : 'wind'; break;
    default: k = night ? 'cloudyN' : 'cloudy';
  }
  const [a, b] = WPK_BG[k];
  return `linear-gradient(160deg, ${a} 0%, ${b} 100%)`;
}

function smoothPath(p) {
  if (!p.length) return '';
  let d = `M ${p[0][0]} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0]} ${p2[1].toFixed(1)}`;
  }
  return d;
}

const WPK_DIR_DE = ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const WPK_DIR_EN = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
function bearingDeg(b) {
  if (isNum(b)) return Number(b);
  if (typeof b === 'string') {
    const u = b.toUpperCase().trim();
    let i = WPK_DIR_EN.indexOf(u);
    if (i < 0) i = WPK_DIR_DE.indexOf(u);
    if (i >= 0) return i * 22.5;
  }
  return null;
}
const bearingText = (deg) => WPK_DIR_DE[Math.round(deg / 22.5) % 16];

function deriveDaily(hourly) {
  const map = new Map();
  for (const f of hourly) {
    const key = dayKey(new Date(f.datetime));
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(f);
  }
  const out = [];
  for (const list of map.values()) {
    const temps = list.map((f) => Number(f.temperature)).filter((v) => !isNaN(v));
    const probs = list.map((f) => f.precipitation_probability).filter(isNum).map(Number);
    const amts = list.map((f) => f.precipitation).filter(isNum).map(Number);
    const winds = list.map((f) => f.wind_speed).filter(isNum).map(Number);
    let mid = list[0];
    let best = 99;
    for (const f of list) {
      const diff = Math.abs(new Date(f.datetime).getHours() - 13);
      if (diff < best) { best = diff; mid = f; }
    }
    out.push({
      datetime: list[0].datetime,
      condition: mid.condition,
      temperature: temps.length ? Math.max(...temps) : null,
      templow: temps.length ? Math.min(...temps) : null,
      precipitation_probability: probs.length ? Math.max(...probs) : null,
      precipitation: amts.length ? amts.reduce((a, b) => a + b, 0) : null,
      wind_speed: winds.length ? Math.max(...winds) : null,
      wind_bearing: mid.wind_bearing,
    });
  }
  return out;
}

/* ------------------------------------------------------ Wettersymbole (SVG) */

const WPK_CLOUD = 'M18 44h28a9 9 0 0 0 1-17.9A13 13 0 0 0 22.3 23A10.5 10.5 0 0 0 18 44z';

function sunSvg(cx, cy, r) {
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
    rays += `<line x1="${(cx + c * (r + 4)).toFixed(1)}" y1="${(cy + s * (r + 4)).toFixed(1)}" x2="${(cx + c * (r + 8.5)).toFixed(1)}" y2="${(cy + s * (r + 8.5)).toFixed(1)}"/>`;
  }
  return `<g class="sun">
    <circle class="glow" cx="${cx}" cy="${cy}" r="${r + 7}" fill="#FFC94A" opacity=".18" style="transform-origin:${cx}px ${cy}px"/>
    <g class="rays" stroke="#FFC94A" stroke-width="3" stroke-linecap="round" style="transform-origin:${cx}px ${cy}px">${rays}</g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFC94A"/>
    <circle cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.3).toFixed(1)}" r="${(r * 0.45).toFixed(1)}" fill="#FFE08A" opacity=".7"/>
  </g>`;
}

function moonSvg(cx, cy, r) {
  const r2 = (r * 1.3).toFixed(1);
  const mx = cx + r * 0.35;
  return `<g class="moon">
    <circle class="glow" cx="${cx}" cy="${cy}" r="${r + 6}" fill="#F4E7B8" opacity=".12" style="transform-origin:${cx}px ${cy}px"/>
    <path d="M${mx} ${cy - r}A${r} ${r} 0 1 0 ${mx} ${cy + r}A${r2} ${r2} 0 0 1 ${mx} ${cy - r}Z" fill="#F4E7B8" transform="rotate(-18 ${cx} ${cy})"/>
  </g>`;
}

const starsSvg = () =>
  [[50, 14, 1.4, 0], [12, 20, 1.1, 0.8], [54, 40, 1.2, 1.6], [16, 48, 1, 2.2]]
    .map(([x, y, r, d]) => `<circle class="star" cx="${x}" cy="${y}" r="${r}" fill="#fff" style="animation-delay:${d}s"/>`)
    .join('');

const cloudSvg = (tx, ty, s, fill, cls) =>
  `<g class="cloud ${cls}"><path d="${WPK_CLOUD}" fill="${fill}" transform="translate(${tx} ${ty}) scale(${s})"/></g>`;

function wIcon(cond, night, anim, cls = '', attrs = '') {
  const CL = '#E8EEF6', CL2 = '#AEBACB', CLD = '#8E9AAD', CLDD = '#6F7A8C';
  const drops = (xs, col = '#5AB4FF') =>
    xs.map((x, i) => `<line class="drop" x1="${x}" y1="43" x2="${x - 3}" y2="51" stroke="${col}" stroke-width="3" stroke-linecap="round" style="animation-delay:${(i * 0.27).toFixed(2)}s"/>`).join('');
  const flakes = (xs, col = '#fff', r = 2.6) =>
    xs.map((x, i) => `<circle class="flake" cx="${x}" cy="${i % 2 ? 52 : 47}" r="${r}" fill="${col}" style="animation-delay:${(i * 0.6).toFixed(1)}s"/>`).join('');
  const bolt = `<polygon class="bolt" points="35,36 27,48 32.5,48 29,60 41,44 35.5,44 39,36" fill="#FFD54A"/>`;
  const wind = `<g class="windl" fill="none" stroke="#DFE8F3" stroke-width="3" stroke-linecap="round">
      <path d="M6 24h30a6 6 0 1 0-6-6"/><path d="M6 34h42a6 6 0 1 1-6 6"/><path d="M6 44h24"/></g>`;
  let g;
  switch (cond) {
    case 'sunny':
      g = night ? moonSvg(30, 32, 14) + starsSvg() : sunSvg(32, 32, 12);
      break;
    case 'clear-night':
      g = moonSvg(30, 32, 14) + starsSvg();
      break;
    case 'partlycloudy':
      g = (night ? moonSvg(22, 22, 10) : sunSvg(22, 22, 9)) + cloudSvg(8, 8, 0.9, CL, 'front');
      break;
    case 'cloudy':
      g = cloudSvg(14, -4, 0.75, CL2, 'back') + cloudSvg(-2, 4, 1, CL, 'front');
      break;
    case 'rainy':
      g = cloudSvg(0, -6, 1, CL, 'front') + drops([22, 32, 42]);
      break;
    case 'pouring':
      g = cloudSvg(0, -6, 1, CLD, 'front') + drops([16, 24, 32, 40, 48]);
      break;
    case 'snowy':
      g = cloudSvg(0, -6, 1, CL, 'front') + flakes([22, 32, 42]);
      break;
    case 'snowy-rainy':
      g = cloudSvg(0, -6, 1, CL, 'front') + drops([24]) + flakes([34, 44]);
      break;
    case 'hail':
      g = cloudSvg(0, -6, 1, CL2, 'front') + flakes([20, 28, 36, 44], '#D6ECFF', 3);
      break;
    case 'lightning':
      g = cloudSvg(0, -6, 1, CLDD, 'front') + bolt;
      break;
    case 'lightning-rainy':
    case 'exceptional':
      g = cloudSvg(0, -6, 1, CLDD, 'front') + drops([18, 48]) + bolt;
      break;
    case 'fog':
      g = cloudSvg(0, -8, 1, CL2, 'front') +
        `<g stroke="#CFD8E3" stroke-width="3" stroke-linecap="round">
          <line class="fogl" x1="12" y1="44" x2="52" y2="44"/>
          <line class="fogl" x1="8" y1="51" x2="44" y2="51" style="animation-delay:-1.3s"/>
          <line class="fogl" x1="18" y1="58" x2="54" y2="58" style="animation-delay:-2.6s"/></g>`;
      break;
    case 'windy':
      g = wind;
      break;
    case 'windy-variant':
      g = cloudSvg(14, -6, 0.7, CL, 'front') + `<g transform="translate(0 12)">${wind}</g>`;
      break;
    default:
      g = cloudSvg(0, 0, 1, CL2, 'front');
  }
  return `<svg class="wi ${anim ? 'anim' : ''} ${cls}" viewBox="0 0 64 64" ${attrs} aria-hidden="true">${g}</svg>`;
}

const WPK_ICON_CSS = `
.wi{width:100%;height:100%;overflow:visible;display:block}
.wi .rays,.wi .glow{transform-box:view-box}
.wi.anim .rays{animation:wpk-spin 22s linear infinite}
.wi.anim .glow{animation:wpk-pulse 4s ease-in-out infinite}
.wi.anim .cloud.front{animation:wpk-float 6s ease-in-out infinite}
.wi.anim .cloud.back{animation:wpk-float 8s ease-in-out infinite reverse}
.wi.anim .drop{animation:wpk-drop 1.1s linear infinite}
.wi.anim .flake{animation:wpk-flake 2.6s linear infinite}
.wi.anim .bolt{animation:wpk-bolt 3.2s ease-in-out infinite}
.wi.anim .fogl{animation:wpk-fog 4s ease-in-out infinite alternate}
.wi.anim .windl{animation:wpk-float 3s ease-in-out infinite}
.wi.anim .star{animation:wpk-tw 3s ease-in-out infinite}
@keyframes wpk-spin{to{transform:rotate(360deg)}}
@keyframes wpk-pulse{0%,100%{transform:scale(1);opacity:.16}50%{transform:scale(1.15);opacity:.3}}
@keyframes wpk-float{0%,100%{transform:translateX(0)}50%{transform:translateX(2.5px)}}
@keyframes wpk-drop{0%{transform:translateY(-5px);opacity:0}25%{opacity:1}100%{transform:translateY(9px);opacity:0}}
@keyframes wpk-flake{0%{transform:translate(0,-5px);opacity:0}25%{opacity:1}55%{transform:translate(2px,2px)}100%{transform:translate(-1px,10px);opacity:0}}
@keyframes wpk-bolt{0%,40%,48%,56%,100%{opacity:1}44%,52%{opacity:.15}}
@keyframes wpk-fog{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes wpk-tw{0%,100%{opacity:1}50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.wi *{animation:none!important}}
`;

/* ------------------------------------------------------ Partikel auf der Kachel */

function particles(cond, night) {
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  let h = '';
  if (['rainy', 'pouring', 'lightning-rainy', 'snowy-rainy', 'exceptional'].includes(cond)) {
    const n = cond === 'pouring' ? 30 : 16;
    for (let i = 0; i < n; i++) {
      h += `<i class="pr" style="left:${(rnd(i) * 110 - 5).toFixed(1)}%;animation-duration:${(0.9 + rnd(i + 50) * 0.7).toFixed(2)}s;animation-delay:-${(rnd(i + 99) * 2).toFixed(2)}s;opacity:${(0.3 + rnd(i + 7) * 0.5).toFixed(2)}"></i>`;
    }
  }
  if (['snowy', 'snowy-rainy', 'hail'].includes(cond)) {
    for (let i = 0; i < 18; i++) {
      const s = (3 + rnd(i + 3) * 4).toFixed(1);
      h += `<i class="ps" style="left:${(rnd(i + 11) * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-duration:${(5 + rnd(i + 21) * 5).toFixed(1)}s;animation-delay:-${(rnd(i + 31) * 8).toFixed(1)}s;opacity:${(0.4 + rnd(i + 41) * 0.5).toFixed(2)}"></i>`;
    }
  }
  if (['lightning', 'lightning-rainy', 'exceptional'].includes(cond)) h += `<i class="pflash"></i>`;
  if ((cond === 'sunny' || cond === 'partlycloudy') && !night) h += `<i class="pglow"></i>`;
  if (night && ['clear-night', 'sunny', 'partlycloudy'].includes(cond)) {
    for (let i = 0; i < 16; i++) {
      h += `<i class="pst" style="left:${(rnd(i + 61) * 100).toFixed(1)}%;top:${(rnd(i + 71) * 75).toFixed(1)}%;animation-delay:-${(rnd(i + 81) * 3).toFixed(1)}s"></i>`;
    }
  }
  return h ? `<div class="particles">${h}</div>` : '';
}

/* ------------------------------------------------------ Styles Kachel */

const WPK_TILE_CSS = `
:host{display:block;height:100%}
ha-card.tile{--s:1;position:relative;overflow:hidden;height:100%;min-height:var(--tile-h);box-sizing:border-box;
  padding:calc(18px * var(--s)) calc(20px * var(--s));
  border-radius:var(--ha-card-border-radius,24px);cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;
  grid-template-rows:1fr auto;grid-template-areas:"clock wx" "chips chips";gap:calc(6px * var(--s)) calc(14px * var(--s));
  transition:transform .2s ease,box-shadow .2s ease;-webkit-tap-highlight-color:transparent;user-select:none;outline:none}
ha-card.tile:active{transform:scale(.985)}
ha-card.tile:focus-visible{box-shadow:0 0 0 2px var(--primary-color)}
.bg-hasos{background:var(--wkbg);color:#fff;border:1px solid rgba(255,255,255,.07)}
.bg-hasos.hell{color:#1c1c1e}
.bg-transparent{background:transparent;box-shadow:none;border:none}
.clockwrap{grid-area:clock;align-self:center;z-index:1;min-width:0}
.time{font-size:calc(var(--clock) * var(--s));font-weight:600;line-height:.95;letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}
.sec{font-size:.42em;font-weight:500;opacity:.7;letter-spacing:0;margin-left:2px}
.ap{font-size:.3em;font-weight:600;opacity:.75;margin-left:6px;letter-spacing:.05em}
.date{margin-top:calc(8px * var(--s));font-size:calc(14px * max(var(--s), .72));font-weight:500;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wx{grid-area:wx;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:1;min-width:0}
.icon{width:calc(var(--icon) * var(--s));height:calc(var(--icon) * var(--s));filter:drop-shadow(0 6px 12px rgba(0,0,0,.2))}
.tempwrap{text-align:center;margin-top:-2px}
.temp{font-size:calc(var(--clock) * .5 * var(--s));font-weight:600;line-height:1;border-radius:10px;padding:2px 6px;transition:background .15s}
.cond{font-size:calc(12.5px * max(var(--s), .75));opacity:.8;margin-top:4px;white-space:nowrap}
.chips{grid-area:chips;display:flex;gap:calc(6px * var(--s));flex-wrap:wrap;z-index:1}
.chip{display:inline-flex;align-items:center;gap:3px;padding:calc(4px * var(--s)) calc(10px * var(--s));border-radius:999px;
  font-size:calc(12.5px * max(var(--s), .8));font-weight:500;background:rgba(255,255,255,.15);
  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);white-space:nowrap;transition:background .15s}
.bg-karte .chip,.bg-transparent .chip{background:var(--secondary-background-color,rgba(127,127,127,.12))}
.chip ha-icon{--mdc-icon-size:calc(16px * max(var(--s), .8));opacity:.85}
[data-act]{cursor:pointer}
@media (hover:hover){
  .chip[data-act]:hover{background:rgba(255,255,255,.28)}
  .temp[data-act]:hover{background:rgba(255,255,255,.14)}
  .bg-karte .chip[data-act]:hover,.bg-transparent .chip[data-act]:hover,.bg-karte .temp[data-act]:hover{background:rgba(127,127,127,.25)}
}
.lay-zentriert,.narrow{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto;align-content:center;
  grid-template-areas:"clock" "wx" "chips";justify-items:center;text-align:center}
.lay-zentriert .wx,.narrow .wx{flex-direction:row;gap:calc(12px * var(--s))}
.lay-zentriert .tempwrap,.narrow .tempwrap{text-align:left}
.lay-zentriert .chips,.narrow .chips{justify-content:center}
.nochips .chips{display:none}
.nodate .date,.nodate .cond{display:none}
.particles{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.pr{position:absolute;top:-30px;width:1.5px;height:16px;border-radius:2px;background:linear-gradient(transparent,rgba(255,255,255,.6));animation:wpk-pfall linear infinite}
.ps{position:absolute;top:-10px;border-radius:50%;background:#fff;animation:wpk-psnow linear infinite}
.pst{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;animation:wpk-tw 3s ease-in-out infinite}
.pglow{position:absolute;right:-50px;top:-70px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.42),transparent 65%);animation:wpk-glow 7s ease-in-out infinite}
.pflash{position:absolute;inset:0;background:rgba(255,255,255,.0);animation:wpk-flash 7s linear infinite}
@keyframes wpk-pfall{from{transform:translate(0,0) rotate(12deg)}to{transform:translate(-40px,460px) rotate(12deg)}}
@keyframes wpk-psnow{0%{transform:translate(0,0)}50%{transform:translate(12px,220px)}100%{transform:translate(-6px,460px)}}
@keyframes wpk-glow{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.12);opacity:1}}
@keyframes wpk-flash{0%,88%,92%,96%,100%{background:rgba(255,255,255,0)}90%,94%{background:rgba(255,255,255,.18)}}
@media (prefers-reduced-motion:reduce){.particles{display:none}}
`;

/* ------------------------------------------------------ Styles Pop-up */

const WPK_POPUP_CSS = `
.ov{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;
  background:rgba(0,0,0,0);transition:background .25s ease,backdrop-filter .25s ease;
  font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,Roboto,'Segoe UI',sans-serif));-webkit-font-smoothing:antialiased}
.ov.show{background:rgba(0,0,0,.5);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ov.hide{background:rgba(0,0,0,0);backdrop-filter:none}
.dlg{position:relative;width:min(var(--pw),100%);max-height:calc(100vh - 32px);overflow:auto;border-radius:28px;padding:22px;box-sizing:border-box;
  opacity:0;transform:translateY(16px) scale(.97);transition:opacity .25s ease,transform .32s cubic-bezier(.2,.9,.3,1.15);
  box-shadow:0 30px 80px rgba(0,0,0,.45);scrollbar-width:thin}
.ov.show .dlg{opacity:1;transform:none}
.ov.hide .dlg{opacity:0;transform:translateY(12px) scale(.98)}
.dyn .dlg,.dyn .sdlg{background:var(--wbg);color:#fff}
.card .dlg,.card .sdlg{background:var(--wpk-popbg,var(--ha-card-background,var(--card-background-color,#1e1e1e)));color:var(--primary-text-color,#fff)}
.x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:none;cursor:pointer;display:grid;place-items:center;
  background:rgba(255,255,255,.15);color:inherit;z-index:2;transition:background .2s}
.x:hover{background:rgba(255,255,255,.25)}
.card .x{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
.grid>section{grid-column:span 2;min-width:0}
.grid>section.half{grid-column:span 1}
.panel{background:var(--wpk-blockbg,rgba(255,255,255,.09));border-radius:20px;padding:14px 16px}
.card .panel{background:var(--wpk-blockbg,var(--secondary-background-color,rgba(127,127,127,.1)))}
.st{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;opacity:.8;margin-bottom:10px}
.st ha-icon{--mdc-icon-size:18px}
.legend{display:flex;gap:14px;margin-left:auto;text-transform:none;letter-spacing:0;font-weight:500}
.lg{display:inline-flex;align-items:center;gap:6px}
.lg i.l{width:16px;height:3px;border-radius:2px;background:linear-gradient(90deg,#64d7e6,#ffd25a,#ff9150)}
.lg i.b{width:8px;height:11px;border-radius:2px;background:#5AB4FF}
[data-act]{cursor:pointer}
.click{border-radius:12px;transition:background .15s,transform .15s}
.click:active{transform:scale(.98)}
@media (hover:hover){
  .click:hover{background:rgba(255,255,255,.1)}
  .card .click:hover{background:rgba(127,127,127,.15)}
  .dt[data-act]:hover,.ft[data-act]:hover{background:rgba(255,255,255,.16)}
  .card .dt[data-act]:hover{background:rgba(127,127,127,.18)}
}
/* Kopf */
.head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:18px;padding:4px 56px 4px 2px}
.hicon{width:120px;height:120px;filter:drop-shadow(0 10px 20px rgba(0,0,0,.25));padding:4px}
.hloc{display:flex;align-items:center;gap:4px;font-size:14px;opacity:.8}
.hloc ha-icon{--mdc-icon-size:16px}
.htemp{display:inline-block;font-size:72px;font-weight:300;line-height:1;letter-spacing:-.03em;padding:0 8px;margin-left:-8px}
.hcond{font-size:18px;font-weight:500;margin-top:2px}
.hsub{font-size:14px;opacity:.85;margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.hsub>span{padding:2px 6px;margin-left:-6px}
.hl{display:inline-flex;align-items:center}
.hl ha-icon{--mdc-icon-size:18px}
.hclock{text-align:right}
.pclock{font-size:42px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1}
.pclock small{font-size:.4em;margin-left:4px;opacity:.75}
.pdate{font-size:13px;opacity:.75;margin-top:4px}
/* Stunden */
.hours{overflow-x:auto;overflow-y:hidden;margin:0 -6px;padding:0 6px 4px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
.hours.drag{cursor:grabbing}
.hsvg{display:block;color:inherit}
.hsvg text{fill:currentColor;font-family:inherit;pointer-events:none}
.tl{font-size:12px;text-anchor:middle;opacity:.7}
.tl.b{font-weight:700;opacity:1}
.tt{font-size:13px;font-weight:600;text-anchor:middle}
.rl{font-size:11px;text-anchor:middle;font-weight:600}
.hsvg text.rl{fill:#7cc4ff}
.card .hsvg text.rl{fill:#3a9bea}
.rl.z{opacity:.35}
.bt{fill:currentColor;opacity:.08}
.bf{fill:#5AB4FF}
.sep{stroke:currentColor;opacity:.22;stroke-dasharray:3 4}
.dot{stroke:rgba(0,0,0,.3);stroke-width:1}
.hit{fill:currentColor;fill-opacity:0;cursor:pointer;transition:fill-opacity .15s}
@media (hover:hover){.hit:hover{fill-opacity:.07}}
/* Tage */
.day{display:grid;grid-template-columns:64px 34px 54px 34px minmax(40px,1fr) 34px;align-items:center;gap:8px;padding:7px 8px;margin:0 -8px;
  border-top:1px solid rgba(255,255,255,.09)}
.card .day{border-top-color:var(--divider-color,rgba(127,127,127,.2))}
.day:first-of-type{border-top-color:transparent}
.dn{font-weight:600;font-size:15px;line-height:1.15}
.dd{display:block;font-size:11px;font-weight:500;opacity:.55}
.di{width:32px;height:32px}
.dp{font-size:12.5px;color:#7cc4ff;display:flex;align-items:center;gap:1px;font-weight:600;white-space:nowrap}
.card .dp{color:#3a9bea}
.dp.z{opacity:.35}
.dp ha-icon{--mdc-icon-size:14px}
.dl{text-align:right;opacity:.65;font-variant-numeric:tabular-nums}
.dh{font-weight:600;font-variant-numeric:tabular-nums}
.bar{position:relative;height:6px;border-radius:3px;background:rgba(255,255,255,.13)}
.card .bar{background:rgba(127,127,127,.22)}
.bar .fill{position:absolute;top:0;bottom:0;border-radius:3px}
.bar .now{position:absolute;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
/* Details */
.dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}
.dt{background:rgba(255,255,255,.08);border-radius:16px;padding:12px 14px;min-height:96px;display:flex;flex-direction:column;gap:4px;box-sizing:border-box;min-width:0;
  transition:background .15s,transform .15s}
.dt[data-act]:active{transform:scale(.97)}
.card .dt{background:var(--ha-card-background,var(--card-background-color,rgba(127,127,127,.08)))}
.dt.wide{grid-column:span 2}
.dtl{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;opacity:.7}
.dtl ha-icon{--mdc-icon-size:16px}
.dtl .chev{margin-left:auto;opacity:.6;--mdc-icon-size:16px}
.dtv{font-size:26px;font-weight:600;line-height:1.1;white-space:nowrap}
.dtv small{font-size:13px;font-weight:500;opacity:.75}
.dts{font-size:12.5px;opacity:.75;margin-top:auto}
.mini{height:5px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden;margin-top:4px}
.card .mini{background:rgba(127,127,127,.22)}
.mini i{display:block;height:100%;border-radius:3px;background:#5AB4FF}
.uvb{position:relative;height:5px;border-radius:3px;background:linear-gradient(90deg,#3ecf6e,#f5d547,#f59a3a,#e8443a,#a35ce0);margin-top:4px}
.uvb i{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.3)}
.wrow{display:flex;align-items:center;gap:10px}
.comp{width:46px;height:46px;flex:none}
.sunarc{width:100%;height:58px;display:block}
.srow{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:600;gap:6px}
.srow span{display:inline-flex;align-items:center}
.srow .mid{font-weight:500;opacity:.65;font-size:12px;text-align:center}
.srow ha-icon{--mdc-icon-size:16px;margin-right:3px;opacity:.85}
.empty{opacity:.6;font-size:14px;padding:10px 0}
/* Unter-Pop-up (Verlauf, Stunde, Tag) */
.subov{position:fixed;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;
  background:rgba(0,0,0,0);transition:background .2s ease}
.subov.show{background:rgba(0,0,0,.38)}
.sdlg{position:relative;width:min(640px,100%);max-height:calc(100vh - 48px);overflow:auto;border-radius:24px;padding:18px;box-sizing:border-box;
  opacity:0;transform:translateY(10px) scale(.96);transition:opacity .2s ease,transform .26s cubic-bezier(.2,.9,.3,1.15);
  box-shadow:0 24px 60px rgba(0,0,0,.5);scrollbar-width:thin}
.subov.show .sdlg{opacity:1;transform:none}
.sh{display:flex;align-items:center;gap:8px;margin-bottom:14px}
.stitle{font-size:16px;font-weight:600;flex:1;display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stitle ha-icon{--mdc-icon-size:20px;opacity:.85}
.ib{width:36px;height:36px;border-radius:50%;border:none;background:rgba(255,255,255,.14);color:inherit;display:grid;place-items:center;cursor:pointer;flex:none;transition:background .15s}
.ib:hover{background:rgba(255,255,255,.24)}
.ib[disabled]{opacity:.3;cursor:default}
.card .ib{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.big{display:flex;align-items:center;gap:14px;margin-bottom:14px;flex-wrap:wrap}
.bi{width:72px;height:72px;flex:none}
.bv{font-size:44px;font-weight:300;line-height:1}
.bv small{font-size:16px;font-weight:500;opacity:.75}
.bs{font-size:14px;opacity:.8;margin-top:2px}
.ranges{display:flex;gap:6px;margin-left:auto}
.rb{border:none;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;background:rgba(255,255,255,.12);color:inherit}
.rb.on{background:var(--wpk-akzent,#fff);color:var(--wpk-akzent-text,#1d2533)}
.card .rb{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.card .rb.on{background:var(--wpk-akzent,var(--primary-color));color:var(--wpk-akzent-text,var(--text-primary-color,#fff))}
.hg{position:relative;min-height:200px}
.hg svg{display:block;touch-action:pan-y}
.hg text{fill:currentColor;font-size:11px;opacity:.6;font-family:inherit}
.hg .grd{stroke:currentColor;stroke-opacity:.1}
.tip{position:absolute;top:0;pointer-events:none;padding:4px 8px;border-radius:8px;background:rgba(0,0,0,.65);color:#fff;font-size:12px;font-weight:600;
  white-space:nowrap;transform:translateX(-50%);display:none}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.stat{background:rgba(255,255,255,.08);border-radius:14px;padding:8px 12px}
.card .stat,.card .ft{background:var(--secondary-background-color,rgba(127,127,127,.1))}
.stat span{display:block;font-size:11px;opacity:.65;text-transform:uppercase;letter-spacing:.05em;font-weight:600}
.stat b{font-size:17px}
.morebtn{margin-top:14px;width:100%;border:none;border-radius:14px;padding:10px;font:inherit;font-weight:600;cursor:pointer;background:rgba(255,255,255,.12);
  color:inherit;display:flex;align-items:center;justify-content:center;gap:6px}
.card .morebtn{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.morebtn ha-icon{--mdc-icon-size:18px}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-bottom:14px}
.ft{background:rgba(255,255,255,.08);border-radius:14px;padding:10px 12px;transition:background .15s}
.ftv{font-size:20px;font-weight:600;margin-top:2px;white-space:nowrap}
.ftv small{font-size:12px;font-weight:500;opacity:.75}
@media (max-width:700px){
  .ov{padding:0;align-items:flex-end}
  .dlg{width:100%;max-height:94vh;border-radius:26px 26px 0 0;padding:18px 14px calc(18px + env(safe-area-inset-bottom));transform:translateY(40px)}
  .ov.show .dlg{transform:none}
  .grid{grid-template-columns:minmax(0,1fr)}
  .grid>section,.grid>section.half{grid-column:span 1}
  .head{grid-template-columns:auto minmax(0,1fr);padding-right:46px;gap:12px}
  .hclock{display:none}
  .hicon{width:88px;height:88px}
  .htemp{font-size:56px}
  .day{grid-template-columns:54px 30px 50px 30px minmax(30px,1fr) 30px;gap:6px}
  .dgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .subov{padding:0;align-items:flex-end}
  .sdlg{width:100%;max-height:90vh;border-radius:24px 24px 0 0;padding:16px 14px calc(16px + env(safe-area-inset-bottom))}
  .ranges{margin-left:0;width:100%}
}
`;

/* ------------------------------------------------------ Pop-up */

class WetterPopup {
  constructor(card) {
    this.card = card;
    this.isOpen = false;
    this._stack = [];
    this._hcache = {};
  }

  open(act) {
    if (!this.isOpen) {
      this.isOpen = true;
      this._stack = [];
      this.host = document.createElement('div');
      this.host.className = 'wetter-popup-karte-host';
      this.root = this.host.attachShadow({ mode: 'open' });
      document.body.appendChild(this.host);
      this.root.addEventListener('click', (e) => this._onClick(e));
      this._key = (e) => {
        if (e.key !== 'Escape') return;
        if (this._stack.length) this._closeSub();
        else this.close();
      };
      window.addEventListener('keydown', this._key);
      this.render();
      requestAnimationFrame(() => requestAnimationFrame(() => this.root.querySelector('.ov')?.classList.add('show')));
    }
    if (act) this._act(act, false);
  }

  close(immediate) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._stack = [];
    window.removeEventListener('keydown', this._key);
    const host = this.host;
    const ov = this.root?.querySelector('.ov');
    if (immediate || !ov) { host.remove(); return; }
    ov.classList.remove('show');
    ov.classList.add('hide');
    setTimeout(() => host.remove(), 280);
  }

  updateClock() {
    const el = this.root?.querySelector('.pclock');
    if (!el) return;
    const t = this.card._fmtTime(new Date(), false);
    el.innerHTML = `${t.hm}${t.ap ? `<small>${t.ap}</small>` : ''}`;
    const d = this.root.querySelector('.pdate');
    if (d) d.textContent = this.card._fmtDate(new Date());
  }

  /* --- Klicks (alles läuft über data-act) */
  _onClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.classList?.contains('ov')) { this.close(); return; }
    if (t.classList?.contains('subov')) { this._closeSub(); return; }
    if (t.closest('.x')) { this.close(); return; }
    if (t.closest('.sx')) { this._closeSub(); return; }
    if (t.closest('[data-back]')) { this._stack.pop(); this._renderSub(false); return; }
    const nav = t.closest('[data-nav]');
    if (nav) { if (!nav.disabled) this._nav(Number(nav.dataset.nav)); return; }
    const rng = t.closest('[data-range]');
    if (rng) {
      const top = this._stack[this._stack.length - 1];
      if (top) { top.range = Number(rng.dataset.range); this._renderSub(false); }
      return;
    }
    const a = t.closest('[data-act]');
    if (!a) return;
    if (a.closest('.hours') && this._dragged) return;
    this._act(a.dataset.act, !!a.closest('.subov'));
  }

  _act(act, fromSub) {
    const i = act.indexOf(':');
    const type = i < 0 ? act : act.slice(0, i);
    const arg = i < 0 ? '' : act.slice(i + 1);
    const c = this.card._config;
    let entry = null;
    if (type === 'hist' && WPK_METRICS[arg]) entry = { type: 'hist', metric: arg, range: Number(c.verlauf_zeitraum) || 24 };
    else if (type === 'hour') entry = { type: 'hour', t: Number(arg) };
    else if (type === 'day') entry = { type: 'day', key: arg === 'today' ? dayKey(new Date()) : arg };
    else if (type === 'more' && arg) {
      this.close();
      this.card.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: arg }, bubbles: true, composed: true }));
      return;
    }
    if (!entry) return;
    const fresh = !this._stack.length;
    if (fromSub) this._stack.push(entry);
    else this._stack = [entry];
    this._renderSub(fresh);
  }

  _closeSub() {
    this._stack = [];
    this._renderSub(false);
  }

  _nav(dir) {
    const top = this._stack[this._stack.length - 1];
    if (!top) return;
    if (top.type === 'hour') {
      const list = this.card._hourly();
      const idx = list.findIndex((f) => new Date(f.datetime).getTime() === top.t);
      const n = list[idx + dir];
      if (n) top.t = new Date(n.datetime).getTime();
    } else if (top.type === 'day') {
      const days = this.card._daily();
      const idx = days.findIndex((d) => dayKey(new Date(d.datetime)) === top.key);
      const n = days[idx + dir];
      if (n) top.key = dayKey(new Date(n.datetime));
    }
    this._renderSub(false);
  }

  /* --- Hauptansicht */
  render() {
    if (!this.isOpen || !this.root) return;
    const card = this.card, c = card._config;
    const { cond } = card._cur();
    const night = cond === 'clear-night' || card._isNight();
    const dyn = (c.popup_hintergrund || 'wetter') === 'wetter';
    const oldHours = this.root.querySelector('.dlg .hours');
    const keepH = oldHours ? oldHours.scrollLeft : 0;
    const oldDlg = this.root.querySelector('.dlg');
    const keepD = oldDlg ? oldDlg.scrollTop : 0;
    const wasShown = this.root.querySelector('.ov')?.classList.contains('show');

    const order = Array.isArray(c.popup_bereiche) && c.popup_bereiche.length ? c.popup_bereiche : WPK_DEFAULTS.popup_bereiche;
    const half = new Set();
    for (let i = 0; i < order.length - 1; i++) {
      const p = [order[i], order[i + 1]];
      if (p.includes('tage') && p.includes('details')) { half.add('tage'); half.add('details'); }
    }
    const html = order.map((k) => (typeof this['_sec_' + k] === 'function' ? this['_sec_' + k](half.has(k)) : '')).join('');

    this.root.innerHTML = `<style>${WPK_ICON_CSS}${WPK_POPUP_CSS}</style>
      <div class="ov ${dyn ? 'dyn' : 'card'} ${wasShown ? 'show' : ''}" style="--pw:${Number(c.popup_breite) || 880}px;${dyn ? `--wbg:${bgFor(cond, night)};` : ''}${wpkPopVars(c)}">
        <div class="dlg" role="dialog" aria-modal="true" aria-label="Wetter">
          <button class="x" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          <div class="grid">${html}</div>
        </div>
      </div>`;

    this.root.querySelector('.dlg').scrollTop = keepD;
    const hours = this.root.querySelector('.dlg .hours');
    if (hours) hours.scrollLeft = keepH;
    this._bindHours(this.root.querySelector('.dlg'));
    if (this._stack.length) this._renderSub(false);
  }

  _bindHours(scope) {
    if (!scope) return;
    scope.querySelectorAll('.hours').forEach((hours) => {
      hours.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && hours.scrollWidth > hours.clientWidth) {
          hours.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });
      let drag = null;
      hours.addEventListener('pointerdown', (e) => {
        this._dragged = false;
        if (e.pointerType !== 'mouse') return;
        drag = { x: e.clientX, s: hours.scrollLeft };
      });
      hours.addEventListener('pointermove', (e) => {
        if (!drag || !(e.buttons & 1)) return;
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 5) { this._dragged = true; hours.classList.add('drag'); }
        if (this._dragged) hours.scrollLeft = drag.s - dx;
      });
      const end = () => { drag = null; hours.classList.remove('drag'); };
      hours.addEventListener('pointerup', end);
      hours.addEventListener('pointerleave', end);
      hours.addEventListener('pointercancel', end);
    });
  }

  /* --- Kopfbereich */
  _sec_kopf() {
    const card = this.card, c = card._config;
    const { cond, temp } = card._cur();
    const night = cond === 'clear-night' || card._isNight();
    const today = card._todayForecast();
    const name = c.name || card._st?.attributes?.friendly_name || 'Wetter';
    const feel = card._val('gefuehlt');
    const sub = [];
    if (feel !== null) sub.push(`<span class="click" data-act="hist:gefuehlt">Gefühlt ${fmtNum(feel, 0)}°</span>`);
    if (today && isNum(today.temperature)) {
      sub.push(`<span class="hl click" data-act="day:today"><ha-icon icon="mdi:arrow-up-thin"></ha-icon>${fmtNum(today.temperature, 0)}°${isNum(today.templow) ? `&nbsp;<ha-icon icon="mdi:arrow-down-thin"></ha-icon>${fmtNum(today.templow, 0)}°` : ''}</span>`);
    }
    const t = card._fmtTime(new Date(), false);
    return `<section class="head">
      <div class="hicon click" data-act="day:today" title="Heute im Detail">${wIcon(cond, night, c.animationen)}</div>
      <div class="hmain">
        <div class="hloc"><ha-icon icon="mdi:map-marker-outline"></ha-icon>${esc(name)}</div>
        <div class="htemp click" data-act="hist:temperatur" title="Temperaturverlauf">${isNum(temp) ? fmtNum(temp, c.nachkommastellen) + '°' : '–'}</div>
        <div class="hcond">${condLabel(cond)}</div>
        <div class="hsub">${sub.join('')}</div>
      </div>
      <div class="hclock"><div class="pclock">${t.hm}${t.ap ? `<small>${t.ap}</small>` : ''}</div><div class="pdate">${card._fmtDate(new Date())}</div></div>
    </section>`;
  }

  /* --- Stündlich */
  _useProb(list) {
    const c = this.card._config;
    const hasProb = list.some((f) => isNum(f.precipitation_probability));
    return c.stunden_regen === 'wahrscheinlichkeit' || (c.stunden_regen !== 'menge' && hasProb);
  }

  _sec_stunden() {
    const card = this.card, c = card._config;
    const now = Date.now();
    const list = card._hourly().filter((f) => new Date(f.datetime).getTime() > now - 3600e3).slice(0, Math.max(1, Number(c.stunden) || 24));
    const useProb = this._useProb(list);
    const unit = card._st?.attributes?.precipitation_unit || 'mm';
    return `<section class="panel">
      <div class="st"><ha-icon icon="mdi:clock-outline"></ha-icon>Stündlich
        <span class="legend"><span class="lg"><i class="l"></i>Temperatur</span><span class="lg"><i class="b"></i>${useProb ? 'Regenwahrscheinlichkeit' : `Niederschlag (${esc(unit)})`}</span></span>
      </div>
      ${this._hourlySvg(list, useProb)}
    </section>`;
  }

  _hourlySvg(list, useProb) {
    const card = this.card;
    const n = list.length;
    if (!n) return `<div class="empty">Keine Stundenvorhersage verfügbar.</div>`;
    const isF = card._cur().isF;
    const W = 60, H = 214, padX = W / 2, width = n * W;
    const temps = list.map((f) => Number(f.temperature));
    const valid = temps.filter((v) => !isNaN(v));
    let tmin = valid.length ? Math.min(...valid) : 0, tmax = valid.length ? Math.max(...valid) : 1;
    if (tmax - tmin < 4) { const m = (tmax + tmin) / 2; tmin = m - 2; tmax = m + 2; }
    const yT = 86, yB = 136;
    const yOf = (t) => (isNaN(t) ? (yT + yB) / 2 : yB - ((t - tmin) / (tmax - tmin)) * (yB - yT));
    const pts = list.map((f, i) => [padX + i * W, yOf(temps[i])]);
    const maxAmt = Math.max(1, ...list.map((f) => Number(f.precipitation) || 0));
    const barBase = 188, barMax = 34;
    const gid = 'wpk' + Math.random().toString(36).slice(2, 8);
    const stops = list.map((f, i) => `<stop offset="${n > 1 ? ((i / (n - 1)) * 100).toFixed(2) : 0}%" stop-color="${tempColor(temps[i], isF)}"/>`).join('');

    let s = `<defs>
      <linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${padX}" y1="0" x2="${padX + Math.max(1, n - 1) * W}" y2="0">${stops}</linearGradient>
      <linearGradient id="${gid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="currentColor" stop-opacity=".16"/><stop offset="100%" stop-color="currentColor" stop-opacity="0"/></linearGradient>
    </defs>`;

    list.forEach((f, i) => {
      if (i > 0 && new Date(f.datetime).getHours() === 0) {
        const x = padX + i * W - W / 2;
        s += `<line class="sep" x1="${x}" y1="24" x2="${x}" y2="${H - 4}"/>`;
      }
    });

    const path = smoothPath(pts);
    if (n > 1) {
      s += `<path d="${path} L ${pts[n - 1][0]} ${barBase - barMax - 6} L ${pts[0][0]} ${barBase - barMax - 6} Z" fill="url(#${gid}a)"/>`;
      s += `<path d="${path}" fill="none" stroke="url(#${gid})" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    let hits = '';
    list.forEach((f, i) => {
      const x = padX + i * W;
      const [px, py] = pts[i];
      const d = new Date(f.datetime);
      const isNow = i === 0 && d.getTime() <= Date.now();
      const midnight = d.getHours() === 0;
      const label = isNow ? 'Jetzt' : midnight ? d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '') : card._hourLabel(d);
      s += `<text class="tl ${isNow || midnight ? 'b' : ''}" x="${x}" y="16">${label}</text>`;
      s += wIcon(f.condition, card._hourNight(f), false, '', `x="${x - 15}" y="24" width="30" height="30"`);
      if (!isNaN(temps[i])) {
        s += `<circle class="dot" cx="${px}" cy="${py.toFixed(1)}" r="3.5" fill="${tempColor(temps[i], isF)}"/>`;
        s += `<text class="tt" x="${px}" y="${(py - 10).toFixed(1)}">${fmtNum(temps[i], 0)}°</text>`;
      }
      let v, frac, txt;
      if (useProb) {
        v = Number(f.precipitation_probability) || 0;
        frac = Math.min(1, v / 100);
        txt = `${Math.round(v)}%`;
      } else {
        v = Number(f.precipitation) || 0;
        frac = Math.min(1, v / maxAmt);
        txt = v > 0 ? fmtNum(v, v < 10 ? 1 : 0) : '0';
      }
      const bh = Math.max(2, frac * barMax);
      s += `<rect class="bt" x="${x - 9}" y="${barBase - barMax}" width="18" height="${barMax}" rx="5"/>`;
      s += `<rect class="bf" x="${x - 9}" y="${(barBase - bh).toFixed(1)}" width="18" height="${bh.toFixed(1)}" rx="5" style="opacity:${(0.35 + frac * 0.65).toFixed(2)}"/>`;
      s += `<text class="rl ${v > 0 ? '' : 'z'}" x="${x}" y="${barBase + 16}">${txt}</text>`;
      hits += `<rect class="hit" data-act="hour:${d.getTime()}" x="${x - W / 2 + 2}" y="2" width="${W - 4}" height="${H - 4}" rx="12"><title>Details für ${esc(label)}</title></rect>`;
    });

    return `<div class="hours"><svg class="hsvg" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${s}${hits}</svg></div>`;
  }

  /* --- Nächste Tage */
  _sec_tage(half) {
    const card = this.card, c = card._config;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const days = card._daily().filter((d) => new Date(d.datetime) >= start || sameDay(new Date(d.datetime), start)).slice(0, Math.max(1, Number(c.tage) || 7));
    return `<section class="panel ${half ? 'half' : ''}">
      <div class="st"><ha-icon icon="mdi:calendar-week"></ha-icon>Nächste Tage</div>
      ${this._daysHtml(days)}
    </section>`;
  }

  _dayName(dt, long) {
    const today = new Date();
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    if (sameDay(dt, today)) return 'Heute';
    if (sameDay(dt, tomorrow)) return 'Morgen';
    return dt.toLocaleDateString('de-DE', { weekday: long ? 'long' : 'short' }).replace('.', '');
  }

  _daysHtml(days) {
    if (!days.length) return `<div class="empty">Keine Tagesvorhersage verfügbar.</div>`;
    const card = this.card;
    const { temp: curT, isF } = card._cur();
    const lows = days.map((d) => Number(isNum(d.templow) ? d.templow : d.temperature)).filter((v) => !isNaN(v));
    const highs = days.map((d) => Number(d.temperature)).filter((v) => !isNaN(v));
    if (!lows.length || !highs.length) return `<div class="empty">Keine Temperaturen in der Vorhersage.</div>`;
    const lo = Math.min(...lows), hi = Math.max(...highs), span = Math.max(1, hi - lo);
    const today = new Date();
    return days.map((d) => {
      const dt = new Date(d.datetime);
      const isToday = sameDay(dt, today);
      const th = Number(d.temperature);
      const tl = Number(isNum(d.templow) ? d.templow : d.temperature);
      const w = Math.max(4, ((th - tl) / span) * 100);
      const left = Math.min(100 - w, Math.max(0, ((tl - lo) / span) * 100));
      const p = d.precipitation_probability, amt = d.precipitation;
      let rain = '', rz = true;
      if (isNum(p)) { rain = `<ha-icon icon="mdi:water"></ha-icon>${Math.round(p)}%`; rz = Number(p) <= 0; }
      else if (isNum(amt)) { rain = `${fmtNum(amt, 1)} mm`; rz = Number(amt) <= 0; }
      const dot = isToday && isNum(curT) ? `<i class="now" style="left:${Math.min(100, Math.max(0, ((curT - lo) / span) * 100)).toFixed(1)}%"></i>` : '';
      return `<div class="day click" data-act="day:${dayKey(dt)}" title="Details anzeigen">
        <div class="dn">${this._dayName(dt, false)}<span class="dd">${dt.getDate()}.${dt.getMonth() + 1}.</span></div>
        <div class="di">${wIcon(d.condition, false, false)}</div>
        <div class="dp ${rz ? 'z' : ''}">${rain}</div>
        <div class="dl">${fmtNum(tl, 0)}°</div>
        <div class="bar"><i class="fill" style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%;background:linear-gradient(90deg,${tempColor(tl, isF)},${tempColor(th, isF)})"></i>${dot}</div>
        <div class="dh">${fmtNum(th, 0)}°</div>
      </div>`;
    }).join('');
  }

  /* --- Details */
  _sec_details(half) {
    const card = this.card, c = card._config;
    const { temp, a } = card._cur();
    const today = card._todayForecast();
    const list = Array.isArray(c.details) ? c.details : WPK_DEFAULTS.details;
    const chev = `<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>`;
    const tile = (act, icon, label, value, sub = '', extra = '', cls = '') =>
      `<div class="dt ${cls}" data-act="${act}"><div class="dtl"><ha-icon icon="${icon}"></ha-icon>${label}${chev}</div><div class="dtv">${value}</div>${extra}${sub ? `<div class="dts">${sub}</div>` : ''}</div>`;
    const V = (k) => card._val(k);
    const U = (k) => unitHtml(card._unit(k));

    const build = {
      gefuehlt: () => {
        const v = V('gefuehlt');
        if (v === null) return '';
        const diff = v - Number(temp);
        let sub = 'Ähnlich wie gemessen';
        if (!isNaN(diff) && diff >= 1) sub = 'Wärmer als gemessen';
        if (!isNaN(diff) && diff <= -1) sub = (V('wind') || 0) >= 15 ? 'Kälter durch Wind' : 'Kälter als gemessen';
        return tile('hist:gefuehlt', 'mdi:thermometer-lines', 'Gefühlt', `${fmtNum(v, 0)}°`, sub);
      },
      luftfeuchte: () => {
        const v = V('luftfeuchte');
        if (v === null) return '';
        const dp = V('taupunkt');
        return tile('hist:luftfeuchte', 'mdi:water-percent', 'Luftfeuchte', `${Math.round(v)}${U('luftfeuchte')}`, dp !== null ? `Taupunkt ${fmtNum(dp, 0)}°` : '',
          `<div class="mini"><i style="width:${Math.min(100, v)}%"></i></div>`);
      },
      wind: () => {
        const v = V('wind');
        if (v === null) return '';
        const deg = bearingDeg(a.wind_bearing);
        const gust = V('boeen');
        const parts = [];
        if (deg !== null) parts.push(`aus ${bearingText(deg)}`);
        if (gust !== null) parts.push(`Böen ${fmtNum(gust, 0)}`);
        const compass = deg === null ? '' : `<svg class="comp" viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="20" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>
          <text x="23" y="10" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor" opacity=".75">N</text>
          <g transform="rotate(${deg + 180} 23 23)"><path d="M23 9 L28 25 L23 22 L18 25 Z" fill="#5AB4FF"/><path d="M23 22 L23 35" stroke="#5AB4FF" stroke-width="2.5" stroke-linecap="round"/></g></svg>`;
        return `<div class="dt" data-act="hist:wind"><div class="dtl"><ha-icon icon="mdi:weather-windy"></ha-icon>Wind${chev}</div>
          <div class="wrow">${compass}<div class="dtv">${fmtNum(v, 0)}${U('wind')}</div></div>
          ${parts.length ? `<div class="dts">${parts.join(' · ')}</div>` : ''}</div>`;
      },
      boeen: () => { const v = V('boeen'); return v === null ? '' : tile('hist:boeen', 'mdi:weather-windy-variant', 'Böen', `${fmtNum(v, 0)}${U('boeen')}`); },
      luftdruck: () => { const v = V('luftdruck'); return v === null ? '' : tile('hist:luftdruck', 'mdi:gauge', 'Luftdruck', `${fmtNum(v, 0)}${U('luftdruck')}`); },
      uv: () => {
        const u = V('uv');
        if (u === null) return '';
        const sub = u < 3 ? 'Niedrig' : u < 6 ? 'Mäßig' : u < 8 ? 'Hoch' : u < 11 ? 'Sehr hoch' : 'Extrem';
        return tile('hist:uv', 'mdi:sun-wireless-outline', 'UV-Index', fmtNum(u, 0), sub, `<div class="uvb"><i style="left:${Math.min(100, (u / 11) * 100).toFixed(1)}%"></i></div>`);
      },
      sichtweite: () => {
        const v = V('sichtweite');
        if (v === null) return '';
        const sub = v >= 10 ? 'Klare Sicht' : v >= 4 ? 'Leicht eingeschränkt' : v >= 1 ? 'Eingeschränkt' : 'Sehr schlechte Sicht';
        return tile('hist:sichtweite', 'mdi:eye-outline', 'Sichtweite', `${fmtNum(v, 0)}${U('sichtweite')}`, sub);
      },
      taupunkt: () => { const v = V('taupunkt'); return v === null ? '' : tile('hist:taupunkt', 'mdi:water-thermometer-outline', 'Taupunkt', `${fmtNum(v, 0)}°`); },
      bewoelkung: () => {
        const v = V('bewoelkung');
        return v === null ? '' : tile('hist:bewoelkung', 'mdi:cloud-percent-outline', 'Bewölkung', `${Math.round(v)}${U('bewoelkung')}`, '',
          `<div class="mini"><i style="width:${Math.min(100, v)}%;background:#cfd8e3"></i></div>`);
      },
      niederschlag: () => (today && isNum(today.precipitation)
        ? tile('day:today', 'mdi:weather-rainy', 'Regen heute', `${fmtNum(today.precipitation, 1)} <small>${esc(a.precipitation_unit || 'mm')}</small>`,
          isNum(today.precipitation_probability) ? `Wahrscheinlichkeit ${Math.round(today.precipitation_probability)} %` : '')
        : ''),
      sonne: () => this._sunTile(chev),
    };
    const tiles = list.map((k) => (build[k] ? build[k]() : '')).join('');
    if (!tiles) return '';
    return `<section class="panel ${half ? 'half' : ''}">
      <div class="st"><ha-icon icon="mdi:view-grid-outline"></ha-icon>Details</div>
      <div class="dgrid">${tiles}</div>
    </section>`;
  }

  _sunTile(chev) {
    const s = this.card._sun;
    if (!s?.attributes?.next_rising || !s?.attributes?.next_setting) return '';
    const nr = new Date(s.attributes.next_rising), ns = new Date(s.attributes.next_setting);
    const up = s.state === 'above_horizon';
    const rise = up ? new Date(nr.getTime() - 864e5) : nr;
    const set = ns;
    let dot = '';
    if (up) {
      const t = Math.min(1, Math.max(0, (Date.now() - rise) / (set - rise)));
      const th = Math.PI * (1 - t);
      const x = (50 + 40 * Math.cos(th)).toFixed(1), y = (48 - 38 * Math.sin(th)).toFixed(1);
      dot = `<circle cx="${x}" cy="${y}" r="10" fill="#FFC94A" opacity=".25"/><circle cx="${x}" cy="${y}" r="5.5" fill="#FFC94A"/>`;
    }
    const ft = (d) => { const t = this.card._fmtTime(d, false); return t.hm + (t.ap ? ' ' + t.ap : ''); };
    const len = Math.max(0, (set - rise) / 36e5);
    const h = Math.floor(len), m = Math.round((len - h) * 60);
    return `<div class="dt wide" data-act="more:${esc(s.entity_id || this.card._config.sonnen_entitaet)}"><div class="dtl"><ha-icon icon="mdi:weather-sunset"></ha-icon>Sonne${up ? '' : ' (nächster Tag)'}${chev}</div>
      <svg class="sunarc" viewBox="0 0 100 54" preserveAspectRatio="xMidYMax meet">
        <line x1="2" y1="48" x2="98" y2="48" stroke="currentColor" stroke-opacity=".25"/>
        <path d="M10 48 A40 38 0 0 1 90 48" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5" stroke-dasharray="2 3"/>
        ${dot}
      </svg>
      <div class="srow"><span><ha-icon icon="mdi:weather-sunset-up"></ha-icon>${ft(rise)}</span><span class="mid">${h} h ${m} min Tageslicht</span><span><ha-icon icon="mdi:weather-sunset-down"></ha-icon>${ft(set)}</span></div>
    </div>`;
  }

  /* ------------------------------------------------ Unter-Pop-ups */

  _renderSub(fresh) {
    const ov = this.root?.querySelector('.ov');
    if (!ov) return;
    let w = this.root.querySelector('.subov');
    const top = this._stack[this._stack.length - 1];
    if (!top) {
      if (w) { w.classList.remove('show'); setTimeout(() => w.remove(), 220); }
      return;
    }
    if (!w) {
      w = document.createElement('div');
      w.className = 'subov' + (fresh ? '' : ' show');
      ov.appendChild(w);
      if (fresh) requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('show')));
    }
    let title = '', nav = '', body = '';
    if (top.type === 'hist') ({ title, body } = this._subHist(top));
    else if (top.type === 'hour') ({ title, nav, body } = this._subHour(top));
    else if (top.type === 'day') ({ title, nav, body } = this._subDay(top));

    w.innerHTML = `<div class="sdlg" role="dialog" aria-modal="true">
      <div class="sh">
        ${this._stack.length > 1 ? `<button class="ib" data-back aria-label="Zurück"><ha-icon icon="mdi:arrow-left"></ha-icon></button>` : ''}
        <div class="stitle">${title}</div>
        ${nav}
        <button class="ib sx" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${body}
    </div>`;
    this._bindHours(w);
    if (top.type === 'hist') this._fillHist(w, top);
  }

  _navBtns(prevOk, nextOk) {
    return `<button class="ib" data-nav="-1" ${prevOk ? '' : 'disabled'} aria-label="Zurück"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
      <button class="ib" data-nav="1" ${nextOk ? '' : 'disabled'} aria-label="Weiter"><ha-icon icon="mdi:chevron-right"></ha-icon></button>`;
  }

  _fieldTiles(f) {
    const a = this.card._st?.attributes || {};
    const wu = a.wind_speed_unit || 'km/h', pu = a.pressure_unit || 'hPa', ru = a.precipitation_unit || 'mm';
    const T = (i, l, v) => `<div class="ft"><div class="dtl"><ha-icon icon="${i}"></ha-icon>${l}</div><div class="ftv">${v}</div></div>`;
    const out = [];
    if (isNum(f.precipitation_probability)) out.push(T('mdi:water-percent', 'Regenrisiko', `${Math.round(f.precipitation_probability)} <small>%</small>`));
    if (isNum(f.precipitation)) out.push(T('mdi:weather-rainy', 'Niederschlag', `${fmtNum(f.precipitation, 1)} <small>${esc(ru)}</small>`));
    if (isNum(f.apparent_temperature)) out.push(T('mdi:thermometer-lines', 'Gefühlt', `${fmtNum(f.apparent_temperature, 0)}°`));
    if (isNum(f.wind_speed)) {
      const deg = bearingDeg(f.wind_bearing);
      out.push(T('mdi:weather-windy', 'Wind', `${fmtNum(f.wind_speed, 0)} <small>${esc(wu)}${deg !== null ? ' · ' + bearingText(deg) : ''}</small>`));
    }
    if (isNum(f.wind_gust_speed)) out.push(T('mdi:weather-windy-variant', 'Böen', `${fmtNum(f.wind_gust_speed, 0)} <small>${esc(wu)}</small>`));
    if (isNum(f.humidity)) out.push(T('mdi:water-percent', 'Luftfeuchte', `${Math.round(f.humidity)} <small>%</small>`));
    if (isNum(f.cloud_coverage)) out.push(T('mdi:cloud-percent-outline', 'Bewölkung', `${Math.round(f.cloud_coverage)} <small>%</small>`));
    if (isNum(f.uv_index)) out.push(T('mdi:sun-wireless-outline', 'UV-Index', fmtNum(f.uv_index, 0)));
    if (isNum(f.pressure)) out.push(T('mdi:gauge', 'Luftdruck', `${fmtNum(f.pressure, 0)} <small>${esc(pu)}</small>`));
    if (isNum(f.dew_point)) out.push(T('mdi:water-thermometer-outline', 'Taupunkt', `${fmtNum(f.dew_point, 0)}°`));
    return out.length ? `<div class="fgrid">${out.join('')}</div>` : '';
  }

  _subHour(top) {
    const card = this.card, c = card._config;
    const list = card._hourly();
    let idx = list.findIndex((f) => new Date(f.datetime).getTime() === top.t);
    if (idx < 0) idx = 0;
    const f = list[idx];
    if (!f) return { title: 'Stunde', nav: '', body: `<div class="empty">Keine Daten für diese Stunde.</div>` };
    const d = new Date(f.datetime);
    const title = `<ha-icon icon="mdi:clock-outline"></ha-icon>${this._dayName(d, true)}, ${card._hourLabel(d)}`;
    const body = `<div class="big">
        <div class="bi">${wIcon(f.condition, card._hourNight(f), c.animationen)}</div>
        <div><div class="bv">${fmtNum(f.temperature, c.nachkommastellen)}°</div><div class="bs">${condLabel(f.condition)}</div></div>
      </div>
      ${this._fieldTiles(f)}
      <button class="morebtn" data-act="day:${dayKey(d)}"><ha-icon icon="mdi:calendar-today"></ha-icon>Ganzen Tag anzeigen</button>`;
    return { title, nav: this._navBtns(idx > 0, idx < list.length - 1), body };
  }

  _subDay(top) {
    const card = this.card, c = card._config;
    const days = card._daily();
    let idx = days.findIndex((d) => dayKey(new Date(d.datetime)) === top.key);
    if (idx < 0) idx = 0;
    const f = days[idx];
    if (!f) return { title: 'Tag', nav: '', body: `<div class="empty">Keine Daten für diesen Tag.</div>` };
    const d = new Date(f.datetime);
    const key = dayKey(d);
    const title = `<ha-icon icon="mdi:calendar"></ha-icon>${this._dayName(d, true)}, ${d.getDate()}.${d.getMonth() + 1}.`;
    const now = Date.now();
    const hours = card._hourly().filter((h) => dayKey(new Date(h.datetime)) === key && new Date(h.datetime).getTime() > now - 3600e3);
    const hi = isNum(f.temperature) ? `${fmtNum(f.temperature, 0)}°` : '–';
    const lo = isNum(f.templow) ? ` <small>/ ${fmtNum(f.templow, 0)}°</small>` : '';
    const body = `<div class="big">
        <div class="bi">${wIcon(f.condition, false, c.animationen)}</div>
        <div><div class="bv">${hi}${lo}</div><div class="bs">${condLabel(f.condition)}</div></div>
      </div>
      ${this._fieldTiles(f)}
      ${hours.length ? `<div class="st"><ha-icon icon="mdi:clock-outline"></ha-icon>Stündlich</div>${this._hourlySvg(hours, this._useProb(hours))}` : ''}`;
    return { title, nav: this._navBtns(idx > 0, idx < days.length - 1), body };
  }

  _subHist(top) {
    const card = this.card;
    const m = WPK_METRICS[top.metric];
    const v = card._val(top.metric);
    const src = card._metricSrc(top.metric);
    const ranges = [[24, '24 Std.'], [48, '48 Std.'], [168, '7 Tage']];
    const title = `<ha-icon icon="${m.i}"></ha-icon>${m.l}`;
    const body = `<div class="big">
        <div><div class="bv">${v !== null ? fmtNum(v, m.d) + unitHtml(card._unit(top.metric)) : '–'}</div><div class="bs">Aktuell</div></div>
        <div class="ranges">${ranges.map(([r, l]) => `<button class="rb ${r === top.range ? 'on' : ''}" data-range="${r}">${l}</button>`).join('')}</div>
      </div>
      <div class="hg"><div class="empty">Verlauf wird geladen …</div></div>
      <div class="stats"></div>
      <button class="morebtn" data-act="more:${esc(src.entity)}"><ha-icon icon="mdi:open-in-new"></ha-icon>Mehr Infos</button>`;
    return { title, body };
  }

  async _loadHist(key, range) {
    const ck = `${key}|${range}`;
    const hit = this._hcache[ck];
    if (hit && Date.now() - hit.ts < 120000) return hit.pts;
    const src = this.card._metricSrc(key);
    const hass = this.card._hass;
    const end = new Date();
    const start = new Date(end.getTime() - range * 36e5);
    const res = await hass.callWS({
      type: 'history/history_during_period',
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      entity_ids: [src.entity],
      minimal_response: !src.attr,
      no_attributes: !src.attr,
      significant_changes_only: false,
    });
    const raw = res?.[src.entity] || [];
    const pts = [];
    for (const p of raw) {
      const t = (p.lu ?? p.lc ?? 0) * 1000;
      const v = src.attr ? p.a?.[src.attr] : p.s;
      if (isNum(v)) pts.push({ t: Math.max(t, start.getTime()), v: Number(v) });
    }
    pts.sort((x, y) => x.t - y.t);
    this._hcache[ck] = { ts: Date.now(), pts };
    return pts;
  }

  _fillHist(w, top) {
    const hg = w.querySelector('.hg');
    const stats = w.querySelector('.stats');
    this._loadHist(top.metric, top.range)
      .then((pts) => {
        if (!hg.isConnected || this._stack[this._stack.length - 1] !== top) return;
        const st = this._drawHist(hg, pts, top.metric, top.range);
        if (!st) { stats.innerHTML = ''; return; }
        const m = WPK_METRICS[top.metric];
        const u = unitHtml(this.card._unit(top.metric));
        stats.innerHTML = [['Min', st.min], ['Max', st.max], ['Ø', st.avg]]
          .map(([l, v]) => `<div class="stat"><span>${l}</span><b>${fmtNum(v, m.d)}${u}</b></div>`).join('');
      })
      .catch((err) => {
        console.warn(`${WPK_TAG}: Verlauf konnte nicht geladen werden`, err);
        if (hg.isConnected) hg.innerHTML = `<div class="empty">Verlauf konnte nicht geladen werden.</div>`;
      });
  }

  _drawHist(el, pts, key, range) {
    const card = this.card;
    const m = WPK_METRICS[key];
    if (!pts.length) {
      el.innerHTML = `<div class="empty">Kein Verlauf vorhanden. Wird die Entität vom Recorder aufgezeichnet?</div>`;
      return null;
    }
    const W = Math.max(260, el.clientWidth || 560), H = 200, L = 38, R = 10, T = 12, B = 24;
    const now = Date.now(), t0 = now - range * 36e5;
    const p = [...pts, { t: now, v: pts[pts.length - 1].v }];
    const nb = Math.max(20, Math.min(240, Math.floor((W - L - R) / 2)));
    const bw = (now - t0) / nb;
    const buckets = [];
    let last = p[0].v, j = 0;
    for (let b = 0; b < nb; b++) {
      const bs = t0 + b * bw, be = bs + bw;
      let sum = 0, n = 0;
      while (j < p.length && p[j].t < be) {
        if (p[j].t >= bs) { sum += p[j].v; n++; }
        last = p[j].v;
        j++;
      }
      buckets.push({ t: bs + bw / 2, v: n ? sum / n : last });
    }
    const vals = buckets.map((b) => b.v);
    const realMin = Math.min(...pts.map((x) => x.v)), realMax = Math.max(...pts.map((x) => x.v));
    let mn = Math.min(...vals), mx = Math.max(...vals);
    if (mx - mn < 1e-6) { mn -= 1; mx += 1; }
    const pad = (mx - mn) * 0.12;
    mn -= pad; mx += pad;
    const xOf = (t) => L + ((t - t0) / (now - t0)) * (W - L - R);
    const yOf = (v) => T + (1 - (v - mn) / (mx - mn)) * (H - T - B);
    const dec = m.d > 0 && mx - mn < 6 ? 1 : 0;
    const isF = card._cur().isF;

    let g = '';
    for (let k = 0; k <= 3; k++) {
      const v = mn + ((mx - mn) * k) / 3;
      const y = yOf(v).toFixed(1);
      g += `<line class="grd" x1="${L}" y1="${y}" x2="${W - R}" y2="${y}"/><text x="${L - 6}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end">${fmtNum(v, dec)}</text>`;
    }
    const start = new Date(t0);
    if (range <= 48) {
      const step = range <= 24 ? 6 : 12;
      const d = new Date(start); d.setMinutes(0, 0, 0);
      d.setHours(Math.ceil((d.getHours() + (start.getMinutes() > 0 ? 1 : 0)) / step) * step);
      for (; d.getTime() < now; d.setHours(d.getHours() + step)) {
        const x = xOf(d.getTime());
        if (x < L + 10 || x > W - R - 10) continue;
        const lbl = d.getHours() === 0 ? this._dayName(d, false) : card._hourLabel(d);
        g += `<line class="grd" x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${H - B}"/><text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle">${lbl}</text>`;
      }
    } else {
      const d = new Date(start); d.setHours(24, 0, 0, 0);
      for (; d.getTime() < now; d.setDate(d.getDate() + 1)) {
        const x = xOf(d.getTime());
        g += `<line class="grd" x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${H - B}"/><text x="${(x + 4).toFixed(1)}" y="${H - 6}">${d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')}</text>`;
      }
    }

    const gid = 'wph' + Math.random().toString(36).slice(2, 8);
    const line = buckets.map((b, i) => `${i ? 'L' : 'M'} ${xOf(b.t).toFixed(1)} ${yOf(b.v).toFixed(1)}`).join(' ');
    const area = `${line} L ${xOf(buckets[buckets.length - 1].t).toFixed(1)} ${H - B} L ${xOf(buckets[0].t).toFixed(1)} ${H - B} Z`;
    const stroke = m.temp
      ? `<linearGradient id="${gid}s" gradientUnits="userSpaceOnUse" x1="0" y1="${yOf(mx - pad)}" x2="0" y2="${yOf(mn + pad)}"><stop offset="0%" stop-color="${tempColor(mx - pad, isF)}"/><stop offset="100%" stop-color="${tempColor(mn + pad, isF)}"/></linearGradient>`
      : '';
    const col = m.temp ? `url(#${gid}s)` : '#5AB4FF';
    const fillCol = m.temp ? tempColor(realMax, isF) : '#5AB4FF';

    el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
        <defs>${stroke}<linearGradient id="${gid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${fillCol}" stop-opacity=".35"/><stop offset="100%" stop-color="${fillCol}" stop-opacity="0"/></linearGradient></defs>
        ${g}
        <path d="${area}" fill="url(#${gid}a)"/>
        <path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        <line class="cur" x1="0" y1="${T}" x2="0" y2="${H - B}" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="3 3" style="display:none"/>
        <circle class="curd" r="5" fill="#fff" stroke="${m.temp ? tempColor(realMax, isF) : '#5AB4FF'}" stroke-width="2.5" style="display:none"/>
      </svg><div class="tip"></div>`;

    const svg = el.querySelector('svg');
    const cur = svg.querySelector('.cur'), curd = svg.querySelector('.curd'), tip = el.querySelector('.tip');
    const unit = unitHtml(card._unit(key));
    const show = (clientX) => {
      const r = svg.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) * W;
      const i = Math.min(nb - 1, Math.max(0, Math.floor(((x - L) / (W - L - R)) * nb)));
      const b = buckets[i];
      const bx = xOf(b.t), by = yOf(b.v);
      cur.setAttribute('x1', bx); cur.setAttribute('x2', bx); cur.style.display = '';
      curd.setAttribute('cx', bx); curd.setAttribute('cy', by); curd.style.display = '';
      const d = new Date(b.t);
      const tm = card._fmtTime(d, false);
      const when = range > 24 ? `${this._dayName(d, false)} ${tm.hm}${tm.ap ? ' ' + tm.ap : ''}` : `${tm.hm}${tm.ap ? ' ' + tm.ap : ''}`;
      tip.innerHTML = `${fmtNum(b.v, m.d)}${unit} · ${when}`;
      tip.style.display = 'block';
      const px = (bx / W) * r.width;
      tip.style.left = `${Math.min(r.width - 60, Math.max(60, px))}px`;
    };
    const hide = () => { cur.style.display = 'none'; curd.style.display = 'none'; tip.style.display = 'none'; };
    svg.addEventListener('pointermove', (e) => show(e.clientX));
    svg.addEventListener('pointerdown', (e) => show(e.clientX));
    svg.addEventListener('pointerleave', hide);

    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    return { min: realMin, max: realMax, avg };
  }
}

/* ------------------------------------------------------ Karte */

class WetterPopupKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement('wetter-popup-karte-editor');
  }

  static getStubConfig(hass) {
    const e = Object.keys(hass?.states || {}).find((k) => k.startsWith('weather.'));
    return { entity: e || '' };
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._fc = { hourly: null, daily: null };
    this._subs = [];
    this._gen = 0;
    this._subscribed = false;
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error('Bitte eine Wetter-Entität (weather.*) angeben');
    const oldEntity = this._config?.entity;
    this._config = wpkNorm({ ...WPK_DEFAULTS, ...config });
    if (oldEntity && oldEntity !== config.entity) {
      this._unsub();
      this._fc = { hourly: null, daily: null };
    }
    this._lastFit = '';
    this._render();
    this._subscribe();
    this._startClock();
    if (this._popup?.isOpen) this._popup.render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    const c = this._config;
    const st = hass.states[c.entity];
    const ts = c.temperatur_sensor ? hass.states[c.temperatur_sensor] : null;
    const sun = hass.states[c.sonnen_entitaet];
    const extra = ['luftfeuchte_sensor', 'wind_sensor', 'luftdruck_sensor'].map((k) => (c[k] ? hass.states[c[k]] : null));
    const extraChanged = extra.some((s, i) => s !== this._extra?.[i]);
    if (first || st !== this._st || ts !== this._ts || sun?.state !== this._sun?.state || extraChanged) {
      this._st = st;
      this._ts = ts;
      this._sun = sun;
      this._extra = extra;
      this._render();
      if (this._popup?.isOpen) this._popup.render();
    } else {
      this._sun = sun;
    }
    this._subscribe();
  }

  connectedCallback() {
    clearTimeout(this._discT);
    this._subscribe();
    this._startClock();
    if (!this._ro && window.ResizeObserver) {
      this._ro = new ResizeObserver(() => this._scheduleFit());
      this._ro.observe(this);
    }
    this._scheduleFit();
  }

  disconnectedCallback() {
    clearTimeout(this._discT);
    this._discT = setTimeout(() => {
      if (this.isConnected) return;
      this._unsub();
      this._stopClock();
      this._popup?.close(true);
      this._ro?.disconnect();
      this._ro = null;
    }, 300);
  }

  getCardSize() {
    return Math.max(2, Math.ceil((Number(this._config?.kachel_hoehe) || 180) / 50));
  }

  getGridOptions() {
    return { columns: 6, rows: 3, min_columns: 2, min_rows: 1 };
  }

  /* --- Daten */
  _subscribe() {
    if (!this._hass || !this._config || !this.isConnected || this._subscribed) return;
    if (!this._hass.connection) return;
    this._subscribed = true;
    const gen = ++this._gen;
    const ent = this._config.entity;
    const sf = this._hass.states[ent]?.attributes?.supported_features;
    const want = [];
    if (sf === undefined) want.push(['hourly', 'hourly'], ['daily', 'daily']);
    else {
      if (sf & 2) want.push(['hourly', 'hourly']);
      else if (sf & 4) want.push(['twice_daily', 'hourly']);
      if (sf & 1) want.push(['daily', 'daily']);
    }
    for (const [type, key] of want) {
      this._hass.connection
        .subscribeMessage(
          (ev) => {
            if (gen !== this._gen) return;
            this._fc[key] = Array.isArray(ev?.forecast) ? ev.forecast : [];
            this._dataChanged();
          },
          { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: ent }
        )
        .then((unsub) => {
          if (gen !== this._gen) { try { unsub(); } catch (e) { /* egal */ } }
          else this._subs.push(unsub);
        })
        .catch((err) => console.warn(`${WPK_TAG}: Vorhersage "${type}" nicht verfügbar`, err));
    }
  }

  _unsub() {
    this._gen++;
    this._subs.forEach((u) => { try { u(); } catch (e) { /* egal */ } });
    this._subs = [];
    this._subscribed = false;
  }

  _dataChanged() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      this._render();
      if (this._popup?.isOpen) this._popup.render();
    });
  }

  _hourly() {
    return this._fc.hourly || [];
  }

  _daily() {
    if (this._fc.daily && this._fc.daily.length) return this._fc.daily;
    const attr = this._st?.attributes?.forecast;
    if (Array.isArray(attr) && attr.length) return attr;
    const h = this._fc.hourly;
    return h && h.length ? deriveDaily(h) : [];
  }

  _todayForecast() {
    const d = this._daily();
    const now = new Date();
    return d.find((f) => sameDay(new Date(f.datetime), now)) || null;
  }

  _cur() {
    const st = this._st;
    const a = st?.attributes || {};
    const temp = this._val('temperatur');
    const unit = a.temperature_unit || this._hass?.config?.unit_system?.temperature || '°C';
    return { cond: st?.state, temp, a, isF: String(unit).includes('F') };
  }

  /* Woher kommt ein Messwert: eigener Sensor oder Attribut der Wetter-Entität */
  _metricSrc(key) {
    const m = WPK_METRICS[key];
    const c = this._config;
    const sens = m?.sensor ? c[m.sensor] : '';
    if (sens && this._hass?.states[sens]) return { entity: sens, attr: null };
    return { entity: c.entity, attr: m?.attr };
  }

  _val(key) {
    const src = this._metricSrc(key);
    if (!src.attr) {
      const s = this._hass?.states[src.entity];
      return isNum(s?.state) ? Number(s.state) : null;
    }
    const v = this._st?.attributes?.[src.attr];
    return isNum(v) ? Number(v) : null;
  }

  _unit(key) {
    const m = WPK_METRICS[key];
    if (!m) return '';
    if (m.temp) return '°';
    const src = this._metricSrc(key);
    if (!src.attr) return this._hass?.states[src.entity]?.attributes?.unit_of_measurement || m.u || m.du || '';
    if (m.u !== undefined) return m.u;
    return this._st?.attributes?.[m.ua] || m.du || '';
  }

  _isNight() {
    const s = this._sun;
    if (s && (s.state === 'below_horizon' || s.state === 'above_horizon')) return s.state === 'below_horizon';
    const h = new Date().getHours();
    return h < 7 || h >= 19;
  }

  _hourNight(f) {
    if (typeof f.is_daytime === 'boolean') return !f.is_daytime;
    const d = new Date(f.datetime);
    const h = d.getHours() + d.getMinutes() / 60;
    const a = this._sun?.attributes;
    const r = a?.next_rising ? new Date(a.next_rising) : null;
    const s = a?.next_setting ? new Date(a.next_setting) : null;
    const rise = r ? r.getHours() + r.getMinutes() / 60 : 7;
    const set = s ? s.getHours() + s.getMinutes() / 60 : 19;
    return h < rise || h >= set;
  }

  /* --- Zeit */
  _fmtTime(d, withSec) {
    const h12 = this._config?.zeitformat === '12';
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const s = String(d.getSeconds()).padStart(2, '0');
    let ap = '';
    if (h12) { ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; }
    return { hm: `${h12 ? h : String(h).padStart(2, '0')}:${m}`, sec: withSec ? `:${s}` : '', ap };
  }

  _fmtDate(d) {
    return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  _hourLabel(d) {
    if (this._config?.zeitformat === '12') {
      const h = d.getHours();
      return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
    }
    return `${String(d.getHours()).padStart(2, '0')} Uhr`;
  }

  _startClock() {
    this._stopClock();
    if (!this._config) return;
    const tick = () => {
      this._updateClock();
      const ms = this._config?.sekunden ? 1000 - (Date.now() % 1000) : 60000 - (Date.now() % 60000);
      this._clockT = setTimeout(tick, ms + 20);
    };
    tick();
  }

  _stopClock() {
    clearTimeout(this._clockT);
  }

  _updateClock() {
    const r = this.shadowRoot;
    if (!r || !this._config) return;
    const t = this._fmtTime(new Date(), this._config.sekunden);
    const hm = r.querySelector('.hm');
    if (hm) {
      hm.textContent = t.hm;
      r.querySelector('.sec').textContent = t.sec;
      r.querySelector('.ap').textContent = t.ap;
    }
    const dt = r.querySelector('.date');
    if (dt) dt.textContent = this._fmtDate(new Date());
    if (this._popup?.isOpen) this._popup.updateClock();
  }

  /* --- Kachel */
  _render() {
    if (!this._config) return;
    const c = this._config;
    const { cond, temp, a } = this._cur();
    const night = cond === 'clear-night' || this._isNight();
    const kachel = hfKachel(c, WPK_FARBEN_OPT);
    const dyn = kachel.art === 'standard';
    const t = this._fmtTime(new Date(), c.sekunden);
    const today = this._todayForecast();
    const now = Date.now();
    const next = this._hourly().find((f) => new Date(f.datetime).getTime() > now - 3600e3);
    const prob = isNum(next?.precipitation_probability) ? next.precipitation_probability : today?.precipitation_probability;
    const wind = this._val('wind');

    let chips = '';
    if (c.kachel_infos) {
      const ch = [];
      if (c.name) ch.push(`<span class="chip"><ha-icon icon="mdi:map-marker-outline"></ha-icon>${esc(c.name)}</span>`);
      if (today && isNum(today.temperature)) {
        ch.push(`<span class="chip" data-act="day:today" title="Heute im Detail"><ha-icon icon="mdi:arrow-up-thin"></ha-icon>${fmtNum(today.temperature, 0)}°${isNum(today.templow) ? `<ha-icon icon="mdi:arrow-down-thin"></ha-icon>${fmtNum(today.templow, 0)}°` : ''}</span>`);
      }
      if (isNum(prob)) ch.push(`<span class="chip" data-act="day:today" title="Regen heute"><ha-icon icon="mdi:water-outline"></ha-icon>${Math.round(prob)} %</span>`);
      if (wind !== null) ch.push(`<span class="chip" data-act="hist:wind" title="Windverlauf"><ha-icon icon="mdi:weather-windy"></ha-icon>${fmtNum(wind, 0)} ${esc(this._unit('wind'))}</span>`);
      chips = ch.length ? `<div class="chips">${ch.join('')}</div>` : '';
    }

    this.shadowRoot.innerHTML = `<style>${WPK_ICON_CSS}${WPK_TILE_CSS}</style>
      <ha-card class="tile bg-${kachel.art === 'transparent' ? 'transparent' : 'hasos'}${kachel.hell ? ' hell' : ''} lay-${esc(c.kachel_layout)}" role="button" tabindex="0" aria-label="Wetter-Details öffnen"
        style="--tile-h:${Number(c.kachel_hoehe) || 180}px;--clock:${Number(c.uhr_groesse) || 64}px;--icon:${Number(c.icon_groesse) || 84}px;--wkbg:${kachel.bg};">
        ${dyn && c.partikel && c.animationen ? particles(cond, night) : ''}
        <div class="clockwrap">
          <div class="time"><span class="hm">${t.hm}</span><span class="sec">${t.sec}</span><span class="ap">${t.ap}</span></div>
          ${c.datum_anzeigen ? `<div class="date">${this._fmtDate(new Date())}</div>` : ''}
        </div>
        <div class="wx">
          <div class="icon">${wIcon(cond, night, c.animationen)}</div>
          <div class="tempwrap">
            <div class="temp" data-act="hist:temperatur" title="Temperaturverlauf">${isNum(temp) ? fmtNum(temp, c.nachkommastellen) + '°' : '–'}</div>
            <div class="cond">${condLabel(cond)}</div>
          </div>
        </div>
        ${chips}
      </ha-card>`;

    const card = this.shadowRoot.querySelector('ha-card');
    card.addEventListener('pointerdown', (e) => { this._pd = { x: e.clientX, y: e.clientY }; });
    card.addEventListener('click', (e) => {
      const p = this._pd;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) return;
      const actEl = e.composedPath().find((n) => n?.dataset?.act);
      this._open(actEl ? actEl.dataset.act : null);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._open(null); }
    });
    this._lastFit = '';
    this._scheduleFit();
  }

  _open(act) {
    this.dispatchEvent(new CustomEvent('haptic', { detail: 'light', bubbles: true, composed: true }));
    if (!this._popup) this._popup = new WetterPopup(this);
    this._popup.open(act);
  }

  /* --- Automatische Anpassung an die Kartengröße */
  _scheduleFit() {
    if (this._fitRaf) return;
    this._fitRaf = requestAnimationFrame(() => {
      this._fitRaf = null;
      this._fit();
    });
  }

  _fit() {
    const c = this._config;
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!c || !card || !this.isConnected) return;
    const tileH = Number(c.kachel_hoehe) || 180;

    if (!c.auto_anpassen) {
      card.style.minHeight = `${tileH}px`;
      card.style.setProperty('--s', '1');
      card.classList.remove('nochips', 'nodate', 'narrow');
      return;
    }

    // 1) Wie viel Platz gibt der Container vor? (Karte kurz auf 0 setzen und Elternelement messen)
    const prevH = this.style.height, prevO = this.style.overflow;
    card.style.minHeight = '0px';
    this.style.height = '0px';
    this.style.overflow = 'hidden';
    let avail = 0, el = this;
    for (let i = 0; i < 5; i++) {
      el = el.parentElement || (el.getRootNode && el.getRootNode().host);
      if (!el) break;
      const h = el.getBoundingClientRect().height;
      if (h > 4) { avail = h; break; }
    }
    this.style.height = prevH;
    this.style.overflow = prevO;
    card.style.minHeight = avail && avail < tileH ? '0px' : `${tileH}px`;

    const w = card.clientWidth, h = card.clientHeight;
    if (!w || !h) return;
    const key = `${w}x${h}`;
    if (key === this._lastFit) return;

    // 2) Schmal und hoch? -> untereinander anordnen
    card.classList.toggle('narrow', c.kachel_layout !== 'zentriert' && w < 250 && h > w * 0.75);

    // 3) Schrittweise verkleinern, erst Infozeile, dann Datum/Wettertext ausblenden
    const clockwrap = this.shadowRoot.querySelector('.clockwrap');
    const time = this.shadowRoot.querySelector('.time');
    const tempwrap = this.shadowRoot.querySelector('.tempwrap');
    const wx = this.shadowRoot.querySelector('.wx');
    const fits = () => {
      if (card.scrollHeight > card.clientHeight + 1) return false;
      if (card.scrollWidth > card.clientWidth + 1) return false;
      if (time && clockwrap && time.scrollWidth > clockwrap.clientWidth + 1) return false;
      if (tempwrap && wx && tempwrap.scrollWidth > wx.clientWidth + 1 && wx.clientWidth > 0) return false;
      return true;
    };
    const set = (s, lvl) => {
      card.style.setProperty('--s', s.toFixed(3));
      card.classList.toggle('nochips', lvl >= 1);
      card.classList.toggle('nodate', lvl >= 2);
    };
    const plan = [[0, 0.8], [1, 0.6], [2, 0.3]];
    let done = false;
    for (const [lvl, minS] of plan) {
      let s = 1;
      for (;;) {
        set(s, lvl);
        if (fits()) { done = true; break; }
        if (s <= minS) break;
        s = Math.max(minS, s * 0.93);
      }
      if (done) break;
    }
    this._lastFit = `${card.clientWidth}x${card.clientHeight}`;
  }
}

/* ------------------------------------------------------ Editor */

const WPK_LABELS = {
  entity: 'Wetter-Entität',
  name: 'Ort / Name (optional)',
  temperatur_sensor: 'Temperatur-Sensor (z. B. Außenfühler)',
  luftfeuchte_sensor: 'Luftfeuchte-Sensor',
  wind_sensor: 'Wind-Sensor',
  luftdruck_sensor: 'Luftdruck-Sensor',
  sonnen_entitaet: 'Sonnen-Entität',
  zeitformat: 'Zeitformat',
  sekunden: 'Sekunden anzeigen',
  datum_anzeigen: 'Datum anzeigen',
  kachel_layout: 'Anordnung',
  kachel_infos: 'Infozeile (Höchst/Tiefst, Regen, Wind)',
  partikel: 'Wettereffekte im Hintergrund (Regen, Schnee, Sterne)',
  animationen: 'Animierte Symbole',
  auto_anpassen: 'Automatisch an Kartengröße anpassen',
  kachel_hoehe: 'Kachel-Höhe (Mindesthöhe)',
  uhr_groesse: 'Schriftgröße Uhr (maximal)',
  icon_groesse: 'Größe Wettersymbol (maximal)',
  nachkommastellen: 'Nachkommastellen Temperatur',
  popup_breite: 'Pop-up-Breite (PC)',
  popup_bereiche: 'Bereiche im Pop-up (Reihenfolge per Ziehen)',
  stunden: 'Anzahl Stunden',
  stunden_regen: 'Regenanzeige stündlich',
  tage: 'Anzahl Tage',
  verlauf_zeitraum: 'Standard-Zeitraum Verlaufsgraph',
  details: 'Detail-Kacheln (Reihenfolge per Ziehen)',
};

const WPK_SCHEMA = [
  { name: 'entity', required: true, selector: { entity: { domain: 'weather' } } },
  { name: 'name', selector: { text: {} } },
  {
    type: 'expandable', name: '', flatten: true, title: 'Kachel', icon: 'mdi:card-outline',
    schema: [
      {
        type: 'grid', name: '', flatten: true,
        schema: [
          { name: 'zeitformat', selector: { select: { mode: 'dropdown', options: [{ value: '24', label: '24 Stunden' }, { value: '12', label: '12 Stunden (AM/PM)' }] } } },
          { name: 'kachel_layout', selector: { select: { mode: 'dropdown', options: [{ value: 'standard', label: 'Uhr links, Wetter rechts' }, { value: 'zentriert', label: 'Zentriert untereinander' }] } } },
          { name: 'nachkommastellen', selector: { number: { min: 0, max: 1, step: 1, mode: 'box' } } },
          { name: 'kachel_hoehe', selector: { number: { min: 60, max: 400, step: 5, mode: 'box', unit_of_measurement: 'px' } } },
          { name: 'uhr_groesse', selector: { number: { min: 24, max: 140, step: 2, mode: 'box', unit_of_measurement: 'px' } } },
          { name: 'icon_groesse', selector: { number: { min: 32, max: 180, step: 2, mode: 'box', unit_of_measurement: 'px' } } },
        ],
      },
      { name: 'auto_anpassen', selector: { boolean: {} } },
      { name: 'sekunden', selector: { boolean: {} } },
      { name: 'datum_anzeigen', selector: { boolean: {} } },
      { name: 'kachel_infos', selector: { boolean: {} } },
      { name: 'animationen', selector: { boolean: {} } },
      { name: 'partikel', selector: { boolean: {} } },
    ],
  },
  {
    type: 'expandable', name: '', flatten: true, title: 'Pop-up', icon: 'mdi:arrow-expand',
    schema: [
      {
        name: 'popup_bereiche',
        selector: { select: { multiple: true, reorder: true, mode: 'list', options: [
          { value: 'kopf', label: 'Kopfbereich (aktuelles Wetter + Uhr)' },
          { value: 'stunden', label: 'Stündlich (Temperatur & Regen)' },
          { value: 'tage', label: 'Nächste Tage' },
          { value: 'details', label: 'Details' },
        ] } },
      },
      {
        type: 'grid', name: '', flatten: true,
        schema: [
          { name: 'popup_breite', selector: { number: { min: 480, max: 1600, step: 10, mode: 'box', unit_of_measurement: 'px' } } },
          { name: 'stunden', selector: { number: { min: 6, max: 72, step: 1, mode: 'box' } } },
          { name: 'tage', selector: { number: { min: 2, max: 14, step: 1, mode: 'box' } } },
          { name: 'stunden_regen', selector: { select: { mode: 'dropdown', options: [
            { value: 'auto', label: 'Automatisch' },
            { value: 'wahrscheinlichkeit', label: 'Wahrscheinlichkeit (%)' },
            { value: 'menge', label: 'Menge (mm)' },
          ] } } },
          { name: 'verlauf_zeitraum', selector: { select: { mode: 'dropdown', options: [
            { value: '24', label: '24 Stunden' },
            { value: '48', label: '48 Stunden' },
            { value: '168', label: '7 Tage' },
          ] } } },
        ],
      },
    ],
  },
  {
    type: 'expandable', name: '', flatten: true, title: 'Details im Pop-up', icon: 'mdi:view-grid-outline',
    schema: [
      {
        name: 'details',
        selector: { select: { multiple: true, reorder: true, mode: 'list', options: [
          { value: 'gefuehlt', label: 'Gefühlte Temperatur' },
          { value: 'luftfeuchte', label: 'Luftfeuchtigkeit' },
          { value: 'wind', label: 'Wind (mit Kompass)' },
          { value: 'boeen', label: 'Böen' },
          { value: 'luftdruck', label: 'Luftdruck' },
          { value: 'uv', label: 'UV-Index' },
          { value: 'sichtweite', label: 'Sichtweite' },
          { value: 'taupunkt', label: 'Taupunkt' },
          { value: 'bewoelkung', label: 'Bewölkung' },
          { value: 'niederschlag', label: 'Regenmenge heute' },
          { value: 'sonne', label: 'Sonnenauf- und -untergang' },
        ] } },
      },
    ],
  },
  {
    type: 'expandable', name: '', flatten: true, title: 'Eigene Sensoren (optional, für Werte und Verlauf)', icon: 'mdi:thermometer',
    schema: [
      { name: 'temperatur_sensor', selector: { entity: { domain: 'sensor', device_class: 'temperature' } } },
      { name: 'luftfeuchte_sensor', selector: { entity: { domain: 'sensor', device_class: 'humidity' } } },
      { name: 'wind_sensor', selector: { entity: { domain: 'sensor' } } },
      { name: 'luftdruck_sensor', selector: { entity: { domain: 'sensor' } } },
      { name: 'sonnen_entitaet', selector: { entity: { domain: 'sun' } } },
    ],
  },
];

/* Felder ausblenden, die nur bei einer bestimmten Auswahl gelten */
function wpkSchemaFuer(cfg) {
  const zeigen = (s) => !(
    (s.only === 'kachel' && cfg.hintergrund !== 'farbe') ||
    (s.only === 'gradient' && cfg.gradient === false) ||
    (s.only === 'block' && cfg.block_hintergrund !== 'farbe') ||
    (s.only === 'akzent' && cfg.akzent !== 'farbe'));
  const filtern = (liste) => liste.filter(zeigen).map((s) => (s.schema ? { ...s, schema: filtern(s.schema) } : s));
  return filtern(WPK_SCHEMA);
}

class WetterPopupKarteEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    else this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => WPK_LABELS[s.name] ?? s.title ?? s.name;
      this._form.addEventListener('value-changed', (e) => this._changed(e));
      this.appendChild(this._form);
      /* Farben (einheitlich für alle HasOS-Karten) */
      this._farben = document.createElement('hasos-farben-editor');
      this._farben.addEventListener('farben-changed', (e) => {
        const c = hfUebernehmen(this._config, e.detail.werte, WPK_FARBEN_OPT);
        delete c.hintergrund;
        this._config = c;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: c }, bubbles: true, composed: true }));
      });
      this.appendChild(this._farben);
    }
    this._form.hass = this._hass;
    this._form.schema = wpkSchemaFuer(this._config);
    this._form.data = { ...WPK_DEFAULTS, ...this._config };
    this._farben.optionen = WPK_FARBEN_OPT;
    this._farben.hass = this._hass;
    this._farben.config = wpkNorm(this._config);
  }

  _changed(e) {
    e.stopPropagation();
    const v = { ...e.detail.value };
    const out = { ...this._config, type: this._config.type || `custom:${WPK_TAG}`, entity: v.entity || '' };
    const namen = (l) => l.flatMap((x) => (x.schema ? namen(x.schema) : x.name ? [x.name] : []));
    for (const k of namen(WPK_SCHEMA)) {
      if (k === 'type' || k === 'entity') continue;
      const val = v[k];
      if (val === undefined || val === null || val === '' || JSON.stringify(val) === JSON.stringify(WPK_DEFAULTS[k])) delete out[k];
      else out[k] = val;
    }
    this._config = out;
    if (this._form) {
      this._form.schema = wpkSchemaFuer(out);
      this._form.data = { ...WPK_DEFAULTS, ...out };
    }
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: out }, bubbles: true, composed: true }));
  }
}

/* ------------------------------------------------------ Registrierung */

if (!customElements.get(WPK_TAG)) __hasosDefine(WPK_TAG, WetterPopupKarte);
if (!customElements.get('wetter-popup-karte-editor')) __hasosDefine('wetter-popup-karte-editor', WetterPopupKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === WPK_TAG)) {
  window.customCards.push({
    type: WPK_TAG,
    name: 'Wetter Pop-up Karte',
    description: 'Große Uhr mit aktuellem Wetter – Pop-up mit Stundenverlauf, Regen, nächsten Tagen, Details und Verlaufsgraphen',
    preview: true,
  });
}

console.info(`%c WETTER-POPUP-KARTE %c v${WPK_VERSION} `, 'background:#2c62a3;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#5089a6;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');

  __hasosKarten.push("wetter-popup-karte 1.4.0");
} catch (e) {
  console.error("HasOS: wetter-popup-karte konnte nicht geladen werden", e);
}

console.info(
  "%c HasOS %c v2.5.0 ",
  "color:#fff;background:#3b82f6;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px",
  "color:#3b82f6;background:#e0ecff;border-radius:0 4px 4px 0;padding:2px 4px",
  __hasosKarten.join(" · ")
);
