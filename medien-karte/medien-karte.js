/*
 * medien-karte.js  –  custom:medien-karte  v1.1.0
 *
 * Für Spotify, Sonos, Denon/HEOS, Echo, Fernseher … (media_player).
 *
 * Kachel:  Cover, Titel, Künstler, Fortschritt, Steuerung (Zufall, Zurück, Play/Pause,
 *          Weiter, Wiederholen), Lautstärke und Chips zum Umschalten zwischen Playern.
 *          Der Farbverlauf nimmt die Farbe des Covers.
 * Pop-up:  frei anordnenbare Blöcke: Wiedergabe (großes Cover, Spulen), Lautsprecher
 *          (Lautstärke, Ton aus, Ein/Aus, Gruppen), Quellen und Favoriten, Fernseher,
 *          Anlage (Schalter), Tasten, Werte, Listen.
 *
 * Installation:  /config/www/medien-karte.js
 *                Ressource: /local/medien-karte.js?v=1.1.0   (Typ: JavaScript-Modul)
 */

const MK_VERSION = "1.7.5";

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

/* ---------------- Styles (Grundgerüst) ---------------- */

const MK_CSS_BASIS = `
:host {
  display: block; height: 100%;
  --mk-bg: var(--ha-card-background, var(--card-background-color, #1c1c1e));
  --mk-block: rgba(255,255,255,.045);
  --mk-blockbg: var(--mk-block);
  --mk-block2: rgba(255,255,255,.08);
  --mk-rand: rgba(255,255,255,.07);
  --mk-text: var(--primary-text-color, #fff);
  --mk-text2: var(--secondary-text-color, #9a9aa0);
  --mk-akzent: #f1ede4;
  --mk-akzent-text: #1c1c1e;
  --mk-gruen: #34c759;
  --mk-gelb: #ffcc00;
  --mk-rot: #ff453a;
  --mk-blau: #0a9be8;
  --mk-orange: #ff9f0a;
  --mk-grau: #8e8e93;
  --mk-radius: 24px;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

/* ---------- Kachel ---------- */
ha-card.kachel {
  display: block; position: relative; overflow: hidden; height: 100%;
  border-radius: var(--mk-radius); cursor: pointer; background: var(--mk-bg);
  border: 1px solid var(--mk-rand); color: var(--mk-text); transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.inhalt { position: relative; height: 100%; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgba(255,255,255,.1); color: var(--mk-akzent); --mdc-icon-size: 24px; }
.kopf-text { min-width: 0; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { font-size: 12.5px; color: var(--mk-text2); display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.punkt { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--sf, var(--mk-grau)); box-shadow: 0 0 8px var(--sf, transparent); }
.laedt .punkt, .aktiv .punkt { animation: mk-puls 1.6s ease-in-out infinite; }
.k-unten { display: flex; flex-direction: column; gap: 10px; }
.balken { position: relative; height: 10px; border-radius: 6px; background: rgba(255,255,255,.12); overflow: visible; }
.balken > .fuell { height: 100%; border-radius: inherit; background: var(--hf); transition: width .6s ease; position: relative; overflow: hidden; }
.laedt .balken > .fuell::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent); animation: mk-glanz 2s linear infinite; }
.balken .limit { position: absolute; top: -3px; bottom: -3px; width: 3px; border-radius: 2px; background: var(--mk-akzent); box-shadow: 0 0 6px rgba(0,0,0,.5); }
.k-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.k-chip { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.08); font-size: 12.5px; font-weight: 500; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; --mdc-icon-size: 15px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.k-chip ha-icon { color: var(--mk-text2); flex: none; }
.k-chip.warn ha-icon { color: var(--mk-orange); }
.k-chip.gut ha-icon { color: var(--mk-gruen); }
.k-chip.akz { background: color-mix(in srgb, var(--mk-akzent) 18%, transparent); }
.k-chip.akz ha-icon { color: var(--mk-akzent); }
.k-chip .k-lbl { color: var(--mk-text2); }
ha-card.kachel.hell { color: #1c1c1e; --mk-text: #1c1c1e; --mk-text2: rgba(0,0,0,.6); }
ha-card.kachel.hell .ikon, ha-card.kachel.hell .k-chip { background: rgba(0,0,0,.08); }
ha-card.kachel.hell .balken { background: rgba(0,0,0,.12); }
ha-card.kachel.mit-bild { color: #fff; --mk-text2: rgba(255,255,255,.75); }

@keyframes mk-puls { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes mk-glanz { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes mk-blitz { 0%,100% { opacity: 1; } 50% { opacity: .4; } }

/* ---------- Pop-up ---------- */
.overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; transition: opacity .2s ease; font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); }
.overlay.sichtbar { opacity: 1; }
.fenster { width: min(var(--pb, 1300px), 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--mk-bg); color: var(--mk-text); border: 1px solid var(--mk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; transform: translateY(18px) scale(.98); transition: transform .25s ease; }
.sichtbar .fenster { transform: none; }
.p-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 12px; }
.p-kopf .ikon { background: var(--mk-block2); }
.p-kurz { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.pill { padding: 6px 12px; border-radius: 999px; background: var(--mk-block2); font-size: 13px; font-weight: 600; white-space: nowrap; display: flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.pill ha-icon { color: var(--hf, var(--mk-text2)); }
.zu { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--mk-block2); display: grid; place-items: center; --mdc-icon-size: 20px; }
.p-body { overflow: auto; padding: 4px 18px 18px; }
.raster { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(150px, auto); grid-auto-flow: row dense; gap: 14px; }
.block { position: relative; min-width: 0; background: var(--mk-blockbg); color: var(--mk-text); border: 1px solid var(--mk-rand); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.w1 { grid-column: span 1; } .w2 { grid-column: span 2; } .w3 { grid-column: span 3; } .w4 { grid-column: span 4; }
.h2 { grid-row: span 2; } .h3 { grid-row: span 3; }
.b-titel { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--mk-text2); }
.b-titel .rechts { display: flex; gap: 8px; text-transform: none; letter-spacing: 0; font-weight: 500; align-items: center; --mdc-icon-size: 15px; }
.fehlt { opacity: .45; }
.b-leer { flex: 1; display: grid; place-items: center; color: var(--mk-text2); font-size: 13px; text-align: center; }

/* Halbkreis */
.halb { position: relative; width: 100%; max-width: 280px; margin: auto; aspect-ratio: 200 / 120; }
.halb svg { width: 100%; height: auto; display: block; overflow: visible; }
.h-bg { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 22; }
.h-wert { fill: none; stroke: var(--hf); stroke-width: 22; transition: stroke-dasharray .6s ease; }
.glanz .h-wert { animation: mk-sanft 2.4s ease-in-out infinite; }
@keyframes mk-sanft { 0%,100% { opacity: 1; } 50% { opacity: .7; } }
.h-mitte { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.h-wert-t { font-size: 34px; font-weight: 700; letter-spacing: -.02em; line-height: 1; white-space: nowrap; }
.h-wert-t small { font-size: 16px; font-weight: 600; opacity: .7; margin-left: 2px; }
.h-label { font-size: 13px; color: var(--mk-text2); }
.b-halb { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.b-halb-unter { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--mk-text2); }

/* Listen */
.liste { display: flex; flex-direction: column; gap: 6px; }
.zeile { display: flex; align-items: center; gap: 12px; padding: 10px 10px; border-radius: 14px; min-height: 48px; }
.zeile > ha-icon { flex: none; color: var(--mk-text2); --mdc-icon-size: 22px; }
.zeile.an > ha-icon { color: var(--mk-akzent); }
.zeile.warn > ha-icon { color: var(--mk-orange); }
.z-name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.z-name small { display: block; font-size: 11.5px; color: var(--mk-text2); }
.z-wert { font-size: 14.5px; font-weight: 600; white-space: nowrap; text-align: right; }

/* Große Werte */
.werte { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.wert { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 12px 14px; border-radius: 18px; background: var(--mk-block); position: relative; min-height: 76px; transition: background .2s; }
.wert:hover { background: var(--mk-block2); }
.wert ha-icon { position: absolute; right: 14px; top: 12px; color: var(--mk-text2); --mdc-icon-size: 24px; }
.w-name { font-size: 13px; color: var(--mk-text2); padding-right: 30px; }
.w-wert { font-size: 26px; font-weight: 500; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Schalter */
.schalter-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; flex: 1; align-content: start; }
.schalter { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 16px; background: var(--mk-block); text-align: left; transition: background .2s; min-height: 62px; }
.schalter .s-ikon { flex: none; width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: var(--mk-block2); color: var(--mk-text2); --mdc-icon-size: 22px; transition: all .2s; }
.schalter.an { background: color-mix(in srgb, var(--mk-akzent) 10%, transparent); }
.schalter.an .s-ikon { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.schalter .z-name { font-weight: 500; }

/* Tasten */
.tasten { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; flex: 1; align-content: center; }
.taste { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 16px; background: var(--mk-block); font-size: 13px; font-weight: 500; --mdc-icon-size: 24px; }
.taste:active { background: var(--mk-block2); }
.taste.an { background: color-mix(in srgb, var(--mk-akzent) 16%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mk-akzent) 55%, transparent); }
.taste.an ha-icon { color: var(--mk-akzent); }

/* Kippschalter */
.kipp { flex: none; position: relative; width: 44px; height: 26px; border-radius: 999px; background: rgba(255,255,255,.14); transition: background .2s; padding: 0; }
.kipp::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); transition: transform .2s; }
.kipp.an { background: var(--mk-gruen); }
.kipp.an::after { transform: translateX(18px); }

/* Pop-up mit Bild */
.fenster.mit-bild { background-size: cover; background-position: center; }
.fenster.mit-bild .block { background: rgba(20,20,22,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: rgba(255,255,255,.1); }
.fenster.mit-bild, .fenster.mit-bild .b-titel { color: #fff; }

/* Klickbar */
[data-detail], .klickbar { cursor: pointer; }
.zeile[data-detail] { transition: background .15s, transform .15s; }
.zeile[data-detail]:hover, .schalter[data-detail]:hover { background: var(--mk-block2); }
.zeile[data-detail]:active, .wert:active { transform: scale(.98); }
.block.klickbar:hover { border-color: rgba(255,255,255,.14); }
.schalter .s-ikon { border: 0; cursor: pointer; }

/* Detail-Pop-up */
.detail { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.45); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); opacity: 0; transition: opacity .2s ease; }
.detail.sichtbar { opacity: 1; }
.d-box { width: min(500px, 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--mk-bg); color: var(--mk-text); border: 1px solid var(--mk-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.6); overflow: hidden; transform: translateY(14px) scale(.97); transition: transform .25s ease; }
.d-box.mittel { width: min(760px, 100%); }
.sichtbar .d-box { transform: none; }
.d-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 10px; }
.d-kopf .ikon { background: var(--mk-block2); color: var(--sf, var(--mk-akzent)); }
.d-kopf .zu { margin-left: auto; }
.d-inhalt { overflow: auto; padding: 6px 18px 20px; display: flex; flex-direction: column; gap: 16px; }
.d-gross { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 6px 0; }
.d-wert { font-size: 40px; font-weight: 700; letter-spacing: -.02em; line-height: 1.05; text-align: center; }
.d-unter { font-size: 13px; color: var(--mk-text2); text-align: center; }
.d-unter:empty { display: none; }
.d-rund { width: 112px; height: 112px; border-radius: 50%; display: grid; place-items: center; background: var(--mk-block2); color: var(--mk-text2); --mdc-icon-size: 52px; transition: all .25s ease; }
.d-rund.an { background: var(--mk-akzent); color: var(--mk-akzent-text); box-shadow: 0 0 40px color-mix(in srgb, var(--mk-akzent) 45%, transparent); }
.d-rund.offen { background: color-mix(in srgb, var(--mk-orange) 22%, transparent); color: var(--mk-orange); }
.d-rund:active { transform: scale(.95); }
.d-knoepfe { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.d-knoepfe button { display: flex; align-items: center; gap: 8px; padding: 12px 18px; border-radius: 16px; background: var(--mk-block2); font-weight: 600; --mdc-icon-size: 20px; }
.d-knoepfe button.akz { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.d-knoepfe button:active { transform: scale(.97); }
.d-regler { display: flex; align-items: center; gap: 12px; }
.d-knopf { flex: none; width: 46px; height: 46px; border-radius: 16px; background: var(--mk-block2); font-size: 24px; line-height: 1; display: grid; place-items: center; }
.d-knopf:active { background: var(--mk-akzent); color: var(--mk-akzent-text); }
input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; width: 100%; height: 10px; border-radius: 6px; outline: none; margin: 4px 0; background: linear-gradient(90deg, var(--mk-akzent) var(--v), rgba(255,255,255,.12) var(--v)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); cursor: pointer; }
input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: #fff; cursor: pointer; }
.d-chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.d-chips:empty { display: none; }
.d-chips button { padding: 8px 14px; border-radius: 999px; background: var(--mk-block); border: 1px solid var(--mk-rand); font-size: 13px; font-weight: 500; transition: all .15s; }
.d-chips button.an { background: var(--mk-akzent); border-color: transparent; color: var(--mk-akzent-text); }
.d-sek { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--mk-text2); text-align: center; margin-bottom: -8px; }

.d-graph { background: var(--mk-blockbg); color: var(--mk-text); border: 1px solid var(--mk-rand); border-radius: 20px; padding: 12px 14px; }
.d-graph-kopf { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--mk-text2); }
.bereich { display: flex; gap: 4px; text-transform: none; letter-spacing: 0; }
.bereich button { padding: 4px 9px; border-radius: 999px; font-size: 12px; background: var(--mk-block2); }
.bereich button.an { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.graph-wrap { position: relative; padding-left: 38px; }
.graph { width: 100%; height: 150px; display: block; overflow: visible; }
.g-linie { stroke: rgba(255,255,255,.06); stroke-dasharray: 4 6; vector-effect: non-scaling-stroke; }
.g-achse-y { position: absolute; left: 0; top: 0; height: 150px; display: flex; flex-direction: column; justify-content: space-between; font-size: 11px; color: var(--mk-text2); }
.g-achse-x { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--mk-text2); }
.g-werte { display: flex; justify-content: space-around; gap: 8px; margin: 12px -38px 0 0; padding-top: 10px; border-top: 1px solid var(--mk-rand); font-size: 12px; color: var(--mk-text2); }
.g-werte b { color: var(--mk-text); font-weight: 600; margin-left: 3px; }
.d-lade { padding: 26px 0; text-align: center; color: var(--mk-text2); font-size: 13px; }
.zeitleiste { display: flex; flex-direction: column; }
.zl { display: flex; align-items: center; gap: 10px; padding: 8px 2px; border-bottom: 1px solid var(--mk-rand); font-size: 13.5px; }
.zl:last-child { border-bottom: 0; }
.zl-punkt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.2); }
.zl.jetzt .zl-punkt { background: var(--mk-akzent); box-shadow: 0 0 8px var(--mk-akzent); }
.zl-wert { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.zl.jetzt .zl-wert { font-weight: 600; }
.zl-zeit { font-size: 12px; color: var(--mk-text2); white-space: nowrap; }
.d-attr { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.d-attr > div { min-width: 0; padding: 10px 12px; border-radius: 14px; background: var(--mk-block); }
.d-attr span { display: block; font-size: 11.5px; color: var(--mk-text2); margin-bottom: 2px; }
.d-attr b { display: block; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mehr { align-self: center; display: flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 999px; background: var(--mk-block); font-size: 13px; color: var(--mk-text2); --mdc-icon-size: 16px; text-decoration: none; }
.mehr:hover { background: var(--mk-block2); color: var(--mk-text); }
.d-links { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }

/* Rückfrage */
.frage { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; background: rgba(0,0,0,.45); }
.frage-box { width: min(340px, 90vw); padding: 22px; border-radius: 24px; background: var(--mk-bg); color: var(--mk-text); border: 1px solid var(--mk-rand); box-shadow: 0 20px 60px rgba(0,0,0,.5); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; --mdc-icon-size: 40px; }
.frage-box ha-icon { color: var(--mk-orange); }
.frage-text { font-size: 15px; font-weight: 500; }
.frage-knoepfe { display: flex; gap: 10px; width: 100%; }
.frage-knoepfe button { flex: 1; padding: 11px; border-radius: 14px; background: var(--mk-block2); font-weight: 600; }
.frage-knoepfe button.ja { background: var(--mk-akzent); color: var(--mk-akzent-text); }

/* Helle Blöcke */
.raster.bl-hell .block, .d-box.bl-hell .d-graph { --mk-text: #1c1c1e; --mk-text2: rgba(0,0,0,.58); --mk-block: rgba(0,0,0,.05); --mk-block2: rgba(0,0,0,.09); --mk-rand: rgba(0,0,0,.08); }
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

/* ---------- Ergänzungen (HasOS-Grundgerüst) ---------- */
.d-soll { flex: 1; text-align: center; font-size: 26px; font-weight: 600; }
.d-farben { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.d-farben button { width: 34px; height: 34px; border-radius: 50%; box-shadow: inset 0 0 0 2px rgba(255,255,255,.25); }
.d-farben button:active { transform: scale(.92); }
.fenster.p-hell { --mk-text: #1c1c1e; --mk-text2: rgba(0,0,0,.6); --mk-block: rgba(0,0,0,.05); --mk-block2: rgba(0,0,0,.09); --mk-rand: rgba(0,0,0,.08); }
.k-werte { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.k-wert { min-width: 0; padding: 10px 12px; border-radius: 16px; background: rgba(255,255,255,.06); display: flex; flex-direction: column; gap: 2px; }
.k-wert.breit { grid-column: span 2; flex-direction: row; align-items: center; gap: 10px; }
.k-wert .kw-lbl { font-size: 11.5px; color: var(--mk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.k-wert .kw-zahl { font-size: 24px; font-weight: 650; letter-spacing: -.02em; line-height: 1.1; white-space: nowrap; }
.k-wert .kw-zahl small { font-size: 13px; font-weight: 500; color: var(--mk-text2); margin-left: 3px; }
.k-wert .kw-unter { font-size: 12px; color: var(--mk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.k-wert .kw-unter.gut { color: var(--mk-gruen); }
.k-wert .mini { height: 5px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; margin-top: 6px; }
.k-wert .mini > i { display: block; height: 100%; border-radius: 4px; background: var(--mk-akzent); }
ha-card.kachel.hell .k-wert { background: rgba(0,0,0,.06); }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.tabs button { padding: 7px 13px; border-radius: 999px; background: var(--mk-block2); font-size: 13px; font-weight: 500; }
.tabs button.an { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.tabs .rechts { margin-left: auto; font-size: 12.5px; color: var(--mk-text2); }
.r-wert { min-width: 44px; text-align: right; font-size: 12.5px; color: var(--mk-text2); }
.p-kopf > .zu { margin-left: auto; }
.p-kurz + .zu { margin-left: 0; }
`;

