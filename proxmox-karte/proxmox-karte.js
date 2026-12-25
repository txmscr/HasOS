/*
 * proxmox-karte.js  –  v1.0.1
 * Home Assistant Custom Card: custom:proxmox-karte
 *
 * Proxmox VE (Cluster oder einzelner Host): Knoten, VMs, Container und Speicher.
 * Kachel: frei zusammenstellbare Blöcke (Kopf, Zähler, Auslastung, Listen, Hinweise).
 * Pop-up: Reiter und je Ansicht (Knoten, VM, Container, Speicher) wählbare Abschnitte.
 * Jeder Wert ist antippbar und öffnet einen Verlaufsgraph. Daten kommen über die
 * HasOS-Integration „Proxmox VE“ (API-Token bleibt in Home Assistant).
 */
(() => {
  const VERSION = '1.4.5';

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
  const fire = (node, type, detail) =>
    node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  const num = (v) => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const de = (v, d = 1) => v.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 });

  const fmtB = (v) => {
    if (v == null || isNaN(v)) return '–';
    const u = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
    let i = 0, x = Math.abs(v);
    while (x >= 1024 && i < u.length - 1) { x /= 1024; i++; }
    return (v < 0 ? '-' : '') + de(x, x >= 100 || i === 0 ? 0 : x >= 10 ? 1 : 2) + ' ' + u[i];
  };
  const fmtRate = (v) => (v == null || isNaN(v) ? '–' : fmtB(v) + '/s');
  const fmtPct = (v, d = 0) => (v == null || isNaN(v) ? '–' : de(v, d) + ' %');
  const fmtNum = (v) => (v == null || isNaN(v) ? '–' : de(v, 2));
  const fmtDur = (s) => {
    if (s == null || isNaN(s) || s <= 0) return '–';
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    if (d) return `${d} T ${h} Std.`;
    if (h) return `${h} Std. ${m} Min.`;
    return `${m || 1} Min.`;
  };
  const fmtDate = (ts) => {
    if (!ts) return '–';
    const d = new Date(ts * 1000);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  };
  const ratio = (u, t) => (u == null || !t ? null : clamp(u / t * 100, 0, 100));
  /* Farbe nach Auslastung */
  const GRUEN = '#6dbf94', ORANGE = '#e8b04a', ROT = '#d65454';
  const ampel = (p, warn, krit) => (p == null ? '#8a8a8e' : p >= krit ? ROT : p >= warn ? ORANGE : GRUEN);
  /* "k=v,k=v" -> Objekt (der erste Teil ohne "=" kommt als _0) */
  const kv = (text) => {
    const o = {};
    String(text ?? '').split(',').forEach((p, i) => {
      const j = p.indexOf('=');
      if (j < 0) { if (i === 0 && p) o._0 = p; else if (p) o[p] = '1'; } else o[p.slice(0, j)] = p.slice(j + 1);
    });
    return o;
  };
  const agentAn = (cf) => { const a = cf && cf.agent; if (!a || a === '0') return false; const o = kv(a); return o.enabled ? o.enabled !== '0' : o._0 !== '0'; };
  const sizeBytes = (s) => {
    const m = /^([\d.]+)\s*([KMGTP]?)/i.exec(String(s || ''));
    if (!m) return null;
    return parseFloat(m[1]) * Math.pow(1024, 'KMGTP'.indexOf(m[2].toUpperCase()) + 1);
  };

  const PK_ZEITRAUM = [['hour', 'Stunde'], ['day', 'Tag'], ['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']];
  const PK_FARBEN_REIHEN = ['#e8b04a', '#6dbf94', '#6fa8dc', '#c58bd9', '#e07a5f', '#8fd3c8', '#d9c36a', '#b0a3ff'];

  /* ---------- Aufbau: Reiter, Ansichten und ihre Abschnitte ----------
   * [id, Name, Symbol, standardmäßig an] */
  const PK_REITER = [
    ['uebersicht', 'Übersicht', 'mdi:view-dashboard-outline', 1],
    ['knoten', 'Knoten', 'mdi:server', 1],
    ['vms', 'VMs', 'mdi:monitor', 1],
    ['container', 'Container', 'mdi:cube-outline', 1],
    ['storages', 'Speicher', 'mdi:harddisk', 1],
    ['aufgaben', 'Aufgaben', 'mdi:clipboard-list-outline', 1],
  ];
  const PK_ANSICHTEN = {
    uebersicht: ['Übersicht (Reiter)', [
      ['status', 'Cluster-Status', 'mdi:server-network', 1],
      ['zaehler', 'Zähler', 'mdi:counter', 1],
      ['auslastung', 'Gesamt-Auslastung', 'mdi:gauge', 1],
      ['hinweise', 'Hinweise', 'mdi:alert-circle-outline', 1],
      ['knoten', 'Knoten', 'mdi:server', 1],
      ['top', 'Größte Verbraucher', 'mdi:chart-bar', 1],
    ]],
    knoten: ['Knoten (Host)', [
      ['leistung', 'Leistung', 'mdi:gauge', 1],
      ['graph', 'Verlauf (Graph)', 'mdi:chart-line', 1],
      ['hardware', 'Hardware', 'mdi:chip', 1],
      ['gaeste', 'VMs und Container', 'mdi:monitor-multiple', 1],
      ['storages', 'Speicher', 'mdi:harddisk', 1],
      ['festplatten', 'Festplatten (S.M.A.R.T.)', 'mdi:harddisk-plus', 1],
      ['netzwerk', 'Netzwerk', 'mdi:lan', 1],
      ['dienste', 'Dienste', 'mdi:cog-outline', 0],
      ['updates', 'Updates', 'mdi:update', 1],
      ['abo', 'Abonnement', 'mdi:license', 0],
      ['aufgaben', 'Aufgaben', 'mdi:clipboard-list-outline', 1],
    ]],
    vm: ['VM', [
      ['aktionen', 'Aktionen', 'mdi:play-circle-outline', 1],
      ['leistung', 'Leistung', 'mdi:gauge', 1],
      ['graph', 'Verlauf (Graph)', 'mdi:chart-line', 1],
      ['hardware', 'Hardware', 'mdi:chip', 1],
      ['gast', 'Gast (Guest-Agent: IPs, System, Laufwerke)', 'mdi:ip-network-outline', 1],
      ['snapshots', 'Snapshots', 'mdi:camera-outline', 1],
      ['backups', 'Backups', 'mdi:backup-restore', 1],
      ['aufgaben', 'Aufgaben', 'mdi:clipboard-list-outline', 0],
      ['notizen', 'Notizen', 'mdi:note-text-outline', 1],
    ]],
    ct: ['Container', [
      ['aktionen', 'Aktionen', 'mdi:play-circle-outline', 1],
      ['leistung', 'Leistung', 'mdi:gauge', 1],
      ['graph', 'Verlauf (Graph)', 'mdi:chart-line', 1],
      ['hardware', 'Hardware und Konfiguration', 'mdi:chip', 1],
      ['gast', 'Netzwerk im Container (IPs)', 'mdi:ip-network-outline', 1],
      ['snapshots', 'Snapshots', 'mdi:camera-outline', 1],
      ['backups', 'Backups', 'mdi:backup-restore', 1],
      ['aufgaben', 'Aufgaben', 'mdi:clipboard-list-outline', 0],
      ['notizen', 'Notizen', 'mdi:note-text-outline', 1],
    ]],
    storage: ['Speicher (Storage)', [
      ['belegung', 'Belegung', 'mdi:chart-donut', 1],
      ['graph', 'Verlauf (Graph)', 'mdi:chart-line', 1],
      ['eigenschaften', 'Eigenschaften', 'mdi:information-outline', 1],
      ['pool', 'ZFS-Pool', 'mdi:database', 1],
      ['inhalt', 'Inhalt (Backups, ISOs, Images)', 'mdi:folder-outline', 1],
    ]],
  };
  const PK_ZAEHLER = { knoten: 'Knoten', vms: 'VMs', container: 'Container', storages: 'Speicher', laufend: 'Laufende Gäste', gestoppt: 'Gestoppte Gäste' };
  const PK_BLOCK_TYPEN = {
    kopf: 'Kopf (Name und Status)',
    zaehler: 'Zähler',
    auslastung: 'Gesamt-Auslastung (Balken)',
    liste: 'Liste (Knoten, VMs, Container, Speicher)',
    hinweise: 'Hinweise (Warnungen)',
  };
  const PK_LISTEN_ART = { knoten: 'Knoten', vms: 'VMs', container: 'Container', gaeste: 'VMs und Container', storages: 'Speicher' };
  const PK_WERTE = {
    knoten: { cpu: 'CPU', ram: 'RAM', disk: 'Festplatte', uptime: 'Laufzeit', ip: 'IP' },
    gaeste: { cpu: 'CPU', ram: 'RAM', disk: 'Festplatte', netz: 'Netzwerk', uptime: 'Laufzeit', node: 'Knoten', id: 'ID', tags: 'Tags' },
    storages: { belegung: 'Belegung', typ: 'Typ', frei: 'Frei', node: 'Knoten' },
  };
  const PK_WERTE_STD = { knoten: ['cpu', 'ram'], gaeste: ['cpu', 'ram'], storages: ['belegung', 'frei'] };
  const wertArt = (art) => (art === 'knoten' ? 'knoten' : art === 'storages' ? 'storages' : 'gaeste');

  const pkBlockStd = (typ) => ({
    kopf: { typ: 'kopf', an: true },
    zaehler: { typ: 'zaehler', an: true, werte: ['knoten', 'vms', 'container', 'storages'] },
    auslastung: { typ: 'auslastung', an: true, werte: ['cpu', 'ram', 'speicher'] },
    liste: { typ: 'liste', an: true, art: 'knoten', filter: 'alle', sortierung: 'name', max: 6, werte: ['cpu', 'ram'], auswahl: '' },
    hinweise: { typ: 'hinweise', an: true, leer: true },
  }[typ]);
  const PK_KACHEL_STD = () => [pkBlockStd('kopf'), pkBlockStd('zaehler'), pkBlockStd('auslastung'), { ...pkBlockStd('liste'), art: 'vms', filter: 'laufend', max: 5, werte: ['cpu', 'ram'] }, pkBlockStd('hinweise')];

  /* Eine Reihenfolge-Liste [{id, an}] mit den bekannten Einträgen abgleichen */
  const pkReihe = (liste, bekannt) => {
    const out = [];
    (Array.isArray(liste) ? liste : []).forEach((e) => {
      const id = typeof e === 'string' ? e : e && e.id;
      const b = bekannt.find((x) => x[0] === id);
      if (b && !out.some((o) => o.id === id)) out.push({ id, an: e && e.an === false ? false : typeof e === 'string' ? true : e.an !== false });
    });
    bekannt.forEach((b) => { if (!out.some((o) => o.id === b[0])) out.push({ id: b[0], an: !!b[3] }); });
    return out;
  };
  const pkNorm = (config) => {
    const c = hfNorm({
      name: 'Proxmox', icon: 'mdi:server', entry_id: '', aktionen: false, konsole: true,
      aktualisieren: 10, listen_max: 6, zeitraum: 'hour', zeitraum_liste: 'hour',
      schwelle_cpu: 85, schwelle_ram: 90, schwelle_speicher: 85, kritisch_speicher: 95,
      vorlagen_zeigen: false, verstecke_gaeste: '', verstecke_storages: '', verstecke_knoten: '',
      ...config,
    });
    c.kachel = Array.isArray(c.kachel) ? c.kachel.map((b) => ({ ...pkBlockStd(b.typ), ...b })).filter((b) => PK_BLOCK_TYPEN[b.typ]) : PK_KACHEL_STD();
    c.reiter = pkReihe(c.reiter, PK_REITER);
    Object.keys(PK_ANSICHTEN).forEach((k) => { c['ansicht_' + k] = pkReihe(c['ansicht_' + k], PK_ANSICHTEN[k][1]); });
    return c;
  };
  const pkListe = (text) => String(text || '').split(/[,;\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean);

  /* ---------- Metriken und Graph ---------- */
  const FMT = { pct: (v) => fmtPct(v, v < 10 ? 1 : 0), bytes: fmtB, rate: fmtRate, num: fmtNum };
  const FMT_ACHSE = { pct: (v) => Math.round(v) + ' %', bytes: fmtB, rate: fmtRate, num: (v) => de(v, 1) };
  /* Welche Reihen aus den rrddata zu welcher Metrik gehören */
  const pkMetrik = (typ, m) => {
    const knoten = typ === 'node', speicher = typ === 'storage';
    if (speicher) return { titel: 'Belegung', fmt: 'bytes', reihen: [{ k: 'used', n: 'Belegt' }], max: 'total' };
    switch (m) {
      case 'cpu': return { titel: 'CPU', fmt: 'pct', reihen: [{ k: 'cpu', n: 'CPU', f: (v) => v * 100 }], minTop: 20 };
      case 'ram': return { titel: 'RAM', fmt: 'bytes', reihen: [{ k: knoten ? 'memused' : 'mem', n: 'Belegt' }], max: knoten ? 'memtotal' : 'maxmem' };
      case 'swap': return { titel: 'Swap', fmt: 'bytes', reihen: [{ k: 'swapused', n: 'Belegt' }], max: 'swaptotal' };
      case 'root': return { titel: 'Festplatte (Root)', fmt: 'bytes', reihen: [{ k: 'rootused', n: 'Belegt' }], max: 'roottotal' };
      case 'beleg': return { titel: 'Festplatte', fmt: 'bytes', reihen: [{ k: 'disk', n: 'Belegt' }], max: 'maxdisk' };
      case 'load': return { titel: 'Last (Load)', fmt: 'num', reihen: [{ k: 'loadavg', n: 'Load' }], minTop: 1 };
      case 'io': return { titel: 'IO-Wartezeit', fmt: 'pct', reihen: [{ k: 'iowait', n: 'IO-Delay', f: (v) => v * 100 }], minTop: 5 };
      case 'netz': return { titel: 'Netzwerk', fmt: 'rate', reihen: [{ k: 'netin', n: 'Ein' }, { k: 'netout', n: 'Aus' }] };
      case 'disk': return { titel: 'Festplatten-IO', fmt: 'rate', reihen: [{ k: 'diskread', n: 'Lesen' }, { k: 'diskwrite', n: 'Schreiben' }] };
      default: return { titel: m, fmt: 'num', reihen: [] };
    }
  };
  /* Metriken, die der Graph-Abschnitt zur Auswahl anbietet */
  const PK_GRAPH_METRIKEN = {
    node: [['cpu', 'CPU'], ['ram', 'RAM'], ['netz', 'Netzwerk'], ['io', 'IO'], ['load', 'Last'], ['swap', 'Swap'], ['root', 'Platte']],
    qemu: [['cpu', 'CPU'], ['ram', 'RAM'], ['netz', 'Netzwerk'], ['disk', 'Platten-IO']],
    lxc: [['cpu', 'CPU'], ['ram', 'RAM'], ['netz', 'Netzwerk'], ['disk', 'Platten-IO'], ['beleg', 'Platte']],
    storage: [['belegung', 'Belegung']],
  };

  const niceStep = (raw) => {
    if (!(raw > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  };
  /* Bytes-Achse: Schritte in 1024er-Potenzen, damit „2 GiB“ statt „2,1 GiB“ erscheint */
  const niceTop = (max, fmt, minTop = 0) => {
    let m = Math.max(max, minTop, 1e-9);
    if (fmt === 'pct' && m > 80 && m <= 100) return 100;
    if (fmt === 'bytes' || fmt === 'rate') {
      let p = 1; while (p * 1024 <= m) p *= 1024;
      const n = m / p;
      return p * (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 8 ? 8 : n <= 16 ? 16 : n <= 32 ? 32 : n <= 64 ? 64 : n <= 128 ? 128 : n <= 256 ? 256 : n <= 512 ? 512 : 1024);
    }
    return niceStep(m / 4) * 4;
  };

  const pkTick = (t, tf) => {
    const d = new Date(t * 1000), p = (x) => String(x).padStart(2, '0');
    if (tf === 'hour' || tf === 'day') return `${p(d.getHours())}:${p(d.getMinutes())}`;
    if (tf === 'week') return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()];
    if (tf === 'month') return `${p(d.getDate())}.${p(d.getMonth() + 1)}.`;
    return ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][d.getMonth()];
  };
  const pkTipZeit = (t, tf) => {
    const d = new Date(t * 1000);
    return tf === 'hour' || tf === 'day' ? pkTick(t, tf) : fmtDate(t);
  };

  /* series: [{ name, color, pts: [{t, v}] }]. Rückgabe: { svg, scrub } */
  function pkChart(series, o = {}) {
    const W = o.W || 340, H = o.H || 170, L = 50, R = 8, T = 8, B = 20;
    const iw = W - L - R, ih = H - T - B;
    const alle = series.flatMap((s) => s.pts.filter((p) => p.v != null && !isNaN(p.v)));
    if (alle.length < 2) return { svg: '<div class="g-empty">Noch keine Verlaufsdaten</div>', scrub: null };
    const t0 = Math.min(...alle.map((p) => p.t)), t1 = Math.max(...alle.map((p) => p.t));
    const maxV = Math.max(...alle.map((p) => p.v), o.max || 0);
    const top = o.top || niceTop(maxV, o.fmt, o.minTop || 0);
    const x = (t) => L + ((t - t0) / Math.max(1, t1 - t0)) * iw;
    const y = (v) => T + ih - clamp(v / top, 0, 1) * ih;
    const fa = FMT_ACHSE[o.fmt] || FMT_ACHSE.num;
    let grid = '';
    for (let k = 0; k <= 4; k++) {
      const yy = (T + ih - (k / 4) * ih).toFixed(1);
      grid += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="gl"/><text x="${L - 6}" y="${yy}" class="yl">${esc(fa(top * k / 4))}</text>`;
    }
    let xl = '';
    for (let k = 0; k < 5; k++) {
      const t = t0 + ((t1 - t0) * k) / 4;
      xl += `<text x="${(x(t)).toFixed(1)}" y="${H - 5}" class="xl" style="text-anchor:${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}">${pkTick(t, o.tf)}</text>`;
    }
    let paths = '', defs = '';
    series.forEach((s, i) => {
      let d = '', pen = false, first = null, last = null;
      s.pts.forEach((p) => {
        if (p.v == null || isNaN(p.v)) { pen = false; return; }
        const px = x(p.t).toFixed(1), py = y(p.v).toFixed(1);
        d += (pen ? 'L' : 'M') + px + ' ' + py + ' ';
        pen = true;
        if (first == null) first = px;
        last = px;
      });
      if (!d) return;
      if (series.length <= 2 && i === 0 && !o.keineFlaeche) {
        defs += `<linearGradient id="${o.gid}${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${s.color}" stop-opacity="0.4"/><stop offset="100%" stop-color="${s.color}" stop-opacity="0.03"/></linearGradient>`;
        paths += `<path d="${d}L${last} ${T + ih} L${first} ${T + ih} Z" fill="url(#${o.gid}${i})" stroke="none"/>`;
      }
      paths += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`;
    });
    const svg = `<svg viewBox="0 0 ${W} ${H}" class="chart"><defs>${defs}</defs>${grid}${paths}${xl}<line class="cur" x1="0" y1="${T}" x2="0" y2="${T + ih}" style="display:none"/></svg>`;
    return { svg, scrub: { series, W, H, L, iw, t0, t1, T, ih, top, fmt: o.fmt, tf: o.tf } };
  }
  /* Antippen/Streichen: Linie und Tooltip mit allen Reihen */
  function pkScrub(cw, sc) {
    const svg = cw && cw.querySelector('svg');
    if (!sc || !svg) return;
    const cur = svg.querySelector('.cur'), tip = cw.querySelector('.ctip');
    const f = FMT[sc.fmt] || FMT.num;
    const show = (cx) => {
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      const xv = ((cx - r.left) / r.width) * sc.W;
      const t = sc.t0 + clamp((xv - sc.L) / sc.iw, 0, 1) * (sc.t1 - sc.t0);
      const zeilen = [];
      let tt = t;
      sc.series.forEach((s) => {
        let best = null;
        s.pts.forEach((p) => { if (p.v != null && (best == null || Math.abs(p.t - t) < Math.abs(best.t - t))) best = p; });
        if (best) { zeilen.push(`<span style="color:${s.color}">●</span> ${esc(s.name)}: <b>${f(best.v)}</b>`); tt = best.t; }
      });
      if (!zeilen.length) return;
      const bx = sc.L + ((tt - sc.t0) / Math.max(1, sc.t1 - sc.t0)) * sc.iw;
      cur.setAttribute('x1', bx); cur.setAttribute('x2', bx); cur.style.display = '';
      tip.innerHTML = `<div class="tt">${pkTipZeit(tt, sc.tf)}</div>${zeilen.join('<br>')}`;
      tip.style.display = 'block';
      const px = (bx / sc.W) * r.width;
      tip.style.left = `${clamp(px, 70, r.width - 70)}px`;
      tip.style.top = '0px';
    };
    const hide = () => { cur.style.display = 'none'; tip.style.display = 'none'; };
    svg.addEventListener('pointerdown', (e) => show(e.clientX));
    svg.addEventListener('pointermove', (e) => show(e.clientX));
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('pointercancel', hide);
  }
  /* rrddata-Zeilen -> Reihen für eine Metrik */
  function pkReihenAus(typ, metrik, rows, name, farbe0 = 0) {
    const m = pkMetrik(typ, metrik);
    const reihen = m.reihen.map((r, i) => ({
      name: name ? (m.reihen.length > 1 ? `${name} ${r.n}` : name) : r.n,
      color: PK_FARBEN_REIHEN[(farbe0 + i) % PK_FARBEN_REIHEN.length],
      pts: (rows || []).map((z) => ({ t: z.time, v: z[r.k] == null ? null : (r.f ? r.f(+z[r.k]) : +z[r.k]) })),
    }));
    let max = 0;
    if (m.max) (rows || []).forEach((z) => { if (z[m.max] != null) max = Math.max(max, +z[m.max]); });
    return { reihen, fmt: m.fmt, max, minTop: m.minTop, titel: m.titel };
  }

  /* ---------- Styles ---------- */
  const BAR_CSS = `
    .bar { height:6px; border-radius:3px; background:rgba(255,255,255,0.10); overflow:hidden; }
    .bar i { display:block; height:100%; border-radius:3px; transition:width .4s; }
    .dot { width:9px; height:9px; border-radius:50%; flex:0 0 auto; background:#8a8a8e; }
    .dot.ok { background:#6dbf94; box-shadow:0 0 6px rgba(109,191,148,0.5); }
    .dot.bad { background:#d65454; }
    .dot.warn { background:#e8b04a; }
    .dot.off { background:#6a6a6e; }
    .tap { cursor:pointer; -webkit-tap-highlight-color:transparent; }
    .tap:hover { filter:brightness(1.15); }
  `;
  const TILE_CSS = `
    :host { display:block; height:100%; }
    ha-card.tile {
      position:relative; height:100%; min-height:120px; box-sizing:border-box; padding:14px; border-radius:22px; overflow:hidden;
      background:var(--ha-card-background, var(--card-background-color, #1c1c1e));
      border:1px solid rgba(255,255,255,0.06);
      display:grid; grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr)); grid-auto-flow:row dense; align-content:start; gap:12px 16px; color:#fff; -webkit-tap-highlight-color:transparent;
    }
    .tb { display:flex; flex-direction:column; gap:12px; min-width:0; }
    ha-card.tile [hidden] { display:none !important; }
    .tb.voll { grid-column:1 / -1; }
    ${BAR_CSS}
    .kopf { display:flex; align-items:center; gap:12px; cursor:pointer; }
    .k-ic { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex:0 0 auto;
      background:rgba(255,255,255,0.12); color:#bdbdbd; }
    .k-ic.ok { background:#e8c766; color:#3a3a3a; }
    .k-ic.bad { background:rgba(214,84,84,0.25); color:#e06a6a; }
    .k-ic ha-icon { --mdc-icon-size:24px; }
    .k-txt { flex:1; min-width:0; }
    .k-name { font-size:17px; font-weight:700; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .k-sub { font-size:12.5px; color:#9a9a9a; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .k-sub.bad { color:#e06a6a; }
    .chips { display:flex; flex-wrap:wrap; gap:6px; }
    .chip { flex:1 1 70px; min-width:0; background:rgba(255,255,255,0.06); border-radius:12px; padding:8px 6px;
      display:flex; flex-direction:column; align-items:center; gap:1px; border:1.5px solid rgba(255,255,255,0.05); }
    .chip b { font-size:16px; font-weight:700; color:#eee; white-space:nowrap; }
    .chip span { font-size:11px; color:#a8a8a8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; }
    .chip.bad { border-color:rgba(214,84,84,0.6); }
    .meter { display:flex; flex-direction:column; gap:7px; }
    .m-row { display:flex; align-items:center; gap:10px; font-size:12.5px; color:#cfcfcf; }
    .m-row .l { width:62px; flex:0 0 auto; color:#a8a8a8; }
    .m-row .bar { flex:1; height:8px; }
    .m-row .v { min-width:60px; text-align:right; flex:0 0 auto; font-weight:600; color:#e8e8e8; white-space:nowrap; }
    .btitel { font-size:11.5px; letter-spacing:.04em; text-transform:uppercase; color:#8d8d8d; margin-bottom:-4px; }
    .liste { display:flex; flex-direction:column; gap:6px; }
    .z { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; background:rgba(255,255,255,0.05); border-radius:12px; padding:8px 10px;
      border:1px solid rgba(255,255,255,0.04); min-width:0; }
    .z .n { flex:1 1 110px; min-width:0; font-size:13.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .z .n small { display:block; font-size:11px; font-weight:400; color:#8d8d8d; }
    .z .w { display:flex; flex-wrap:wrap; justify-content:flex-end; margin-left:auto; max-width:100%; gap:6px 10px; align-items:center; flex:0 1 auto; }
    .z .wm { display:flex; flex-direction:column; align-items:flex-end; gap:3px; min-width:46px; cursor:pointer; }
    .z .wm .bar { width:46px; height:5px; }
    .wt em.wl, em.wl, .wm .wl { font-style:normal; font-weight:600; font-size:9.5px; letter-spacing:.06em; text-transform:uppercase; color:#8d8d8d; font-weight:600; line-height:1; }
    .wm2 { display:flex; flex-direction:column; align-items:flex-end; gap:3px; }
    .z .wm span { font-size:11.5px; color:#d6d6d6; white-space:nowrap; font-weight:600; }
    .z .wt { font-size:11.5px; color:#a8a8a8; white-space:nowrap; text-align:right; }
    @media (max-width:560px) {
      .z .w { flex:1 1 100%; display:grid; grid-template-columns:repeat(auto-fill,minmax(78px,1fr)); gap:8px 10px; margin-left:0; padding-left:18px; }
      .z .w .wm, .z .w .wm2 { align-items:flex-start; min-width:0; }
      .z .w .wm .bar { width:100%; }
      .z .w .wt { text-align:left; white-space:normal; }
    }
    .hin { display:flex; flex-direction:column; gap:5px; }
    .h { display:flex; align-items:center; gap:8px; font-size:12.5px; border-radius:10px; padding:6px 9px; background:rgba(255,255,255,0.05); cursor:pointer; }
    .h ha-icon { --mdc-icon-size:17px; flex:0 0 auto; }
    .h.warn { color:#e8b04a; background:rgba(232,176,74,0.10); }
    .h.bad { color:#e8706a; background:rgba(214,84,84,0.12); }
    .h.ok { color:#6dbf94; background:rgba(109,191,148,0.10); }
    .leer { color:#8d8d8d; font-size:13px; padding:14px; text-align:center; }
  `;
  const POPUP_CSS = `
    * { box-sizing:border-box; }
    ${BAR_CSS}
    .backdrop {
      position:fixed; inset:0; z-index:9999; background:rgba(0,0,0,0.55);
      backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px);
      display:flex; align-items:center; justify-content:center; padding:16px;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff; animation:fade .18s ease;
    }
    @keyframes fade { from{opacity:0} to{opacity:1} }
    @keyframes pop { from{transform:scale(.96);opacity:0} to{transform:scale(1);opacity:1} }
    .dlg {
      width:min(1100px,96vw); height:min(900px,92vh); max-height:92vh; overflow:auto; display:flex; flex-direction:column;
      background:var(--pk-popbg, #2a2a2c); border-radius:26px; padding:20px;
      border:1px solid rgba(255,255,255,0.07); box-shadow:0 20px 60px rgba(0,0,0,0.5); animation:pop .2s ease;
    }
    .head { display:flex; align-items:center; gap:12px; margin-bottom:14px; flex:0 0 auto; }
    .h-ic { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex:0 0 auto;
      background:rgba(255,255,255,0.12); color:#bdbdbd; }
    .h-ic.ok { background:rgba(109,191,148,0.2); color:#6dbf94; }
    .h-ic.bad { background:rgba(214,84,84,0.2); color:#e06a6a; }
    .h-txt { flex:1; min-width:0; }
    .h-name { font-size:20px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .h-sub { font-size:13px; color:#9a9a9a; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .h-sub b { color:#e6e6e6; font-weight:600; }
    .hbtn { height:40px; border-radius:20px; border:none; cursor:pointer; padding:0 14px; flex:0 0 auto;
      display:flex; align-items:center; justify-content:center; gap:6px; font-size:13px; font-weight:600;
      background:rgba(255,255,255,0.1); color:#e0e0e0; font-family:inherit; }
    .hbtn:hover { background:rgba(255,255,255,0.16); }
    .hbtn.sq { width:40px; padding:0; }
    .hbtn ha-icon { --mdc-icon-size:20px; }
    @media (max-width:520px) {
      .hbtn .hl { display:none; }
      .hbtn:has(.hl) { width:40px; padding:0; }
      .head { gap:8px; }
      .h-name { font-size:18px; }
      .h-sub { white-space:normal; line-height:1.3; }
    }
    @media (max-width:420px) { .h-ic { display:none; } .hbtn.sq { width:36px; height:36px; } }
    .tabs { display:flex; gap:6px; overflow-x:auto; padding:4px; margin-bottom:14px; background:#1d1d1f; border-radius:16px; flex:0 0 auto; scrollbar-width:none; }
    .tabs::-webkit-scrollbar { display:none; }
    .tab { flex:1 0 auto; height:38px; padding:0 14px; border:none; border-radius:12px; cursor:pointer; font-size:13.5px; font-weight:700;
      font-family:inherit; background:none; color:#e6e6e6; display:flex; align-items:center; justify-content:center; gap:6px; white-space:nowrap; }
    .tab:hover { background:rgba(255,255,255,0.06); }
    .tab.act { background:var(--pk-akzent, #efeae2); color:var(--pk-akzent-text, #222); }
    .tab ha-icon { --mdc-icon-size:18px; }
    .body { flex:1 1 auto; min-height:0; overflow:auto; display:grid; grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr)); grid-auto-flow:row dense; gap:14px; align-content:start; }
    .blk { background:var(--pk-blockbg, rgba(255,255,255,0.05)); border-radius:20px; padding:14px; border:1px solid rgba(255,255,255,0.05); min-width:0; }
    .blk.voll { grid-column:1 / -1; }
    .b-head { display:flex; align-items:center; gap:8px; margin-bottom:10px; font-size:13px; font-weight:700; color:#e6e6e6; text-transform:uppercase; letter-spacing:.04em; }
    .b-head ha-icon { --mdc-icon-size:18px; color:#9a9a9a; }
    .b-head .sp { flex:1; }
    .b-head .mini { font-size:12px; color:#9a9a9a; text-transform:none; letter-spacing:0; font-weight:600; }
    .zeile { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; padding:8px 10px; border-radius:12px; background:rgba(255,255,255,0.04); margin-bottom:6px; min-width:0; }
    .zeile.tap:hover { background:rgba(255,255,255,0.09); }
    .zeile:last-child { margin-bottom:0; }
    .zeile .n { flex:1 1 130px; min-width:0; font-size:14px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .zeile .n small { display:block; font-size:11.5px; font-weight:400; color:#8d8d8d; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .zeile .r { flex:0 1 auto; display:flex; flex-wrap:wrap; justify-content:flex-end; margin-left:auto; max-width:100%; gap:8px 12px; align-items:center; }
    .zeile .wm { display:flex; flex-direction:column; align-items:flex-end; gap:3px; min-width:54px; cursor:pointer; }
    .zeile .wm .bar { width:54px; height:5px; }
    .wt em.wl, em.wl, .wm .wl { font-style:normal; font-weight:600; font-size:9.5px; letter-spacing:.06em; text-transform:uppercase; color:#8d8d8d; font-weight:600; line-height:1; }
    .wm2 { display:flex; flex-direction:column; align-items:flex-end; gap:3px; font-size:12px; color:#d6d6d6; font-weight:600; white-space:nowrap; }
    .zeile .wm span { font-size:12px; color:#d6d6d6; font-weight:600; white-space:nowrap; }
    .zeile .wt { font-size:12px; color:#a8a8a8; white-space:nowrap; text-align:right; }
    @media (max-width:560px) {
      .zeile .r { flex:1 1 100%; display:grid; grid-template-columns:repeat(auto-fill,minmax(86px,1fr)); gap:8px 10px; justify-content:stretch; margin-left:0; padding-left:19px; }
      .zeile .r .wm, .zeile .r .wm2 { align-items:flex-start; min-width:0; }
      .zeile .r .wm .bar { width:100%; }
      .zeile .r .wt { text-align:left; white-space:normal; }
    }
    .kvs { display:grid; grid-template-columns:auto 1fr; gap:6px 14px; font-size:13px; }
    .kvs .k { color:#9a9a9a; }
    .kvs .v { color:#ececec; text-align:right; word-break:break-word; font-weight:600; }
    .kvs .v.tap { text-decoration:underline dotted; text-underline-offset:3px; }
    .gauge { display:flex; flex-direction:column; gap:12px; }
    .g-row { display:grid; grid-template-columns:70px 1fr 120px; align-items:center; gap:10px; font-size:13px; }
    .g-row.tap { padding:3px 4px; margin:-3px -4px; border-radius:10px; }
    .g-row.tap:hover { background:rgba(255,255,255,0.06); }
    .g-row .l { color:#a8a8a8; }
    .g-row .bar { height:9px; }
    .g-row .v { font-weight:700; color:#eee; white-space:nowrap; text-align:right; }
    .g-row .v small { display:block; font-weight:400; font-size:11px; color:#8d8d8d; }
    .zae { display:grid; grid-template-columns:repeat(auto-fit,minmax(110px,1fr)); gap:8px; }
    .zae .c { background:rgba(255,255,255,0.05); border-radius:14px; padding:10px; text-align:center; cursor:pointer; border:1.5px solid rgba(255,255,255,0.05); }
    .zae .c:hover { background:rgba(255,255,255,0.1); }
    .zae .c b { display:block; font-size:22px; font-weight:700; }
    .zae .c span { font-size:12px; color:#a8a8a8; }
    .zae .c.bad { border-color:rgba(214,84,84,0.6); }
    .tag { display:inline-block; font-size:11px; padding:2px 8px; border-radius:9px; background:rgba(255,255,255,0.10); color:#d6d6d6; margin:0 4px 4px 0; }
    .badge { display:inline-flex; align-items:center; gap:5px; font-size:11.5px; font-weight:700; padding:2px 9px; border-radius:10px; background:rgba(255,255,255,0.1); color:#d0d0d0; }
    .badge.ok { background:rgba(109,191,148,0.18); color:#6dbf94; }
    .badge.bad { background:rgba(214,84,84,0.18); color:#e8706a; }
    .badge.warn { background:rgba(232,176,74,0.18); color:#e8b04a; }
    .such { width:100%; height:38px; border-radius:12px; border:1px solid rgba(255,255,255,0.1); background:#1d1d1f; color:#fff; padding:0 12px; font-size:14px; font-family:inherit; margin-bottom:10px; }
    .filter { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
    .fchip { height:30px; padding:0 12px; border-radius:15px; border:none; cursor:pointer; font-size:12.5px; font-weight:600; font-family:inherit; background:rgba(255,255,255,0.08); color:#d6d6d6; }
    .fchip.act { background:var(--pk-akzent, #efeae2); color:var(--pk-akzent-text, #222); }
    .rng-row { display:flex; gap:6px; background:#1d1d1f; border-radius:14px; padding:4px; margin:10px 0 0; }
    .rng { flex:1 1 0; min-width:0; padding:0 2px; height:34px; border:none; border-radius:10px; cursor:pointer; font-size:12.5px; font-weight:700; font-family:inherit; background:none; color:#e6e6e6; }
    .rng:hover { background:rgba(255,255,255,0.06); }
    .rng.act { background:var(--pk-akzent, #efeae2); color:var(--pk-akzent-text, #222); }
    .metr { display:flex; flex-wrap:wrap; gap:6px; overflow-x:auto; margin-bottom:8px; scrollbar-width:none; }
    .chart { width:100%; height:auto; display:block; }
    .gl { stroke:rgba(255,255,255,0.06); stroke-width:1; }
    .yl { fill:#8a8a8e; font-size:9px; text-anchor:end; dominant-baseline:middle; }
    .xl { fill:#8a8a8e; font-size:9px; text-anchor:middle; }
    .cw { position:relative; touch-action:pan-y; }
    .cw .chart { cursor:crosshair; }
    .cur { stroke:rgba(255,255,255,0.45); stroke-width:1; stroke-dasharray:3 3; pointer-events:none; }
    .ctip { position:absolute; top:0; transform:translate(-50%,0); background:#1d1d1f; color:#fff; font-size:12px; line-height:1.5;
      padding:6px 10px; border-radius:10px; white-space:nowrap; pointer-events:none; display:none; z-index:2;
      border:1px solid rgba(255,255,255,0.14); box-shadow:0 4px 14px rgba(0,0,0,0.5); }
    .ctip .tt { color:#9a9a9a; font-size:11px; }
    .g-empty { height:130px; display:flex; align-items:center; justify-content:center; color:#7d7d7d; font-size:13px; text-align:center; padding:0 12px; }
    .leg { display:flex; gap:12px; flex-wrap:wrap; font-size:11.5px; color:#a8a8a8; margin-top:6px; }
    .leg span::before { content:''; display:inline-block; width:12px; height:3px; border-radius:2px; background:var(--c); margin-right:5px; vertical-align:middle; }
    .hinw { font-size:13px; color:#9a9a9a; padding:6px 2px; line-height:1.45; }
    .hinw.bad { color:#e8706a; }
    .aktion { display:flex; flex-wrap:wrap; gap:8px; }
    .abtn { height:40px; border-radius:20px; border:none; cursor:pointer; padding:0 16px; display:flex; align-items:center; gap:7px;
      font-size:13.5px; font-weight:700; font-family:inherit; background:rgba(255,255,255,0.1); color:#eee; }
    .abtn:hover { background:rgba(255,255,255,0.17); }
    .abtn.ok { background:rgba(109,191,148,0.22); color:#6dbf94; }
    .abtn.bad { background:rgba(214,84,84,0.2); color:#e8706a; }
    .abtn:disabled { opacity:.4; cursor:not-allowed; }
    .abtn ha-icon { --mdc-icon-size:19px; }
    .toast { position:absolute; left:50%; bottom:22px; transform:translateX(-50%); background:#1d1d1f; color:#fff; padding:10px 16px; border-radius:14px; font-size:13px;
      border:1px solid rgba(255,255,255,0.15); box-shadow:0 8px 24px rgba(0,0,0,0.5); z-index:5; max-width:90%; }
    .toast.bad { border-color:#d65454; color:#e8a09c; }
    .lade { color:#8d8d8d; font-size:13px; padding:10px 2px; }
    .log { font-family:ui-monospace,Menlo,Consolas,monospace; font-size:11.5px; line-height:1.5; color:#d0d0d0; white-space:pre-wrap; word-break:break-all; max-height:60vh; overflow:auto; background:#1a1a1c; border-radius:12px; padding:10px; }
    .kz-aus { display:none !important; }
    .mehr { display:block; margin:8px auto 0; background:none; border:none; cursor:pointer; color:#9a9a9a; font-size:12.5px; font-family:inherit; text-decoration:underline; }
    .notiz { white-space:pre-wrap; font-size:13px; color:#d0d0d0; line-height:1.5; }

    .dt-back, .cf-back { position:fixed; inset:0; z-index:10000; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease; font-family:Roboto,"Noto Sans","Segoe UI",sans-serif; color:#fff; }
    .dt { position:relative; width:min(700px,96vw); max-height:92vh; overflow:auto; background:var(--pk-popbg, #2a2a2c); border-radius:28px; padding:20px;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 60px rgba(0,0,0,0.6); animation:pop .18s ease; }
    .dt-head { display:flex; align-items:center; gap:12px; margin-bottom:14px; }
    .dt-name { font-size:19px; font-weight:700; }
    .dt-sub { font-size:13px; color:#9a9a9a; margin-top:2px; }
    .dt-box { background:var(--pk-blockbg, #232325); border-radius:20px; padding:14px; border:1px solid rgba(255,255,255,0.05); }
    .dt-link { display:block; margin:12px auto 0; background:none; border:none; cursor:pointer; color:#9a9a9a; font-size:12px; font-family:inherit; text-decoration:underline; }
    .cf { width:min(400px,92vw); background:#2f2f31; border-radius:24px; padding:22px; text-align:center;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 50px rgba(0,0,0,0.55); animation:pop .18s ease; }
    .cf-ic { width:56px; height:56px; border-radius:50%; margin:0 auto 14px; display:flex; align-items:center; justify-content:center; background:rgba(214,84,84,0.18); color:#e06a6a; }
    .cf-ic ha-icon { --mdc-icon-size:28px; }
    .cf-t { font-size:18px; font-weight:700; margin-bottom:6px; }
    .cf-s { font-size:13.5px; color:#a8a8a8; line-height:1.45; margin-bottom:16px; }
    .cf-s b { color:#e6e6e6; }
    .cf-f { display:flex; flex-direction:column; gap:10px; text-align:left; margin-bottom:16px; }
    .cf-f label { font-size:12px; color:#9a9a9a; display:flex; flex-direction:column; gap:4px; }
    .cf-f input, .cf-f select { height:40px; border-radius:12px; border:1px solid rgba(255,255,255,0.12); background:#1d1d1f; color:#fff; padding:0 12px; font-size:14px; font-family:inherit; }
    .cf-b { display:flex; gap:10px; }
    .cf-b button { flex:1; height:44px; border-radius:22px; border:none; cursor:pointer; font-size:14px; font-weight:600; font-family:inherit; }
    .cf-no { background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .cf-yes { background:#d65454; color:#fff; }
    .cf-yes.ok { background:#6dbf94; color:#1c1c1e; }
  `;

  /* ---------- Karte ---------- */
  class ProxmoxKarte extends HTMLElement {
    static getConfigElement() { return document.createElement('proxmox-karte-editor'); }
    static getStubConfig() { return { name: 'Proxmox' }; }

    setConfig(config) {
      if (!config) throw new Error('Keine Konfiguration angegeben');
      this._config = pkNorm(config);
      this._det = {};
      this._mehr = {};
      this._built = false;
      this._renderTile();
      if (this._popup) this._renderPopup();
      if (this.isConnected) this._timerNeu();
    }
    set hass(h) {
      const erst = !this._hass;
      this._hass = h;
      if (erst && this._config) { this._laden(); this._timerNeu(); }
    }
    getCardSize() { return 6; }
    getGridOptions() { return { columns: 12, rows: 6, min_columns: 6, min_rows: 3 }; }
    connectedCallback() {
      if (window.ResizeObserver) {
        if (!this._ro) this._ro = new ResizeObserver(() => requestAnimationFrame(() => this._anpassen()));
        this._ro.observe(this);
      }
      if (this._config) { if (this._hass) this._laden(); this._timerNeu(); }
    }
    disconnectedCallback() {
      if (this._ro) this._ro.disconnect();
      clearInterval(this._timer);
      this._timer = null;
      this._closePopup();
    }
    _timerNeu() {
      clearInterval(this._timer);
      const s = clamp(num(this._config.aktualisieren) || 10, 5, 300);
      this._timer = setInterval(() => this._laden(), s * 1000);
    }

    /* ----- Daten ----- */
    async _laden(refresh = false) {
      if (!this._hass || !this._config || this._ladend) return;
      this._ladend = true;
      try {
        const msg = { type: 'hasos/proxmox_overview', refresh };
        if (this._config.entry_id) msg.entry_id = this._config.entry_id;
        const r = await this._hass.callWS(msg);
        this._meta = r;
        this._d = r.data;
        this._fehler = null;
      } catch (err) {
        this._fehler = (err && err.message) || 'Proxmox nicht erreichbar';
      } finally { this._ladend = false; }
      const sig = JSON.stringify([this._d, this._fehler, this._meta && this._meta.ok]);
      if (sig === this._sig) return;
      this._sig = sig;
      this._renderTile();
      if (this._popup) this._renderPopup(true);
    }

    _versteckt(typ, wert) {
      const c = this._config;
      const liste = pkListe(typ === 'k' ? c.verstecke_knoten : typ === 's' ? c.verstecke_storages : c.verstecke_gaeste);
      return wert.some((w) => liste.includes(String(w).toLowerCase()));
    }
    _knoten() {
      return ((this._d && this._d.nodes) || []).filter((n) => !this._versteckt('k', [n.node]));
    }
    _gaeste() {
      const c = this._config;
      return ((this._d && this._d.guests) || []).filter((g) => (c.vorlagen_zeigen || !g.template) && !this._versteckt('g', [g.vmid, g.name]));
    }
    /* Storages: gemeinsame (shared) einmal, die anderen je Knoten */
    _storages() {
      const out = new Map();
      ((this._d && this._d.storages) || []).forEach((s) => {
        if (this._versteckt('s', [s.storage])) return;
        const key = s.shared ? s.storage : `${s.node}/${s.storage}`;
        const g = out.get(key);
        if (!g) out.set(key, { ...s, key, nodes: [s.node] });
        else {
          g.nodes.push(s.node);
          if (g.total == null && s.total != null) Object.assign(g, { used: s.used, total: s.total, status: s.status, node: s.node });
        }
      });
      return [...out.values()];
    }
    /* "k:pve1", "q:100", "c:101", "s:<key>" -> Eintrag mit Art */
    _ref(ref) {
      const [a, ...r] = String(ref || '').split(':');
      const id = r.join(':');
      if (a === 'k') { const x = this._knoten().find((n) => n.node === id); return x && { art: 'node', node: x.node, x, ref }; }
      if (a === 'q' || a === 'c') {
        const x = ((this._d && this._d.guests) || []).find((g) => String(g.vmid) === id);
        return x && { art: x.type, node: x.node, vmid: x.vmid, x, ref };
      }
      if (a === 's') { const x = this._storages().find((s) => s.key === id); return x && { art: 'storage', node: x.node, storage: x.storage, x, ref }; }
      return null;
    }
    _refVon(g) { return (g.type === 'lxc' ? 'c:' : 'q:') + g.vmid; }
    _refStorage(s) { return 's:' + s.key; }
    _summe() {
      const kn = this._knoten().filter((n) => n.online);
      const cpus = kn.reduce((a, n) => a + (n.cpus || 0), 0);
      const cpu = cpus ? kn.reduce((a, n) => a + (n.cpu || 0) * (n.cpus || 0), 0) / cpus * 100 : null;
      const ramU = kn.reduce((a, n) => a + (n.mem || 0), 0), ramT = kn.reduce((a, n) => a + (n.maxmem || 0), 0);
      const sp = this._storages().filter((s) => s.total);
      const spU = sp.reduce((a, s) => a + (s.used || 0), 0), spT = sp.reduce((a, s) => a + (s.total || 0), 0);
      return { cpu, ramU, ramT, ram: ratio(ramU, ramT), spU, spT, sp: ratio(spU, spT) };
    }
    _zaehler() {
      const g = this._gaeste(), kn = this._knoten();
      const vm = g.filter((x) => x.type === 'qemu'), ct = g.filter((x) => x.type === 'lxc');
      const lauf = (l) => l.filter((x) => x.status === 'running').length;
      return {
        knoten: { a: kn.filter((n) => n.online).length, b: kn.length, bad: kn.some((n) => !n.online) },
        vms: { a: lauf(vm), b: vm.length }, container: { a: lauf(ct), b: ct.length },
        storages: { a: this._storages().filter((s) => s.status === 'available').length, b: this._storages().length },
        laufend: { a: lauf(g), b: g.length }, gestoppt: { a: g.filter((x) => x.status !== 'running').length, b: g.length },
      };
    }
    _hinweise() {
      const c = this._config, out = [];
      const cl = this._d && this._d.cluster;
      if (cl && cl.is_cluster && cl.quorate === false) out.push({ sev: 'bad', icon: 'mdi:alert-octagon', text: 'Cluster ohne Quorum', ziel: 'tab:uebersicht' });
      this._knoten().forEach((n) => {
        if (!n.online) { out.push({ sev: 'bad', icon: 'mdi:server-off', text: `Knoten ${n.node} ist offline`, ziel: 'k:' + n.node }); return; }
        const cpu = (n.cpu || 0) * 100, ram = ratio(n.mem, n.maxmem);
        if (cpu >= c.schwelle_cpu) out.push({ sev: 'warn', icon: 'mdi:cpu-64-bit', text: `${n.node}: CPU ${fmtPct(cpu)}`, ziel: 'k:' + n.node, graph: 'cpu|k:' + n.node });
        if (ram != null && ram >= c.schwelle_ram) out.push({ sev: 'warn', icon: 'mdi:memory', text: `${n.node}: RAM ${fmtPct(ram)}`, ziel: 'k:' + n.node, graph: 'ram|k:' + n.node });
      });
      this._storages().forEach((s) => {
        const p = ratio(s.used, s.total);
        if (s.status !== 'available' && s.status !== 'unknown') out.push({ sev: 'bad', icon: 'mdi:harddisk-remove', text: `Speicher ${s.storage} nicht verfügbar`, ziel: this._refStorage(s) });
        else if (p != null && p >= c.kritisch_speicher) out.push({ sev: 'bad', icon: 'mdi:harddisk', text: `Speicher ${s.storage} ${fmtPct(p)} voll`, ziel: this._refStorage(s), graph: 'belegung|' + this._refStorage(s) });
        else if (p != null && p >= c.schwelle_speicher) out.push({ sev: 'warn', icon: 'mdi:harddisk', text: `Speicher ${s.storage} ${fmtPct(p)} voll`, ziel: this._refStorage(s), graph: 'belegung|' + this._refStorage(s) });
      });
      this._gaeste().forEach((g) => {
        if (g.status !== 'running') return;
        const ram = ratio(g.mem, g.maxmem);
        if (ram != null && ram >= 95) out.push({ sev: 'warn', icon: 'mdi:memory', text: `${g.name}: RAM ${fmtPct(ram)}`, ziel: this._refVon(g), graph: 'ram|' + this._refVon(g) });
        if (g.lock) out.push({ sev: 'info', icon: 'mdi:lock-outline', text: `${g.name}: gesperrt (${g.lock})`, ziel: this._refVon(g) });
      });
      const ord = { bad: 0, warn: 1, info: 2 };
      return out.sort((a, b) => ord[a.sev] - ord[b.sev]);
    }

    /* ----- Zeilen und Werte (Kachel und Pop-up) ----- */
    _name(ref) {
      const r = this._ref(ref);
      if (!r) return ref;
      return r.art === 'node' ? r.node : r.art === 'storage' ? r.storage : r.x.name;
    }
    _bar(p, ziel, text, farbe, label) {
      return `<div class="wm" data-graph="${esc(ziel)}">${label ? `<em class="wl">${esc(label)}</em>` : ''}<span>${esc(text)}</span><div class="bar"><i style="width:${(p || 0).toFixed(0)}%;background:${farbe}"></i></div></div>`;
    }
    _zeileWerte(ref, werte) {
      const c = this._config, r = this._ref(ref);
      if (!r) return '';
      const x = r.x, out = [];
      const has = (k) => werte.includes(k);
      if (r.art === 'node') {
        if (!x.online) return '<span class="wt">offline</span>';
        const cpu = (x.cpu || 0) * 100, ram = ratio(x.mem, x.maxmem), dk = ratio(x.disk, x.maxdisk);
        if (has('cpu')) out.push(this._bar(cpu, 'cpu|' + ref, fmtPct(cpu), ampel(cpu, c.schwelle_cpu, 97), 'CPU'));
        if (has('ram')) out.push(this._bar(ram, 'ram|' + ref, fmtPct(ram), ampel(ram, c.schwelle_ram, 97), 'RAM'));
        if (has('disk') && dk != null) out.push(this._bar(dk, 'root|' + ref, fmtPct(dk), ampel(dk, c.schwelle_speicher, c.kritisch_speicher), 'Disk'));
        if (has('uptime')) out.push(`<span class="wt wm2"><em class="wl">Laufzeit</em>${fmtDur(x.uptime)}</span>`);
        if (has('ip') && x.ip) out.push(`<span class="wt wm2"><em class="wl">IP</em>${esc(x.ip)}</span>`);
      } else if (r.art === 'storage') {
        const p = ratio(x.used, x.total);
        if (has('belegung')) out.push(p == null ? '<span class="wt">–</span>' : this._bar(p, 'belegung|' + ref, fmtPct(p), ampel(p, c.schwelle_speicher, c.kritisch_speicher), 'Belegt'));
        if (has('frei') && x.total != null) out.push(`<span class="wt">${fmtB(x.total - (x.used || 0))} frei</span>`);
        if (has('typ')) out.push(`<span class="wt">${esc(x.type || '')}</span>`);
        if (has('node')) out.push(`<span class="wt">${esc(x.shared ? 'alle Knoten' : x.node)}</span>`);
      } else {
        if (x.status !== 'running') {
          if (has('id')) out.push(`<span class="wt">${x.vmid}</span>`);
          out.push(`<span class="wt">${x.status === 'stopped' ? 'gestoppt' : esc(x.status)}</span>`);
        } else {
          const cpu = (x.cpu || 0) * 100, ram = ratio(x.mem, x.maxmem), dk = x.type === 'lxc' ? ratio(x.disk, x.maxdisk) : null;
          if (has('cpu')) out.push(this._bar(cpu, 'cpu|' + ref, fmtPct(cpu), ampel(cpu, c.schwelle_cpu, 97), 'CPU'));
          if (has('ram')) out.push(this._bar(ram, 'ram|' + ref, fmtPct(ram), ampel(ram, c.schwelle_ram, 97), 'RAM'));
          if (has('disk')) out.push(dk != null ? this._bar(dk, 'beleg|' + ref, fmtPct(dk), ampel(dk, c.schwelle_speicher, c.kritisch_speicher), 'Disk') : `<span class="wt wm2" data-graph="disk|${esc(ref)}"><em class="wl">Disk</em>${fmtB(x.maxdisk)}</span>`);
          if (has('netz')) out.push(`<span class="wt wm2" data-graph="netz|${esc(ref)}"><em class="wl">Netz</em>↓ ${fmtB(x.netin)} ↑ ${fmtB(x.netout)}</span>`);
          if (has('uptime')) out.push(`<span class="wt wm2"><em class="wl">Laufzeit</em>${fmtDur(x.uptime)}</span>`);
          if (has('id')) out.push(`<span class="wt wm2"><em class="wl">ID</em>${x.vmid}</span>`);
        }
        if (has('node') && x.status === 'running') out.push(`<span class="wt wm2"><em class="wl">Knoten</em>${esc(x.node)}</span>`);
        if (has('tags') && x.tags.length) out.push(`<span class="wt">${esc(x.tags.join(', '))}</span>`);
      }
      return out.join('');
    }
    _zeile(ref, werte, k = 'zeile', w = 'r') {
      const r = this._ref(ref);
      if (!r) return '';
      const x = r.x;
      let dot, name, sub = '';
      if (r.art === 'node') { dot = x.online ? 'ok' : 'bad'; name = x.node; sub = x.online ? '' : 'offline'; }
      else if (r.art === 'storage') { dot = x.status === 'available' ? 'ok' : x.status === 'unknown' ? 'off' : 'bad'; name = x.storage; sub = x.shared ? 'gemeinsam' : x.node; }
      else { dot = x.status === 'running' ? 'ok' : x.status === 'paused' ? 'warn' : 'off'; name = x.name; sub = `${x.type === 'lxc' ? 'CT' : 'VM'} ${x.vmid}${x.template ? ' · Vorlage' : ''}`; }
      return `<div class="${k} tap" data-open="${esc(ref)}"><span class="dot ${dot}"></span>
        <div class="n">${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ''}</div><div class="${w}">${this._zeileWerte(ref, werte)}</div></div>`;
    }
    /* Einträge einer Liste: Art, Filter, Auswahl, Sortierung, Anzahl */
    _listeRefs(b) {
      const art = b.art || 'knoten', f = b.filter || 'alle';
      let refs;
      if (art === 'knoten') refs = this._knoten().filter((n) => f === 'alle' || (f === 'laufend' ? n.online : !n.online)).map((n) => ({ ref: 'k:' + n.node, n: n.node, cpu: n.cpu || 0, ram: ratio(n.mem, n.maxmem) || 0, id: 0 }));
      else if (art === 'storages') refs = this._storages().map((s) => ({ ref: this._refStorage(s), n: s.storage, cpu: 0, ram: ratio(s.used, s.total) || 0, id: 0 }));
      else {
        const nur = art === 'vms' ? 'qemu' : art === 'container' ? 'lxc' : null;
        refs = this._gaeste().filter((g) => (!nur || g.type === nur) && (f === 'alle' || (f === 'laufend' ? g.status === 'running' : g.status !== 'running')))
          .map((g) => ({ ref: this._refVon(g), n: g.name, cpu: g.cpu || 0, ram: ratio(g.mem, g.maxmem) || 0, id: g.vmid }));
      }
      const auswahl = pkListe(b.auswahl);
      if (auswahl.length) refs = refs.filter((r) => auswahl.includes(r.n.toLowerCase()) || auswahl.includes(String(r.id)));
      const s = b.sortierung || 'name';
      refs.sort((a, b2) => (s === 'cpu' ? b2.cpu - a.cpu : s === 'ram' ? b2.ram - a.ram : s === 'id' ? a.id - b2.id : a.n.localeCompare(b2.n, 'de', { numeric: true })));
      return refs;
    }

    /* ----- Kachel ----- */
    _buildTile() {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `<style>${TILE_CSS}</style><ha-card class="tile"></ha-card>`;
      this.shadowRoot.querySelector('ha-card').addEventListener('click', (e) => this._tileClick(e));
      this._built = true;
    }
    _tileClick(e) {
      const path = e.composedPath();
      const el = (a) => path.find((n) => n.getAttribute && n.hasAttribute(a));
      const g = el('data-graph');
      if (g) { e.stopPropagation(); this._openGraph(g.getAttribute('data-graph')); return; }
      const o = el('data-open');
      if (o) { this._openPopup(o.getAttribute('data-open')); return; }
    }
    _tileBlock(b) {
      const c = this._config, d = this._d;
      const titel = b.titel ? `<div class="btitel">${esc(b.titel)}</div>` : '';
      if (b.typ === 'kopf') {
        const cl = d && d.cluster, hin = this._hinweise();
        const bad = this._fehler || (this._meta && this._meta.ok === false) || hin.some((h) => h.sev === 'bad');
        let sub = this._fehler ? this._fehler : !d ? 'Lade …' : cl.is_cluster ? `Cluster ${cl.name || ''} · ${cl.nodes} Knoten · Quorum ${cl.quorate ? 'ok' : 'FEHLT'}` : `Einzelner Host · ${this._knoten()[0] ? this._knoten()[0].node : ''}`;
        if (d && cl.pve_version) sub += ` · PVE ${cl.pve_version}`;
        return `<div class="kopf tap" data-open="tab:uebersicht"><div class="k-ic ${bad ? 'bad' : 'ok'}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
          <div class="k-txt"><div class="k-name">${esc(c.name)}</div><div class="k-sub ${bad ? 'bad' : ''}">${esc(sub)}</div></div></div>`;
      }
      if (!d) return '';
      if (b.typ === 'zaehler') {
        const z = this._zaehler(), tab = { knoten: 'knoten', vms: 'vms', container: 'container', storages: 'storages', laufend: 'vms', gestoppt: 'vms' };
        const chips = (b.werte || []).filter((k) => z[k]).map((k) => `<div class="chip tap ${z[k].bad ? 'bad' : ''}" data-open="tab:${tab[k]}"><b>${k === 'gestoppt' ? z[k].a : `${z[k].a}/${z[k].b}`}</b><span>${PK_ZAEHLER[k]}</span></div>`).join('');
        return titel + (chips ? `<div class="chips">${chips}</div>` : '');
      }
      if (b.typ === 'auslastung') {
        const s = this._summe(), rows = [];
        const zeile = (l, p, v, graph, farbe) => `<div class="m-row tap" data-graph="${graph}"><span class="l">${l}</span><div class="bar"><i style="width:${(p || 0).toFixed(0)}%;background:${farbe}"></i></div><span class="v">${v}</span></div>`;
        const w = b.werte || [];
        if (w.includes('cpu')) rows.push(zeile('CPU', s.cpu, fmtPct(s.cpu), 'cpu|*k', ampel(s.cpu, c.schwelle_cpu, 97)));
        if (w.includes('ram')) rows.push(zeile('RAM', s.ram, `${fmtB(s.ramU)} / ${fmtB(s.ramT)}`, 'ram|*k', ampel(s.ram, c.schwelle_ram, 97)));
        if (w.includes('speicher')) rows.push(zeile('Speicher', s.sp, `${fmtB(s.spU)} / ${fmtB(s.spT)}`, 'belegung|*s', ampel(s.sp, c.schwelle_speicher, c.kritisch_speicher)));
        return titel + `<div class="meter">${rows.join('')}</div>`;
      }
      if (b.typ === 'liste') {
        const refs = this._listeRefs(b).slice(0, Math.max(1, num(b.max) || 6));
        const werte = b.werte || PK_WERTE_STD[wertArt(b.art)];
        const rows = refs.map((r) => this._zeile(r.ref, werte, 'z', 'w')).join('');
        return titel + (rows ? `<div class="liste">${rows}</div>` : '<div class="leer">Keine Einträge</div>');
      }
      if (b.typ === 'hinweise') {
        const h = this._hinweise().filter((x) => x.sev !== 'info' || b.info);
        if (!h.length) return b.leer === false ? '' : titel + '<div class="hin"><div class="h ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>Alles in Ordnung</div></div>';
        return titel + `<div class="hin">${h.slice(0, num(b.max) || 5).map((x) => `<div class="h ${x.sev}" ${x.graph ? `data-graph="${esc(x.graph)}"` : `data-open="${esc(x.ziel)}"`}><ha-icon icon="${x.icon}"></ha-icon>${esc(x.text)}</div>`).join('')}</div>`;
      }
      return '';
    }
    _renderTile() {
      if (!this._config) return;
      if (!this._built) this._buildTile();
      const card = this.shadowRoot.querySelector('ha-card');
      card.style.background = hfKachel(this._config).bg;
      const hinweise = this._d ? this._hinweise() : [];
      hfAlarm(card, this._fehler || hinweise.some((h) => h.sev === 'bad') ? 'err' : hinweise.some((h) => h.sev === 'warn') ? 'warn' : '');
      card.innerHTML = this._config.kachel.filter((b) => b.an !== false).map((b) => {
        const h = this._tileBlock(b);
        /* Kopf und Listen über die volle Breite, kleine Blöcke (Zähler, Auslastung, Hinweise) nebeneinander */
        return h ? `<div class="tb tb-${b.typ} ${h.includes('class="h ok"') ? 'tb-ok' : ''} ${b.typ === 'kopf' || b.typ === 'liste' ? 'voll' : ''}">${h}</div>` : '';
      }).join('')
        || '<div class="leer">Keine Blöcke aktiv. Im Editor unter „Titel-Kachel“ hinzufügen.</div>';
      this._anpassen();
    }
    /* Kleine Kachel: Inhalte weglassen statt verkleinern. Zuerst „Alles in Ordnung“ und Listenzeilen, dann Hinweise, Zähler, Auslastung. */
    _anpassen() {
      const card = this.shadowRoot && this.shadowRoot.querySelector('ha-card');
      if (!card || this._heAn || !card.clientHeight) return;
      card.querySelectorAll('[hidden]').forEach((e) => { e.hidden = false; });
      const passt = () => card.scrollHeight <= card.clientHeight + 1;
      const weg = [];
      for (const sel of ['.tb-ok', '.liste .z', '.tb-liste', '.tb-hinweise', '.tb-zaehler', '.tb-auslastung']) {
        for (const el of [...card.querySelectorAll(sel)].reverse()) {
          if (passt()) break;
          el.hidden = true;
          weg.push(el);
        }
      }
      /* Was neben einem höheren Block doch Platz hat, wieder einblenden */
      for (const el of weg.reverse()) { if (el.classList.contains('tb-ok') && card.querySelector('.tb-zaehler[hidden]')) continue; el.hidden = false; if (!passt()) el.hidden = true; }
      card.querySelectorAll('.tb-liste').forEach((b) => { if (b.querySelector('.z') && !b.querySelector('.z:not([hidden])')) b.hidden = true; });
    }

    /* ----- Pop-up: Rahmen, Navigation ----- */
    _navVon(ziel) {
      if (!ziel || ziel.startsWith('tab:')) return { typ: 'root', tab: (ziel || 'tab:uebersicht').slice(4) || 'uebersicht' };
      return { typ: 'item', ref: ziel };
    }
    _openPopup(ziel) {
      if (this._popup) { if (this._nurGraph) { this._nurGraph = false; this._popup.root.querySelector('.backdrop').style.display = ''; } this._nav = [this._navVon(ziel)]; this._renderPopup(); this._ladeAktuelle(); return; }
      const host = document.createElement('div');
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${POPUP_CSS}</style>
        <div class="backdrop"><div class="dlg"><div class="head"></div><div class="tabs"></div><div class="body"></div></div></div>
        <div class="dt-layer"></div><div class="cf-layer"></div>`;
      document.body.appendChild(host);
      this._popup = { host, root };
      this._nurGraph = false;
      this._nav = [this._navVon(ziel)];
      this._tf = this._config.zeitraum || 'hour';
      this._filter = { q: '', status: 'alle' };
      root.addEventListener('click', (e) => this._popupClick(e));
      root.addEventListener('input', (e) => {
        const t = e.composedPath()[0];
        if (t && t.classList && t.classList.contains('such')) { this._filter.q = t.value; this._renderBody(); const n = root.querySelector('.such'); if (n) { n.focus(); n.setSelectionRange(t.value.length, t.value.length); } }
      });
      this._onKey = (e) => {
        if (e.key !== 'Escape') return;
        if (this._cf) this._frageZu(null);
        else if (this._gd) this._closeGraph();
        else if (this._nav.length > 1) this._zurueck();
        else this._closePopup();
      };
      document.addEventListener('keydown', this._onKey);
      this._renderPopup();
      this._ladeAktuelle();
    }
    _closePopup() {
      if (!this._popup) return;
      document.removeEventListener('keydown', this._onKey);
      this._popup.host.remove();
      this._popup = null;
      this._gd = null;
      this._cf = null;
    }
    _aktuell() { return this._nav[this._nav.length - 1]; }
    _gehe(eintrag) { this._nav.push(eintrag); this._renderPopup(); this._ladeAktuelle(); this._popup.root.querySelector('.body').scrollTop = 0; }
    _zurueck() {
      if (this._nav.length > 1) this._nav.pop();
      else {
        const a = this._aktuell();
        const r = a.typ === 'item' && this._ref(a.ref);
        this._nav = [{ typ: 'root', tab: r ? (r.art === 'node' ? 'knoten' : r.art === 'storage' ? 'storages' : r.art === 'lxc' ? 'container' : 'vms') : 'uebersicht' }];
      }
      this._renderPopup();
      this._ladeAktuelle();
    }

    _popupClick(e) {
      const path = e.composedPath();
      const t = path[0];
      const el = (a) => path.find((n) => n.getAttribute && n.hasAttribute && n.hasAttribute(a));
      const cls = (c) => path.find((n) => n.classList && n.classList.contains(c));
      /* Rückfrage / Formular */
      if (cls('cf-yes')) { this._frageZu(true); return; }
      if (cls('cf-no') || (t.classList && t.classList.contains('cf-back'))) { this._frageZu(null); return; }
      if (cls('cf')) return;
      /* Graph-Pop-up */
      if (cls('dt-close') || (t.classList && t.classList.contains('dt-back'))) { this._closeGraph(); return; }
      const gr = el('data-gtf');
      if (gr) { this._gtf = gr.getAttribute('data-gtf'); this._graphLaden(); return; }
      const gm = el('data-gmetrik');
      if (gm && this._gd) { this._openGraph(`${gm.getAttribute('data-gmetrik')}|${this._gd.refs.join(',')}`); return; }
      const gl = el('data-glink');
      if (gl) { const r = gl.getAttribute('data-glink'); if (this._nurGraph) { this._nurGraph = false; this._popup.root.querySelector('.backdrop').style.display = ''; } this._closeGraph(); this._gehe({ typ: 'item', ref: r }); return; }
      if (cls('dt')) return;
      /* Klick neben das Fenster (auf den abgedunkelten Hintergrund) schließt das Pop-up */
      if (t.classList && t.classList.contains('backdrop')) { this._closePopup(); return; }
      /* Kopfzeile */
      if (cls('close')) { this._closePopup(); return; }
      if (cls('back')) { this._zurueck(); return; }
      if (cls('refresh')) { this._laden(true); this._ladeAktuelle(true); return; }
      const ko = el('data-konsole');
      if (ko) { this._konsole(ko.getAttribute('data-konsole')); return; }
      const tab = el('data-tab');
      if (tab) { this._nav = [{ typ: 'root', tab: tab.getAttribute('data-tab') }]; this._filter = { q: '', status: 'alle' }; this._renderPopup(); this._ladeAktuelle(); return; }
      /* Inhalt */
      const g = el('data-graph');
      if (g) { this._openGraph(g.getAttribute('data-graph')); return; }
      const sf = el('data-sfilter');
      if (sf) { this._filter.status = sf.getAttribute('data-sfilter'); this._renderBody(); return; }
      const af = el('data-afilter');
      if (af) { this._cfilter = af.getAttribute('data-afilter'); this._renderBody(); return; }
      const gt = el('data-gtab');
      if (gt) { this._gmetrik = gt.getAttribute('data-gtab'); this._renderBody(); return; }
      const tr = el('data-tf');
      if (tr) { this._tf = tr.getAttribute('data-tf'); this._renderBody(); this._ladeAktuelle(true, ['rrd']); return; }
      const ak = el('data-akt');
      if (ak) { this._aktionKlick(ak.getAttribute('data-akt'), ak.getAttribute('data-ref')); return; }
      const sm = el('data-smart');
      if (sm) { this._smart(sm.getAttribute('data-smart')); return; }
      const lg = el('data-log');
      if (lg) { this._taskLog(lg.getAttribute('data-log')); return; }
      const kz = el('data-kz');
      if (kz) { const k = kz.getAttribute('data-kz'); this._kz = this._kz || {}; this._kz[k] = !this._kz[k]; this._renderBody(); return; }
      const me = el('data-mehr');
      if (me) { this._mehr[me.getAttribute('data-mehr')] = (this._mehr[me.getAttribute('data-mehr')] || 10) + 20; this._renderBody(); return; }
      const op = el('data-open');
      if (op) {
        const z = op.getAttribute('data-open');
        if (z.startsWith('tab:')) { this._nav = [{ typ: 'root', tab: z.slice(4) }]; this._renderPopup(); this._ladeAktuelle(); } else this._gehe({ typ: 'item', ref: z });
      }
    }

    _renderPopup(sanft = false) {
      if (!this._popup) return;
      const r = this._popup.root, c = this._config, a = this._aktuell();
      pkFarben(r.querySelector('.backdrop'), c);
      const item = a.typ === 'item' ? this._ref(a.ref) : null;
      let ic = c.icon, name = c.name, sub = '', cls = '', konsole = '';
      const cl = this._d && this._d.cluster;
      if (a.typ === 'root') {
        const bad = this._hinweise().some((h) => h.sev === 'bad') || this._fehler;
        cls = bad ? 'bad' : 'ok';
        sub = this._fehler ? this._fehler : !cl ? 'Lade …' : cl.is_cluster ? `Cluster <b>${esc(cl.name || '')}</b> · ${cl.nodes} Knoten · Quorum ${cl.quorate ? 'ok' : '<b>FEHLT</b>'}` : 'Einzelner Host';
        if (cl && cl.pve_version) sub += ` · PVE ${esc(cl.pve_version)}`;
      } else if (item) {
        const x = item.x;
        if (item.art === 'node') { ic = 'mdi:server'; name = x.node; cls = x.online ? 'ok' : 'bad'; sub = `${x.online ? 'Online' : 'Offline'}${x.ip ? ' · ' + esc(x.ip) : ''}${x.online ? ' · Laufzeit ' + fmtDur(x.uptime) : ''}`; konsole = this._konsoleOk() ? `<button class="hbtn" data-konsole="${esc(a.ref)}" title="Shell im neuen Fenster öffnen"><ha-icon icon="mdi:console"></ha-icon><span class="hl">Konsole</span></button>` : ''; }
        else if (item.art === 'storage') { ic = 'mdi:harddisk'; name = x.storage; cls = x.status === 'available' ? 'ok' : 'bad'; sub = `${esc(x.type || '')} · ${x.shared ? 'gemeinsam' : esc(x.node)} · ${x.status === 'available' ? 'verfügbar' : esc(x.status)}`; }
        else { ic = x.type === 'lxc' ? 'mdi:cube-outline' : 'mdi:monitor'; name = x.name; cls = x.status === 'running' ? 'ok' : ''; sub = `${x.type === 'lxc' ? 'Container' : 'VM'} <b>${x.vmid}</b> · ${esc(x.node)} · ${x.status === 'running' ? 'läuft ' + fmtDur(x.uptime) : x.status === 'stopped' ? 'gestoppt' : esc(x.status)}`; konsole = this._konsoleOk() && x.status === 'running' ? `<button class="hbtn" data-konsole="${esc(a.ref)}" title="Konsole im neuen Fenster öffnen"><ha-icon icon="mdi:console"></ha-icon><span class="hl">Konsole</span></button>` : ''; }
      } else { name = 'Nicht gefunden'; sub = 'Dieser Eintrag existiert nicht mehr.'; }
      const zurueck = a.typ === 'item' || this._nav.length > 1;
      r.querySelector('.head').innerHTML = `
        ${zurueck ? '<button class="hbtn sq back" title="Zurück"><ha-icon icon="mdi:arrow-left"></ha-icon></button>' : ''}
        <div class="h-ic ${cls}"><ha-icon icon="${esc(ic)}"></ha-icon></div>
        <div class="h-txt"><div class="h-name">${esc(name)}</div><div class="h-sub">${sub}</div></div>
        ${konsole}<button class="hbtn sq refresh" title="Aktualisieren"><ha-icon icon="mdi:refresh"></ha-icon></button>
        <button class="hbtn sq close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;
      const tabs = r.querySelector('.tabs');
      if (a.typ === 'root') {
        tabs.style.display = '';
        const an = c.reiter.filter((t) => t.an);
        tabs.innerHTML = an.map((t) => { const d = PK_REITER.find((x) => x[0] === t.id); return `<button class="tab ${t.id === a.tab ? 'act' : ''}" data-tab="${t.id}"><ha-icon icon="${d[2]}"></ha-icon>${d[1]}</button>`; }).join('');
      } else tabs.style.display = 'none';
      this._renderBody(sanft);
    }
    _renderBody(sanft = true) {
      if (!this._popup) return;
      const body = this._popup.root.querySelector('.body');
      const top = body.scrollTop;
      const a = this._aktuell();
      let html = '';
      try {
        if (a.typ === 'root') html = this._tabInhalt(a.tab);
        else {
          const r = this._ref(a.ref);
          if (r) html = this._itemInhalt(r);
        }
      } catch (err) { console.error('proxmox-karte', err); html = `<div class="blk voll"><div class="hinw bad">Anzeigefehler: ${esc(err.message)}</div></div>`; }
      body.innerHTML = html || '<div class="blk voll"><div class="leer hinw">Nichts zu zeigen. Im Editor sind alle Abschnitte dieser Ansicht ausgeschaltet.</div></div>';
      if (sanft) body.scrollTop = top;
      this._kuerzen(body);
      this._spalten(body);
      if (!body._pkRo && window.ResizeObserver) { body._pkRo = new ResizeObserver(() => this._spalten(body)); body._pkRo.observe(body); }
      this._bindGraphs(body);
    }
    /* Lange Listen im Pop-up auf listen_max Einträge kürzen („Mehr anzeigen“ / „Weniger anzeigen“) */
    _kuerzen(body) {
      const c = this._config, a = this._aktuell();
      const n = c.listen_max === '' || c.listen_max == null ? 6 : Math.floor(Number(c.listen_max));
      if (!(n > 0) || !a) return;
      this._kz = this._kz || {};
      const scope = a.typ === 'root' ? a.tab : a.ref;
      body.querySelectorAll(':scope > .blk[data-s]').forEach((b) => {
        const id = b.getAttribute('data-s');
        if (['graph', 'top', 'knoten', 'aktionen'].includes(id) || b.querySelector(':scope > .such')) return;
        const gruppen = [['', '.zeile'], ['fs', '.fsz']];
        let kvDone = false;
        gruppen.forEach(([suf, sel]) => {
          const key = scope + '|' + id + suf, offen = !!this._kz[key];
          const teile = [...b.children].filter((e) => e.matches(sel));
          let letzt = null, rest = 0;
          if (teile.length > n) {
            rest = teile.length - n;
            teile.forEach((e, i) => { if (i >= n) e.classList.toggle('kz-aus', !offen); });
            letzt = teile[teile.length - 1];
          } else if (!suf && !teile.length && !kvDone) {
            kvDone = true;
            const kv = b.querySelector(':scope > .kvs');
            if (kv && kv.children.length > 2 * n) {
              rest = kv.children.length / 2 - n;
              [...kv.children].forEach((e, i) => { if (i >= 2 * n) e.classList.toggle('kz-aus', !offen); });
              letzt = kv;
            }
          }
          if (!letzt) return;
          const bt = document.createElement('button');
          bt.className = 'mehr kz';
          bt.setAttribute('data-kz', key);
          bt.textContent = offen ? 'Weniger anzeigen' : `Mehr anzeigen (${rest} weitere)`;
          letzt.after(bt);
        });
      });
    }
    /* Spaltenzahl so wählen, dass die kleinen Blöcke die Breite füllen (keine leeren Spalten, möglichst wenig Lücken);
       auf dem Handy bleibt es eine Spalte, große Blöcke (Verlauf, Listen) gehen immer über die volle Breite. */
    _spalten(body) {
      const w = body.clientWidth;
      if (!w) return;
      const klein = body.querySelectorAll(':scope > .blk:not(.voll)').length;
      const passt = Math.max(1, Math.floor((w + 14) / 314));
      let best = 1, rest = Infinity;
      for (let c = 1; c <= Math.min(passt, Math.max(1, klein)); c++) {
        const leer = (c - (klein % c)) % c;
        if (c === 1 && klein > 1 && passt > 1) continue;
        if (leer <= rest) { best = c; rest = leer; }
      }
      const v = `repeat(${best}, minmax(0, 1fr))`;
      if (body.style.gridTemplateColumns !== v) body.style.gridTemplateColumns = v;
    }
    _bindGraphs(body) {
      body.querySelectorAll('.cw[data-sid]').forEach((cw) => {
        const sc = (this._scrubs || {})[cw.getAttribute('data-sid')];
        if (sc) pkScrub(cw, sc);
      });
    }
    _konsoleOk() { return !!(this._config.konsole && this._meta && this._meta.web_url); }

    _blk(id, titel, icon, inhalt, o = {}) {
      return `<div class="blk ${o.voll ? 'voll' : ''}" data-s="${id}"><div class="b-head"><ha-icon icon="${icon}"></ha-icon><span>${esc(titel)}</span><span class="sp"></span>${o.mini ? `<span class="mini">${o.mini}</span>` : ''}</div>${inhalt}</div>`;
    }
    _kvs(paare) {
      const z = paare.filter((p) => p && p[1] != null && p[1] !== '' && p[1] !== '–');
      return z.length ? `<div class="kvs">${z.map(([k, v, g]) => `<span class="k">${esc(k)}</span><span class="v ${g ? 'tap' : ''}" ${g ? `data-graph="${esc(g)}"` : ''}>${v}</span>`).join('')}</div>` : '<div class="hinw">Keine Angaben</div>';
    }
    _gauge(label, p, text, sub, graph, farbe) {
      return `<div class="g-row ${graph ? 'tap' : ''}" ${graph ? `data-graph="${esc(graph)}"` : ''}><span class="l">${label}</span><div class="bar"><i style="width:${(p || 0).toFixed(0)}%;background:${farbe}"></i></div><span class="v">${text}${sub ? `<small>${sub}</small>` : ''}</span></div>`;
    }

    /* ----- Reiter ----- */
    _tabInhalt(tab) {
      const c = this._config;
      if (!this._d) return `<div class="blk voll"><div class="hinw ${this._fehler ? 'bad' : ''}">${esc(this._fehler || 'Lade …')}</div>${this._fehler ? '<div class="hinw">Ist die HasOS-Integration „Proxmox VE“ eingerichtet (Einstellungen → Geräte &amp; Dienste → HasOS hinzufügen → Proxmox VE)?</div>' : ''}</div>`;
      if (tab === 'uebersicht') return c.ansicht_uebersicht.filter((s) => s.an).map((s) => this._ov(s.id)).join('');
      if (tab === 'aufgaben') return this._tabAufgaben();
      const art = { knoten: 'knoten', vms: 'vms', container: 'container', storages: 'storages' }[tab];
      const alle = this._listeRefs({ art, filter: 'alle', sortierung: 'name' });
      const q = this._filter.q.toLowerCase(), st = this._filter.status;
      const ref = alle.filter((r) => {
        if (q && !(r.n.toLowerCase().includes(q) || String(r.id).includes(q))) return false;
        if (st === 'alle' || art === 'storages') return true;
        const x = this._ref(r.ref).x;
        return art === 'knoten' ? (st === 'laufend') === x.online : (st === 'laufend') === (x.status === 'running');
      });
      const werte = art === 'knoten' ? ['cpu', 'ram', 'disk', 'uptime', 'ip'] : art === 'storages' ? ['belegung', 'frei', 'typ', 'node'] : ['cpu', 'ram', 'disk', 'netz', 'uptime', 'id', 'node'];
      const chips = art === 'storages' ? '' : `<div class="filter">${[['alle', 'Alle'], ['laufend', art === 'knoten' ? 'Online' : 'Läuft'], ['aus', art === 'knoten' ? 'Offline' : 'Gestoppt']].map(([k, l]) => `<button class="fchip ${st === k ? 'act' : ''}" data-sfilter="${k}">${l}</button>`).join('')}</div>`;
      return `<div class="blk voll"><input class="such" placeholder="Suchen …" value="${esc(this._filter.q)}">${chips}
        ${ref.map((r) => this._zeile(r.ref, werte)).join('') || '<div class="hinw">Keine Einträge</div>'}</div>`;
    }
    _ov(id) {
      const c = this._config, d = this._d, cl = d.cluster;
      if (id === 'status') {
        const z = this._zaehler();
        return this._blk(id, 'Status', 'mdi:server-network', this._kvs([
          ['Art', cl.is_cluster ? 'Cluster' : 'Einzelner Host'],
          cl.is_cluster ? ['Name', esc(cl.name || '')] : null,
          cl.is_cluster ? ['Quorum', cl.quorate ? '<span class="badge ok">ok</span>' : '<span class="badge bad">fehlt</span>'] : null,
          ['Proxmox VE', esc(cl.pve_version || '–')],
          ['Knoten online', `${z.knoten.a} von ${z.knoten.b}`],
          ['Gäste laufend', `${z.laufend.a} von ${z.laufend.b}`],
        ]));
      }
      if (id === 'zaehler') {
        const z = this._zaehler();
        return this._blk(id, 'Zähler', 'mdi:counter', `<div class="zae">${['knoten', 'vms', 'container', 'storages', 'gestoppt'].map((k) => `<div class="c ${z[k].bad ? 'bad' : ''}" data-open="tab:${k === 'gestoppt' ? 'vms' : k}"><b>${k === 'gestoppt' ? z[k].a : `${z[k].a}/${z[k].b}`}</b><span>${PK_ZAEHLER[k]}</span></div>`).join('')}</div>`);
      }
      if (id === 'auslastung') {
        const s = this._summe();
        return this._blk(id, 'Gesamt-Auslastung', 'mdi:gauge', `<div class="gauge">
          ${this._gauge('CPU', s.cpu, fmtPct(s.cpu), '', 'cpu|*k', ampel(s.cpu, c.schwelle_cpu, 97))}
          ${this._gauge('RAM', s.ram, fmtPct(s.ram), `${fmtB(s.ramU)} / ${fmtB(s.ramT)}`, 'ram|*k', ampel(s.ram, c.schwelle_ram, 97))}
          ${this._gauge('Speicher', s.sp, fmtPct(s.sp), `${fmtB(s.spU)} / ${fmtB(s.spT)}`, 'belegung|*s', ampel(s.sp, c.schwelle_speicher, c.kritisch_speicher))}</div>`);
      }
      if (id === 'hinweise') {
        const h = this._hinweise();
        const rows = h.map((x) => `<div class="zeile tap" ${x.graph ? `data-graph="${esc(x.graph)}"` : `data-open="${esc(x.ziel)}"`}><span class="badge ${x.sev === 'info' ? '' : x.sev}"><ha-icon icon="${x.icon}" style="--mdc-icon-size:15px"></ha-icon></span><div class="n">${esc(x.text)}</div></div>`).join('');
        return this._blk(id, 'Hinweise', 'mdi:alert-circle-outline', rows || '<div class="hinw">Alles in Ordnung.</div>', { mini: h.length ? String(h.length) : '' });
      }
      if (id === 'knoten') {
        const rows = this._listeRefs({ art: 'knoten', sortierung: 'name' }).map((r) => this._zeile(r.ref, ['cpu', 'ram', 'disk', 'uptime'])).join('');
        return this._blk(id, 'Knoten', 'mdi:server', rows || '<div class="hinw">Keine Knoten</div>', { voll: true });
      }
      if (id === 'top') {
        const lauf = this._gaeste().filter((g) => g.status === 'running');
        const top = (key, w) => lauf.slice().sort((a, b) => (b[key] || 0) / (key === 'mem' ? b.maxmem || 1 : 1) - (a[key] || 0) / (key === 'mem' ? a.maxmem || 1 : 1)).slice(0, 5).map((g) => this._zeile(this._refVon(g), [w])).join('');
        return this._blk(id, 'Größte Verbraucher', 'mdi:chart-bar', `<div class="hinw">Nach CPU</div>${top('cpu', 'cpu') || '<div class="hinw">–</div>'}<div class="hinw">Nach RAM</div>${top('mem', 'ram') || '<div class="hinw">–</div>'}`, { voll: true });
      }
      return '';
    }

    /* ----- Einzelheiten laden (nur Administratoren, nur was angezeigt wird) ----- */
    _anfragen(r) {
      const c = this._config, N = r.node, req = [];
      const an = (view, id) => c['ansicht_' + view].some((s) => s.id === id && s.an);
      const add = (key, path, params) => req.push({ key, path, ...(params ? { params } : {}) });
      if (r.art === 'node') {
        add('status', `nodes/${N}/status`);
        if (an('knoten', 'graph') || an('knoten', 'leistung')) add('rrd', `nodes/${N}/rrddata`, { timeframe: this._tf });
        if (an('knoten', 'festplatten')) add('disks', `nodes/${N}/disks/list`);
        if (an('knoten', 'netzwerk')) add('net', `nodes/${N}/network`);
        if (an('knoten', 'dienste')) add('svc', `nodes/${N}/services`);
        if (an('knoten', 'updates')) add('apt', `nodes/${N}/apt/update`);
        if (an('knoten', 'abo')) add('sub', `nodes/${N}/subscription`);
        if (an('knoten', 'aufgaben')) add('tasks', `nodes/${N}/tasks`, { limit: 15 });
      } else if (r.art === 'qemu' || r.art === 'lxc') {
        const v = r.art === 'qemu' ? 'vm' : 'ct', base = `nodes/${N}/${r.art}/${r.vmid}`;
        add('status', `${base}/status/current`);
        add('config', `${base}/config`);
        if (an(v, 'graph')) add('rrd', `${base}/rrddata`, { timeframe: this._tf });
        if (an(v, 'snapshots')) add('snap', `${base}/snapshot`);
        if (an(v, 'aufgaben')) add('tasks', `nodes/${N}/tasks`, { vmid: r.vmid, limit: 15 });
        if (an(v, 'gast') && r.x.status === 'running') {
          if (r.art === 'qemu') {
            add('anet', `${base}/agent/network-get-interfaces`);
            add('aos', `${base}/agent/get-osinfo`);
            add('afs', `${base}/agent/get-fsinfo`);
          } else add('anet', `${base}/interfaces`);
        }
        if (an(v, 'backups')) {
          const sp = ((this._d && this._d.storages) || []).filter((s) => s.node === N && s.content.includes('backup') && s.status === 'available').slice(0, 4);
          sp.forEach((s) => add('bk:' + s.storage, `nodes/${N}/storage/${s.storage}/content`, { content: 'backup', vmid: r.vmid }));
        }
      } else if (r.art === 'storage') {
        const S = r.storage, base = `nodes/${N}/storage/${S}`;
        add('status', `${base}/status`);
        add('cfg', `storage/${S}`);
        if (an('storage', 'graph')) add('rrd', `${base}/rrddata`, { timeframe: this._tf });
        if (an('storage', 'inhalt')) add('content', `${base}/content`);
        if (an('storage', 'pool') && r.x.type === 'zfspool') add('zfs', `nodes/${N}/disks/zfs`);
      }
      return req;
    }
    _ladeAktuelle(neu = false, nur = null) {
      const a = this._aktuell();
      if (!a) return;
      if (a.typ === 'root') {
        if (a.tab === 'aufgaben') this._ladeDetail('cluster', null, [
          { key: 'tasks', path: 'cluster/tasks' }, { key: 'jobs', path: 'cluster/backup' }, { key: 'ohne', path: 'cluster/backup-info/not-backed-up' }, { key: 'ha', path: 'cluster/ha/status/current' },
        ], neu);
        return;
      }
      const r = this._ref(a.ref);
      if (r) this._ladeDetail(a.ref, r, this._anfragen(r), neu, nur);
    }
    async _ladeDetail(key, r, req, neu, nur) {
      if (!this._meta || !this._meta.admin) { this._det[key] = { nurAdmin: true }; this._renderBody(); return; }
      const alt = this._det[key];
      if (alt && alt.laden) return;
      if (alt && alt.ts && !neu && Date.now() - alt.ts < 8000 && !nur) return;
      if (nur) req = req.filter((q) => nur.includes(q.key));
      this._det[key] = { ...(alt || {}), laden: true, res: alt && alt.res };
      this._renderBody();
      let res = {};
      try {
        const msg = { type: 'hasos/proxmox_query', requests: req };
        if (this._config.entry_id) msg.entry_id = this._config.entry_id;
        res = await this._hass.callWS(msg);
      } catch (err) {
        res = Object.fromEntries(req.map((q) => [q.key, { ok: false, error: (err && err.message) || 'error' }]));
      }
      this._det[key] = { res: { ...((alt && alt.res) || {}), ...res }, ts: Date.now() };
      const a = this._aktuell();
      if (this._popup && a && (a.ref === key || (key === 'cluster' && a.typ === 'root'))) this._renderBody();
    }
    _dd(r, key) { const d = this._det[r.ref || 'cluster']; return d && d.res ? d.res[key] : undefined; }
    /* Daten oder Hinweis, warum es keine gibt */
    _mitDaten(r, key, fn, lade = 'Lade …') {
      const det = this._det[r.ref || 'cluster'];
      if (det && det.nurAdmin) return '<div class="hinw">Einzelheiten sehen nur Administratoren.</div>';
      const x = this._dd(r, key);
      if (!x) return `<div class="lade">${(det && det.laden) || !det ? lade : 'Keine Daten'}</div>`;
      if (!x.ok) return `<div class="hinw ${x.error === 'forbidden' ? '' : 'bad'}">${x.error === 'forbidden' ? 'Dem API-Token fehlt hierfür die Berechtigung.' : x.error === 'not_allowed' ? 'Nicht erlaubt.' : 'Nicht verfügbar (' + esc(x.error) + ')'}</div>`;
      return fn(x.data) || '<div class="hinw">Keine Einträge</div>';
    }

    /* ----- Einzel-Ansichten ----- */
    _itemInhalt(r) {
      const view = r.art === 'node' ? 'knoten' : r.art === 'storage' ? 'storage' : r.art === 'qemu' ? 'vm' : 'ct';
      const reihe = this._config['ansicht_' + view].filter((s) => s.an);
      return reihe.map((s) => {
        const f = this['_s_' + view + '_' + s.id] || this['_s_' + (view === 'ct' ? 'vm' : view) + '_' + s.id];
        return f ? f.call(this, r) : '';
      }).join('');
    }

    /* Knoten */
    _s_knoten_leistung(r) {
      const c = this._config, x = r.x;
      if (!x.online) return this._blk('leistung', 'Leistung', 'mdi:gauge', '<div class="hinw bad">Knoten ist offline.</div>');
      const cpu = (x.cpu || 0) * 100, ram = ratio(x.mem, x.maxmem), sw = ratio(x.swap_used, x.swap_total), rt = ratio(x.disk, x.maxdisk);
      const rows = [
        this._gauge('CPU', cpu, fmtPct(cpu, 1), x.cpus ? `${x.cpus} Threads` : '', 'cpu|' + r.ref, ampel(cpu, c.schwelle_cpu, 97)),
        this._gauge('RAM', ram, fmtPct(ram), `${fmtB(x.mem)} / ${fmtB(x.maxmem)}`, 'ram|' + r.ref, ampel(ram, c.schwelle_ram, 97)),
        x.swap_total ? this._gauge('Swap', sw, fmtPct(sw), `${fmtB(x.swap_used)} / ${fmtB(x.swap_total)}`, 'swap|' + r.ref, ampel(sw, 50, 90)) : '',
        rt != null ? this._gauge('Root', rt, fmtPct(rt), `${fmtB(x.disk)} / ${fmtB(x.maxdisk)}`, 'root|' + r.ref, ampel(rt, c.schwelle_speicher, c.kritisch_speicher)) : '',
        x.load ? `<div class="g-row tap" data-graph="load|${esc(r.ref)}"><span class="l">Last</span><span></span><span class="v">${x.load.map((v) => de(v, 2)).join(' · ')}<small>1 / 5 / 15 Min.</small></span></div>` : '',
        x.iowait != null ? `<div class="g-row tap" data-graph="io|${esc(r.ref)}"><span class="l">IO-Delay</span><span></span><span class="v">${fmtPct(x.iowait * 100, 1)}</span></div>` : '',
      ].join('');
      return this._blk('leistung', 'Leistung', 'mdi:gauge', `<div class="gauge">${rows}</div>`);
    }
    _s_knoten_hardware(r) {
      const x = r.x;
      const cpu = x.cpu_sockets ? `${x.cpu_sockets} × ${x.cpu_cores} Kerne${x.cpu_threads ? ` (${x.cpu_threads} Threads)` : ''}` : null;
      return this._blk('hardware', 'Hardware', 'mdi:chip', this._kvs([
        ['CPU', esc(x.cpu_model || '')], ['Sockel × Kerne', cpu], ['Takt', x.cpu_mhz ? de(x.cpu_mhz, 0) + ' MHz' : null],
        ['RAM', fmtB(x.maxmem)], ['Swap', x.swap_total ? fmtB(x.swap_total) : null], ['Systemplatte', x.maxdisk ? fmtB(x.maxdisk) : null],
        ['Start', x.boot_mode ? (x.boot_mode === 'efi' ? 'UEFI' : 'BIOS') + (x.secure_boot ? ' · Secure Boot' : '') : null],
        ['Kernel', esc(x.kernel || '')], ['Proxmox VE', esc(x.pve_version || '')], ['IP-Adresse', esc(x.ip || '')], ['Laufzeit', x.online ? fmtDur(x.uptime) : null],
      ]));
    }
    _s_knoten_gaeste(r) {
      const rows = this._gaeste().filter((g) => g.node === r.node).sort((a, b) => a.vmid - b.vmid).map((g) => this._zeile(this._refVon(g), ['cpu', 'ram', 'uptime'])).join('');
      return this._blk('gaeste', 'VMs und Container', 'mdi:monitor-multiple', rows || '<div class="hinw">Keine Gäste auf diesem Knoten.</div>', { voll: true });
    }
    _s_knoten_storages(r) {
      const rows = this._storages().filter((s) => s.nodes.includes(r.node)).map((s) => this._zeile(this._refStorage(s), ['belegung', 'frei', 'typ'])).join('');
      return this._blk('storages', 'Speicher', 'mdi:harddisk', rows || '<div class="hinw">Keine Speicher.</div>', { voll: true });
    }
    _s_knoten_festplatten(r) {
      return this._blk('festplatten', 'Festplatten', 'mdi:harddisk-plus', this._mitDaten(r, 'disks', (l) => (l || []).map((d) => {
        const ok = d.health === 'PASSED' || d.health === 'OK';
        const bad = d.health && d.health !== 'UNKNOWN' && !ok;
        return `<div class="zeile tap" data-smart="${esc(r.node + '|' + d.devpath)}"><span class="dot ${ok ? 'ok' : bad ? 'bad' : 'off'}"></span>
          <div class="n">${esc(d.devpath)} · ${esc((d.model || d.vendor || '').trim())}<small>${fmtB(d.size)} · ${esc(String(d.type || '').toUpperCase())}${d.used ? ' · ' + esc(d.used) : ''}${d.serial ? ' · ' + esc(d.serial) : ''}</small></div>
          <div class="r">${d.wearout != null && d.wearout !== 'N/A' ? `<span class="wt">Wearout ${esc(d.wearout)} %</span>` : ''}<span class="badge ${ok ? 'ok' : bad ? 'bad' : ''}">${esc(d.health || '?')}</span></div></div>`;
      }).join('') + '<div class="hinw">Antippen: S.M.A.R.T.-Werte</div>'), { voll: true });
    }
    _s_knoten_netzwerk(r) {
      return this._blk('netzwerk', 'Netzwerk', 'mdi:lan', this._mitDaten(r, 'net', (l) => (l || []).filter((n) => n.type !== 'unknown').sort((a, b) => String(a.iface).localeCompare(b.iface)).map((n) => `<div class="zeile"><span class="dot ${n.active ? 'ok' : 'off'}"></span>
          <div class="n">${esc(n.iface)} <span class="tag">${esc(n.type)}</span><small>${esc(n.cidr || n.address || '')}${n.gateway ? ' · GW ' + esc(n.gateway) : ''}${n.bridge_ports ? ' · Ports ' + esc(n.bridge_ports) : ''}${n.slaves ? ' · ' + esc(n.slaves) : ''}</small></div></div>`).join('')));
    }
    _s_knoten_dienste(r) {
      return this._blk('dienste', 'Dienste', 'mdi:cog-outline', this._mitDaten(r, 'svc', (l) => (l || []).sort((a, b) => a.name.localeCompare(b.name)).map((s) => `<div class="zeile"><span class="dot ${s.state === 'running' ? 'ok' : 'off'}"></span><div class="n">${esc(s.name)}<small>${esc(s.desc || '')}</small></div><div class="r"><span class="badge ${s.state === 'running' ? 'ok' : ''}">${esc(s.state)}</span></div></div>`).join('')));
    }
    _s_knoten_updates(r) {
      return this._blk('updates', 'Updates', 'mdi:update', this._mitDaten(r, 'apt', (l) => {
        l = l || [];
        if (!l.length) return '<div class="hinw">System ist aktuell.</div>';
        const n = 500;
        return `<div class="hinw"><span class="badge warn">${l.length} verfügbar</span></div>` + l.slice(0, n).map((p) => `<div class="zeile"><div class="n">${esc(p.Package)}<small>${esc(p.OldVersion || '')} → ${esc(p.Version || '')}</small></div></div>`).join('')
         ;
      }), { mini: '' });
    }
    _s_knoten_abo(r) {
      return this._blk('abo', 'Abonnement', 'mdi:license', this._mitDaten(r, 'sub', (s) => this._kvs([
        ['Status', `<span class="badge ${s.status === 'active' ? 'ok' : 'warn'}">${esc(s.status || '–')}</span>`], ['Stufe', esc(s.level || '')], ['Produkt', esc(s.productname || '')], ['Läuft bis', esc(s.nextduedate || '')],
      ])));
    }
    _s_knoten_aufgaben(r) { return this._blk('aufgaben', 'Aufgaben', 'mdi:clipboard-list-outline', this._aufgabenListe(r, 'tasks'), { voll: true }); }
    _s_knoten_graph(r) { return this._graphBlock(r, 'node'); }

    /* Aufgabenliste (Knoten, Gast, Cluster) */
    _aufgabenListe(r, key) {
      return this._mitDaten(r, key, (l) => (l || []).slice(0, 25).map((t) => {
        const lauf = !t.endtime, ok = t.status === 'OK', warn = /WARN/.test(t.status || '');
        return `<div class="zeile tap" data-log="${esc((t.node || r.node || '') + '|' + t.upid)}"><span class="dot ${lauf ? 'warn' : ok ? 'ok' : warn ? 'warn' : 'bad'}"></span>
          <div class="n">${esc(this._taskName(t))}<small>${fmtDate(t.starttime)} · ${esc(t.user || '')}${t.node ? ' · ' + esc(t.node) : ''}</small></div>
          <div class="r"><span class="badge ${lauf ? 'warn' : ok ? 'ok' : warn ? 'warn' : 'bad'}">${lauf ? 'läuft' : esc(String(t.status || '?').slice(0, 14))}</span></div></div>`;
      }).join('') + '<div class="hinw">Antippen: Protokoll</div>');
    }
    _taskName(t) {
      const m = { qmstart: 'VM starten', qmstop: 'VM stoppen', qmshutdown: 'VM herunterfahren', qmreboot: 'VM neu starten', qmreset: 'VM zurücksetzen', qmsuspend: 'VM pausieren', qmresume: 'VM fortsetzen', qmsnapshot: 'Snapshot (VM)', qmdelsnapshot: 'Snapshot löschen (VM)', qmrollback: 'Snapshot zurückrollen (VM)', qmclone: 'VM klonen', qmcreate: 'VM erstellen', qmigrate: 'VM migrieren', qmdestroy: 'VM löschen',
        vzstart: 'Container starten', vzstop: 'Container stoppen', vzshutdown: 'Container herunterfahren', vzreboot: 'Container neu starten', vzsnapshot: 'Snapshot (CT)', vzdelsnapshot: 'Snapshot löschen (CT)', vzcreate: 'Container erstellen', vzdestroy: 'Container löschen', vzmigrate: 'Container migrieren', vzdump: 'Backup', aptupdate: 'Paketlisten aktualisieren', imgcopy: 'Image kopieren', download: 'Download', srvreload: 'Dienst neu laden', startall: 'Alle starten', stopall: 'Alle stoppen', vncproxy: 'Konsole', vncshell: 'Shell', spiceproxy: 'SPICE-Konsole' };
      return (m[t.type] || t.type || 'Aufgabe') + (t.id ? ` ${t.id}` : '');
    }
    async _taskLog(wert) {
      const [node, upid] = wert.split(/\|(.+)/);
      this._frageZeigen({ titel: 'Protokoll', text: '<div class="lade">Lade …</div>', nur: true });
      let html;
      try {
        const msg = { type: 'hasos/proxmox_query', requests: [{ key: 'log', path: `nodes/${node}/tasks/${upid}/log`, params: { limit: 300 } }, { key: 'st', path: `nodes/${node}/tasks/${upid}/status` }] };
        if (this._config.entry_id) msg.entry_id = this._config.entry_id;
        const res = await this._hass.callWS(msg);
        const zeilen = res.log && res.log.ok ? res.log.data.map((l) => l.t).join('\n') : '';
        html = `<div class="log">${esc(zeilen || (res.log && res.log.error) || 'Kein Protokoll')}</div>`;
      } catch (err) { html = `<div class="hinw bad">${esc(err.message || 'Fehler')}</div>`; }
      if (this._cf) this._popup.root.querySelector('.cf-layer .cf-s').innerHTML = html;
    }
    async _smart(wert) {
      const [node, disk] = wert.split('|');
      this._frageZeigen({ titel: `S.M.A.R.T. ${disk}`, text: '<div class="lade">Lade …</div>', nur: true });
      let html;
      try {
        const msg = { type: 'hasos/proxmox_query', requests: [{ key: 's', path: `nodes/${node}/disks/smart`, params: { disk } }] };
        if (this._config.entry_id) msg.entry_id = this._config.entry_id;
        const res = (await this._hass.callWS(msg)).s;
        if (!res.ok) html = `<div class="hinw bad">${esc(res.error === 'forbidden' ? 'Berechtigung fehlt' : res.error)}</div>`;
        else {
          const d = res.data || {};
          const at = (d.attributes || []).filter((a) => /temp|wear|reallocated|pending|power_on|percent|media|spare|error|crc/i.test(a.name || ''));
          html = `<div class="kvs" style="text-align:left"><span class="k">Zustand</span><span class="v">${esc(d.health || '?')}</span>${d.type ? `<span class="k">Art</span><span class="v">${esc(d.type)}</span>` : ''}
            ${(at.length ? at : (d.attributes || []).slice(0, 12)).map((a) => `<span class="k">${esc(String(a.name || '').replace(/_/g, ' '))}</span><span class="v">${esc(String(a.raw ?? a.value ?? ''))}</span>`).join('')}</div>`;
          if (d.text && !(d.attributes || []).length) html += `<div class="log">${esc(d.text)}</div>`;
        }
      } catch (err) { html = `<div class="hinw bad">${esc(err.message || 'Fehler')}</div>`; }
      if (this._cf) this._popup.root.querySelector('.cf-layer .cf-s').innerHTML = html;
    }

    /* Graph-Abschnitt im Block: Metrik-Chips, Diagramm, Zeitraum */
    _graphBlock(r, typ) {
      const arten = PK_GRAPH_METRIKEN[typ];
      const m = this._gmetrik && arten.some((a) => a[0] === this._gmetrik) ? this._gmetrik : arten[0][0];
      const det = this._det[r.ref], rrd = this._dd(r, 'rrd');
      let inner;
      if (det && det.nurAdmin) inner = '<div class="hinw">Verläufe sehen nur Administratoren.</div>';
      else if (!rrd) inner = '<div class="lade">Lade …</div>';
      else if (!rrd.ok) inner = `<div class="hinw">${rrd.error === 'forbidden' ? 'Berechtigung fehlt.' : 'Kein Verlauf (' + esc(rrd.error) + ')'}</div>`;
      else {
        const o = pkReihenAus(typ === 'storage' ? 'storage' : typ, m, rrd.data, '');
        const ch = pkChart(o.reihen, { fmt: o.fmt, max: o.max, minTop: o.minTop, tf: this._tf, W: 720, H: 210, gid: 'g' + (this._gid = (this._gid || 0) + 1) });
        const sid = 's' + this._gid;
        this._scrubs = this._scrubs || {};
        if (ch.scrub) this._scrubs[sid] = ch.scrub;
        inner = `<div class="cw" data-sid="${sid}">${ch.svg}<div class="ctip"></div></div>
          <div class="leg">${o.reihen.map((s) => `<span style="--c:${s.color}">${esc(s.name)}</span>`).join('')}</div>`;
      }
      return this._blk('graph', 'Verlauf', 'mdi:chart-line', `${arten.length > 1 ? `<div class="metr">${arten.map(([k, l]) => `<button class="fchip ${k === m ? 'act' : ''}" data-gtab="${k}">${l}</button>`).join('')}</div>` : ''}${inner}
        <div class="rng-row">${PK_ZEITRAUM.map(([k, l]) => `<button class="rng ${k === this._tf ? 'act' : ''}" data-tf="${k}">${l}</button>`).join('')}</div>`, { voll: true });
    }

    /* Storage */
    _s_storage_belegung(r) {
      const x = r.x, c = this._config, p = ratio(x.used, x.total);
      if (x.total == null) return this._blk('belegung', 'Belegung', 'mdi:chart-donut', '<div class="hinw">Keine Größenangaben (Speicher nicht aktiv?).</div>');
      return this._blk('belegung', 'Belegung', 'mdi:chart-donut', `<div class="gauge">${this._gauge('Belegt', p, fmtPct(p, 1), `${fmtB(x.used)} von ${fmtB(x.total)}`, 'belegung|' + r.ref, ampel(p, c.schwelle_speicher, c.kritisch_speicher))}</div>
        ${this._kvs([['Frei', fmtB(x.total - (x.used || 0))], ['Belegt', fmtB(x.used)], ['Gesamt', fmtB(x.total)]])}`);
    }
    _s_storage_graph(r) { return this._graphBlock(r, 'storage'); }
    _s_storage_eigenschaften(r) {
      const x = r.x;
      return this._blk('eigenschaften', 'Eigenschaften', 'mdi:information-outline', this._kvs([
        ['Typ', esc(x.type || '')], ['Status', `<span class="badge ${x.status === 'available' ? 'ok' : 'bad'}">${x.status === 'available' ? 'verfügbar' : esc(x.status)}</span>`],
        ['Verfügbar auf', x.shared ? 'allen Knoten' : esc(x.node || '')], ['Inhalte', x.content.map((k) => `<span class="tag">${esc(this._inhaltName(k))}</span>`).join('')],
      ]) + this._mitDaten(r, 'cfg', (c) => {
        const ok = ['path', 'pool', 'server', 'export', 'datastore', 'username', 'vgname', 'thinpool', 'mountpoint', 'content-dirs', 'prune-backups', 'maxfiles', 'sparse', 'blocksize', 'portal', 'target', 'monhost', 'fingerprint'];
        const p = ok.filter((k) => c[k] != null).map((k) => [k, esc(String(c[k]))]);
        return p.length ? this._kvs(p) : '';
      }, ''));
    }
    _inhaltName(k) { return { images: 'VM-Images', rootdir: 'Container', vztmpl: 'Vorlagen', iso: 'ISOs', backup: 'Backups', snippets: 'Snippets', import: 'Import' }[k] || k; }
    _s_storage_pool(r) {
      if (r.x.type !== 'zfspool') return '';
      return this._blk('pool', 'ZFS-Pool', 'mdi:database', this._mitDaten(r, 'zfs', (l) => {
        const cfg = this._dd(r, 'cfg'), name = cfg && cfg.ok && cfg.data.pool ? String(cfg.data.pool).split('/')[0] : r.storage;
        const p = (l || []).find((z) => z.name === name);
        if (!p) return '<div class="hinw">Pool nicht gefunden.</div>';
        return this._kvs([['Pool', esc(p.name)], ['Zustand', `<span class="badge ${p.health === 'ONLINE' ? 'ok' : 'bad'}">${esc(p.health)}</span>`], ['Größe', fmtB(p.size)], ['Belegt', fmtB(p.alloc)], ['Frei', fmtB(p.free)], ['Fragmentierung', p.frag != null ? p.frag + ' %' : null], ['Dedup', p.dedup != null ? de(p.dedup, 2) : null]]);
      }));
    }
    _s_storage_inhalt(r) {
      return this._blk('inhalt', 'Inhalt', 'mdi:folder-outline', this._mitDaten(r, 'content', (l) => {
        l = (l || []).slice().sort((a, b) => (b.ctime || 0) - (a.ctime || 0));
        const arten = [...new Set(l.map((e) => e.content))];
        const f = this._cfilter && arten.includes(this._cfilter) ? this._cfilter : 'alle';
        const sicht = l.filter((e) => f === 'alle' || e.content === f);
        const n = 300;
        return `<div class="filter"><button class="fchip ${f === 'alle' ? 'act' : ''}" data-afilter="alle">Alle (${l.length})</button>${arten.map((k) => `<button class="fchip ${f === k ? 'act' : ''}" data-afilter="${k}">${this._inhaltName(k)} (${l.filter((e) => e.content === k).length})</button>`).join('')}</div>`
          + sicht.slice(0, n).map((e) => this._inhaltZeile(e)).join('');
      }), { voll: true, mini: '' });
    }
    _volName(v) {
      const t = String(v).split(':').slice(1).join(':');
      return /^backup\//.test(t) ? t.slice(7) : t.split('/').pop();
    }
    _inhaltZeile(e) {
      const v = e.verification && e.verification.state;
      return `<div class="zeile"><div class="n">${esc(this._volName(e.volid))}<small>${esc(this._inhaltName(e.content))}${e.vmid ? ' · ' + e.vmid : ''}${e.ctime ? ' · ' + fmtDate(e.ctime) : ''}${e.notes ? ' · ' + esc(e.notes) : ''}</small></div>
        <div class="r">${v ? `<span class="badge ${v === 'ok' ? 'ok' : 'warn'}">${esc(v)}</span>` : ''}${e.protected ? '<span class="badge">geschützt</span>' : ''}<span class="wt">${fmtB(e.size)}</span></div></div>`;
    }

    /* VM und Container */
    _s_vm_aktionen(r) {
      const c = this._config, x = r.x;
      if (!c.aktionen) return '';
      if (!this._meta || !this._meta.admin) return this._blk('aktionen', 'Aktionen', 'mdi:play-circle-outline', '<div class="hinw">Aktionen dürfen nur Administratoren auslösen.</div>');
      const b = (a, l, ic, k = '') => `<button class="abtn ${k}" data-akt="${a}" data-ref="${esc(r.ref)}"><ha-icon icon="${ic}"></ha-icon>${l}</button>`;
      const qemu = r.art === 'qemu', bt = [];
      if (x.status === 'running') {
        bt.push(b('shutdown', 'Herunterfahren', 'mdi:power'), b('reboot', 'Neustart', 'mdi:restart'));
        if (qemu) bt.push(b('suspend', 'Pausieren', 'mdi:pause'));
        bt.push(b('stop', 'Hart stoppen', 'mdi:stop', 'bad'));
        if (qemu) bt.push(b('reset', 'Reset', 'mdi:restore-alert', 'bad'));
      } else if (x.status === 'paused') bt.push(b('resume', 'Fortsetzen', 'mdi:play', 'ok'), b('stop', 'Hart stoppen', 'mdi:stop', 'bad'));
      else bt.push(b('start', 'Starten', 'mdi:play', 'ok'));
      bt.push(b('snapshot', 'Snapshot', 'mdi:camera-plus-outline'), b('backup', 'Backup jetzt', 'mdi:backup-restore'));
      return this._blk('aktionen', 'Aktionen', 'mdi:play-circle-outline', `<div class="aktion">${bt.join('')}</div>${x.lock ? `<div class="hinw">Gesperrt: ${esc(x.lock)}</div>` : ''}`, { voll: true });
    }
    _s_vm_leistung(r) {
      const c = this._config, x = r.x;
      if (x.status !== 'running') return this._blk('leistung', 'Leistung', 'mdi:gauge', `<div class="hinw">${x.status === 'stopped' ? 'Gestoppt.' : esc(x.status)}</div>${this._kvs([['Festplatte', x.maxdisk ? fmtB(x.maxdisk) : ''], ['RAM', x.maxmem ? fmtB(x.maxmem) : ''], ['vCPUs', x.cpus || '']])}`);
      const cpu = (x.cpu || 0) * 100, ram = ratio(x.mem, x.maxmem), dk = r.art === 'lxc' ? ratio(x.disk, x.maxdisk) : null;
      const rows = [
        this._gauge('CPU', cpu, fmtPct(cpu, 1), x.cpus ? `${x.cpus} vCPU` : '', 'cpu|' + r.ref, ampel(cpu, c.schwelle_cpu, 97)),
        this._gauge('RAM', ram, fmtPct(ram), `${fmtB(x.mem)} / ${fmtB(x.maxmem)}`, 'ram|' + r.ref, ampel(ram, c.schwelle_ram, 97)),
        dk != null ? this._gauge('Platte', dk, fmtPct(dk), `${fmtB(x.disk)} / ${fmtB(x.maxdisk)}`, 'beleg|' + r.ref, ampel(dk, c.schwelle_speicher, c.kritisch_speicher)) : '',
      ].join('');
      return this._blk('leistung', 'Leistung', 'mdi:gauge', `<div class="gauge">${rows}</div>` + this._kvs([
        ['Netzwerk ein (gesamt)', fmtB(x.netin), 'netz|' + r.ref], ['Netzwerk aus (gesamt)', fmtB(x.netout), 'netz|' + r.ref],
        ['Platte gelesen (gesamt)', fmtB(x.diskread), 'disk|' + r.ref], ['Platte geschrieben (gesamt)', fmtB(x.diskwrite), 'disk|' + r.ref],
        r.art === 'qemu' && x.maxdisk ? ['Platte (Größe)', fmtB(x.maxdisk)] : null,
      ]));
    }
    _s_vm_graph(r) { return this._graphBlock(r, r.art); }
    _s_vm_hardware(r) {
      return this._blk('hardware', r.art === 'lxc' ? 'Hardware und Konfiguration' : 'Hardware', 'mdi:chip', this._mitDaten(r, 'config', (cf) => {
        const rows = [];
        const sz = (v) => { const b = sizeBytes(v); return b ? fmtB(b) : v; };
        if (r.art === 'qemu') {
          rows.push(['Kerne × Sockel', `${cf.cores || 1} × ${cf.sockets || 1}${cf.vcpus ? ` (vCPUs ${cf.vcpus})` : ''}`], ['CPU-Typ', esc(cf.cpu ? kv(cf.cpu)._0 || cf.cpu : 'kvm64')],
            ['RAM', cf.memory ? fmtB(cf.memory * 1048576) + (cf.balloon != null ? ` (Ballon ${cf.balloon ? fmtB(cf.balloon * 1048576) : 'aus'})` : '') : ''],
            ['BIOS', cf.bios === 'ovmf' ? 'UEFI (OVMF)' : 'SeaBIOS'], ['Maschine', esc(cf.machine || 'i440fx')], ['Betriebssystem', esc(cf.ostype || '')], ['Controller', esc(cf.scsihw || '')], ['Grafik', esc(cf.vga || '')],
            ['Boot', esc(cf.boot || '')], ['Autostart', cf.onboot ? 'ja' : 'nein'], ['Guest-Agent', agentAn(cf) ? 'an' : 'aus'], ['Schutz', cf.protection ? 'ja' : null]);
          Object.keys(cf).filter((k) => /^(scsi|virtio|sata|ide|nvme|efidisk|tpmstate)\d+$/.test(k)).sort().forEach((k) => {
            const d = kv(cf[k]), cd = d.media === 'cdrom';
            rows.push([k, esc(cd ? `CD/DVD ${d._0 === 'none' ? '(leer)' : d._0}` : `${d._0}${d.size ? ' · ' + sz(d.size) : ''}${d.ssd ? ' · SSD' : ''}${d.iothread ? ' · IO-Thread' : ''}`)]);
          });
          Object.keys(cf).filter((k) => /^net\d+$/.test(k)).sort().forEach((k) => {
            const d = kv(cf[k]), m = ['virtio', 'e1000', 'e1000e', 'rtl8139', 'vmxnet3'].find((t) => d[t]);
            rows.push([k, esc(`${m || ''} ${m ? d[m] : ''} · ${d.bridge || ''}${d.tag ? ' · VLAN ' + d.tag : ''}${d.firewall === '1' ? ' · Firewall' : ''}`)]);
          });
          Object.keys(cf).filter((k) => /^(hostpci|usb|serial)\d+$/.test(k)).sort().forEach((k) => rows.push([k, esc(String(cf[k]))]));
          if (Object.keys(cf).some((k) => /^(ciuser|ipconfig\d+|cicustom|citype)$/.test(k)) || /cloudinit/.test(JSON.stringify(cf))) {
            rows.push(['Cloud-Init', 'ja']);
            Object.keys(cf).filter((k) => /^ipconfig\d+$/.test(k)).forEach((k) => rows.push([k, esc(cf[k])]));
            if (cf.ciuser) rows.push(['Cloud-Init-Benutzer', esc(cf.ciuser)]);
          }
        } else {
          rows.push(['Kerne', cf.cores || 'alle'], ['CPU-Limit', cf.cpulimit && cf.cpulimit !== '0' ? cf.cpulimit : null], ['RAM', cf.memory ? fmtB(cf.memory * 1048576) : ''], ['Swap', cf.swap != null ? fmtB(cf.swap * 1048576) : ''],
            ['Hostname', esc(cf.hostname || '')], ['Betriebssystem', esc(cf.ostype || '')], ['Architektur', esc(cf.arch || '')], ['Rechte', cf.unprivileged ? 'unprivilegiert' : 'privilegiert'], ['Features', esc(cf.features || '')],
            ['Autostart', cf.onboot ? 'ja' : 'nein'], ['Schutz', cf.protection ? 'ja' : null], ['DNS', esc([cf.nameserver, cf.searchdomain].filter(Boolean).join(' · '))]);
          if (cf.rootfs) { const d = kv(cf.rootfs); rows.push(['Root-Laufwerk', esc(`${d._0}${d.size ? ' · ' + sz(d.size) : ''}`)]); }
          Object.keys(cf).filter((k) => /^mp\d+$/.test(k)).sort().forEach((k) => { const d = kv(cf[k]); rows.push([k, esc(`${d._0} → ${d.mp || ''}${d.size ? ' · ' + sz(d.size) : ''}`)]); });
          Object.keys(cf).filter((k) => /^net\d+$/.test(k)).sort().forEach((k) => { const d = kv(cf[k]); rows.push([k, esc(`${d.name || ''} · ${d.ip || ''}${d.gw ? ' → ' + d.gw : ''} · ${d.bridge || ''}${d.tag ? ' · VLAN ' + d.tag : ''} · ${d.hwaddr || ''}`)]); });
        }
        return this._kvs(rows.map(([k, v]) => [k, v === undefined || v === null ? '' : String(v)]));
      }), { voll: false });
    }
    _s_vm_gast(r) {
      const x = r.x;
      if (x.status !== 'running') return this._blk('gast', r.art === 'lxc' ? 'Netzwerk' : 'Gast', 'mdi:ip-network-outline', '<div class="hinw">Nur bei laufendem Gast verfügbar.</div>');
      const cfg = this._dd(r, 'config');
      const agentIst = r.art === 'lxc' || (cfg && cfg.ok && agentAn(cfg.data));
      let ips = this._mitDaten(r, 'anet', (d) => {
        const l = r.art === 'qemu' ? ((d && d.result) || []) : (d || []);
        const rows = l.filter((n) => n.name !== 'lo').map((n) => {
          const a = r.art === 'qemu' ? (n['ip-addresses'] || []).map((i) => `${i['ip-address']}${i.prefix != null ? '/' + i.prefix : ''}`) : [n.inet, n.inet6].filter(Boolean);
          const mac = n['hardware-address'] || n.hwaddr || '';
          return `<div class="zeile"><div class="n">${esc(n.name)}<small>${esc(mac)}</small></div><div class="r"><span class="wt">${a.map((i) => esc(i)).join('<br>') || '–'}</span></div></div>`;
        }).join('');
        return rows || '<div class="hinw">Keine Schnittstellen gemeldet.</div>';
      });
      if (r.art === 'qemu' && !agentIst) ips = '<div class="hinw">Der Guest-Agent ist in den VM-Optionen nicht eingeschaltet, daher gibt es keine IP-Adressen.</div>';
      let extra = '';
      if (r.art === 'qemu' && agentIst) {
        const os = this._dd(r, 'aos'), fs = this._dd(r, 'afs');
        if (os && os.ok && os.data && os.data.result) { const o = os.data.result; extra += this._kvs([['System', esc(o['pretty-name'] || o.name || '')], ['Kernel', esc(o['kernel-release'] || '')], ['Architektur', esc(o.machine || '')]]); }
        if (fs && fs.ok && fs.data && fs.data.result) {
          const l = fs.data.result.filter((f) => f['total-bytes']);
          extra += l.map((f) => { const p = ratio(f['used-bytes'], f['total-bytes']); return `<div class="fsz" style="margin-top:10px">${this._gauge(esc(f.mountpoint || f.name), p, fmtPct(p), `${fmtB(f['used-bytes'])} / ${fmtB(f['total-bytes'])}`, '', ampel(p, this._config.schwelle_speicher, this._config.kritisch_speicher))}</div>`; }).join('');
        }
      }
      return this._blk('gast', r.art === 'lxc' ? 'Netzwerk' : 'Gast', 'mdi:ip-network-outline', ips + extra);
    }
    _s_vm_snapshots(r) {
      return this._blk('snapshots', 'Snapshots', 'mdi:camera-outline', this._mitDaten(r, 'snap', (l) => (l || []).filter((s) => s.name !== 'current').sort((a, b) => (b.snaptime || 0) - (a.snaptime || 0)).map((s) => `<div class="zeile"><div class="n">${esc(s.name)}<small>${s.snaptime ? fmtDate(s.snaptime) : ''}${s.description ? ' · ' + esc(s.description) : ''}</small></div><div class="r">${s.vmstate ? '<span class="badge">mit RAM</span>' : ''}</div></div>`).join('') || '<div class="hinw">Keine Snapshots.</div>'));
    }
    _s_vm_backups(r) {
      const det = this._det[r.ref];
      let inner;
      if (det && det.nurAdmin) inner = '<div class="hinw">Einzelheiten sehen nur Administratoren.</div>';
      else if (!det || !det.res) inner = '<div class="lade">Lade …</div>';
      else {
        const keys = Object.keys(det.res).filter((k) => k.startsWith('bk:'));
        if (!keys.length) inner = '<div class="hinw">Auf diesem Knoten gibt es keinen Speicher für Backups.</div>';
        else {
          const l = keys.flatMap((k) => (det.res[k].ok ? det.res[k].data.map((e) => ({ ...e, _s: k.slice(3) })) : []))  .filter((e, i, arr) => arr.findIndex((x) => x.volid === e.volid) === i).sort((a, b) => (b.ctime || 0) - (a.ctime || 0));
          const fehler = keys.filter((k) => !det.res[k].ok).length;
          const n = 300;
          inner = l.slice(0, n).map((e) => this._inhaltZeile(e)).join('') || `<div class="hinw">${fehler ? 'Backups nicht lesbar (Berechtigung?).' : 'Keine Backups.'}</div>`;
          inner += l.length ? `<div class="hinw">Letztes Backup: ${fmtDate(l[0].ctime)} · ${l.length} insgesamt</div>` : '';
        }
      }
      return this._blk('backups', 'Backups', 'mdi:backup-restore', inner);
    }
    _s_vm_aufgaben(r) { return this._blk('aufgaben', 'Aufgaben', 'mdi:clipboard-list-outline', this._aufgabenListe(r, 'tasks'), { voll: true }); }
    _s_vm_notizen(r) {
      const x = r.x;
      return this._blk('notizen', 'Notizen', 'mdi:note-text-outline', this._mitDaten(r, 'config', (cf) => {
        const tags = (x.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
        return `${tags ? `<div>${tags}</div>` : ''}${cf.description ? `<div class="notiz">${esc(cf.description)}</div>` : '<div class="hinw">Keine Notiz hinterlegt.</div>'}${x.ha || x.pool || x.lock ? this._kvs([['HA-Status', esc(x.ha || '')], ['Pool', esc(x.pool || '')], ['Sperre', esc(x.lock || '')]]) : ''}`;
      }, ''));
    }

    /* Reiter „Aufgaben“ (Cluster) */
    _tabAufgaben() {
      const C = { ref: 'cluster' };
      const jobs = this._mitDaten(C, 'jobs', (l) => (l || []).map((j) => `<div class="zeile"><span class="dot ${j.enabled === 0 ? 'off' : 'ok'}"></span><div class="n">${esc(j.comment || j.id || 'Backup-Auftrag')}<small>${esc(j.schedule || '')} · ${esc(j.storage || '')} · ${esc(j.mode || '')} · ${j.all ? 'alle Gäste' : esc(j.vmid || '')}</small></div><div class="r"><span class="wt">${j['next-run'] ? 'nächster: ' + fmtDate(j['next-run']) : ''}</span></div></div>`).join('') || '<div class="hinw">Keine Backup-Aufträge.</div>');
      const ohne = this._mitDaten(C, 'ohne', (l) => (l && l.length ? l.map((g) => `<div class="zeile tap" data-open="${g.type === 'lxc' ? 'c' : 'q'}:${g.vmid}"><span class="dot warn"></span><div class="n">${esc(g.name || g.vmid)}<small>${g.type === 'lxc' ? 'CT' : 'VM'} ${g.vmid}</small></div></div>`).join('') : '<div class="hinw">Alle Gäste sind in einem Backup-Auftrag.</div>'));
      return this._blk('cl-tasks', 'Letzte Aufgaben im Cluster', 'mdi:clipboard-list-outline', this._aufgabenListe(C, 'tasks'), { voll: true })
        + this._blk('cl-jobs', 'Backup-Aufträge', 'mdi:calendar-clock', jobs)
        + this._blk('cl-ohne', 'Gäste ohne Backup-Auftrag', 'mdi:backup-restore', ohne);
    }

    /* ----- Graph-Pop-up (alles Antippbare öffnet es) ----- */
    _openGraph(spec) {
      if (!this._popup) { this._openPopup('tab:uebersicht'); this._nurGraph = true; this._popup.root.querySelector('.backdrop').style.display = 'none'; }
      const [metrik, rs] = spec.split('|');
      let refs = String(rs || '').split(',').flatMap((x) => (x === '*k' ? this._knoten().filter((n) => n.online).map((n) => 'k:' + n.node) : x === '*s' ? this._storages().filter((s) => s.total != null).map((s) => 's:' + s.key) : [x]));
      refs = refs.filter((x) => this._ref(x)).slice(0, 10);
      if (!refs.length) return;
      this._gtf = this._gtf || this._config.zeitraum || 'hour';
      this._gd = { metrik, refs, res: null };
      this._graphLaden();
    }
    _closeGraph() {
      this._gd = null;
      if (!this._popup) return;
      this._popup.root.querySelector('.dt-layer').innerHTML = '';
      if (this._nurGraph) this._closePopup();
    }
    async _graphLaden() {
      const g = this._gd;
      if (!g) return;
      g.res = null;
      this._graphRender();
      if (!this._meta || !this._meta.admin) { g.res = 'admin'; this._graphRender(); return; }
      const req = g.refs.map((ref) => {
        const r = this._ref(ref), p = r.art === 'node' ? `nodes/${r.node}/rrddata` : r.art === 'storage' ? `nodes/${r.node}/storage/${r.storage}/rrddata` : `nodes/${r.node}/${r.art}/${r.vmid}/rrddata`;
        return { key: ref, path: p, params: { timeframe: this._gtf } };
      });
      let res;
      try {
        const msg = { type: 'hasos/proxmox_query', requests: req };
        if (this._config.entry_id) msg.entry_id = this._config.entry_id;
        res = await this._hass.callWS(msg);
      } catch (err) { res = {}; }
      if (this._gd !== g) return;
      g.res = res;
      this._graphRender();
    }
    _graphRender() {
      const g = this._gd;
      if (!g || !this._popup) return;
      const layer = this._popup.root.querySelector('.dt-layer');
      const single = g.refs.length === 1, r0 = this._ref(g.refs[0]);
      const typ0 = r0.art === 'storage' ? 'storage' : r0.art;
      const m0 = pkMetrik(typ0, g.metrik);
      let body;
      if (g.res === null) body = '<div class="g-empty">Lade …</div>';
      else if (g.res === 'admin') body = '<div class="g-empty">Verläufe sehen nur Administratoren.</div>';
      else {
        const serien = [];
        let fmt = m0.fmt, max = 0, minTop = m0.minTop;
        g.refs.forEach((ref, i) => {
          const x = g.res[ref], r = this._ref(ref);
          if (!x || !x.ok || !r) return;
          const o = pkReihenAus(r.art === 'storage' ? 'storage' : r.art, g.metrik, x.data, single ? '' : this._name(ref), i);
          if (single) { serien.push(...o.reihen); max = o.max; fmt = o.fmt; return; }
          if (o.max) { o.reihen.forEach((s) => { s.pts = s.pts.map((p) => ({ t: p.t, v: p.v == null ? null : p.v / o.max * 100 })); }); fmt = 'pct'; max = 100; }
          serien.push(o.reihen[0]);
        });
        if (!serien.length) body = '<div class="g-empty">Keine Verlaufsdaten (Berechtigung des Tokens prüfen)</div>';
        else {
          const ch = pkChart(serien, { fmt, max, minTop, tf: this._gtf, W: 640, H: 240, gid: 'gd', keineFlaeche: !single });
          this._scrubs = this._scrubs || {};
          this._scrubs.gd = ch.scrub;
          const letzt = single && serien[0] ? [...serien[0].pts].reverse().find((p) => p.v != null) : null;
          body = `<div class="cw" data-sid="gd">${ch.svg}<div class="ctip"></div></div>
            <div class="leg">${serien.map((s) => `<span style="--c:${s.color}">${esc(s.name)}</span>`).join('')}</div>
            ${letzt ? `<div class="hinw">Aktuell: <b>${(FMT[fmt] || FMT.num)(letzt.v)}</b></div>` : ''}`;
        }
      }
      const arten = single ? PK_GRAPH_METRIKEN[typ0] : [];
      const titel = single ? `${this._name(g.refs[0])} · ${m0.titel}` : `${m0.titel} aller ${r0.art === 'storage' ? 'Speicher' : 'Knoten'}`;
      layer.innerHTML = `<div class="dt-back"><div class="dt">
        <div class="dt-head"><div class="h-ic"><ha-icon icon="mdi:chart-line"></ha-icon></div><div style="flex:1;min-width:0"><div class="dt-name">${esc(titel)}</div>
          <div class="dt-sub">${PK_ZEITRAUM.find((z) => z[0] === this._gtf)[1]} · Antippen oder Streichen zeigt Werte</div></div>
          <button class="hbtn sq dt-close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="dt-box">${arten.length > 1 ? `<div class="metr">${arten.map(([k, l]) => `<button class="fchip ${k === g.metrik || (typ0 === 'storage') ? 'act' : ''}" data-gmetrik="${k}">${l}</button>`).join('')}</div>` : ''}${body}
          <div class="rng-row">${PK_ZEITRAUM.map(([k, l]) => `<button class="rng ${k === this._gtf ? 'act' : ''}" data-gtf="${k}">${l}</button>`).join('')}</div></div>
        ${single ? `<button class="dt-link" data-glink="${esc(g.refs[0])}">Alle Einzelheiten öffnen</button>` : ''}
      </div></div>`;
      const cw = layer.querySelector('.cw[data-sid]');
      if (cw && this._scrubs.gd) pkScrub(cw, this._scrubs.gd);
    }

    /* ----- Rückfragen und Formulare ----- */
    _frageZeigen(o) {
      if (!this._popup) return Promise.resolve(null);
      return new Promise((res) => {
        this._cf = { res, felder: o.felder || [] };
        const f = (o.felder || []).map((x) => `<label>${esc(x.label)}${x.opts ? `<select data-f="${x.id}">${x.opts.map(([v, l]) => `<option value="${esc(v)}" ${v === x.wert ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : `<input data-f="${x.id}" value="${esc(x.wert || '')}" maxlength="${x.max || 100}">`}</label>`).join('');
        this._popup.root.querySelector('.cf-layer').innerHTML = `<div class="cf-back"><div class="cf">
          ${o.nur ? '' : `<div class="cf-ic"><ha-icon icon="${o.icon || 'mdi:alert-outline'}"></ha-icon></div>`}<div class="cf-t">${esc(o.titel || '')}</div>
          <div class="cf-s">${o.text || ''}</div>${f ? `<div class="cf-f">${f}</div>` : ''}
          <div class="cf-b">${o.nur ? '<button class="cf-no">Schließen</button>' : `<button class="cf-no">Abbrechen</button><button class="cf-yes ${o.ok ? 'ok' : ''}">${esc(o.ja || 'OK')}</button>`}</div></div></div>`;
      });
    }
    _frageZu(ja) {
      if (!this._cf) return;
      const { res, felder } = this._cf;
      const layer = this._popup.root.querySelector('.cf-layer');
      const werte = {};
      if (ja) felder.forEach((x) => { const e = layer.querySelector(`[data-f="${x.id}"]`); werte[x.id] = e ? e.value : ''; });
      this._cf = null;
      layer.innerHTML = '';
      res(ja ? werte : null);
    }
    _toast(text, bad = false) {
      if (!this._popup) return;
      const dlg = this._popup.root.querySelector('.dlg');
      const t = document.createElement('div');
      t.className = 'toast' + (bad ? ' bad' : '');
      t.textContent = text;
      dlg.appendChild(t);
      setTimeout(() => t.remove(), 4500);
    }
    async _aktionKlick(akt, ref) {
      const r = this._ref(ref);
      if (!r || !this._config.aktionen) return;
      const name = this._name(ref), kind = r.art;
      const texte = { stop: ['Hart stoppen?', `<b>${esc(name)}</b> wird sofort ausgeschaltet, als würde man den Stecker ziehen. Nicht gespeicherte Daten gehen verloren.`, 'Stoppen'], shutdown: ['Herunterfahren?', `<b>${esc(name)}</b> wird sauber heruntergefahren.`, 'Herunterfahren'], reboot: ['Neu starten?', `<b>${esc(name)}</b> wird neu gestartet.`, 'Neustart'], reset: ['Zurücksetzen?', `<b>${esc(name)}</b> wird hart zurückgesetzt (wie die Reset-Taste).`, 'Reset'], suspend: ['Pausieren?', `<b>${esc(name)}</b> wird pausiert.`, 'Pausieren'] };
      const payload = { kind, node: r.node, vmid: r.vmid, action: akt };
      if (texte[akt]) { if (!(await this._frageZeigen({ titel: texte[akt][0], text: texte[akt][1], ja: texte[akt][2] }))) return; }
      else if (akt === 'snapshot') {
        const p = (n) => String(n).padStart(2, '0'), d = new Date();
        const v = await this._frageZeigen({ titel: 'Snapshot erstellen', icon: 'mdi:camera-plus-outline', ok: true, ja: 'Erstellen', text: `Von <b>${esc(name)}</b>. Der Name beginnt mit einem Buchstaben, erlaubt sind Buchstaben, Zahlen, - und _.`,
          felder: [{ id: 'snapname', label: 'Name', wert: `hasos-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`, max: 40 }, { id: 'description', label: 'Beschreibung (optional)', wert: '', max: 200 }] });
        if (!v) return;
        payload.snapname = v.snapname.trim();
        if (v.description.trim()) payload.description = v.description.trim();
      } else if (akt === 'backup') {
        const sp = ((this._d && this._d.storages) || []).filter((s) => s.node === r.node && s.content.includes('backup') && s.status === 'available');
        if (!sp.length) { this._toast('Auf diesem Knoten gibt es keinen Speicher für Backups.', true); return; }
        const v = await this._frageZeigen({ titel: 'Backup jetzt starten', icon: 'mdi:backup-restore', ok: true, ja: 'Starten', text: `Sichert <b>${esc(name)}</b> sofort.`,
          felder: [{ id: 'storage', label: 'Ziel-Speicher', wert: sp[0].storage, opts: sp.map((s) => [s.storage, s.storage]) }, { id: 'mode', label: 'Modus', wert: 'snapshot', opts: [['snapshot', 'Snapshot (im Betrieb)'], ['suspend', 'Anhalten'], ['stop', 'Stoppen']] }] });
        if (!v) return;
        payload.storage = v.storage; payload.mode = v.mode;
      }
      try {
        const msg = { type: 'hasos/proxmox_action', ...payload };
        if (this._config.entry_id) msg.entry_id = this._config.entry_id;
        await this._hass.callWS(msg);
        this._toast('Gesendet. Proxmox führt es jetzt aus.');
        [2500, 7000].forEach((ms) => setTimeout(() => { if (this._popup) { this._laden(true); this._ladeAktuelle(true); } }, ms));
      } catch (err) { this._toast(`Fehlgeschlagen: ${(err && err.message) || 'unbekannt'}`, true); }
    }
    _konsole(ref) {
      const r = this._ref(ref), base = this._meta && this._meta.web_url;
      if (!r || !base) return;
      const e = encodeURIComponent;
      const q = r.art === 'node' ? `?console=shell&xtermjs=1&node=${e(r.node)}`
        : r.art === 'qemu' ? `?console=kvm&novnc=1&vmid=${r.vmid}&vmname=${e(r.x.name)}&node=${e(r.node)}&resize=off&cmd=`
          : `?console=lxc&xtermjs=1&vmid=${r.vmid}&vmname=${e(r.x.name)}&node=${e(r.node)}&cmd=`;
      window.open(`${base}/${q}`, '_blank', 'noopener');
    }
  }

  /* ---------- Editor ---------- */
  /* Nur Abweichungen vom Standard in die YAML-Konfiguration schreiben */
  const pkMin = (cfg) => {
    const std = pkNorm({});
    const out = {};
    Object.keys(cfg).forEach((k) => {
      const v = cfg[k];
      if (k === 'type') { out[k] = v; return; }
      if (k === 'kachel' || k === 'reiter' || k.startsWith('ansicht_')) { if (JSON.stringify(v) !== JSON.stringify(std[k])) out[k] = v; return; }
      if (v === '' || v === undefined || v === null) return;
      if (std[k] !== undefined && JSON.stringify(std[k]) === JSON.stringify(v)) return;
      out[k] = v;
    });
    return out;
  };
  const PK_FARBEN_OPT = {
    akzentName: 'Creme',
    akzentHilfe: 'Färbt den gewählten Reiter, den Zeitraum und Filter im Pop-up. Blöcke sind die Kästen im Pop-up.',
  };
  const PK_FARB_KEYS = ['--pk-popbg', '--pk-blockbg', '--pk-akzent', '--pk-akzent-text'];
  const pkFarben = (el, c) => {
    const v = {};
    const p = hfPopup(c);
    if (p.farbe || p.bild) v['--pk-popbg'] = p.farbe || p.bild;
    const b = hfBlock(c);
    if (b) v['--pk-blockbg'] = b;
    const a = hfAkzent(c);
    if (a) { v['--pk-akzent'] = a.farbe; v['--pk-akzent-text'] = a.text; }
    PK_FARB_KEYS.forEach((k) => (v[k] ? el.style.setProperty(k, v[k]) : el.style.removeProperty(k)));
  };

  const EDITOR_CSS = `
    :host { display:block; }
    .wrap { display:flex; flex-direction:column; gap:14px; }
    details.ab { border:1px solid var(--divider-color,#444); border-radius:12px; padding:0 12px; }
    details.ab > summary { cursor:pointer; padding:12px 0; font-weight:700; font-size:15px; list-style:none; display:flex; align-items:center; gap:8px; }
    details.ab > summary::-webkit-details-marker { display:none; }
    details.ab > summary::after { content:'▾'; margin-left:auto; opacity:.6; }
    details.ab[open] > summary::after { content:'▴'; }
    details.ab .in { padding:0 0 12px; display:flex; flex-direction:column; gap:10px; }
    .hinweis { font-size:12.5px; color:var(--secondary-text-color); line-height:1.4; margin:0; }
    label.f { display:flex; flex-direction:column; gap:4px; font-size:12.5px; color:var(--secondary-text-color); }
    label.f input, label.f select { height:40px; border-radius:8px; border:1px solid var(--divider-color,#555); background:var(--card-background-color,#1c1c1c); color:var(--primary-text-color); padding:0 10px; font-size:14px; font-family:inherit; }
    label.cb { display:flex; align-items:center; gap:8px; font-size:14px; color:var(--primary-text-color); cursor:pointer; }
    label.cb input { width:18px; height:18px; }
    .reihe { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; }
    .blk { border:1px solid var(--divider-color,#444); border-radius:10px; margin-bottom:6px; }
    .blk.zieht { opacity:.4; }
    .blk.ziel { border-color:var(--primary-color); }
    .blk-kopf { display:flex; align-items:center; gap:4px; padding:6px 8px; }
    .blk-name { flex:1; min-width:0; font-weight:600; font-size:14px; cursor:pointer; }
    .blk-name small { display:block; font-weight:400; font-size:11.5px; color:var(--secondary-text-color); }
    .griff { cursor:grab; opacity:.6; display:flex; }
    .blk-inhalt { padding:4px 12px 12px; display:flex; flex-direction:column; gap:10px; }
    button.ib { background:none; border:none; cursor:pointer; color:var(--secondary-text-color); padding:4px; border-radius:50%; display:flex; }
    button.ib:hover { background:rgba(127,127,127,0.15); }
    button.ib:disabled { opacity:.3; cursor:default; }
    button.ib.rot { color:var(--error-color,#db4437); }
    button.knopf { padding:10px; border-radius:10px; border:1px dashed var(--divider-color,#555); background:none; color:var(--primary-color); cursor:pointer; font-size:14px; font-weight:600; }
    .neu { display:flex; gap:8px; }
    .neu select { flex:1; height:40px; border-radius:8px; border:1px solid var(--divider-color,#555); background:var(--card-background-color,#1c1c1c); color:var(--primary-text-color); padding:0 10px; }
    .infos { display:flex; flex-wrap:wrap; gap:6px 16px; }
    .zl { display:flex; align-items:center; gap:4px; padding:2px 0; }
    .zl label.cb { flex:1; }
    h4 { margin:8px 0 2px; font-size:13px; color:var(--secondary-text-color); font-weight:600; }
  `;

  class ProxmoxKarteEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._auf = new Set();
      this._offen = new Set(['allgemein']);
    }
    setConfig(c) {
      const neu = pkNorm(c);
      if (this._config && this._eigen && JSON.stringify(pkMin(neu)) === this._eigen) { this._config = neu; return; }
      this._config = neu;
      this._render();
    }
    set hass(h) {
      const erst = !this._hass;
      this._hass = h;
      if (erst) this._eintraegeLaden();
      if (this._farben) this._farben.hass = h;
    }
    async _eintraegeLaden() {
      try {
        const r = await this._hass.callWS({ type: 'hasos/proxmox_overview' });
        this._eintraege = r.entries || [];
        if (this._eintraege.length > 1 && this._config) this._render();
      } catch (e) { /* ohne Integration: kein Auswahlfeld */ }
    }
    _senden() {
      const out = pkMin(this._config);
      this._eigen = JSON.stringify(out);
      fire(this, 'config-changed', { config: out });
    }
    _get(p) { return p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), this._config); }
    _set(p, v) {
      const k = p.split('.');
      let o = this._config;
      for (let i = 0; i < k.length - 1; i++) o = o[k[i]];
      const last = k[k.length - 1];
      if (v === '' || v === null || v === undefined) { if (Array.isArray(o)) o[last] = ''; else delete o[last]; } else o[last] = v;
    }
    _txt(p, l, typ = 'text', ph = '') {
      const v = this._get(p);
      return `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === 'zahl' ? 'number' : 'text'}" ${typ === 'zahl' ? 'step="any"' : ''} value="${esc(v ?? '')}" placeholder="${esc(ph)}"></label>`;
    }
    _wahl(p, l, opts) {
      const v = String(this._get(p) ?? opts[0][0]);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="text">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    }
    _cb(p, l, std = false) {
      const v = this._get(p);
      return `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${(v === undefined ? std : v) ? 'checked' : ''}>${l}</label>`;
    }
    _ib(akt, icon, p, i, extra = '', dis = false) { return `<button class="ib ${extra}" data-akt="${akt}" data-p="${p}" data-i="${i}" ${dis ? 'disabled' : ''}><ha-icon icon="${icon}"></ha-icon></button>`; }
    _haken(p, alle, std = []) {
      const an = Array.isArray(this._get(p)) ? this._get(p) : std;
      return `<div class="infos">${Object.keys(alle).map((k) => `<label class="cb"><input type="checkbox" data-haken="${p}" data-k="${k}" ${an.includes(k) ? 'checked' : ''}>${esc(alle[k])}</label>`).join('')}</div>`;
    }
    _ab(id, titel, inhalt) {
      return `<details class="ab" data-ab="${id}" ${this._offen.has(id) ? 'open' : ''}><summary>${titel}</summary><div class="in">${inhalt}</div></details>`;
    }
    /* Liste mit Haken und Pfeilen: Reiter und Abschnitte der Ansichten */
    _reihenListe(p, bekannt) {
      const l = this._get(p) || [];
      return l.map((e, i) => {
        const d = bekannt.find((x) => x[0] === e.id);
        return `<div class="zl">${this._cb(`${p}.${i}.an`, esc(d ? d[1] : e.id))}${this._ib('lHoch', 'mdi:arrow-up', p, i, '', i === 0)}${this._ib('lRunter', 'mdi:arrow-down', p, i, '', i === l.length - 1)}</div>`;
      }).join('');
    }
    _blockFelder(b, i) {
      const p = `kachel.${i}`;
      let h = this._txt(`${p}.titel`, 'Titel über dem Block (optional)');
      if (b.typ === 'zaehler') h += this._haken(`${p}.werte`, PK_ZAEHLER);
      if (b.typ === 'auslastung') h += this._haken(`${p}.werte`, { cpu: 'CPU', ram: 'RAM', speicher: 'Speicher' });
      if (b.typ === 'liste') {
        const w = PK_WERTE[wertArt(b.art)];
        h += `<div class="reihe">${this._wahl(`${p}.art`, 'Zeigt', Object.entries(PK_LISTEN_ART))}${this._wahl(`${p}.filter`, 'Filter', [['alle', 'Alle'], ['laufend', 'Nur laufende / online'], ['gestoppt', 'Nur gestoppte / offline']])}
          ${this._wahl(`${p}.sortierung`, 'Sortierung', [['name', 'Name'], ['cpu', 'CPU (höchste zuerst)'], ['ram', 'RAM (höchste zuerst)'], ['id', 'ID']])}${this._txt(`${p}.max`, 'Höchstens (Zeilen)', 'zahl')}</div>
          ${this._txt(`${p}.auswahl`, 'Nur diese (Namen oder IDs, mit Komma)', 'text', 'z. B. homeassistant, 101, nas')}<h4>Werte pro Zeile (antippbar mit Graph)</h4>${this._haken(`${p}.werte`, w, PK_WERTE_STD[wertArt(b.art)])}`;
      }
      if (b.typ === 'hinweise') h += `<div class="reihe">${this._txt(`${p}.max`, 'Höchstens', 'zahl')}</div>${this._cb(`${p}.leer`, 'Auch zeigen, wenn alles in Ordnung ist', true)}${this._cb(`${p}.info`, 'Auch Hinweise ohne Warnung (z. B. gesperrte Gäste)', false)}`;
      return h;
    }
    _render() {
      if (!this._config) return;
      const c = this._config, sr = this.shadowRoot;
      const eintraege = (this._eintraege || []).length > 1 ? this._wahl('entry_id', 'Proxmox-Zugang', [['', 'Erster'], ...this._eintraege.map((e) => [e.entry_id, e.title])]) : '';
      const kachel = c.kachel.map((b, i) => {
        const offen = this._auf.has(i), p = `kachel.${i}`;
        return `<div class="blk" data-blk="${i}"><div class="blk-kopf" draggable="true" data-zieh="${i}">
          <span class="griff" title="Ziehen zum Verschieben"><ha-icon icon="mdi:drag"></ha-icon></span>
          ${this._cb(`${p}.an`, '', true)}
          <span class="blk-name" data-akt="auf" data-i="${i}">${esc(b.titel || PK_BLOCK_TYPEN[b.typ])}<small>${esc(PK_BLOCK_TYPEN[b.typ])}${b.typ === 'liste' ? ' · ' + esc(PK_LISTEN_ART[b.art] || '') : ''}</small></span>
          ${this._ib('bHoch', 'mdi:arrow-up', '', i, '', i === 0)}${this._ib('bRunter', 'mdi:arrow-down', '', i, '', i === c.kachel.length - 1)}${this._ib('bKopie', 'mdi:content-copy', '', i)}${this._ib('bWeg', 'mdi:delete-outline', '', i, 'rot')}
        </div>${offen ? `<div class="blk-inhalt">${this._blockFelder(b, i)}</div>` : ''}</div>`;
      }).join('');
      const ansichten = Object.keys(PK_ANSICHTEN).map((k) => this._ab('a_' + k, PK_ANSICHTEN[k][0], this._reihenListe('ansicht_' + k, PK_ANSICHTEN[k][1]))).join('');
      sr.innerHTML = `<style>${EDITOR_CSS}</style><div class="wrap">
        ${this._ab('allgemein', 'Allgemein', `${eintraege}<div class="reihe">${this._txt('name', 'Name')}${this._txt('icon', 'Symbol', 'text', 'mdi:server')}</div>
          ${this._cb('aktionen', 'Aktionen erlauben (Start, Stopp, Neustart, Snapshot, Backup – nur für Administratoren)', false)}
          <p class="hinweis">Aus: Die Karte kann nur lesen. An: im Pop-up jeder VM und jedes Containers erscheinen die Knöpfe. Das API-Token braucht dafür die Rolle PVEVMAdmin (Backups zusätzlich PVEDatastoreUser).</p>
          ${this._cb('konsole', 'Knopf „Konsole“ zeigen (öffnet die Proxmox-Konsole im neuen Fenster)', true)}
          <div class="reihe">${this._wahl('zeitraum', 'Zeitraum der Graphen', PK_ZEITRAUM)}${this._txt('aktualisieren', 'Aktualisieren alle (Sekunden)', 'zahl')}${this._txt('listen_max', 'Listen kürzen auf (0 = nie)', 'zahl')}</div>`)}
        ${this._ab('filter', 'Filter und Grenzwerte', `<p class="hinweis">Namen oder IDs mit Komma trennen. Ausgeblendetes erscheint nirgends in der Karte.</p>
          ${this._txt('verstecke_knoten', 'Knoten ausblenden')}${this._txt('verstecke_gaeste', 'VMs und Container ausblenden (Name oder ID)')}${this._txt('verstecke_storages', 'Speicher ausblenden')}
          ${this._cb('vorlagen_zeigen', 'Vorlagen (Templates) zeigen', false)}
          <h4>Ab wann wird es orange oder rot (in %)</h4>
          <div class="reihe">${this._txt('schwelle_cpu', 'CPU orange ab', 'zahl')}${this._txt('schwelle_ram', 'RAM orange ab', 'zahl')}${this._txt('schwelle_speicher', 'Speicher orange ab', 'zahl')}${this._txt('kritisch_speicher', 'Speicher rot ab', 'zahl')}</div>`)}
        ${this._ab('kachel', 'Titel-Kachel: was angezeigt wird', `<p class="hinweis">Jeder Block kann ein- oder ausgeschaltet, verschoben (Ziehen oder Pfeile), kopiert und eingestellt werden. Alles, was die Kachel zeigt, ist antippbar: Werte öffnen den Graph, Zeilen die Einzelheiten.</p>${kachel}
          <div class="neu"><select id="neuTyp">${Object.entries(PK_BLOCK_TYPEN).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select><button class="knopf" data-akt="bNeu">Block hinzufügen</button></div>`)}
        ${this._ab('reiter', 'Pop-up: Reiter', `<p class="hinweis">Welche Reiter das große Pop-up hat und in welcher Reihenfolge.</p>${this._reihenListe('reiter', PK_REITER)}`)}
        <h4>Pop-up: Abschnitte je Ansicht</h4><p class="hinweis" style="margin-top:-6px">Für jede Ansicht bestimmst du, welche Abschnitte erscheinen und in welcher Reihenfolge. Es werden nur die Daten abgefragt, die du anzeigst.</p>
        ${ansichten}
        <div id="farben"></div>
      </div>`;
      this._binden();
    }
    _binden() {
      const sr = this.shadowRoot;
      const lesen = (el) => (el.dataset.typ === 'bool' ? el.checked : el.dataset.typ === 'zahl' ? (el.value === '' ? '' : parseFloat(String(el.value).replace(',', '.'))) : el.value);
      sr.querySelectorAll('input[data-p], select[data-p]').forEach((el) => {
        if (el.tagName === 'INPUT' && el.type !== 'checkbox') {
          ['keydown', 'keyup', 'keypress'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
          el.addEventListener('input', () => { this._set(el.dataset.p, lesen(el)); clearTimeout(this._tipp); this._tipp = setTimeout(() => this._senden(), 350); });
          el.addEventListener('change', () => { clearTimeout(this._tipp); this._set(el.dataset.p, lesen(el)); this._senden(); });
          return;
        }
        el.addEventListener('change', () => {
          this._set(el.dataset.p, lesen(el));
          this._senden();
          if (/\.(art)$/.test(el.dataset.p)) this._werteZurueck(el.dataset.p);
          this._render();
        });
      });
      sr.querySelectorAll('input[data-haken]').forEach((el) => el.addEventListener('change', () => {
        const p = el.dataset.haken, k = el.dataset.k;
        const alle = [...sr.querySelectorAll(`input[data-haken="${p}"]`)].filter((x) => x.checked).map((x) => x.dataset.k);
        this._set(p, alle);
        this._senden();
      }));
      sr.querySelectorAll('details[data-ab]').forEach((d) => d.addEventListener('toggle', () => { d.open ? this._offen.add(d.dataset.ab) : this._offen.delete(d.dataset.ab); }));
      sr.querySelectorAll('[data-akt]').forEach((el) => el.addEventListener('click', () => this._aktion(el)));
      this._ziehen();
      const ziel = sr.getElementById('farben');
      if (ziel) {
        if (!this._farben) {
          this._farben = document.createElement('hasos-farben-editor');
          this._farben.addEventListener('farben-changed', (e) => { this._config = hfUebernehmen(this._config, e.detail.werte, PK_FARBEN_OPT); this._senden(); });
        }
        this._farben.optionen = PK_FARBEN_OPT;
        if (this._hass) this._farben.hass = this._hass;
        this._farben.config = this._config;
        ziel.appendChild(this._farben);
      }
    }
    /* Beim Wechsel der Listenart passen die Werte nicht mehr */
    _werteZurueck(p) {
      const i = p.split('.')[1], b = this._config.kachel[i];
      b.werte = PK_WERTE_STD[wertArt(b.art)].slice();
      this._senden();
    }
    _ziehen() {
      const sr = this.shadowRoot;
      sr.querySelectorAll('[data-zieh]').forEach((k) => {
        k.addEventListener('dragstart', (e) => { this._zieht = +k.dataset.zieh; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(this._zieht)); } catch (x) { /* egal */ } k.closest('.blk').classList.add('zieht'); });
        k.addEventListener('dragend', () => { this._zieht = null; sr.querySelectorAll('.blk').forEach((b) => b.classList.remove('zieht', 'ziel')); });
      });
      sr.querySelectorAll('.blk').forEach((b) => {
        b.addEventListener('dragover', (e) => { if (this._zieht == null) return; e.preventDefault(); sr.querySelectorAll('.blk.ziel').forEach((x) => x !== b && x.classList.remove('ziel')); b.classList.add('ziel'); });
        b.addEventListener('drop', (e) => {
          e.preventDefault();
          const von = this._zieht, nach = +b.dataset.blk;
          this._zieht = null;
          if (von == null || von === nach) return this._render();
          const l = this._config.kachel;
          const [x] = l.splice(von, 1);
          l.splice(nach, 0, x);
          this._auf = new Set();
          this._senden();
          this._render();
        });
      });
    }
    _aktion(el) {
      const a = el.dataset.akt, i = +el.dataset.i, p = el.dataset.p;
      const tausch = (arr, x, y) => { if (!arr || y < 0 || y >= arr.length) return false; [arr[x], arr[y]] = [arr[y], arr[x]]; return true; };
      const l = this._config.kachel;
      if (a === 'auf') { this._auf.has(i) ? this._auf.delete(i) : this._auf.add(i); return this._render(); }
      if (a === 'lHoch' || a === 'lRunter') { if (!tausch(this._get(p), i, a === 'lHoch' ? i - 1 : i + 1)) return; }
      else if (a === 'bHoch' || a === 'bRunter') {
        const z = a === 'bHoch' ? i - 1 : i + 1;
        if (!tausch(l, i, z)) return;
        const ai = this._auf.has(i), az = this._auf.has(z);
        this._auf.delete(i); this._auf.delete(z);
        if (ai) this._auf.add(z);
        if (az) this._auf.add(i);
      } else if (a === 'bKopie') { l.splice(i + 1, 0, JSON.parse(JSON.stringify(l[i]))); this._auf = new Set(); }
      else if (a === 'bWeg') { l.splice(i, 1); this._auf = new Set(); }
      else if (a === 'bNeu') { const typ = this.shadowRoot.getElementById('neuTyp').value; l.push(pkBlockStd(typ)); this._auf = new Set([l.length - 1]); }
      this._senden();
      this._render();
    }
  }

  /* ---------- Registrierung ---------- */
  hfEinbetten(ProxmoxKarte, { open: (k) => k._openPopup('tab:uebersicht'), sperre: [[ProxmoxKarte.prototype, '_closePopup', (p) => p]], zu: (k) => k._closePopup(), css: HF_EINB_CSS.backdrop + '\n.dlg{height:auto!important}' });
  if (!customElements.get('proxmox-karte')) customElements.define('proxmox-karte', ProxmoxKarte);
  if (!customElements.get('proxmox-karte-editor')) customElements.define('proxmox-karte-editor', ProxmoxKarteEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.find((c) => c.type === 'proxmox-karte')) {
    window.customCards.push({
      type: 'proxmox-karte',
      name: 'Proxmox-Karte',
      description: 'Proxmox VE: Cluster oder Host, VMs, Container und Speicher mit Pop-ups, Graphen und Aktionen',
      preview: true,
    });
  }

  console.info(`%c PROXMOX-KARTE %c v${VERSION} `, 'background:#e8b04a;color:#222;font-weight:700', 'background:#333;color:#fff');
})();
