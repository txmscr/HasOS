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

const DK_VERSION = "1.14.5";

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
    const fehler = ["failed", "offline", "unavailable", "unknown"].includes(d.st.key);
    hfAlarm(card, fehler ? "err" : d.st.key.startsWith("pause") ? "warn" : "");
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
        ${fehler ? hfMehr(`<ha-icon icon="mdi:alert-circle"></ha-icon>Drucker: ${dkEsc(d.st.text)}`, "err") : ""}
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

hpAktivieren(DruckerKarte);
hfEinbetten(DruckerKarte, { open: (k) => k._oeffnen(), sperre: [[DruckerKarte.prototype, '_schliessen', (p) => p]], zu: (k) => k._schliessen(true), css: HF_EINB_CSS.overlay });
if (!customElements.get("drucker-karte")) customElements.define("drucker-karte", DruckerKarte);
if (!customElements.get("drucker-karte-editor")) customElements.define("drucker-karte-editor", DruckerKarteEditor);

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
