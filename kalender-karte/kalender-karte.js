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
  const VERSION = '1.8.5';

/* === HASOS-FARBEN START ===
 * Gemeinsame Farboptionen aller HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzent).
 * Quelle: scripts/hasos-farben.js – wird mit `node scripts/farben-sync.mjs` in jede Karte kopiert.
 * Nicht in den Karten selbst bearbeiten.
 */
const HF_VERSION = '1.6.3';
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
  popup_als_karte: false,
  design: 'global',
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
  popup_als_karte: 'Pop-up als Karte im Dashboard anzeigen (Kachel aus)',
  design: 'Design',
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
    if (o.popup !== false) teile.unshift({ name: 'popup_als_karte', selector: { boolean: {} } });
    teile.unshift(wahl('design', [['global', 'Wie in HasOS eingestellt (global)'], ['modern', 'HasOS Modern'], ['ios', 'HasOS IOS'], ['tec', 'HasOS Tec'], ['silence', 'HasOS Silence'], ['signal', 'HasOS Signal']]));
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
      this._form.computeHelper = (s) => (s.name === 'akzent' ? (this._o || {}).akzentHilfe : s.name === 'verlauf_staerke' ? '30 = wie alle HasOS-Karten' : s.name === 'design' ? 'Global wählst du das Design mit der Entität „HasOS Design“. Hier nur für diese Karte abweichen.' : s.name === 'popup_als_karte' ? 'Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard.' : undefined);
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
if (!customElements.get('hasos-farben-editor')) customElements.define('hasos-farben-editor', HasosFarbenEditor);

/* Gleiche Abschnitte in allen Editoren: Rahmen mit Überschrift */
const hfBox = (titel, ...kinder) => {
  const d = document.createElement('div');
  d.className = 'hf-box';
  d.style.cssText = 'display:block;border:1px solid var(--divider-color,rgba(127,127,127,.25));border-radius:14px;padding:12px;margin:0 0 14px';
  if (titel) {
    const h = document.createElement('h3');
    h.textContent = titel;
    h.style.cssText = 'margin:0 0 10px;font-size:15px;font-weight:600';
    d.append(h);
  }
  d.append(...kinder);
  const h3 = d.querySelector('h3');
  if (h3) h3.style.cssText = 'margin:0 0 10px;font-size:15px;font-weight:600';
  return d;
};
/* Wie ha-form, aber je Gruppe ein Abschnitt: lose Felder unter „Allgemein“, jede Ausklapp-Gruppe unter ihrem Titel */
class HasosBoxForm extends HTMLElement {
  constructor() {
    super();
    this._f = [];
    /* läuft vor den Listenern des Editors: alle Abschnitte auf denselben Stand bringen */
    this.addEventListener('value-changed', (e) => { this.data = e.detail.value; });
  }
  set hass(h) { this._hass = h; this._f.forEach((f) => { f.hass = h; }); }
  set data(d) { this._data = d; this._f.forEach((f) => { f.data = d; }); }
  get data() { return this._data; }
  /* manche Editoren setzen die Beschriftung erst nach dem Schema */
  set computeLabel(fn) { this._label = fn; this._f.forEach((f) => { f.computeLabel = fn; }); }
  set computeHelper(fn) { this._helfer = fn; this._f.forEach((f) => { f.computeHelper = fn; }); }
  set schema(s) {
    const lose = s.filter((x) => !(x.type === 'expandable' && x.flatten));
    const gruppen = [...(lose.length ? [['Allgemein', lose]] : []), ...s.filter((x) => x.type === 'expandable' && x.flatten).map((x) => [x.title, x.schema])];
    const stand = gruppen.map((g) => g[0]).join('|');
    if (stand !== this._stand) {
      /* nur bei neuen Abschnitten neu bauen, sonst verliert das Eingabefeld den Fokus */
      this._stand = stand;
      this._f = gruppen.map(() => document.createElement('ha-form'));
      this.replaceChildren(...gruppen.map((g, i) => hfBox(g[0], this._f[i])));
    }
    this._f.forEach((f, i) => {
      f.computeLabel = this._label;
      f.computeHelper = this._helfer;
      if (this._hass) f.hass = this._hass;
      f.schema = gruppen[i][1];
      if (this._data) f.data = this._data;
    });
  }
}
if (!customElements.get('hasos-box-form')) customElements.define('hasos-box-form', HasosBoxForm);
/* ===== Designs (HasOS Modern, IOS, Tec, Silence, Signal) =====
 * „HasOS Modern“ ist das bisherige Aussehen und bleibt unverändert (es wird nichts umgeschrieben).
 * Die anderen Designs schreiben die CSS-Regeln der HasOS-Karten und ihrer Pop-ups beim Anzeigen um
 * (Ecken, Farben, Schrift, Rahmen) und setzen die Home-Assistant-Theme-Variablen, damit sich auch
 * fremde Karten (alles, was ha-card und die üblichen Theme-Variablen nutzt) anpassen.
 * Gewählt wird zentral über die Entität „HasOS Design“ (select) der Integration oder pro Karte (Option design). */
