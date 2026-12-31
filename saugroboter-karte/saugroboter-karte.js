/*
 * saugroboter-karte.js  –  custom:saugroboter-karte  v1.1.0
 *
 * Für Saugroboter und Saug-Wisch-Roboter (vacuum-Domain), z. B. Roborock, Dreame,
 * Ecovacs, Xiaomi/Mi, iRobot, Eufy, Neato … – nicht an einen Hersteller gebunden.
 *
 * Kachel:  Bild des Roboters (eigenes Bild, Entitätsbild oder eingebaute Zeichnung),
 *          Status, Akku mit Balken, Schnelltasten (Start/Pause, Zur Station) und
 *          frei wählbare Infos (Saugstufe, Wischmodus, Fläche, Dauer, Raum, Fehler …).
 * Pop-up:  breites Fenster mit frei anordnenbaren Blöcken:
 *          Roboter, Steuerung, Akku, Karte, Saugstufe, Wischen, Räume, Wartung
 *          (Verbrauchsteile), Station (Absaugen, Mopp waschen, Trocknen), Statistik,
 *          große Werte, Schalter, Tasten, Listen.
 *          Alles antippbar: jedes Element öffnet ein Detail-Pop-up mit Steuerung,
 *          Verlauf und Attributen.
 *
 * Installation:  /config/www/saugroboter-karte.js
 *                Ressource: /local/saugroboter-karte.js?v=1.1.0   (Typ: JavaScript-Modul)
 */

const SK_VERSION = "1.8.0";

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


/* ---------------- Grunddaten ---------------- */

/* Roboter-Entitäten (Abschnitt „Roboter“ im Editor). such = Muster für „Automatisch suchen“ */
const SK_FELDER = {
  entity: { label: "Saugroboter (vacuum)", kurz: "Roboter", icon: "mdi:robot-vacuum", dom: ["vacuum"], such: [/./] },
  akku: { label: "Akkustand (sonst Attribut des Roboters)", kurz: "Akku", icon: "mdi:battery", dom: ["sensor"], such: [/battery|akku/] },
  status: { label: "Status (genauer, z. B. „Absaugen“)", kurz: "Status", icon: "mdi:information-outline", dom: ["sensor"], such: [/vacuum_status$|_status$|_state$/], nicht: /dock|station|base|error|fehler|mop|water|wifi|charg/ },
  fehler: { label: "Fehler", kurz: "Fehler", icon: "mdi:alert-circle-outline", dom: ["sensor"], such: [/vacuum_error$|_error$|error_code|fehler/], nicht: /dock|station|base/ },
  raum: { label: "Aktueller Raum", kurz: "Raum", icon: "mdi:floor-plan", dom: ["sensor", "select"], such: [/current_room|aktueller_raum|_room$/] },
  karte: { label: "Karte (image oder camera)", kurz: "Karte", icon: "mdi:map", dom: ["image", "camera"], such: [/map|karte/, /./] },
  saugstufe: { label: "Saugstufe (select, sonst vom Roboter)", kurz: "Saugstufe", icon: "mdi:fan", dom: ["select"], such: [/suction|fan_speed|fan_power|saugstufe|saugleistung|cleaning_power/] },
  reinigungsmodus: { label: "Reinigungsmodus (Saugen/Wischen)", kurz: "Modus", icon: "mdi:broom", dom: ["select"], such: [/cleaning_mode|clean_mode|work_mode|cleaning_type|reinigungsmodus/] },
  wischmodus: { label: "Wischmodus / Wischroute", kurz: "Wischmodus", icon: "mdi:vector-polyline", dom: ["select"], such: [/mop_mode|mopping_mode|mop_route|wischmodus|scrub_mode/] },
  wasserstufe: { label: "Wasserstufe / Wischintensität", kurz: "Wasser", icon: "mdi:water", dom: ["select", "number"], such: [/water|mop_intensity|wasser|humidity|scrub_intensity|wetness/] },
  flaeche: { label: "Gereinigte Fläche (aktuell/letzte)", kurz: "Fläche", icon: "mdi:texture-box", dom: ["sensor"], such: [/(current_)?clean(ing|ed)?_area$|cleaned_area|reinigungsflaeche|reinigungsfläche/], nicht: /total|lifetime|gesamt/ },
  dauer: { label: "Reinigungsdauer (aktuell/letzte)", kurz: "Dauer", icon: "mdi:timer-outline", dom: ["sensor"], such: [/(current_)?clean(ing)?_(time|duration)$|reinigungsdauer|reinigungszeit/], nicht: /total|lifetime|gesamt|last_clean_(start|end|begin)/ },
  letzte: { label: "Letzte Reinigung (Zeitpunkt)", kurz: "Zuletzt", icon: "mdi:history", dom: ["sensor"], such: [/last_clean(ing)?_(end|begin|start)|last_clean$|letzte_reinigung/] },
  gesamt_flaeche: { label: "Fläche gesamt", kurz: "Fläche gesamt", icon: "mdi:texture-box", dom: ["sensor"], such: [/(total|lifetime)_clean(ing|ed)?_area|gesamt.*fl/] },
  gesamt_dauer: { label: "Dauer gesamt", kurz: "Dauer gesamt", icon: "mdi:timer-sand", dom: ["sensor"], such: [/(total|lifetime)_clean(ing)?_(time|duration)|gesamt.*(dauer|zeit)/] },
  anzahl: { label: "Anzahl Reinigungen", kurz: "Reinigungen", icon: "mdi:counter", dom: ["sensor"], such: [/(total_)?clean(ing)?s?_count|total_cleanings|anzahl/] },
  station_status: { label: "Station: Status", kurz: "Station", icon: "mdi:home-import-outline", dom: ["sensor"], such: [/dock_status|dock_state|station_status|base_status|self_wash_base|dock_error/] },
  trocknen: { label: "Trocknen: Restzeit / Status", kurz: "Trocknen", icon: "mdi:weather-windy", dom: ["sensor", "binary_sensor"], such: [/drying.*(remain|left|time|progress)|mop_drying|dry_remain/] },
};
/* Feste Schlüssel der Integration (translation_key) – gelten auch bei deutschen Entitäts-IDs */
const SK_KEYS = {
  status: ["status"], fehler: ["vacuum_error"], raum: ["current_room"], karte: ["map"], reinigungsmodus: ["cleaning_mode"],
  wischmodus: ["mop_mode", "cleaning_route"], wasserstufe: ["mop_intensity", "water_flow"], flaeche: ["cleaning_area"], dauer: ["cleaning_time"],
  letzte: ["last_clean_end"], gesamt_flaeche: ["total_cleaning_area"], gesamt_dauer: ["total_cleaning_time"], anzahl: ["total_cleaning_count"],
  station_status: ["dock_error"], trocknen: ["mop_drying_remaining_time", "mop_drying_status"],
};
/* Entitäten für die Blöcke „Einstellungen“ und „Diagnose“, in dieser Reihenfolge */
const SK_LISTEN = {
  einstellungen: ["selected_map", "dnd_switch", "dnd_start_time", "dnd_end_time", "volume", "child_lock", "status_indicator", "button_light", "dust_collection_mode", "off_peak_switch", "off_peak_start", "off_peak_end"],
  diagnose: ["mop_attached", "water_box_attached", "water_shortage", "clean_box_empty", "dirty_box_full", "clean_fluid_empty", "detergent_empty", "battery_charging", "in_cleaning", "clean_percent", "mop_drying_remaining_time", "dock_error", "vacuum_error"],
};
/* Schlüssel einer Entität; ohne translation_key zählt die Geräteklasse (z. B. battery_charging) */
const skKey = (hass, e) => hass.entities?.[e]?.translation_key || hass.states[e]?.attributes?.device_class || "";
/* Infos, die auf der Kachel als Chips stehen können */
const SK_INFO_KEYS = ["saugstufe", "reinigungsmodus", "wischmodus", "wasserstufe", "raum", "flaeche", "dauer", "letzte", "akku", "status", "station_status", "trocknen", "gesamt_flaeche", "anzahl"];

/* Verbrauchsteile (Wartung). std = Lebensdauer in Stunden, falls der Sensor keine % liefert */
const SK_TEILE = {
  hauptbuerste: { name: "Hauptbürste", icon: "mdi:brush", such: /main_brush|hauptbuerste|hauptbürste|roller_brush/, std: 300, key: "main_brush_time_left" },
  seitenbuerste: { name: "Seitenbürste", icon: "mdi:pinwheel-outline", such: /side_brush|seitenbuerste|seitenbürste/, std: 200, key: "side_brush_time_left" },
  filter: { name: "Filter", icon: "mdi:air-filter", such: /(^|_)filter(_|$)/, std: 150, key: "filter_time_left" },
  sensoren: { name: "Sensoren", icon: "mdi:eye-outline", such: /sensor_dirty|dirty_(left|time)|sensors?_(left|time|life)|sensor_clean/, reset: /reset_sensor|sensor.*reset/, std: 30, key: "sensor_time_left" },
  mopp: { name: "Wischtuch", icon: "mdi:water-outline", such: /mop_pad|mop_(left|life|time)|mops?_lifespan|wischtuch|wischmopp/, std: 180, key: "mop_life_time_left" },
  stationsbuerste: { name: "Stationsbürste", icon: "mdi:brush-variant", such: /cleaning_brush|station_brush|wash_brush|base_brush/, std: 300, key: "cleaning_brush_time_left" },
  schmutzfaenger: { name: "Schmutzfänger", icon: "mdi:filter-variant", such: /strainer|schmutzf/, std: 150, key: "strainer_time_left" },
  staubbeutel: { name: "Staubbeutel", icon: "mdi:sack", such: /dust_bag|staubbeutel/, std: 0 },
  reinigungsmittel: { name: "Reinigungsmittel", icon: "mdi:bottle-tonic-outline", such: /detergent|reinigungsmittel/, std: 0 },
};

/* Tasten und Schalter der Station */
const SK_STATION = {
  leeren: { name: "Absaugen", icon: "mdi:delete-empty", such: /(auto_)?empty|evacuat|dust_collect|absaug|entleer/, keys: ["dust_collection", "dust_emptying", "empty_dustbin"] },
  waschen: { name: "Mopp waschen", icon: "mdi:water-sync", such: /self_clean|mop_wash|wash_mop|start_wash|self_wash|washing/, keys: ["mop_washing"] },
  trocknen: { name: "Trocknen", icon: "mdi:weather-windy", such: /dry/, keys: ["mop_drying"] },
  beheben: { name: "Fehler beheben", icon: "mdi:wrench-check-outline", such: /resolve_dock_error/, keys: ["resolve_dock_error"] },
};

const SK_TYPEN = {
  roboter: "Roboter mit Status",
  steuerung: "Steuerung (Start, Pause …)",
  akku: "Akku (Halbkreis)",
  karte: "Karte",
  saugstufe: "Saugstufe",
  wischen: "Wischen (Modus, Wasser)",
  raeume: "Räume reinigen",
  wartung: "Wartung (Verbrauchsteile)",
  station: "Station",
  statistik: "Statistik",
  werte: "Große Werte",
  schalter: "Schalter",
  tasten: "Tasten",
  liste: "Liste (Anzeigen)",
  einstellungen: "Einstellungen (Nicht stören, Lautstärke …)",
  diagnose: "Diagnose (Wasser, Mopp, Fehler …)",
  anzeige: "Halbkreis-Anzeige (frei)",
};
const SK_MIT_EINTRAEGEN = ["roboter", "wischen", "raeume", "wartung", "station", "statistik", "werte", "schalter", "tasten", "liste", "einstellungen", "diagnose"];

const SK_DOM_ICON = {
  vacuum: "mdi:robot-vacuum", switch: "mdi:toggle-switch", input_boolean: "mdi:toggle-switch",
  button: "mdi:gesture-tap-button", input_button: "mdi:gesture-tap-button", script: "mdi:script-text",
  binary_sensor: "mdi:checkbox-blank-circle-outline", time: "mdi:clock-outline", number: "mdi:ray-vertex", select: "mdi:format-list-bulleted",
  sensor: "mdi:eye", image: "mdi:map", camera: "mdi:map", light: "mdi:lightbulb",
};

/* Zustände des Roboters: Text, Farbe, Icon */
const SK_ZUSTAND = {
  cleaning: { text: "Reinigt", farbe: "var(--sk-gruen)", icon: "mdi:robot-vacuum" },
  returning: { text: "Fährt zur Station", farbe: "var(--sk-blau)", icon: "mdi:home-import-outline" },
  paused: { text: "Pausiert", farbe: "var(--sk-orange)", icon: "mdi:pause-circle-outline" },
  error: { text: "Fehler", farbe: "var(--sk-rot)", icon: "mdi:alert-circle" },
  docked: { text: "An der Station", farbe: "var(--sk-grau)", icon: "mdi:home-battery-outline" },
  idle: { text: "Bereit", farbe: "var(--sk-grau)", icon: "mdi:robot-vacuum" },
};

/* Feature-Bits der vacuum-Entität */
const SK_F = { PAUSE: 4, STOP: 8, RETURN: 16, FAN: 32, LOCATE: 512, SPOT: 1024, START: 8192, AREA: 16384 };

/* ---------------- Hilfsfunktionen ---------------- */

