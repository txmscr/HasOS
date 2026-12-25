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

const EFK_VERSION = "2.16.5";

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
    const allg = this._section("Allgemein");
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
    root.appendChild(hfBox(null, this._farben));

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
    s.style.cssText = hfBox(null).style.cssText;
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

customElements.define("energie-fluss-diagramm", EnergieFlussDiagramm);
customElements.define("energie-fluss-popup", EnergieFlussPopup);
customElements.define("energie-graph-popup", EnergieGraphPopup);
hpAktivieren(EnergieFlussKarte);
hfEinbetten(EnergieFlussKarte, { open: (k) => k._open(), sperre: [[EnergieFlussPopup.prototype, 'close', (p) => p.card]], zu: (k) => k._popup && k._popup.close(), css: HF_EINB_CSS.element });
customElements.define("energie-fluss-karte", EnergieFlussKarte);
customElements.define("energie-fluss-karte-editor", EnergieFlussKarteEditor);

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
