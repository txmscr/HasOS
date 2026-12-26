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
  const VERSION = '1.16.0';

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

  /* ---------- Backup (Veeam): Hilfsfunktionen ---------- */
  const BK = {
    success: { l: 'Erfolgreich', k: 'OK', c: '#6dbf94', i: 'mdi:check-circle' },
    warning: { l: 'Mit Warnungen', k: 'Warnung', c: '#e0a92e', i: 'mdi:alert' },
    error: { l: 'Fehlgeschlagen', k: 'Fehler', c: '#e06c6c', i: 'mdi:close-circle' },
    running: { l: 'Läuft gerade', k: 'läuft', c: '#6aa8e8', i: 'mdi:progress-clock' },
    aborted: { l: 'Unterbrochen', k: 'unterbrochen', c: '#e06c6c', i: 'mdi:close-circle' },
    stale: { l: 'Veraltet', k: 'veraltet', c: '#e0a92e', i: 'mdi:clock-alert-outline' },
    unknown: { l: 'Unbekannt', k: '?', c: '#9a9a9a', i: 'mdi:help-circle' },
  };
  const BK_ENTRY = {
    success: { c: '#6dbf94', i: 'mdi:check-circle-outline' },
    warning: { c: '#e0a92e', i: 'mdi:alert-outline' },
    error: { c: '#e06c6c', i: 'mdi:close-circle-outline' },
    info: { c: '#8d8d8d', i: 'mdi:information-outline' },
  };
  const bkSt = (k) => BK[k] || BK.unknown;
  const fmtB = (b) => {
    if (b == null || isNaN(b)) return '–';
    const u = [['TB', 1e12, 2], ['GB', 1e9, 1], ['MB', 1e6, 0], ['KB', 1e3, 0]].find((x) => b >= x[1]);
    return u ? (b / u[1]).toLocaleString('de-DE', { maximumFractionDigits: u[2] }) + ' ' + u[0] : Math.round(b) + ' B';
  };
  const bkZeit = (iso) => {
    if (!iso) return '–';
    const d = new Date(iso);
    if (isNaN(d)) return '–';
    const jahr = d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {};
    return d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', ...jahr, hour: '2-digit', minute: '2-digit' });
  };
  const bkRel = (iso) => {
    const d = iso ? new Date(iso).getTime() : NaN;
    if (isNaN(d)) return '';
    const m = Math.floor((Date.now() - d) / 60000);
    if (m < 1) return 'gerade eben';
    if (m < 60) return `vor ${m} Min.`;
    if (m < 1440) return `vor ${Math.floor(m / 60)} Std.`;
    const t = Math.floor(m / 1440);
    return `vor ${t} ${t === 1 ? 'Tag' : 'Tagen'}`;
  };
  const bkDauer = (sek) => {
    if (sek == null) return '';
    const h = Math.floor(sek / 3600), m = Math.floor((sek % 3600) / 60), r = sek % 60;
    return h ? `${h} Std. ${m} Min.` : m ? `${m} Min. ${r} Sek.` : `${r} Sek.`;
  };
  // Dauer wie in der Veeam-Konsole: 00:38 oder 02:39:53
  const bkUhr = (sek) => (sek ? [Math.floor(sek / 3600) || null, Math.floor((sek % 3600) / 60), sek % 60].filter((x) => x !== null).map((x) => String(x).padStart(2, '0')).join(':') : '');
  const bkZeilen = (o) => (o.entries || []).map((z) => {
    const E = BK_ENTRY[z.s] || BK_ENTRY.info;
    return `<div class="bk-row" style="--bk:${E.c}"><ha-icon icon="${E.i}"></ha-icon><div class="bk-sel">${esc(z.t)}${z.time ? `<div class="bk-s">${bkZeit(z.time).slice(-5)} Uhr</div>` : ''}</div><span class="bk-dur">${bkUhr(z.duration)}</span></div>`;
  }).join('');
  const bkSumme = (j) => {
    if (j.summary && (j.summary.files || j.summary.folders || j.summary.size)) {
      return `${j.summary.files.toLocaleString('de-DE')} Dateien, ${j.summary.folders.toLocaleString('de-DE')} Ordner · ${esc(j.summary.text)}`;
    }
    if (j.summary) return 'Nichts gesichert (0 B)';
    return j.bytes ? fmtB(j.bytes) : '–';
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
        <line class="cur" x1="0" y1="${T}" x2="0" y2="${T + ih}" style="display:none"/>
        <circle class="curd" r="4.5" cx="0" cy="0" style="display:none"/>
      </svg>`;
    const scrub = { vals, N, W, H, L, iw, start, end, top, T, ih, hours };
    return { svg, min, max, scrub };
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
    .topr { display:flex; align-items:center; justify-content:flex-end; gap:8px; min-width:0; flex:1; }
    .total { display:flex; align-items:center; gap:4px; font-size:13px; font-weight:600; color:#d6d6d6; flex:0 0 auto; }
    .bkp { display:flex; align-items:center; gap:5px; min-width:0; border:none; border-radius:14px; padding:5px 9px;
      font:inherit; font-size:12px; font-weight:600; cursor:pointer; color:var(--bk,#9a9a9a);
      background:color-mix(in srgb, var(--bk,#9a9a9a) 15%, transparent); }
    .bkp span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
    .bkp ha-icon { --mdc-icon-size:15px; flex:0 0 auto; }
    .bkp[hidden] { display:none; }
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
    .cw { position:relative; touch-action:pan-y; }
    .cw .chart { cursor:crosshair; }
    .cur { stroke:rgba(255,255,255,0.45); stroke-width:1; stroke-dasharray:3 3; pointer-events:none; }
    .curd { fill:#fff; stroke:var(--sk-akzent, #efeae2); stroke-width:2.5; pointer-events:none; }
    .ctip { position:absolute; top:0; transform:translate(-50%,-110%); background:#1d1d1f; color:#fff; font-size:12px; font-weight:700;
      padding:5px 9px; border-radius:10px; white-space:nowrap; pointer-events:none; display:none; z-index:2;
      border:1px solid rgba(255,255,255,0.14); box-shadow:0 4px 14px rgba(0,0,0,0.5); }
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
    .hbtn.bkb { color:var(--bk,#9a9a9a); background:color-mix(in srgb, var(--bk,#9a9a9a) 16%, transparent); }
    .bkd { width:8px; height:8px; border-radius:50%; background:var(--bk,#9a9a9a); flex:0 0 auto; }
    .dt.bk { width:min(860px,96vw); color:#fff; }
    @media (max-width:560px) {
      .hbtn.bkb, .hbtn.lgt { font-size:0; gap:5px; padding:0 11px; }
      .hbtn.bkb .bkd { width:8px; height:8px; }
    }
    .bk-x { width:40px; height:40px; border-radius:50%; border:none; cursor:pointer; flex:0 0 auto;
      background:rgba(255,255,255,0.1); color:#e0e0e0; display:flex; align-items:center; justify-content:center; }
    .bk-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:10px; margin-bottom:14px; }
    .bk-box { background:var(--sk-blockbg, #232325); border-radius:18px; padding:12px 14px; border:1px solid rgba(255,255,255,0.05); min-width:0; }
    .bk-k { font-size:12px; color:#9a9a9a; margin-bottom:4px; }
    .bk-v { font-size:18px; font-weight:700; }
    .bk-st { display:flex; align-items:center; gap:6px; color:var(--bk,#e6e6e6); font-size:16px; }
    .bk-st ha-icon { --mdc-icon-size:22px; }
    .bk-s { font-size:12px; color:#9a9a9a; margin-top:3px; overflow-wrap:anywhere; }
    .bk-bar { height:7px; border-radius:4px; background:rgba(255,255,255,0.1); margin:8px 0 2px; overflow:hidden; }
    .bk-bar i { display:block; height:100%; border-radius:4px; }
    .bk-fl { display:flex; flex-wrap:wrap; gap:6px; margin:4px 0 12px; }
    .bk-f { border:none; border-radius:16px; padding:7px 12px; cursor:pointer; font:inherit; font-size:13px; font-weight:600;
      background:rgba(255,255,255,0.08); color:#e6e6e6; }
    .bk-f b { opacity:.7; font-weight:600; }
    .bk-f.act { background:var(--sk-akzent, #efeae2); color:var(--sk-akzent-text, #222); }
    .bk-job { background:var(--sk-blockbg, #232325); border-radius:20px; padding:14px; margin-bottom:12px;
      border:1px solid color-mix(in srgb, var(--bk,#888) 35%, transparent); }
    .bk-jh { display:flex; align-items:center; gap:10px; }
    .bk-jh > ha-icon { --mdc-icon-size:26px; color:var(--bk,#9a9a9a); flex:0 0 auto; }
    .bk-jt { flex:1; min-width:0; }
    .bk-jn { font-size:16px; font-weight:700; overflow-wrap:anywhere; }
    .bk-badge { font-size:12px; font-weight:700; border-radius:12px; padding:4px 10px; color:var(--bk,#9a9a9a);
      background:color-mix(in srgb, var(--bk,#9a9a9a) 16%, transparent); white-space:nowrap; }
    .bk-facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:8px; margin-top:10px; }
    .bk-facts div { font-size:12px; color:#9a9a9a; display:flex; flex-direction:column; gap:2px; }
    .bk-facts b { font-size:13.5px; color:#e6e6e6; font-weight:600; }
    .bk-h { font-size:12px; font-weight:700; color:#bdbdbd; margin:14px 0 6px; text-transform:uppercase; letter-spacing:.04em; }
    .bk-list { display:flex; flex-direction:column; gap:4px; }
    .bk-row { display:flex; gap:8px; align-items:flex-start; font-size:13px; line-height:1.35; padding:4px 0; }
    .bk-row > ha-icon { --mdc-icon-size:18px; color:var(--bk,#8d8d8d); flex:0 0 auto; margin-top:1px; }
    .bk-row > div { min-width:0; overflow-wrap:anywhere; }
    .bk-m { font-size:12px; color:var(--bk,#9a9a9a); }
    .bk-row > span.bk-dur { margin-left:auto; flex:0 0 auto; font-size:12px; color:#9a9a9a; }
    .bk-hist { display:flex; flex-wrap:wrap; gap:6px; }
    .bk-hist span { display:flex; align-items:center; gap:5px; font-size:12px; color:#cfcfcf; border-radius:10px; padding:3px 8px;
      background:rgba(255,255,255,0.06); }
    .bk-hist i { width:8px; height:8px; border-radius:50%; background:var(--bk,#888); }
    .bk-t { cursor:pointer; -webkit-tap-highlight-color:transparent; }
    .bk-box.bk-t:hover, .bk-jh.bk-t:hover { filter:brightness(1.12); }
    .bk-row.bk-t:hover, .bk-list > .bk-t:hover, .bk-hist .bk-t:hover { background:rgba(255,255,255,0.06); border-radius:10px; }
    .bk-list > .bk-t { border-radius:10px; }
    .bk-hist span.bk-t:hover { background:rgba(255,255,255,0.14); }
    .bk-back.bk2-back { z-index:10001; }
    .dt.bk.bk-d { width:min(560px,96vw); }
    .bk-layer.still .dt-back, .bk-layer.still .dt, .bk2-layer.still .dt-back, .bk2-layer.still .dt { animation:none; }
    .bk2-x { width:40px; height:40px; border-radius:50%; border:none; cursor:pointer; flex:0 0 auto;
      background:rgba(255,255,255,0.1); color:#e0e0e0; display:flex; align-items:center; justify-content:center; }
    .bk-kv { display:flex; justify-content:space-between; gap:12px; font-size:13px; padding:5px 0; border-bottom:1px solid rgba(255,255,255,0.05); }
    .bk-kv span { color:#9a9a9a; }
    .bk-kv b { font-weight:600; text-align:right; overflow-wrap:anywhere; }
    .bk-d .bk-box + .bk-box { margin-top:10px; }
    .bk-sel { font-size:14px; line-height:1.45; user-select:text; overflow-wrap:anywhere; }
    .bk-recv { display:inline-flex; align-items:center; gap:5px; margin-top:6px; font-size:12px; color:#cfcfcf;
      background:rgba(255,255,255,0.08); border-radius:10px; padding:3px 9px; max-width:100%; }
    .bk-recv ha-icon { --mdc-icon-size:15px; flex:0 0 auto; }
    .bk-recv b { font-weight:700; color:#fff; }
    .bk-foot { text-align:center; margin:6px 0 2px; }
    .bk-empty { text-align:center; color:#9a9a9a; font-size:14px; line-height:1.5; padding:26px 8px; }
    .bk-empty ha-icon { --mdc-icon-size:44px; display:block; margin:0 auto 10px; color:#6f6f6f; }
    .bk-su, .bk-copy { display:block; margin:10px auto 0; border:none; border-radius:16px; padding:8px 14px; cursor:pointer;
      font:inherit; font-size:13px; font-weight:600; background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .bk-setup { background:var(--sk-blockbg, #232325); border-radius:16px; padding:12px; margin-top:10px; text-align:center; }
    .bk-url { font-family:ui-monospace,Menlo,Consolas,monospace; font-size:12px; color:#e6e6e6; margin-top:8px; overflow-wrap:anywhere; user-select:all; }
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
      this._bkLaden(true);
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
      this._bkLaden();
      if (!old || this._changed(old, h)) {
        this._renderTile();
        if (this._popup) {
          this._renderPopup();
          this._renderDetail();
          this._renderBackup();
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
            <div class="topr">
              <button class="bkp" hidden><ha-icon></ha-icon><span></span></button>
              <div class="total"><ha-icon icon="mdi:flash"></ha-icon><span></span></div>
            </div>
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
      this.shadowRoot.querySelector('.bkp').addEventListener('click', (e) => {
        e.stopPropagation();
        this._openPopup();
        this._openBackup();
      });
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
      this._renderBkPill(r.querySelector('.bkp'));
      r.querySelector('.name').textContent = c.name;
      const sub = r.querySelector('.sub');
      sub.textContent = on > 0 ? `${on} von ${count} an` : 'Alle aus';
      sub.classList.toggle('on', on > 0);

      const weg = c.server.filter((s) => s.switch && isUnavail(this._st(s.switch)));
      hfAlarm(r.querySelector('ha-card'), weg.length ? 'warn' : '');
      let hinweis = sub.parentElement.querySelector('hd-mehr');
      if (!hinweis) { sub.insertAdjacentHTML('afterend', '<hd-mehr class="warn" style="display:none"></hd-mehr>'); hinweis = sub.nextElementSibling; }
      hinweis.textContent = `⚠ ${weg.length} nicht erreichbar`;
      hinweis.toggleAttribute('hidden', !weg.length);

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
        <div class="bk-layer"></div>
        <div class="bk2-layer"></div>
        <div class="cf-layer"></div>`;
      document.body.appendChild(host);
      this._popup = { host, root };

      root.addEventListener('click', (e) => this._popupClick(e));
      this._onKey = (e) => {
        if (e.key !== 'Escape') return;
        if (this._pending != null) this._closeConfirm();
        else if (this._bkOpen && this._bkOpen.d) this._closeBkDetail();
        else if (this._bkOpen) this._closeBackup();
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
      this._bkOpen = null;
    }

    _popupClick(e) {
      const path = e.composedPath();
      const target = path[0];
      const find = (cls) => path.find((n) => n.classList && n.classList.contains(cls));

      // Backup-Pop-up
      if (this._bkOpen) {
        if (this._bkOpen.d) {
          if (find('bk2-x') || (target.classList && target.classList.contains('bk2-back'))) { this._closeBkDetail(); return; }
          const t2 = find('bk-t');
          if (t2) { this._openBkDetail(t2.dataset); return; }
          if (find('bk-d')) return;
        }
        const tt = find('bk-t');
        if (tt) { this._openBkDetail(tt.dataset); return; }
        if (find('bk-x') || (target.classList && target.classList.contains('bk-back'))) { this._closeBackup(); return; }
        const fl = find('bk-f');
        if (fl) { this._bkOpen.f = fl.dataset.f; this._renderBackup(); return; }
        if (find('bk-su')) { this._bkOpen.setup = !this._bkOpen.setup; this._renderBackup(); return; }
        const cp = find('bk-copy');
        if (cp) {
          const fertig = () => { this._bkOpen.copied = true; this._renderBackup(); };
          if (navigator.clipboard) navigator.clipboard.writeText(cp.dataset.url).then(fertig, () => {});
          return;
        }
        if (find('bk')) return;
      }
      if (find('bkb')) { this._openBackup(); return; }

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

      let bkBtn = '';
      if (this._bkPopup()) {
        const bi = this._bkInfo();
        if (!bi || !bi.hidden) {
          const BS = bi ? bkSt(bi.st) : bkSt('unknown');
          bkBtn = `<button class="hbtn bkb" style="--bk:${BS.c}" title="${bi ? esc(this._bkText(bi)) : 'Backup'}"><ha-icon icon="mdi:backup-restore"></ha-icon>Backup<i class="bkd"></i></button>`;
        }
      }

      skFarbenAnwenden(this._popup.host, c);

      r.querySelector('.head').innerHTML = `
        <div class="h-ic ${on > 0 ? 'on' : ''}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
        <div class="h-txt">
          <div class="h-name">${esc(c.name)}</div>
          <div class="h-sub">${on} von ${count} an · Gesamt <b>${fmtW(total)}</b></div>
        </div>
        ${bkBtn}${lightBtn}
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

    /* ----- Backup (Veeam) -----
     * Der Backup-Rechner schickt seinen Stand per Skript an HasOS (Webhook); die Karte liest
     * den zuletzt gespeicherten Bericht (hasos/backup_overview) und zeigt ihn auch, wenn der
     * Rechner gerade aus ist. */
    _bkAn() { return !!(this._config && this._config.backup); }
    _bkKachel() { return this._bkAn() && this._config.backup_kachel !== false; }
    _bkPopup() { return this._bkAn() && this._config.backup_popup !== false; }

    _bkLaden(force) {
      if (!this._hass || !this._bkAn()) return;
      const jetzt = Date.now();
      if (this._bkBusy || (!force && this._bkTs && jetzt - this._bkTs < 60000)) return;
      this._bkBusy = true;
      this._hass.callWS({ type: 'hasos/backup_overview' }).then((r) => {
        this._bk = r || {};
        this._bkBusy = false;
        this._bkTs = Date.now();
        this._bkErr = false;
        this._renderTile();
        if (this._popup) { this._renderPopup(); this._renderBackup(); }
      }).catch(() => {
        this._bkBusy = false;
        this._bkTs = Date.now();
        this._bkErr = true;
        if (this._popup) this._renderBackup();
      });
    }

    /* Stand des letzten Berichts: Status, ob der Backup-Rechner jetzt erreichbar ist, ob er veraltet ist */
    _bkInfo() {
      const c = this._config;
      const rep = this._bk && this._bk.report;
      if (!rep) return null;
      const markiert = c.server.filter((s) => s.backup_server && s.switch);
      const empfang = this._bk.received ? new Date(this._bk.received).getTime() : 0;
      const online = markiert.length ? markiert.some((s) => isOn(this._st(s.switch))) : Date.now() - empfang < 30 * 60000;
      const lauf = rep.last_run ? new Date(rep.last_run).getTime() : 0;
      const tage = Math.max(1, Number(c.backup_veraltet_tage) || 8);
      let st = BK[rep.status] ? rep.status : 'unknown';
      if (st === 'running' && !online && Date.now() - empfang > 30 * 60000) st = 'aborted';
      if ((st === 'success' || st === 'unknown') && (!lauf || Date.now() - lauf > tage * 86400000)) st = 'stale';
      return { rep, st, online, hidden: !online && !!c.backup_offline_ausblenden };
    }

    _bkText(info) {
      const c = this._config;
      const teile = [`Backup ${bkSt(info.st).k}`];
      if (info.rep.last_run && info.st !== 'running') teile.push(bkRel(info.rep.last_run));
      if (!info.online && c.backup_offline_hinweis !== false) teile.push('Server aus');
      return teile.join(' · ');
    }

    _renderBkPill(pill) {
      const info = this._bkKachel() ? this._bkInfo() : null;
      if (!info || info.hidden) { pill.hidden = true; return; }
      const S = bkSt(info.st);
      pill.hidden = false;
      pill.style.setProperty('--bk', S.c);
      pill.querySelector('ha-icon').setAttribute('icon', S.i);
      const text = this._bkText(info);
      pill.querySelector('span').textContent = text;
      pill.title = `${text} – antippen für Details`;
    }

    _openBackup() {
      if (!this._popup || this._bkOpen) return;
      this._bkOpen = { f: 'alle', setup: false, d: null };
      this._bkHtml = null;
      this._bkHtml2 = null;
      this._renderBackup();
      this._bkLaden(true);
      if (this._bkId === undefined) {
        this._bkId = null;
        this._hass.callWS({ type: 'hasos/backup_setup' }).then((r) => {
          this._bkId = (r && r.webhook_id) || null;
          this._renderBackup();
        }).catch(() => { this._bkId = null; });
      }
    }

    _closeBackup() {
      this._bkOpen = null;
      this._bkHtml = null;
      this._bkHtml2 = null;
      if (this._popup) {
        this._popup.root.querySelector('.bk-layer').innerHTML = '';
        this._popup.root.querySelector('.bk2-layer').innerHTML = '';
      }
    }

    _openBkDetail(ds) {
      if (!this._bkOpen) return;
      this._bkOpen.d = { ...ds };
      this._bkHtml2 = null;
      this._renderBkDetail();
    }

    _closeBkDetail() {
      if (!this._bkOpen) return;
      this._bkOpen.d = null;
      this._bkHtml2 = null;
      if (this._popup) this._popup.root.querySelector('.bk2-layer').innerHTML = '';
    }

    _renderBackup() {
      if (!this._popup || !this._bkOpen || !this._hass) return;
      const o = this._bkOpen;
      const info = this._bkInfo();
      const lay = this._popup.root.querySelector('.bk-layer');
      const alt = lay.querySelector('.bk');
      const scroll = alt ? alt.scrollTop : 0;
      let url = '';
      if (this._bkId) {
        const pfad = `/api/webhook/${this._bkId}`;
        url = this._hass.hassUrl ? this._hass.hassUrl(pfad) : location.origin + pfad;
      }
      const setupBox = this._bkId ? `
        <button class="bk-su">${o.setup ? 'Einrichtung ausblenden' : 'Einrichtung anzeigen'}</button>
        ${o.setup || !info ? `<div class="bk-setup">
          <div class="bk-s">Diese Adresse trägst du im Skript auf dem Backup-Rechner ein. Sie funktioniert nur im Heimnetz.</div>
          <div class="bk-url">${esc(url)}</div>
          <button class="bk-copy" data-url="${esc(url)}">${o.copied ? 'Kopiert ✓' : 'Adresse kopieren'}</button>
        </div>` : ''}` : '';

      let body;
      if (!info) {
        body = `<div class="bk-empty"><ha-icon icon="mdi:backup-restore"></ha-icon>
          <div>${this._bkErr ? 'Die Backup-Daten konnten nicht geladen werden.<br>Ist HasOS auf dem neuesten Stand?' : 'Noch kein Backup-Bericht empfangen.<br>Richte das Skript auf dem Backup-Rechner ein, dann erscheint hier der Stand.'}</div></div>${setupBox}`;
      } else {
        const rep = info.rep;
        const S = bkSt(info.st);
        const alle = rep.jobs.flatMap((j) => j.entries);
        const zahl = (st) => alle.filter((e) => e.s === st).length;
        const gesamt = rep.jobs.reduce((a, j) => a + (j.bytes || 0), 0);
        const filt = o.f || 'alle';
        const passt = (e) => filt === 'alle' || (filt === 'fehler' && e.s === 'error') || (filt === 'warnung' && e.s === 'warning') || (filt === 'erfolg' && e.s === 'success');
        const chips = [['alle', 'Alle', alle.length], ['fehler', 'Fehler', zahl('error')], ['warnung', 'Warnungen', zahl('warning')], ['erfolg', 'Erfolgreich', zahl('success')]]
          .map(([k, l, n]) => `<button class="bk-f ${filt === k ? 'act' : ''}" data-f="${k}">${l} <b>${n}</b></button>`).join('');
        const repos = (rep.repositories || []).map((rp) => {
          const belegt = rp.total != null && rp.free != null ? rp.total - rp.free : null;
          const pct = belegt != null && rp.total ? Math.round((belegt / rp.total) * 100) : null;
          return `<div class="bk-box bk-t" data-t="speicher">
            <div class="bk-k">Speicher · ${esc(rp.name)}</div>
            <div class="bk-v">${rp.free != null ? fmtB(rp.free) + ' frei' : '–'}</div>
            ${pct != null ? `<div class="bk-bar"><i style="width:${pct}%;background:${pct >= 95 ? '#e06c6c' : pct >= 85 ? '#e0a92e' : '#6dbf94'}"></i></div>
              <div class="bk-s">${fmtB(belegt)} belegt von ${fmtB(rp.total)} (${pct} %)</div>` : ''}
            ${rp.path ? `<div class="bk-s">${esc(rp.path)}</div>` : ''}
          </div>`;
        }).join('');
        const jobs = rep.jobs.map((j, ji) => {
          const JS = bkSt(j.result === 'running' && !info.online ? 'aborted' : j.result);
          const ents = j.entries.map((e, i) => ({ ...e, i })).filter(passt);
          const objs = j.objects.length ? j.objects : j.sources.map((n) => ({ name: n, status: 'info', message: '' }));
          return `<div class="bk-job" style="--bk:${JS.c}">
            <div class="bk-jh bk-t" data-t="job" data-j="${ji}">
              <ha-icon icon="${JS.i}"></ha-icon>
              <div class="bk-jt"><div class="bk-jn">${esc(j.name)}</div>
                <div class="bk-s">${esc(j.type)}${j.type ? ' · ' : ''}${j.start ? `${bkZeit(j.start)}${j.end ? ' – ' + bkZeit(j.end).slice(-5) : ''}` : 'Zeit unbekannt'}${j.duration != null ? ' · ' + bkDauer(j.duration) : ''}</div></div>
              <span class="bk-badge">${JS.l}</span>
            </div>
            ${j.progress != null && j.result === 'running' ? `<div class="bk-bar"><i style="width:${j.progress}%;background:#6aa8e8"></i></div>` : ''}
            <div class="bk-facts">
              <div><span>Gesichert</span><b>${bkSumme(j)}</b></div>
              <div><span>Letzter Erfolg</span><b>${j.last_success ? bkZeit(j.last_success) + ' · ' + bkRel(j.last_success) : 'noch keiner bekannt'}</b></div>
              ${j.next_run ? `<div><span>Nächster Lauf</span><b>${bkZeit(j.next_run)}</b></div>` : ''}
            </div>
            ${objs.length ? `<div class="bk-h">Was gesichert wird</div><div class="bk-list">${objs.map((x, oi) => {
              const E = BK_ENTRY[x.status] || BK_ENTRY.info;
              return `<div class="bk-row ${j.objects.length ? 'bk-t' : ''}" data-t="ordner" data-j="${ji}" data-o="${oi}" style="--bk:${E.c}"><ha-icon icon="${E.i}"></ha-icon><div><div>${esc(x.name)}</div>${x.message ? `<div class="bk-m">${esc(x.message)}</div>` : ''}</div><span class="bk-dur">${bkUhr(x.duration)}</span></div>`;
            }).join('')}</div>` : ''}
            <div class="bk-h">Meldungen</div>
            <div class="bk-list">${ents.length ? ents.map((e) => {
              const E = BK_ENTRY[e.s] || BK_ENTRY.info;
              return `<div class="bk-row bk-t" data-t="eintrag" data-j="${ji}" data-e="${e.i}" style="--bk:${E.c}"><ha-icon icon="${E.i}"></ha-icon><div><div>${esc(e.t)}</div>${e.d ? `<div class="bk-m">${esc(e.d)}</div>` : ''}</div></div>`;
            }).join('') : '<div class="bk-s">Keine Meldungen in dieser Auswahl.</div>'}</div>
            ${j.history.length ? `<div class="bk-h">Letzte Läufe · antippen für Details</div><div class="bk-hist">${j.history.map((h, hi) => {
              const HS = bkSt(h.result);
              return `<span class="bk-t" data-t="lauf-eintrag" data-j="${ji}" data-h="${hi}" style="--bk:${HS.c}" title="${HS.l}"><i></i>${bkZeit(h.end || h.start)}</span>`;
            }).join('')}</div>` : ''}
          </div>`;
        }).join('');
        const hinweis = info.online ? 'Backup-Rechner ist erreichbar' : 'Backup-Rechner ist aus – gezeigt wird der letzte Stand';
        body = `
          <div class="bk-grid">
            <div class="bk-box bk-t" data-t="status" style="--bk:${S.c}"><div class="bk-k">Status</div>
              <div class="bk-v bk-st"><ha-icon icon="${S.i}"></ha-icon>${S.l}</div>
              <div class="bk-s">${hinweis}</div></div>
            <div class="bk-box bk-t" data-t="lauf"><div class="bk-k">Letzter Lauf</div>
              <div class="bk-v">${rep.last_run ? bkRel(rep.last_run) : '–'}</div>
              <div class="bk-s">${bkZeit(rep.last_run)}</div></div>
            <div class="bk-box bk-t" data-t="gesichert"><div class="bk-k">Gesichert</div>
              <div class="bk-v">${gesamt ? fmtB(gesamt) : rep.jobs.length === 1 ? bkSumme(rep.jobs[0]) : '–'}</div>
              <div class="bk-s">im letzten Lauf</div></div>
            ${repos}
          </div>
          <div class="bk-fl">${chips}</div>
          ${jobs}
          <div class="bk-s bk-foot">Bericht von ${esc(rep.host || 'Backup-Rechner')} · empfangen ${bkZeit(this._bk.received)}</div>
          ${setupBox}`;
      }
      const html = `
        <div class="dt-back bk-back">
          <div class="dt bk">
            <div class="dt-head">
              <div class="dt-ic ${info && info.st === 'success' ? 'on' : ''}"><ha-icon icon="mdi:backup-restore"></ha-icon></div>
              <div class="dt-txt">
                <div class="dt-name">Backup</div>
                <div class="dt-sub">${info ? esc(this._bkText(info)) : 'Veeam Backup &amp; Replication'}</div>
                ${info && this._bk.received ? `<div class="bk-recv"><ha-icon icon="mdi:cloud-upload-outline"></ha-icon>Letzter Bericht: <b>${bkZeit(this._bk.received)}</b> · ${bkRel(this._bk.received)}</div>` : ''}
              </div>
              <button class="bk-x" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
            </div>
            ${body}
          </div>
        </div>`;
      // Nur neu zeichnen, wenn sich etwas geändert hat, und dann ohne erneute Öffnungs-Animation
      // (sonst „pulsiert“ das Fenster bei jeder Aktualisierung von Home Assistant).
      if (html !== this._bkHtml) {
        lay.classList.toggle('still', this._bkHtml != null);
        this._bkHtml = html;
        lay.innerHTML = html;
        const neu = lay.querySelector('.bk');
        if (neu) neu.scrollTop = scroll;
      }
      this._renderBkDetail();
    }

    /* Unter-Fenster: Status, Läufe, Gesichert, Speicher, Job, Meldung, Ordner, Lauf */
    _renderBkDetail() {
      if (!this._popup || !this._bkOpen) return;
      const lay = this._popup.root.querySelector('.bk2-layer');
      const d = this._bkOpen.d;
      const info = this._bkInfo();
      if (!d || !info) { if (lay.innerHTML) lay.innerHTML = ''; return; }
      const rep = info.rep;
      const kv = (k, v) => `<div class="bk-kv"><span>${k}</span><b>${v}</b></div>`;
      const row = (st, titel, text) => {
        const E = BK_ENTRY[st] || BK_ENTRY.info;
        return `<div class="bk-row" style="--bk:${E.c}"><ha-icon icon="${E.i}"></ha-icon><div><div>${esc(titel)}</div>${text ? `<div class="bk-m">${esc(text)}</div>` : ''}</div></div>`;
      };
      const job = rep.jobs[+d.j];
      const hasH = d.h !== undefined && d.h !== '';
      const quelle = job ? (hasH ? job.history[+d.h] : job) : null;   // Job (letzter Lauf) oder früherer Lauf
      let icon = 'mdi:backup-restore', titel = 'Backup', sub = '', body = '';
      const S = bkSt(info.st);
      if (d.t === 'status') {
        icon = S.i; titel = S.l; sub = this._bkText(info);
        const probleme = rep.jobs.flatMap((j, ji) => [
          ...j.objects.map((o, oi) => (o.status !== 'success' ? `<div class="bk-t" data-t="ordner" data-j="${ji}" data-o="${oi}">${row(o.status, `${j.name}: ${o.name}`, o.message)}</div>` : '')).filter(Boolean),
          ...j.entries.filter((e) => e.s === 'error' || e.s === 'warning').map((e) => row(e.s, `${j.name}: ${e.t}`, e.d)),
        ]);
        body = `${kv('Backup-Rechner', info.online ? 'erreichbar' : 'aus – letzter Stand')}
          ${kv('Bericht empfangen', `${bkZeit(this._bk.received)} · ${bkRel(this._bk.received)}`)}
          ${kv('Als veraltet markiert nach', `${Math.max(1, Number(this._config.backup_veraltet_tage) || 8)} Tagen ohne Lauf`)}
          <div class="bk-h">Probleme</div><div class="bk-list">${probleme.join('') || '<div class="bk-s">Keine Fehler oder Warnungen im letzten Lauf.</div>'}</div>`;
      } else if (d.t === 'lauf') {
        icon = 'mdi:history'; titel = 'Letzter Lauf'; sub = rep.last_run ? `${bkZeit(rep.last_run)} · ${bkRel(rep.last_run)}` : '';
        body = rep.jobs.map((j, i) => {
          const JS = bkSt(j.result);
          return `<div class="bk-box bk-t" data-t="job" data-j="${i}" style="--bk:${JS.c}">
            <div class="bk-k">${esc(j.name)}</div>
            <div class="bk-v bk-st"><ha-icon icon="${JS.i}"></ha-icon>${JS.l}</div>
            ${kv('Start', bkZeit(j.start))}${kv('Ende', bkZeit(j.end))}${kv('Dauer', j.duration != null ? bkDauer(j.duration) : '–')}
          </div>`;
        }).join('');
      } else if (d.t === 'gesichert') {
        icon = 'mdi:database-arrow-up'; titel = 'Gesichert'; sub = 'im letzten Lauf';
        body = rep.jobs.map((j) => `<div class="bk-box"><div class="bk-k">${esc(j.name)}</div>
          ${kv('Dateien', j.summary ? j.summary.files.toLocaleString('de-DE') : '–')}
          ${kv('Ordner', j.summary ? j.summary.folders.toLocaleString('de-DE') : '–')}
          ${kv('Datenmenge', j.bytes ? fmtB(j.bytes) : j.summary ? esc(j.summary.text) : '–')}
        </div>`).join('') + '<div class="bk-s">Die Werte stammen aus dem Protokoll des Laufs („Backed up … files“). Ist ein Lauf abgebrochen, steht dort 0.</div>';
      } else if (d.t === 'speicher') {
        icon = 'mdi:harddisk'; titel = 'Speicher'; sub = 'Repository';
        body = (rep.repositories || []).map((rp) => {
          const belegt = rp.total != null && rp.free != null ? rp.total - rp.free : null;
          const pct = belegt != null && rp.total ? Math.round((belegt / rp.total) * 100) : null;
          return `<div class="bk-box"><div class="bk-k">${esc(rp.name)}</div>
            ${pct != null ? `<div class="bk-bar"><i style="width:${pct}%;background:${pct >= 95 ? '#e06c6c' : pct >= 85 ? '#e0a92e' : '#6dbf94'}"></i></div>` : ''}
            ${kv('Frei', fmtB(rp.free))}${kv('Belegt', belegt != null ? `${fmtB(belegt)} (${pct} %)` : '–')}${kv('Gesamt', fmtB(rp.total))}${rp.path ? kv('Pfad', esc(rp.path)) : ''}
          </div>`;
        }).join('') || '<div class="bk-s">Keine Repositories gemeldet.</div>';
      } else if ((d.t === 'job' || d.t === 'lauf-eintrag') && quelle) {
        const JS = bkSt(quelle.result);
        const ents = quelle.entries || [];
        const objs = quelle.objects && quelle.objects.length ? quelle.objects : (!hasH ? job.sources.map((n) => ({ name: n, status: 'info', message: '' })) : []);
        icon = JS.i;
        titel = hasH ? `Lauf vom ${bkZeit(quelle.end || quelle.start)}` : job.name;
        sub = `${hasH ? job.name + ' · ' : job.type ? job.type + ' · ' : ''}${JS.l}`;
        const rel = bkRel(quelle.end || quelle.start);
        body = `${kv('Start', bkZeit(quelle.start))}${kv('Ende', bkZeit(quelle.end))}${kv('Dauer', quelle.duration != null ? bkDauer(quelle.duration) : '–')}
          ${rel ? kv('Wann', rel) : ''}${kv('Gesichert', bkSumme(quelle))}
          ${hasH ? '' : kv('Letzter Erfolg', job.last_success ? `${bkZeit(job.last_success)} · ${bkRel(job.last_success)}` : 'noch keiner bekannt')}
          ${!hasH && job.next_run ? kv('Nächster Lauf', bkZeit(job.next_run)) : ''}
          <div class="bk-h">Was gesichert wird</div><div class="bk-list">${objs.map((x, i) => `<div class="bk-t" data-t="ordner" data-j="${d.j}"${hasH ? ` data-h="${d.h}"` : ''} data-o="${i}">${row(x.status, x.name, x.message)}</div>`).join('') || '<div class="bk-s">–</div>'}</div>
          <div class="bk-h">Alle Meldungen</div><div class="bk-list">${ents.map((e, i) => `<div class="bk-t" data-t="eintrag" data-j="${d.j}"${hasH ? ` data-h="${d.h}"` : ''} data-e="${i}">${row(e.s, e.t, e.d)}</div>`).join('') || '<div class="bk-s">Für diesen Lauf sind keine Meldungen gespeichert (Skript und HasOS aktualisieren, dann erscheinen sie beim nächsten Bericht).</div>'}</div>`;
      } else if (d.t === 'eintrag' && quelle && (quelle.entries || [])[+d.e]) {
        const e = quelle.entries[+d.e];
        const E = BK_ENTRY[e.s] || BK_ENTRY.info;
        icon = E.i; titel = ({ success: 'Erfolgreich', warning: 'Warnung', error: 'Fehler' })[e.s] || 'Meldung'; sub = job.name;
        body = `<div class="bk-box" style="--bk:${E.c}"><div class="bk-sel">${esc(e.t)}</div>${e.d ? `<div class="bk-sel bk-m">${esc(e.d)}</div>` : ''}</div>`;
        const ziel = (quelle.objects || []).find((o) => e.t.split(' Error:')[0] === `Processing ${o.name}`);
        if (ziel && ziel.entries && ziel.entries.length) body += `<div class="bk-h">Details</div><div class="bk-list">${bkZeilen(ziel)}</div>`;
      } else if (d.t === 'ordner' && quelle && (quelle.objects || [])[+d.o]) {
        const o = quelle.objects[+d.o];
        const E = BK_ENTRY[o.status] || BK_ENTRY.info;
        icon = E.i; titel = o.name; sub = `${job.name} · ${({ success: 'gesichert', warning: 'mit Warnung', error: 'fehlgeschlagen' })[o.status] || 'unbekannt'}`;
        body = `<div class="bk-box" style="--bk:${E.c}">${o.message ? `<div class="bk-sel bk-m">${esc(o.message)}</div>` : '<div class="bk-s">Keine Fehlermeldung.</div>'}</div>
          ${o.start ? kv('Start', bkZeit(o.start)) + kv('Ende', bkZeit(o.end)) + kv('Dauer', o.duration != null ? bkDauer(o.duration) : '–') : ''}
          <div class="bk-h">Details</div><div class="bk-list">${bkZeilen(o) || '<div class="bk-s">Keine Detailzeilen. Neues Skript auf dem Backup-Rechner einspielen und einmal laufen lassen.</div>'}</div>`;
      } else {
        this._bkOpen.d = null;
        lay.innerHTML = '';
        return;
      }
      const html = `
        <div class="dt-back bk-back bk2-back">
          <div class="dt bk bk-d">
            <div class="dt-head">
              <div class="dt-ic"><ha-icon icon="${icon}"></ha-icon></div>
              <div class="dt-txt"><div class="dt-name">${esc(titel)}</div><div class="dt-sub">${esc(sub)}</div></div>
              <button class="bk2-x" title="Zurück"><ha-icon icon="mdi:close"></ha-icon></button>
            </div>
            ${body}
          </div>
        </div>`;
      if (html !== this._bkHtml2) {
        lay.classList.toggle('still', this._bkHtml2 != null);
        this._bkHtml2 = html;
        lay.innerHTML = html;
      }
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
      let scrub = null;
      if (cached) {
        const f = unitFactor(pst);
        const pts = cached.pts.map((p) => ({ t: Math.max(p.t, start), v: p.v * f }));
        if (!isNaN(cur)) pts.push({ t: now, v: cur });
        const ch = buildChart(pts, start, now, 'dgrad', hours, { W: 560, H: 240, N: 240 });
        chartHtml = ch.svg;
        scrub = ch.scrub || null;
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
              <div class="cw">${chartHtml}<div class="ctip"></div></div>
              <div class="g-foot"><span class="leg"><i></i>${name}</span><b>${kwh}</b></div>
              <div class="rng-row">
                ${ranges.map((r) => `<button class="rng ${r.h === hours ? 'act' : ''}" data-h="${r.h}">${r.label}</button>`).join('')}
              </div>
            </div>
            <button class="dt-link">In Home Assistant öffnen</button>
          </div>
        </div>`;
      this._bindScrub(scrub);
    }

    /* Antippen/Streichen im Verlaufs-Graphen: Fadenkreuz, Punkt und Tooltip mit Wert und Uhrzeit */
    _bindScrub(sc) {
      const cw = this._popup.root.querySelector('.dt-layer .cw');
      const svg = cw && cw.querySelector('svg');
      if (!sc || !svg) return;
      const cur = svg.querySelector('.cur'), dot = svg.querySelector('.curd'), tip = cw.querySelector('.ctip');
      const { vals, N, W, H, L, iw, start, end, top, T, ih, hours } = sc;
      const days = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
      const show = (clientX) => {
        const r = svg.getBoundingClientRect();
        if (!r.width) return;
        const x = ((clientX - r.left) / r.width) * W;
        let b = Math.round(((x - L) / iw) * N);
        b = Math.min(N, Math.max(0, b));
        let v = vals[b];
        for (let k = b; v == null && k >= 0; k--) v = vals[k];
        for (let k = b; v == null && k <= N; k++) v = vals[k];
        if (v == null) return;
        const bx = L + (b / N) * iw;
        const by = T + ih - (Math.max(0, v) / top) * ih;
        cur.setAttribute('x1', bx); cur.setAttribute('x2', bx); cur.style.display = '';
        dot.setAttribute('cx', bx); dot.setAttribute('cy', by); dot.style.display = '';
        const d = new Date(start + (b / N) * (end - start));
        const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        const when = hours > 24 ? `${days[d.getDay()]} ${hm}` : hm;
        tip.innerHTML = `${fmtW(v)} · ${when}`;
        tip.style.display = 'block';
        const px = (bx / W) * r.width;
        tip.style.left = `${Math.min(r.width - 50, Math.max(50, px))}px`;
        tip.style.top = `${(by / H) * r.height}px`;
      };
      const hide = () => { cur.style.display = 'none'; dot.style.display = 'none'; tip.style.display = 'none'; };
      svg.addEventListener('pointerdown', (e) => show(e.clientX));
      svg.addEventListener('pointermove', (e) => show(e.clientX));
      svg.addEventListener('pointerleave', hide);
      svg.addEventListener('pointercancel', hide);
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
  const mainSchema = (c) => [
    { name: 'name', selector: { text: {} } },
    { name: 'icon', selector: { icon: {} } },
    { name: 'light', selector: { entity: { domain: ['light', 'switch'] } } },
    { name: 'light_icon', selector: { icon: {} } },
    { name: 'hours', selector: { number: { min: 1, max: 168, mode: 'box', unit_of_measurement: 'h' } } },
    { name: 'backup', selector: { boolean: {} } },
    ...(c && c.backup ? [
      { name: 'backup_kachel', selector: { boolean: {} } },
      { name: 'backup_popup', selector: { boolean: {} } },
      { name: 'backup_offline_hinweis', selector: { boolean: {} } },
      { name: 'backup_offline_ausblenden', selector: { boolean: {} } },
      { name: 'backup_veraltet_tage', selector: { number: { min: 1, max: 60, mode: 'box', unit_of_measurement: 'Tage' } } },
    ] : []),
  ];
  const SRV_SCHEMA = [
    { name: 'name', selector: { text: {} } },
    { name: 'switch', selector: { entity: { domain: ['switch', 'input_boolean'] } } },
    { name: 'power', selector: { entity: { domain: 'sensor' } } },
    { name: 'icon', selector: { icon: {} } },
    { name: 'backup_server', selector: { boolean: {} } },
  ];
  const LABELS = {
    name: 'Name',
    icon: 'Symbol',
    light: 'Licht (auf der Kachel schaltbar)',
    light_icon: 'Licht-Symbol',
    hours: 'Zeitraum Graph',
    switch: 'Schalter',
    power: 'Verbrauchssensor (W)',
    backup: 'Backup-Status anzeigen (Veeam)',
    backup_kachel: 'Backup-Status auf der Kachel zeigen',
    backup_popup: 'Knopf „Backup“ im Pop-up zeigen',
    backup_offline_hinweis: 'Hinweis „Server aus“ zeigen, wenn der Backup-Rechner nicht erreichbar ist',
    backup_offline_ausblenden: 'Backup ganz ausblenden, solange der Backup-Rechner aus ist',
    backup_veraltet_tage: 'Als veraltet markieren nach (Tage ohne Backup)',
    backup_server: 'Das ist der Backup-Rechner (zeigt „Server aus“, wenn er aus ist)',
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
      if (rest.backup) {
        return { backup_kachel: true, backup_popup: true, backup_offline_hinweis: true, backup_veraltet_tage: 8, ...rest };
      }
      return rest;
    }

    _form(cls, schema, data, onChange, tag = 'ha-form') {
      const f = document.createElement(tag);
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
        mainSchema({ backup: true }).forEach((s) => { if (v[s.name] === undefined || v[s.name] === '') delete neu[s.name]; else neu[s.name] = v[s.name]; });
        this._config = neu;
        this._emit();
      }, 'hasos-box-form');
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
      wrap.append(hfBox(null, ...[...wrap.children].slice([...wrap.children].indexOf(h))), hfBox(null, this._farben));
      this._built = true;
    }
  }

  /* ---------- Registrierung ---------- */
  hpAktivieren(ServerKarte);
  hfEinbetten(ServerKarte, { open: (k) => k._openPopup(), sperre: [[ServerKarte.prototype, '_closePopup', (p) => p]], zu: (k) => k._closePopup(), css: HF_EINB_CSS.backdrop });
  if (!customElements.get('server-karte')) customElements.define('server-karte', ServerKarte);
  if (!customElements.get('server-karte-editor')) customElements.define('server-karte-editor', ServerKarteEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.find((c) => c.type === 'server-karte')) {
    window.customCards.push({
      type: 'server-karte',
      name: 'Server-Karte',
      description: 'Server-Übersicht mit Pop-up, Ausschalt-Bestätigung, Verbrauchsgraph, Licht und optional Veeam-Backup-Status',
      preview: true,
    });
  }

  console.info(`%c SERVER-KARTE %c v${VERSION} `, 'background:#6dbf94;color:#222;font-weight:700', 'background:#333;color:#fff');
})();