const skClone = (o) => JSON.parse(JSON.stringify(o ?? null));
const skEsc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const skOk = (s) => !!s && !["unavailable", "unknown"].includes(s.state);
const skNum = (s) => {
  if (!skOk(s)) return null;
  const v = parseFloat(s.state);
  return isNaN(v) ? null : v;
};
const skDom = (e) => String(e || "").split(".")[0];
const skName = (hass, e, eigen) => eigen || hass?.states?.[e]?.attributes?.friendly_name || e || "";
const skFmt = (hass, s) => {
  if (!s) return "—";
  if (hass?.formatEntityState) {
    try { return hass.formatEntityState(s); } catch (e) { /* weiter */ }
  }
  const u = s.attributes?.unit_of_measurement;
  return s.state + (u ? " " + u : "");
};
const skAttrFmt = (hass, s, a) => {
  if (hass?.formatEntityAttributeValue) {
    try { return hass.formatEntityAttributeValue(s, a); } catch (e) { /* weiter */ }
  }
  return String(s?.attributes?.[a] ?? "");
};
const skRund = (v) => {
  if (v === null || v === undefined || isNaN(v)) return "—";
  const a = Math.abs(v);
  return (a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toLocaleString("de-DE");
};

const skAn = (s) => !!s && ["on", "open", "home", "heat", "cool", "heat_cool", "auto", "dry", "fan_only", "armed_away", "armed_home", "armed_custom_bypass", "armed_night", "armed_vacation"].includes(String(s.state).toLowerCase());

/* ---------------- Roboter-Daten ---------------- */

/* Zustand des Roboters: cleaning, returning, paused, error, docked, idle */
function skZustand(s) {
  if (!skOk(s)) return "";
  const st = String(s.state).toLowerCase();
  if (SK_ZUSTAND[st]) return st;
  if (/clean|saug|wisch|mop/.test(st)) return "cleaning";
  if (/return|zurück|heim/.test(st)) return "returning";
  if (/dock|charg|station/.test(st)) return "docked";
  if (/pause/.test(st)) return "paused";
  if (/err|stuck|fehl/.test(st)) return "error";
  return "idle";
}

/* Ist ein Fehler-Sensor „kein Fehler“? */
const SK_KEIN_FEHLER = ["", "none", "no_error", "noerror", "ok", "0", "kein fehler", "keine", "no error", "unknown", "unavailable", "false", "off", "normal"];
function skFehlerText(hass, c) {
  const s = hass.states[c.fehler];
  if (s && !SK_KEIN_FEHLER.includes(String(s.state).toLowerCase())) return skFmt(hass, s);
  const v = hass.states[c.entity];
  if (skZustand(v) === "error") {
    const a = v.attributes || {};
    return a.error || a.status || "Fehler";
  }
  return "";
}

function skAkkuWert(hass, c) {
  const s = hass.states[c.akku];
  let v = skNum(s);
  if (v === null) {
    const b = parseFloat(hass.states[c.entity]?.attributes?.battery_level);
    v = isNaN(b) ? null : b;
  }
  return v === null ? null : Math.max(0, Math.min(100, Math.round(v)));
}

/* Lädt der Roboter? (Status-Text oder an der Station mit < 100 %) */
function skLaedt(hass, c, akku) {
  const v = hass.states[c.entity];
  const texte = [hass.states[c.status]?.state, v?.attributes?.status, hass.states[c.akku]?.attributes?.battery_status].filter(Boolean).map((x) => String(x).toLowerCase());
  if (texte.some((t) => /charg|lädt|laden|aufladen/.test(t) && !/complete|full|voll|done|finish|abgeschl/.test(t))) return true;
  if (texte.some((t) => /charging_complete|fully_charged|voll/.test(t))) return false;
  const icon = String(hass.states[c.akku]?.attributes?.icon || v?.attributes?.battery_icon || "");
  if (/charging/.test(icon)) return true;
  return skZustand(v) === "docked" && akku !== null && akku < 100;
}

function skAkkuFarbe(p, laedt) {
  if (laedt) return "var(--sk-gruen)";
  if (p === null) return "var(--sk-grau)";
  if (p >= 50) return "var(--sk-gruen)";
  if (p >= 20) return "var(--sk-gelb)";
  return "var(--sk-rot)";
}
function skAkkuIcon(p, laedt) {
  if (p === null) return "mdi:battery-unknown";
  const st = Math.max(1, Math.min(10, Math.round(p / 10))) * 10;
  if (laedt) return st >= 100 ? "mdi:battery-charging-100" : `mdi:battery-charging-${st}`;
  return st >= 100 ? "mdi:battery" : `mdi:battery-${st}`;
}

/* Saugstufe: { wert, liste, art: "select"|"vacuum", ent } */
function skSaug(hass, c) {
  const sel = hass.states[c.saugstufe];
  if (skOk(sel) && Array.isArray(sel.attributes?.options)) return { wert: sel.state, liste: sel.attributes.options, art: "select", ent: c.saugstufe, s: sel };
  const v = hass.states[c.entity];
  const a = v?.attributes || {};
  if (Array.isArray(a.fan_speed_list) && a.fan_speed_list.length) return { wert: a.fan_speed, liste: a.fan_speed_list, art: "vacuum", ent: c.entity, s: v };
  return null;
}
function skSaugText(hass, sg, wert = sg?.wert) {
  if (!sg || wert === undefined || wert === null) return "";
  if (sg.art === "select") {
    if (hass.formatEntityState) { try { return hass.formatEntityState({ ...sg.s, state: wert }); } catch (e) { /* weiter */ } }
    return skSchoen(wert);
  }
  if (hass.formatEntityAttributeValue) {
    try { const t = hass.formatEntityAttributeValue(sg.s, "fan_speed", wert); if (t && t !== wert) return t; } catch (e) { /* weiter */ }
  }
  return skSchoen(wert);
}
/* Rohwerte wie „max_plus“ lesbar machen, bekannte Stufen übersetzen */
const SK_WOERTER = {
  off: "Aus", quiet: "Leise", silent: "Leise", low: "Niedrig", gentle: "Sanft", balanced: "Ausgewogen", standard: "Standard", normal: "Normal",
  medium: "Mittel", strong: "Stark", turbo: "Turbo", max: "Max", max_plus: "Max+", "max+": "Max+", high: "Hoch", custom: "Eigene", smart: "Smart",
  auto: "Automatisch", mild: "Mild", moderate: "Moderat", intense: "Intensiv", deep: "Tief", deep_plus: "Tief+", fast: "Schnell", carpet: "Teppich",
  sweeping: "Saugen", mopping: "Wischen", sweeping_and_mopping: "Saugen & Wischen", mopping_after_sweeping: "Erst saugen, dann wischen",
  vacuum: "Saugen", mop: "Wischen", vacuum_and_mop: "Saugen & Wischen", ultra_high: "Sehr hoch", extreme: "Extrem", slight: "Leicht",
};
function skSchoen(v) {
  const k = String(v ?? "").toLowerCase();
  if (SK_WOERTER[k]) return SK_WOERTER[k];
  const t = String(v ?? "").replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* Text einer Auswahl-Option (select) */
function skOptText(hass, s, o) {
  if (hass.formatEntityState) {
    try { const t = hass.formatEntityState({ ...s, state: o }); if (t && t !== o) return t; } catch (e) { /* weiter */ }
  }
  return skSchoen(o);
}
/* Icon für eine Saugstufe */
function skSaugIcon(wert, i, n) {
  const k = String(wert || "").toLowerCase();
  if (/off|aus/.test(k)) return "mdi:fan-off";
  if (/quiet|silent|leise|gentle|low|mild/.test(k)) return "mdi:fan-speed-1";
  if (/turbo|max|strong|high|stark|intens/.test(k)) return "mdi:fan-speed-3";
  if (/auto|smart|custom/.test(k)) return "mdi:fan-auto";
  return n > 2 && i >= n - 1 ? "mdi:fan-speed-3" : i === 0 ? "mdi:fan-speed-1" : "mdi:fan-speed-2";
}

/* Restlebensdauer eines Verbrauchsteils in Prozent (oder null) */
function skTeilProzent(s, max) {
  if (!skOk(s)) return null;
  const v = parseFloat(s.state);
  if (isNaN(v)) return null;
  const u = String(s.attributes?.unit_of_measurement || "").toLowerCase();
  if (u === "%") return Math.max(0, Math.min(100, v));
  const fak = { s: 1 / 3600, min: 1 / 60, h: 1, d: 24 }[u];
  const m = parseFloat(max);
  if (!fak || !(m > 0)) return null;
  return Math.max(0, Math.min(100, (v * fak / m) * 100));
}

/* Bild: eigenes Bild (URL) > Bild einer Entität > null (eingebaute Zeichnung) */
function skBild(hass, c) {
  if (c.bild) return c.bild;
  const e = c.bild_entity;
  const s = e && hass?.states?.[e];
  if (!s) return "";
  if (skDom(e) === "camera") return s.attributes?.access_token ? `/api/camera_proxy/${e}?token=${s.attributes.access_token}` : "";
  return s.attributes?.entity_picture || "";
}
/* Bild der Karte (image.* oder camera.*) */
function skKarteUrl(hass, ent) {
  const s = ent && hass?.states?.[ent];
  if (!s) return "";
  if (skDom(ent) === "camera") return s.attributes?.access_token ? `/api/camera_proxy/${ent}?token=${s.attributes.access_token}&t=${encodeURIComponent(s.last_updated || "")}` : s.attributes?.entity_picture || "";
  const u = s.attributes?.entity_picture || "";
  return u ? u + (u.includes("?") ? "&" : "?") + "t=" + encodeURIComponent(s.state || "") : "";
}

/* Eingebaute Zeichnung eines Saugroboters (schräg von oben). wischen = mit Wischmopps */
function skRoboterSvg(farbe, wischen, faehrt) {
  const f = hfFarbe(farbe) || "#eceef2";
  const id = "r" + Math.random().toString(36).slice(2, 8);
  const hell = hfHell(farbe || "#eceef2");
  const linie = hell ? "rgba(0,0,0,.14)" : "rgba(255,255,255,.16)";
  const buerste = `<g class="buerste"><circle r="5" fill="#555"/>${[0, 120, 240].map((w) => `<path d="M0 0 L30 -6" stroke="#9aa0a8" stroke-width="2.4" stroke-linecap="round" transform="rotate(${w})"/>`).join("")}</g>`;
  const mopp = wischen
    ? `<ellipse cx="128" cy="168" rx="58" ry="17" fill="#c9d7e6"/><ellipse cx="232" cy="168" rx="58" ry="17" fill="#c9d7e6"/>
       <ellipse cx="128" cy="166" rx="50" ry="12" fill="#dfe8f2"/><ellipse cx="232" cy="166" rx="50" ry="12" fill="#dfe8f2"/>`
    : "";
  return `<svg class="roboter-svg ${faehrt ? "faehrt" : ""}" viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style="stop-color:color-mix(in srgb, ${f} 70%, #fff)"/>
        <stop offset=".55" style="stop-color:${f}"/>
        <stop offset="1" style="stop-color:color-mix(in srgb, ${f} 78%, #000)"/>
      </linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" style="stop-color:color-mix(in srgb, ${f} 55%, #000)"/>
        <stop offset=".45" style="stop-color:color-mix(in srgb, ${f} 85%, #000)"/>
        <stop offset="1" style="stop-color:color-mix(in srgb, ${f} 50%, #000)"/>
      </linearGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3a3f47"/><stop offset="1" stop-color="#15181c"/>
      </linearGradient>
      <radialGradient id="${id}sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="180" cy="168" rx="168" ry="26" fill="url(#${id}sh)"/>
    ${mopp}
    <g transform="translate(64 156)">${buerste}</g>
    <path d="M30 92 L30 124 A150 58 0 0 0 330 124 L330 92 Z" fill="url(#${id}s)"/>
    <path d="M44 128 A150 58 0 0 0 180 178" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="180" cy="92" rx="150" ry="58" fill="url(#${id}o)"/>
    <ellipse cx="180" cy="92" rx="132" ry="49" fill="none" stroke="${linie}" stroke-width="2"/>
    <path d="M78 118 A132 49 0 0 0 150 139" fill="none" stroke="${linie}" stroke-width="2"/>
    <path d="M200 70 L200 82 A38 15 0 0 0 276 82 L276 70 Z" fill="#1d2126"/>
    <ellipse cx="238" cy="70" rx="38" ry="15" fill="url(#${id}t)"/>
    <ellipse cx="238" cy="68" rx="26" ry="9" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="2"/>
    <ellipse class="lidar" cx="238" cy="68" rx="4" ry="2" fill="#4fd1ff"/>
    <rect x="112" y="82" width="46" height="11" rx="5.5" fill="${linie}"/>
    <circle class="led" cx="124" cy="87.5" r="3" fill="#34c759"/>
    <circle cx="140" cy="87.5" r="3" fill="${hell ? "rgba(0,0,0,.28)" : "rgba(255,255,255,.3)"}"/>
  </svg>`;
}
function skBildHtml(hass, c, klasse = "", faehrt = false) {
  const url = skBild(hass, c);
  if (url) return `<img class="roboter-img ${klasse}" src="${skEsc(url)}" alt="">`;
  return `<div class="roboter-img ${klasse}">${skRoboterSvg(c.roboter_farbe, c.roboter_art === "saug_wisch", faehrt)}</div>`;
}

/* Halbkreis-Anzeige (Akku, Reichweite, frei) */
function skHalb(anteil, farbe, wert, label, glanz) {
  const p = Math.max(0, Math.min(100, Math.round((anteil || 0) * 1000) / 10));
  return `<div class="halb ${glanz ? "glanz" : ""}" style="--hf:${farbe}">
    <svg viewBox="0 0 200 112">
      <path d="M18 100 A82 82 0 0 1 182 100" class="h-bg" pathLength="100"/>
      ${p > 0 ? `<path d="M18 100 A82 82 0 0 1 182 100" class="h-wert" pathLength="100" stroke-dasharray="${p} 100"/>` : ""}
    </svg>
    <div class="h-mitte"><div class="h-wert-t">${wert}</div>${label ? `<div class="h-label">${skEsc(label)}</div>` : ""}</div>
  </div>`;
}

/* Liniendiagramm aus Verlaufsdaten */
function skGraphSvg(daten, stunden, o = {}) {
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
  const ein = o.einheit ? " " + skEsc(o.einheit) : "";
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
    <div class="g-achse-y"><span>${skRund(max)}</span><span>${skRund(min)}</span></div>
    <div class="g-achse-x"><span>${zeitText(start)}</span><span>${zeitText(start + (ende - start) / 2)}</span><span>jetzt</span></div>
    <div class="g-werte"><span>Min <b>${skRund(echtMin)}${ein}</b></span><span>Ø <b>${skRund(mittel)}${ein}</b></span><span>Max <b>${skRund(echtMax)}${ein}</b></span></div>
  </div>`;
}

function skZeit(t) {
  if (!t || isNaN(t)) return "—";
  const d = new Date(t), heute = new Date();
  const z = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const tage = Math.round((new Date(heute.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (tage === 0) return z;
  if (tage === 1) return `gestern ${z}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${z}`;
}

/* Farben (Blöcke + Akzent) als CSS-Variablen */
function skFarbVars(c) {
  const v = {};
  const b = hfBlock(c);
  if (b) v["--sk-blockbg"] = b;
  const a = hfAkzent(c);
  if (a) { v["--sk-akzent"] = a.farbe; v["--sk-akzent-text"] = a.text; }
  return v;
}
const SK_FARBEN_OPT = {
  akzent: "#f1ede4",
  akzentName: "Creme",
  akzentHilfe: "Färbt aktive Knöpfe, gewählte Saugstufe, gewählte Räume und Schnelltasten auf Kachel und Pop-up.",
  status: "Status des Roboters",
};

/* ---------------- Entitäten automatisch finden ---------------- */

/* Alle Entitäten, die zum selben Gerät wie der Roboter gehören (sonst gleicher Namensanfang) */
function skGeraet(hass, vac) {
  const ids = Object.keys(hass?.states || {});
  const reg = hass?.entities || {};
  const dev = reg[vac]?.device_id;
  let liste = dev ? ids.filter((e) => reg[e]?.device_id === dev) : [];
  /* Station hat bei manchen Integrationen ein eigenes Gerät, das über via_device am Roboter hängt */
  if (dev && hass.devices) {
    const kinder = Object.values(hass.devices).filter((d) => d.via_device_id === dev).map((d) => d.id);
    if (kinder.length) liste = liste.concat(ids.filter((e) => kinder.includes(reg[e]?.device_id)));
  }
  const dock = (hass.devices?.[dev]?.identifiers || []).map(([d, id]) => d + "|" + id + "_dock");
  if (dock.length) {
    const st = Object.values(hass.devices).filter((g) => (g.identifiers || []).some(([d, id]) => dock.includes(d + "|" + id))).map((g) => g.id);
    liste = liste.concat(ids.filter((e) => st.includes(reg[e]?.device_id) && !liste.includes(e)));
  }
  if (liste.length > 1) return liste;
  const praefix = String(vac || "").split(".")[1] || "";
  return praefix ? ids.filter((e) => e.split(".")[1].startsWith(praefix)) : [];
}

function skSuchen(hass, vorhanden = {}) {
  const ids = Object.keys(hass?.states || {});
  const out = {};
  const vac = vorhanden.entity || ids.find((e) => skDom(e) === "vacuum") || "";
  if (!vac) return out;
  if (!vorhanden.entity) out.entity = vac;
  const geraet = skGeraet(hass, vac);
  for (const [k, f] of Object.entries(SK_FELDER)) {
    if (k === "entity" || vorhanden[k]) continue;
    let treffer = "";
    for (const key of SK_KEYS[k] || []) {
      treffer = geraet.find((e) => f.dom.includes(skDom(e)) && skKey(hass, e) === key) || "";
      if (treffer) break;
    }
    if (!treffer && k === "akku") treffer = geraet.find((e) => skDom(e) === "sensor" && hass.states[e].attributes?.device_class === "battery") || "";
    for (const r of treffer ? [] : f.such) {
      treffer = geraet.find((e) => f.dom.includes(skDom(e)) && r.test(e.split(".")[1]) && !(f.nicht && f.nicht.test(e))) || "";
      if (treffer) break;
    }
    if (treffer) out[k] = treffer;
  }
  /* Saugstufe als select nur, wenn der Roboter selbst keine Liste hat */
  if (out.saugstufe && Array.isArray(hass.states[vac]?.attributes?.fan_speed_list) && hass.states[vac].attributes.fan_speed_list.length) delete out.saugstufe;
  /* Wisch-Roboter erkennen */
  if (!vorhanden.roboter_art && (out.wischmodus || out.wasserstufe || out.reinigungsmodus || vorhanden.wischmodus || vorhanden.wasserstufe)) out.roboter_art = "saug_wisch";

  const teile = [];
  for (const [k, t] of Object.entries(SK_TEILE)) {
    const ent = geraet.find((e) => skDom(e) === "sensor" && skKey(hass, e) === t.key)
      || geraet.find((e) => skDom(e) === "sensor" && t.such.test(e.split(".")[1]) && !/reset|total/.test(e));
    if (!ent) continue;
    const resetKey = `reset_${{ main_brush_time_left: "main_brush", side_brush_time_left: "side_brush", filter_time_left: "air_filter", sensor_time_left: "sensor", cleaning_brush_time_left: "dock_cleaning_brush", strainer_time_left: "dock_strainer" }[t.key]}_consumable`;
    const reset = geraet.find((e) => skDom(e) === "button" && skKey(hass, e) === resetKey)
      || geraet.find((e) => skDom(e) === "button" && /reset/.test(e) && (t.such.test(e.split(".")[1]) || (t.reset && t.reset.test(e)))) || "";
    teilEintrag(teile, ent, t, reset);
  }
  function teilEintrag(l, ent, t, reset) {
    const e = { entity: ent, name: t.name, icon: t.icon };
    if (reset) e.reset = reset;
    if (t.std && String(hass.states[ent]?.attributes?.unit_of_measurement || "") !== "%") e.max = t.std;
    l.push(e);
  }
  const station = [];
  for (const [k, t] of Object.entries(SK_STATION)) {
    const schaltbar = (e) => ["button", "switch", "script"].includes(skDom(e));
    const ent = geraet.find((e) => schaltbar(e) && (t.keys || []).includes(skKey(hass, e)))
      || geraet.find((e) => schaltbar(e) && t.such.test(e.split(".")[1]) && !/reset|time|remain|auto_empty_freq/.test(e));
    if (ent) station.push({ entity: ent, name: t.name, icon: t.icon, ...(skDom(ent) !== "switch" ? { bestaetigen: false } : {}) });
  }
  out._teile = teile;
  out._station = station;
  out._raeume = skRaeumeAusRoboter(hass, vac);
  for (const [k, keys] of Object.entries(SK_LISTEN)) {
    out[`_${k}`] = keys.map((key) => geraet.find((e) => skKey(hass, e) === key)).filter(Boolean).map((entity) => ({ entity }));
  }
  out._geraet = geraet;
  return out;
}

/* Räume aus Attributen des Roboters (Dreame: rooms, Ecovacs: rooms …) */
function skRaeumeAusRoboter(hass, vac) {
  const a = hass?.states?.[vac]?.attributes || {};
  const quelle = a.rooms || a.room_list || a.segments || null;
  const out = [];
  const add = (id, name, icon) => {
    if (id === undefined || id === null || out.some((r) => String(r.segment) === String(id))) return;
    out.push({ name: String(name || `Raum ${id}`), segment: isNaN(+id) ? String(id) : +id, ...(icon ? { icon } : {}) });
  };
  const lauf = (q) => {
    if (Array.isArray(q)) q.forEach((r) => (r && typeof r === "object" ? add(r.id ?? r.segment_id ?? r.room_id, r.name ?? r.room_name, typeof r.icon === "string" && r.icon.startsWith("mdi:") ? r.icon : "") : null));
    else if (q && typeof q === "object") {
      Object.entries(q).forEach(([k, v]) => {
        if (Array.isArray(v) || (v && typeof v === "object" && !("id" in v) && !("name" in v))) lauf(v);
        else if (v && typeof v === "object") add(v.id ?? k, v.name ?? k);
        else if (typeof v === "number" || /^\d+$/.test(String(v))) add(v, skSchoen(k));
        else add(k, v);
      });
    }
  };
  lauf(quelle);
  return out.slice(0, 24);
}

/* Beispiel-Konfiguration: findet die Entitäten selbst, sonst neutrale Platzhalter */
function skStandard(hass) {
  const f = skSuchen(hass);
  const e = (k, ersatz = "") => f[k] || ersatz;
  const wisch = f.roboter_art === "saug_wisch";
  const raeume = (f._raeume || []).length ? f._raeume : [
    { name: "Wohnzimmer", icon: "mdi:sofa-outline", bereich: "wohnzimmer" },
    { name: "Küche", icon: "mdi:countertop-outline", bereich: "kueche" },
    { name: "Schlafzimmer", icon: "mdi:bed-outline", bereich: "schlafzimmer" },
    { name: "Flur", icon: "mdi:door", bereich: "flur" },
  ];
  const cfg = {
    type: "custom:saugroboter-karte",
    name: "Saugroboter",
    icon: "mdi:robot-vacuum",
    entity: e("entity", "vacuum.saugroboter"),
    ...(wisch ? { roboter_art: "saug_wisch" } : {}),
  };
  Object.keys(SK_FELDER).forEach((k) => { if (k !== "entity" && f[k]) cfg[k] = f[k]; });
  cfg.kachel_infos = ["saugstufe", ...(wisch ? ["wasserstufe"] : []), "raum", "flaeche", "dauer"];
  cfg.bloecke = [
    { typ: "roboter", titel: "", breite: 2, hoehe: 2 },
    { typ: "akku", titel: "Akku", breite: 1, hoehe: 1 },
    { typ: "karte", titel: "Karte", breite: 1, hoehe: 2 },
    { typ: "saugstufe", titel: "Saugstufe", breite: 1, hoehe: 1 },
    ...(wisch ? [{ typ: "wischen", titel: "Wischen", breite: 2, hoehe: 1 }] : []),
    { typ: "raeume", titel: "Räume", breite: 2, hoehe: 1, eintraege: raeume },
    { typ: "station", titel: "Station", breite: 2, hoehe: 1, eintraege: (f._station || []).length ? f._station : [{ entity: "button.saugroboter_absaugen", name: "Absaugen", icon: "mdi:delete-empty" }] },
    { typ: "wartung", titel: "Wartung", breite: 2, hoehe: 2, eintraege: (f._teile || []).length ? f._teile : [
      { entity: "sensor.saugroboter_hauptbuerste", name: "Hauptbürste", icon: "mdi:brush", max: 300 },
      { entity: "sensor.saugroboter_seitenbuerste", name: "Seitenbürste", icon: "mdi:pinwheel-outline", max: 200 },
      { entity: "sensor.saugroboter_filter", name: "Filter", icon: "mdi:air-filter", max: 150 },
    ] },
    { typ: "statistik", titel: "Statistik", breite: 2, hoehe: 1 },
    ...["einstellungen", "diagnose"].filter((t) => (f[`_${t}`] || []).length).map((t) => ({ typ: t, titel: t === "diagnose" ? "Diagnose" : "Einstellungen", breite: 2, hoehe: 2, eintraege: f[`_${t}`] })),
  ];
  return cfg;
}

/* ---------------- Styles ---------------- */

const SK_CSS = `
.z-knopf { min-width: 56px; padding: 4px 12px; border-radius: 999px; border: 1px solid var(--divider-color, #444); background: none; color: inherit; font: inherit; cursor: pointer; }
.zeile.an .z-knopf { background: var(--sk-akzent); border-color: var(--sk-akzent); color: #111; }
.d-zeit { font: inherit; font-size: 32px; padding: 8px 16px; border-radius: 12px; border: 1px solid var(--divider-color, #444); background: none; color: inherit; color-scheme: dark light; }
:host {
  --sk-bg: var(--ha-card-background, var(--card-background-color, #1c1c1e));
  --sk-block: rgba(255,255,255,.045);
  --sk-blockbg: var(--sk-block);
  --sk-block2: rgba(255,255,255,.08);
  --sk-rand: rgba(255,255,255,.07);
  --sk-text: var(--primary-text-color, #fff);
  --sk-text2: var(--secondary-text-color, #9a9aa0);
  --sk-akzent: #f1ede4;
  --sk-akzent-text: #1c1c1e;
  --sk-gruen: #34c759;
  --sk-gelb: #ffcc00;
  --sk-rot: #ff453a;
  --sk-blau: #0a9be8;
  --sk-orange: #ff9f0a;
  --sk-grau: #8e8e93;
  --sk-radius: 24px;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

/* ---------- Kachel ---------- */
ha-card.kachel {
  display: block; position: relative; overflow: hidden; height: 100%; min-height: 190px;
  border-radius: var(--sk-radius); cursor: pointer; background: var(--sk-bg);
  border: 1px solid var(--sk-rand); color: var(--sk-text); transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.k-bild { position: absolute; right: 1%; top: 19%; width: 52%; height: 47%; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.k-bild .roboter-img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 12px 18px rgba(0,0,0,.45)); }
.k-bild .roboter-img svg, .b-rob-bild .roboter-img svg, .d-rob-bild .roboter-img svg { width: 100%; height: 100%; display: block; }
.inhalt { position: relative; height: 100%; min-height: 190px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgba(255,255,255,.1); color: var(--sk-akzent); --mdc-icon-size: 24px; }
.kopf-text { min-width: 0; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { font-size: 12.5px; color: var(--sk-text2); display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.punkt { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--sf, var(--sk-grau)); box-shadow: 0 0 8px var(--sf, transparent); }
.laedt .punkt, .aktiv .punkt { animation: sk-puls 1.6s ease-in-out infinite; }
.k-unten { display: flex; flex-direction: column; gap: 10px; }
.k-akku { display: flex; align-items: flex-end; gap: 12px; max-width: 62%; }
.k-akku-zahl { font-size: 34px; font-weight: 700; line-height: 1; letter-spacing: -.02em; display: flex; align-items: baseline; gap: 2px; }
.k-akku-zahl small { font-size: 15px; font-weight: 600; opacity: .7; }
.k-akku-zahl ha-icon { --mdc-icon-size: 22px; color: var(--hf); align-self: center; margin-right: 4px; }
.k-akku-rest { font-size: 13px; color: var(--sk-text2); padding-bottom: 3px; white-space: nowrap; }
.balken { position: relative; height: 10px; border-radius: 6px; background: rgba(255,255,255,.12); overflow: visible; }
.balken > .fuell { height: 100%; border-radius: inherit; background: var(--hf); transition: width .6s ease; position: relative; overflow: hidden; }
.laedt .balken > .fuell::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent); animation: sk-glanz 2s linear infinite; }
.balken .limit { position: absolute; top: -3px; bottom: -3px; width: 3px; border-radius: 2px; background: var(--sk-akzent); box-shadow: 0 0 6px rgba(0,0,0,.5); }
.k-akku-wrap { max-width: 52%; display: flex; flex-direction: column; gap: 8px; }
.k-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.k-chip { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.08); font-size: 12.5px; font-weight: 500; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; --mdc-icon-size: 15px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.k-chip ha-icon { color: var(--sk-text2); flex: none; }
.k-chip.warn ha-icon { color: var(--sk-orange); }
.k-chip.gut ha-icon { color: var(--sk-gruen); }
.k-chip.akz { background: color-mix(in srgb, var(--sk-akzent) 18%, transparent); }
.k-chip.akz ha-icon { color: var(--sk-akzent); }
.k-chip .k-lbl { color: var(--sk-text2); }
ha-card.kachel.hell { color: #1c1c1e; --sk-text: #1c1c1e; --sk-text2: rgba(0,0,0,.6); }
ha-card.kachel.hell .ikon, ha-card.kachel.hell .k-chip { background: rgba(0,0,0,.08); }
ha-card.kachel.hell .balken { background: rgba(0,0,0,.12); }
ha-card.kachel.mit-bild { color: #fff; --sk-text2: rgba(255,255,255,.75); }

@keyframes sk-puls { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes sk-glanz { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes sk-blitz { 0%,100% { opacity: 1; } 50% { opacity: .4; } }

/* ---------- Pop-up ---------- */
.overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; transition: opacity .2s ease; font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); }
.overlay.sichtbar { opacity: 1; }
.fenster { width: min(var(--pb, 1300px), 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--sk-bg); color: var(--sk-text); border: 1px solid var(--sk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; transform: translateY(18px) scale(.98); transition: transform .25s ease; }
.sichtbar .fenster { transform: none; }
.p-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 12px; }
.p-kopf .ikon { background: var(--sk-block2); }
.p-kurz { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.pill { padding: 6px 12px; border-radius: 999px; background: var(--sk-block2); font-size: 13px; font-weight: 600; white-space: nowrap; display: flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.pill ha-icon { color: var(--hf, var(--sk-text2)); }
.zu { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--sk-block2); display: grid; place-items: center; --mdc-icon-size: 20px; }
.p-body { overflow: auto; padding: 4px 18px 18px; }
.raster { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(150px, auto); grid-auto-flow: row dense; gap: 14px; }
.block { position: relative; min-width: 0; background: var(--sk-blockbg); color: var(--sk-text); border: 1px solid var(--sk-rand); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.w1 { grid-column: span 1; } .w2 { grid-column: span 2; } .w3 { grid-column: span 3; } .w4 { grid-column: span 4; }
.h2 { grid-row: span 2; } .h3 { grid-row: span 3; }
.b-titel { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--sk-text2); }
.b-titel .rechts { display: flex; gap: 8px; text-transform: none; letter-spacing: 0; font-weight: 500; align-items: center; --mdc-icon-size: 15px; }
.fehlt { opacity: .45; }
.b-leer { flex: 1; display: grid; place-items: center; color: var(--sk-text2); font-size: 13px; text-align: center; }

/* Halbkreis */
.halb { position: relative; width: 100%; max-width: 280px; margin: auto; aspect-ratio: 200 / 120; }
.halb svg { width: 100%; height: auto; display: block; overflow: visible; }
.h-bg { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 22; }
.h-wert { fill: none; stroke: var(--hf); stroke-width: 22; transition: stroke-dasharray .6s ease; }
.glanz .h-wert { animation: sk-sanft 2.4s ease-in-out infinite; }
@keyframes sk-sanft { 0%,100% { opacity: 1; } 50% { opacity: .7; } }
.h-mitte { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.h-wert-t { font-size: 34px; font-weight: 700; letter-spacing: -.02em; line-height: 1; white-space: nowrap; }
.h-wert-t small { font-size: 16px; font-weight: 600; opacity: .7; margin-left: 2px; }
.h-label { font-size: 13px; color: var(--sk-text2); }
.b-halb { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.b-halb-unter { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--sk-text2); }

/* Listen */
.liste { display: flex; flex-direction: column; gap: 6px; }
.zeile { display: flex; align-items: center; gap: 12px; padding: 10px 10px; border-radius: 14px; min-height: 48px; }
.zeile > ha-icon { flex: none; color: var(--sk-text2); --mdc-icon-size: 22px; }
.zeile.an > ha-icon { color: var(--sk-akzent); }
.zeile.warn > ha-icon { color: var(--sk-orange); }
.z-name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.z-name small { display: block; font-size: 11.5px; color: var(--sk-text2); }
.z-wert { font-size: 14.5px; font-weight: 600; white-space: nowrap; text-align: right; }

/* Große Werte */
.werte { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.wert { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 12px 14px; border-radius: 18px; background: var(--sk-block); position: relative; min-height: 76px; transition: background .2s; }
.wert:hover { background: var(--sk-block2); }
.wert ha-icon { position: absolute; right: 14px; top: 12px; color: var(--sk-text2); --mdc-icon-size: 24px; }
.w-name { font-size: 13px; color: var(--sk-text2); padding-right: 30px; }
.w-wert { font-size: 26px; font-weight: 500; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Schalter */
.schalter-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; flex: 1; align-content: start; }
.schalter { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 16px; background: var(--sk-block); text-align: left; transition: background .2s; min-height: 62px; }
.schalter .s-ikon { flex: none; width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: var(--sk-block2); color: var(--sk-text2); --mdc-icon-size: 22px; transition: all .2s; }
.schalter.an { background: color-mix(in srgb, var(--sk-akzent) 10%, transparent); }
.schalter.an .s-ikon { background: var(--sk-akzent); color: var(--sk-akzent-text); }
.schalter .z-name { font-weight: 500; }

/* Tasten */
.tasten { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; flex: 1; align-content: center; }
.taste { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 16px; background: var(--sk-block); font-size: 13px; font-weight: 500; --mdc-icon-size: 24px; }
.taste:active { background: var(--sk-block2); }
.taste.an { background: color-mix(in srgb, var(--sk-akzent) 16%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--sk-akzent) 55%, transparent); }
.taste.an ha-icon { color: var(--sk-akzent); }

/* Kippschalter */
.kipp { flex: none; position: relative; width: 44px; height: 26px; border-radius: 999px; background: rgba(255,255,255,.14); transition: background .2s; padding: 0; }
.kipp::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); transition: transform .2s; }
.kipp.an { background: var(--sk-gruen); }
.kipp.an::after { transform: translateX(18px); }

/* Pop-up mit Bild */
.fenster.mit-bild { background-size: cover; background-position: center; }
.fenster.mit-bild .block { background: rgba(20,20,22,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: rgba(255,255,255,.1); }
.fenster.mit-bild, .fenster.mit-bild .b-titel { color: #fff; }

/* Klickbar */
[data-detail], .klickbar { cursor: pointer; }
.zeile[data-detail] { transition: background .15s, transform .15s; }
.zeile[data-detail]:hover, .schalter[data-detail]:hover { background: var(--sk-block2); }
.zeile[data-detail]:active, .wert:active { transform: scale(.98); }
.block.klickbar:hover { border-color: rgba(255,255,255,.14); }
.schalter .s-ikon { border: 0; cursor: pointer; }

/* Detail-Pop-up */
.detail { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.45); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); opacity: 0; transition: opacity .2s ease; }
.detail.sichtbar { opacity: 1; }
.d-box { width: min(500px, 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--sk-bg); color: var(--sk-text); border: 1px solid var(--sk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.6); overflow: hidden; transform: translateY(14px) scale(.97); transition: transform .25s ease; }
.d-box.mittel { width: min(760px, 100%); }
.sichtbar .d-box { transform: none; }
.d-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 10px; }
.d-kopf .ikon { background: var(--sk-block2); color: var(--sf, var(--sk-akzent)); }
.d-kopf .zu { margin-left: auto; }
.d-inhalt { overflow: auto; padding: 6px 18px 20px; display: flex; flex-direction: column; gap: 16px; }
.d-gross { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 6px 0; }
.d-wert { font-size: 40px; font-weight: 700; letter-spacing: -.02em; line-height: 1.05; text-align: center; }
.d-unter { font-size: 13px; color: var(--sk-text2); text-align: center; }
.d-unter:empty { display: none; }
.d-rund { width: 112px; height: 112px; border-radius: 50%; display: grid; place-items: center; background: var(--sk-block2); color: var(--sk-text2); --mdc-icon-size: 52px; transition: all .25s ease; }
.d-rund.an { background: var(--sk-akzent); color: var(--sk-akzent-text); box-shadow: 0 0 40px color-mix(in srgb, var(--sk-akzent) 45%, transparent); }
.d-rund.offen { background: color-mix(in srgb, var(--sk-orange) 22%, transparent); color: var(--sk-orange); }
.d-rund:active { transform: scale(.95); }
.d-knoepfe { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.d-knoepfe button { display: flex; align-items: center; gap: 8px; padding: 12px 18px; border-radius: 16px; background: var(--sk-block2); font-weight: 600; --mdc-icon-size: 20px; }
.d-knoepfe button.akz { background: var(--sk-akzent); color: var(--sk-akzent-text); }
.d-knoepfe button:active { transform: scale(.97); }
.d-regler { display: flex; align-items: center; gap: 12px; }
.d-knopf { flex: none; width: 46px; height: 46px; border-radius: 16px; background: var(--sk-block2); font-size: 24px; line-height: 1; display: grid; place-items: center; }
.d-knopf:active { background: var(--sk-akzent); color: var(--sk-akzent-text); }
input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; width: 100%; height: 10px; border-radius: 6px; outline: none; margin: 4px 0; background: linear-gradient(90deg, var(--sk-akzent) var(--v), rgba(255,255,255,.12) var(--v)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); cursor: pointer; }
input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: #fff; cursor: pointer; }
.d-chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.d-chips:empty { display: none; }
.d-chips button { padding: 8px 14px; border-radius: 999px; background: var(--sk-block); border: 1px solid var(--sk-rand); font-size: 13px; font-weight: 500; transition: all .15s; }
.d-chips button.an { background: var(--sk-akzent); border-color: transparent; color: var(--sk-akzent-text); }
.d-sek { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--sk-text2); text-align: center; margin-bottom: -8px; }
.d-rob-bild { height: 200px; display: flex; align-items: center; justify-content: center; }
.d-rob-bild .roboter-img { width: 90%; height: 100%; object-fit: contain; }

.d-graph { background: var(--sk-blockbg); color: var(--sk-text); border: 1px solid var(--sk-rand); border-radius: 20px; padding: 12px 14px; }
.d-graph-kopf { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--sk-text2); }
.bereich { display: flex; gap: 4px; text-transform: none; letter-spacing: 0; }
.bereich button { padding: 4px 9px; border-radius: 999px; font-size: 12px; background: var(--sk-block2); }
.bereich button.an { background: var(--sk-akzent); color: var(--sk-akzent-text); }
.graph-wrap { position: relative; padding-left: 38px; }
.graph { width: 100%; height: 150px; display: block; overflow: visible; }
.g-linie { stroke: rgba(255,255,255,.06); stroke-dasharray: 4 6; vector-effect: non-scaling-stroke; }
.g-achse-y { position: absolute; left: 0; top: 0; height: 150px; display: flex; flex-direction: column; justify-content: space-between; font-size: 11px; color: var(--sk-text2); }
.g-achse-x { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--sk-text2); }
.g-werte { display: flex; justify-content: space-around; gap: 8px; margin: 12px -38px 0 0; padding-top: 10px; border-top: 1px solid var(--sk-rand); font-size: 12px; color: var(--sk-text2); }
.g-werte b { color: var(--sk-text); font-weight: 600; margin-left: 3px; }
.d-lade { padding: 26px 0; text-align: center; color: var(--sk-text2); font-size: 13px; }
.zeitleiste { display: flex; flex-direction: column; }
.zl { display: flex; align-items: center; gap: 10px; padding: 8px 2px; border-bottom: 1px solid var(--sk-rand); font-size: 13.5px; }
.zl:last-child { border-bottom: 0; }
.zl-punkt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.2); }
.zl.jetzt .zl-punkt { background: var(--sk-akzent); box-shadow: 0 0 8px var(--sk-akzent); }
.zl-wert { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.zl.jetzt .zl-wert { font-weight: 600; }
.zl-zeit { font-size: 12px; color: var(--sk-text2); white-space: nowrap; }
.d-attr { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.d-attr > div { min-width: 0; padding: 10px 12px; border-radius: 14px; background: var(--sk-block); }
.d-attr span { display: block; font-size: 11.5px; color: var(--sk-text2); margin-bottom: 2px; }
.d-attr b { display: block; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mehr { align-self: center; display: flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 999px; background: var(--sk-block); font-size: 13px; color: var(--sk-text2); --mdc-icon-size: 16px; text-decoration: none; }
.mehr:hover { background: var(--sk-block2); color: var(--sk-text); }
.d-links { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }

/* Rückfrage */
.frage { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; background: rgba(0,0,0,.45); }
.frage-box { width: min(340px, 90vw); padding: 22px; border-radius: 24px; background: var(--sk-bg); color: var(--sk-text); border: 1px solid var(--sk-rand); box-shadow: 0 20px 60px rgba(0,0,0,.5); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; --mdc-icon-size: 40px; }
.frage-box ha-icon { color: var(--sk-orange); }
.frage-text { font-size: 15px; font-weight: 500; }
.frage-knoepfe { display: flex; gap: 10px; width: 100%; }
.frage-knoepfe button { flex: 1; padding: 11px; border-radius: 14px; background: var(--sk-block2); font-weight: 600; }
.frage-knoepfe button.ja { background: var(--sk-akzent); color: var(--sk-akzent-text); }

/* Helle Blöcke */
.raster.bl-hell .block, .d-box.bl-hell .d-graph { --sk-text: #1c1c1e; --sk-text2: rgba(0,0,0,.58); --sk-block: rgba(0,0,0,.05); --sk-block2: rgba(0,0,0,.09); --sk-rand: rgba(0,0,0,.08); }
.raster.bl-hell .h-bg, .raster.bl-hell .r-bg { stroke: rgba(0,0,0,.1); }

/* ---------- Saugroboter ---------- */
.roboter-svg .buerste { transform-box: fill-box; transform-origin: center; }
.roboter-svg.faehrt .buerste { animation: sk-dreh .6s linear infinite; }
.roboter-svg.faehrt .lidar { animation: sk-puls 1s ease-in-out infinite; }
.roboter-svg.faehrt { animation: sk-wackel 3.2s ease-in-out infinite; }
.roboter-svg .led { filter: drop-shadow(0 0 3px #34c759); }
@keyframes sk-dreh { to { transform: rotate(360deg); } }
@keyframes sk-wackel { 0%,100% { transform: translateX(0) rotate(0); } 25% { transform: translateX(-3%) rotate(-1.2deg); } 75% { transform: translateX(3%) rotate(1.2deg); } }
.k-tasten { position: absolute; top: 14px; right: 14px; display: flex; gap: 8px; z-index: 2; }
.k-taste { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.1); color: var(--sk-text); --mdc-icon-size: 21px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); transition: transform .15s, background .15s; }
.k-taste.akz { background: var(--sk-akzent); color: var(--sk-akzent-text); box-shadow: 0 4px 16px color-mix(in srgb, var(--sk-akzent) 35%, transparent); }
.k-taste:active { transform: scale(.92); }
ha-card.kachel.hell .k-taste:not(.akz) { background: rgba(0,0,0,.08); }
.mit-tasten .kopf { padding-right: 96px; }
.k-chip.fehler { background: color-mix(in srgb, var(--sk-rot) 22%, transparent); }
.k-chip.fehler ha-icon { color: var(--sk-rot); }
.k-fortschritt { font-size: 12.5px; color: var(--sk-text2); display: flex; gap: 10px; }
.k-fortschritt b { color: var(--sk-text); font-weight: 600; }

/* Fehler-Banner */
.banner { display: flex; align-items: center; gap: 10px; padding: 10px 14px; margin: 0 0 12px; border-radius: 16px; background: color-mix(in srgb, var(--sk-rot) 16%, transparent); color: var(--sk-text); font-size: 14px; --mdc-icon-size: 22px; }
.banner ha-icon { color: var(--sk-rot); flex: none; }
.banner span { flex: 1; min-width: 0; }

/* Roboter-Block */
.b-rob-bild { flex: 1 1 auto; min-height: 130px; display: flex; align-items: center; justify-content: center; }
.b-rob-bild .roboter-img { width: 88%; max-height: 230px; height: 100%; object-fit: contain; filter: drop-shadow(0 18px 24px rgba(0,0,0,.45)); }
.rob-status { display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 600; flex-wrap: wrap; text-align: center; }
.rob-status .punkt { width: 9px; height: 9px; }
.rob-status small { font-weight: 500; color: var(--sk-text2); font-size: 13px; }

/* Steuerung */
.steuer { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.steuer button { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 64px; padding: 10px 8px; border-radius: 18px; background: var(--sk-block2); font-size: 12px; font-weight: 500; color: var(--sk-text); --mdc-icon-size: 24px; transition: transform .15s, background .15s; }
.steuer button .rund { width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.06); }
.steuer button.haupt .rund { background: var(--sk-akzent); color: var(--sk-akzent-text); box-shadow: 0 6px 20px color-mix(in srgb, var(--sk-akzent) 35%, transparent); }
.steuer button:active { transform: scale(.95); }
.steuer.klein button { background: none; padding: 4px; min-width: 56px; }
.b-steuer { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 12px; }
.b-steuer .steuer { flex-wrap: wrap; }
.b-steuer .steuer button { flex: 1 1 70px; }

/* Karte */
.b-karte { flex: 1; min-height: 140px; display: flex; align-items: center; justify-content: center; border-radius: 16px; overflow: hidden; background: rgba(0,0,0,.18); }
.b-karte img { width: 100%; height: 100%; object-fit: contain; display: block; }
.d-karte { border-radius: 18px; overflow: hidden; background: rgba(0,0,0,.2); }
.d-karte img { width: 100%; max-height: 62vh; object-fit: contain; display: block; }

/* Auswahl-Chips (Saugstufe, Wischen) */
.wahl { display: flex; flex-wrap: wrap; gap: 8px; }
.wahl button { display: flex; align-items: center; gap: 6px; padding: 9px 13px; border-radius: 14px; background: var(--sk-block); border: 1px solid var(--sk-rand); font-size: 13px; font-weight: 500; --mdc-icon-size: 18px; transition: all .15s; }
.wahl button.an { background: var(--sk-akzent); color: var(--sk-akzent-text); border-color: transparent; }
.wahl button:active { transform: scale(.96); }
.wahl-gruppe { display: flex; flex-direction: column; gap: 8px; }
.wahl-gruppe + .wahl-gruppe { margin-top: 4px; }
.wahl-titel { font-size: 12.5px; color: var(--sk-text2); display: flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.saug { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 10px; }
.saug-gross { display: flex; align-items: center; gap: 12px; --mdc-icon-size: 34px; }
.saug-gross ha-icon { color: var(--sk-akzent); }
.saug-gross b { font-size: 24px; font-weight: 600; }

/* Räume */
.raeume { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
.raum { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 12px; border-radius: 16px; background: var(--sk-block); border: 1px solid transparent; text-align: left; font-size: 13.5px; font-weight: 500; --mdc-icon-size: 22px; transition: all .15s; min-height: 76px; }
.raum ha-icon { color: var(--sk-text2); }
.raum.an { background: color-mix(in srgb, var(--sk-akzent) 16%, transparent); border-color: color-mix(in srgb, var(--sk-akzent) 60%, transparent); }
.raum.an ha-icon { color: var(--sk-akzent); }
.raum.an::after { content: "✓"; position: absolute; top: 8px; right: 10px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; background: var(--sk-akzent); color: var(--sk-akzent-text); font-size: 12px; font-weight: 700; }
.raum.jetzt { box-shadow: inset 0 0 0 2px var(--sk-gruen); }
.raum:active { transform: scale(.97); }
.raum-fuss { display: flex; align-items: center; gap: 8px; margin-top: auto; flex-wrap: wrap; }
.raum-fuss .los { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 14px; border-radius: 14px; background: var(--sk-akzent); color: var(--sk-akzent-text); font-weight: 600; --mdc-icon-size: 20px; }
.raum-fuss .los:disabled { opacity: .4; cursor: default; }
.raum-fuss .mal { padding: 11px 12px; border-radius: 14px; background: var(--sk-block2); font-weight: 600; min-width: 48px; }

/* Wartung */
.teile { display: flex; flex-direction: column; gap: 6px; }
.teil { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 4px 12px; padding: 10px; border-radius: 14px; transition: background .15s; }
.teil:hover { background: var(--sk-block2); }
.teil > ha-icon { grid-row: span 2; color: var(--tf, var(--sk-text2)); --mdc-icon-size: 22px; }
.teil .t-name { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.teil .t-wert { font-size: 13.5px; font-weight: 600; text-align: right; white-space: nowrap; }
.teil .t-balken { grid-column: 2 / 4; height: 6px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; }
.teil .t-balken > div { height: 100%; border-radius: inherit; background: var(--tf, var(--sk-gruen)); }
.teil .t-reset { grid-column: 3; grid-row: 1; }
.reset { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; background: var(--sk-block2); color: var(--sk-text2); --mdc-icon-size: 18px; }
.reset:hover { color: var(--sk-text); }
.teil.mit-reset { grid-template-columns: auto 1fr auto auto; }
.teil.mit-reset .t-balken { grid-column: 2 / 5; }
.teil.mit-reset .t-reset { grid-column: 4; }

/* Station */
.station-kopf { display: flex; align-items: center; gap: 10px; }
.station-ikon { flex: none; width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; background: var(--sk-block2); color: var(--sk-text2); --mdc-icon-size: 22px; }
.station-kopf.aktiv .station-ikon { background: color-mix(in srgb, var(--sk-blau) 22%, transparent); color: var(--sk-blau); }
.station-text { flex: 1; min-width: 0; }
.station-text b { display: block; font-size: 15px; }
.station-text span { font-size: 12px; color: var(--sk-text2); }

/* Statistik */
.statistik { flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 8px; }
.statistik .wert { min-height: 70px; }
.statistik .w-wert { font-size: 22px; }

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

class SaugroboterKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("saugroboter-karte-editor");
  }
  static getStubConfig(hass) {
    return skStandard(hass);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._verlauf = {};
    this._laed = {};
    this._wahl = {};
    this._mal = {};
    this._busy = false;
  }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    this._config = hfNorm({
      ...config,
      bloecke: Array.isArray(config.bloecke) ? config.bloecke : [],
      kachel_infos: Array.isArray(config.kachel_infos) ? config.kachel_infos : ["saugstufe", "raum", "flaeche", "dauer"],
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
    Object.keys(SK_FELDER).forEach((k) => c[k] && l.add(c[k]));
    if (c.bild_entity) l.add(c.bild_entity);
    (c.kachel_extra || []).forEach((e) => e && l.add(typeof e === "string" ? e : e.entity));
    c.bloecke.forEach((b) => {
      ["entity"].forEach((k) => b[k] && l.add(b[k]));
      (b.eintraege || []).forEach((e) => { if (e.entity) l.add(e.entity); if (e.reset) l.add(e.reset); });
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

  /* Hat der Roboter diese Funktion? (ohne Angabe: ja) */
  _kann(bit) {
    const sf = this._hass?.states?.[this._config.entity]?.attributes?.supported_features;
    return sf === undefined || sf === null || !!(sf & bit);
  }

  /* Gemeinsame Werte von Kachel und Pop-up */
  _daten() {
    const c = this._config, h = this._hass;
    const v = h.states[c.entity];
    const z = skZustand(v);
    const akku = skAkkuWert(h, c);
    const laedt = skLaedt(h, c, akku);
    const fehler = skFehlerText(h, c);
    const zs = SK_ZUSTAND[z] || null;
    let haupt = v ? (skOk(v) ? skFmt(h, v) : "Nicht verfügbar") : "Roboter fehlt";
    if (v && skOk(v) && h.formatEntityState === undefined && zs) haupt = zs.text;
    if (haupt === v?.state && zs) haupt = zs.text;
    const st = h.states[c.status];
    const neben = [];
    if (skOk(st)) {
      const t = skFmt(h, st), roh = String(st.state).toLowerCase();
      const doppelt = (z === "cleaning" && /clean|reinig|saug/.test(roh)) || (z === "returning" && /return|home|dock|zurück/.test(roh)) || (z === "error" && /err|fehler/.test(roh)) || (z === "paused" && /pause/.test(roh));
      if (!doppelt && t.toLowerCase() !== haupt.toLowerCase()) neben.push(t);
    }
    if (laedt && !neben.some((t) => /lad|lädt|charg/i.test(t))) neben.push("Lädt");
    const raum = h.states[c.raum];
    if (z === "cleaning" && skOk(raum)) neben.push(skFmt(h, raum));
    const farbe = fehler ? "var(--sk-rot)" : laedt && z !== "cleaning" ? "var(--sk-gruen)" : zs ? zs.farbe : "var(--sk-grau)";
    const hex = fehler || z === "error" ? "#ff453a" : z === "cleaning" ? "#34c759" : z === "returning" ? "#0a9be8" : z === "paused" ? "#ff9f0a" : null;
    return {
      v, z, akku, laedt, fehler,
      aktiv: z === "cleaning" || z === "returning",
      status: [haupt, ...neben].join(" · "),
      farbe, hex,
      akkuFarbe: skAkkuFarbe(akku, laedt),
      saug: skSaug(h, c),
    };
  }

  /* Text eines Zustands; Zeitpunkte als „heute 10:24“ */
  _wert(s) {
    if (!s) return "—";
    if (s.attributes?.device_class === "timestamp") {
      const t = new Date(s.state).getTime();
      if (!isNaN(t)) return skZeit(t);
    }
    return skFmt(this._hass, s);
  }

  /* Eine Info für die Kachel: { icon, text, klasse } */
  _info(key) {
    const c = this._config, h = this._hass, f = SK_FELDER[key];
    if (key === "saugstufe") {
      const sg = skSaug(h, c);
      if (!sg || !sg.wert) return null;
      return { icon: skSaugIcon(sg.wert, sg.liste.indexOf(sg.wert), sg.liste.length), text: skSaugText(h, sg), klasse: "", lbl: f.kurz, ent: sg.ent };
    }
    if (key === "akku") {
      const p = skAkkuWert(h, c);
      if (p === null) return null;
      const l = skLaedt(h, c, p);
      return { icon: skAkkuIcon(p, l), text: `${p} %`, klasse: l ? "gut" : p < 20 ? "warn" : "", lbl: f.kurz, ent: c.akku || c.entity };
    }
    const ent = f ? c[key] : key;
    const s = h.states[ent];
    if (!s || (f && !skOk(s))) return null;
    let icon = f?.icon || s.attributes?.icon || SK_DOM_ICON[skDom(ent)] || "mdi:information-outline";
    let text = this._wert(s), klasse = "";
    if (skDom(ent) === "select") text = skOptText(h, s, s.state);
    const lbl = f ? f.kurz : skName(h, ent);
    if (key === "trocknen" && skDom(ent) === "binary_sensor") { if (s.state !== "on") return null; text = "Trocknet"; klasse = "akz"; }
    if (key === "trocknen" && skNum(s) === 0) return null;
    if (key === "raum") icon = "mdi:floor-plan";
    return { icon, text, klasse, lbl, ent };
  }

  /* ---------- Kachel ---------- */

  _kachelBauen() {
    this.shadowRoot.innerHTML = `<style>${SK_CSS}</style><ha-card class="kachel"></ha-card>`;
    this.shadowRoot.querySelector("ha-card").addEventListener("click", (e) => {
      const t = e.target.closest("[data-kakt]");
      if (t) {
        e.stopPropagation();
        return this._vac(t.dataset.kakt);
      }
      this._oeffnen();
    });
  }

  /* Dienst des Roboters aufrufen */
  _vac(dienst) {
    const ent = this._config.entity;
    if (!ent || !this._hass) return;
    if (dienst === "start_pause") {
      const z = skZustand(this._hass.states[ent]);
      dienst = z === "cleaning" ? (this._kann(SK_F.PAUSE) ? "pause" : "stop") : "start";
    }
    this._hass.callService("vacuum", dienst, { entity_id: ent });
  }

  _kachelUpdate() {
    const card = this.shadowRoot.querySelector("ha-card");
    if (!card || !this._hass) return;
    const c = this._config, d = this._daten();
    const k = hfKachel(c, { ...SK_FARBEN_OPT, status: d.hex });
    card.style.background = k.bg;
    const tasten = c.kachel_tasten !== false && c.entity;
    card.className = `kachel ${k.hell ? "hell" : ""} ${k.art === "bild" && c.kachel_bild ? "mit-bild" : ""} ${d.laedt ? "laedt" : ""} ${d.aktiv ? "aktiv" : ""} ${tasten ? "mit-tasten" : ""}`;
    Object.entries({ "--sk-akzent": null, "--sk-akzent-text": null, ...skFarbVars(c) }).forEach(([n, v]) => (v ? card.style.setProperty(n, v) : card.style.removeProperty(n)));
    card.style.setProperty("--hf", d.akkuFarbe);
    card.style.setProperty("--sf", d.farbe);
    const zeigeAkku = c.kachel_akku !== false && d.akku !== null;
    const infos = [...(c.kachel_infos || []), ...(c.kachel_extra || []).map((e) => (typeof e === "string" ? e : e?.entity))]
      .filter(Boolean).map((key) => this._info(key)).filter(Boolean);
    if (d.fehler && c.kachel_fehler !== false) infos.unshift({ icon: "mdi:alert-circle", text: d.fehler, klasse: "fehler", lbl: "Fehler" });
    const reinigt = d.z === "cleaning";
    card.innerHTML = `
      ${c.kachel_bild_zeigen !== false ? `<div class="k-bild">${skBildHtml(this._hass, c, "", reinigt)}</div>` : ""}
      ${tasten ? `<div class="k-tasten">
        <button class="k-taste ${reinigt ? "" : "akz"}" data-kakt="start_pause" title="${reinigt ? "Pause" : "Start"}"><ha-icon icon="${reinigt ? "mdi:pause" : "mdi:play"}"></ha-icon></button>
        <button class="k-taste ${d.z === "returning" ? "akz" : ""}" data-kakt="return_to_base" title="Zur Station"><ha-icon icon="mdi:home-import-outline"></ha-icon></button>
      </div>` : ""}
      <div class="inhalt">
        <div class="kopf">
          <div class="ikon"><ha-icon icon="${skEsc(c.icon || "mdi:robot-vacuum")}"></ha-icon></div>
          <div class="kopf-text">
            <div class="name">${skEsc(c.name || "Saugroboter")}</div>
            <div class="status"><span class="punkt"></span>${skEsc(d.status)}</div>
          </div>
        </div>
        <div class="k-unten">
          ${zeigeAkku ? `<div class="k-akku-wrap">
            <div class="k-akku">
              <div class="k-akku-zahl"><ha-icon icon="${skAkkuIcon(d.akku, d.laedt)}"></ha-icon>${d.akku}<small>%</small></div>
              ${d.laedt ? `<div class="k-akku-rest">Lädt</div>` : ""}
            </div>
            <div class="balken"><div class="fuell" style="width:${d.akku}%"></div></div>
          </div>` : ""}
          ${infos.length ? `<div class="k-chips">${infos.map((i) => `<span class="k-chip ${i.klasse}" title="${skEsc(i.lbl)}"><ha-icon icon="${skEsc(i.icon)}"></ha-icon>${c.kachel_beschriftung && i.klasse !== "fehler" ? `<span class="k-lbl">${skEsc(i.lbl)}</span>` : ""}${skEsc(i.text)}</span>`).join("")}</div>` : ""}
        </div>
      </div>`;
  }

  /* ---------- Pop-up ---------- */

  _oeffnen() {
    if (this._pop) return;
    const host = document.createElement("div");
    host.className = "saugroboter-karte-popup";
    const sr = host.attachShadow({ mode: "open" });
    const c = this._config, pop = hfPopup(c);
    const breite = parseInt(c.popup_breite) || 1300;
    let ovStil = Object.entries(skFarbVars(c)).map(([k, v]) => `${k}:${v};`).join(""), fStil = `--pb:${breite}px;`, fKlasse = "";
    if (pop.farbe) ovStil += `--sk-bg:${pop.farbe};`;
    else if (pop.bild) { fStil += `background:${pop.bild};`; fKlasse = "mit-bild"; }
    sr.innerHTML = `
      <style>${SK_CSS}</style>
      <div class="overlay" style="${ovStil}">
        <div class="fenster ${fKlasse}" style="${fStil}">
          <div class="p-kopf"></div>
          <div class="p-body"><div class="banner-host"></div><div class="raster ${hfBlockHell(c) ? "bl-hell" : ""}"></div></div>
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
      if (w) w.textContent = `${skRund(parseFloat(t.value))}${t.dataset.einheit ? " " + t.dataset.einheit : ""}`;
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
    const sig = this._sig(this._entitaeten) + "|" + (this._detail ? this._sig([this._detail.ent]) : "") + "|" + JSON.stringify(this._wahl) + JSON.stringify(this._mal);
    if (!erzwingen && sig === this._popSig) return;
    this._popSig = sig;
    const c = this._config, d = this._daten();
    const kopf = this._pop.querySelector(".p-kopf");
    kopf.className = `p-kopf ${d.laedt ? "laedt" : ""} ${d.aktiv ? "aktiv" : ""}`;
    kopf.style.setProperty("--sf", d.farbe);
    kopf.style.setProperty("--hf", d.akkuFarbe);
    const sg = d.saug;
    kopf.innerHTML = `
      <div class="ikon"><ha-icon icon="${skEsc(c.icon || "mdi:robot-vacuum")}"></ha-icon></div>
      <div class="kopf-text">
        <div class="name">${skEsc(c.name || "Saugroboter")}</div>
        <div class="status"><span class="punkt"></span>${skEsc(d.status)}</div>
      </div>
      <div class="p-kurz">
        ${d.akku !== null ? `<span class="pill klickbar" ${this._det(c.akku || c.entity, "Akku", "mdi:battery")}><ha-icon icon="${skAkkuIcon(d.akku, d.laedt)}"></ha-icon>${d.akku} %</span>` : ""}
        ${sg && sg.wert ? `<span class="pill klickbar" ${this._det(sg.ent, "Saugstufe", "mdi:fan")}><ha-icon icon="${skSaugIcon(sg.wert, sg.liste.indexOf(sg.wert), sg.liste.length)}"></ha-icon>${skEsc(skSaugText(this._hass, sg))}</span>` : ""}
      </div>
      <button class="zu" data-akt="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;
    const banner = this._pop.querySelector(".banner-host");
    banner.innerHTML = d.fehler ? `<div class="banner klickbar" ${this._det(c.fehler || c.entity, "Fehler", "mdi:alert-circle")}><ha-icon icon="mdi:alert-circle"></ha-icon><span>${skEsc(d.fehler)}</span></div>` : "";
    const raster = this._pop.querySelector(".raster");
    raster.innerHTML = c.bloecke.map((b, i) => this._block(b, i, d)).join("") || `<div class="block w4"><div class="b-leer">Noch keine Blöcke. Im Editor unter „Pop-up-Blöcke“ hinzufügen.</div></div>`;
    if (this._detail) this._detailRender();
  }

  _block(b, i, d) {
    const breite = Math.min(4, Math.max(1, parseInt(b.breite) || 1));
    const hoehe = Math.min(3, Math.max(1, parseInt(b.hoehe) || 1));
    const kl = `block w${breite} h${hoehe} t-${b.typ}`;
    const titel = (rechts = "") => (b.titel ? `<div class="b-titel"><span>${skEsc(b.titel)}</span>${rechts}</div>` : "");
    const f = this[`_b_${b.typ}`];
    if (!f) return `<div class="${kl}">${titel()}<div class="b-leer">Unbekannter Typ: ${skEsc(b.typ)}</div></div>`;
    return f.call(this, b, i, kl, titel, d);
  }

  /* Attribut zum Öffnen des Detail-Pop-ups */
  _det(ent, name, icon, reset) {
    if (!ent) return "";
    return `data-detail="${skEsc(ent)}"${name ? ` data-dname="${skEsc(name)}"` : ""}${icon ? ` data-dicon="${skEsc(icon)}"` : ""}${reset ? ` data-dreset="${skEsc(reset)}"` : ""}`;
  }

  /* Knöpfe Start/Pause, Stopp, Zur Station, Spot, Orten */
  _steuerKnoepfe(d, klein) {
    const z = d.z;
    const k = [];
    const knopf = (dienst, icon, text, haupt) => `<button class="${haupt ? "haupt" : ""}" data-akt="vac" data-dienst="${dienst}" title="${skEsc(text)}"><span class="rund"><ha-icon icon="${icon}"></ha-icon></span>${skEsc(text)}</button>`;
    if (z === "cleaning") k.push(this._kann(SK_F.PAUSE) ? knopf("pause", "mdi:pause", "Pause", true) : knopf("stop", "mdi:stop", "Stopp", true));
    else k.push(knopf("start", "mdi:play", z === "paused" ? "Weiter" : "Start", true));
    if (this._kann(SK_F.STOP) && (z === "cleaning" || z === "paused" || z === "returning" || !klein)) k.push(knopf("stop", "mdi:stop", "Stopp"));
    if (this._kann(SK_F.RETURN)) k.push(knopf("return_to_base", "mdi:home-import-outline", "Zur Station", z === "returning"));
    if (this._kann(SK_F.SPOT) && !klein) k.push(knopf("clean_spot", "mdi:target", "Spot"));
    if (this._kann(SK_F.LOCATE)) k.push(knopf("locate", "mdi:map-marker-radius-outline", "Orten"));
    return `<div class="steuer ${klein ? "klein" : ""}">${k.join("")}</div>`;
  }

  _b_roboter(b, i, kl, titel, d) {
    const liste = (b.eintraege || []).filter((e) => e.entity).map((e) => this._zeile(e)).join("");
    return `<div class="${kl} ${d.aktiv ? "aktiv" : ""}" style="--sf:${d.farbe}">${titel()}
      <div class="b-rob-bild klickbar" data-akt="roboter">${skBildHtml(this._hass, this._config, "", d.z === "cleaning")}</div>
      <div class="rob-status klickbar" ${this._det(this._config.entity, this._config.name || "Saugroboter", "mdi:robot-vacuum")}><span class="punkt"></span>${skEsc(d.status)}</div>
      ${b.steuerung !== false ? this._steuerKnoepfe(d, true) : ""}
      ${liste ? `<div class="liste">${liste}</div>` : ""}
    </div>`;
  }

  _b_steuerung(b, i, kl, titel, d) {
    return `<div class="${kl}">${titel()}<div class="b-steuer">${this._steuerKnoepfe(d, false)}</div></div>`;
  }

  _b_akku(b, i, kl, titel, d) {
    const c = this._config, h = this._hass;
    const ent = b.entity || c.akku || c.entity;
    const p = b.entity ? skNum(h.states[b.entity]) : d.akku;
    const unter = [];
    if (d.laedt) unter.push(`<span style="color:var(--sk-gruen)">⚡ Lädt</span>`);
    else if (d.z === "docked") unter.push(`<span>An der Station</span>`);
    return `<div class="${kl} klickbar ${p === null ? "fehlt" : ""}" ${this._det(ent, b.titel || "Akku", "mdi:battery")}>
      <div class="b-halb">${skHalb((p ?? 0) / 100, skAkkuFarbe(p, d.laedt), `${p ?? "—"}<small>%</small>`, b.titel || "Akku", d.laedt)}</div>
      ${unter.length ? `<div class="b-halb-unter">${unter.join("")}</div>` : ""}
    </div>`;
  }

  _b_karte(b, i, kl, titel) {
    const ent = b.entity || this._config.karte;
    const url = skKarteUrl(this._hass, ent);
    return `<div class="${kl}">${titel()}
      <div class="b-karte klickbar" data-akt="karte" data-ent="${skEsc(ent || "")}">${url ? `<img src="${skEsc(url)}" alt="Karte">` : `<div class="b-leer">${ent ? "Karte nicht verfügbar" : "Keine Karte gewählt"}</div>`}</div>
    </div>`;
  }

  /* Chips einer Auswahl (select) */
  _wahlHtml(ent, icon, titel) {
    const h = this._hass, s = h.states[ent];
    if (!s) return "";
    const e = skEsc(ent);
    let inhalt;
    if (["select", "input_select"].includes(skDom(ent))) {
      inhalt = `<div class="wahl">${(s.attributes?.options || []).map((o) => `<button class="${o === s.state ? "an" : ""}" data-akt="option" data-ent="${e}" data-v="${skEsc(o)}">${skEsc(skOptText(h, s, o))}</button>`).join("")}</div>`;
    } else {
      inhalt = `<div class="zeile klickbar" ${this._det(ent, titel, icon)}><ha-icon icon="${skEsc(icon)}"></ha-icon><div class="z-name">${skEsc(titel)}</div><div class="z-wert">${skEsc(this._wert(s))}</div></div>`;
      return `<div class="wahl-gruppe">${inhalt}</div>`;
    }
    return `<div class="wahl-gruppe"><div class="wahl-titel klickbar" ${this._det(ent, titel, icon)}><ha-icon icon="${skEsc(icon)}"></ha-icon>${skEsc(titel)}</div>${inhalt}</div>`;
  }

  _b_saugstufe(b, i, kl, titel, d) {
    const h = this._hass, sg = d.saug;
    if (!sg) return `<div class="${kl} fehlt">${titel()}<div class="b-leer">Der Roboter meldet keine Saugstufen</div></div>`;
    const n = sg.liste.length;
    const knoepfe = sg.liste.map((w, j) => `<button class="${w === sg.wert ? "an" : ""}" data-akt="saug" data-v="${skEsc(w)}"><ha-icon icon="${skSaugIcon(w, j, n)}"></ha-icon>${skEsc(skSaugText(h, sg, w))}</button>`).join("");
    return `<div class="${kl}">${titel()}
      <div class="saug">
        <div class="saug-gross klickbar" ${this._det(sg.ent, "Saugstufe", "mdi:fan")}><ha-icon icon="${skSaugIcon(sg.wert, sg.liste.indexOf(sg.wert), n)}"></ha-icon><b>${skEsc(skSaugText(h, sg) || "—")}</b></div>
        <div class="wahl">${knoepfe}</div>
      </div>
    </div>`;
  }

  _b_wischen(b, i, kl, titel) {
    const c = this._config;
    const gruppen = [
      ["reinigungsmodus", "Reinigungsmodus"], ["wischmodus", "Wischmodus"], ["wasserstufe", "Wasserstufe"],
    ].filter(([k]) => c[k] && b[`${k}_zeigen`] !== false).map(([k, t]) => this._wahlHtml(c[k], SK_FELDER[k].icon, t));
    (b.eintraege || []).filter((e) => e.entity).forEach((e) => gruppen.push(this._wahlHtml(e.entity, e.icon || "mdi:tune-variant", skName(this._hass, e.entity, e.name))));
    const html = gruppen.filter(Boolean).join("");
    return `<div class="${kl}">${titel()}${html || `<div class="b-leer">Unter „Roboter“ Reinigungsmodus, Wischmodus oder Wasserstufe wählen</div>`}</div>`;
  }

  _b_raeume(b, i, kl, titel) {
    const h = this._hass, c = this._config;
    const wahl = this._wahl[i] || [];
    const mal = this._mal[i] || 1;
    const jetzt = skZustand(h.states[c.entity]) === "cleaning" ? String(h.states[c.raum]?.state || "").toLowerCase() : "";
    const raeume = (b.eintraege || []).map((r, j) => {
      if (!r.name && !r.entity) return "";
      const name = r.name || skName(h, r.entity);
      return `<button class="raum ${wahl.includes(j) ? "an" : ""} ${jetzt && jetzt === name.toLowerCase() ? "jetzt" : ""}" data-akt="raum" data-i="${i}" data-j="${j}">
        <ha-icon icon="${skEsc(r.icon || "mdi:floor-plan")}"></ha-icon>${skEsc(name)}</button>`;
    }).join("");
    return `<div class="${kl}">${titel(b.titel ? `<span class="rechts">${wahl.length ? `${wahl.length} gewählt` : "Antippen zum Wählen"}</span>` : "")}
      <div class="raeume">${raeume || `<div class="b-leer">Im Editor Räume eintragen</div>`}</div>
      ${raeume ? `<div class="raum-fuss">
        ${b.wiederholen !== false ? `<button class="mal" data-akt="raummal" data-i="${i}" title="Wie oft reinigen">${mal}×</button>` : ""}
        <button class="los" data-akt="raumlos" data-i="${i}" ${wahl.length ? "" : "disabled"}><ha-icon icon="mdi:play"></ha-icon>${wahl.length ? `${wahl.length === 1 ? "Raum" : wahl.length + " Räume"} reinigen` : "Räume wählen"}</button>
      </div>` : ""}
    </div>`;
  }

  _b_wartung(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const p = skTeilProzent(s, e.max);
      const farbe = p === null ? "var(--sk-grau)" : p > 30 ? "var(--sk-gruen)" : p > 10 ? "var(--sk-gelb)" : "var(--sk-rot)";
      const wert = s ? this._wert(s) + (p !== null && s.attributes?.unit_of_measurement !== "%" ? ` · ${Math.round(p)} %` : "") : "nicht gefunden";
      return `<div class="teil ${e.reset ? "mit-reset" : ""} ${s ? "" : "fehlt"} klickbar" style="--tf:${farbe}" ${this._det(e.entity, e.name, e.icon, e.reset)}>
        <ha-icon icon="${skEsc(e.icon || "mdi:wrench-outline")}"></ha-icon>
        <div class="t-name">${skEsc(skName(h, e.entity, e.name))}</div>
        <div class="t-wert">${skEsc(wert)}</div>
        ${e.reset ? `<button class="reset t-reset" data-akt="reset" data-ent="${skEsc(e.reset)}" data-name="${skEsc(skName(h, e.entity, e.name))}" title="Zurücksetzen"><ha-icon icon="mdi:restore"></ha-icon></button>` : ""}
        <div class="t-balken"><div style="width:${p ?? 0}%"></div></div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="teile">${html || `<div class="b-leer">Keine Verbrauchsteile</div>`}</div></div>`;
  }

  _b_station(b, i, kl, titel) {
    const h = this._hass, c = this._config;
    const st = h.states[c.station_status];
    const tr = h.states[c.trocknen];
    const trockenAn = tr && (skDom(c.trocknen) === "binary_sensor" ? tr.state === "on" : (skNum(tr) ?? 0) > 0);
    const aktiv = trockenAn || (skOk(st) && !/idle|bereit|ok|none|normal|leer|0/i.test(st.state));
    const neben = [trockenAn ? `Trocknen: ${skDom(c.trocknen) === "binary_sensor" ? "läuft" : this._wert(tr)}` : ""].filter(Boolean).join(" · ");
    const tasten = [], rest = [];
    (b.eintraege || []).forEach((e, j) => {
      if (!e.entity) return;
      const s = h.states[e.entity], dom = skDom(e.entity);
      const icon = e.icon || s?.attributes?.icon || SK_DOM_ICON[dom] || "mdi:gesture-tap-button";
      if (["button", "input_button", "script", "scene"].includes(dom)) tasten.push(`<button class="taste ${s ? "" : "fehlt"}" data-akt="taste" data-i="${i}" data-j="${j}"><ha-icon icon="${skEsc(icon)}"></ha-icon>${skEsc(skName(h, e.entity, e.name))}</button>`);
      else if (["switch", "input_boolean"].includes(dom)) {
        const an = skAn(s);
        tasten.push(`<button class="taste ${an ? "an" : ""} ${s ? "" : "fehlt"}" data-akt="toggle" data-ent="${skEsc(e.entity)}" title="${an ? "Ausschalten" : "Einschalten"}"><ha-icon icon="${skEsc(icon)}"></ha-icon>${skEsc(skName(h, e.entity, e.name))}</button>`);
      } else rest.push(this._zeile(e));
    });
    return `<div class="${kl}">${titel()}
      ${st || tr ? `<div class="station-kopf ${aktiv ? "aktiv" : ""} klickbar" ${this._det(c.station_status || c.trocknen, "Station", "mdi:home-import-outline")}>
        <div class="station-ikon"><ha-icon icon="${trockenAn ? "mdi:weather-windy" : "mdi:home-import-outline"}"></ha-icon></div>
        <div class="station-text"><b>${skEsc(skOk(st) ? skFmt(h, st) : trockenAn ? "Trocknet" : "Station")}</b><span>${skEsc(neben)}</span></div>
      </div>` : ""}
      ${tasten.length ? `<div class="tasten">${tasten.join("")}</div>` : ""}
      ${rest.length ? `<div class="schalter-liste">${rest.join("")}</div>` : ""}
      ${!st && !tr && !tasten.length && !rest.length ? `<div class="b-leer">Keine Station eingetragen</div>` : ""}
    </div>`;
  }

  _b_statistik(b, i, kl, titel) {
    const c = this._config, h = this._hass;
    const felder = Array.isArray(b.felder) ? b.felder : ["flaeche", "dauer", "letzte", "gesamt_flaeche", "gesamt_dauer", "anzahl"];
    const kacheln = felder.filter((k) => SK_FELDER[k] && c[k] && h.states[c[k]]).map((k) => ({ entity: c[k], name: SK_FELDER[k].kurz, icon: SK_FELDER[k].icon }));
    (b.eintraege || []).filter((e) => e.entity).forEach((e) => kacheln.push(e));
    const html = kacheln.map((e) => {
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || SK_DOM_ICON[skDom(e.entity)] || "mdi:information-outline";
      return `<div class="wert ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <ha-icon icon="${skEsc(icon)}"></ha-icon>
        <div class="w-name">${skEsc(skName(h, e.entity, e.name))}</div>
        <div class="w-wert">${s ? skEsc(this._wert(s)) : "—"}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="statistik">${html || `<div class="b-leer">Unter „Roboter“ Fläche, Dauer oder Gesamtwerte wählen</div>`}</div></div>`;
  }

  _b_anzeige(b, i, kl) {
    const h = this._hass, s = h.states[b.entity];
    const v = skNum(s);
    const min = parseFloat(b.min) || 0, max = parseFloat(b.max) || 100;
    const farbe = hfFarbe(b.farbe) || "var(--sk-akzent)";
    return `<div class="${kl} klickbar ${s ? "" : "fehlt"}" ${this._det(b.entity, b.titel, b.icon)}>
      <div class="b-halb">${skHalb(((v ?? min) - min) / ((max - min) || 1), farbe, s ? skEsc(skFmt(h, s)) : "—", b.titel || skName(h, b.entity))}</div>
    </div>`;
  }

  _zeile(e, extraKl = "") {
    const h = this._hass, s = h.states[e.entity];
    const dom = skDom(e.entity);
    let icon = e.icon || s?.attributes?.icon || SK_DOM_ICON[dom] || "mdi:information-outline";
    let kl = extraKl;
    if (s && ["switch", "input_boolean"].includes(dom) && skAn(s)) kl += " an";
    return `<div class="zeile ${kl} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
      <ha-icon icon="${skEsc(icon)}"></ha-icon>
      <div class="z-name">${skEsc(skName(h, e.entity, e.name))}</div>
      <div class="z-wert">${s ? skEsc(skDom(e.entity) === "select" ? skOptText(h, s, s.state) : this._wert(s)) : "—"}</div>
    </div>`;
  }

  _b_liste(b, i, kl, titel) {
    const liste = (b.eintraege || []).filter((e) => e.entity).map((e) => this._zeile(e)).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${liste || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
  }

  _b_einstellungen(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      if (!s || !["switch", "input_boolean"].includes(skDom(e.entity))) return this._zeile(e);
      return `<div class="zeile ${skAn(s) ? "an" : ""}" ${this._det(e.entity, e.name, e.icon)}>
        <ha-icon icon="${skEsc(e.icon || s.attributes?.icon || SK_DOM_ICON.switch)}"></ha-icon>
        <div class="z-name">${skEsc(skName(h, e.entity, e.name))}</div>
        <button class="z-knopf" data-akt="toggle" data-ent="${skEsc(e.entity)}" aria-pressed="${skAn(s)}">${skAn(s) ? "Ein" : "Aus"}</button>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${html || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
  }

  _b_diagnose(b, i, kl, titel) {
    return this._b_liste(b, i, kl, titel);
  }

  _b_werte(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || SK_DOM_ICON[skDom(e.entity)] || "mdi:information-outline";
      return `<div class="wert ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <ha-icon icon="${skEsc(icon)}"></ha-icon>
        <div class="w-name">${skEsc(skName(h, e.entity, e.name))}</div>
        <div class="w-wert">${s ? skEsc(skFmt(h, s)) : "—"}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="werte">${html}</div></div>`;
  }

  _b_schalter(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const an = skAn(s);
      const icon = e.icon || s?.attributes?.icon || SK_DOM_ICON[skDom(e.entity)] || "mdi:power";
      return `<div class="schalter ${an ? "an" : ""} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <button class="s-ikon" data-akt="toggle" data-ent="${skEsc(e.entity)}"><ha-icon icon="${skEsc(icon)}"></ha-icon></button>
        <div class="z-name">${skEsc(skName(h, e.entity, e.name))}<small>${s ? skEsc(skFmt(h, s)) : "nicht gefunden"}</small></div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="schalter-liste">${html}</div></div>`;
  }

  _b_tasten(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || SK_DOM_ICON[skDom(e.entity)] || "mdi:gesture-tap-button";
      return `<button class="taste ${s ? "" : "fehlt"}" data-akt="taste" data-i="${i}" data-j="${j}"><ha-icon icon="${skEsc(icon)}"></ha-icon>${skEsc(skName(h, e.entity, e.name))}</button>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="tasten">${html}</div></div>`;
  }

  /* ---------- Detail-Pop-up ---------- */
  /* ---------- Detail-Pop-up ---------- */

  _detailOeffnen(ent, name, icon, art, reset) {
    this._detail = { ent, name, icon, art, reset, h: this._detail?.h || 24, neu: !this._detail };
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
    const r = D.art === "roboter" ? this._d_roboter() : D.art === "karte" ? this._d_karte(D) : this._d_ent(D);
    if (!r) return this._detailZu();
    const neu = D.neu;
    D.neu = false;
    const scroll = host.querySelector(".d-inhalt")?.scrollTop || 0;
    host.innerHTML = `
      <div class="detail ${neu ? "" : "sichtbar"}">
        <div class="d-box ${r.breit || ""} ${hfBlockHell(this._config) ? "bl-hell" : ""}" style="--sf:${r.farbe || "var(--sk-akzent)"}">
          <div class="d-kopf">
            <div class="ikon"><ha-icon icon="${skEsc(r.icon)}"></ha-icon></div>
            <div class="kopf-text"><div class="name">${skEsc(r.titel)}</div><div class="status">${r.unter || ""}</div></div>
            <button class="zu" data-akt="dzu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
          <div class="d-inhalt">${r.html}</div>
        </div>
      </div>`;
    if (neu) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelector(".detail")?.classList.add("sichtbar")));
    const inh = host.querySelector(".d-inhalt");
    if (inh) inh.scrollTop = scroll;
  }

  /* Detail des ganzen Roboters (Tipp aufs Bild) */
  _d_roboter() {
    const c = this._config, h = this._hass, d = this._daten();
    const zeilen = Object.keys(SK_FELDER).filter((k) => k !== "entity" && k !== "karte" && c[k] && h.states[c[k]]).map((k) =>
      this._zeile({ entity: c[k], name: SK_FELDER[k].kurz, icon: k === "akku" ? skAkkuIcon(d.akku, d.laedt) : SK_FELDER[k].icon }));
    if (!c.akku && d.akku !== null) zeilen.unshift(`<div class="zeile"><ha-icon icon="${skAkkuIcon(d.akku, d.laedt)}"></ha-icon><div class="z-name">Akku</div><div class="z-wert">${d.akku} %</div></div>`);
    return {
      titel: c.name || "Saugroboter", icon: c.icon || "mdi:robot-vacuum", breit: "mittel", farbe: d.farbe,
      unter: skEsc(d.status),
      html: `<div class="d-rob-bild klickbar" ${this._det(c.entity, c.name, "mdi:robot-vacuum")}>${skBildHtml(h, c, "", d.z === "cleaning")}</div>
        ${this._steuerKnoepfe(d, false)}
        <div class="liste">${zeilen.join("")}</div>${this._mehrKnopf(c.entity)}`,
    };
  }

  /* Karte groß */
  _d_karte(D) {
    const c = this._config, h = this._hass, d = this._daten();
    const ent = D.ent || c.karte;
    const url = skKarteUrl(h, ent);
    return {
      titel: "Karte", icon: "mdi:map", breit: "mittel", farbe: d.farbe, unter: skEsc(d.status),
      html: `<div class="d-karte">${url ? `<img src="${skEsc(url)}" alt="Karte">` : `<div class="d-lade">Keine Karte verfügbar</div>`}</div>
        ${this._steuerKnoepfe(d, false)}${this._mehrKnopf(ent)}`,
    };
  }

  _mehrKnopf(ent) {
    return ent && this._hass.states[ent]
      ? `<button class="mehr" data-akt="mehr" data-ent="${skEsc(ent)}"><ha-icon icon="mdi:open-in-new"></ha-icon>In Home Assistant öffnen</button>`
      : "";
  }

  _attrListe(s) {
    const weg = new Set(["friendly_name", "icon", "entity_picture", "attribution", "device_class", "unit_of_measurement", "state_class", "supported_features",
      "access_token", "options", "hvac_modes", "preset_modes", "fan_modes", "swing_modes", "min_temp", "max_temp", "target_temp_step", "min", "max", "step", "mode", "editable", "id", "code_format", "changed_by"]);
    if (skDom(s?.entity_id) === "climate") ["current_temperature", "temperature", "preset_mode", "fan_mode", "hvac_action", "target_temp_high", "target_temp_low"].forEach((k) => weg.add(k));
    if (skDom(s?.entity_id) === "device_tracker") ["latitude", "longitude", "gps_accuracy"].forEach((k) => weg.add(k));
    const zeilen = [];
    Object.entries(s?.attributes || {}).forEach(([k, v]) => {
      if (weg.has(k) || v === null || v === "" || typeof v === "object") return;
      let txt = skAttrFmt(this._hass, s, k);
      if (typeof v === "boolean" && txt === String(v)) txt = v ? "Ja" : "Nein";
      let name = k.replace(/_/g, " ");
      if (this._hass.formatEntityAttributeName) { try { name = this._hass.formatEntityAttributeName(s, k); } catch (e) { /* weiter */ } }
      zeilen.push([name, txt]);
    });
    if (!zeilen.length) return "";
    return `<div class="d-attr">${zeilen.map(([k, v]) => `<div><span>${skEsc(k)}</span><b title="${skEsc(v)}">${skEsc(v)}</b></div>`).join("")}</div>`;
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
    else inhalt = skGraphSvg(c.d, std, { farbe: "var(--sf)", einheit });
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
      <div class="zl ${k === 0 ? "jetzt" : ""}"><span class="zl-punkt"></span><span class="zl-wert">${skEsc(text(p.s))}</span><span class="zl-zeit">${k === 0 ? "seit " : ""}${skZeit(p.t)}</span></div>`).join("")}</div>`;
  }

  /* Detail des ganzen Autos (Tipp aufs Bild) */
  /* Detail einer beliebigen Entität: Steuerung je nach Art, Verlauf, Attribute */
  _d_ent(D) {
    const h = this._hass, ent = D.ent, s = h.states[ent];
    if (!s) return { titel: D.name || ent, icon: D.icon || "mdi:help-circle-outline", unter: "nicht gefunden", html: `<div class="d-lade">Entität „${skEsc(ent)}“ nicht gefunden</div>` };
    const dom = skDom(ent);
    const icon = D.icon || s.attributes?.icon || SK_DOM_ICON[dom] || "mdi:information-outline";
    const seit = `seit ${skZeit(new Date(s.last_changed).getTime())}`;
    const zahl = dom === "sensor" && !isNaN(parseFloat(s.state)) && isFinite(s.state) && s.attributes?.device_class !== "timestamp";
    const zahl2 = ["number", "input_number"].includes(dom);
    let oben = "", farbe = "var(--sk-akzent)";
    const e = skEsc(ent);
    if (dom === "vacuum") {
      const d = this._daten();
      farbe = d.farbe;
      const sg = ent === this._config.entity ? d.saug : null;
      oben = `<div class="d-gross">
          <div class="d-rund an" style="background:color-mix(in srgb, ${d.farbe} 22%, transparent);color:${d.farbe};box-shadow:none"><ha-icon icon="${(SK_ZUSTAND[d.z] || {}).icon || "mdi:robot-vacuum"}"></ha-icon></div>
          <div class="d-wert">${skEsc(d.status.split(" · ")[0])}</div>
          <div class="d-unter">${skEsc(d.status.split(" · ").slice(1).join(" · "))}</div>
        </div>
        ${ent === this._config.entity ? this._steuerKnoepfe(d, false) : ""}
        ${sg ? `<div class="d-sek">Saugstufe</div><div class="d-chips">${sg.liste.map((w) => `<button class="${w === sg.wert ? "an" : ""}" data-akt="saug" data-v="${skEsc(w)}">${skEsc(skSaugText(h, sg, w))}</button>`).join("")}</div>` : ""}`;
    } else if (["switch", "input_boolean", "light", "fan", "siren"].includes(dom)) {
      const an = skAn(s);
      oben = `<div class="d-gross">
        <button class="d-rund ${an ? "an" : ""}" data-akt="toggle" data-ent="${e}"><ha-icon icon="${skEsc(icon)}"></ha-icon></button>
        <div class="d-wert">${skEsc(skFmt(h, s))}</div><div class="d-unter">Antippen zum Schalten</div>
      </div>`;
    } else if (["number", "input_number"].includes(dom)) {
      const a = s.attributes || {};
      const min = parseFloat(a.min) || 0, max = parseFloat(a.max) || 100, step = parseFloat(a.step) || 1;
      const v = parseFloat(s.state) || 0;
      const ein = a.unit_of_measurement || "";
      oben = `<div class="d-gross"><div class="d-wert live-wert">${skRund(v)}${ein ? " " + skEsc(ein) : ""}</div></div>
        <div class="d-regler">
          <button class="d-knopf" data-akt="zahlschritt" data-ent="${e}" data-d="-1">−</button>
          <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-akt="zahl" data-ent="${e}" data-einheit="${skEsc(ein)}" style="--v:${((v - min) / ((max - min) || 1)) * 100}%">
          <button class="d-knopf" data-akt="zahlschritt" data-ent="${e}" data-d="1">+</button>
        </div>`;
    } else if (["select", "input_select"].includes(dom)) {
      oben = `<div class="d-gross"><div class="d-wert">${skEsc(skOptText(h, s, s.state))}</div></div>
        <div class="d-chips">${(s.attributes?.options || []).map((o) => `<button class="${o === s.state ? "an" : ""}" data-akt="option" data-ent="${e}" data-v="${skEsc(o)}">${skEsc(skOptText(h, s, o))}</button>`).join("")}</div>`;
    } else if (dom === "time") {
      oben = `<div class="d-gross"><input class="d-zeit" type="time" value="${skEsc(String(s.state).slice(0, 5))}" data-akt="zeit" data-ent="${e}" aria-label="Uhrzeit"></div>`;
    } else if (["button", "input_button", "script", "scene"].includes(dom)) {
      oben = `<div class="d-gross">
        <button class="d-rund" data-akt="druecken" data-ent="${e}"><ha-icon icon="${skEsc(icon)}"></ha-icon></button>
        <div class="d-unter">Antippen zum Ausführen</div></div>`;
    } else if (["image", "camera"].includes(dom)) {
      const url = skKarteUrl(h, ent);
      oben = `<div class="d-karte">${url ? `<img src="${skEsc(url)}" alt="">` : `<div class="d-lade">Kein Bild</div>`}</div>`;
    } else {
      let wertFarbe = "";
      if (ent === this._config.akku) { const d = this._daten(); farbe = d.akkuFarbe; wertFarbe = ` style="color:${d.akkuFarbe}"`; }
      const p = D.reset || (this._teilMax(ent) !== undefined) ? skTeilProzent(s, this._teilMax(ent)) : null;
      if (p !== null) { farbe = p > 30 ? "var(--sk-gruen)" : p > 10 ? "var(--sk-gelb)" : "var(--sk-rot)"; wertFarbe = ` style="color:${farbe}"`; }
      oben = `<div class="d-gross"><div class="d-wert"${wertFarbe}>${skEsc(this._wert(s))}</div>
        <div class="d-unter">${p !== null && s.attributes?.unit_of_measurement !== "%" ? `noch ${Math.round(p)} % · ` : ""}${skEsc(seit)}</div>
        ${D.reset ? `<div class="d-knoepfe"><button data-akt="reset" data-ent="${skEsc(D.reset)}" data-name="${skEsc(skName(h, ent, D.name))}"><ha-icon icon="mdi:restore"></ha-icon>Zurücksetzen</button></div>` : ""}</div>`;
    }
    return {
      titel: skName(h, ent, D.name), icon, farbe, breit: zahl || zahl2 || dom === "vacuum" || dom === "image" || dom === "camera" ? "mittel" : "",
      unter: skEsc(`${dom === "select" ? skOptText(h, s, s.state) : this._wert(s)} · ${seit}`),
      html: `${oben}${["image", "camera"].includes(dom) ? "" : this._graph(ent, zahl || zahl2)}${this._attrListe(s)}${this._mehrKnopf(ent)}`,
    };
  }

  /* Lebensdauer eines Verbrauchsteils aus den Wartungs-Blöcken */
  _teilMax(ent) {
    for (const b of this._config.bloecke) {
      if (b.typ !== "wartung") continue;
      const e = (b.eintraege || []).find((x) => x.entity === ent);
      if (e) return e.max ?? null;
    }
    return undefined;
  }

  /* ---------- Bedienung ---------- */

  _klick(e) {
    if (e.target.classList?.contains("detail")) return this._detailZu();
    const b = e.target.closest("[data-akt]");
    if (!b) {
      const d = e.target.closest("[data-detail]");
      if (d) this._detailOeffnen(d.dataset.detail, d.dataset.dname, d.dataset.dicon, "", d.dataset.dreset);
      return;
    }
    e.stopPropagation();
    const a = b.dataset.akt, ent = b.dataset.ent, h = this._hass, c = this._config;
    const name = skName(h, ent, this._detail && this._detail.ent === ent ? this._detail.name : "");
    if (a === "zu") return this._schliessen();
    if (a === "dzu") return this._detailZu();
    if (a === "roboter") return this._detailOeffnen(c.entity, "", "", "roboter");
    if (a === "karte") return this._detailOeffnen(ent || c.karte, "", "", "karte");
    if (a === "dbereich") { this._detail.h = +b.dataset.h; return this._detailRender(); }
    if (a === "mehr") {
      this._schliessen();
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
      return;
    }
    if (a === "vac") {
      const dienst = b.dataset.dienst;
      if (dienst === "stop" && c.stopp_rueckfrage) return this._frage("Reinigung beenden?", () => this._vac("stop"));
      return this._vac(dienst);
    }
    if (a === "saug") {
      const sg = skSaug(h, c);
      if (!sg) return;
      if (sg.art === "select") return h.callService("select", "select_option", { entity_id: sg.ent, option: b.dataset.v });
      return h.callService("vacuum", "set_fan_speed", { entity_id: c.entity, fan_speed: b.dataset.v });
    }
    if (a === "raum") {
      const i = +b.dataset.i, j = +b.dataset.j;
      const l = this._wahl[i] || [];
      this._wahl[i] = l.includes(j) ? l.filter((x) => x !== j) : [...l, j];
      return this._popUpdate(true);
    }
    if (a === "raummal") {
      const i = +b.dataset.i;
      this._mal[i] = ((this._mal[i] || 1) % 3) + 1;
      return this._popUpdate(true);
    }
    if (a === "raumlos") return this._raeumeReinigen(+b.dataset.i);
    if (a === "reset") return this._frage(`„${b.dataset.name || name}“ zurücksetzen?`, () => h.callService(skDom(ent) === "button" ? "button" : skDom(ent), skDom(ent) === "button" ? "press" : "turn_on", { entity_id: ent }));
    if (a === "toggle") return h.callService("homeassistant", "toggle", { entity_id: ent });
    if (a === "option") {
      const dom = skDom(ent) === "input_select" ? "input_select" : "select";
      return h.callService(dom, "select_option", { entity_id: ent, option: b.dataset.v });
    }
    if (a === "zahlschritt") {
      const s = h.states[ent], at = s?.attributes || {};
      const step = parseFloat(at.step) || 1;
      const v = Math.max(parseFloat(at.min) || 0, Math.min(parseFloat(at.max) || 100, (parseFloat(s?.state) || 0) + +b.dataset.d * step));
      return h.callService(skDom(ent), "set_value", { entity_id: ent, value: v });
    }
    if (a === "druecken") return this._druecken(ent);
    if (a === "taste") {
      const en = c.bloecke[+b.dataset.i]?.eintraege?.[+b.dataset.j];
      if (!en) return;
      if (en.bestaetigen) return this._frage(`„${skName(h, en.entity, en.name)}“ ausführen?`, () => this._druecken(en.entity));
      return this._druecken(en.entity);
    }
    if (a === "ja") { const f = this._frageFn; this._frageZu(); if (f) f(); return; }
    if (a === "nein") return this._frageZu();
  }

  /* Gewählte Räume reinigen – je nach Integration über Bereiche (HA), Segmente oder eigene Skripte */
  _raeumeReinigen(i) {
    const h = this._hass, c = this._config, b = c.bloecke[i];
    const wahl = (this._wahl[i] || []).map((j) => b?.eintraege?.[j]).filter(Boolean);
    if (!wahl.length || !c.entity) return;
    const mal = this._mal[i] || 1;
    const ent = c.entity;
    wahl.filter((r) => r.entity).forEach((r) => this._druecken(r.entity));
    const bereiche = wahl.filter((r) => !r.entity && r.bereich).map((r) => r.bereich);
    if (bereiche.length) h.callService("vacuum", "clean_area", { entity_id: ent, cleaning_area_id: bereiche });
    const segs = wahl.filter((r) => !r.entity && !r.bereich && r.segment !== undefined && r.segment !== "").map((r) => (isNaN(+r.segment) ? r.segment : +r.segment));
    if (segs.length) {
      const art = b.methode || c.raum_methode || h.entities?.[ent]?.platform || "";
      if (art === "dreame_vacuum" || art === "dreame") h.callService("dreame_vacuum", "vacuum_clean_segment", { entity_id: ent, segments: segs, repeats: mal });
      else if (art === "xiaomi_miio" || art === "xiaomi") h.callService("xiaomi_miio", "vacuum_clean_segment", { entity_id: ent, segments: segs });
      else if (art === "ecovacs") h.callService("vacuum", "send_command", { entity_id: ent, command: "spot_area", params: { rooms: segs.join(","), cleanings: mal } });
      else if (art === "roborock") h.callService("vacuum", "send_command", { entity_id: ent, command: "app_segment_clean", params: [{ segments: segs, repeat: mal }] });
      else h.callService("vacuum", "send_command", { entity_id: ent, command: "app_segment_clean", params: segs });
    }
    this._wahl[i] = [];
    this._popUpdate(true);
  }

  _aenderung(e) {
    const t = e.target;
    if (t.dataset?.akt === "zeit" && t.value) return this._hass.callService("time", "set_value", { entity_id: t.dataset.ent, time: t.value });
    if (t.dataset?.akt === "zahl") this._hass.callService(skDom(t.dataset.ent), "set_value", { entity_id: t.dataset.ent, value: parseFloat(t.value) });
  }

  _druecken(ent) {
    const dom = skDom(ent), h = this._hass;
    if (dom === "button" || dom === "input_button") return h.callService(dom, "press", { entity_id: ent });
    if (dom === "script" || dom === "scene") return h.callService(dom, "turn_on", { entity_id: ent });
    return h.callService("homeassistant", "toggle", { entity_id: ent });
  }

  _frage(text, fn) {
    this._frageFn = fn;
    this._pop.querySelector(".frage-host").innerHTML = `
      <div class="frage"><div class="frage-box">
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <div class="frage-text">${skEsc(text)}</div>
        <div class="frage-knoepfe"><button data-akt="nein">Abbrechen</button><button class="ja" data-akt="ja">Ja</button></div>
      </div></div>`;
  }

  _frageZu() {
    this._frageFn = null;
    if (this._pop) this._pop.querySelector(".frage-host").innerHTML = "";
  }
}

/* ---------------- Editor ---------------- */

const SK_EDITOR_CSS = `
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

class SaugroboterKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._auf = new Set();
  }

  setConfig(config) {
    const neu = skClone(config);
    if (this._config && JSON.stringify(neu) === JSON.stringify(this._config)) return;
    this._config = neu;
    if (!Array.isArray(this._config.bloecke)) this._config.bloecke = [];
    if (!Array.isArray(this._config.kachel_infos)) this._config.kachel_infos = ["saugstufe", "raum", "flaeche", "dauer"];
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
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: skClone(this._config) }, bubbles: true, composed: true }));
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
    const pick = (p, l, doms) => `<ha-entity-picker data-p="${p}" data-l="${skEsc(l)}"${doms ? ` data-doms="${doms.join(",")}"` : ""}></ha-entity-picker>`;
    const txt = (p, l, typ = "text", ph = "") =>
      `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === "zahl" ? "number" : "text"}" value="${skEsc(this._get(p) ?? "")}" placeholder="${skEsc(ph)}"></label>`;
    const sel = (p, l, opts, std) => {
      const v = String(this._get(p) ?? std);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="zahl">${opts.map((o) => `<option value="${o}" ${String(o) === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    };
    const wahl = (p, l, opts, std) => {
      const v = String(this._get(p) ?? std);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="text">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? "selected" : ""}>${skEsc(t)}</option>`).join("")}</select></label>`;
    };
    const cb = (p, l, std = false) => {
      const v = this._get(p);
      return `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${(v === undefined ? std : v) ? "checked" : ""}>${l}</label>`;
    };
    const ib = (akt, icon, i, j = "", extra = "") => `<button class="ib ${extra}" data-akt="${akt}" data-i="${i}" data-j="${j}"><ha-icon icon="${icon}"></ha-icon></button>`;

    const eintragFelder = (b, i, j) => {
      const p = `bloecke.${i}.eintraege.${j}`;
      if (b.typ === "raeume") {
        return `<div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:sofa-outline")}</div>
          <div class="reihe klein">${txt(`${p}.bereich`, "HA-Bereich (ID)", "text", "wohnzimmer")}${txt(`${p}.segment`, "… oder Segment/Raum-ID", "text", "16")}</div>
          <div class="reihe">${pick(`${p}.entity`, "… oder eigenes Skript / eigene Taste (optional)", ["script", "button", "input_button", "scene"])}</div>`;
      }
      const art = {
        wartung: "Restlebensdauer (Sensor)",
        station: "Taste, Schalter oder Sensor der Station",
        wischen: "Auswahl (select) oder Zahl",
        schalter: "Schalter (switch, input_boolean …)",
        tasten: "Taste (button, script …)",
        werte: "Entität (Sensor …)",
        statistik: "Entität (Sensor …)",
      }[b.typ] || "Entität";
      let extra = "";
      if (b.typ === "wartung") extra = `<div class="reihe">${pick(`${p}.reset`, "Zurücksetzen-Taste (button, optional)", ["button", "input_button", "script"])}</div>
        <div class="reihe klein">${txt(`${p}.max`, "Lebensdauer in Stunden (wenn keine %)", "zahl", "300")}</div>`;
      return `<div class="reihe">${pick(`${p}.entity`, art)}</div>
        <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", "mdi:…")}</div>${extra}
        ${["tasten", "station"].includes(b.typ) ? cb(`${p}.bestaetigen`, "Rückfrage vor dem Ausführen") : ""}`;
    };

    const bloecke = c.bloecke.map((b, i) => {
      const offen = this._auf.has(i);
      const p = `bloecke.${i}`;
      let inhalt = "";
      if (offen) {
        inhalt = `<div class="blk-inhalt">
          <div class="reihe klein">
            <label class="f"><span>Typ</span><select data-p="${p}.typ" data-typ="text">${Object.entries(SK_TYPEN).map(([k, v]) => `<option value="${k}" ${k === b.typ ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            ${txt(`${p}.titel`, "Titel")}
            ${sel(`${p}.breite`, "Breite (Spalten)", [1, 2, 3, 4], 1)}
            ${sel(`${p}.hoehe`, "Höhe (Reihen)", [1, 2, 3], 1)}
          </div>`;
        if (b.typ === "roboter") inhalt += cb(`${p}.steuerung`, "Schnelltasten unter dem Bild", true) + `<p class="hinweis">Optional weitere Zeilen unter dem Bild:</p>`;
        else if (b.typ === "akku") inhalt += `<p class="hinweis">Nutzt den Akkustand aus „Roboter“. Optional eine andere Entität:</p><div class="reihe">${pick(`${p}.entity`, "Akkustand (optional)")}</div>`;
        else if (b.typ === "karte") inhalt += `<div class="reihe">${pick(`${p}.entity`, "Karte (optional, sonst aus „Roboter“)", ["image", "camera"])}</div>`;
        else if (b.typ === "anzeige") inhalt += `<div class="reihe">${pick(`${p}.entity`, "Entität (Zahl)")}</div><div class="reihe klein">${txt(`${p}.min`, "Min", "zahl", "0")}${txt(`${p}.max`, "Max", "zahl", "100")}${txt(`${p}.farbe`, "Farbe", "text", "#f1ede4")}${txt(`${p}.icon`, "Icon", "text", "mdi:gauge")}</div>`;
        else if (b.typ === "wischen") inhalt += `<p class="hinweis">Zeigt Reinigungsmodus, Wischmodus und Wasserstufe aus „Roboter“. Weitere Auswahlen hier:</p>`;
        else if (b.typ === "statistik") inhalt += `<p class="hinweis">Zeigt Fläche, Dauer, letzte Reinigung und Gesamtwerte aus „Roboter“. Weitere Werte hier:</p>`;
        else if (b.typ === "station") inhalt += `<p class="hinweis">Oben steht „Station: Status“ und „Trocknen“ aus „Roboter“. Tasten (Absaugen, Mopp waschen, Trocknen …) hier:</p>`;
        else if (b.typ === "raeume") inhalt += `<p class="hinweis">Je Raum <b>eins</b> davon: HA-Bereich (für die Raumreinigung von Home Assistant, Bereiche vorher in den Einstellungen des Roboters zuordnen), Segment-ID des Roboters (Roborock, Dreame, Xiaomi, Ecovacs) oder ein eigenes Skript.</p>
          <div class="reihe klein">${wahl(`${p}.methode`, "Befehl für Segment-IDs", [["", "Automatisch (nach Integration)"], ["roborock", "Roborock"], ["dreame_vacuum", "Dreame"], ["xiaomi_miio", "Xiaomi"], ["ecovacs", "Ecovacs"], ["standard", "app_segment_clean"]], "")}</div>
          ${cb(`${p}.wiederholen`, "Knopf für Wiederholungen (1×, 2×, 3×)", true)}`;
        if (SK_MIT_EINTRAEGEN.includes(b.typ)) {
          (b.eintraege || []).forEach((e, j) => {
            inhalt += `<div class="ein"><div class="ein-kopf"><span>${b.typ === "raeume" ? "Raum" : "Eintrag"} ${j + 1}</span>
              ${ib("eHoch", "mdi:arrow-up", i, j)}${ib("eRunter", "mdi:arrow-down", i, j)}${ib("eWeg", "mdi:delete-outline", i, j, "rot")}</div>
              ${eintragFelder(b, i, j)}</div>`;
          });
          inhalt += `<div class="neu"><button class="knopf zweit" data-akt="eNeu" data-i="${i}">+ ${b.typ === "raeume" ? "Raum" : "Eintrag"} hinzufügen</button>
            ${["wartung", "station", "raeume", "einstellungen", "diagnose"].includes(b.typ) ? `<button class="knopf zweit" data-akt="eSuchen" data-i="${i}">Automatisch füllen</button>` : ""}</div>`;
        }
        inhalt += `</div>`;
      }
      return `<div class="blk" data-blk="${i}">
        <div class="blk-kopf" draggable="true" data-zieh="${i}">
          <span class="griff" title="Ziehen zum Verschieben"><ha-icon icon="mdi:drag"></ha-icon></span>
          ${ib("auf", offen ? "mdi:chevron-down" : "mdi:chevron-right", i)}
          <span class="blk-name" data-akt="auf" data-i="${i}">${skEsc(b.titel || SK_TYPEN[b.typ] || b.typ)}<small>${skEsc(SK_TYPEN[b.typ] || b.typ)} · ${b.breite || 1}×${b.hoehe || 1}</small></span>
          ${ib("bHoch", "mdi:arrow-up", i)}${ib("bRunter", "mdi:arrow-down", i)}${ib("bKopie", "mdi:content-copy", i)}${ib("bWeg", "mdi:delete-outline", i, "", "rot")}
        </div>${inhalt}</div>`;
    }).join("");

    const infos = c.kachel_infos || [];
    const verfuegbar = (k) => (k === "saugstufe" ? !!(c.saugstufe || skSaug(this._hass || { states: {} }, c)) : k === "akku" ? !!(c.akku || c.entity) : !!c[k]);
    const infoListe = [...infos.filter((k) => SK_FELDER[k]), ...SK_INFO_KEYS.filter((k) => !infos.includes(k))].map((k) =>
      `<label class="${verfuegbar(k) ? "" : "aus"}" title="${verfuegbar(k) ? "" : "Erst unter „Roboter“ eine Entität wählen"}"><input type="checkbox" data-info="${k}" ${infos.includes(k) ? "checked" : ""}>${skEsc(SK_FELDER[k].kurz)}</label>`).join("");
    const extra = (c.kachel_extra || []).map((e, j) => `<div class="ein"><div class="ein-kopf"><span>Eigene Info ${j + 1}</span>${ib("xWeg", "mdi:delete-outline", "", j, "rot")}</div>${pick(`kachel_extra.${j}`, "Entität")}</div>`).join("");

    this.shadowRoot.innerHTML = `<style>${SK_EDITOR_CSS}</style>
      <div class="abschnitt">
        <h3>Allgemein</h3>
        <div class="reihe">${txt("name", "Name")}${txt("icon", "Icon", "text", "mdi:robot-vacuum")}</div>
        <div class="reihe">${wahl("roboter_art", "Art des Roboters (für die Zeichnung)", [["saug", "Saugroboter"], ["saug_wisch", "Saug- und Wischroboter"]], "saug")}${txt("roboter_farbe", "Farbe der eingebauten Zeichnung", "text", "#eceef2")}</div>
        <div class="reihe">${txt("bild", "Eigenes Bild (URL, z. B. /local/saugroboter.png)", "text", "/local/saugroboter.png")}${pick("bild_entity", "… oder Bild einer Entität (image, camera …)")}</div>
        <div class="reihe">${txt("popup_breite", "Pop-up-Breite (px)", "zahl", "1300")}</div>
        ${cb("stopp_rueckfrage", "Rückfrage vor „Stopp“")}
        <p class="hinweis">Tipp: Ein Bild mit transparentem Hintergrund (PNG) nach /config/www/ legen und als /local/… eintragen. Ohne Bild zeigt die Karte eine Zeichnung (mit Wischmopps beim Saug-Wisch-Roboter).</p>
      </div>
      <div class="abschnitt">
        <h3>Roboter <button class="knopf zweit klein" data-akt="suchen">Automatisch suchen</button></h3>
        <p class="hinweis">Nur der Saugroboter ist nötig. „Automatisch suchen“ füllt leere Felder aus den Entitäten desselben Geräts (z. B. Roborock, Dreame, Ecovacs, Xiaomi).</p>
        <div class="reihe">${Object.entries(SK_FELDER).map(([k, f]) => pick(k, f.label, f.dom)).join("")}</div>
      </div>
      <div class="abschnitt">
        <h3>Kachel</h3>
        ${cb("kachel_bild_zeigen", "Bild des Roboters anzeigen", true)}
        ${cb("kachel_tasten", "Schnelltasten Start/Pause und Zur Station", true)}
        ${cb("kachel_akku", "Akkustand groß mit Balken", true)}
        ${cb("kachel_fehler", "Fehler als roten Chip anzeigen", true)}
        ${cb("kachel_beschriftung", "Infos mit Beschriftung (z. B. „Saugstufe Turbo“)")}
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
          <select id="neuTyp">${Object.entries(SK_TYPEN).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
          <button class="knopf" data-akt="bNeu">Block hinzufügen</button>
        </div>
      </div>`;

    this.shadowRoot.querySelectorAll("ha-entity-picker").forEach((el) => {
      el.hass = this._hass;
      el.value = this._get(el.dataset.p) || "";
      el.label = el.dataset.l;
      el.allowCustomEntity = true;
      if (el.dataset.doms) el.includeDomains = el.dataset.doms.split(",");
      el.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        const v = e.detail?.value || "";
        if ((this._get(el.dataset.p) || "") === v) return;
        this._set(el.dataset.p, v);
        this._senden();
        if (SK_FELDER[el.dataset.p]) this._render();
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
        hfUebernehmenIn(this._config, e.detail.werte, SK_FARBEN_OPT);
        this._senden();
      });
    }
    this._farben.optionen = SK_FARBEN_OPT;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    ziel.appendChild(this._farben);
  }

  _typWechsel(i) {
    const b = this._config.bloecke[i];
    if (!SK_MIT_EINTRAEGEN.includes(b.typ)) delete b.eintraege;
    else if (!Array.isArray(b.eintraege)) b.eintraege = [];
    if (["wartung", "station", "raeume", "einstellungen", "diagnose"].includes(b.typ)) this._fuellen(b);
  }

  /* Einträge eines Wartungs-, Stations- oder Räume-Blocks automatisch füllen; true bei Änderung */
  _fuellen(b, ergaenzen) {
    if (!this._hass || !this._config.entity) return false;
    const f = skSuchen(this._hass, this._config);
    const neu = b.typ === "wartung" ? f._teile : b.typ === "station" ? f._station : b.typ === "raeume" ? f._raeume : f[`_${b.typ}`];
    if (!neu || !neu.length) return false;
    const alt = (b.eintraege || []).filter((e) => e.entity || e.name);
    if (!ergaenzen || !alt.length) { b.eintraege = neu; return true; }
    const schon = (e) => alt.some((x) => (e.entity && x.entity === e.entity) || (e.segment !== undefined && String(x.segment) === String(e.segment)));
    const dazu = neu.filter((e) => !schon(e));
    if (!dazu.length) return false;
    b.eintraege = [...alt, ...dazu];
    return true;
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
        const f = skSuchen(this._hass, this._config);
        let n = 0;
        Object.keys(SK_FELDER).forEach((k) => { if (!this._config[k] && f[k]) { this._config[k] = f[k]; n++; } });
        if (f.roboter_art && !this._config.roboter_art) { this._config.roboter_art = f.roboter_art; n++; }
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
        bl.splice(i + 1, 0, skClone(bl[i]));
        this._auf = new Set([...this._auf].map((x) => (x > i ? x + 1 : x)));
        break;
      case "bWeg":
        bl.splice(i, 1);
        this._auf = new Set([...this._auf].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
        break;
      case "bNeu": {
        const typ = this.shadowRoot.getElementById("neuTyp").value;
        const neu = { typ, titel: typ === "roboter" ? "" : SK_TYPEN[typ].replace(/ \(.*\)$/, ""), breite: ["roboter", "raeume", "wartung", "station", "statistik", "wischen", "einstellungen", "diagnose"].includes(typ) ? 2 : 1, hoehe: ["roboter", "karte", "wartung"].includes(typ) ? 2 : 1 };
        if (SK_MIT_EINTRAEGEN.includes(typ) && !["roboter", "wischen", "statistik"].includes(typ)) neu.eintraege = [typ === "raeume" ? { name: "" } : { entity: "" }];
        if (["wartung", "station", "raeume", "einstellungen", "diagnose"].includes(typ)) this._fuellen(neu);
        bl.push(neu);
        this._auf.add(bl.length - 1);
        break;
      }
      case "eNeu":
        (bl[i].eintraege = bl[i].eintraege || []).push(bl[i].typ === "raeume" ? { name: "" } : { entity: "" });
        break;
      case "eSuchen":
        if (!this._fuellen(bl[i], true)) return;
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

hpAktivieren(SaugroboterKarte);
hfEinbetten(SaugroboterKarte, { open: (k) => k._oeffnen(), sperre: [[SaugroboterKarte.prototype, '_schliessen', (p) => p]], zu: (k) => k._schliessen(true), css: HF_EINB_CSS.overlay });
if (!customElements.get("saugroboter-karte")) customElements.define("saugroboter-karte", SaugroboterKarte);
if (!customElements.get("saugroboter-karte-editor")) customElements.define("saugroboter-karte-editor", SaugroboterKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "saugroboter-karte")) {
  window.customCards.push({
    type: "saugroboter-karte",
    name: "Saugroboter Karte",
    description: "Saug- und Wischroboter: Bild mit Status, Akku und wählbaren Infos; Pop-up mit Steuerung, Karte, Saugstufe, Wischen, Räumen, Station und Wartung",
    preview: false,
  });
}

console.info(`%c SAUGROBOTER-KARTE %c v${SK_VERSION} `, "background:#f1ede4;color:#1c1c1e;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px");
