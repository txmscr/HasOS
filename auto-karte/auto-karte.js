/*
 * auto-karte.js  –  custom:auto-karte  v1.1.0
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
 *                Ressource: /local/auto-karte.js?v=1.1.0   (Typ: JavaScript-Modul)
 */

const AK_VERSION = "1.7.5";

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

hpAktivieren(AutoKarte);
hfEinbetten(AutoKarte, { open: (k) => k._oeffnen(), sperre: [[AutoKarte.prototype, '_schliessen', (p) => p]], zu: (k) => k._schliessen(true), css: HF_EINB_CSS.overlay });
if (!customElements.get("auto-karte")) customElements.define("auto-karte", AutoKarte);
if (!customElements.get("auto-karte-editor")) customElements.define("auto-karte-editor", AutoKarteEditor);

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