const HD_DESIGNS = {
  modern: null,
  /* Silence: ruhig und neutral, flache Kacheln, leichtere Schrift; nur Fehler sind kräftig rot */
  silence: {
    name: 'HasOS Silence',
    seite: '#151515', seiteFarbe: '#151515', flaeche: '#1d1d1d', deck: '#1d1d1d', popup: '#191919',
    tinte: [230, 229, 227], text: '#e6e5e3', text2: '#8f8d89', akzent: '#e6e5e3', akzentText: '#151515',
    rand: '#2a2a2a', radius: (n) => (n >= 999 ? n : n >= 20 ? 10 : Math.min(n, 6)), schrift: null,
    duenn: false, umranden: true, randBreite: '1px', schatten: 'none', kartenRadius: 10, flach: true, maxGewicht: 500,
    alarm: { warn: '1px solid #6b5d40', warnBg: '#2e2a20', warnText: '#d8c49a', err: '#e03131', errText: '#fff' },
    fehler: '#e03131',
    palette: { rot: '#b99a9a', orange: '#b9a27a', gelb: '#c8bfa4', gruen: '#8fae97', cyan: '#96aeb5', blau: '#9aa3b5', lila: '#a8a2b5', pink: '#b99a9a' },
  },
  tec: {
    name: 'HasOS Tec',
    seite: 'linear-gradient(rgba(79,195,247,.025) 1px, transparent 1px) 0 0 / 100% 4px, #08121a',
    seiteFarbe: '#08121a', flaeche: '#0c1922', deck: '#0c1922', popup: '#0a1720',
    tinte: [79, 195, 247], text: '#a9e2ff', text2: '#5f8ba3', akzent: '#4fc3f7', akzentText: '#03121b',
    rand: 'rgba(79,195,247,.32)', radius: (n) => (n >= 999 ? 2 : Math.min(n, 2)), schrift: "'Share Tech Mono','Roboto Mono',ui-monospace,'Cascadia Mono',Consolas,monospace",
    duenn: false, umranden: true, randBreite: '1px', schatten: 'none', eckig: true, pastell: true,
    palette: { rot: '#ff6a5f', orange: '#ffa43a', gelb: '#ffd54a', gruen: '#42e0a0', cyan: '#4fc3f7', blau: '#4fc3f7', lila: '#8ea8ff', pink: '#ff7aa8' },
  },
  /* Signal: Hintergründe und Kachel-Verlauf wie Modern, volle Kacheln ohne Verlauf, kräftige Signalfarben, Warnungen als Rahmen (alarm) */
  signal: {
    name: 'HasOS Signal',
    seite: '#111111', seiteFarbe: '#111111', flaeche: '#141414', deck: '#141414', popup: '#141414', glowWieModern: true,
    tinte: [255, 255, 255], text: '#ffffff', text2: '#9aa1ad', akzent: '#7b80ff', akzentText: '#ffffff',
    rand: '#2d2d2d', radius: (n) => (n >= 999 ? n : n >= 20 ? 20 : n), schrift: null,
    duenn: false, umranden: true, randBreite: '1px', schatten: 'none', kartenRadius: 20, flach: true, gelbAb: 38, /* Lampen-Gelb bleibt gelb, Orange heißt Warnung */
    alarm: { warn: '2px solid #ffa51f', warnBg: '#ffa51f', warnText: '#1a1000', err: '#ff4d5e', errText: '#1d0005' },
    palette: { rot: '#ff4d5e', orange: '#ffa51f', gelb: '#ffd45c', gruen: '#3ddc84', cyan: '#6fc3ff', blau: '#7b80ff', lila: '#b48cff', pink: '#ff7aa8' },
  },
  ios: {
    name: 'HasOS IOS',
    seite: 'radial-gradient(55% 65% at 8% 85%, rgba(110,50,170,.95) 0%, transparent 70%), radial-gradient(50% 60% at 88% 15%, rgba(200,70,50,.9) 0%, transparent 70%), radial-gradient(55% 60% at 70% 95%, rgba(170,40,90,.85) 0%, transparent 70%), radial-gradient(45% 50% at 35% 10%, rgba(60,70,170,.8) 0%, transparent 70%), linear-gradient(150deg, #2b2160, #4a2a72 40%, #6e2853 72%, #9c3b2c) fixed',
    seiteFarbe: '#3a2660', flaeche: 'rgba(24,20,38,.58)', deck: '#1b1729', popup: 'rgba(26,21,40,.86)',
    tinte: [255, 255, 255], text: '#ffffff', text2: 'rgba(255,255,255,.72)', akzent: '#ff7a1f', akzentText: '#ffffff',
    rand: 'rgba(255,255,255,.10)', radius: (n) => (n >= 999 || n < 6 ? n : Math.min(40, Math.round(n * 1.45))), schrift: null,
    duenn: false, umranden: false, randBreite: '0px', schatten: '0 12px 32px rgba(0,0,0,.28)', glas: true, kartenRadius: 40,
    palette: { rot: '#ff453a', orange: '#ff9f0a', gelb: '#ffd60a', gruen: '#30d158', cyan: '#64d2ff', blau: '#0a84ff', lila: '#bf5af2', pink: '#ff375f' },
  },
};
const HD_NAMEN = { modern: 'HasOS Modern', ios: 'HasOS IOS', tec: 'HasOS Tec', silence: 'HasOS Silence', signal: 'HasOS Signal' };
const hdSchluessel = (v) => {
  const s = String(v || '').toLowerCase().replace(/^hasos\s*/, '').trim();
  return Object.prototype.hasOwnProperty.call(HD_DESIGNS, s) ? s : null;
};

/* Farbe zerlegen: [r, g, b, a] oder null */
const hdTeile = (s) => {
  let m = /^#([0-9a-f]{3,8})$/i.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((x) => x + x).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s);
  if (m) {
    let a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], isNaN(a) ? 1 : a];
  }
  return null;
};
const hdRgba = (rgb, a) => (a >= 0.999 ? `rgb(${rgb.join(',')})` : `rgba(${rgb.join(',')},${+a.toFixed(3)})`);
const hdTon = (r, g, b) => {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
  if (!c) return 0;
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
};
const hdMisch = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));