const MK_EDITOR_CSS = `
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
.blk { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 12px; margin-bottom: 10px; overflow: hidden; background: var(--card-background-color); }
.blk.ziel { outline: 2px dashed var(--primary-color, #03a9f4); }
.blk.zieht { opacity: .4; }
.blk-kopf { display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: rgba(127,127,127,.08); }
.griff { cursor: grab; color: var(--secondary-text-color); display: grid; place-items: center; --mdc-icon-size: 20px; }
.blk-name { flex: 1; font-weight: 600; font-size: 14px; cursor: pointer; }
.blk-name small { font-weight: 400; color: var(--secondary-text-color); margin-left: 6px; }
.blk-inhalt { padding: 12px; }
.ib { flex: none; width: 32px; height: 32px; border-radius: 8px; border: 0; background: transparent; color: var(--primary-text-color); cursor: pointer; display: grid; place-items: center; --mdc-icon-size: 18px; }
.ib:hover { background: rgba(127,127,127,.15); }
.ib.rot { color: var(--error-color, #ff453a); }
.ein { border: 1px dashed var(--divider-color, rgba(127,127,127,.35)); border-radius: 10px; padding: 10px; margin-bottom: 8px; }
.ein-kopf { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; font-size: 12px; color: var(--secondary-text-color); }
.ein-kopf span { flex: 1; }
.knopf { padding: 9px 14px; border-radius: 10px; border: 0; cursor: pointer; background: var(--primary-color, #03a9f4); color: #fff; font: inherit; font-size: 14px; font-weight: 500; }
.knopf.zweit { background: rgba(127,127,127,.15); color: var(--primary-text-color); }
.knopf.klein { padding: 6px 10px; font-size: 12.5px; }
.neu { display: flex; gap: 8px; flex-wrap: wrap; }
.neu select { flex: 1; }
.hinweis { font-size: 12.5px; color: var(--secondary-text-color); margin: 0 0 10px; }
.liste-ed { margin-bottom: 12px; }
.lz { display: flex; gap: 6px; align-items: center; margin-bottom: 6px; }
.lz ha-entity-picker { flex: 1; }
`;

/* ---------------- Hilfsfunktionen ---------------- */

