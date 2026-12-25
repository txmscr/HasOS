/*
 * kamera-karte.js – Home Assistant Custom Card
 * Live-Kamera als Kachel-Hintergrund, Klick öffnet Pop-up mit allen Kameras.
 * Stil passend zu raum-karte / server-karte / energie-fluss-karte.
 * Version 1.3.0
 */
const KK_VERSION = '1.12.6';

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
    hfAlarm(r.querySelector('ha-card'), online < n ? 'warn' : '');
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
    ed.appendChild(hfBox(null, this._farben));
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

hpAktivieren(KameraKarte);
hfEinbetten(KameraKarte, {
  open: (k) => k._oeffnePopup(),
  sperre: [[KameraPopup.prototype, 'schliessen', (p) => p.karte]],
  zu: (k) => k._popup && k._popup.schliessen(),
  css: HF_EINB_CSS.kamera,
  nachher: (k, el) => {
    if (el.localName === 'dialog') el.style.cssText = 'position:static;display:block;width:auto;height:auto;max-width:none;max-height:none;margin:0;padding:0;border:none;background:transparent;color:inherit;overflow:visible';
  },
});
if (!customElements.get('kamera-karte')) customElements.define('kamera-karte', KameraKarte);
if (!customElements.get('kamera-karte-editor')) customElements.define('kamera-karte-editor', KameraKarteEditor);

if (!customElements.get('kamera-bewegung-karte')) customElements.define('kamera-bewegung-karte', KameraBewegungKarte);
if (!customElements.get('kamera-bewegung-karte-editor')) customElements.define('kamera-bewegung-karte-editor', KameraBewegungEditor);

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