/* Eine Farbe ins Design übersetzen. prop = CSS-Eigenschaft (für Text- und Hintergrund-Unterscheidung) */
const hdFarbe = (s, d, prop) => {
  const t = hdTeile(s);
  if (!t) return s;
  const [r, g, b, a] = t;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const bunt = (max - min) / 255;
  /* Creme-Akzent */
  if (Math.abs(r - 241) < 12 && Math.abs(g - 237) < 12 && Math.abs(b - 228) < 14) {
    const ak = hfRgb(d.akzent);
    return hdRgba(ak, a);
  }
  if (bunt > 0.12) {
    const h = hdTon(r, g, b);
    if (d.palette) {
      /* feste Palette je Design: Farbton wird einem Eintrag zugeordnet, Helligkeit bleibt sinnvoll */
      const P = d.palette;
      const rot = h < 16 || h >= 345;
      /* Silence: Rot nur für echte Fehler (kräftiges Rot), sonst gedeckte Töne */
      if (d.fehler && rot) return hdRgba(hfRgb(bunt > 0.45 && (h < 9 || h > 345) ? d.fehler : P.pink), a);
      const f = rot ? P.rot : h < (d.gelbAb || 48) ? P.orange : h < 68 ? P.gelb : h < 165 ? P.gruen : h < 195 ? P.cyan : h < 245 ? P.blau : h < 290 ? P.lila : P.pink;
      const pr = hfRgb(f);
      if (/-verlauf$/.test(prop) && d.flach) return d.deck;
      if (/-verlauf$/.test(prop)) return d.glas ? d.popup : hdRgba(hdMisch(hfRgb(d.deck), pr, Math.min(0.32, L * 0.6)), a); /* Farbverläufe als Fläche (z. B. Wetterfarbe) */
      if (bunt < 0.6 && L < 0.3) return hdRgba(hdMisch(hfRgb(d.deck), pr, Math.min(1, L * 2.4)), a); /* dunkle Tönung (z. B. Icon-Hintergrund) */
      if (bunt < 0.3 && /background|^--.*(bg|hintergrund|pop|kachel)/.test(prop)) return hdRgba(hdMisch(hfRgb(d.deck), pr, Math.min(0.35, L * 0.7)), a); /* gedeckte Flächen (z. B. Wetterfarbe) */
      if (L > 0.75 && d.pastell) return hdRgba(hdMisch(pr, [255, 255, 255], 0.35), a);
      return hdRgba(pr, a);
    }
    return s; /* Modern: Status- und Grafikfarben bleiben */
  }
  const hinter = /background|^--.*(bg|block|hintergrund|pop|kachel|track|inner)/.test(prop);
  if (a < 0.999 && !(hinter && a >= 0.6 && L > 0.04)) {
    if (L > 0.55) return hdRgba(d.tinte, a); /* helle Schleier: Blöcke, Rahmen, Zweittext */
    if (d.abdunkeln && /background/.test(prop) && a >= 0.25) return hdRgba([r, g, b], a * d.abdunkeln);
    return s; /* Schatten, Abdunkelung */
  }
  if (L > 0.8) return hdRgba(hfRgb(d.text) || [255, 255, 255], 1);
  if (/-verlauf$/.test(prop) && d.glas) return d.popup;
  if (L > 0.42 && !/-verlauf$/.test(prop) && !(hinter && L < 0.6)) return d.text2; /* mittelgraue Flächen (Balken-Spuren) bleiben dunkel */
  const deck = hfRgb(d.deck) || [20, 20, 20];
  const grund = hinter ? (hdTeile(d.flaeche) || hdTeile(d.deck) || [deck[0], deck[1], deck[2], 1]) : [...deck, 1];
  const neu = hdMisch(grund.slice(0, 3), d.tinte, Math.min(/-verlauf$/.test(prop) ? 0.12 : 0.55, Math.max(0, L - (hinter ? 0.19 : 0.11)) * 1.7));
  return hdRgba(neu, (hinter ? grund[3] : 1) * a);
};
const HD_FARB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)/g;
/* HA-Theme-Variablen, die im Design feste Werte haben (so hängt das Aussehen nicht vom gerade aktiven Theme ab) */
const hdVarWert = (name, d) => ({
  'ha-card-background': d.flaeche, 'card-background-color': d.deck, 'secondary-background-color': d.deck,
  'primary-background-color': d.seiteFarbe, 'ha-dialog-surface-background': d.deck, 'mdc-theme-surface': d.deck,
  'primary-text-color': d.text, 'secondary-text-color': d.text2, 'disabled-text-color': d.text2,
  'divider-color': d.rand, 'ha-card-border-color': d.rand,
  'primary-color': d.akzent, 'accent-color': d.akzent, 'text-primary-color': d.akzentText,
}[name]);
const hdVars = (w, d) => {
  let out = '', i = 0;
  while (i < w.length) {
    const j = w.indexOf('var(', i);
    if (j < 0) { out += w.slice(i); break; }
    out += w.slice(i, j);
    let tiefe = 0, k = j;
    for (; k < w.length; k++) { if (w[k] === '(') tiefe++; else if (w[k] === ')' && --tiefe === 0) break; }
    const inner = w.slice(j + 4, k);
    const m = /^\s*--([\w-]+)/.exec(inner);
    const fest = m && hdVarWert(m[1], d);
    out += fest ? fest : w.slice(j, k + 1);
    i = k + 1;
  }
  return out;
};
const hdWert = (prop, wert, d) => {
  const p = prop.toLowerCase();
  if (/akzent-text|accent-text/.test(p)) return wert.replace(HD_FARB_RE, () => d.akzentText);
  let w = wert;
  if (p === 'font-weight' && d.maxGewicht && parseInt(w, 10) > d.maxGewicht) w = w.replace(/\d+/, d.maxGewicht);
  if (/radius/.test(p)) w = w.replace(/(-?\d*\.?\d+)px/g, (_, n) => `${d.radius(parseFloat(n))}px`);
  if (p === 'font-family' && d.schrift) w = d.schrift + (/!important/.test(w) ? ' !important' : '');
  if (/(^|-)(color|background|fill|stroke|border|outline|shadow|bg|block|rand|text|akzent|accent|hintergrund|pop|kachel|track|inner|stop-color)|^--/.test(p)) {
    const pp = p.startsWith('--') && /linear-gradient\(/.test(w) ? p + '-verlauf' : p;
    w = w.replace(HD_FARB_RE, (f) => hdFarbe(f, d, pp));
  }
  if (w.includes('var(--')) w = hdVars(w, d);
  return w;
};
/* Deklarationen „a: b; c: d“ umschreiben, dazu Regel-Zusätze (Rahmen um Blöcke, dünne große Zahlen, Glas) */
const hdDekl = (body, d) => {
  let istBlock = false, hatRand = false, gross = 0, schwer = false;
  const out = body.replace(/(^|[;{])(\s*)(--[\w-]+|[a-zA-Z-]+)(\s*:\s*)([^;{}]*)/g, (m, vor, ws, prop, sep, wert) => {
    const p = prop.toLowerCase();
    if ((p === 'background' || p === 'background-color') && (/var\(--[\w-]*(block|pill|chip)/i.test(wert) || /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0?\.(0[2-9]|1\d?)\s*\)/.test(wert))) istBlock = true;
    if (p === 'border' || p === 'border-width' || p === 'outline') hatRand = true;
    if (p === 'font-size') { const n = parseFloat(wert); if (/px/.test(wert)) gross = n; }
    if (p === 'font-weight' && parseInt(wert, 10) >= 500) schwer = true;
    /* der Kachel-Verlauf aus hfGlow bleibt, sonst wird sein Creme zum blauen Akzent */
    const glow = d.glowWieModern ? (wert.match(/^\s*radial-gradient\(120% 90% at .*?transparent 60%\)/) || [''])[0] : '';
    return vor + ws + prop + sep + glow + hdWert(p, wert.slice(glow.length), d);
  });
  let extra = '';
  if (istBlock && !hatRand && d.umranden) extra += `;box-shadow:${d.blockRand || `inset 0 0 0 ${d.randBreite} ${d.rand}`}`;
  if (istBlock && d.glas) extra += ';backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2)';
  if (d.duenn && gross >= 26 && schwer) extra += ';font-weight:300';
  if (!extra) return out;
  return out.replace(/;?\s*$/, '') + extra;
};
const hdCssCache = new Map();
const hdCss = (css, key, d) => {
  const ck = key + '\u0000' + css;
  let r = hdCssCache.get(ck);
  if (r !== undefined) return r;
  r = css.replace(/([^{}]*)\{([^{}]*)\}/g, (m, sel, body) => {
    /* Glas: jedes Pop-up-Fenster (auch Unter-Pop-ups) bekommt dieselbe dichte Glasfläche, jede Abdunkelung dieselbe Unschärfe */
    const fenster = d.glas && !/@/.test(sel) && sel.split(',').some((x) => /(dlg|dialog|fenster|popup|sheet|modal)[\w-]*$/i.test(x.trim().split(/[\s>+~]+/).pop().replace(/:[\w-]+(\([^)]*\))?/g, '')));
    let neu = hdDekl(body, fenster ? (d.__alsPopup || (d.__alsPopup = { ...d, flaeche: d.popup })) : d);
    if (d.glas && /background/.test(body) && !/@/.test(sel)) {
      if (fenster) { /* nichts weiter */ }
      else if (/(^|[\s.,>])(sub)?(ov|overlay|backdrop|bd)(\.show)?\s*$/i.test(sel.trim().split(',').pop()) && /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0?\.[1-9]/.test(body) && !/backdrop-filter/.test(body)) neu = neu.replace(/;?\s*$/, '') + ';backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)';
    }
    return `${sel}{${neu}}`;
  });
  if (hdCssCache.size > 3000) hdCssCache.clear();
  hdCssCache.set(ck, r);
  return r;
};
const hdInline = (s, d) => hdDekl(';' + s, d).slice(1);

/* Warnrahmen (data-alarm="err|warn" auf ha-card) und Zusatzzeilen (<hd-mehr>): nur Designs mit alarm zeigen sie */
const hfAlarm = (card, stufe) => { if (stufe) card.setAttribute('data-alarm', stufe); else card.removeAttribute('data-alarm'); };
const hfMehr = (html, art = '') => (html ? `<hd-mehr class="${art}" style="display:none">${html}</hd-mehr>` : '');
const hdAlarmCss = ({ alarm: a }) => `
ha-card[data-alarm=err]{border:2px solid ${a.err}!important}
ha-card[data-alarm=warn]{border:${a.warn}!important}
hd-mehr[hidden]{display:none!important}
hd-mehr:not([hidden]){display:flex!important}
hd-mehr{flex:none;flex-wrap:wrap;gap:4px 6px;min-width:0;max-width:100%;box-sizing:border-box;overflow:hidden;font-size:12px;font-weight:600;line-height:1.3;position:relative}
hd-mehr>span{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:7px;background:rgba(255,255,255,.09);white-space:nowrap;--mdc-icon-size:14px}
hd-mehr.err,hd-mehr.warn{padding:4px 8px;border-radius:8px;font-weight:700;align-items:center;--mdc-icon-size:15px}
hd-mehr.err,hd-mehr>span.err{background:${a.err};color:${a.errText}}
hd-mehr.warn,hd-mehr>span.warn{background:${a.warnBg};color:${a.warnText}}
.nochips hd-mehr.stunden,.nostunden hd-mehr.stunden{display:none!important}
hd-mehr.stunden{flex-wrap:nowrap;width:100%;justify-content:space-between}
hd-mehr.stunden>span{flex:1;flex-direction:column;gap:1px;padding:4px 0}
`;

/* Zusatz-Stil je Design für jede HasOS-Karte und jedes Pop-up */
const hdKR = (d) => d.kartenRadius || d.radius(24);
const hdZusatz = (d) => `:host{--ha-card-border-radius:${hdKR(d)}px;${d.schrift ? `font-family:${d.schrift};` : ''}}
ha-card{border-radius:${hdKR(d)}px!important;${d.kartenRand ? 'border:none!important;' : d.umranden ? `border:${d.randBreite} solid ${d.rand}!important;` : 'border:none!important;'}box-shadow:${d.kartenRand ? d.kartenRand + ', ' : ''}${d.schatten}!important;${d.glas ? 'backdrop-filter:blur(18px) saturate(1.25);-webkit-backdrop-filter:blur(18px) saturate(1.25);' : ''}}
${d.eckig ? 'svg text,.titel,.name,h1,h2,h3{letter-spacing:.04em}' : ''}${d.alarm ? hdAlarmCss(d) : ''}`;

/* Gemeinsamer Zustand (eine Instanz pro Seite, auch wenn der Baustein mehrfach geladen ist) */
const HD = (window.__hasosDesign = window.__hasosDesign || { dateien: new Set(), roots: new Set(), global: 'modern', letzte: null, vars: null, blaetter: {}, an: false });
try {
  const st = new Error().stack || '';
  const m = st.match(/(?:https?|file|blob):\/\/[^\s)]+?\.m?js/);
  if (m) HD.dateien.add(m[0].replace(/[?#].*$/, ''));
} catch (e) { /* ohne Stack nur die Karten selbst */ }

const hdIstFremd = (host) => /^(ha-|hui-|mwc-|md-|paper-|state-|hass-|more-info|op-|mushroom-|button-card)/i.test(host.localName || '');
const hdVonUns = () => {
  try { const st = new Error().stack || ''; for (const f of HD.dateien) if (st.includes(f)) return true; } catch (e) { /* */ }
  return false;
};
/* Design, das ein Home-Assistant-Theme „HasOS …“ über die Variable --hasos-design mitbringt (gilt auch pro Ansicht) */
const hdThemeVon = (el) => {
  try { return hdSchluessel(getComputedStyle(el).getPropertyValue('--hasos-design')); } catch (e) { return null; }
};
/* Karte, in deren DOM die Wurzel liegt (z. B. Pop-up als Karte) – sonst die Karte, die das Pop-up geöffnet hat */
const hdKarteImDom = (root) => {
  if (root.__hdDomKarte && root.__hdDomKarte.isConnected) return root.__hdDomKarte;
  let n = root.host, i = 0;
  while (n && i++ < 60) {
    if (n.constructor && n.constructor.prototype && n.constructor.prototype.__hdKarte) { root.__hdDomKarte = n; return n; }
    n = n.parentNode || n.host;
  }
  return null;
};
const hdDesignVon = (root) => {
  const k = hdKarteImDom(root) || root.__hdKarte;
  const eigen = k && k.__hdCfg && hdSchluessel(k.__hdCfg);
  if (eigen) return eigen;
  const t = k && k.isConnected ? hdThemeVon(k) : null;
  return t || HD.global || 'modern';
};
const hdBlatt = (key) => {
  if (!HD.blaetter[key]) { try { HD.blaetter[key] = new CSSStyleSheet(); HD.blaetter[key].replaceSync(hdZusatz(HD_DESIGNS[key])); } catch (e) { HD.blaetter[key] = null; } }
  return HD.blaetter[key];
};
const hdStil = (el, key, d) => {
  const t = el.textContent;
  if (el.__hdOut === undefined || t !== el.__hdOut) el.__hdOrig = t;
  const neu = d ? hdCss(el.__hdOrig, key, d) : el.__hdOrig;
  if (neu !== t) { el.__hdOut = neu; el.textContent = neu; } else el.__hdOut = t;
};
const hdAttr = (el, key, d) => {
  const s = el.getAttribute('style');
  if (s !== null) {
    if (el.__hdSOut === undefined || s !== el.__hdSOut) el.__hdSOrig = s;
    const neu = d ? hdInline(el.__hdSOrig, d) : el.__hdSOrig;
    el.__hdSOut = neu;
    if (neu !== s) el.setAttribute('style', neu);
  }
  for (const a of ['fill', 'stroke', 'stop-color']) {
    const v = el.getAttribute(a);
    if (v === null) continue;
    const k = '__hdA' + a;
    if (el[k + 'Out'] === undefined || v !== el[k + 'Out']) el[k] = v;
    const neu = d ? el[k].replace(HD_FARB_RE, (f) => hdFarbe(f, d, a)) : el[k];
    el[k + 'Out'] = neu;
    if (neu !== v) el.setAttribute(a, neu);
  }
};
const hdKnoten = (n, key, d) => {
  if (n.nodeType !== 1) return;
  if (n.localName === 'style') { hdStil(n, key, d); return; }
  hdAttr(n, key, d);
  n.querySelectorAll('style').forEach((s) => hdStil(s, key, d));
  n.querySelectorAll('[style],[fill],[stroke],[stop-color]').forEach((e) => hdAttr(e, key, d));
};
const hdDurchgang = (root) => {
  const key = hdDesignVon(root);
  const d = HD_DESIGNS[key];
  root.__hdKey = key;
  root.__hdLaeuft = true;
  try {
    [...root.children].forEach((n) => hdKnoten(n, key, d));
    if (root.host && !root.host.__hdKarteSelbst) hdAttr(root.host, key, d);
    const alle = (root.adoptedStyleSheets || []).filter((b) => !Object.values(HD.blaetter).includes(b));
    const b = d ? hdBlatt(key) : null;
    root.adoptedStyleSheets = b ? [...alle, b] : alle;
  } finally { root.__hdLaeuft = false; }
};
const hdBeobachte = (root) => {
  if (root.__hdMo || !window.MutationObserver) return;
  HD.roots.add(new WeakRef(root));
  root.__hdMo = new MutationObserver((liste) => {
    const key = hdDesignVon(root);
    if (key !== root.__hdKey) { hdDurchgang(root); return; }
    const d = HD_DESIGNS[key];
    if (!d && key === 'modern' && root.__hdNieAnders) return;
    for (const m of liste) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => hdKnoten(n, key, d));
      else if (m.type === 'characterData') { const p = m.target.parentNode; if (p && p.localName === 'style') hdStil(p, key, d); }
      else if (m.type === 'attributes' && m.target.nodeType === 1) hdAttr(m.target, key, d);
    }
  });
  root.__hdMo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke', 'stop-color'] });
  /* Pop-up-Rahmen setzen ihre Farben oft als style am Host-Element (außerhalb der Schatten-Wurzel) */
  if (root.host && !(root.host.constructor && root.host.constructor.prototype && root.host.constructor.prototype.__hdKarte)) root.__hdMo.observe(root.host, { attributes: true, attributeFilter: ['style'] });
  else if (root.host) root.host.__hdKarteSelbst = true;
  root.__hdNieAnders = hdDesignVon(root) === 'modern';
  hdDurchgang(root);
};
const hdAlle = () => {
  for (const w of [...HD.roots]) {
    const r = w.deref();
    if (!r) { HD.roots.delete(w); continue; }
    r.__hdNieAnders = false;
    if (hdDesignVon(r) !== r.__hdKey) hdDurchgang(r);
  }
};
/* Home-Assistant-Theme-Variablen für fremde Karten (nur wenn nicht Modern) */
const HD_VARS = (d) => ({
  '--ha-card-background': d.flaeche, '--card-background-color': d.deck, '--ha-card-border-radius': `${hdKR(d)}px`,
  '--ha-card-border-color': d.umranden && !d.kartenRand ? d.rand : 'transparent', '--ha-card-border-width': d.umranden && !d.kartenRand ? d.randBreite : '0px', '--ha-card-box-shadow': d.kartenRand ? `${d.kartenRand}, ${d.schatten}` : d.schatten,
  '--primary-color': d.akzent, '--accent-color': d.akzent, '--mdc-theme-primary': d.akzent, '--mdc-theme-secondary': d.akzent,
  '--primary-text-color': d.text, '--secondary-text-color': d.text2, '--text-primary-color': d.akzentText, '--text-accent-color': d.akzentText,
  '--primary-background-color': d.seiteFarbe, '--secondary-background-color': d.deck, '--lovelace-background': d.seite, '--view-background': d.seite,
  '--divider-color': d.rand, '--state-icon-color': d.fehler ? d.text2 : d.akzent, '--state-active-color': d.akzent, '--state-inactive-color': d.text2, '--paper-item-icon-color': d.text2, '--sidebar-background-color': d.seiteFarbe,
  '--app-header-background-color': d.seiteFarbe, '--app-header-text-color': d.text, '--mdc-theme-surface': d.deck, '--ha-dialog-surface-background': d.deck,
  '--ha-card-header-color': d.text, '--ha-font-family-body': d.schrift || undefined, '--ha-font-family-heading': d.schrift || undefined, '--paper-font-common-base_-_font-family': d.schrift || undefined,
  '--ha-dialog-border-radius': `${d.radius(28)}px`, '--ha-border-radius-lg': `${d.radius(12)}px`, '--ha-border-radius-md': `${d.radius(8)}px`,
});
const hdSeite = (key) => {
  const html = document.documentElement;
  if (HD.vars) { for (const [k, v] of Object.entries(HD.vars)) { if (v === null) html.style.removeProperty(k); else html.style.setProperty(k, v); } HD.vars = null; }
  const d = HD_DESIGNS[key];
  HD.vars = {};
  /* Modern: fremde Karten bekommen nur die gleichen Ecken wie die HasOS-Kacheln */
  for (const [k, v] of Object.entries(d ? HD_VARS(d) : { '--ha-card-border-radius': '24px' })) {
    if (v === undefined) continue;
    HD.vars[k] = html.style.getPropertyValue(k) || null;
    html.style.setProperty(k, v);
  }
};
const hdGlobalAus = (hass) => {
  const st = hass && hass.states;
  if (!st) return null;
  let s = st['select.hasos_design'];
  if (!s || !s.attributes || !s.attributes.hasos_design) {
    if (!HD.eid || !st[HD.eid]) HD.eid = Object.keys(st).find((e) => e.startsWith('select.') && st[e].attributes && st[e].attributes.hasos_design) || null;
    s = HD.eid ? st[HD.eid] : s;
  }
  return s ? hdSchluessel(s.state) : null;
};
/* seite=false: Ein Theme „HasOS …“ ist aktiv und setzt die Seitenwerte selbst */
const hdSetzeGlobal = (key, seite = true) => {
  key = key || 'modern';
  const ein = seite ? key : '';
  if (key === HD.global && HD.an && ein === HD.seiteKey) return;
  HD.global = key;
  HD.an = true;
  HD.seiteKey = ein;
  if (seite) hdSeite(key); else hdSeiteAus();
  hdAlle();
};
const hdSeiteAus = () => {
  const html = document.documentElement;
  if (HD.vars) { for (const [k, v] of Object.entries(HD.vars)) { if (v === null) html.style.removeProperty(k); else html.style.setProperty(k, v); } HD.vars = null; }
};
/* Die Designs als echte Home-Assistant-Themes anbieten (Profil, Ansicht „Design“, Dashboard) */
const hdThemaWerte = (key) => {
  const d = HD_DESIGNS[key];
  const out = { 'hasos-design': key };
  for (const [k, v] of Object.entries(d ? HD_VARS(d) : { '--ha-card-border-radius': '24px' })) if (v !== undefined) out[k.replace(/^--/, '')] = v;
  return out;
};
const hdThemenEintragen = (h) => {
  const t = h && h.themes && h.themes.themes;
  if (!t || typeof t !== 'object') return false;
  let neu = false;
  for (const key of Object.keys(HD_DESIGNS)) {
    const name = HD_NAMEN[key];
    if (!t[name]) { t[name] = hdThemaWerte(key); neu = true; }
  }
  return neu;
};
const hdThemaPruefen = (karte) => {
  const t = hdThemeVon(document.documentElement);
  const ct = hdThemeVon(karte);
  if (t !== HD.themeHtml || ct !== karte.__hdTheme) {
    HD.themeHtml = t;
    karte.__hdTheme = ct;
    hdSetzeGlobal(t || HD.entitaet || 'modern', !t);
    hdAlle();
  }
};
if (!HD.patch) {
  HD.patch = true;
  const orig = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (...a) {
    const root = orig.apply(this, a);
    try {
      const karte = this.constructor && this.constructor.prototype && this.constructor.prototype.__hdKarte;
      if (karte || (!hdIstFremd(this) && hdVonUns())) {
        root.__hdKarte = karte ? this : HD.letzte;
        queueMicrotask(() => hdBeobachte(root));
      }
    } catch (e) { /* nie die Seite stören */ }
    return root;
  };
  /* Pop-ups gehören zur Karte, die zuletzt angetippt wurde */
  const merke = (e) => {
    for (const n of e.composedPath ? e.composedPath() : []) {
      if (n && n.constructor && n.constructor.prototype && n.constructor.prototype.__hdKarte) { HD.letzte = n; return; }
      if (n && n.host === undefined && n.__hdKarte) { HD.letzte = n.__hdKarte; return; }
    }
  };
  document.addEventListener('pointerdown', merke, true);
  document.addEventListener('click', merke, true);
  document.addEventListener('keydown', merke, true);
}
function hfDesign(K) {
  const P = K.prototype;
  if (Object.prototype.hasOwnProperty.call(P, '__hdKarte')) return;
  P.__hdKarte = true;
  const finde = (name) => { for (let p = P; p; p = Object.getPrototypeOf(p)) { const d = Object.getOwnPropertyDescriptor(p, name); if (d) return d; } return null; };
  const sc = finde('setConfig');
  if (sc && sc.value) P.setConfig = function (cfg, ...a) {
    const vor = this.__hdCfg;
    this.__hdCfg = cfg && cfg.design && cfg.design !== 'global' ? cfg.design : null;
    const r = sc.value.call(this, cfg, ...a);
    if (vor !== this.__hdCfg) hdAlle();
    return r;
  };
  const hs = finde('hass');
  if (hs && hs.set) Object.defineProperty(P, 'hass', {
    configurable: true, enumerable: hs.enumerable, get: hs.get,
    set(h) {
      HD.entitaet = hdGlobalAus(h) || null;
      const neu = hdThemenEintragen(h);
      if (neu && !HD.themenGemeldet) {
        /* Gespeichertes Theme „HasOS …“ war beim Start noch unbekannt: Home Assistant bitten, es neu anzuwenden */
        HD.themenGemeldet = true;
        const name = (h.selectedTheme && h.selectedTheme.theme) || (h.themes && h.themes.theme);
        if (name && /^HasOS /.test(name)) setTimeout(() => { try { document.querySelector('home-assistant').dispatchEvent(new CustomEvent('settheme', { detail: { theme: name } })); } catch (e) { /* ignorieren */ } }, 300);
      }
      const t = hdThemeVon(document.documentElement);
      HD.themeHtml = t;
      hdSetzeGlobal(t || HD.entitaet || 'modern', !t);
      hs.set.call(this, h);
      const ver = (h.selectedTheme && h.selectedTheme.theme) + '|' + (h.themes && h.themes.theme) + '|' + (h.themes && h.themes.darkMode);
      if (ver !== this.__hdThemaVer) {
        this.__hdThemaVer = ver;
        setTimeout(() => hdThemaPruefen(this), 80);
        setTimeout(() => hdThemaPruefen(this), 500);
      }
    },
  });
}
/* ===== Pop-up als Karte (Schalter popup_als_karte) =====
 * Ist der Schalter an, wird die Kachel ausgeblendet und der Inhalt des Pop-ups liegt direkt als Karte im Dashboard.
 * Das Pop-up wird dabei ganz normal von der Karte geöffnet, nur an eine andere Stelle gesetzt und ohne Hintergrund-Abdunkelung
 * und Schließen-Knopf dargestellt. Bei ausgeschaltetem Schalter ändert sich nichts.
 * Aufruf je Karte: hfEinbetten(Klasse, { open: (k) => k._oeffnen(), sperre: [[Klasse.prototype, '_schliessen', (p) => p]], css: HF_EINB_CSS.overlay }) */
const HF_EINB_CSS = {
  /* Pop-up mit .overlay > .fenster */
  overlay: `:host{display:block;height:100%}
.overlay{position:relative!important;inset:auto!important;z-index:auto!important;display:block!important;padding:0!important;height:100%;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;opacity:1!important;transition:none!important}
.fenster{width:100%!important;max-height:100%!important;min-height:100%;box-sizing:border-box;transform:none!important;box-shadow:none!important;transition:none!important;border-radius:28px!important}
button[data-akt="zu"],.zu-m,.zu-d{display:none!important}
.detail,.frage{zoom:calc(1 / var(--he-z,1))}`,
  /* Pop-up mit .backdrop > .dlg (Server, Paket) */
  backdrop: `:host{display:block;height:100%}
.backdrop{position:relative!important;inset:auto!important;z-index:auto!important;display:block!important;padding:0!important;height:100%;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important}
.dlg{width:100%!important;max-height:100%!important;min-height:100%;box-sizing:border-box;animation:none!important;box-shadow:none!important;border-radius:28px!important}
.hbtn.close{display:none!important}
.dt-back,.cf-back,.od-back{zoom:calc(1 / var(--he-z,1))}`,
  /* Claude-Nutzung: .bd > .dlg */
  bd: `:host{display:block;height:100%}
.bd{position:relative!important;inset:auto!important;z-index:auto!important;display:block!important;height:100%;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important}
.dlg{width:100%!important;max-height:100%!important;min-height:100%;box-sizing:border-box;animation:none!important;box-shadow:none!important;border-radius:28px!important}
.x{display:none!important}
.dlg{display:flex!important;flex-direction:column}
.dlg>.grid{flex:1 1 auto}`,
  /* Raum, Energie-Fluss: eigenes Pop-up-Element mit :host fixed */
  element: `:host{position:relative!important;inset:auto!important;z-index:auto!important;display:block!important;height:100%}
.backdrop[data-act="close"]{display:none!important}
.dlg:not(.tdlg){position:relative!important;left:auto!important;top:auto!important;transform:none!important;width:100%!important;max-height:100%!important;min-height:100%;box-sizing:border-box;animation:none!important;box-shadow:none!important;border-radius:28px!important}
.x[data-act="close"]{display:none!important}
.l2{position:fixed!important;z-index:9999!important;zoom:calc(1 / var(--he-z,1))}`,
  /* Wetter */
  wetter: `:host{display:block;height:100%}
.subov{z-index:9999!important;zoom:calc(1 / var(--he-z,1))}
.ov{position:relative!important;inset:auto!important;z-index:auto!important;display:block!important;padding:0!important;height:100%;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;transition:none!important}
.dlg{width:100%!important;max-height:100%!important;min-height:100%;box-sizing:border-box;opacity:1!important;transform:none!important;transition:none!important;box-shadow:none!important;border-radius:28px!important}
.x{display:none!important}`,
  /* Kamera */
  kamera: `:host{display:block;height:100%}
.schatten{display:none!important}
.fenster{position:relative!important;left:auto!important;top:auto!important;transform:none!important;opacity:1!important;width:100%!important;max-height:none!important;min-height:100%;box-sizing:border-box;box-shadow:none!important;transition:none!important;border-radius:28px!important}
.kopf .zu{display:none!important}
.vollbild{zoom:calc(1 / var(--he-z,1))}`,
};
function hfEinbetten(K, o = {}) {
  hfDesign(K);
  const P = K.prototype;
  if (Object.prototype.hasOwnProperty.call(P, '__heAktiv')) return;
  P.__heAktiv = true;
  const css = o.css || HF_EINB_CSS.overlay;
  const finde = (name) => { for (let p = P; p; p = Object.getPrototypeOf(p)) { const d = Object.getOwnPropertyDescriptor(p, name); if (d) return d; } return null; };
  const blatt = (text) => { try { const b = new CSSStyleSheet(); b.replaceSync(text); return b; } catch (e) { return null; } };
  const adoptiere = (sr, b) => { if (b && sr && !(sr.adoptedStyleSheets || []).includes(b)) sr.adoptedStyleSheets = [...(sr.adoptedStyleSheets || []), b]; };

  /* Schließen sperren, solange die Karte eingebettet ist (nur beim Entfernen der Karte darf das Pop-up weg) */
  (o.sperre || []).forEach(([proto, name, wer]) => {
    const orig = proto[name];
    if (typeof orig !== 'function' || orig.__heSperre) return;
    const neu = function (...a) {
      const k = wer(this);
      if (k && k._heAn && !k._heWeg && a[0] !== true) return undefined;
      return orig.apply(this, a);
    };
    neu.__heSperre = true;
    proto[name] = neu;
  });

  P._heRahmen = function () {
    const sr = this.shadowRoot;
    if (!sr) return false;
    if (!this._heW) { this._heW = document.createElement('div'); this._heW.className = 'hasos-einbetten'; this._heW.style.cssText = 'display:block;height:100%;position:relative'; }
    if (this._heW.parentNode !== this) this.appendChild(this._heW);
    if (!this._heKarte) this._heKarte = blatt(':host{display:block}ha-card{display:none!important}');
    adoptiere(sr, this._heKarte);
    if (!this.style.display) { this.style.display = 'block'; this._heSetD = true; }
    if (!this.style.height) { this.style.height = '100%'; this._heSetH = true; }
    if (!this._heRo && window.ResizeObserver) { this._heRo = new ResizeObserver(() => this._heBald()); this._heRo.observe(this); }
    const slot = () => { if (!sr.querySelector('slot.he-slot')) { const s = document.createElement('slot'); s.className = 'he-slot'; sr.appendChild(s); } };
    slot();
    if (!this._heMo && window.MutationObserver) { this._heMo = new MutationObserver(slot); this._heMo.observe(sr, { childList: true }); }
    return true;
  };
  P._heStil = function () {
    if (!this._heCss) this._heCss = blatt(css);
    [...this._heW.children].forEach((el) => {
      el.style.setProperty('z-index', 'auto', 'important');
      [el, ...el.querySelectorAll('*')].forEach((n) => adoptiere(n.shadowRoot, this._heCss));
      if (o.nachher) o.nachher(this, el);
    });
    this._heBald();
  };
  /* Größe: Wird die Karte kleiner oder größer gezogen, wird der Inhalt passend skaliert (0,5- bis 1,4-fach), nichts läuft über */
  P._heBald = function () {
    if (this._heRaf) return;
    this._heRaf = requestAnimationFrame(() => { this._heRaf = null; this._hePassen(); });
  };
  P._hePassen = function () {
    const w = this._heW;
    if (!this._heAn || !w || !w.childElementCount || this._hePasst) return;
    this._hePasst = true;
    const rs = w.style;
    try {
      rs.zoom = ''; rs.width = ''; rs.height = '100%'; rs.setProperty('--he-z', '1');
      const H = this.clientHeight, W = this.clientWidth;
      if (!H || !W) return;
      rs.height = 'auto';
      const nat = w.offsetHeight;
      rs.height = '100%';
      if (!nat || Math.abs(nat - H) < 3) return; /* Höhe kommt vom Inhalt (Masonry-Ansicht): nichts tun */
      let z = Math.max(0.5, Math.min(1.4, H / nat));
      const setze = () => { rs.setProperty('--he-z', String(z)); rs.zoom = String(z); rs.width = `${W / z}px`; rs.height = `${H / z}px`; };
      const passt = () => { rs.height = 'auto'; const n = w.offsetHeight; rs.height = `${H / z}px`; return n <= H / z + 1; };
      setze();
      for (let i = 0; i < 24 && z > 0.5 && !passt(); i++) { z = Math.max(0.5, Math.round((z - 0.05) * 100) / 100); setze(); }
      if (Math.abs(z - 1) < 0.02 && passt()) { rs.zoom = ''; rs.width = ''; rs.height = '100%'; rs.setProperty('--he-z', '1'); }
    } finally { this._hePasst = false; }
  };
  P._heStart = function () {
    if (!this._heAn || !this._hass || this._heLaeuft || !this.isConnected) return;
    if (!this._heRahmen()) return;
    if (this._heW.childElementCount) { this._heStil(); return; }
    this._heLaeuft = true;
    const w = this._heW, sr = this.shadowRoot, body = document.body;
    const zeige = HTMLDialogElement.prototype.showModal;
    body.appendChild = (n) => w.appendChild(n);
    sr.appendChild = (n) => w.appendChild(n);
    HTMLDialogElement.prototype.showModal = function () { return this.show(); };
    const vorher = HD.letzte;
    HD.letzte = this; /* Pop-up gehört zu dieser Karte (Design) */
    try { (o.open || ((k) => k._oeffnen()))(this); }
    catch (e) { console.error('HasOS: Pop-up als Karte', e); }
    finally {
      delete body.appendChild;
      delete sr.appendChild;
      HTMLDialogElement.prototype.showModal = zeige;
      this._heLaeuft = false;
      HD.letzte = vorher;
    }
    this._heStil();
    if (typeof hdAlle === 'function') setTimeout(hdAlle, 50);
  };
  P._heAb = function () {
    this._heWeg = true;
    try { if (o.zu) o.zu(this); } finally { this._heWeg = false; }
    if (this._heW) this._heW.replaceChildren();
    if (this._heKarte && this.shadowRoot) this.shadowRoot.adoptedStyleSheets = (this.shadowRoot.adoptedStyleSheets || []).filter((b) => b !== this._heKarte);
    if (this._heMo) { this._heMo.disconnect(); this._heMo = null; }
    if (this._heRo) { this._heRo.disconnect(); this._heRo = null; }
    if (this._heW) { this._heW.style.zoom = ''; this._heW.style.width = ''; this._heW.style.height = '100%'; }
    if (this._heSetH) { this.style.height = ''; this._heSetH = false; }
    if (this._heSetD) { this.style.display = ''; this._heSetD = false; }
    const s = this.shadowRoot && this.shadowRoot.querySelector('slot.he-slot');
    if (s) s.remove();
  };

  const sc = finde('setConfig');
  if (sc && sc.value) P.setConfig = function (cfg, ...a) {
    const war = this._heAn;
    this._heAn = !!(cfg && cfg.popup_als_karte === true);
    if (war && !this._heAn) this._heAb();
    const r = sc.value.call(this, cfg, ...a);
    if (this._heAn) { this._heRahmen(); this._heStart(); }
    return r;
  };
  const hs = finde('hass');
  if (hs && hs.set) Object.defineProperty(P, 'hass', {
    configurable: true, enumerable: hs.enumerable, get: hs.get,
    set(h) { hs.set.call(this, h); if (this._heAn) this._heStart(); },
  });
  const cc = finde('connectedCallback');
  P.connectedCallback = function (...a) {
    const r = cc && cc.value ? cc.value.apply(this, a) : undefined;
    if (this._heAn) this._heStart();
    return r;
  };
  const dc = finde('disconnectedCallback');
  P.disconnectedCallback = function (...a) {
    this._heWeg = true;
    try { return dc && dc.value ? dc.value.apply(this, a) : undefined; }
    finally {
      /* Karte wird aus dem Dashboard genommen oder verschoben: Pop-up sofort schließen, damit es beim Wiedereinsetzen neu geöffnet wird */
      try { if (o.zu) o.zu(this); } catch (e) { /* ignorieren */ }
      this._heWeg = false;
      if (this._heW) this._heW.replaceChildren();
    }
  };
}
/* === HASOS-FARBEN ENDE === */

/* ===== HASOS-PASSEN 1.0.1 (Kachel passt sich der Größe an) ===== */
const HP_VERSION = '1.0.1';
function hpPassen(host, opt = {}) {
  if (host._heAn) return;
  const sr = host.shadowRoot || host;
  const card = sr.querySelector(opt.karte || 'ha-card');
  if (!card || !card.isConnected) return;
  /* ha-card von HA hat 'transition: all' – ohne Sperre liest man beim Messen Zwischenwerte
     (Eckenradius wuchs bei jedem Durchlauf, bis die Kachel rund war) */
  card.style.transition = 'none';
  try { hpPassenKern(card, host, opt); } finally { card.getBoundingClientRect(); card.style.transition = ''; }
}
function hpPassenKern(card, host, opt) {
  const rs = card.style;
  rs.zoom = ''; rs.width = ''; rs.height = ''; rs.minHeight = ''; rs.borderRadius = '';
  const H = host.clientHeight, W = host.clientWidth;
  if (!H || !W) return;
  rs.height = 'auto';
  const nat = card.offsetHeight;
  rs.height = '';
  /* Höhe kommt vom Inhalt (Masonry-Ansicht): nichts tun */
  if (Math.abs(nat - H) < 3 && card.offsetHeight <= H + 1) return;
  const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  const raus = () => {
    const r0 = card.getBoundingClientRect();
    const gr = r0.bottom + 1, rr = r0.right + 1;
    const pruef = (el) => {
      for (const k of el.children) {
        if (k.localName === 'style' || k.localName === 'script') continue;
        const cs = getComputedStyle(k);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const abs = cs.position === 'absolute' || cs.position === 'fixed';
        if (abs && !k.children.length) continue;
        const r = k.getBoundingClientRect();
        if (r.width && r.height && (r.bottom > gr || r.right > rr) && !abs) return true;
        if (/(hidden|auto|scroll|clip)/.test(cs.overflow)) continue;
        if (k.shadowRoot && !k.localName.startsWith('ha-') ) continue;
        if (pruef(k)) return true;
      }
      return false;
    };
    return pruef(card);
  };
  const setzen = (z) => {
    rs.minHeight = '0';
    rs.zoom = String(z);
    rs.width = `${W / z}px`;
    rs.height = `${H / z}px`;
    if (radius) rs.borderRadius = `${radius / z}px`;
  };
  const basis = opt.breite || 340;
  let z = Math.min(1.4, H / Math.max(1, nat), Math.max(1, W / basis));
  if (opt.nurKleiner) z = 1;
  z = Math.max(0.5, z);
  setzen(z);
  for (let i = 0; i < 24 && z > 0.5 && raus(); i++) { z = Math.max(0.5, Math.round((z - 0.05) * 100) / 100); setzen(z); }
  if (Math.abs(z - 1) < 0.02 && !raus()) { rs.zoom = ''; rs.width = ''; rs.height = ''; rs.minHeight = ''; rs.borderRadius = ''; }
}
function hpAktivieren(Klasse, opt = {}) {
  const p = Klasse.prototype;
  if (p.__hpAktiv) return;
  p.__hpAktiv = true;
  const an = p.connectedCallback, ab = p.disconnectedCallback;
  p.__hpBald = function () {
    if (this.__hpRaf) return;
    this.__hpRaf = requestAnimationFrame(() => { this.__hpRaf = null; if (!this.__hpLaeuft) { this.__hpLaeuft = true; try { hpPassen(this, opt); } finally { this.__hpLaeuft = false; } } });
  };
  p.connectedCallback = function (...a) {
    if (an) an.apply(this, a);
    if (!this.style.display) this.style.display = 'block';
    if (!this.style.height) this.style.height = '100%';
    if (window.ResizeObserver) {
      if (!this.__hpRo) this.__hpRo = new ResizeObserver(() => this.__hpBald());
      this.__hpRo.observe(this);
    }
    const ziel = this.shadowRoot || this;
    if (!this.__hpMo) this.__hpMo = new MutationObserver((ms) => {
      if (this.__hpLaeuft) return;
      const inKarte = (n) => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return !e || e === ziel || !!e.closest('ha-card'); };
      if (ms.some((m) => m.target === ziel || inKarte(m.target))) this.__hpBald();
    });
    this.__hpMo.observe(ziel, { childList: true, subtree: true, characterData: true });
    this.__hpBald();
  };
  p.disconnectedCallback = function (...a) {
    if (this.__hpRo) this.__hpRo.disconnect();
    if (this.__hpMo) this.__hpMo.disconnect();
    if (ab) return ab.apply(this, a);
  };
}
/* ===== /HASOS-PASSEN ===== */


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

  hpAktivieren(KalenderKarte);
  hfEinbetten(KalenderKarte, { open: (k) => k._oeffnen(), sperre: [[KalenderKarte.prototype, '_schliessen', (p) => p]], zu: (k) => k._schliessen(true), css: HF_EINB_CSS.overlay });
  if (!customElements.get('kalender-karte')) customElements.define('kalender-karte', KalenderKarte);
  if (!customElements.get('kalender-karte-editor')) customElements.define('kalender-karte-editor', KalenderKarteEditor);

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