const mkClone = (o) => JSON.parse(JSON.stringify(o ?? null));
const mkEsc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mkOk = (s) => !!s && !["unavailable", "unknown"].includes(s.state);
const mkNum = (s) => {
  if (!mkOk(s)) return null;
  const v = parseFloat(s.state);
  return isNaN(v) ? null : v;
};
const mkDom = (e) => String(e || "").split(".")[0];
const mkName = (hass, e, eigen) => eigen || hass?.states?.[e]?.attributes?.friendly_name || e || "";
const mkFmt = (hass, s) => {
  if (!s) return "—";
  if (hass?.formatEntityState) {
    try { return hass.formatEntityState(s); } catch (e) { /* weiter */ }
  }
  const u = s.attributes?.unit_of_measurement;
  return s.state + (u ? " " + u : "");
};
const mkAttrFmt = (hass, s, a) => {
  if (hass?.formatEntityAttributeValue) {
    try { return hass.formatEntityAttributeValue(s, a); } catch (e) { /* weiter */ }
  }
  return String(s?.attributes?.[a] ?? "");
};
const mkRund = (v) => {
  if (v === null || v === undefined || isNaN(v)) return "—";
  const a = Math.abs(v);
  return (a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toLocaleString("de-DE");
};
const mkAn = (s) => !!s && ["on", "open", "opening", "closing", "playing", "paused", "unlocked", "home", "heat", "cool", "heat_cool", "dry", "fan_only"].includes(String(s.state).toLowerCase());

const MK_DOM_ICON = {
  switch: "mdi:toggle-switch", input_boolean: "mdi:toggle-switch", light: "mdi:lightbulb", fan: "mdi:fan",
  button: "mdi:gesture-tap-button", input_button: "mdi:gesture-tap-button", script: "mdi:script-text", scene: "mdi:palette",
  binary_sensor: "mdi:checkbox-blank-circle-outline", number: "mdi:ray-vertex", input_number: "mdi:ray-vertex", select: "mdi:format-list-bulleted",
  sensor: "mdi:eye", cover: "mdi:window-shutter", climate: "mdi:thermostat", media_player: "mdi:speaker", lock: "mdi:lock",
};

function mkZeit(t) {
  if (!t || isNaN(t)) return "—";
  const d = new Date(t), heute = new Date();
  const z = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const tage = Math.round((new Date(heute.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (tage === 0) return z;
  if (tage === 1) return `gestern ${z}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${z}`;
}
/* „seit 18 min“, „seit 3 h“, „seit gestern 10:24“ */
function mkSeit(t) {
  if (!t || isNaN(t)) return "";
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 1) return "gerade eben";
  if (min < 60) return `seit ${min} min`;
  if (min < 600) return `seit ${Math.floor(min / 60)} h ${min % 60 ? (min % 60) + " min" : ""}`.trim();
  return `seit ${mkZeit(t)}`;
}

/* Liniendiagramm aus Verlaufsdaten */
function mkGraphSvg(daten, stunden, o = {}) {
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
  const ein = o.einheit ? " " + mkEsc(o.einheit) : "";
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
    <div class="g-achse-y"><span>${mkRund(max)}</span><span>${mkRund(min)}</span></div>
    <div class="g-achse-x"><span>${zeitText(start)}</span><span>${zeitText(start + (ende - start) / 2)}</span><span>jetzt</span></div>
    <div class="g-werte"><span>Min <b>${mkRund(echtMin)}${ein}</b></span><span>Ø <b>${mkRund(mittel)}${ein}</b></span><span>Max <b>${mkRund(echtMax)}${ein}</b></span></div>
  </div>`;
}

/* Farben (Blöcke + Akzent) als CSS-Variablen */
function mkFarbVars(c) {
  const v = {};
  const b = hfBlock(c);
  if (b) v["--mk-blockbg"] = b;
  const a = hfAkzent(c);
  if (a) { v["--mk-akzent"] = a.farbe; v["--mk-akzent-text"] = a.text; }
  return v;
}

/* Bereiche (Räume) aus Home Assistant: [{ id, name, icon, entitaeten: [...] }] */
function mkBereiche(hass, passt) {
  const ents = hass?.entities || {}, devs = hass?.devices || {}, areas = hass?.areas || {};
  const map = new Map();
  Object.keys(hass?.states || {}).forEach((id) => {
    const r = ents[id];
    if (r && (r.hidden || r.entity_category)) return;
    if (!passt(id, hass.states[id])) return;
    const area = r?.area_id || (r?.device_id && devs[r.device_id]?.area_id) || "";
    if (!map.has(area)) map.set(area, []);
    map.get(area).push(id);
  });
  return [...map.entries()].map(([id, liste]) => ({ id, name: id ? areas[id]?.name || id : "Ohne Raum", icon: (id && areas[id]?.icon) || "", entitaeten: liste.sort() }))
    .sort((a, b) => (!a.id) - (!b.id) || a.name.localeCompare(b.name, "de"));
}

/* ---------------- Grundgerüst der Karte ---------------- */

const MK_F_LICHT_FARBE = (s) => {
  const rgb = s?.attributes?.rgb_color;
  return Array.isArray(rgb) && rgb.length >= 3 && s.state === "on" ? `rgb(${rgb.slice(0, 3).join(",")})` : "";
};

class MkBasis extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._verlauf = {};
    this._laed = {};
    this._busy = false;
  }

  /* Von der Karte zu füllen */
  get _css() { return ""; }
  get _farbenOpt() { return {}; }
  _norm(c) { return c; }
  _sammelnExtra() { return []; }
  _kachelUpdate() {}
  _kopfHtml() { return ""; }
  _vorRaster() { return ""; }
  _nachRaster() { return ""; }
  _kachelAktion() {}
  _klickExtra() { return false; }
  _popSigExtra() { return ""; }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    this._config = hfNorm(this._norm({ ...config, bloecke: Array.isArray(config.bloecke) ? config.bloecke : [] }));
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

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 6, rows: 4, min_columns: 3, min_rows: 3 }; }

  connectedCallback() {
    if (!this._ro && window.ResizeObserver) this._ro = new ResizeObserver(() => this._passenBald());
    this._ro?.observe(this);
    this._passenBald();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    this._schliessen(true);
  }

  _passenBald() {
    if (this._passenRaf) return;
    this._passenRaf = requestAnimationFrame(() => { this._passenRaf = null; this._passen(); });
  }

  /* Kachel an die Größe anpassen: Unwichtiges ausblenden (data-opt, höhere Zahl zuerst), dann skalieren */
  _passen() {
    const card = this.shadowRoot?.querySelector("ha-card.kachel");
    const inh = card?.querySelector(".inhalt");
    if (!inh) return;
    const opt = [...inh.querySelectorAll("[data-opt]")];
    opt.forEach((e) => (e.style.display = ""));
    inh.style.zoom = "";
    inh.style.height = "auto";
    const H = card.clientHeight, W = card.clientWidth;
    if (!H || !W) { inh.style.height = ""; return; }
    const nat = () => inh.scrollHeight;
    const breit = () => inh.scrollWidth <= W + 1;
    /* Höhe richtet sich nach dem Inhalt (z. B. Masonry): nichts tun */
    if (Math.abs(nat() - H) < 3) { inh.style.height = ""; return; }
    const stufen = [...new Set(opt.map((e) => +e.dataset.opt || 1))].sort((a, b) => b - a);
    for (const s of stufen) {
      if (nat() <= H / 0.88 && breit()) break;
      opt.filter((e) => (+e.dataset.opt || 1) === s).forEach((e) => (e.style.display = "none"));
    }
    let z = Math.max(0.55, Math.min(1.4, H / Math.max(1, nat())));
    const setzen = () => { inh.style.zoom = String(z); inh.style.height = `${H / z}px`; };
    setzen();
    for (let i = 0; i < 20 && z > 0.55 && (card.scrollHeight > H + 1 || card.scrollWidth > W + 1); i++) { z = Math.max(0.55, z - 0.05); setzen(); }
    this._z = z;
  }

  _sammeln() {
    const l = new Set(this._sammelnExtra());
    this._config.bloecke.forEach((b) => {
      if (b.entity) l.add(b.entity);
      (b.eintraege || []).forEach((e) => e && e.entity && l.add(e.entity));
    });
    return [...l].filter(Boolean);
  }

  _sig(liste) {
    const h = this._hass;
    return liste.map((e) => { const s = h.states[e]; return s ? s.state + "|" + s.last_updated : "-"; }).join(";");
  }

  _update() {
    if (!this._hass || !this._config) return;
    const sig = this._sig(this._entitaeten) + "|" + this._popSigExtra();
    if (sig !== this._kSig) {
      this._kSig = sig;
      if (this._kachelUpdate() !== false) this._passen();
    }
    if (this._pop) this._popUpdate();
  }

  /* ---------- Kachel ---------- */

  _kachelBauen() {
    this.shadowRoot.innerHTML = `<style>${this._css}</style><ha-card class="kachel"></ha-card>`;
    const card = this.shadowRoot.querySelector("ha-card");
    card.addEventListener("click", (e) => {
      if (e.target.closest("input")) return e.stopPropagation();
      const t = e.target.closest("[data-kakt]");
      if (t) {
        e.stopPropagation();
        return this._kachelAktion(t.dataset.kakt, t, e);
      }
      this._oeffnen();
    });
    card.addEventListener("change", (e) => { e.stopPropagation(); this._aenderung(e); });
    card.addEventListener("pointerdown", (e) => { if (e.target.matches("input[type=range]")) { e.stopPropagation(); this._busyK = true; } });
    card.addEventListener("input", (e) => this._regler(e));
  }

  /* Hintergrund, Klassen und Farbvariablen der Kachel setzen */
  _kachelStil(card, o = {}) {
    const c = this._config;
    const k = hfKachel(c, { ...this._farbenOpt, ...o });
    card.style.background = k.bg;
    card.classList.toggle("hell", !!k.hell);
    card.classList.toggle("mit-bild", k.art === "bild" && !!c.kachel_bild);
    Object.entries({ "--mk-akzent": null, "--mk-akzent-text": null, ...mkFarbVars(c) }).forEach(([n, v]) => (v ? card.style.setProperty(n, v) : card.style.removeProperty(n)));
    return k;
  }

  /* ---------- Pop-up ---------- */

  _oeffnen(nachher) {
    if (this._pop) { if (nachher) nachher(); return; }
    const host = document.createElement("div");
    host.className = this.localName + "-popup";
    const sr = host.attachShadow({ mode: "open" });
    const c = this._config, pop = hfPopup(c);
    const breite = parseInt(c.popup_breite) || this._popupBreite || 1100;
    let ovStil = Object.entries(mkFarbVars(c)).map(([k, v]) => `${k}:${v};`).join(""), fStil = `--pb:${breite}px;`, fKlasse = "";
    if (pop.farbe) ovStil += `--mk-bg:${pop.farbe};`;
    else if (pop.bild) { fStil += `background:${pop.bild};`; fKlasse = "mit-bild"; }
    sr.innerHTML = `
      <style>${this._css}</style>
      <div class="overlay" style="${ovStil}">
        <div class="fenster ${fKlasse} ${pop.hell ? "p-hell" : ""}" style="${fStil}">
          <div class="p-kopf"></div>
          <div class="p-body"><div class="vor-raster"></div><div class="raster ${hfBlockHell(c) ? "bl-hell" : ""}"></div><div class="nach-raster"></div></div>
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
    sr.addEventListener("input", (e) => this._regler(e));
    sr.addEventListener("pointerdown", (e) => { if (e.target.matches("input[type=range]")) this._busy = true; });
    this._los = () => {
      if (this._busyK) { this._busyK = false; setTimeout(() => { this._kSig = null; this._update(); }, 400); }
      if (this._busy) { this._busy = false; setTimeout(() => this._popUpdate(true), 400); }
    };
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
    if (nachher) nachher();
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
    const sig = this._sig(this._entitaeten) + "|" + (this._detail ? this._sig([this._detail.ent]) : "") + "|" + this._popSigExtra();
    if (!erzwingen && sig === this._popSig) return;
    this._popSig = sig;
    const c = this._config;
    const body = this._pop.querySelector(".p-body");
    const scroll = body.scrollTop;
    this._pop.querySelector(".p-kopf").innerHTML = `${this._kopfHtml()}<button class="zu" data-akt="zu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;
    this._pop.querySelector(".vor-raster").innerHTML = this._vorRaster();
    this._pop.querySelector(".raster").innerHTML = this._rasterHtml();
    this._pop.querySelector(".nach-raster").innerHTML = this._nachRaster();
    body.scrollTop = scroll;
    if (this._detail) this._detailRender();
    void c;
  }

  _rasterHtml() {
    return this._config.bloecke.map((b, i) => this._block(b, i)).join("") || `<div class="block w4"><div class="b-leer">Noch keine Blöcke. Im Editor unter „Pop-up-Blöcke“ hinzufügen.</div></div>`;
  }

  _block(b, i) {
    const breite = Math.min(4, Math.max(1, parseInt(b.breite) || 1));
    const hoehe = Math.min(3, Math.max(1, parseInt(b.hoehe) || 1));
    const kl = `block w${breite} h${hoehe} t-${b.typ}`;
    const titel = (rechts = "") => (b.titel ? `<div class="b-titel"><span>${mkEsc(b.titel)}</span>${rechts}</div>` : "");
    const f = this[`_b_${b.typ}`];
    if (!f) return `<div class="${kl}">${titel()}<div class="b-leer">Unbekannter Typ: ${mkEsc(b.typ)}</div></div>`;
    return f.call(this, b, i, kl, titel);
  }

  /* Attribut zum Öffnen des Detail-Pop-ups */
  _det(ent, name, icon) {
    if (!ent) return "";
    return `data-detail="${mkEsc(ent)}"${name ? ` data-dname="${mkEsc(name)}"` : ""}${icon ? ` data-dicon="${mkEsc(icon)}"` : ""}`;
  }

  _wert(s) {
    if (!s) return "—";
    if (s.attributes?.device_class === "timestamp") {
      const t = new Date(s.state).getTime();
      if (!isNaN(t)) return mkZeit(t);
    }
    return mkFmt(this._hass, s);
  }

  _zeile(e, extraKl = "") {
    const h = this._hass, s = h.states[e.entity];
    const dom = mkDom(e.entity);
    const icon = e.icon || s?.attributes?.icon || MK_DOM_ICON[dom] || "mdi:information-outline";
    let kl = extraKl;
    if (s && ["switch", "input_boolean", "light", "fan"].includes(dom) && mkAn(s)) kl += " an";
    return `<div class="zeile ${kl} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
      <ha-icon icon="${mkEsc(icon)}"></ha-icon>
      <div class="z-name">${mkEsc(mkName(h, e.entity, e.name))}</div>
      <div class="z-wert">${s ? mkEsc(this._wert(s)) : "—"}</div>
    </div>`;
  }

  _b_liste(b, i, kl, titel) {
    const liste = (b.eintraege || []).filter((e) => e.entity).map((e) => this._zeile(e)).join("");
    return `<div class="${kl}">${titel()}<div class="liste">${liste || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
  }

  _b_werte(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || MK_DOM_ICON[mkDom(e.entity)] || "mdi:information-outline";
      return `<div class="wert ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <ha-icon icon="${mkEsc(icon)}"></ha-icon>
        <div class="w-name">${mkEsc(mkName(h, e.entity, e.name))}</div>
        <div class="w-wert">${s ? mkEsc(mkFmt(h, s)) : "—"}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="werte">${html || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
  }

  _b_schalter(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const an = mkAn(s);
      const icon = e.icon || s?.attributes?.icon || MK_DOM_ICON[mkDom(e.entity)] || "mdi:power";
      return `<div class="schalter ${an ? "an" : ""} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <button class="s-ikon" data-akt="toggle" data-ent="${mkEsc(e.entity)}"><ha-icon icon="${mkEsc(icon)}"></ha-icon></button>
        <div class="z-name">${mkEsc(mkName(h, e.entity, e.name))}<small>${s ? mkEsc(mkFmt(h, s)) : "nicht gefunden"}</small></div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="schalter-liste">${html || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
  }

  _b_tasten(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || MK_DOM_ICON[mkDom(e.entity)] || "mdi:gesture-tap-button";
      return `<button class="taste ${s ? "" : "fehlt"}" data-akt="taste" data-i="${i}" data-j="${j}"><ha-icon icon="${mkEsc(icon)}"></ha-icon>${mkEsc(mkName(h, e.entity, e.name))}</button>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="tasten">${html || `<div class="b-leer">Keine Einträge</div>`}</div></div>`;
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
    const r = (D.art && this[`_d_${D.art}`] ? this[`_d_${D.art}`](D) : null) || this._d_ent(D);
    if (!r) return this._detailZu();
    const neu = D.neu;
    D.neu = false;
    const scroll = host.querySelector(".d-inhalt")?.scrollTop || 0;
    host.innerHTML = `
      <div class="detail ${neu ? "" : "sichtbar"}">
        <div class="d-box ${r.breit || ""} ${hfBlockHell(this._config) ? "bl-hell" : ""}" style="--sf:${r.farbe || "var(--mk-akzent)"}">
          <div class="d-kopf">
            <div class="ikon"><ha-icon icon="${mkEsc(r.icon)}"></ha-icon></div>
            <div class="kopf-text"><div class="name">${mkEsc(r.titel)}</div><div class="status">${r.unter || ""}</div></div>
            <button class="zu" data-akt="dzu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
          <div class="d-inhalt">${r.html}</div>
        </div>
      </div>`;
    if (neu) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelector(".detail")?.classList.add("sichtbar")));
    const inh = host.querySelector(".d-inhalt");
    if (inh) inh.scrollTop = scroll;
  }

  _regelHtml(akt, ent, min, max, step, v, einheit = "") {
    return `<div class="d-regler">
        <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-akt="${akt}" data-ent="${mkEsc(ent)}" data-einheit="${mkEsc(einheit)}" style="--v:${((v - min) / ((max - min) || 1)) * 100}%">
      </div>`;
  }

  /* Detail einer beliebigen Entität: Steuerung je nach Art, Verlauf, Attribute */
  _d_ent(D) {
    const h = this._hass, ent = D.ent, s = h.states[ent];
    if (!s) return { titel: D.name || ent, icon: D.icon || "mdi:help-circle-outline", unter: "nicht gefunden", html: `<div class="d-lade">Entität „${mkEsc(ent)}“ nicht gefunden</div>` };
    const dom = mkDom(ent), a = s.attributes || {};
    const icon = D.icon || a.icon || MK_DOM_ICON[dom] || "mdi:information-outline";
    const seit = mkSeit(new Date(s.last_changed).getTime());
    const zahl = dom === "sensor" && !isNaN(parseFloat(s.state)) && isFinite(s.state) && a.device_class !== "timestamp";
    let oben = "", farbe = "var(--mk-akzent)", breit = zahl ? "mittel" : "";
    const e = mkEsc(ent);
    if (["switch", "input_boolean", "light", "fan", "siren"].includes(dom)) {
      const an = mkAn(s);
      const lf = dom === "light" ? MK_F_LICHT_FARBE(s) : "";
      const stil = lf ? ` style="background:${lf};color:#1c1c1e;box-shadow:0 0 40px ${lf}"` : "";
      oben = `<div class="d-gross">
        <button class="d-rund ${an ? "an" : ""}"${stil} data-akt="toggle" data-ent="${e}"><ha-icon icon="${mkEsc(icon)}"></ha-icon></button>
        <div class="d-wert live-wert">${mkEsc(an && dom === "light" && a.brightness != null ? Math.round(a.brightness / 2.55) + " %" : mkFmt(h, s))}</div><div class="d-unter">Antippen zum Schalten · ${mkEsc(seit)}</div>
      </div>`;
      if (dom === "light" && (a.supported_color_modes || []).some((m) => m !== "onoff")) {
        const v = an && a.brightness != null ? Math.round(a.brightness / 2.55) : 0;
        oben += `<div class="d-sek">Helligkeit</div>${this._regelHtml("hell", ent, 1, 100, 1, v || 1, "%")}`;
        if ((a.supported_color_modes || []).some((m) => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(m))) {
          const farben = [["#ffb46b", "Warm"], ["#ffffff", "Weiß"], ["#ff4d4d", "Rot"], ["#ff9f0a", "Orange"], ["#34c759", "Grün"], ["#0a9be8", "Blau"], ["#af52de", "Lila"], ["#ff5ab4", "Pink"]];
          oben += `<div class="d-sek">Farbe</div><div class="d-farben">${farben.map(([f, n]) => `<button style="background:${f}" title="${n}" data-akt="lichtfarbe" data-ent="${e}" data-v="${f}"></button>`).join("")}</div>`;
        }
      }
      if (dom === "fan" && a.percentage != null) oben += `<div class="d-sek">Stufe</div>${this._regelHtml("luefter", ent, 0, 100, a.percentage_step || 1, a.percentage || 0, "%")}`;
    } else if (dom === "cover") {
      const pos = a.current_position;
      const offen = s.state !== "closed";
      oben = `<div class="d-gross">
        <div class="d-rund ${offen ? "offen" : ""}"><ha-icon icon="${mkEsc(icon)}"></ha-icon></div>
        <div class="d-wert live-wert">${pos != null ? pos + " %" : mkEsc(mkFmt(h, s))}</div><div class="d-unter">${mkEsc(mkFmt(h, s))} · ${mkEsc(seit)}</div></div>
        <div class="d-knoepfe">
          <button data-akt="cover" data-dienst="open_cover" data-ent="${e}"><ha-icon icon="mdi:arrow-up"></ha-icon>Auf</button>
          <button data-akt="cover" data-dienst="stop_cover" data-ent="${e}"><ha-icon icon="mdi:stop"></ha-icon>Stopp</button>
          <button data-akt="cover" data-dienst="close_cover" data-ent="${e}"><ha-icon icon="mdi:arrow-down"></ha-icon>Zu</button>
        </div>
        ${pos != null ? `<div class="d-sek">Position</div>${this._regelHtml("pos", ent, 0, 100, 1, pos, "%")}` : ""}`;
    } else if (dom === "climate") {
      const ist = a.current_temperature, soll = a.temperature;
      const step = a.target_temp_step || 0.5;
      const heizt = ["heating", "cooling"].includes(a.hvac_action);
      farbe = a.hvac_action === "heating" ? "var(--mk-orange)" : a.hvac_action === "cooling" ? "var(--mk-blau)" : "var(--mk-akzent)";
      oben = `<div class="d-gross">
        <div class="d-rund ${heizt ? "an" : ""}" ${heizt ? `style="background:${farbe};color:#1c1c1e"` : ""}><ha-icon icon="${mkEsc(icon)}"></ha-icon></div>
        <div class="d-wert">${ist != null ? mkRund(ist) + " °C" : "—"}</div>
        <div class="d-unter">${mkEsc(mkFmt(h, s))}${a.hvac_action ? " · " + mkEsc(mkAttrFmt(h, s, "hvac_action")) : ""}</div></div>
        ${soll != null ? `<div class="d-sek">Solltemperatur</div><div class="d-regler">
          <button class="d-knopf" data-akt="temp" data-ent="${e}" data-d="${-step}">−</button>
          <div class="d-soll">${mkRund(soll)} °C</div>
          <button class="d-knopf" data-akt="temp" data-ent="${e}" data-d="${step}">+</button></div>` : ""}
        ${(a.hvac_modes || []).length ? `<div class="d-chips">${a.hvac_modes.map((m) => `<button class="${m === s.state ? "an" : ""}" data-akt="hvac" data-ent="${e}" data-v="${mkEsc(m)}">${mkEsc(h.formatEntityState ? h.formatEntityState({ ...s, state: m }) : m)}</button>`).join("")}</div>` : ""}`;
      breit = "mittel";
    } else if (dom === "lock") {
      const zu = s.state === "locked";
      oben = `<div class="d-gross">
        <button class="d-rund ${zu ? "" : "offen"}" data-akt="schloss" data-ent="${e}"><ha-icon icon="${zu ? "mdi:lock" : "mdi:lock-open-variant"}"></ha-icon></button>
        <div class="d-wert">${mkEsc(mkFmt(h, s))}</div><div class="d-unter">Antippen zum ${zu ? "Aufschließen" : "Abschließen"}</div></div>`;
    } else if (dom === "media_player") {
      const an = !["off", "standby", "unavailable", "unknown"].includes(s.state);
      oben = `<div class="d-gross">
        <button class="d-rund ${an ? "an" : ""}" data-akt="power" data-ent="${e}"><ha-icon icon="${mkEsc(icon)}"></ha-icon></button>
        <div class="d-wert">${mkEsc(a.media_title || mkFmt(h, s))}</div><div class="d-unter">${mkEsc(a.media_artist || a.source || seit)}</div></div>
        ${a.volume_level != null ? `<div class="d-sek">Lautstärke</div>${this._regelHtml("vol", ent, 0, 100, 1, Math.round(a.volume_level * 100), "%")}` : ""}
        ${(a.source_list || []).length ? `<div class="d-sek">Quelle</div><div class="d-chips">${a.source_list.map((q) => `<button class="${q === a.source ? "an" : ""}" data-akt="quelle" data-ent="${e}" data-v="${mkEsc(q)}">${mkEsc(q)}</button>`).join("")}</div>` : ""}`;
      breit = "mittel";
    } else if (["number", "input_number"].includes(dom)) {
      const min = parseFloat(a.min) || 0, max = parseFloat(a.max) || 100, step = parseFloat(a.step) || 1;
      const v = parseFloat(s.state) || 0;
      oben = `<div class="d-gross"><div class="d-wert live-wert">${mkRund(v)}${a.unit_of_measurement ? " " + mkEsc(a.unit_of_measurement) : ""}</div></div>
        ${this._regelHtml("zahl", ent, min, max, step, v, a.unit_of_measurement || "")}`;
      breit = "mittel";
    } else if (["select", "input_select"].includes(dom)) {
      oben = `<div class="d-gross"><div class="d-wert">${mkEsc(mkFmt(h, s))}</div></div>
        <div class="d-chips">${(a.options || []).map((o) => `<button class="${o === s.state ? "an" : ""}" data-akt="option" data-ent="${e}" data-v="${mkEsc(o)}">${mkEsc(h.formatEntityState ? h.formatEntityState({ ...s, state: o }) : o)}</button>`).join("")}</div>`;
    } else if (["button", "input_button", "script", "scene"].includes(dom)) {
      oben = `<div class="d-gross">
        <button class="d-rund" data-akt="druecken" data-ent="${e}"><ha-icon icon="${mkEsc(icon)}"></ha-icon></button>
        <div class="d-unter">Antippen zum Ausführen</div></div>`;
    } else {
      const offen = dom === "binary_sensor" && s.state === "on" && /door|window|opening|garage/.test(a.device_class || "");
      if (offen) farbe = "var(--mk-orange)";
      oben = `<div class="d-gross">${dom === "binary_sensor" ? `<div class="d-rund ${offen ? "offen" : ""}"><ha-icon icon="${mkEsc(icon)}"></ha-icon></div>` : ""}<div class="d-wert">${mkEsc(this._wert(s))}</div>
        <div class="d-unter">${mkEsc(seit)}</div></div>`;
    }
    return {
      titel: mkName(h, ent, D.name), icon, farbe, breit,
      unter: mkEsc(`${this._wert(s)} · ${seit}`),
      html: `${oben}${this._graph(ent, zahl)}${this._attrListe(s)}${this._mehrKnopf(ent)}`,
    };
  }

  _mehrKnopf(ent) {
    return ent && this._hass.states[ent]
      ? `<button class="mehr" data-akt="mehr" data-ent="${mkEsc(ent)}"><ha-icon icon="mdi:open-in-new"></ha-icon>In Home Assistant öffnen</button>`
      : "";
  }

  _attrListe(s) {
    const weg = new Set(["friendly_name", "icon", "entity_picture", "entity_picture_local", "attribution", "device_class", "unit_of_measurement", "state_class", "supported_features",
      "access_token", "options", "hvac_modes", "preset_modes", "fan_modes", "swing_modes", "min_temp", "max_temp", "target_temp_step", "min", "max", "step", "mode", "editable", "id", "code_format", "changed_by",
      "supported_color_modes", "min_color_temp_kelvin", "max_color_temp_kelvin", "min_mireds", "max_mireds", "effect_list", "source_list", "sound_mode_list", "group_members", "media_position_updated_at", "brightness", "color_mode", "color_temp_kelvin", "color_temp", "current_position", "percentage", "percentage_step", "volume_level", "is_volume_muted", "media_position", "media_duration", "entity_picture_local"]);
    if (mkDom(s?.entity_id) === "climate") ["current_temperature", "temperature", "hvac_action", "target_temp_high", "target_temp_low"].forEach((k) => weg.add(k));
    const zeilen = [];
    Object.entries(s?.attributes || {}).forEach(([k, v]) => {
      if (weg.has(k) || v === null || v === "" || typeof v === "object") return;
      let txt = mkAttrFmt(this._hass, s, k);
      if (typeof v === "boolean" && txt === String(v)) txt = v ? "Ja" : "Nein";
      let name = k.replace(/_/g, " ");
      if (this._hass.formatEntityAttributeName) { try { name = this._hass.formatEntityAttributeName(s, k); } catch (e) { /* weiter */ } }
      zeilen.push([name, txt]);
    });
    if (!zeilen.length) return "";
    return `<div class="d-attr">${zeilen.slice(0, 12).map(([k, v]) => `<div><span>${mkEsc(k)}</span><b title="${mkEsc(v)}">${mkEsc(v)}</b></div>`).join("")}</div>`;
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
    else inhalt = mkGraphSvg(c.d, std, { farbe: "var(--sf)", einheit });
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
      <div class="zl ${k === 0 ? "jetzt" : ""}"><span class="zl-punkt"></span><span class="zl-wert">${mkEsc(text(p.s))}</span><span class="zl-zeit">${k === 0 ? "seit " : ""}${mkZeit(p.t)}</span></div>`).join("")}</div>`;
  }

  /* ---------- Bedienung ---------- */

  _klick(e) {
    if (e.target.classList?.contains("detail")) return this._detailZu();
    if (e.target.closest("input")) return;
    const b = e.target.closest("[data-akt]");
    if (!b) {
      const d = e.target.closest("[data-detail]");
      if (d) this._detailOeffnen(d.dataset.detail, d.dataset.dname, d.dataset.dicon, d.dataset.dart || "");
      return;
    }
    e.stopPropagation();
    const a = b.dataset.akt, ent = b.dataset.ent, h = this._hass, c = this._config;
    if (this._klickExtra(a, b, ent)) return;
    if (a === "zu") return this._schliessen();
    if (a === "dzu") return this._detailZu();
    if (a === "dbereich") { this._detail.h = +b.dataset.h; return this._detailRender(); }
    if (a === "mehr") {
      this._schliessen();
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
      return;
    }
    if (a === "toggle") return this._toggle(ent);
    if (a === "cover") return h.callService("cover", b.dataset.dienst, { entity_id: ent });
    if (a === "schloss") return h.states[ent]?.state === "locked"
      ? this._frage(`„${mkName(h, ent)}“ aufschließen?`, () => h.callService("lock", "unlock", { entity_id: ent }))
      : h.callService("lock", "lock", { entity_id: ent });
    if (a === "power") {
      const s = h.states[ent];
      return h.callService("media_player", ["off", "standby"].includes(s?.state) ? "turn_on" : "turn_off", { entity_id: ent });
    }
    if (a === "quelle") return h.callService("media_player", "select_source", { entity_id: ent, source: b.dataset.v });
    if (a === "lichtfarbe") return h.callService("light", "turn_on", { entity_id: ent, rgb_color: hfRgb(b.dataset.v) });
    if (a === "temp") {
      const s = h.states[ent], soll = parseFloat(s?.attributes?.temperature);
      if (isNaN(soll)) return;
      return h.callService("climate", "set_temperature", { entity_id: ent, temperature: Math.round((soll + parseFloat(b.dataset.d)) * 10) / 10 });
    }
    if (a === "hvac") return h.callService("climate", "set_hvac_mode", { entity_id: ent, hvac_mode: b.dataset.v });
    if (a === "option") {
      const dom = mkDom(ent) === "input_select" ? "input_select" : "select";
      return h.callService(dom, "select_option", { entity_id: ent, option: b.dataset.v });
    }
    if (a === "druecken") return this._druecken(ent);
    if (a === "taste") {
      const en = c.bloecke[+b.dataset.i]?.eintraege?.[+b.dataset.j];
      if (!en) return;
      if (en.bestaetigen) return this._frage(`„${mkName(h, en.entity, en.name)}“ ausführen?`, () => this._druecken(en.entity));
      return this._druecken(en.entity);
    }
    if (a === "ja") { const f = this._frageFn; this._frageZu(); if (f) f(); return; }
    if (a === "nein") return this._frageZu();
  }

  _toggle(ent) {
    const dom = mkDom(ent);
    if (dom === "cover") return this._hass.callService("cover", "toggle", { entity_id: ent });
    if (dom === "media_player") return this._hass.callService("media_player", "toggle", { entity_id: ent });
    return this._hass.callService("homeassistant", "toggle", { entity_id: ent });
  }

  /* Live-Anzeige beim Ziehen eines Reglers */
  _regler(e) {
    if (!e.target.matches("input[type=range]")) return;
    const t = e.target, min = parseFloat(t.min) || 0, max = parseFloat(t.max) || 100;
    t.style.setProperty("--v", ((t.value - min) / ((max - min) || 1)) * 100 + "%");
    const w = t.closest(".d-inhalt")?.querySelector(".live-wert");
    if (w) w.textContent = `${mkRund(parseFloat(t.value))}${t.dataset.einheit ? " " + t.dataset.einheit : ""}`;
    const l = t.parentElement?.querySelector(".r-wert");
    if (l) l.textContent = `${Math.round(t.value)}${t.dataset.einheit ? " " + t.dataset.einheit : ""}`;
  }

  _aenderung(e) {
    const t = e.target, akt = t.dataset?.akt, ent = t.dataset?.ent, h = this._hass;
    if (!akt || !ent || !h) return;
    const v = parseFloat(t.value);
    if (akt === "zahl") h.callService(mkDom(ent), "set_value", { entity_id: ent, value: v });
    else if (akt === "hell") h.callService("light", "turn_on", { entity_id: ent, brightness_pct: v });
    else if (akt === "luefter") h.callService("fan", "set_percentage", { entity_id: ent, percentage: v });
    else if (akt === "pos") h.callService("cover", "set_cover_position", { entity_id: ent, position: v });
    else if (akt === "vol") h.callService("media_player", "volume_set", { entity_id: ent, volume_level: v / 100 });
    else if (akt === "seek") h.callService("media_player", "media_seek", { entity_id: ent, seek_position: v });
    else this._aenderungExtra?.(t, akt, ent, v);
  }

  _druecken(ent) {
    const dom = mkDom(ent), h = this._hass;
    if (dom === "button" || dom === "input_button") return h.callService(dom, "press", { entity_id: ent });
    if (dom === "script" || dom === "scene") return h.callService(dom, "turn_on", { entity_id: ent });
    return h.callService("homeassistant", "toggle", { entity_id: ent });
  }

  _frage(text, fn) {
    if (!this._pop) return this._oeffnen(() => this._frage(text, fn));
    this._frageFn = fn;
    this._pop.querySelector(".frage-host").innerHTML = `
      <div class="frage"><div class="frage-box">
        <ha-icon icon="mdi:help-circle-outline"></ha-icon>
        <div class="frage-text">${mkEsc(text)}</div>
        <div class="frage-knoepfe"><button data-akt="nein">Abbrechen</button><button class="ja" data-akt="ja">Ja</button></div>
      </div></div>`;
  }

  _frageZu() {
    this._frageFn = null;
    if (this._pop) this._pop.querySelector(".frage-host").innerHTML = "";
  }
}

/* ---------------- Editor-Grundgerüst ---------------- */

class MkBasisEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._auf = new Set();
  }

  /* Von der Karte zu füllen */
  get _typen() { return {}; }
  get _mitEintraegen() { return []; }
  get _farbenOpt() { return {}; }
  _oben() { return ""; }
  _blockExtra() { return ""; }
  _eintragFelder(b, i, j) {
    const p = `bloecke.${i}.eintraege.${j}`;
    return `<div class="reihe">${this._pick(`${p}.entity`, "Entität")}</div>
      <div class="reihe klein">${this._txt(`${p}.name`, "Name")}${this._txt(`${p}.icon`, "Icon", "text", "mdi:…")}</div>
      ${b.typ === "tasten" ? this._cb(`${p}.bestaetigen`, "Rückfrage vor dem Ausführen") : ""}`;
  }
  _neuerBlock(typ) { return { typ, titel: (this._typen[typ] || typ).replace(/ \(.*\)$/, ""), breite: 2, hoehe: 1, ...(this._mitEintraegen.includes(typ) ? { eintraege: [{ entity: "" }] } : {}) }; }
  _neuerEintrag() { return { entity: "" }; }
  _fuellen() { return false; }
  _aktionExtra() { return undefined; }
  _verdrahtenExtra() {}
  _nachPick() {}

  setConfig(config) {
    const neu = mkClone(config);
    if (this._config && JSON.stringify(neu) === JSON.stringify(this._config)) return;
    this._config = neu;
    if (!Array.isArray(this._config.bloecke)) this._config.bloecke = [];
    this._render();
  }

  set hass(hass) {
    const erst = !this._hass;
    this._hass = hass;
    this.shadowRoot.querySelectorAll("ha-entity-picker").forEach((p) => (p.hass = hass));
    if (this._farben) this._farben.hass = hass;
    if (erst) this._render();
  }

  connectedCallback() { this._helfer(); }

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
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: mkClone(this._config) }, bubbles: true, composed: true }));
  }

  _get(pfad) { return pfad.split(".").reduce((o, k) => (o == null ? undefined : o[k]), this._config); }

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

  /* Bausteine */
  _pick(p, l, doms) { return `<ha-entity-picker data-p="${p}" data-l="${mkEsc(l)}"${doms ? ` data-doms="${doms.join(",")}"` : ""}></ha-entity-picker>`; }
  _txt(p, l, typ = "text", ph = "") {
    return `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === "zahl" ? "number" : "text"}" ${typ === "zahl" ? 'step="any"' : ""} value="${mkEsc(this._get(p) ?? "")}" placeholder="${mkEsc(ph)}"></label>`;
  }
  _sel(p, l, opts, std) {
    const v = String(this._get(p) ?? std);
    return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="zahl">${opts.map((o) => `<option value="${o}" ${String(o) === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
  }
  _wahl(p, l, opts, std) {
    const v = String(this._get(p) ?? std);
    return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="text">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? "selected" : ""}>${mkEsc(t)}</option>`).join("")}</select></label>`;
  }
  _cb(p, l, std = false) {
    const v = this._get(p);
    return `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${(v === undefined ? std : v) ? "checked" : ""}>${l}</label>`;
  }
  _ib(akt, icon, i, j = "", extra = "", p = "") { return `<button class="ib ${extra}" data-akt="${akt}" data-i="${i}" data-j="${j}" data-p="${p}" title=""><ha-icon icon="${icon}"></ha-icon></button>`; }
  /* Liste von Entitäten (z. B. mehrere PV-Sensoren) */
  _liste(p, l, doms, knopf = "+ Entität hinzufügen") {
    const arr = Array.isArray(this._get(p)) ? this._get(p) : [];
    return `<div class="liste-ed"><div class="hinweis" style="margin:0 0 6px">${l}</div>
      ${arr.map((x, j) => `<div class="lz">${this._pick(`${p}.${j}`, `${l.replace(/ \(.*\)$/, "")} ${j + 1}`, doms)}${this._ib("lWeg", "mdi:delete-outline", "", j, "rot", p)}</div>`).join("")}
      <button class="knopf zweit klein" data-akt="lNeu" data-p="${p}">${knopf}</button></div>`;
  }
  /* Haken-Liste für Schlüssel (z. B. Werte auf der Kachel), Reihenfolge = Reihenfolge der Haken */
  _haken(p, alle, std = []) {
    const an = Array.isArray(this._get(p)) ? this._get(p) : std;
    return `<div class="infos">${[...an.filter((k) => alle[k]), ...Object.keys(alle).filter((k) => !an.includes(k))].map((k) =>
      `<label><input type="checkbox" data-haken="${p}" data-k="${k}" ${an.includes(k) ? "checked" : ""}>${mkEsc(alle[k])}</label>`).join("")}</div>`;
  }

  _render() {
    if (!this._config) return;
    const c = this._config;
    const bloecke = c.bloecke.map((b, i) => {
      const offen = this._auf.has(i);
      const p = `bloecke.${i}`;
      let inhalt = "";
      if (offen) {
        inhalt = `<div class="blk-inhalt">
          <div class="reihe klein">
            <label class="f"><span>Typ</span><select data-p="${p}.typ" data-typ="text">${Object.entries(this._typen).map(([k, v]) => `<option value="${k}" ${k === b.typ ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            ${this._txt(`${p}.titel`, "Titel")}
            ${this._sel(`${p}.breite`, "Breite (Spalten)", [1, 2, 3, 4], 1)}
            ${this._sel(`${p}.hoehe`, "Höhe (Reihen)", [1, 2, 3], 1)}
          </div>${this._blockExtra(b, i, p)}`;
        if (this._mitEintraegen.includes(b.typ)) {
          (b.eintraege || []).forEach((e, j) => {
            inhalt += `<div class="ein"><div class="ein-kopf"><span>Eintrag ${j + 1}</span>
              ${this._ib("eHoch", "mdi:arrow-up", i, j)}${this._ib("eRunter", "mdi:arrow-down", i, j)}${this._ib("eWeg", "mdi:delete-outline", i, j, "rot")}</div>
              ${this._eintragFelder(b, i, j)}</div>`;
          });
          inhalt += `<div class="neu"><button class="knopf zweit" data-akt="eNeu" data-i="${i}">+ Eintrag hinzufügen</button>
            ${this._kannFuellen?.(b) ? `<button class="knopf zweit" data-akt="eSuchen" data-i="${i}">Automatisch füllen</button>` : ""}</div>`;
        }
        inhalt += `</div>`;
      }
      const n = (b.eintraege || []).filter((e) => e && e.entity).length;
      return `<div class="blk" data-blk="${i}">
        <div class="blk-kopf" draggable="true" data-zieh="${i}">
          <span class="griff" title="Ziehen zum Verschieben"><ha-icon icon="mdi:drag"></ha-icon></span>
          ${this._ib("auf", offen ? "mdi:chevron-down" : "mdi:chevron-right", i)}
          <span class="blk-name" data-akt="auf" data-i="${i}">${mkEsc(b.titel || this._typen[b.typ] || b.typ)}<small>${mkEsc(this._typen[b.typ] || b.typ)} · ${b.breite || 1}×${b.hoehe || 1}${this._mitEintraegen.includes(b.typ) ? ` · ${n} Einträge` : ""}</small></span>
          ${this._ib("bHoch", "mdi:arrow-up", i)}${this._ib("bRunter", "mdi:arrow-down", i)}${this._ib("bKopie", "mdi:content-copy", i)}${this._ib("bWeg", "mdi:delete-outline", i, "", "rot")}
        </div>${inhalt}</div>`;
    }).join("");

    this.shadowRoot.innerHTML = `<style>${MK_EDITOR_CSS}</style>
      ${this._oben()}
      <div class="abschnitt" id="farben"></div>
      <div class="abschnitt">
        <h3>Pop-up-Blöcke</h3>
        <p class="hinweis">Reihenfolge mit Ziehen (≡) oder den Pfeilen ändern. Das Pop-up hat 4 Spalten; die Blöcke füllen Lücken automatisch auf.</p>
        ${bloecke}
        <div class="neu">
          <select id="neuTyp">${Object.entries(this._typen).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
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
        this._nachPick(el.dataset.p, v);
        this._senden();
      });
    });
    const lesen = (el) => {
      if (el.dataset.typ === "bool") return el.checked;
      if (el.dataset.typ === "zahl") return el.value === "" ? "" : parseFloat(String(el.value).replace(",", "."));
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
    this.shadowRoot.querySelectorAll("input[data-haken]").forEach((el) => el.addEventListener("change", () => {
      const p = el.dataset.haken, k = el.dataset.k;
      const alt = Array.isArray(this._get(p)) ? this._get(p) : [...this.shadowRoot.querySelectorAll(`input[data-haken="${p}"]`)].filter((x) => x !== el && x.checked).map((x) => x.dataset.k);
      const l = alt.filter((x) => x !== k);
      if (el.checked) l.push(k);
      this._set(p, l);
      this._senden();
      this._render();
    }));
    this.shadowRoot.querySelectorAll("[data-akt]").forEach((el) => el.addEventListener("click", () => this._aktion(el)));
    this._verdrahtenExtra();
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
        hfUebernehmenIn(this._config, e.detail.werte, this._farbenOpt);
        this._senden();
      });
    }
    this._farben.optionen = this._farbenOpt;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    ziel.appendChild(this._farben);
  }

  _typWechsel(i) {
    const b = this._config.bloecke[i];
    if (!this._mitEintraegen.includes(b.typ)) delete b.eintraege;
    else if (!Array.isArray(b.eintraege)) { b.eintraege = []; this._fuellen(b); }
  }

  _aktion(el) {
    const a = el.dataset.akt, i = +el.dataset.i, j = +el.dataset.j;
    const bl = this._config.bloecke;
    const tausch = (arr, x, y) => { if (!arr || y < 0 || y >= arr.length) return false; [arr[x], arr[y]] = [arr[y], arr[x]]; return true; };
    const extra = this._aktionExtra(a, el, i, j);
    if (extra === false) return;
    if (extra === true) { this._senden(); return this._render(); }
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
        bl.splice(i + 1, 0, mkClone(bl[i]));
        this._auf = new Set([...this._auf].map((x) => (x > i ? x + 1 : x)));
        break;
      case "bWeg":
        bl.splice(i, 1);
        this._auf = new Set([...this._auf].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
        break;
      case "bNeu": {
        const typ = this.shadowRoot.getElementById("neuTyp").value;
        const neu = this._neuerBlock(typ);
        if (this._mitEintraegen.includes(typ)) this._fuellen(neu);
        bl.push(neu);
        this._auf.add(bl.length - 1);
        break;
      }
      case "eNeu":
        (bl[i].eintraege = bl[i].eintraege || []).push(this._neuerEintrag(bl[i]));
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
      case "lNeu": {
        const p = el.dataset.p;
        const arr = Array.isArray(this._get(p)) ? this._get(p) : [];
        arr.push("");
        this._set(p, arr);
        break;
      }
      case "lWeg": {
        const p = el.dataset.p;
        const arr = this._get(p);
        if (!Array.isArray(arr)) return;
        arr.splice(j, 1);
        if (!arr.length) this._set(p, "");
        break;
      }
      default:
        return;
    }
    this._senden();
    this._render();
  }
}

/* ---------------- Medien ---------------- */

/* Feature-Bits von media_player */
const MK_F = { PAUSE: 1, SEEK: 2, VOL_SET: 4, MUTE: 8, PREV: 16, NEXT: 32, ON: 128, OFF: 256, PLAY_MEDIA: 512, VOL_STEP: 1024, SOURCE: 2048, STOP: 4096, PLAY: 16384, SHUFFLE: 32768, REPEAT: 262144, GROUP: 524288 };
const MK_TYPEN = {
  wiedergabe: "Wiedergabe (Cover, Steuerung)",
  lautsprecher: "Lautsprecher und Gruppen",
  quellen: "Quellen und Favoriten",
  tv: "Fernseher",
  schalter: "Schalter (z. B. Anlage)",
  tasten: "Tasten",
  werte: "Große Werte",
  liste: "Liste (Anzeigen)",
};
const MK_MIT_EINTRAEGEN = ["lautsprecher", "quellen", "schalter", "tasten", "werte", "liste"];
const MK_FARBEN_OPT = {
  akzent: "#f1ede4",
  akzentName: "Creme",
  akzentHilfe: "Färbt den Play-Knopf, die Regler, gewählte Lautsprecher und Quellen.",
  status: "Farbe des Covers",
  modus: "status",
};
const MK_AUS = ["off", "standby", "unavailable", "unknown"];

const mkSpielt = (s) => !!s && s.state === "playing";
const mkMpAn = (s) => !!s && !MK_AUS.includes(s.state);
const mkKann = (s, bit) => !!((s?.attributes?.supported_features || 0) & bit);
const mkDauer = (sek) => {
  if (sek === null || sek === undefined || isNaN(sek)) return "";
  sek = Math.max(0, Math.round(sek));
  const h = Math.floor(sek / 3600), m = Math.floor((sek % 3600) / 60), s = sek % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};
/* Aktuelle Position in Sekunden (läuft beim Abspielen weiter) */
const mkPos = (s) => {
  const a = s?.attributes || {};
  if (a.media_position === undefined || a.media_position === null) return null;
  let p = a.media_position;
  if (s.state === "playing" && a.media_position_updated_at) p += (Date.now() - new Date(a.media_position_updated_at).getTime()) / 1000;
  return a.media_duration ? Math.min(p, a.media_duration) : p;
};
const mkBild = (s) => s?.attributes?.entity_picture_local || s?.attributes?.entity_picture || "";

/* Mittlere Farbe eines Covers (für den Farbverlauf), gecacht */
const MK_FARBCACHE = new Map();
function mkCoverFarbe(url, fertig) {
  if (!url) return null;
  if (MK_FARBCACHE.has(url)) return MK_FARBCACHE.get(url);
  MK_FARBCACHE.set(url, null);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 24;
      const cx = cv.getContext("2d");
      cx.drawImage(img, 0, 0, 24, 24);
      const d = cx.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        const w = 1 + (mx - mn) / 32;
        if (mx < 25) continue;
        r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; n += w;
      }
      if (!n) return;
      const f = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
      MK_FARBCACHE.set(url, f);
      fertig(f);
    } catch (e) { /* fremdes Bild ohne CORS */ }
  };
  img.src = url;
  return null;
}

/* ---------------- Entitäten automatisch finden ---------------- */

function mkSuchen(hass) {
  const st = hass?.states || {};
  const mp = Object.keys(st).filter((e) => e.startsWith("media_player.") && st[e].state !== "unavailable");
  const prio = (e) => (mkSpielt(st[e]) ? 0 : mkMpAn(st[e]) ? 1 : 2) + (st[e].attributes?.device_class === "tv" ? 0.5 : 0);
  const player = mp.sort((a, b) => prio(a) - prio(b)).slice(0, 6);
  const anlage = Object.keys(st).filter((e) => e.startsWith("switch.") && /(lautsprecher|subwoofer|verst(ae|ä)rker|amplifier|mischpult|receiver|soundbar|speaker|boxen|anlage|hifi)/i.test(e + " " + (st[e].attributes?.friendly_name || "")) && !/(do_not_disturb|shuffle|repeat|alarm|kids)/.test(e));
  const tv = mp.find((e) => st[e].attributes?.device_class === "tv") || "";
  return { player, anlage, tv };
}

function mkStandard(hass) {
  const f = mkSuchen(hass);
  const st = hass?.states || {};
  const ohneTv = f.player.filter((e) => e !== f.tv);
  return {
    type: "custom:medien-karte",
    name: "Medien",
    icon: "mdi:music",
    player: (ohneTv.length ? ohneTv : ["media_player.wohnzimmer"]).map((e) => ({ entity: e })),
    bloecke: [
      { typ: "wiedergabe", titel: "", breite: 2, hoehe: 2 },
      { typ: "lautsprecher", titel: "Lautsprecher", breite: 2, hoehe: 1, eintraege: [] },
      ...(f.anlage.length ? [{ typ: "schalter", titel: "Anlage", breite: 2, hoehe: 1, eintraege: f.anlage.map((e) => ({ entity: e, name: String(st[e].attributes?.friendly_name || e) })) }] : []),
      { typ: "quellen", titel: "Quellen und Favoriten", breite: 4, hoehe: 1, eintraege: [] },
      ...(f.tv ? [{ typ: "tv", titel: "Fernseher", breite: 4, hoehe: 1, entity: f.tv }] : []),
    ],
  };
}

/* ---------------- Styles ---------------- */

const MK_CSS = MK_CSS_BASIS + `
.inhalt.mk { justify-content: center; gap: 12px; }
.mk-oben { display: flex; gap: 14px; min-width: 0; }
.cover { flex: none; width: 96px; height: 96px; border-radius: 16px; background: var(--mk-block2) center / cover no-repeat; display: grid; place-items: center; --mdc-icon-size: 40px; color: var(--mk-text2); box-shadow: 0 10px 24px rgba(0,0,0,.35); overflow: hidden; }
.cover.gross { width: 100%; height: auto; aspect-ratio: 1; max-height: 340px; max-width: 340px; margin: 0 auto; border-radius: 20px; --mdc-icon-size: 80px; }
.mk-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; justify-content: center; }
.mk-quelle { font-size: 12px; color: var(--mk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 6px; }
.mk-titel { font-size: 17px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
.mk-kuenstler { font-size: 13px; color: var(--mk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fortschritt { margin-top: 10px; }
.fs-bar { height: 5px; border-radius: 4px; background: rgba(255,255,255,.14); overflow: hidden; }
.fs-bar i { display: block; height: 100%; background: var(--mk-akzent); border-radius: 4px; transition: width 1s linear; }
.fs-zeit { display: flex; justify-content: space-between; font-size: 11px; color: var(--mk-text2); margin-top: 4px; font-variant-numeric: tabular-nums; }
.steuer { display: flex; align-items: center; gap: 6px; }
.steuer button { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; --mdc-icon-size: 24px; color: var(--mk-text); transition: transform .15s, background .15s; }
.steuer button:hover { background: rgba(255,255,255,.08); }
.steuer button:active { transform: scale(.92); }
.steuer button.klein { --mdc-icon-size: 20px; color: var(--mk-text2); }
.steuer button.klein.an { color: var(--mk-akzent); }
.steuer button.play { width: 48px; height: 48px; background: var(--mk-akzent); color: var(--mk-akzent-text); --mdc-icon-size: 28px; box-shadow: 0 6px 20px color-mix(in srgb, var(--mk-akzent) 30%, transparent); }
.steuer.mitte { justify-content: center; gap: 10px; }
.vol { flex: 1; display: flex; align-items: center; gap: 8px; min-width: 110px; --mdc-icon-size: 19px; }
.vol ha-icon { color: var(--mk-text2); flex: none; }
.vol input[type=range] { height: 6px; }
.vol input[type=range]::-webkit-slider-thumb { width: 16px; height: 16px; }
.vol input[type=range]::-moz-range-thumb { width: 16px; height: 16px; }
.mk-zeile { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.mk-vol { flex: 1; display: flex; min-width: 110px; }
.mk-vol .vol { min-width: 0; }
.p-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.p-chip { display: flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 999px; background: rgba(255,255,255,.08); font-size: 12.5px; font-weight: 500; --mdc-icon-size: 15px; max-width: 100%; }
.p-chip.an { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.p-chip .spielt { width: 7px; height: 7px; border-radius: 50%; background: var(--mk-gruen); animation: mk-puls 1.6s ease-in-out infinite; }
ha-card.kachel.hell .p-chip:not(.an), ha-card.kachel.hell .cover { background-color: rgba(0,0,0,.08); }
ha-card.kachel.hell .fs-bar { background: rgba(0,0,0,.12); }
.leer-t { font-size: 13px; color: var(--mk-text2); }

/* Pop-up */
.wg { flex: 1; display: flex; flex-direction: column; gap: 12px; justify-content: center; }
.wg .mk-titel { font-size: 20px; text-align: center; white-space: normal; }
.wg .mk-kuenstler { text-align: center; white-space: normal; }
.wg .fs-seek { display: flex; align-items: center; gap: 10px; font-size: 11.5px; color: var(--mk-text2); font-variant-numeric: tabular-nums; }
.wg .fs-seek input { flex: 1; }
.wg .vol { flex: none; max-width: 360px; width: 100%; margin: 0 auto; }
.lp { display: flex; flex-direction: column; gap: 4px; }
.lp-z { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 4px 10px; padding: 9px 10px; border-radius: 14px; }
.lp-z.haupt { background: color-mix(in srgb, var(--mk-akzent) 10%, transparent); }
.lp-z:hover { background: var(--mk-block2); }
.lp-gruppe { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: var(--mk-block2); --mdc-icon-size: 17px; color: var(--mk-text2); }
.lp-gruppe.an { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.lp-gruppe.aus { opacity: .35; cursor: default; }
.lp-name { min-width: 0; cursor: pointer; }
.lp-name b { display: block; font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-name small { display: block; font-size: 11.5px; color: var(--mk-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-knoepfe { display: flex; gap: 4px; }
.lp-knoepfe button { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; --mdc-icon-size: 18px; background: var(--mk-block2); }
.lp-knoepfe button.an { color: var(--mk-akzent); }
.lp-z .vol { grid-column: 2 / 4; min-width: 0; }
.qu { display: flex; flex-direction: column; gap: 10px; }
.qu-titel { font-size: 12px; color: var(--mk-text2); }
.wahl { display: flex; flex-wrap: wrap; gap: 8px; }
.wahl button { display: flex; align-items: center; gap: 6px; padding: 9px 13px; border-radius: 14px; background: var(--mk-block); border: 1px solid var(--mk-rand); font-size: 13px; font-weight: 500; --mdc-icon-size: 18px; transition: all .15s; }
.wahl button.an { background: var(--mk-akzent); color: var(--mk-akzent-text); border-color: transparent; }
.wahl button:active { transform: scale(.96); }
.tv { flex: 1; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.tv-ikon { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; background: var(--mk-block2); --mdc-icon-size: 28px; color: var(--mk-text2); cursor: pointer; }
.tv-ikon.an { background: var(--mk-akzent); color: var(--mk-akzent-text); }
.tv-text { min-width: 120px; flex: 1; }
.tv-text b { display: block; font-size: 15px; font-weight: 600; }
.tv-text small { font-size: 12.5px; color: var(--mk-text2); }
.tv-knoepfe { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
`;

/* ---------------- Karte ---------------- */

class MedienKarte extends MkBasis {
  static getConfigElement() { return document.createElement("medien-karte-editor"); }
  static getStubConfig(hass) { return mkStandard(hass); }

  constructor() {
    super();
    this._sel = null;
    this._coverV = 0;
    this._popupBreite = 1100;
  }

  get _css() { return MK_CSS; }
  get _farbenOpt() { return MK_FARBEN_OPT; }

  _norm(c) {
    const player = (Array.isArray(c.player) ? c.player : c.player ? [c.player] : c.entity ? [c.entity] : []).map((p) => (typeof p === "string" ? { entity: p } : p)).filter((p) => p && p.entity);
    return { ...c, player };
  }

  getGridOptions() { return { columns: 6, rows: 4, min_columns: 4, min_rows: 3 }; }

  connectedCallback() {
    super.connectedCallback();
    clearInterval(this._takt);
    this._takt = setInterval(() => {
      const s = this._hass?.states?.[this._aktiv()];
      if (!mkSpielt(s)) return;
      const root = [this.shadowRoot, this._pop].filter(Boolean);
      const p = mkPos(s), d = s.attributes?.media_duration;
      root.forEach((r) => r.querySelectorAll("[data-pos]").forEach((el) => {
        if (el.dataset.pos !== s.entity_id || p === null) return;
        const bar = el.querySelector(".fs-bar i");
        if (bar && d) bar.style.width = `${Math.min(100, (p / d) * 100)}%`;
        const z = el.querySelector(".fs-jetzt");
        if (z) z.textContent = mkDauer(p);
        const r2 = el.querySelector("input[type=range]");
        if (r2 && !this._busy && d) { r2.value = p; r2.style.setProperty("--v", `${(p / d) * 100}%`); }
      }));
    }, 1000);
  }

  disconnectedCallback() {
    clearInterval(this._takt);
    super.disconnectedCallback();
  }

  _sammelnExtra() {
    const c = this._config;
    const l = c.player.map((p) => p.entity);
    const s = this._hass?.states;
    if (s) l.forEach((e) => (s[e]?.attributes?.group_members || []).forEach((g) => l.push(g)));
    return l;
  }

  _popSigExtra() { return `${this._sel}|${this._coverV}`; }

  /* Der Player, den Kachel und Pop-up steuern */
  _aktiv() {
    const c = this._config, st = this._hass?.states || {};
    const liste = c.player.map((p) => p.entity);
    if (this._sel && liste.includes(this._sel)) return this._sel;
    if (c.aktiver_player !== "erster") {
      const spielt = liste.find((e) => mkSpielt(st[e]));
      if (spielt) return spielt;
      const pause = liste.find((e) => st[e]?.state === "paused");
      if (pause) return pause;
    }
    return liste[0] || "";
  }

  _pname(ent) {
    const p = this._config.player.find((x) => x.entity === ent);
    return mkName(this._hass, ent, p?.name);
  }

  /* Info zur Wiedergabe */
  _info(ent) {
    const h = this._hass, s = h.states[ent], a = s?.attributes || {};
    const titel = a.media_title || (mkMpAn(s) ? (a.source || a.app_name || mkFmt(h, s)) : "");
    const kuenstler = [a.media_artist || a.media_series_title || "", a.media_album_name || ""].filter(Boolean).join(" – ");
    const quelle = [a.app_name || (a.media_title ? a.source : "") || "", this._pname(ent)].filter(Boolean).join(" · ");
    return { s, a, titel, kuenstler, quelle, bild: mkBild(s), spielt: mkSpielt(s), an: mkMpAn(s) };
  }

  _coverHtml(i, gross) {
    const p = this._config.player.find((x) => x.entity === i.s?.entity_id);
    const icon = p?.icon || i.a.icon || (i.a.device_class === "tv" ? "mdi:television" : "mdi:music");
    return `<div class="cover ${gross ? "gross" : ""}" ${i.bild ? `style="background-image:url('${hfUrl(i.bild)}')"` : ""}>${i.bild ? "" : `<ha-icon icon="${mkEsc(icon)}"></ha-icon>`}</div>`;
  }

  _steuerHtml(ent, gross) {
    const s = this._hass.states[ent];
    if (!s) return "";
    const a = s.attributes || {};
    const spielt = mkSpielt(s);
    const e = mkEsc(ent), k = gross ? "akt" : "kakt";
    const play = spielt ? (mkKann(s, MK_F.PAUSE) ? "pause" : "stop") : "play";
    const b = [];
    if (mkKann(s, MK_F.SHUFFLE)) b.push(`<button class="klein ${a.shuffle ? "an" : ""}" data-${k}="shuffle" data-ent="${e}" title="Zufall"><ha-icon icon="mdi:shuffle-variant"></ha-icon></button>`);
    if (mkKann(s, MK_F.PREV)) b.push(`<button data-${k}="media_previous_track" data-ent="${e}" title="Zurück"><ha-icon icon="mdi:skip-previous"></ha-icon></button>`);
    b.push(`<button class="play" data-${k}="${mkMpAn(s) ? (play === "play" ? "media_play" : play === "pause" ? "media_pause" : "media_stop") : "turn_on"}" data-ent="${e}" title="${spielt ? "Pause" : "Abspielen"}"><ha-icon icon="${!mkMpAn(s) ? "mdi:power" : spielt ? (play === "pause" ? "mdi:pause" : "mdi:stop") : "mdi:play"}"></ha-icon></button>`);
    if (mkKann(s, MK_F.NEXT)) b.push(`<button data-${k}="media_next_track" data-ent="${e}" title="Weiter"><ha-icon icon="mdi:skip-next"></ha-icon></button>`);
    if (mkKann(s, MK_F.REPEAT)) b.push(`<button class="klein ${a.repeat && a.repeat !== "off" ? "an" : ""}" data-${k}="repeat" data-ent="${e}" title="Wiederholen"><ha-icon icon="${a.repeat === "one" ? "mdi:repeat-once" : "mdi:repeat"}"></ha-icon></button>`);
    return b.join("");
  }

  _volHtml(ent) {
    const s = this._hass.states[ent];
    if (!s || s.attributes?.volume_level === undefined || !mkKann(s, MK_F.VOL_SET)) return "";
    const v = Math.round((s.attributes.volume_level || 0) * 100);
    const stumm = s.attributes.is_volume_muted;
    return `<div class="vol">
      <ha-icon icon="${stumm ? "mdi:volume-off" : v < 34 ? "mdi:volume-low" : v < 67 ? "mdi:volume-medium" : "mdi:volume-high"}" ${mkKann(s, MK_F.MUTE) ? `data-akt="stumm" data-kakt="stumm" data-ent="${mkEsc(ent)}" style="cursor:pointer"` : ""}></ha-icon>
      <input type="range" min="0" max="100" step="1" value="${v}" data-akt="vol" data-ent="${mkEsc(ent)}" data-einheit="%" style="--v:${v}%">
      <span class="r-wert">${v} %</span>
    </div>`;
  }

  _fortschritt(i) {
    const d = i.a.media_duration, p = mkPos(i.s);
    if (!d || p === null) return "";
    return `<div class="fortschritt" data-pos="${mkEsc(i.s.entity_id)}"><div class="fs-bar"><i style="width:${Math.min(100, (p / d) * 100)}%"></i></div>
      <div class="fs-zeit"><span class="fs-jetzt">${mkDauer(p)}</span><span>${mkDauer(d)}</span></div></div>`;
  }

  _chipsHtml(aktiv, k = "kakt") {
    const st = this._hass.states;
    return this._config.player.map((p) => {
      const s = st[p.entity];
      return `<button class="p-chip ${p.entity === aktiv ? "an" : ""}" data-${k}="wahl" data-ent="${mkEsc(p.entity)}">${mkSpielt(s) ? `<span class="spielt"></span>` : ""}${mkEsc(this._pname(p.entity))}</button>`;
    }).join("");
  }

  /* ---------- Kachel ---------- */

  _kachelUpdate() {
    const card = this.shadowRoot.querySelector("ha-card");
    if (!card || !this._hass) return;
    const c = this._config, ent = this._aktiv();
    const i = this._info(ent);
    const farbe = c.verlauf_modus === "eigene" ? null : mkCoverFarbe(i.bild, () => { this._coverV++; this._kSig = null; this._update(); });
    this._kachelStil(card, { status: farbe });
    if (!ent) {
      return this._kHtmlSetzen(card, `<div class="inhalt mk"><div class="kopf"><div class="ikon"><ha-icon icon="${mkEsc(c.icon || "mdi:music")}"></ha-icon></div><div class="kopf-text"><div class="name">${mkEsc(c.name || "Medien")}</div><div class="status">Im Editor einen Player wählen</div></div></div></div>`);
    }
    const html = `<div class="inhalt mk">
      <div class="mk-oben">
        ${this._coverHtml(i)}
        <div class="mk-info">
          <div class="mk-quelle">${mkEsc(i.quelle || this._pname(ent))}</div>
          ${i.titel ? `<div class="mk-titel">${mkEsc(i.titel)}</div><div class="mk-kuenstler">${mkEsc(i.kuenstler)}</div>` : `<div class="mk-titel">${mkEsc(c.name || "Medien")}</div><div class="leer-t">${i.s ? (i.an ? "Bereit" : "Aus") : "Player nicht gefunden"}</div>`}
          ${this._fortschritt(i)}
        </div>
      </div>
      <div class="mk-zeile"><div class="steuer">${this._steuerHtml(ent)}</div>${c.kachel_lautstaerke !== false ? `<div class="mk-vol" data-opt="2">${this._volHtml(ent)}</div>` : ""}</div>
      ${c.kachel_player !== false && c.player.length > 1 ? `<div class="p-chips" data-opt="3">${this._chipsHtml(ent)}</div>` : ""}
    </div>`;
    return this._kHtmlSetzen(card, html);
  }


  /* Kachel nur neu bauen, wenn sich der Inhalt wirklich ändert (sonst springt sie bei jedem Zustands-Update) */
  _kHtmlSetzen(card, html) {
    if (this._kHtmlCard === card && this._kHtmlStand === html) return false;
    this._kHtmlCard = card; this._kHtmlStand = html;
    card.innerHTML = html;
    return true;
  }
  _dienst(ent, d) {
    const h = this._hass, s = h.states[ent];
    if (!s) return;
    if (d === "wahl") { this._sel = ent; this._kSig = null; this._update(); if (this._pop) this._popUpdate(true); return; }
    if (d === "shuffle") return h.callService("media_player", "shuffle_set", { entity_id: ent, shuffle: !s.attributes.shuffle });
    if (d === "repeat") {
      const r = s.attributes.repeat || "off";
      return h.callService("media_player", "repeat_set", { entity_id: ent, repeat: r === "off" ? "all" : r === "all" ? "one" : "off" });
    }
    if (d === "stumm") return h.callService("media_player", "volume_mute", { entity_id: ent, is_volume_muted: !s.attributes.is_volume_muted });
    return h.callService("media_player", d, { entity_id: ent });
  }

  _kachelAktion(a, t) { this._dienst(t.dataset.ent, a); }

  /* ---------- Pop-up ---------- */

  _kopfHtml() {
    const c = this._config, ent = this._aktiv(), i = this._info(ent);
    return `<div class="ikon"><ha-icon icon="${mkEsc(c.icon || "mdi:music")}"></ha-icon></div>
      <div class="kopf-text"><div class="name">${mkEsc(c.name || "Medien")}</div><div class="status">${mkEsc(i.spielt ? `Spielt auf ${this._pname(ent)}` : i.an ? `${this._pname(ent)} · ${mkFmt(this._hass, i.s)}` : "Nichts läuft")}</div></div>
      <div class="p-kurz"><div class="p-chips">${c.player.length > 1 ? this._chipsHtml(ent, "akt") : ""}</div></div>`;
  }

  _b_wiedergabe(b, i, kl, titel) {
    const ent = b.entity || this._aktiv(), inf = this._info(ent), s = inf.s;
    if (!s) return `<div class="${kl}">${titel()}<div class="b-leer">Player nicht gefunden</div></div>`;
    const d = inf.a.media_duration, p = mkPos(s);
    const seek = d && p !== null && mkKann(s, MK_F.SEEK);
    return `<div class="${kl}">${titel()}<div class="wg">
      <div class="klickbar" ${this._det(ent, this._pname(ent))}>${this._coverHtml(inf, true)}</div>
      <div><div class="mk-titel">${mkEsc(inf.titel || (inf.an ? "Bereit" : "Aus"))}</div><div class="mk-kuenstler">${mkEsc(inf.kuenstler || inf.quelle)}</div></div>
      ${d && p !== null ? `<div class="fs-seek" data-pos="${mkEsc(ent)}"><span class="fs-jetzt">${mkDauer(p)}</span>${seek ? `<input type="range" min="0" max="${Math.round(d)}" step="1" value="${Math.round(p)}" data-akt="seek" data-ent="${mkEsc(ent)}" style="--v:${(p / d) * 100}%">` : `<div class="fs-bar" style="flex:1"><i style="width:${(p / d) * 100}%"></i></div>`}<span>${mkDauer(d)}</span></div>` : ""}
      <div class="steuer mitte">${this._steuerHtml(ent, true)}</div>
      ${this._volHtml(ent)}
    </div></div>`;
  }

  /* Lautsprecher: alle Player der Karte (oder eigene Liste) mit Lautstärke, Ton aus, Ein/Aus und Gruppe */
  _b_lautsprecher(b, i, kl, titel) {
    const h = this._hass, haupt = this._aktiv(), hs = h.states[haupt];
    const liste = (b.eintraege || []).filter((e) => e.entity).length ? b.eintraege.filter((e) => e.entity) : this._config.player;
    const gruppe = hs?.attributes?.group_members || [];
    const kannGruppe = mkKann(hs, MK_F.GROUP);
    const html = liste.map((e) => {
      const s = h.states[e.entity];
      if (!s) return "";
      const a = s.attributes || {};
      const istHaupt = e.entity === haupt;
      const drin = gruppe.includes(e.entity);
      const gr = kannGruppe && mkKann(s, MK_F.GROUP) && !istHaupt;
      const unter = mkSpielt(s) ? [a.media_title, a.media_artist].filter(Boolean).join(" – ") || "spielt" : mkFmt(h, s);
      return `<div class="lp-z ${istHaupt ? "haupt" : ""}">
        ${istHaupt ? `<span class="lp-gruppe an" title="Haupt-Player"><ha-icon icon="mdi:star"></ha-icon></span>` : gr ? `<button class="lp-gruppe ${drin ? "an" : ""}" data-akt="gruppe" data-ent="${mkEsc(e.entity)}" title="${drin ? "Aus der Gruppe nehmen" : "Zur Gruppe hinzufügen"}"><ha-icon icon="${drin ? "mdi:link-variant" : "mdi:plus"}"></ha-icon></button>` : `<button class="lp-gruppe" data-akt="wahl" data-ent="${mkEsc(e.entity)}" title="Steuern"><ha-icon icon="mdi:play-circle-outline"></ha-icon></button>`}
        <div class="lp-name" data-akt="wahl" data-ent="${mkEsc(e.entity)}"><b>${mkEsc(mkName(h, e.entity, e.name || this._config.player.find((p) => p.entity === e.entity)?.name))}</b><small>${mkEsc(unter)}</small></div>
        <div class="lp-knoepfe">
          ${mkKann(s, MK_F.MUTE) ? `<button class="${a.is_volume_muted ? "an" : ""}" data-akt="stumm" data-ent="${mkEsc(e.entity)}" title="Ton aus"><ha-icon icon="${a.is_volume_muted ? "mdi:volume-off" : "mdi:volume-high"}"></ha-icon></button>` : ""}
          ${mkKann(s, MK_F.ON) || mkKann(s, MK_F.OFF) ? `<button class="${mkMpAn(s) ? "an" : ""}" data-akt="power" data-ent="${mkEsc(e.entity)}" title="Ein/Aus"><ha-icon icon="mdi:power"></ha-icon></button>` : ""}
          <button data-detail="${mkEsc(e.entity)}" title="Details"><ha-icon icon="mdi:dots-horizontal"></ha-icon></button>
        </div>
        ${this._volHtml(e.entity)}
      </div>`;
    }).join("");
    const rechts = kannGruppe && gruppe.length > 1 ? `<span class="rechts">${gruppe.length} in der Gruppe</span>` : "";
    return `<div class="${kl}">${titel(rechts)}<div class="lp">${html || `<div class="b-leer">Keine Player</div>`}</div></div>`;
  }

  _b_quellen(b, i, kl, titel) {
    const h = this._hass, ent = b.entity || this._aktiv(), s = h.states[ent];
    const a = s?.attributes || {};
    const quellen = (a.source_list || []).slice(0, parseInt(b.max_quellen) || 24);
    const fav = (b.eintraege || []).filter((e) => e.entity || e.inhalt || e.quelle);
    const teile = [];
    if (fav.length) teile.push(`<div class="qu-titel">Favoriten</div><div class="wahl">${fav.map((e, j) => {
      const an = (e.quelle && a.source === e.quelle) || (e.inhalt && a.media_content_id === e.inhalt);
      return `<button class="${an ? "an" : ""}" data-akt="fav" data-i="${i}" data-j="${j}"><ha-icon icon="${mkEsc(e.icon || "mdi:star-outline")}"></ha-icon>${mkEsc(e.name || e.quelle || mkName(h, e.entity) || e.inhalt)}</button>`;
    }).join("")}</div>`);
    if (quellen.length && b.quellen !== false) teile.push(`<div class="qu-titel">Quelle · ${mkEsc(this._pname(ent))}</div><div class="wahl">${quellen.map((q) => `<button class="${q === a.source ? "an" : ""}" data-akt="quelle" data-ent="${mkEsc(ent)}" data-v="${mkEsc(q)}">${mkEsc(q)}</button>`).join("")}</div>`);
    if ((a.sound_mode_list || []).length && b.klang !== false) teile.push(`<div class="qu-titel">Klang</div><div class="wahl">${a.sound_mode_list.map((q) => `<button class="${q === a.sound_mode ? "an" : ""}" data-akt="klang" data-ent="${mkEsc(ent)}" data-v="${mkEsc(q)}">${mkEsc(q)}</button>`).join("")}</div>`);
    return `<div class="${kl}">${titel()}<div class="qu">${teile.join("") || `<div class="b-leer">Dieser Player meldet keine Quellen. Favoriten im Editor eintragen.</div>`}</div></div>`;
  }

  _b_tv(b, i, kl, titel) {
    const h = this._hass, ent = b.entity, s = h.states[ent];
    if (!s) return `<div class="${kl}">${titel()}<div class="b-leer">Im Editor den Fernseher (media_player) wählen.</div></div>`;
    const a = s.attributes || {}, an = mkMpAn(s), e = mkEsc(ent);
    const licht = b.licht && h.states[b.licht];
    const knoepfe = [];
    if (an && mkKann(s, MK_F.MUTE)) knoepfe.push(`<button class="knopf-2 ${a.is_volume_muted ? "an" : ""}" data-akt="stumm" data-ent="${e}"><ha-icon icon="${a.is_volume_muted ? "mdi:volume-off" : "mdi:volume-high"}"></ha-icon></button>`);
    if (an && mkKann(s, MK_F.VOL_STEP)) knoepfe.push(`<button class="knopf-2" data-akt="mpdienst" data-v="volume_down" data-ent="${e}"><ha-icon icon="mdi:volume-minus"></ha-icon></button><button class="knopf-2" data-akt="mpdienst" data-v="volume_up" data-ent="${e}"><ha-icon icon="mdi:volume-plus"></ha-icon></button>`);
    if (licht) knoepfe.push(`<button class="knopf-2 ${mkMpAn(licht) || licht.state === "on" ? "an" : ""}" data-akt="toggle" data-ent="${mkEsc(b.licht)}"><ha-icon icon="mdi:television-ambient-light"></ha-icon>${mkEsc(mkName(h, b.licht, b.licht_name || "Licht"))}</button>`);
    const quellen = an ? (a.source_list || []).slice(0, 12) : [];
    return `<div class="${kl}">${titel()}<div class="tv">
      <button class="tv-ikon ${an ? "an" : ""}" data-akt="power" data-ent="${e}" title="Ein/Aus"><ha-icon icon="${mkEsc(b.icon || "mdi:television")}"></ha-icon></button>
      <div class="tv-text klickbar" ${this._det(ent, b.name)}><b>${mkEsc(mkName(h, ent, b.name))}</b><small>${mkEsc(an ? [a.media_title, a.source || a.app_name].filter(Boolean).join(" · ") || mkFmt(h, s) : mkFmt(h, s))}</small></div>
      <div class="tv-knoepfe">${knoepfe.join("")}</div>
      ${an && a.volume_level !== undefined ? this._volHtml(ent) : ""}
      ${quellen.length ? `<div class="wahl" style="flex-basis:100%">${quellen.map((q) => `<button class="${q === a.source ? "an" : ""}" data-akt="quelle" data-ent="${e}" data-v="${mkEsc(q)}">${mkEsc(q)}</button>`).join("")}</div>` : ""}
    </div></div>`;
  }

  _klickExtra(a, b, ent) {
    const h = this._hass, c = this._config;
    if (["media_play", "media_pause", "media_stop", "media_next_track", "media_previous_track", "turn_on", "shuffle", "repeat", "stumm", "wahl"].includes(a)) { this._dienst(ent, a); return true; }
    if (a === "mpdienst") { h.callService("media_player", b.dataset.v, { entity_id: ent }); return true; }
    if (a === "klang") { h.callService("media_player", "select_sound_mode", { entity_id: ent, sound_mode: b.dataset.v }); return true; }
    if (a === "gruppe") {
      const haupt = this._aktiv(), drin = (h.states[haupt]?.attributes?.group_members || []).includes(ent);
      if (drin) h.callService("media_player", "unjoin", { entity_id: ent });
      else h.callService("media_player", "join", { entity_id: haupt, group_members: [ent] });
      return true;
    }
    if (a === "fav") {
      const blk = c.bloecke[+b.dataset.i], e = blk?.eintraege?.[+b.dataset.j];
      if (!e) return true;
      const ziel = e.player || blk.entity || this._aktiv();
      if (e.entity) this._druecken(e.entity);
      else if (e.quelle) h.callService("media_player", "select_source", { entity_id: ziel, source: e.quelle });
      else if (e.inhalt) h.callService("media_player", "play_media", { entity_id: ziel, media_content_id: e.inhalt, media_content_type: e.inhalt_typ || "music" });
      return true;
    }
    return false;
  }
}

/* ---------------- Editor ---------------- */

class MedienKarteEditor extends MkBasisEditor {
  get _typen() { return MK_TYPEN; }
  get _mitEintraegen() { return MK_MIT_EINTRAEGEN; }
  get _farbenOpt() { return MK_FARBEN_OPT; }
  _kannFuellen(b) { return b.typ === "schalter"; }
  _fuellen(b) {
    if (b.typ !== "schalter" || !this._hass) return false;
    const f = mkSuchen(this._hass).anlage;
    if (!f.length) return false;
    const alt = (b.eintraege || []).filter((e) => e.entity);
    const dazu = f.filter((e) => !alt.some((x) => x.entity === e)).map((e) => ({ entity: e }));
    if (!dazu.length) return false;
    b.eintraege = [...alt, ...dazu];
    return true;
  }
  _neuerBlock(typ) {
    const b = super._neuerBlock(typ);
    if (typ === "wiedergabe") Object.assign(b, { titel: "", hoehe: 2 });
    if (["lautsprecher", "quellen"].includes(typ)) b.eintraege = [];
    if (typ === "quellen") b.breite = 4;
    if (typ === "tv") Object.assign(b, { breite: 4, entity: mkSuchen(this._hass).tv || "" });
    if (typ === "schalter") Object.assign(b, { titel: "Anlage" });
    return b;
  }
  _neuerEintrag(b) { return b.typ === "quellen" ? { name: "" } : { entity: "" }; }
  _eintragFelder(b, i, j) {
    const p = `bloecke.${i}.eintraege.${j}`;
    if (b.typ === "lautsprecher") return `<div class="reihe">${this._pick(`${p}.entity`, "Lautsprecher (media_player)", ["media_player"])}</div><div class="reihe klein">${this._txt(`${p}.name`, "Name")}</div>`;
    if (b.typ === "quellen") {
      return `<div class="reihe klein">${this._txt(`${p}.name`, "Name")}${this._txt(`${p}.icon`, "Icon", "text", "mdi:playlist-music")}</div>
        <div class="reihe klein">${this._txt(`${p}.quelle`, "Quelle (z. B. Spotify, TV, HDMI 1)")}${this._txt(`${p}.inhalt`, "… oder Inhalt (z. B. spotify:playlist:…)")}${this._wahl(`${p}.inhalt_typ`, "Art des Inhalts", [["music", "Musik"], ["playlist", "Playlist"], ["channel", "Sender"], ["url", "URL"], ["video", "Video"]], "music")}</div>
        <div class="reihe">${this._pick(`${p}.entity`, "… oder Skript / Szene", ["script", "scene", "button"])}${this._pick(`${p}.player`, "Auf diesem Player (optional, sonst der aktive)", ["media_player"])}</div>`;
    }
    if (b.typ === "schalter") return `<div class="reihe">${this._pick(`${p}.entity`, "Schalter (z. B. Steckdose der Anlage)", ["switch", "input_boolean", "light"])}</div><div class="reihe klein">${this._txt(`${p}.name`, "Name")}${this._txt(`${p}.icon`, "Icon", "text", "mdi:speaker")}</div>`;
    return super._eintragFelder(b, i, j);
  }
  _blockExtra(b, i, p) {
    if (b.typ === "wiedergabe") return `<div class="reihe">${this._pick(`${p}.entity`, "Fester Player (optional, sonst der aktive)", ["media_player"])}</div>`;
    if (b.typ === "lautsprecher") return `<p class="hinweis">Ohne Einträge zeigt der Block alle Player der Karte. Gruppieren geht, wenn die Lautsprecher es können (z. B. Sonos, HEOS/Denon, Squeezebox, Music Assistant).</p>`;
    if (b.typ === "quellen") return `${this._cb(`${p}.quellen`, "Quellen des aktiven Players anzeigen", true)}${this._cb(`${p}.klang`, "Klang-Modi anzeigen (z. B. Denon)", true)}<p class="hinweis">Favoriten: Quelle, Inhalt (play_media) oder eigenes Skript.</p>`;
    if (b.typ === "tv") return `<div class="reihe">${this._pick(`${p}.entity`, "Fernseher (media_player)", ["media_player"])}${this._pick(`${p}.licht`, "Licht am TV, z. B. Ambilight (optional)", ["light", "switch"])}</div><div class="reihe klein">${this._txt(`${p}.name`, "Name")}${this._txt(`${p}.icon`, "Icon", "text", "mdi:television")}</div>`;
    return "";
  }
  _oben() {
    const c = this._config;
    const pl = (Array.isArray(c.player) ? c.player : []).map((x) => (typeof x === "string" ? { entity: x } : x));
    c.player = pl;
    return `
      <div class="abschnitt">
        <h3>Allgemein</h3>
        <div class="reihe">${this._txt("name", "Name")}${this._txt("icon", "Icon", "text", "mdi:music")}</div>
        <div class="reihe">${this._wahl("aktiver_player", "Welcher Player auf der Kachel", [["auto", "Der, der gerade spielt"], ["erster", "Immer der erste"]], "auto")}${this._txt("popup_breite", "Pop-up-Breite (px)", "zahl", "1100")}</div>
      </div>
      <div class="abschnitt">
        <h3>Player <button class="knopf zweit klein" data-akt="suchen">Automatisch suchen</button></h3>
        <p class="hinweis">Spotify, Sonos, Denon/HEOS, Echo, Fernseher … Die Kachel zeigt den, der gerade spielt; über die Chips schaltest du um.</p>
        ${pl.map((x, j) => `<div class="ein"><div class="ein-kopf"><span>Player ${j + 1}</span>${this._ib("pHoch", "mdi:arrow-up", "", j)}${this._ib("pRunter", "mdi:arrow-down", "", j)}${this._ib("pWeg", "mdi:delete-outline", "", j, "rot")}</div>
          <div class="reihe">${this._pick(`player.${j}.entity`, "Player (media_player)", ["media_player"])}</div>
          <div class="reihe klein">${this._txt(`player.${j}.name`, "Name")}${this._txt(`player.${j}.icon`, "Icon", "text", "mdi:speaker")}</div></div>`).join("")}
        <button class="knopf zweit" data-akt="pNeu">+ Player hinzufügen</button>
      </div>
      <div class="abschnitt">
        <h3>Kachel</h3>
        ${this._cb("kachel_lautstaerke", "Lautstärke-Regler", true)}
        ${this._cb("kachel_player", "Player als Chips zum Umschalten", true)}
        <p class="hinweis">Der Farbverlauf nimmt standardmäßig die Farbe des Covers (unter Farben → Farbverlauf änderbar).</p>
      </div>`;
  }
  _aktionExtra(a, el, i, j) {
    const c = this._config;
    const tausch = (x, y) => { if (y < 0 || y >= c.player.length) return false; [c.player[x], c.player[y]] = [c.player[y], c.player[x]]; return true; };
    if (a === "pNeu") { (c.player = c.player || []).push({ entity: "" }); return true; }
    if (a === "pWeg") { c.player.splice(j, 1); return true; }
    if (a === "pHoch") return tausch(j, j - 1);
    if (a === "pRunter") return tausch(j, j + 1);
    if (a === "suchen") {
      if (!this._hass) return false;
      const f = mkSuchen(this._hass);
      const da = new Set((c.player || []).map((p) => p.entity));
      const dazu = f.player.filter((e) => !da.has(e) && e !== f.tv).map((e) => ({ entity: e }));
      if (!dazu.length) return false;
      c.player = [...(c.player || []).filter((p) => p.entity), ...dazu];
      return true;
    }
    return undefined;
  }
}

/* ---------------- Registrierung ---------------- */

hfEinbetten(MedienKarte, { open: (k) => k._oeffnen(), sperre: [[MedienKarte.prototype, '_schliessen', (p) => p]], zu: (k) => k._schliessen(true), css: HF_EINB_CSS.overlay });
if (!customElements.get("medien-karte")) customElements.define("medien-karte", MedienKarte);
if (!customElements.get("medien-karte-editor")) customElements.define("medien-karte-editor", MedienKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "medien-karte")) {
  window.customCards.push({
    type: "medien-karte",
    name: "Medien Karte",
    description: "Spotify, Sonos, Denon/HEOS, Echo und Fernseher: Cover, Titel, Steuerung und Lautstärke; Pop-up mit Lautsprechern, Gruppen, Quellen, Favoriten und Anlage",
    preview: false,
  });
}

console.info(`%c MEDIEN-KARTE %c v${MK_VERSION} `, "background:#f1ede4;color:#1c1c1e;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px");
