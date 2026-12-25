/*
 * Raum-Karte für Home Assistant – v1.9.1
 * Kachel mit Status + Pop-up (Heizung, Licht, Schalter, Rollos) + Thermostat-Pop-up
 * Einbinden: /config/www/raum-karte.js  ->  Ressource: /local/raum-karte.js?v=16 (JavaScript-Modul)
 */

const RK_VERSION = "1.20.5";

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

/* Temperatur-Presets im Thermostat-Pop-up (Knöpfe zwischen Kreis und Heizprofilen) */
const TP_STD = [
  { name: "Eco", temp: 18 },
  { name: "Komfort", temp: 21.5 },
  { name: "Warm", temp: 23 },
];
const tpZahl = (v) => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return isNaN(n) ? null : Math.round(n * 10) / 10;
};
const tempPresets = (cfg) => {
  if (cfg.temp_presets_anzeigen === false) return [];
  const list = Array.isArray(cfg.temp_presets) ? cfg.temp_presets : TP_STD;
  return list
    .map((p) => (p && typeof p === "object" ? { name: p.name || "", temp: tpZahl(p.temp) } : { name: "", temp: tpZahl(p) }))
    .filter((p) => p.temp != null);
};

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
.tpre{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:6px;padding:6px;margin-bottom:10px;border-radius:24px;background:var(--rk-blockbg,#2a2a2d)}
.tp{border:none;background:transparent;padding:8px 6px;border-radius:18px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;transition:.2s;min-width:0}
.tp b{font-size:17px;font-weight:700;letter-spacing:-.3px}
.tp span{font-size:11.5px;color:#a5a5a5;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tp:hover{background:rgba(255,255,255,.06)}
.tp:active{transform:scale(.95)}
.tp.on{background:var(--rk-akzent,#f1ede4);color:var(--rk-akzent-text,#222)}
.tp.on span{color:inherit;opacity:.7}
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
      if (this._popup._dlg) this._popup._render(true);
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

    const weg = [...c.lights, ...c.switches].filter((id) => !h.states[id] || UNAVAIL.includes(h.states[id].state)).length;
    const heizt = ci?.a?.hvac_action === "heating";
    const mehr = weg
      ? hfMehr(`<ha-icon icon="mdi:alert"></ha-icon>${weg} nicht erreichbar`, "warn")
      : hfMehr((ci?.current != null ? `<span>${fmtShort(ci.current)}° jetzt</span>` : "") + (heizt ? `<span class="warn">Heizt</span>` : ""));

    this.shadowRoot.innerHTML = `
      <style>${TILE_CSS}</style>
      <ha-card ${weg ? 'data-alarm="warn"' : ""} class="${this._bgClass()}" style="${this._bgStyle()}">
        <div class="top">
          <div class="ico ${lOn ? "on" : ""}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
          <div class="meta">${meta.join("")}</div>
        </div>
        ${mehr}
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
    if (lt && this._offen("lights")) html += `<div class="list">${c.lights.map((id) => this._lightRow(id)).join("")}</div>`;

    if (c.switches.length) {
      html += this._switchTile();
      if (this._offen("switches")) html += `<div class="list">${c.switches.map((id) => this._switchRow(id)).join("")}</div>`;
    }


    this._dlg.innerHTML = html;
  }

  /* Licht/Schalter-Liste sichtbar? (Option „immer aufgeklappt“ oder angetippt) */
  _offen(k) {
    const c = this.config;
    return (k === "lights" ? c.licht_immer_offen : c.schalter_immer_offen) === true || !!this._exp[k];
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
    const imm = this.config.licht_immer_offen === true;
    return `<div class="tile ${on.length ? "lit" : ""}" ${imm ? "" : 'data-act="exp" data-k="lights"'}>
      <div class="hrow"><div class="ic ${on.length ? "orange" : ""}"><ha-icon icon="mdi:ceiling-light-multiple-outline"></ha-icon></div>
        <div class="grow"><div class="tn">Licht</div><div class="ts">${sub}</div></div>
        <button class="pw ${on.length ? "on" : ""}" data-act="lights-power" aria-label="Alle Lichter"><ha-icon icon="mdi:power"></ha-icon></button>
        ${imm ? "" : `<ha-icon class="chev ${this._exp.lights ? "open" : ""}" icon="mdi:chevron-down"></ha-icon>`}</div>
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
    const imm = this.config.schalter_immer_offen === true;
    return `<div class="tile" ${imm ? "" : 'data-act="exp" data-k="switches"'}>
      <div class="hrow"><div class="ic ${on ? "yellow" : ""}"><ha-icon icon="mdi:power-socket-de"></ha-icon></div>
        <div class="grow"><div class="tn">Schalter</div><div class="ts">${on ? `${on} von ${ids.length} an` : "Aus"}</div></div>
        ${imm ? "" : `<ha-icon class="chev ${this._exp.switches ? "open" : ""}" icon="mdi:chevron-down"></ha-icon>`}</div>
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

    const tps = tempPresets(this.config);
    const tpre = tps.length
      ? `<div class="tpre">${tps
          .map(
            (p) =>
              `<button class="tp ${Math.abs(t - p.temp) < 0.05 ? "on" : ""}" data-act="tpreset" data-v="${p.temp}" title="${esc(p.name || "")} ${fmt(p.temp)} °C"><b>${fmt(p.temp)}°</b>${p.name ? `<span>${esc(p.name)}</span>` : ""}</button>`
          )
          .join("")}</div>`
      : "";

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
      ${tpre}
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
      case "tpreset": {
        const v = tpZahl(el.dataset.v);
        if (v == null) break;
        clearTimeout(this._tempTimer);
        this._setTemp(v);
        this._renderThermo();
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
.tprow .nm{flex:1}
.tprow .tv{width:64px;flex:none;text-align:right}
.tprow .unit{font-size:13px;color:var(--secondary-text-color);flex:none;margin-left:-6px}
.addbtn{display:inline-flex;align-items:center;gap:6px;border:1px dashed var(--divider-color,rgba(255,255,255,.25));background:none;color:var(--primary-text-color);
  font:inherit;font-size:13px;padding:7px 12px;border-radius:10px;cursor:pointer;--mdc-icon-size:18px}
.addbtn:hover{border-color:var(--primary-color)}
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

  _form(schema, data, onChange, tag = "ha-form") {
    const f = document.createElement(tag);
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
      { name: "licht_immer_offen", label: "Lichter im Pop-up immer aufgeklappt anzeigen", selector: { boolean: {} } },
      { name: "schalter_immer_offen", label: "Schalter im Pop-up immer aufgeklappt anzeigen", selector: { boolean: {} } },
    ];
    const baseData = {};
    baseSchema.forEach((s) => {
      if (this._config[s.name] != null) baseData[s.name] = this._config[s.name];
    });
    r.querySelector(".base").appendChild(
      this._form(baseSchema, baseData, (v) => {
        baseSchema.forEach((s) => {
          if (v[s.name] === undefined || v[s.name] === "" || v[s.name] === false) delete this._config[s.name];
          else this._config[s.name] = v[s.name];
        });
        this._emit();
      }, "hasos-box-form")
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
    this._tpSection(r);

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
    r.querySelectorAll(".sec").forEach((x) => { const m = document.createComment(''); x.replaceWith(m); m.replaceWith(hfBox(null, x)); });
    r.querySelector(".base").parentNode.appendChild(hfBox(null, this._farben));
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

  /* Temperatur-Presets: ein/aus, Anzahl, Namen, Werte */
  _tpList() {
    return Array.isArray(this._config.temp_presets)
      ? this._config.temp_presets.map((p) => (p && typeof p === "object" ? { ...p } : { name: "", temp: tpZahl(p) }))
      : TP_STD.map((p) => ({ ...p }));
  }

  _tpSection(r) {
    const wrap = document.createElement("div");
    wrap.className = "sec";
    wrap.innerHTML = `<h3>Temperatur-Presets</h3><div class="hint">Knöpfe im Heizungs-Pop-up zwischen Kreis und Heizprofilen · ein Tipp setzt die Temperatur</div>
      <div class="tpon"></div><div class="tpbody"><div class="list tplist"></div>
      <button class="addbtn" type="button"><ha-icon icon="mdi:plus"></ha-icon>Preset hinzufügen</button></div>`;
    const body = wrap.querySelector(".tpbody");
    const list = wrap.querySelector(".tplist");
    const an = this._config.temp_presets_anzeigen !== false;
    body.style.display = an ? "" : "none";
    wrap.querySelector(".tpon").appendChild(
      this._form([{ name: "an", label: "Presets anzeigen", selector: { boolean: {} } }], { an }, (v) => {
        if (v.an === false) this._config.temp_presets_anzeigen = false;
        else delete this._config.temp_presets_anzeigen;
        body.style.display = v.an === false ? "none" : "";
        this._emit();
      })
    );
    wrap.querySelector(".addbtn").onclick = () => {
      const l = this._tpList();
      const last = l.length ? l[l.length - 1].temp ?? 20 : 20;
      l.push({ name: "", temp: Math.min(30, Math.round((last + 1) * 10) / 10) });
      this._config.temp_presets = l;
      this._fillTp(list);
      this._emit();
    };
    this._fillTp(list);
    r.appendChild(wrap);
  }

  _fillTp(list) {
    const l = this._tpList();
    if (!l.length) {
      list.innerHTML = `<div class="empty">Keine Presets – unten hinzufügen</div>`;
      return;
    }
    list.innerHTML = l
      .map(
        (p, i) => `<div class="row tprow" data-i="${i}">
          <ha-icon class="ent" icon="mdi:thermometer"></ha-icon>
          <input class="nm" data-f="name" value="${esc(p.name || "")}" placeholder="Name (optional)" title="Name unter der Temperatur">
          <input class="nm tv" data-f="temp" inputmode="decimal" value="${p.temp == null ? "" : esc(String(p.temp).replace(".", ","))}" placeholder="21,5" title="Temperatur in °C">
          <span class="unit">°C</span>
          <button class="b" data-mv="-1" ${i === 0 ? "disabled" : ""} title="Nach oben"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
          <button class="b" data-mv="1" ${i === l.length - 1 ? "disabled" : ""} title="Nach unten"><ha-icon icon="mdi:arrow-down"></ha-icon></button>
          <button class="b" data-rm="1" title="Entfernen"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>`
      )
      .join("");
    const save = (arr, redraw) => {
      this._config.temp_presets = arr;
      if (redraw) this._fillTp(list);
      this._emit();
    };
    list.querySelectorAll(".tprow").forEach((row) => {
      const i = Number(row.dataset.i);
      row.querySelectorAll("input").forEach((inp) => {
        ["mousedown", "touchstart", "pointerdown", "keydown"].forEach((ev) => inp.addEventListener(ev, (e) => e.stopPropagation()));
        inp.addEventListener("input", () => {
          const arr = this._tpList();
          if (inp.dataset.f === "name") {
            const v = inp.value.trim();
            if (v) arr[i].name = v;
            else delete arr[i].name;
          } else {
            const v = tpZahl(inp.value);
            if (v == null) return;
            arr[i].temp = v;
          }
          save(arr, false);
        });
      });
      const move = (to) => {
        const arr = this._tpList();
        if (to < 0 || to >= arr.length) return;
        const [it] = arr.splice(i, 1);
        arr.splice(to, 0, it);
        save(arr, true);
      };
      row.querySelector('[data-mv="-1"]').onclick = () => move(i - 1);
      row.querySelector('[data-mv="1"]').onclick = () => move(i + 1);
      row.querySelector("[data-rm]").onclick = () => save(this._tpList().filter((_, j) => j !== i), true);
    });
  }

  _updateNames() {
    this.shadowRoot.querySelectorAll(".nm[data-id]").forEach((el) => {
      el.placeholder = fname(this._hass?.states[el.dataset.id], el.dataset.id);
    });
  }

}

hpAktivieren(RaumKarte);
hfEinbetten(RaumKarte, { open: (k) => k._open(), sperre: [[RaumKartePopup.prototype, 'close', (p) => p.card]], zu: (k) => k._popup && k._popup.close(), css: HF_EINB_CSS.element });
customElements.get("raum-karte") || customElements.define("raum-karte", RaumKarte);
customElements.get("raum-karte-popup") || customElements.define("raum-karte-popup", RaumKartePopup);
customElements.get("raum-karte-editor") || customElements.define("raum-karte-editor", RaumKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "raum-karte"))
  window.customCards.push({
    type: "raum-karte",
    name: "Raum-Karte",
    description: "Raumkachel mit Pop-up für Heizung, Licht, Schalter und Rollos",
    preview: false,
  });

console.info(`%c RAUM-KARTE %c v${RK_VERSION} `, "background:#e8541e;color:#fff;border-radius:3px 0 0 3px", "background:#333;color:#fff;border-radius:0 3px 3px 0");
