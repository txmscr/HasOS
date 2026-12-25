/*
 * anwesenheit-karte.js  –  custom:anwesenheit-karte  v1.1.0
 *
 * Für Präsenzmelder mit Zonen, z. B. Aqara FP400 / FP300 / FP2 (über Matter oder
 * die Aqara-Integration), aber auch für jeden anderen Belegungs-Sensor.
 *
 * Kachel:  wo gerade jemand ist (Raum, Zone, seit wann), Leiste aller Räume,
 *          kleiner Raumplan des belegten Raums mit leuchtender Zone und frei
 *          wählbare Infos (Personen, Helligkeit, Dauer, Bewohner …).
 * Pop-up:  breites Fenster mit frei anordnenbaren Blöcken: Raumpläne mit live
 *          leuchtenden Zonen und Möbeln, Räume, Zonen, Aktivität (Kommen und Gehen),
 *          Belegung der letzten 24 h, Bewohner, Helligkeit, Werte, Schalter, Tasten.
 *          Alles antippbar: jede Zone öffnet ein Detail mit Dauer und Verlauf.
 * Editor:  Räume und Zonen automatisch suchen, Zonen im Raster anmalen,
 *          Möbel aufziehen, Sensor setzen.
 *
 * Installation:  /config/www/anwesenheit-karte.js
 *                Ressource: /local/anwesenheit-karte.js?v=1.1.0   (Typ: JavaScript-Modul)
 */

const AW_VERSION = "1.7.5";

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

/* Standardfarben für Zonen (dunkel-tauglich, angelehnt an die Aqara-App) */
const AW_ZONENFARBEN = ["#8c9bff", "#ffc27a", "#6cc8ff", "#d5a6ff", "#ff8fa3", "#6fe3c8", "#ffe17a", "#a6e36f", "#e09bd6", "#b0b6c3"];

/* Möbel für den Raumplan (Draufsicht). Die „Rückseite“ liegt oben, Drehung im Uhrzeigersinn. */
const AW_MOEBEL = {
  bett: "Bett", sofa: "Sofa", sessel: "Sessel", tisch: "Esstisch mit Stühlen", couchtisch: "Couchtisch",
  schreibtisch: "Schreibtisch mit Stuhl", platte: "Tisch / Werkbank", schrank: "Schrank", regal: "Regal",
  kueche: "Küchenzeile", kuehlschrank: "Kühlschrank", tv: "TV / Sideboard", tuer: "Tür", fenster: "Fenster",
  drucker: "3D-Drucker", pflanze: "Pflanze", teppich: "Teppich", wc: "WC", dusche: "Dusche", wanne: "Badewanne",
  waschbecken: "Waschbecken", waschmaschine: "Waschmaschine",
};

const AW_TYPEN = {
  plan: "Raumplan (Zonen leuchten)",
  raeume: "Räume (Übersicht)",
  zonen: "Zonen (Liste)",
  aktivitaet: "Aktivität (Kommen und Gehen)",
  statistik: "Belegung 24 h (Balken)",
  personen: "Bewohner (wer ist zuhause)",
  lux: "Helligkeit (Halbkreis)",
  werte: "Große Werte",
  schalter: "Schalter",
  tasten: "Tasten",
  liste: "Liste (Anzeigen)",
  anzeige: "Halbkreis-Anzeige (frei)",
};
const AW_MIT_EINTRAEGEN = ["werte", "schalter", "tasten", "liste", "personen"];
const AW_MIT_RAUM = ["plan", "zonen", "statistik", "lux"];

/* Infos, die auf der Kachel als Chips stehen können */
const AW_INFOS = {
  belegt: { kurz: "Belegte Räume", icon: "mdi:home-account" },
  personen: { kurz: "Personen", icon: "mdi:account-multiple" },
  zone: { kurz: "Aktive Zone", icon: "mdi:select-marker" },
  dauer: { kurz: "Dauer", icon: "mdi:timer-outline" },
  lux: { kurz: "Helligkeit", icon: "mdi:brightness-5" },
  bewohner: { kurz: "Bewohner zuhause", icon: "mdi:home-heart" },
};

const AW_DOM_ICON = {
  binary_sensor: "mdi:motion-sensor", sensor: "mdi:eye", switch: "mdi:toggle-switch", input_boolean: "mdi:toggle-switch",
  light: "mdi:lightbulb", button: "mdi:gesture-tap-button", input_button: "mdi:gesture-tap-button", script: "mdi:script-text",
  scene: "mdi:palette", person: "mdi:account", device_tracker: "mdi:account", number: "mdi:ray-vertex", select: "mdi:format-list-bulleted",
};

/* ---------------- Hilfsfunktionen ---------------- */

const awClone = (o) => JSON.parse(JSON.stringify(o ?? null));
const awEsc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const awOk = (s) => !!s && !["unavailable", "unknown"].includes(s.state);
const awNum = (s) => {
  if (!awOk(s)) return null;
  const v = parseFloat(s.state);
  return isNaN(v) ? null : v;
};
const awDom = (e) => String(e || "").split(".")[0];
const awName = (hass, e, eigen) => eigen || hass?.states?.[e]?.attributes?.friendly_name || e || "";
const awFmt = (hass, s) => {
  if (!s) return "—";
  if (hass?.formatEntityState) {
    try { return hass.formatEntityState(s); } catch (e) { /* weiter */ }
  }
  const u = s.attributes?.unit_of_measurement;
  return s.state + (u ? " " + u : "");
};
const awAttrFmt = (hass, s, a) => {
  if (hass?.formatEntityAttributeValue) {
    try { return hass.formatEntityAttributeValue(s, a); } catch (e) { /* weiter */ }
  }
  return String(s?.attributes?.[a] ?? "");
};
const awRund = (v) => {
  if (v === null || v === undefined || isNaN(v)) return "—";
  const a = Math.abs(v);
  return (a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).toLocaleString("de-DE");
};

const awAn = (s) => !!s && ["on", "open", "home", "heat", "cool", "heat_cool", "auto", "dry", "fan_only", "armed_away", "armed_home", "armed_custom_bypass", "armed_night", "armed_vacation"].includes(String(s.state).toLowerCase());


function awSchoen(v) {
  const k = String(v ?? "").toLowerCase();
  if (null) return null;
  const t = String(v ?? "").replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* Text einer Auswahl-Option (select) */
function awOptText(hass, s, o) {
  if (hass.formatEntityState) {
    try { const t = hass.formatEntityState({ ...s, state: o }); if (t && t !== o) return t; } catch (e) { /* weiter */ }
  }
  return awSchoen(o);
}

/* Belegt? true / false / null (nicht verfügbar) */
function awBelegt(s) {
  if (!awOk(s)) return null;
  const v = String(s.state).toLowerCase();
  if (["on", "home", "detected", "occupied", "true", "an", "belegt"].includes(v)) return true;
  if (["off", "not_home", "clear", "false", "aus", "frei"].includes(v)) return false;
  const n = parseFloat(v);
  return isNaN(n) ? null : n > 0;
}

/* Dauer als Text: „31 Min“, „2 Std 5 Min“, „3 Tage“ */
function awDauer(ms) {
  if (ms === null || ms === undefined || isNaN(ms)) return "—";
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return "< 1 Min";
  if (m < 60) return `${m} Min`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h} Std ${m % 60} Min` : `${h} Std`;
  const t = Math.floor(h / 24);
  return t === 1 ? "1 Tag" : `${t} Tage`;
}


/* Vergleichsschlüssel für Namen: klein, ohne Umlaute, nur Buchstaben und Ziffern */
const awKey = (s) => String(s || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");

/* ---------------- Raster und Zonen ---------------- */

/* „3,0,4,5; 5,5,5,3“ oder [[3,0,4,5]] → [[x,y,b,h], …] */
function awRects(v) {
  if (v === undefined || v === null || v === "") return [];
  const liste = Array.isArray(v) ? v : String(v).split(/[;|\n]/);
  const out = [];
  liste.forEach((r) => {
    const z = (Array.isArray(r) ? r : String(r).split(/[,\s]+/)).map((x) => parseFloat(x)).filter((x) => !isNaN(x));
    if (z.length >= 4 && z[2] > 0 && z[3] > 0) out.push(z.slice(0, 4));
  });
  return out;
}
const awRectText = (rects) => rects.map((r) => r.map((x) => Math.round(x * 100) / 100).join(",")).join("; ");
const awGanz = (rects) => rects.every((r) => r.every((x) => Number.isInteger(x)));

/* Rechtecke → Menge der Felder „x,y“ */
function awZellen(rects) {
  const s = new Set();
  rects.forEach(([x, y, b, h]) => {
    for (let i = Math.floor(x); i < x + b; i++) for (let j = Math.floor(y); j < y + h; j++) s.add(`${i},${j}`);
  });
  return s;
}

/* Felder → möglichst wenige Rechtecke (Reihen zusammenfassen, dann gleiche Reihen untereinander) */
function awRectsAusZellen(zellen) {
  const pts = [...zellen].map((k) => k.split(",").map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const laeufe = [];
  pts.forEach(([x, y]) => {
    const l = laeufe[laeufe.length - 1];
    if (l && l[1] === y && l[0] + l[2] === x) l[2]++;
    else laeufe.push([x, y, 1, 1]);
  });
  const out = [];
  laeufe.forEach((l) => {
    const oben = out.find((o) => o[0] === l[0] && o[2] === l[2] && o[1] + o[3] === l[1]);
    if (oben) oben[3]++;
    else out.push(l);
  });
  return out;
}

/* Umriss einer Feldermenge als Pfad (nur Außenkanten) */
function awUmriss(zellen, S) {
  let d = "";
  zellen.forEach((k) => {
    const [x, y] = k.split(",").map(Number);
    const X = x * S, Y = y * S;
    if (!zellen.has(`${x},${y - 1}`)) d += `M${X} ${Y}h${S}`;
    if (!zellen.has(`${x},${y + 1}`)) d += `M${X} ${Y + S}h${S}`;
    if (!zellen.has(`${x - 1},${y}`)) d += `M${X} ${Y}v${S}`;
    if (!zellen.has(`${x + 1},${y}`)) d += `M${X + S} ${Y}v${S}`;
  });
  return d;
}

/* Größtes Rechteck einer Zone (für Beschriftung und Personen-Punkt) */
const awGroesstes = (rects) => rects.reduce((a, r) => (!a || r[2] * r[3] > a[2] * a[3] ? r : a), null);

/* Hat der Raum einen Plan? */
const awHatPlan = (r) => !!r && ((r.zonen || []).some((z) => awRects(z.bereich).length) || (r.moebel || []).length > 0);

/* Größe des Rasters: aus der Konfiguration oder passend zu den Zonen */
function awRaster(r) {
  let sp = parseInt(r.spalten) || 0, re = parseInt(r.reihen) || 0;
  if (!sp || !re) {
    let mx = 0, my = 0;
    (r.zonen || []).forEach((z) => awRects(z.bereich).forEach(([x, y, b, h]) => { mx = Math.max(mx, x + b); my = Math.max(my, y + h); }));
    (r.moebel || []).forEach((m) => awRects(m.bereich).forEach(([x, y, b, h]) => { mx = Math.max(mx, x + b); my = Math.max(my, y + h); }));
    sp = sp || Math.max(8, Math.ceil(mx));
    re = re || Math.max(6, Math.ceil(my));
  }
  return { sp: Math.min(40, Math.max(2, sp)), re: Math.min(40, Math.max(2, re)) };
}

/* ---------------- Möbel (Draufsicht) ---------------- */

function awMoebelSvg(m, S) {
  const rect = awRects(m.bereich)[0];
  if (!rect) return "";
  const [x, y, b, h] = rect;
  const dreh = ((parseInt(m.drehung) || 0) % 360 + 360) % 360;
  const quer = dreh === 90 || dreh === 270;
  const W = (quer ? h : b) * S, H = (quer ? b : h) * S;
  const cx = (x + b / 2) * S, cy = (y + h / 2) * S;
  const L = -W / 2, T = -H / 2, R = W / 2, B = H / 2;
  const n = (v) => Math.round(v * 100) / 100;
  const r = (X, Y, w, hh, rx, k) => (w > 0 && hh > 0 ? `<rect x="${n(X)}" y="${n(Y)}" width="${n(w)}" height="${n(hh)}" rx="${n(Math.min(rx, w / 2, hh / 2))}" class="${k}"/>` : "");
  const kreis = (X, Y, rr, k) => `<circle cx="${n(X)}" cy="${n(Y)}" r="${n(rr)}" class="${k}"/>`;
  const linie = (d, k = "m-d") => `<path d="${d}" class="${k}"/>`;
  const k = Math.min(W, H);
  let g = "";
  switch (m.typ) {
    case "bett": {
      g += r(L, T, W, H, 2.2, "m-k");
      g += r(L + 0.6, T + 0.6, W - 1.2, Math.min(3, H * 0.09), 1.2, "m-f");
      const kissen = W >= 13 ? 2 : 1, kb = (W - 3 - (kissen - 1) * 1.4) / kissen;
      for (let i = 0; i < kissen; i++) g += r(L + 1.5 + i * (kb + 1.4), T + H * 0.11, kb, H * 0.16, 2, "m-f");
      g += r(L + 0.8, T + H * 0.34, W - 1.6, H * 0.64, 1.8, "m-b");
      g += linie(`M${n(L + 0.8)} ${n(T + H * 0.44)}H${n(R - 0.8)}`);
      break;
    }
    case "sofa":
    case "sessel": {
      g += r(L, T, W, H, 2.6, "m-k");
      const arm = Math.min(W * 0.13, 3.2);
      g += r(L, T, W, H * 0.32, 2.2, "m-f");
      g += r(L, T, arm, H, 1.8, "m-f") + r(R - arm, T, arm, H, 1.8, "m-f");
      const sitz = W - 2 * arm;
      const teile = m.typ === "sessel" ? 1 : Math.max(1, Math.round(sitz / Math.max(8, H * 0.75)));
      for (let i = 1; i < teile; i++) g += linie(`M${n(L + arm + (sitz / teile) * i)} ${n(T + H * 0.36)}V${n(B - 1)}`);
      break;
    }
    case "tisch": {
      const st = Math.min(k * 0.2, 4);
      const tw = W - 2 * st, th = H - 2 * st;
      const stuhl = (X, Y, w, hh) => r(X, Y, w, hh, 1, "m-f");
      const proSeiteV = Math.max(1, Math.round(th / 9)), proSeiteH = Math.max(1, Math.round(tw / 9));
      for (let i = 0; i < proSeiteV; i++) {
        const yy = T + st + (th / proSeiteV) * (i + 0.5) - 2.2;
        g += stuhl(L, yy, st - 0.6, 4.4) + stuhl(R - st + 0.6, yy, st - 0.6, 4.4);
      }
      if (tw >= th * 1.2 || m.stuehle === "rundum") for (let i = 0; i < proSeiteH; i++) {
        const xx = L + st + (tw / proSeiteH) * (i + 0.5) - 2.2;
        g += stuhl(xx, T, 4.4, st - 0.6) + stuhl(xx, B - st + 0.6, 4.4, st - 0.6);
      } else g += stuhl(-2.2, B - st + 0.6, 4.4, st - 0.6);
      g += r(L + st, T + st, tw, th, 1.6, "m-k");
      break;
    }
    case "couchtisch":
      g += r(L, T, W, H, 2.4, "m-k") + r(L + 1.2, T + 1.2, W - 2.4, H - 2.4, 1.6, "m-d");
      break;
    case "schreibtisch": {
      const tiefe = Math.min(H * 0.58, 7);
      g += r(L, T, W, tiefe, 1.1, "m-k");
      g += r(L + W * 0.28, T + 1, W * 0.44, 1.3, 0.6, "m-tv");
      const rr = Math.min(W * 0.2, (H - tiefe) * 0.42, 3.6);
      if (rr > 1) {
        const sy = T + tiefe + (H - tiefe) / 2;
        g += kreis(0, sy, rr, "m-f") + linie(`M${n(-rr * 0.8)} ${n(sy + rr * 1.05)}Q0 ${n(sy + rr * 1.6)} ${n(rr * 0.8)} ${n(sy + rr * 1.05)}`);
      }
      break;
    }
    case "platte":
      g += r(L, T, W, H, 1, "m-k") + r(L + 1, T + 1, W - 2, H - 2, 0.6, "m-d");
      break;
    case "schrank": {
      g += r(L, T, W, H, 0.9, "m-k");
      const tueren = Math.max(1, Math.round(W / 7));
      for (let i = 1; i < tueren; i++) g += linie(`M${n(L + (W / tueren) * i)} ${n(T + 0.6)}V${n(B - 0.6)}`);
      g += linie(`M${n(L + 0.6)} ${n(B - 1.2)}H${n(R - 0.6)}`);
      for (let i = 0; i < tueren; i++) g += linie(`M${n(L + (W / tueren) * (i + 0.5) - 1)} ${n(B - 2.4)}h2`, "m-g");
      break;
    }
    case "regal": {
      g += r(L, T, W, H, 0.6, "m-k");
      const faecher = Math.max(1, Math.round(W / 5));
      for (let i = 1; i < faecher; i++) g += linie(`M${n(L + (W / faecher) * i)} ${n(T)}V${n(B)}`);
      for (let i = 0; i < faecher; i++) g += r(L + (W / faecher) * i + 0.8, T + 0.8, W / faecher - 1.6, H - 1.6, 0.4, "m-f");
      break;
    }
    case "kueche": {
      g += r(L, T, W, H, 1, "m-k");
      g += linie(`M${n(L + 0.6)} ${n(B - 1.1)}H${n(R - 0.6)}`);
      const hk = Math.min(H * 0.32, 3.2);
      if (W >= 18) {
        const hx = R - Math.min(W * 0.28, 16), hy = T + H * 0.45;
        [[0, -1], [1, -1], [0, 1], [1, 1]].forEach(([a, c]) => (g += kreis(hx + a * hk * 2.4, hy + c * hk * 0.75, hk * 0.62, "m-d")));
        const sx = L + Math.min(W * 0.18, 10);
        g += r(sx, T + H * 0.18, Math.min(W * 0.16, 8), H * 0.55, 1.4, "m-f") + kreis(sx + Math.min(W * 0.08, 4), T + H * 0.45, 0.6, "m-d");
      } else g += r(L + W * 0.25, T + H * 0.2, W * 0.5, H * 0.5, 1.4, "m-f");
      break;
    }
    case "kuehlschrank":
      g += r(L, T, W, H, 1.2, "m-k") + linie(`M${n(L + 0.6)} ${n(T + H * 0.62)}H${n(R - 0.6)}`) + linie(`M${n(R - 2)} ${n(T + H * 0.3)}v${n(H * 0.2)}`, "m-g");
      break;
    case "tv":
      g += r(L, T + H * 0.32, W, H * 0.68, 1.1, "m-k");
      g += r(L + W * 0.1, T, W * 0.8, Math.max(1.2, H * 0.2), 0.6, "m-tv");
      for (let i = 1; i < 3; i++) g += linie(`M${n(L + (W / 3) * i)} ${n(T + H * 0.38)}V${n(B - 0.6)}`);
      break;
    case "tuer":
      g += linie(`M${n(L)} ${n(B)}V${n(T)}`, "m-tuer");
      g += linie(`M${n(L)} ${n(T)}A${n(W)} ${n(H)} 0 0 1 ${n(R)} ${n(B)}`, "m-bogen");
      g += r(L, B - 0.5, W, 0.5, 0, "m-schwelle");
      break;
    case "fenster":
      g += r(L, T, W, Math.min(H, 2.4), 0.5, "m-glas");
      break;
    case "drucker":
      g += r(L, T, W, H, 1.8, "m-k") + r(L + W * 0.16, T + H * 0.16, W * 0.68, H * 0.68, 1, "m-d") + kreis(0, 0, k * 0.08, "m-tv");
      break;
    case "pflanze": {
      const rr = k * 0.22;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g += `<ellipse cx="${n(Math.cos(a) * rr)}" cy="${n(Math.sin(a) * rr)}" rx="${n(rr * 0.95)}" ry="${n(rr * 0.5)}" transform="rotate(${n((a * 180) / Math.PI)} ${n(Math.cos(a) * rr)} ${n(Math.sin(a) * rr)})" class="m-blatt"/>`;
      }
      g += kreis(0, 0, rr * 0.45, "m-f");
      break;
    }
    case "teppich":
      g += r(L, T, W, H, 2.4, "m-teppich");
      break;
    case "wc":
      g += r(L + W * 0.15, T, W * 0.7, H * 0.28, 1, "m-k") + `<ellipse cx="0" cy="${n(T + H * 0.62)}" rx="${n(W * 0.32)}" ry="${n(H * 0.34)}" class="m-k"/>`;
      break;
    case "dusche":
      g += r(L, T, W, H, 0.8, "m-k") + linie(`M${n(L)} ${n(T)}L${n(R)} ${n(B)}M${n(R)} ${n(T)}L${n(L)} ${n(B)}`) + kreis(0, 0, k * 0.08, "m-f");
      break;
    case "wanne":
      g += r(L, T, W, H, 2, "m-k") + r(L + 1.4, T + 1.4, W - 2.8, H - 2.8, Math.min(W, H) * 0.35, "m-f");
      break;
    case "waschbecken":
      g += r(L, T, W, H, 1, "m-k") + `<ellipse cx="0" cy="${n(T + H * 0.58)}" rx="${n(W * 0.32)}" ry="${n(H * 0.3)}" class="m-f"/>` + kreis(0, T + H * 0.18, 0.6, "m-d");
      break;
    case "waschmaschine":
      g += r(L, T, W, H, 1.2, "m-k") + kreis(0, T + H * 0.56, k * 0.3, "m-d") + kreis(0, T + H * 0.56, k * 0.18, "m-f");
      break;
    default:
      g += r(L, T, W, H, 1, "m-k");
  }
  return `<g transform="translate(${n(cx)} ${n(cy)})${dreh ? ` rotate(${dreh})` : ""}">${g}</g>`;
}

/* ---------------- Raumplan ---------------- */

let awPlanNr = 0;
/* r = Raum-Konfiguration, info = Ergebnis von _raumInfo, o = { klein, ri, malen } */
function awPlanSvg(r, info, o = {}) {
  const S = 10;
  const { sp, re } = awRaster(r);
  const W = sp * S, H = re * S, pad = 4;
  const id = "p" + ++awPlanNr;
  const fs = Math.max(W, H) / (o.klein ? 30 : 40);
  const zonen = (r.zonen || []).map((z, zi) => ({ z, zi, rects: awRects(z.bereich), inf: info?.zonen?.[zi] || {} })).filter((x) => x.rects.length);
  let fuell = "", rand = "", text = "", marker = "";
  zonen.forEach(({ z, zi, rects, inf }) => {
    const farbe = awFarbe(z.farbe) || AW_ZONENFARBEN[zi % AW_ZONENFARBEN.length];
    const an = inf.an === true, aus = inf.an === null || !z.entity;
    const kl = `zone ${an ? "an" : ""} ${aus ? "ohne" : ""}`;
    const det = !o.malen && z.entity ? ` data-detail="${awEsc(z.entity)}" data-dname="${awEsc(z.name || "")}" data-dicon="mdi:motion-sensor" data-dfarbe="${awEsc(farbe)}"` : "";
    let f = "", u = "";
    if (awGanz(rects)) {
      const zl = awZellen(rects);
      f = awRectsAusZellen(zl).map(([x, y, b, h]) => `<rect x="${x * S}" y="${y * S}" width="${b * S}" height="${h * S}"/>`).join("");
      u = `<path d="${awUmriss(zl, S)}"/>`;
    } else {
      f = rects.map(([x, y, b, h]) => `<rect x="${x * S}" y="${y * S}" width="${b * S}" height="${h * S}" rx="1.5"/>`).join("");
      u = rects.map(([x, y, b, h]) => `<rect x="${x * S}" y="${y * S}" width="${b * S}" height="${h * S}" rx="1.5"/>`).join("");
    }
    fuell += `<g class="${kl} z-fuell" style="--zf:${farbe}"${det}>${f}</g>`;
    rand += `<g class="${kl} z-rand" style="--zf:${farbe}">${u}</g>`;
    const g = awGroesstes(rects);
    if (!o.klein && z.name && o.beschriftung !== false) {
      const max = Math.max(2, Math.floor((g[2] * S - 3) / (fs * 0.56)));
      const name = z.name.length > max ? z.name.slice(0, Math.max(1, max - 1)) + "…" : z.name;
      text += `<text x="${g[0] * S + 2}" y="${g[1] * S + fs + 1.5}" class="${kl} z-text" style="--zf:${farbe};font-size:${fs}px"${det}>${awEsc(name)}</text>`;
    }
    if (an) {
      const cx = (g[0] + g[2] / 2) * S, cy = (g[1] + g[3] / 2) * S + (o.klein ? 0 : fs * 0.4);
      const pr = Math.max(2.6, fs * (o.klein ? 0.9 : 0.85));
      const anzahl = inf.personen > 1 ? inf.personen : 0;
      marker += `<g class="person" style="--zf:${farbe}"${det}>
        <circle cx="${cx}" cy="${cy}" r="${pr}" class="p-puls"/>
        <circle cx="${cx}" cy="${cy}" r="${pr}" class="p-punkt"/>
        <circle cx="${cx}" cy="${cy - pr * 0.28}" r="${pr * 0.3}" class="p-kopf"/>
        <path d="M${cx - pr * 0.55} ${cy + pr * 0.58}a${pr * 0.55} ${pr * 0.5} 0 0 1 ${pr * 1.1} 0z" class="p-kopf"/>
        ${anzahl ? `<text x="${cx + pr * 0.95}" y="${cy - pr * 0.6}" class="p-zahl" style="font-size:${fs * 0.9}px">${anzahl}</text>` : ""}
      </g>`;
    }
  });
  const moebel = (r.moebel || []).map((m) => awMoebelSvg(m, S)).join("");
  /* Sensor mit Sichtfeld */
  let sensor = "", sensorPunkt = "";
  const sp0 = awRects(r.sensor ? r.sensor + ",1,1" : "")[0];
  if (sp0 && r.sensor_zeigen !== false) {
    const sx = Math.min(W, Math.max(0, sp0[0] * S)), sy = Math.min(H, Math.max(0, sp0[1] * S));
    let w = parseFloat(r.sensor_winkel);
    if (isNaN(w)) {
      const dx = (sx <= 0 ? 1 : sx >= W ? -1 : 0), dy = (sy <= 0 ? 1 : sy >= H ? -1 : 0);
      w = dx || dy ? (Math.atan2(dy, dx) * 180) / Math.PI : 90;
    }
    const halb = (parseFloat(r.sensor_feld) || 120) / 2;
    const rad = Math.hypot(W, H) * 1.1;
    const p = (a) => `${(sx + Math.cos((a * Math.PI) / 180) * rad).toFixed(1)} ${(sy + Math.sin((a * Math.PI) / 180) * rad).toFixed(1)}`;
    sensor = `<path d="M${sx} ${sy}L${p(w - halb)}A${rad} ${rad} 0 0 1 ${p(w + halb)}Z" fill="url(#${id}k)" clip-path="url(#${id}c)" class="kegel ${info?.an ? "an" : ""}"/>`;
    sensorPunkt = `<g class="sensor ${info?.an ? "an" : ""}"><circle cx="${sx}" cy="${sy}" r="${fs * 0.95}" class="s-ring"/><circle cx="${sx}" cy="${sy}" r="${fs * 0.55}" class="s-punkt"/></g>`;
  }
  const raster = r.raster !== false && !o.klein ? `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${id}r)" class="raster-muster"/>` : "";
  const malen = o.malen ? o.malen : "";
  return `<svg class="plan ${o.klein ? "klein" : ""} ${info?.an ? "belegt" : ""}" viewBox="${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}" preserveAspectRatio="xMidYMid meet">
    <defs>
      <pattern id="${id}r" width="${S}" height="${S}" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="0.55" class="r-punkt"/><path d="M0 0H${S}M0 0V${S}" class="r-linie"/></pattern>
      <radialGradient id="${id}k" gradientUnits="userSpaceOnUse" cx="${sp0 ? Math.min(W, Math.max(0, sp0[0] * S)) : 0}" cy="${sp0 ? Math.min(H, Math.max(0, sp0[1] * S)) : 0}" r="${Math.hypot(W, H)}">
        <stop offset="0" class="k-a"/><stop offset="1" class="k-b"/>
      </radialGradient>
      <clipPath id="${id}c"><rect x="0" y="0" width="${W}" height="${H}" rx="3"/></clipPath>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" rx="3" class="boden"/>
    ${raster}${sensor}${fuell}
    <g class="moebel">${moebel}</g>
    ${rand}${text}${marker}${sensorPunkt}
    <rect x="-1.4" y="-1.4" width="${W + 2.8}" height="${H + 2.8}" rx="4" class="wand-schein"/>
    <rect x="-1.4" y="-1.4" width="${W + 2.8}" height="${H + 2.8}" rx="4" class="wand"/>
    ${malen}
  </svg>`;
}

/* Balken „belegt / frei“ über die Zeit */
function awBand(daten, stunden, farbe) {
  const ende = Date.now(), start = ende - stunden * 3600000;
  const pts = daten.map((p) => ({ t: Math.max(p.t, start), s: p.s })).sort((a, b) => a.t - b.t);
  if (!pts.length) return `<div class="d-lade">Keine Verlaufsdaten</div>`;
  let an = 0, rein = 0, teile = "";
  pts.forEach((p, k) => {
    const bis = k + 1 < pts.length ? pts[k + 1].t : ende;
    const b = awBelegt({ state: p.s });
    if (b === true) {
      an += bis - p.t;
      if (k === 0 || awBelegt({ state: pts[k - 1].s }) !== true) rein++;
      const x = ((p.t - start) / (ende - start)) * 100, w = Math.max(0.25, ((bis - p.t) / (ende - start)) * 100);
      teile += `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="10" rx="0.6"/>`;
    }
  });
  const zeitText = (t) => (stunden > 24 ? new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit" }) : new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }));
  return `<div class="band-wrap">
    <svg viewBox="0 0 100 10" preserveAspectRatio="none" class="band" style="--zf:${farbe}"><rect x="0" y="0" width="100" height="10" rx="0.8" class="band-bg"/>${teile}</svg>
    <div class="g-achse-x"><span>${zeitText(start)}</span><span>${zeitText(start + (ende - start) / 2)}</span><span>jetzt</span></div>
    <div class="g-werte"><span>Belegt <b>${awDauer(an)}</b></span><span>Anteil <b>${Math.round((an / (ende - start)) * 100)} %</b></span><span>Betreten <b>${rein}×</b></span></div>
  </div>`;
}

function awHalb(anteil, farbe, wert, label, glanz) {
  const p = Math.max(0, Math.min(100, Math.round((anteil || 0) * 1000) / 10));
  return `<div class="halb ${glanz ? "glanz" : ""}" style="--hf:${farbe}">
    <svg viewBox="0 0 200 112">
      <path d="M18 100 A82 82 0 0 1 182 100" class="h-bg" pathLength="100"/>
      ${p > 0 ? `<path d="M18 100 A82 82 0 0 1 182 100" class="h-wert" pathLength="100" stroke-dasharray="${p} 100"/>` : ""}
    </svg>
    <div class="h-mitte"><div class="h-wert-t">${wert}</div>${label ? `<div class="h-label">${awEsc(label)}</div>` : ""}</div>
  </div>`;
}

/* Liniendiagramm aus Verlaufsdaten */
function awGraphSvg(daten, stunden, o = {}) {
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
  const ein = o.einheit ? " " + awEsc(o.einheit) : "";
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
    <div class="g-achse-y"><span>${awRund(max)}</span><span>${awRund(min)}</span></div>
    <div class="g-achse-x"><span>${zeitText(start)}</span><span>${zeitText(start + (ende - start) / 2)}</span><span>jetzt</span></div>
    <div class="g-werte"><span>Min <b>${awRund(echtMin)}${ein}</b></span><span>Ø <b>${awRund(mittel)}${ein}</b></span><span>Max <b>${awRund(echtMax)}${ein}</b></span></div>
  </div>`;
}

function awZeit(t) {
  if (!t || isNaN(t)) return "—";
  const d = new Date(t), heute = new Date();
  const z = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const tage = Math.round((new Date(heute.toDateString()) - new Date(d.toDateString())) / 86400000);
  if (tage === 0) return z;
  if (tage === 1) return `gestern ${z}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${z}`;
}

/* Farben (Blöcke + Akzent) als CSS-Variablen */
function awFarbVars(c) {
  const v = {};
  const b = hfBlock(c);
  if (b) v["--aw-blockbg"] = b;
  const a = hfAkzent(c);
  if (a) { v["--aw-akzent"] = a.farbe; v["--aw-akzent-text"] = a.text; }
  return v;
}
const AW_FARBEN_OPT = {
  akzent: "#f1ede4",
  akzentName: "Creme",
  akzentHilfe: "Färbt belegte Räume, den Personen-Punkt, aktive Knöpfe und das Sichtfeld des Sensors.",
  status: "Grün, wenn jemand da ist",
};
const awFarbe = (c) => (typeof hfFarbe === "function" ? hfFarbe(c) : c) || "";

/* ---------------- Präsenzmelder automatisch finden ---------------- */

const AW_WEG = /\b(presence|praesenz|präsenz|präsenzmelder|praesenzmelder|anwesenheit|occupancy|belegung|fp\d+|fp2|mmwave|sensor|spatial|multi)\b/gi;
const awSauber = (s) => String(s || "").replace(AW_WEG, " ").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();

/* Liefert Kandidaten { name, belegung, lux, personen, bereich } aus Geräten oder (ohne Geräte) aus Entity-IDs */
function awKandidaten(hass) {
  const st = hass?.states || {}, reg = hass?.entities || {}, devs = hass?.devices || {}, areas = hass?.areas || {};
  const ids = Object.keys(st);
  const istBelegung = (e) => e.startsWith("binary_sensor.") && (["occupancy", "presence"].includes(st[e]?.attributes?.device_class) || /occupan|presence|praesenz|anwesen|belegung/.test(e));
  const istLux = (e) => e.startsWith("sensor.") && (st[e]?.attributes?.device_class === "illuminance" || /illuminan|lux|helligkeit|beleuchtung/.test(e));
  const istAnzahl = (e) => e.startsWith("sensor.") && /count|anzahl|people|personen|zaehler|zählerstand|zaehlerstand|target/.test(e) && !istLux(e);
  const out = [];
  const proGeraet = {};
  ids.filter(istBelegung).forEach((e) => {
    const d = reg[e]?.device_id;
    if (d && devs[d]) (proGeraet[d] = proGeraet[d] || []).push(e);
  });
  Object.entries(proGeraet).forEach(([d, belegungen]) => {
    const dev = devs[d];
    const alle = ids.filter((e) => reg[e]?.device_id === d);
    const name = dev.name_by_user || dev.name || "";
    out.push({
      name, model: dev.model || "",
      belegung: belegungen.sort((a, b) => a.length - b.length)[0],
      lux: alle.find(istLux) || "",
      personen: alle.find(istAnzahl) || "",
      bereich: areas[dev.area_id]?.name || "",
    });
  });
  /* Ohne Geräte: nach Entity-ID */
  if (!out.length) {
    ids.filter(istBelegung).forEach((e) => {
      const stamm = e.split(".")[1].replace(/_(occupancy|belegung|anwesenheit|presence|praesenz)(_\d+)?$/, "");
      const name = st[e]?.attributes?.friendly_name?.replace(/\s*(belegung|occupancy|anwesenheit|presence)\s*$/i, "") || stamm.replace(/_/g, " ");
      out.push({
        name, model: "",
        belegung: e,
        lux: ids.find((x) => istLux(x) && x.split(".")[1].startsWith(stamm + "_")) || "",
        personen: ids.find((x) => istAnzahl(x) && x.split(".")[1].startsWith(stamm + "_")) || "",
        bereich: "",
      });
    });
  }
  /* Präsenzmelder bevorzugen (Aqara FP400/FP300/FP2, „Presence …“), sonst alle */
  const praes = out.filter((k) => /fp\d|fp2|presence|präsenz|praesenz|anwesen|mmwave|spatial/i.test(k.name + " " + k.model));
  return (praes.length ? praes : out).sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name));
}

/* Kandidaten zu Räumen mit Zonen ordnen: „Presence Schlafzimmer Bett“ ist Zone von „Presence Schlafzimmer“ */
function awSuchen(hass) {
  const kand = awKandidaten(hass);
  const raeume = [];
  kand.forEach((k) => {
    const eltern = raeume.filter((r) => awKey(k.name).startsWith(awKey(r._roh)) && awKey(k.name) !== awKey(r._roh)).sort((a, b) => b._roh.length - a._roh.length)[0];
    if (!eltern) {
      raeume.push({ _roh: k.name, _bereich: k.bereich, name: awSauber(k.name) || k.bereich || k.name, belegung: k.belegung, ...(k.lux ? { lux: k.lux } : {}), ...(k.personen ? { personen: k.personen } : {}), zonen: [] });
      return;
    }
    let rest = k.name.slice(eltern._roh.length).trim();
    if (!rest || awKey(k.name).indexOf(awKey(eltern._roh)) !== 0) rest = awSauber(k.name);
    const z = { name: rest.replace(/^[-–:·]\s*/, ""), entity: k.belegung };
    if (k.personen) z.personen = k.personen;
    if (k.lux) z.lux = k.lux;
    if (k.bereich && eltern._bereich && awKey(k.bereich) !== awKey(eltern._bereich)) z.als_raum = true;
    eltern.zonen.push(z);
  });
  raeume.forEach((r) => {
    r.icon = awRaumIcon(r.name);
    delete r._roh; delete r._bereich;
    if (!r.zonen.length) delete r.zonen;
  });
  /* Räume mit Zonen zuerst */
  return raeume.sort((a, b) => (b.zonen || []).length - (a.zonen || []).length);
}

/* Zonen ohne Lage automatisch im Raster anordnen */
function awAnordnen(r) {
  const zonen = (r.zonen || []).filter((z) => !awRects(z.bereich).length);
  if (!zonen.length) return r;
  const proReihe = 3, b = 4, h = 3;
  const start = (r.zonen || []).flatMap((z) => awRects(z.bereich)).reduce((m, [, y, , hh]) => Math.max(m, y + hh), 0);
  zonen.forEach((z, i) => { z.bereich = `${(i % proReihe) * b},${start + Math.floor(i / proReihe) * h},${b},${h}`; });
  r.spalten = Math.max(parseInt(r.spalten) || 0, proReihe * b);
  r.reihen = Math.max(parseInt(r.reihen) || 0, start + Math.ceil(zonen.length / proReihe) * h);
  return r;
}

function awRaumIcon(name) {
  const k = awKey(name);
  const t = [
    [/schlaf|bed/, "mdi:bed-king-outline"], [/wohn|living|lounge/, "mdi:sofa-outline"], [/kueche|kitchen/, "mdi:countertop-outline"],
    [/bad|wc|toilet|dusch|bath/, "mdi:shower-head"], [/buero|arbeit|office/, "mdi:desk"], [/kind|kids/, "mdi:teddy-bear"],
    [/flur|diele|gang|eingang|hall/, "mdi:door-open"], [/abstell|lager|keller|vorrat|drucker/, "mdi:printer-3d"],
    [/ess|dining/, "mdi:silverware-fork-knife"], [/garten|balkon|terrasse/, "mdi:flower-outline"], [/gast/, "mdi:bed-outline"],
  ].find(([re]) => re.test(k));
  return t ? t[1] : "mdi:floor-plan";
}

/* Leere Entitäten in vorhandenen Räumen/Zonen über die Namen füllen; fehlende Räume/Zonen ergänzen */
function awErgaenzen(cfg, hass) {
  const gefunden = awSuchen(hass);
  let n = 0;
  const raeume = (cfg.raeume = Array.isArray(cfg.raeume) ? cfg.raeume : []);
  gefunden.forEach((g) => {
    let r = raeume.find((x) => awKey(x.name) === awKey(g.name)) || raeume.find((x) => x.belegung && x.belegung === g.belegung);
    if (!r) {
      /* Schon als Zone in einem anderen Raum eingetragen (z. B. Küche im Plan des Wohnzimmers)? */
      const zonen = raeume.flatMap((x) => x.zonen || []);
      if (zonen.some((z) => z.entity && z.entity === g.belegung)) return;
      const z = zonen.find((x) => !x.entity && awKey(x.name) === awKey(g.name));
      if (z) {
        z.entity = g.belegung;
        if (g.lux && !z.lux) z.lux = g.lux;
        if (g.personen && !z.personen) z.personen = g.personen;
        n++;
        return;
      }
      raeume.push(awAnordnen(g)); n++; return;
    }
    ["belegung", "lux", "personen"].forEach((k) => { if (!r[k] && g[k]) { r[k] = g[k]; n++; } });
    (g.zonen || []).forEach((gz) => {
      r.zonen = r.zonen || [];
      const z = r.zonen.find((x) => awKey(x.name) === awKey(gz.name)) || r.zonen.find((x) => x.entity && x.entity === gz.entity)
        || r.zonen.find((x) => !x.entity && awKey(x.name) && (awKey(gz.name).includes(awKey(x.name)) || awKey(x.name).includes(awKey(gz.name))));
      if (!z) { r.zonen.push({ ...gz }); n++; return; }
      ["entity", "lux", "personen"].forEach((k) => { if (!z[k] && gz[k]) { z[k] = gz[k]; n++; } });
      if (gz.als_raum && z.als_raum === undefined) { z.als_raum = true; n++; }
    });
    awAnordnen(r);
  });
  return n;
}

/* Beispiel-Konfiguration für „+ Karte hinzufügen“ */
function awStandard(hass) {
  let raeume = awSuchen(hass).map(awAnordnen);
  if (!raeume.length) {
    raeume = [{
      name: "Wohnzimmer", icon: "mdi:sofa-outline", belegung: "", spalten: 12, reihen: 8, sensor: "12,0",
      zonen: [
        { name: "Sofa", entity: "", bereich: "6,0,6,3" },
        { name: "Essbereich", entity: "", bereich: "0,0,4,4" },
        { name: "Freier Raum", entity: "", bereich: "4,3,8,5; 0,4,4,4" },
      ],
      moebel: [
        { typ: "sofa", bereich: "6.5,0,5,1.8" }, { typ: "couchtisch", bereich: "8,2.2,2,1.2" },
        { typ: "tisch", bereich: "0.5,0.5,3,3" }, { typ: "tv", bereich: "7,6.6,4,1.4", drehung: 180 },
      ],
    }];
  }
  const mitPlan = raeume.filter(awHatPlan);
  return {
    type: "custom:anwesenheit-karte",
    name: "Anwesenheit",
    icon: "mdi:home-account",
    raeume,
    ...(mitPlan.length > 1 ? { kachel_plan: "alle" } : {}),
    kachel_infos: ["zone", "personen"],
    bloecke: [
      ...mitPlan.slice(0, 2).map((r) => ({ typ: "plan", raum: r.name, breite: 2, hoehe: 2 })),
      { typ: "raeume", titel: "Räume", breite: 2, hoehe: 1 },
      { typ: "aktivitaet", titel: "Aktivität", breite: 1, hoehe: 2 },
      { typ: "statistik", titel: "Belegung 24 h", breite: 1, hoehe: 2 },
    ],
  };
}

/* ---------------- Styles ---------------- */

const AW_PLAN_CSS = `
/* ---------- Raumplan ---------- */
svg.plan { display: block; width: 100%; height: 100%; overflow: visible; }
.plan .boden { fill: rgba(255,255,255,.028); }
.plan .r-punkt { fill: rgba(255,255,255,.16); }
.plan .r-linie { stroke: rgba(255,255,255,.035); stroke-width: .3; fill: none; }
.plan .wand { fill: none; stroke: rgba(255,255,255,.5); stroke-width: 1.5; }
.plan .wand-schein { fill: none; stroke: rgba(255,255,255,.05); stroke-width: 5; }
.plan .k-a { stop-color: var(--aw-akzent); stop-opacity: .16; }
.plan .k-b { stop-color: var(--aw-akzent); stop-opacity: 0; }
.plan .kegel { opacity: .55; }
.plan .kegel.an { opacity: 1; animation: aw-kegel 3s ease-in-out infinite; }
.plan .sensor .s-punkt { fill: var(--aw-akzent); }
.plan .sensor .s-ring { fill: none; stroke: var(--aw-akzent); stroke-width: .6; opacity: .5; transform-box: fill-box; transform-origin: center; }
.plan .sensor.an .s-ring { animation: aw-ring 2.4s ease-out infinite; }
.plan .zone { transition: fill-opacity .4s, stroke-opacity .4s; }
.plan .z-fuell { fill: var(--zf); fill-opacity: .1; }
.plan .z-fuell.an { fill-opacity: .3; animation: aw-atmen 2.8s ease-in-out infinite; }
.plan .z-fuell.ohne { fill-opacity: .06; }
.plan .z-rand { fill: none; stroke: var(--zf); stroke-opacity: .4; stroke-width: .7; stroke-linecap: round; stroke-dasharray: 2 1.6; pointer-events: none; }
.plan .z-rand.an { stroke-opacity: 1; stroke-width: 1.1; stroke-dasharray: none; filter: drop-shadow(0 0 2.5px var(--zf)) drop-shadow(0 0 6px var(--zf)); }
.plan .z-rand.ohne { stroke-opacity: .22; }
.plan .z-text { fill: rgba(255,255,255,.62); font-family: inherit; font-weight: 500; letter-spacing: .01em; }
.plan .z-text.an { fill: #fff; font-weight: 700; }
.plan .z-text.ohne { fill: rgba(255,255,255,.38); }
.plan [data-detail] { cursor: pointer; }
.plan .z-fuell[data-detail]:hover { fill-opacity: .2; }
.plan .z-fuell.an[data-detail]:hover { fill-opacity: .42; }
.plan .moebel { pointer-events: none; }
.plan .m-k { fill: #2c2d33; fill-opacity: .92; stroke: rgba(255,255,255,.3); stroke-width: .55; }
.plan .m-f { fill: rgba(255,255,255,.09); stroke: rgba(255,255,255,.2); stroke-width: .4; }
.plan .m-b { fill: rgba(255,255,255,.07); stroke: rgba(255,255,255,.16); stroke-width: .4; }
.plan .m-d { fill: none; stroke: rgba(255,255,255,.2); stroke-width: .45; }
.plan .m-g { fill: none; stroke: rgba(255,255,255,.45); stroke-width: .6; stroke-linecap: round; }
.plan .m-tv { fill: rgba(150,190,255,.22); stroke: rgba(170,205,255,.55); stroke-width: .4; }
.plan .m-tuer { fill: none; stroke: rgba(255,255,255,.7); stroke-width: 1.1; stroke-linecap: round; }
.plan .m-bogen { fill: none; stroke: rgba(255,255,255,.28); stroke-width: .45; stroke-dasharray: 1.2 1; }
.plan .m-schwelle { fill: rgba(255,255,255,.35); }
.plan .m-glas { fill: rgba(150,200,255,.14); stroke: rgba(150,200,255,.55); stroke-width: .45; }
.plan .m-blatt { fill: rgba(120,220,140,.22); stroke: rgba(120,220,140,.5); stroke-width: .35; }
.plan .m-teppich { fill: rgba(255,255,255,.035); stroke: rgba(255,255,255,.16); stroke-width: .45; stroke-dasharray: 1.4 1; }
.plan .person .p-punkt { fill: var(--zf); filter: drop-shadow(0 0 3px var(--zf)); }
.plan .person .p-puls { fill: var(--zf); transform-box: fill-box; transform-origin: center; animation: aw-ring 2s ease-out infinite; }
.plan .person .p-kopf { fill: #16161a; fill-opacity: .85; }
.plan .person .p-zahl { fill: #fff; font-weight: 700; }
.plan.klein .wand { stroke-width: 2.2; }
.plan.klein .z-rand.an { stroke-width: 1.8; }
.plan.klein .m-k { stroke-width: .8; }
ha-card.kachel.hell .plan .m-k { fill: #e9e9ee; stroke: rgba(0,0,0,.3); }
ha-card.kachel.hell .plan .wand { stroke: rgba(0,0,0,.45); }
ha-card.kachel.hell .plan .boden { fill: rgba(0,0,0,.04); }

`;

const AW_CSS = `
:host {
  --aw-bg: var(--ha-card-background, var(--card-background-color, #1c1c1e));
  --aw-block: rgba(255,255,255,.045);
  --aw-blockbg: var(--aw-block);
  --aw-block2: rgba(255,255,255,.08);
  --aw-rand: rgba(255,255,255,.07);
  --aw-text: var(--primary-text-color, #fff);
  --aw-text2: var(--secondary-text-color, #9a9aa0);
  --aw-akzent: #f1ede4;
  --aw-akzent-text: #1c1c1e;
  --aw-gruen: #34c759;
  --aw-gelb: #ffcc00;
  --aw-rot: #ff453a;
  --aw-blau: #0a9be8;
  --aw-orange: #ff9f0a;
  --aw-grau: #8e8e93;
  --aw-radius: 24px;
}
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }

/* ---------- Kachel ---------- */
ha-card.kachel {
  display: block; position: relative; overflow: hidden; height: 100%; min-height: 190px;
  border-radius: var(--aw-radius); cursor: pointer; background: var(--aw-bg);
  border: 1px solid var(--aw-rand); color: var(--aw-text); transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.k-bild { position: absolute; right: 1%; top: 19%; width: 52%; height: 47%; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.k-bild .roboter-img { width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 12px 18px rgba(0,0,0,.45)); }
.k-bild .roboter-img svg, .b-rob-bild .roboter-img svg, .d-rob-bild .roboter-img svg { width: 100%; height: 100%; display: block; }
.inhalt { position: relative; height: 100%; min-height: 190px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgba(255,255,255,.1); color: var(--aw-akzent); --mdc-icon-size: 24px; }
.kopf-text { min-width: 0; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { font-size: 12.5px; color: var(--aw-text2); display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.punkt { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--sf, var(--aw-grau)); box-shadow: 0 0 8px var(--sf, transparent); }
.laedt .punkt, .aktiv .punkt { animation: aw-puls 1.6s ease-in-out infinite; }
.k-unten { display: flex; flex-direction: column; gap: 10px; }
.k-akku { display: flex; align-items: flex-end; gap: 12px; max-width: 62%; }
.k-akku-zahl { font-size: 34px; font-weight: 700; line-height: 1; letter-spacing: -.02em; display: flex; align-items: baseline; gap: 2px; }
.k-akku-zahl small { font-size: 15px; font-weight: 600; opacity: .7; }
.k-akku-zahl ha-icon { --mdc-icon-size: 22px; color: var(--hf); align-self: center; margin-right: 4px; }
.k-akku-rest { font-size: 13px; color: var(--aw-text2); padding-bottom: 3px; white-space: nowrap; }
.balken { position: relative; height: 10px; border-radius: 6px; background: rgba(255,255,255,.12); overflow: visible; }
.balken > .fuell { height: 100%; border-radius: inherit; background: var(--hf); transition: width .6s ease; position: relative; overflow: hidden; }
.laedt .balken > .fuell::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.4), transparent); animation: aw-glanz 2s linear infinite; }
.balken .limit { position: absolute; top: -3px; bottom: -3px; width: 3px; border-radius: 2px; background: var(--aw-akzent); box-shadow: 0 0 6px rgba(0,0,0,.5); }
.k-akku-wrap { max-width: 52%; display: flex; flex-direction: column; gap: 8px; }
.k-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.k-chip { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.08); font-size: 12.5px; font-weight: 500; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; --mdc-icon-size: 15px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.k-chip ha-icon { color: var(--aw-text2); flex: none; }
.k-chip.warn ha-icon { color: var(--aw-orange); }
.k-chip.gut ha-icon { color: var(--aw-gruen); }
.k-chip.akz { background: color-mix(in srgb, var(--aw-akzent) 18%, transparent); }
.k-chip.akz ha-icon { color: var(--aw-akzent); }
.k-chip .k-lbl { color: var(--aw-text2); }
ha-card.kachel.hell { color: #1c1c1e; --aw-text: #1c1c1e; --aw-text2: rgba(0,0,0,.6); }
ha-card.kachel.hell .ikon, ha-card.kachel.hell .k-chip { background: rgba(0,0,0,.08); }
ha-card.kachel.hell .balken { background: rgba(0,0,0,.12); }
ha-card.kachel.mit-bild { color: #fff; --aw-text2: rgba(255,255,255,.75); }

@keyframes aw-puls { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes aw-glanz { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes aw-blitz { 0%,100% { opacity: 1; } 50% { opacity: .4; } }

/* ---------- Pop-up ---------- */
.overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); opacity: 0; transition: opacity .2s ease; font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif); }
.overlay.sichtbar { opacity: 1; }
.fenster { width: min(var(--pb, 1300px), 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--aw-bg); color: var(--aw-text); border: 1px solid var(--aw-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.5); overflow: hidden; transform: translateY(18px) scale(.98); transition: transform .25s ease; }
.sichtbar .fenster { transform: none; }
.p-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 12px; }
.p-kopf .ikon { background: var(--aw-block2); }
.p-kurz { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.pill { padding: 6px 12px; border-radius: 999px; background: var(--aw-block2); font-size: 13px; font-weight: 600; white-space: nowrap; display: flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
.pill ha-icon { color: var(--hf, var(--aw-text2)); }
.zu { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--aw-block2); display: grid; place-items: center; --mdc-icon-size: 20px; }
.p-body { overflow: auto; padding: 4px 18px 18px; }
.raster { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(150px, auto); grid-auto-flow: row dense; gap: 14px; }
.block { position: relative; min-width: 0; background: var(--aw-blockbg); color: var(--aw-text); border: 1px solid var(--aw-rand); border-radius: 22px; padding: 14px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.w1 { grid-column: span 1; } .w2 { grid-column: span 2; } .w3 { grid-column: span 3; } .w4 { grid-column: span 4; }
.h2 { grid-row: span 2; } .h3 { grid-row: span 3; }
.b-titel { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--aw-text2); }
.b-titel .rechts { display: flex; gap: 8px; text-transform: none; letter-spacing: 0; font-weight: 500; align-items: center; --mdc-icon-size: 15px; }
.fehlt { opacity: .45; }
.b-leer { flex: 1; display: grid; place-items: center; color: var(--aw-text2); font-size: 13px; text-align: center; }

/* Halbkreis */
.halb { position: relative; width: 100%; max-width: 280px; margin: auto; aspect-ratio: 200 / 120; }
.halb svg { width: 100%; height: auto; display: block; overflow: visible; }
.h-bg { fill: none; stroke: rgba(255,255,255,.08); stroke-width: 22; }
.h-wert { fill: none; stroke: var(--hf); stroke-width: 22; transition: stroke-dasharray .6s ease; }
.glanz .h-wert { animation: aw-sanft 2.4s ease-in-out infinite; }
@keyframes aw-sanft { 0%,100% { opacity: 1; } 50% { opacity: .7; } }
.h-mitte { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.h-wert-t { font-size: 34px; font-weight: 700; letter-spacing: -.02em; line-height: 1; white-space: nowrap; }
.h-wert-t small { font-size: 16px; font-weight: 600; opacity: .7; margin-left: 2px; }
.h-label { font-size: 13px; color: var(--aw-text2); }
.b-halb { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.b-halb-unter { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--aw-text2); }

/* Listen */
.liste { display: flex; flex-direction: column; gap: 6px; }
.zeile { display: flex; align-items: center; gap: 12px; padding: 10px 10px; border-radius: 14px; min-height: 48px; }
.zeile > ha-icon { flex: none; color: var(--aw-text2); --mdc-icon-size: 22px; }
.zeile.an > ha-icon { color: var(--aw-akzent); }
.zeile.warn > ha-icon { color: var(--aw-orange); }
.z-name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.z-name small { display: block; font-size: 11.5px; color: var(--aw-text2); }
.z-wert { font-size: 14.5px; font-weight: 600; white-space: nowrap; text-align: right; }

/* Große Werte */
.werte { flex: 1; display: flex; flex-direction: column; gap: 10px; }
.wert { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 12px 14px; border-radius: 18px; background: var(--aw-block); position: relative; min-height: 76px; transition: background .2s; }
.wert:hover { background: var(--aw-block2); }
.wert ha-icon { position: absolute; right: 14px; top: 12px; color: var(--aw-text2); --mdc-icon-size: 24px; }
.w-name { font-size: 13px; color: var(--aw-text2); padding-right: 30px; }
.w-wert { font-size: 26px; font-weight: 500; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Schalter */
.schalter-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; flex: 1; align-content: start; }
.schalter { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 16px; background: var(--aw-block); text-align: left; transition: background .2s; min-height: 62px; }
.schalter .s-ikon { flex: none; width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: var(--aw-block2); color: var(--aw-text2); --mdc-icon-size: 22px; transition: all .2s; }
.schalter.an { background: color-mix(in srgb, var(--aw-akzent) 10%, transparent); }
.schalter.an .s-ikon { background: var(--aw-akzent); color: var(--aw-akzent-text); }
.schalter .z-name { font-weight: 500; }

/* Tasten */
.tasten { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; flex: 1; align-content: center; }
.taste { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 14px 8px; border-radius: 16px; background: var(--aw-block); font-size: 13px; font-weight: 500; --mdc-icon-size: 24px; }
.taste:active { background: var(--aw-block2); }
.taste.an { background: color-mix(in srgb, var(--aw-akzent) 16%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--aw-akzent) 55%, transparent); }
.taste.an ha-icon { color: var(--aw-akzent); }

/* Kippschalter */
.kipp { flex: none; position: relative; width: 44px; height: 26px; border-radius: 999px; background: rgba(255,255,255,.14); transition: background .2s; padding: 0; }
.kipp::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); transition: transform .2s; }
.kipp.an { background: var(--aw-gruen); }
.kipp.an::after { transform: translateX(18px); }

/* Pop-up mit Bild */
.fenster.mit-bild { background-size: cover; background-position: center; }
.fenster.mit-bild .block { background: rgba(20,20,22,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-color: rgba(255,255,255,.1); }
.fenster.mit-bild, .fenster.mit-bild .b-titel { color: #fff; }

/* Klickbar */
[data-detail], .klickbar { cursor: pointer; }
.zeile[data-detail] { transition: background .15s, transform .15s; }
.zeile[data-detail]:hover, .schalter[data-detail]:hover { background: var(--aw-block2); }
.zeile[data-detail]:active, .wert:active { transform: scale(.98); }
.block.klickbar:hover { border-color: rgba(255,255,255,.14); }
.schalter .s-ikon { border: 0; cursor: pointer; }

/* Detail-Pop-up */
.detail { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.45); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); opacity: 0; transition: opacity .2s ease; }
.detail.sichtbar { opacity: 1; }
.d-box { width: min(500px, 100%); max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); display: flex; flex-direction: column; background: var(--aw-bg); color: var(--aw-text); border: 1px solid var(--aw-rand); border-radius: 28px; box-shadow: 0 30px 80px rgba(0,0,0,.6); overflow: hidden; transform: translateY(14px) scale(.97); transition: transform .25s ease; }
.d-box.mittel { width: min(760px, 100%); }
.sichtbar .d-box { transform: none; }
.d-kopf { display: flex; align-items: center; gap: 12px; padding: 16px 18px 10px; }
.d-kopf .ikon { background: var(--aw-block2); color: var(--sf, var(--aw-akzent)); }
.d-kopf .zu { margin-left: auto; }
.d-inhalt { overflow: auto; padding: 6px 18px 20px; display: flex; flex-direction: column; gap: 16px; }
.d-gross { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 6px 0; }
.d-wert { font-size: 40px; font-weight: 700; letter-spacing: -.02em; line-height: 1.05; text-align: center; }
.d-unter { font-size: 13px; color: var(--aw-text2); text-align: center; }
.d-unter:empty { display: none; }
.d-rund { width: 112px; height: 112px; border-radius: 50%; display: grid; place-items: center; background: var(--aw-block2); color: var(--aw-text2); --mdc-icon-size: 52px; transition: all .25s ease; }
.d-rund.an { background: var(--aw-akzent); color: var(--aw-akzent-text); box-shadow: 0 0 40px color-mix(in srgb, var(--aw-akzent) 45%, transparent); }
.d-rund.offen { background: color-mix(in srgb, var(--aw-orange) 22%, transparent); color: var(--aw-orange); }
.d-rund:active { transform: scale(.95); }
.d-knoepfe { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.d-knoepfe button { display: flex; align-items: center; gap: 8px; padding: 12px 18px; border-radius: 16px; background: var(--aw-block2); font-weight: 600; --mdc-icon-size: 20px; }
.d-knoepfe button.akz { background: var(--aw-akzent); color: var(--aw-akzent-text); }
.d-knoepfe button:active { transform: scale(.97); }
.d-regler { display: flex; align-items: center; gap: 12px; }
.d-knopf { flex: none; width: 46px; height: 46px; border-radius: 16px; background: var(--aw-block2); font-size: 24px; line-height: 1; display: grid; place-items: center; }
.d-knopf:active { background: var(--aw-akzent); color: var(--aw-akzent-text); }
input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; width: 100%; height: 10px; border-radius: 6px; outline: none; margin: 4px 0; background: linear-gradient(90deg, var(--aw-akzent) var(--v), rgba(255,255,255,.12) var(--v)); }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); cursor: pointer; }
input[type=range]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: #fff; cursor: pointer; }
.d-chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.d-chips:empty { display: none; }
.d-chips button { padding: 8px 14px; border-radius: 999px; background: var(--aw-block); border: 1px solid var(--aw-rand); font-size: 13px; font-weight: 500; transition: all .15s; }
.d-chips button.an { background: var(--aw-akzent); border-color: transparent; color: var(--aw-akzent-text); }
.d-sek { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--aw-text2); text-align: center; margin-bottom: -8px; }
.d-rob-bild { height: 200px; display: flex; align-items: center; justify-content: center; }
.d-rob-bild .roboter-img { width: 90%; height: 100%; object-fit: contain; }

.d-graph { background: var(--aw-blockbg); color: var(--aw-text); border: 1px solid var(--aw-rand); border-radius: 20px; padding: 12px 14px; }
.d-graph-kopf { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--aw-text2); }
.bereich { display: flex; gap: 4px; text-transform: none; letter-spacing: 0; }
.bereich button { padding: 4px 9px; border-radius: 999px; font-size: 12px; background: var(--aw-block2); }
.bereich button.an { background: var(--aw-akzent); color: var(--aw-akzent-text); }
.graph-wrap { position: relative; padding-left: 38px; }
.graph { width: 100%; height: 150px; display: block; overflow: visible; }
.g-linie { stroke: rgba(255,255,255,.06); stroke-dasharray: 4 6; vector-effect: non-scaling-stroke; }
.g-achse-y { position: absolute; left: 0; top: 0; height: 150px; display: flex; flex-direction: column; justify-content: space-between; font-size: 11px; color: var(--aw-text2); }
.g-achse-x { display: flex; justify-content: space-between; margin-top: 4px; font-size: 11px; color: var(--aw-text2); }
.g-werte { display: flex; justify-content: space-around; gap: 8px; margin: 12px -38px 0 0; padding-top: 10px; border-top: 1px solid var(--aw-rand); font-size: 12px; color: var(--aw-text2); }
.g-werte b { color: var(--aw-text); font-weight: 600; margin-left: 3px; }
.d-lade { padding: 26px 0; text-align: center; color: var(--aw-text2); font-size: 13px; }
.zeitleiste { display: flex; flex-direction: column; }
.zl { display: flex; align-items: center; gap: 10px; padding: 8px 2px; border-bottom: 1px solid var(--aw-rand); font-size: 13.5px; }
.zl:last-child { border-bottom: 0; }
.zl-punkt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.2); }
.zl.jetzt .zl-punkt { background: var(--aw-akzent); box-shadow: 0 0 8px var(--aw-akzent); }
.zl-wert { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.zl.jetzt .zl-wert { font-weight: 600; }
.zl-zeit { font-size: 12px; color: var(--aw-text2); white-space: nowrap; }
.d-attr { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.d-attr > div { min-width: 0; padding: 10px 12px; border-radius: 14px; background: var(--aw-block); }
.d-attr span { display: block; font-size: 11.5px; color: var(--aw-text2); margin-bottom: 2px; }
.d-attr b { display: block; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mehr { align-self: center; display: flex; align-items: center; gap: 6px; padding: 9px 16px; border-radius: 999px; background: var(--aw-block); font-size: 13px; color: var(--aw-text2); --mdc-icon-size: 16px; text-decoration: none; }
.mehr:hover { background: var(--aw-block2); color: var(--aw-text); }
.d-links { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }

/* Rückfrage */
.frage { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; background: rgba(0,0,0,.45); }
.frage-box { width: min(340px, 90vw); padding: 22px; border-radius: 24px; background: var(--aw-bg); color: var(--aw-text); border: 1px solid var(--aw-rand); box-shadow: 0 20px 60px rgba(0,0,0,.5); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px; --mdc-icon-size: 40px; }
.frage-box ha-icon { color: var(--aw-orange); }
.frage-text { font-size: 15px; font-weight: 500; }
.frage-knoepfe { display: flex; gap: 10px; width: 100%; }
.frage-knoepfe button { flex: 1; padding: 11px; border-radius: 14px; background: var(--aw-block2); font-weight: 600; }
.frage-knoepfe button.ja { background: var(--aw-akzent); color: var(--aw-akzent-text); }

/* Helle Blöcke */
.raster.bl-hell .block, .d-box.bl-hell .d-graph { --aw-text: #1c1c1e; --aw-text2: rgba(0,0,0,.58); --aw-block: rgba(0,0,0,.05); --aw-block2: rgba(0,0,0,.09); --aw-rand: rgba(0,0,0,.08); }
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

/* ---------- Anwesenheit: Kachel ---------- */
ha-card.kachel {
  display: block; position: relative; overflow: hidden; height: 100%; min-height: 210px;
  border-radius: var(--aw-radius); cursor: pointer; background: var(--aw-bg);
  border: 1px solid var(--aw-rand); color: var(--aw-text); transition: transform .15s ease;
  -webkit-tap-highlight-color: transparent;
}
ha-card.kachel:active { transform: scale(.985); }
.inhalt { position: relative; height: 100%; min-height: 210px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.kopf { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ikon { flex: none; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; background: rgba(255,255,255,.1); color: var(--aw-akzent); --mdc-icon-size: 24px; transition: box-shadow .3s; }
.da .kopf .ikon { box-shadow: 0 0 0 1px color-mix(in srgb, var(--aw-akzent) 35%, transparent), 0 0 22px color-mix(in srgb, var(--aw-akzent) 25%, transparent); }
.kopf-text { min-width: 0; }
.name { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { font-size: 12.5px; color: var(--aw-text2); display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.punkt { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--sf, var(--aw-grau)); box-shadow: 0 0 8px var(--sf, transparent); }
.da .punkt { animation: aw-puls 1.8s ease-in-out infinite; }
.k-mitte { flex: 1; display: flex; gap: 12px; min-height: 0; overflow: hidden; }
.k-links { flex: 1 1 50%; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 10px; overflow: hidden; }
.k-plan { flex: 1 1 50%; min-width: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.k-plan { gap: 10px; align-items: stretch; }
.k-plan-teil { flex: 1 1 0; min-width: 0; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
.k-plan-teil svg { flex: 1; min-height: 0; }
.k-plan svg { width: 100%; height: 100%; max-height: 170px; filter: drop-shadow(0 10px 18px rgba(0,0,0,.35)); }
.k-plan-name { font-size: 11px; color: var(--aw-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.k-plan-teil.an .k-plan-name { color: var(--aw-akzent); font-weight: 600; }
ha-card.kachel.mehr-plaene .k-links { flex: 1 1 38%; }
ha-card.kachel.mehr-plaene .k-plan { flex: 1 1 62%; }
ha-card.kachel.mehr-plaene .k-plan svg { max-height: 150px; }
ha-card.kachel.ohne-links .k-plan { flex: 1 1 100%; justify-content: center; }
ha-card.kachel.ohne-links .k-plan { gap: 22px; }
ha-card.kachel.ohne-links .k-plan-teil { flex: 0 1 auto; }
ha-card.kachel.ohne-links .k-plan-teil svg { width: auto; max-width: 100%; }
.k-wo { min-width: 0; }
.k-wo-gross { font-size: 26px; font-weight: 700; letter-spacing: -.02em; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.k-wo-unter { font-size: 13px; color: var(--aw-text2); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.k-wo-unter b { color: var(--aw-text); font-weight: 600; }
.k-chips { display: flex; flex-wrap: wrap; gap: 6px; max-height: 62px; overflow: hidden; }
.k-chip { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,.08); font-size: 12.5px; font-weight: 500; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; --mdc-icon-size: 15px; }
.k-chip ha-icon { color: var(--aw-text2); flex: none; }
.k-chip.akz { background: color-mix(in srgb, var(--aw-akzent) 18%, transparent); }
.k-chip.akz ha-icon { color: var(--aw-akzent); }
.k-chip .k-lbl { color: var(--aw-text2); }
.k-raeume { display: flex; gap: 6px; flex-wrap: nowrap; overflow: hidden; flex: none; -webkit-mask-image: linear-gradient(90deg, #000 88%, transparent); mask-image: linear-gradient(90deg, #000 88%, transparent); }
.k-raum { display: flex; align-items: center; gap: 6px; padding: 6px 10px 6px 8px; border-radius: 12px; background: rgba(255,255,255,.06); font-size: 12.5px; font-weight: 500; white-space: nowrap; --mdc-icon-size: 16px; transition: background .3s, box-shadow .3s; }
.k-raum ha-icon { color: var(--aw-text2); }
.k-raum.an { background: color-mix(in srgb, var(--aw-akzent) 16%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--aw-akzent) 45%, transparent); }
.k-raum.an ha-icon { color: var(--aw-akzent); }
.k-raum.weg { opacity: .55; }
.k-bewohner { display: flex; gap: 4px; margin-left: auto; flex: none; }
.avatar { position: relative; flex: none; width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,.12) center / cover no-repeat; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: var(--aw-text); }
.avatar.weg { filter: grayscale(1); opacity: .45; }
.avatar.da::after { content: ""; position: absolute; right: -1px; bottom: -1px; width: 9px; height: 9px; border-radius: 50%; background: var(--aw-gruen); box-shadow: 0 0 0 2px var(--aw-bg); }
ha-card.kachel.hell { color: #1c1c1e; --aw-text: #1c1c1e; --aw-text2: rgba(0,0,0,.6); }
ha-card.kachel.hell .ikon, ha-card.kachel.hell .k-chip, ha-card.kachel.hell .k-raum { background: rgba(0,0,0,.08); }
ha-card.kachel.mit-bild { color: #fff; --aw-text2: rgba(255,255,255,.75); }
ha-card.kachel.ohne-plan .k-links { flex-basis: 100%; }

@keyframes aw-puls { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes aw-ring { 0% { transform: scale(1); opacity: .65; } 100% { transform: scale(2.6); opacity: 0; } }
@keyframes aw-atmen { 0%,100% { fill-opacity: .26; } 50% { fill-opacity: .38; } }
@keyframes aw-kegel { 0%,100% { opacity: .75; } 50% { opacity: 1; } }

${AW_PLAN_CSS}
/* ---------- Pop-up-Blöcke ---------- */
.t-plan { padding: 12px; }
.plan-kopf { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; min-width: 0; padding: 2px 2px 0; }
.plan-kopf .kopf-text { flex: 1 1 110px; }
.plan-kopf .ikon { width: 36px; height: 36px; border-radius: 12px; --mdc-icon-size: 20px; background: var(--aw-block2); color: var(--aw-text2); }
.plan-kopf.an .ikon { background: color-mix(in srgb, var(--aw-akzent) 18%, transparent); color: var(--aw-akzent); }
.plan-kopf .name { font-size: 15px; }
.plan-kopf .rechts { margin-left: auto; display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.mini { display: flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: var(--aw-block2); font-size: 12.5px; font-weight: 600; white-space: nowrap; --mdc-icon-size: 15px; }
.mini ha-icon { color: var(--aw-text2); }
.mini.akz { background: color-mix(in srgb, var(--aw-akzent) 18%, transparent); }
.mini.akz ha-icon { color: var(--aw-akzent); }
.plan-flaeche { flex: 1; min-height: 220px; display: flex; align-items: center; justify-content: center; padding: 6px 4px 2px; }
.plan-flaeche svg { max-height: 100%; }
.h1 .plan-flaeche { min-height: 150px; }
.h2 .plan-flaeche { min-height: 300px; }
.h3 .plan-flaeche { min-height: 460px; }
.plan-legende { display: flex; flex-wrap: wrap; gap: 6px; }
.leg { display: flex; align-items: center; gap: 6px; padding: 5px 9px; border-radius: 10px; background: var(--aw-block); font-size: 12px; white-space: nowrap; transition: background .3s; }
.leg i { width: 9px; height: 9px; border-radius: 3px; background: var(--zf); opacity: .5; }
.leg.an { background: color-mix(in srgb, var(--zf) 20%, transparent); font-weight: 600; }
.leg.an i { opacity: 1; box-shadow: 0 0 8px var(--zf); }

.raum-raster { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; flex: 1; align-content: start; }
.raum-k { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 18px; background: var(--aw-block); border: 1px solid transparent; transition: all .25s; min-height: 98px; }
.raum-k:hover { background: var(--aw-block2); }
.raum-k .rk-kopf { display: flex; align-items: center; gap: 8px; --mdc-icon-size: 20px; }
.raum-k .rk-ikon { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: var(--aw-block2); color: var(--aw-text2); flex: none; transition: all .3s; }
.raum-k .rk-name { font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.raum-k .rk-status { font-size: 12.5px; color: var(--aw-text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.raum-k .rk-werte { display: flex; gap: 10px; font-size: 12px; color: var(--aw-text2); margin-top: auto; --mdc-icon-size: 14px; }
.raum-k .rk-werte span { display: flex; align-items: center; gap: 3px; }
.raum-k.an { background: color-mix(in srgb, var(--aw-akzent) 10%, transparent); border-color: color-mix(in srgb, var(--aw-akzent) 35%, transparent); }
.raum-k.an .rk-ikon { background: var(--aw-akzent); color: var(--aw-akzent-text); box-shadow: 0 0 18px color-mix(in srgb, var(--aw-akzent) 40%, transparent); }
.raum-k.an .rk-status { color: var(--aw-text); }
.raum-k.weg { opacity: .55; }

.zonen-liste { display: flex; flex-direction: column; gap: 4px; }
.zl-z { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 13px; cursor: pointer; transition: background .15s; }
.zl-z:hover { background: var(--aw-block2); }
.zl-z i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: var(--zf); opacity: .4; }
.zl-z.an i { opacity: 1; box-shadow: 0 0 0 3px color-mix(in srgb, var(--zf) 25%, transparent), 0 0 10px var(--zf); }
.zl-z.an .z-wert { color: var(--zf); }
.zl-z .z-name small { display: block; font-size: 11.5px; color: var(--aw-text2); }

.akt-liste { display: flex; flex-direction: column; overflow: auto; flex: 1; min-height: 0; }
.akt { display: flex; align-items: center; gap: 10px; padding: 8px 4px; border-bottom: 1px solid var(--aw-rand); font-size: 13.5px; cursor: pointer; }
.akt:last-child { border-bottom: 0; }
.akt .a-ikon { flex: none; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; background: color-mix(in srgb, var(--zf) 16%, transparent); color: var(--zf); --mdc-icon-size: 17px; }
.akt.raus .a-ikon { background: var(--aw-block2); color: var(--aw-text2); }
.akt .a-text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.akt .a-text small { color: var(--aw-text2); }
.akt .a-zeit { font-size: 12px; color: var(--aw-text2); white-space: nowrap; }

.stat-liste { display: flex; flex-direction: column; gap: 10px; flex: 1; min-height: 0; overflow: auto; }
.stat { display: grid; grid-template-columns: 1fr auto; gap: 5px 10px; cursor: pointer; }
.stat .s-name { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stat .s-wert { font-size: 12.5px; color: var(--aw-text2); white-space: nowrap; }
.stat .s-balken { grid-column: 1 / 3; height: 8px; border-radius: 5px; background: rgba(255,255,255,.07); overflow: hidden; }
.stat .s-balken > div { height: 100%; border-radius: inherit; background: var(--zf); box-shadow: 0 0 10px color-mix(in srgb, var(--zf) 50%, transparent); }

.bew-liste { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
.bew { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 16px; background: var(--aw-block); cursor: pointer; }
.bew .avatar { width: 40px; height: 40px; font-size: 15px; }
.bew .z-name small { display: block; font-size: 11.5px; color: var(--aw-text2); }

/* Band (Belegung über die Zeit) */
.band-wrap { position: relative; }
.band { width: 100%; height: 34px; display: block; }
.band .band-bg { fill: rgba(255,255,255,.06); }
.band rect:not(.band-bg) { fill: var(--zf, var(--aw-akzent)); }
.band-wrap .g-werte { margin-right: 0; }
.d-plan { border-radius: 18px; background: rgba(0,0,0,.14); padding: 10px; }
.d-plan svg { max-height: 52vh; }
.d-rund.da { background: color-mix(in srgb, var(--sf) 22%, transparent); color: var(--sf); box-shadow: 0 0 40px color-mix(in srgb, var(--sf) 35%, transparent); }
.d-mini { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
.d-avatar { width: 112px; height: 112px; border-radius: 50%; background: var(--aw-block2) center / cover no-repeat; display: grid; place-items: center; font-size: 40px; font-weight: 700; }
.d-avatar.weg { filter: grayscale(1); opacity: .6; }

@media (max-width: 600px) {
  .plan-flaeche, .h2 .plan-flaeche, .h3 .plan-flaeche { min-height: 0; }
  .plan-kopf .rechts .mini:not(.akz) { display: none; }
}
`;

/* ---------------- Karte ---------------- */

class AnwesenheitKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("anwesenheit-karte-editor");
  }
  static getStubConfig(hass) {
    return awStandard(hass);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._verlauf = {};
    this._laed = {};
    this._akt = null;
    this._busy = false;
  }

  setConfig(config) {
    if (!config) throw new Error("Keine Konfiguration");
    this._config = hfNorm({
      ...config,
      raeume: Array.isArray(config.raeume) ? config.raeume.filter((r) => r && typeof r === "object") : [],
      bloecke: Array.isArray(config.bloecke) ? config.bloecke : [],
      kachel_infos: Array.isArray(config.kachel_infos) ? config.kachel_infos : ["zone", "dauer"],
      bewohner: Array.isArray(config.bewohner) ? config.bewohner.filter(Boolean) : [],
    });
    this._kSig = null;
    this._popSig = null;
    this._akt = null;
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

  connectedCallback() {
    /* Dauer („seit 31 Min“) auch ohne Zustandsänderung aktuell halten */
    clearInterval(this._uhr);
    this._uhr = setInterval(() => this._update(), 30000);
  }

  disconnectedCallback() {
    clearInterval(this._uhr);
    this._schliessen(true);
  }

  _sammeln() {
    const c = this._config, l = new Set();
    c.raeume.forEach((r) => {
      ["belegung", "personen", "lux"].forEach((k) => r[k] && l.add(r[k]));
      (r.zonen || []).forEach((z) => ["entity", "personen", "lux"].forEach((k) => z[k] && l.add(z[k])));
    });
    c.bewohner.forEach((e) => l.add(e));
    (c.kachel_extra || []).forEach((e) => e && l.add(typeof e === "string" ? e : e.entity));
    c.bloecke.forEach((b) => {
      if (b.entity) l.add(b.entity);
      (b.eintraege || []).forEach((e) => e && l.add(typeof e === "string" ? e : e.entity));
    });
    return [...l].filter(Boolean);
  }

  /* Alle Belegungs-Entitäten mit Namen und Farbe (für Aktivität und Statistik) */
  _belegungen() {
    const out = [];
    this._config.raeume.forEach((r, ri) => {
      if (r.belegung) out.push({ ent: r.belegung, name: r.name || "Raum", unter: "", farbe: "var(--aw-akzent)", icon: r.icon || awRaumIcon(r.name), ri });
      (r.zonen || []).forEach((z, zi) => {
        if (z.entity) out.push({ ent: z.entity, name: z.name || "Zone", unter: r.name || "", farbe: awFarbe(z.farbe) || AW_ZONENFARBEN[zi % AW_ZONENFARBEN.length], icon: "mdi:select-marker", ri, zi });
      });
    });
    return out;
  }

  _sig(liste) {
    const h = this._hass;
    return liste.map((e) => { const s = h.states[e]; return s ? s.state + "|" + s.last_changed : "-"; }).join(";");
  }

  _update() {
    if (!this._hass || !this._config) return;
    const sig = this._sig(this._entitaeten) + "|" + Math.floor(Date.now() / 60000);
    if (sig !== this._kSig) {
      this._kSig = sig;
      this._kachelUpdate();
    }
    if (this._pop) this._popUpdate();
  }

  /* Zustand eines Raums */
  _raumInfo(ri) {
    const h = this._hass, r = this._config.raeume[ri];
    if (!r) return null;
    const bs = h.states[r.belegung];
    const zonen = (r.zonen || []).map((z) => {
      const s = h.states[z.entity];
      const ps = h.states[z.personen];
      return { an: z.entity ? awBelegt(s) : null, s, seit: s ? new Date(s.last_changed).getTime() : null, personen: awNum(ps) };
    });
    let an = r.belegung ? awBelegt(bs) : null;
    const zonenAn = zonen.filter((z) => z.an === true);
    if (an === null && zonen.some((z) => z.an !== null)) an = zonenAn.length > 0;
    let seit = bs ? new Date(bs.last_changed).getTime() : null;
    if (!r.belegung || !awOk(bs)) {
      const t = (an ? zonenAn : zonen.filter((z) => z.seit)).map((z) => z.seit).filter(Boolean);
      seit = t.length ? (an ? Math.min(...t) : Math.max(...t)) : null;
    }
    const aktiv = (r.zonen || []).map((z, zi) => ({ z, zi, inf: zonen[zi] })).filter((x) => x.inf.an === true && !x.z.als_raum);
    let personen = awNum(h.states[r.personen]);
    if (personen === null && zonen.some((z) => z.personen !== null)) personen = zonen.reduce((s, z) => s + (z.personen || 0), 0);
    return { r, ri, an, seit, zonen, aktiv, personen, lux: awNum(h.states[r.lux]), luxS: h.states[r.lux] };
  }

  /* Räume für Kachel und Übersicht: alle Räume plus Zonen mit „als eigener Raum“ */
  _raumListe() {
    const h = this._hass, out = [];
    this._config.raeume.forEach((r, ri) => {
      const inf = this._raumInfo(ri);
      out.push({ name: r.name || "Raum", icon: r.icon || awRaumIcon(r.name), an: inf.an, seit: inf.seit, ri, inf,
        unter: inf.aktiv.map((x) => x.z.name).filter(Boolean).join(", "), personen: inf.personen, lux: inf.lux });
      (r.zonen || []).forEach((z, zi) => {
        if (!z.als_raum) return;
        const zinf = inf.zonen[zi];
        out.push({ name: z.name || "Zone", icon: z.icon || awRaumIcon(z.name), an: zinf.an, seit: zinf.seit, ri, zi, ent: z.entity,
          unter: "", personen: zinf.personen, lux: awNum(h.states[z.lux]), farbe: awFarbe(z.farbe) || AW_ZONENFARBEN[zi % AW_ZONENFARBEN.length] });
      });
    });
    return out;
  }

  /* Gemeinsame Werte von Kachel und Pop-up */
  _daten() {
    const h = this._hass, c = this._config;
    const liste = this._raumListe();
    const belegt = liste.filter((x) => x.an === true);
    const bekannt = liste.some((x) => x.an !== null);
    const zuletzt = belegt.sort((a, b) => (b.seit || 0) - (a.seit || 0))[0] || null;
    const frei = liste.filter((x) => x.an === false && x.seit).sort((a, b) => b.seit - a.seit)[0] || null;
    const pZahlen = c.raeume.map((r, ri) => this._raumInfo(ri).personen).filter((p) => p !== null);
    const personen = pZahlen.length ? pZahlen.reduce((s, p) => s + p, 0) : null;
    const bew = c.bewohner.map((e) => ({ e, s: h.states[e] })).filter((x) => x.s);
    const zuhause = bew.filter((x) => ["home", "zuhause", "on"].includes(String(x.s.state).toLowerCase()));
    let status;
    if (!bekannt && !c.raeume.length) status = "Noch keine Räume eingerichtet";
    else if (!bekannt) status = "Sensoren nicht verfügbar";
    else if (belegt.length) status = `${belegt.length === 1 ? "1 Raum" : belegt.length + " Räume"} belegt${personen ? ` · ${personen} ${personen === 1 ? "Person" : "Personen"}` : ""}`;
    else status = "Niemand da";
    const zonen = belegt.flatMap((x) => (x.inf ? x.inf.aktiv.map((a) => a.z.name) : [])).filter(Boolean);
    return { liste, belegt, zuletzt, frei, personen, bew, zuhause, status, da: belegt.length > 0, zonen };
  }

  /* ---------- Kachel ---------- */

  _kachelBauen() {
    this.shadowRoot.innerHTML = `<style>${AW_CSS}</style><ha-card class="kachel"></ha-card>`;
    this.shadowRoot.querySelector("ha-card").addEventListener("click", () => this._oeffnen());
  }

  /* Räume für die Pläne auf der Kachel (Liste von Indizes) */
  _kachelPlanRaeume(d) {
    const c = this._config, wahl = c.kachel_plan ?? "aktiv";
    const mitPlan = c.raeume.map((r, i) => i).filter((i) => awHatPlan(c.raeume[i]));
    if (wahl === "aus" || wahl === false || !mitPlan.length) return [];
    if (wahl === "alle") return mitPlan.slice(0, 4);
    if (Array.isArray(wahl) || (typeof wahl === "string" && wahl.includes(","))) {
      const namen = Array.isArray(wahl) ? wahl : wahl.split(",");
      return namen.map((n) => c.raeume.findIndex((r) => awKey(r.name) === awKey(n))).filter((i) => i >= 0 && awHatPlan(c.raeume[i])).slice(0, 4);
    }
    if (wahl !== "aktiv") {
      const i = c.raeume.findIndex((r) => awKey(r.name) === awKey(wahl));
      return i >= 0 && awHatPlan(c.raeume[i]) ? [i] : [];
    }
    const belegtMitPlan = d.belegt.filter((x) => awHatPlan(c.raeume[x.ri]));
    return [belegtMitPlan.length ? belegtMitPlan[0].ri : mitPlan[0]];
  }

  _kachelInfo(key, d) {
    const h = this._hass, c = this._config, f = AW_INFOS[key];
    if (key === "belegt") return { icon: f.icon, text: `${d.belegt.length} von ${d.liste.length}`, lbl: f.kurz, klasse: d.da ? "akz" : "" };
    if (key === "personen") return d.personen === null ? null : { icon: f.icon, text: `${d.personen} ${d.personen === 1 ? "Person" : "Personen"}`, lbl: f.kurz, klasse: d.personen ? "akz" : "" };
    if (key === "zone") return d.zonen.length ? { icon: f.icon, text: d.zonen.join(", "), lbl: f.kurz, klasse: "akz" } : null;
    if (key === "dauer") {
      const x = d.zuletzt || d.frei;
      return x && x.seit ? { icon: f.icon, text: `${d.zuletzt ? "seit" : "frei seit"} ${awDauer(Date.now() - x.seit)}`, lbl: f.kurz, klasse: "" } : null;
    }
    if (key === "lux") {
      const ri = d.zuletzt ? d.zuletzt.ri : c.raeume.findIndex((r) => r.lux);
      const inf = ri >= 0 ? this._raumInfo(ri) : null;
      return inf && inf.luxS && awOk(inf.luxS) ? { icon: f.icon, text: awFmt(h, inf.luxS), lbl: f.kurz, klasse: "" } : null;
    }
    if (key === "bewohner") return d.bew.length ? { icon: f.icon, text: `${d.zuhause.length} von ${d.bew.length} zuhause`, lbl: f.kurz, klasse: d.zuhause.length ? "akz" : "" } : null;
    const s = h.states[key];
    if (!s) return null;
    return { icon: s.attributes?.icon || AW_DOM_ICON[awDom(key)] || "mdi:information-outline", text: awFmt(h, s), lbl: awName(h, key), klasse: "" };
  }

  _avatar(e, s, klasse = "") {
    const bild = s?.attributes?.entity_picture;
    const name = awName(this._hass, e);
    const zuhause = ["home", "zuhause", "on"].includes(String(s?.state).toLowerCase());
    return `<span class="avatar ${zuhause ? "da" : "weg"} ${klasse}" title="${awEsc(name)}" ${bild ? `style="background-image:url('${awEsc(bild)}')"` : ""}>${bild ? "" : awEsc(name.trim().charAt(0).toUpperCase())}</span>`;
  }

  _kachelUpdate() {
    const card = this.shadowRoot.querySelector("ha-card");
    if (!card || !this._hass) return;
    const c = this._config, d = this._daten();
    const k = hfKachel(c, { ...AW_FARBEN_OPT, status: d.da ? "#34c759" : null });
    card.style.background = k.bg;
    const plaene = this._kachelPlanRaeume(d);
    card.className = `kachel ${k.hell ? "hell" : ""} ${k.art === "bild" && c.kachel_bild ? "mit-bild" : ""} ${d.da ? "da" : ""} ${plaene.length ? "" : "ohne-plan"} ${plaene.length > 1 ? "mehr-plaene" : ""}`;
    Object.entries({ "--aw-akzent": null, "--aw-akzent-text": null, ...awFarbVars(c) }).forEach(([n, v]) => (v ? card.style.setProperty(n, v) : card.style.removeProperty(n)));
    card.style.setProperty("--sf", d.da ? "var(--aw-gruen)" : "var(--aw-grau)");
    const infos = [...(c.kachel_infos || []), ...(c.kachel_extra || []).map((e) => (typeof e === "string" ? e : e?.entity))]
      .filter(Boolean).map((key) => this._kachelInfo(key, d)).filter(Boolean);
    let wo = "";
    if (c.kachel_wo !== false) {
      if (d.zuletzt) {
        const weitere = d.belegt.length - 1;
        wo = `<div class="k-wo"><div class="k-wo-gross">${awEsc(d.zuletzt.name)}${weitere > 0 ? ` <span style="opacity:.5">+${weitere}</span>` : ""}</div>
          <div class="k-wo-unter">${d.zuletzt.unter ? `<b>${awEsc(d.zuletzt.unter)}</b> · ` : ""}${d.zuletzt.seit ? `seit ${awDauer(Date.now() - d.zuletzt.seit)}` : "belegt"}</div></div>`;
      } else {
        wo = `<div class="k-wo"><div class="k-wo-gross">Alles frei</div>
          <div class="k-wo-unter">${d.frei ? `zuletzt ${awEsc(d.frei.name)} · vor ${awDauer(Date.now() - d.frei.seit)}` : "Keine Bewegung erkannt"}</div></div>`;
      }
    }
    const raeume = c.kachel_raeume === false ? "" : d.liste.filter((x) => c.kachel_raeume !== "belegt" || x.an).map((x) =>
      `<span class="k-raum ${x.an ? "an" : ""} ${x.an === null ? "weg" : ""}"><ha-icon icon="${awEsc(x.icon)}"></ha-icon>${awEsc(x.name)}</span>`).join("");
    const bewohner = c.kachel_bewohner !== false && d.bew.length ? `<div class="k-bewohner">${d.bew.map((x) => this._avatar(x.e, x.s)).join("")}</div>` : "";
    const plan = plaene.length ? `<div class="k-plan">${plaene.map((i) => {
      const inf = this._raumInfo(i);
      return `<div class="k-plan-teil ${inf.an ? "an" : ""}">${awPlanSvg(c.raeume[i], inf, { klein: true })}${plaene.length > 1 ? `<span class="k-plan-name">${awEsc(c.raeume[i].name || "")}</span>` : ""}</div>`;
    }).join("")}</div>` : "";
    const chips = infos.length ? `<div class="k-chips">${infos.map((i) => `<span class="k-chip ${i.klasse}" title="${awEsc(i.lbl)}"><ha-icon icon="${awEsc(i.icon)}"></ha-icon>${c.kachel_beschriftung ? `<span class="k-lbl">${awEsc(i.lbl)}</span>` : ""}${awEsc(i.text)}</span>`).join("")}</div>` : "";
    /* Ohne Text links stehen die Pläne mittig über die ganze Breite */
    const links = wo || chips ? `<div class="k-links">${wo}${chips}</div>` : "";
    if (!links) card.classList.add("ohne-links");
    card.innerHTML = `
      <div class="inhalt">
        <div class="kopf">
          <div class="ikon"><ha-icon icon="${awEsc(c.icon || "mdi:home-account")}"></ha-icon></div>
          <div class="kopf-text">
            <div class="name">${awEsc(c.name || "Anwesenheit")}</div>
            <div class="status"><span class="punkt"></span>${awEsc(d.status)}</div>
          </div>
          ${bewohner}
        </div>
        <div class="k-mitte">
          ${links}
          ${plan}
        </div>
        ${raeume ? `<div class="k-raeume">${raeume}</div>` : ""}
      </div>`;
  }

  /* ---------- Pop-up ---------- */

  _oeffnen() {
    if (this._pop) return;
    const host = document.createElement("div");
    host.className = "anwesenheit-karte-popup";
    const sr = host.attachShadow({ mode: "open" });
    const c = this._config, pop = hfPopup(c);
    const breite = parseInt(c.popup_breite) || 1300;
    let ovStil = Object.entries(awFarbVars(c)).map(([k, v]) => `${k}:${v};`).join(""), fStil = `--pb:${breite}px;`, fKlasse = "";
    if (pop.farbe) ovStil += `--aw-bg:${pop.farbe};`;
    else if (pop.bild) { fStil += `background:${pop.bild};`; fKlasse = "mit-bild"; }
    sr.innerHTML = `
      <style>${AW_CSS}</style>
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
      if (w) w.textContent = `${awRund(parseFloat(t.value))}${t.dataset.einheit ? " " + t.dataset.einheit : ""}`;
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
    const brauchtAkt = this._config.bloecke.some((b) => ["aktivitaet", "statistik"].includes(b.typ));
    if (brauchtAkt && (!this._akt || Date.now() - this._akt.t > 60000)) this._aktLaden();
    const sig = this._sig(this._entitaeten) + "|" + Math.floor(Date.now() / 60000) + "|" + (this._akt?.t || 0) + "|" + (this._detail ? this._sig([this._detail.ent || ""]) : "");
    if (!erzwingen && sig === this._popSig) return;
    this._popSig = sig;
    const c = this._config, d = this._daten();
    const kopf = this._pop.querySelector(".p-kopf");
    kopf.className = `p-kopf ${d.da ? "da" : ""}`;
    kopf.style.setProperty("--sf", d.da ? "var(--aw-gruen)" : "var(--aw-grau)");
    kopf.innerHTML = `
      <div class="ikon"><ha-icon icon="${awEsc(c.icon || "mdi:home-account")}"></ha-icon></div>
      <div class="kopf-text">
        <div class="name">${awEsc(c.name || "Anwesenheit")}</div>
        <div class="status"><span class="punkt"></span>${awEsc(d.status)}</div>
      </div>
      <div class="p-kurz">
        ${d.bew.length ? `<span class="pill">${d.bew.map((x) => this._avatar(x.e, x.s)).join("")}</span>` : ""}
        ${d.zonen.length ? `<span class="pill"><ha-icon icon="mdi:select-marker" style="color:var(--aw-akzent)"></ha-icon>${awEsc(d.zonen.join(", "))}</span>` : ""}
        ${d.personen !== null ? `<span class="pill"><ha-icon icon="mdi:account-multiple"></ha-icon>${d.personen}</span>` : ""}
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
    const titel = (rechts = "") => (b.titel ? `<div class="b-titel"><span>${awEsc(b.titel)}</span>${rechts}</div>` : "");
    const f = this[`_b_${b.typ}`];
    if (!f) return `<div class="${kl}">${titel()}<div class="b-leer">Unbekannter Typ: ${awEsc(b.typ)}</div></div>`;
    return f.call(this, b, i, kl, titel, d);
  }

  /* Attribut zum Öffnen des Detail-Pop-ups */
  _det(ent, name, icon, farbe) {
    if (!ent) return "";
    return `data-detail="${awEsc(ent)}"${name ? ` data-dname="${awEsc(name)}"` : ""}${icon ? ` data-dicon="${awEsc(icon)}"` : ""}${farbe ? ` data-dfarbe="${awEsc(farbe)}"` : ""}`;
  }

  /* Index eines Raums aus Name oder Nummer */
  _raumIndex(v) {
    const r = this._config.raeume;
    if (v === undefined || v === null || v === "") return r.length ? 0 : -1;
    if (typeof v === "number" || /^\d+$/.test(String(v))) return +v < r.length ? +v : -1;
    return r.findIndex((x) => awKey(x.name) === awKey(v));
  }

  _wert(s) {
    if (!s) return "—";
    if (s.attributes?.device_class === "timestamp") {
      const t = new Date(s.state).getTime();
      if (!isNaN(t)) return awZeit(t);
    }
    return awFmt(this._hass, s);
  }

  /* Kleine Werte eines Raums (Personen, Helligkeit, Dauer) */
  _raumMinis(inf, mitDauer = true) {
    const r = inf.r, h = this._hass, out = [];
    if (mitDauer && inf.seit) out.push(`<span class="mini ${inf.an ? "akz" : ""} klickbar" ${this._det(r.belegung, r.name, r.icon || awRaumIcon(r.name))}><ha-icon icon="${inf.an ? "mdi:account" : "mdi:account-off-outline"}"></ha-icon>${inf.an ? "seit" : "frei seit"} ${awDauer(Date.now() - inf.seit)}</span>`);
    if (r.personen && h.states[r.personen]) out.push(`<span class="mini klickbar" ${this._det(r.personen, "Personen", "mdi:account-multiple")}><ha-icon icon="mdi:account-multiple"></ha-icon>${inf.personen ?? "—"}</span>`);
    if (r.lux && h.states[r.lux]) out.push(`<span class="mini klickbar" ${this._det(r.lux, "Helligkeit", "mdi:brightness-5")}><ha-icon icon="mdi:brightness-5"></ha-icon>${awEsc(awFmt(h, inf.luxS))}</span>`);
    return out.join("");
  }

  _legende(inf) {
    return (inf.r.zonen || []).map((z, zi) => {
      if (!z.entity) return "";
      const farbe = awFarbe(z.farbe) || AW_ZONENFARBEN[zi % AW_ZONENFARBEN.length];
      return `<span class="leg ${inf.zonen[zi].an ? "an" : ""}" style="--zf:${farbe}" ${this._det(z.entity, z.name, "mdi:motion-sensor", farbe)}><i></i>${awEsc(z.name || "Zone")}</span>`;
    }).join("");
  }

  _b_plan(b, i, kl) {
    const ri = this._raumIndex(b.raum);
    const inf = ri >= 0 ? this._raumInfo(ri) : null;
    if (!inf) return `<div class="${kl}"><div class="b-leer">Raum „${awEsc(b.raum || "")}“ nicht gefunden</div></div>`;
    const r = inf.r;
    const plan = awHatPlan(r)
      ? `<div class="plan-flaeche">${awPlanSvg(r, inf, { beschriftung: b.beschriftung })}</div>`
      : `<div class="zonen-liste">${this._zonenZeilen([inf])}</div>`;
    return `<div class="${kl}">
      <div class="plan-kopf ${inf.an ? "an" : ""}">
        <div class="ikon klickbar" data-akt="raum" data-ri="${ri}"><ha-icon icon="${awEsc(r.icon || awRaumIcon(r.name))}"></ha-icon></div>
        <div class="kopf-text klickbar" data-akt="raum" data-ri="${ri}"><div class="name">${awEsc(b.titel || r.name || "Raum")}</div>
          <div class="status">${inf.an ? `Belegt${inf.aktiv.length ? " · " + awEsc(inf.aktiv.map((x) => x.z.name).join(", ")) : ""}` : inf.an === false ? "Frei" : "Nicht verfügbar"}</div></div>
        <div class="rechts">${this._raumMinis(inf)}</div>
      </div>
      ${plan}
      ${b.legende === true ? `<div class="plan-legende">${this._legende(inf)}</div>` : ""}
    </div>`;
  }

  _b_raeume(b, i, kl, titel, d) {
    const liste = d.liste.filter((x) => b.zonen_als_raum !== false || x.zi === undefined);
    const html = liste.map((x) => {
      const status = x.an === true ? (x.unter ? x.unter : "Belegt") + (x.seit ? ` · ${awDauer(Date.now() - x.seit)}` : "")
        : x.an === false ? `Frei${x.seit ? ` seit ${awDauer(Date.now() - x.seit)}` : ""}` : "Nicht verfügbar";
      const akt = x.zi === undefined ? `data-akt="raum" data-ri="${x.ri}"` : this._det(x.ent, x.name, x.icon, x.farbe);
      return `<div class="raum-k ${x.an ? "an" : ""} ${x.an === null ? "weg" : ""} klickbar" ${akt}>
        <div class="rk-kopf"><span class="rk-ikon"><ha-icon icon="${awEsc(x.icon)}"></ha-icon></span><span class="rk-name">${awEsc(x.name)}</span></div>
        <div class="rk-status">${awEsc(status)}</div>
        ${x.personen !== null || x.lux !== null ? `<div class="rk-werte">${x.personen !== null ? `<span><ha-icon icon="mdi:account-multiple"></ha-icon>${x.personen}</span>` : ""}${x.lux !== null ? `<span><ha-icon icon="mdi:brightness-5"></ha-icon>${awRund(x.lux)} lx</span>` : ""}</div>` : ""}
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="raum-raster">${html || `<div class="b-leer">Keine Räume eingerichtet</div>`}</div></div>`;
  }

  _zonenZeilen(infos) {
    return infos.flatMap((inf) => (inf.r.zonen || []).map((z, zi) => {
      if (!z.entity) return "";
      const zi2 = inf.zonen[zi];
      const farbe = awFarbe(z.farbe) || AW_ZONENFARBEN[zi % AW_ZONENFARBEN.length];
      const wert = zi2.an === true ? "Belegt" : zi2.an === false ? "Frei" : "—";
      return `<div class="zl-z ${zi2.an ? "an" : ""}" style="--zf:${farbe}" ${this._det(z.entity, z.name, "mdi:motion-sensor", farbe)}>
        <i></i><div class="z-name">${awEsc(z.name || "Zone")}<small>${infos.length > 1 ? awEsc(inf.r.name || "") + " · " : ""}${zi2.seit ? `seit ${awZeit(zi2.seit)}` : ""}</small></div>
        <div class="z-wert">${wert}${zi2.personen > 0 ? ` · ${zi2.personen}` : ""}</div>
      </div>`;
    })).join("");
  }

  _b_zonen(b, i, kl, titel) {
    const ri = b.raum !== undefined && b.raum !== "" ? this._raumIndex(b.raum) : -1;
    const infos = ri >= 0 ? [this._raumInfo(ri)] : this._config.raeume.map((r, k) => this._raumInfo(k));
    const html = this._zonenZeilen(infos);
    return `<div class="${kl}">${titel()}<div class="zonen-liste">${html || `<div class="b-leer">Keine Zonen</div>`}</div></div>`;
  }

  /* Verlauf aller Belegungs-Sensoren der letzten 24 h laden (für Aktivität und Statistik) */
  async _aktLaden() {
    if (this._aktLaeuft) return;
    const ents = [...new Set(this._belegungen().map((x) => x.ent))];
    if (!ents.length) { this._akt = { t: Date.now(), d: {} }; return; }
    this._aktLaeuft = true;
    try {
      const startMs = Date.now() - 24 * 3600000;
      const r = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(startMs).toISOString(),
        entity_ids: ents,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const d = {};
      ents.forEach((e) => { d[e] = (r?.[e] || []).map((p) => ({ t: p.lu != null ? p.lu * 1000 : p.lc != null ? p.lc * 1000 : startMs, s: p.s })); });
      this._akt = { t: Date.now(), d, start: startMs };
    } catch (e) {
      this._akt = { t: Date.now(), d: {}, fehler: true };
    }
    this._aktLaeuft = false;
    if (this._pop) this._popUpdate(true);
  }

  _b_aktivitaet(b, i, kl, titel) {
    if (!this._akt) return `<div class="${kl}">${titel()}<div class="d-lade">Lade Aktivität …</div></div>`;
    const quellen = this._belegungen().filter((x) => b.nur === "raeume" ? x.zi === undefined : b.nur === "zonen" ? x.zi !== undefined : true);
    const ev = [];
    quellen.forEach((q) => {
      const pts = this._akt.d[q.ent] || [];
      for (let k = 1; k < pts.length; k++) {
        const vor = awBelegt({ state: pts[k - 1].s }), jetzt = awBelegt({ state: pts[k].s });
        if (vor === jetzt || jetzt === null) continue;
        ev.push({ t: pts[k].t, rein: jetzt, q });
      }
    });
    ev.sort((a, b2) => b2.t - a.t);
    const max = parseInt(b.anzahl) || 12;
    const html = ev.slice(0, max).map((e) => `<div class="akt ${e.rein ? "" : "raus"}" style="--zf:${e.q.farbe}" ${this._det(e.q.ent, e.q.name, e.q.icon, e.q.farbe)}>
        <span class="a-ikon"><ha-icon icon="${e.rein ? "mdi:location-enter" : "mdi:location-exit"}"></ha-icon></span>
        <span class="a-text">${awEsc(e.q.name)}${e.q.unter ? ` <small>· ${awEsc(e.q.unter)}</small>` : ""}<br><small>${e.rein ? "betreten" : "verlassen"}</small></span>
        <span class="a-zeit">${awZeit(e.t)}</span>
      </div>`).join("");
    return `<div class="${kl}">${titel()}<div class="akt-liste">${html || `<div class="b-leer">${this._akt.fehler ? "Verlauf nicht verfügbar" : "Keine Bewegung in den letzten 24 h"}</div>`}</div></div>`;
  }

  _b_statistik(b, i, kl, titel) {
    if (!this._akt) return `<div class="${kl}">${titel()}<div class="d-lade">Lade Verlauf …</div></div>`;
    const ri = b.raum !== undefined && b.raum !== "" ? this._raumIndex(b.raum) : -1;
    let quellen = this._belegungen();
    quellen = ri >= 0 ? quellen.filter((x) => x.ri === ri && (x.zi !== undefined || !quellen.some((y) => y.ri === ri && y.zi !== undefined)))
      : quellen.filter((x) => x.zi === undefined || this._config.raeume[x.ri]?.zonen?.[x.zi]?.als_raum);
    const ende = Date.now(), start = ende - 24 * 3600000;
    const werte = quellen.map((q) => {
      const pts = (this._akt.d[q.ent] || []).map((p) => ({ t: Math.max(start, p.t), s: p.s }));
      let an = 0;
      pts.forEach((p, k) => { if (awBelegt({ state: p.s }) === true) an += (k + 1 < pts.length ? pts[k + 1].t : ende) - p.t; });
      return { q, an };
    });
    const max = Math.max(1, ...werte.map((w) => w.an));
    const html = werte.map(({ q, an }) => `<div class="stat" style="--zf:${q.farbe}" ${this._det(q.ent, q.name, q.icon, q.farbe)}>
      <span class="s-name">${awEsc(q.name)}</span><span class="s-wert">${awDauer(an)}</span>
      <div class="s-balken"><div style="width:${((an / max) * 100).toFixed(1)}%"></div></div></div>`).join("");
    return `<div class="${kl}">${titel()}<div class="stat-liste">${html || `<div class="b-leer">Keine Sensoren</div>`}</div></div>`;
  }

  _b_personen(b, i, kl, titel) {
    const h = this._hass;
    const liste = (b.eintraege || []).length ? b.eintraege.map((e) => (typeof e === "string" ? { entity: e } : e)).filter((e) => e.entity) : this._config.bewohner.map((e) => ({ entity: e }));
    const html = liste.map((e) => {
      const s = h.states[e.entity];
      const seit = s ? `seit ${awZeit(new Date(s.last_changed).getTime())}` : "nicht gefunden";
      return `<div class="bew" ${this._det(e.entity, e.name, "mdi:account")}>${this._avatar(e.entity, s)}
        <div class="z-name">${awEsc(awName(h, e.entity, e.name))}<small>${s ? awEsc(awFmt(h, s)) + " · " + seit : seit}</small></div></div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="bew-liste">${html || `<div class="b-leer">Im Editor unter „Bewohner“ Personen wählen</div>`}</div></div>`;
  }

  _b_lux(b, i, kl, titel) {
    const h = this._hass;
    const ri = this._raumIndex(b.raum);
    const ent = b.entity || this._config.raeume[ri]?.lux;
    const s = h.states[ent], v = awNum(s);
    const max = parseFloat(b.max) || 500;
    const anteil = v === null ? 0 : Math.min(1, Math.log10(1 + v) / Math.log10(1 + max));
    const name = b.titel || (this._config.raeume[ri]?.name ? `Helligkeit ${this._config.raeume[ri].name}` : "Helligkeit");
    return `<div class="${kl} klickbar ${s ? "" : "fehlt"}" ${this._det(ent, name, "mdi:brightness-5")}>
      <div class="b-halb">${awHalb(anteil, "#ffd166", s ? `${awRund(v)}<small>lx</small>` : "—", name, false)}</div></div>`;
  }

  _b_anzeige(b, i, kl) {
    const h = this._hass, s = h.states[b.entity];
    const v = awNum(s);
    const min = parseFloat(b.min) || 0, max = parseFloat(b.max) || 100;
    const farbe = hfFarbe(b.farbe) || "var(--aw-akzent)";
    return `<div class="${kl} klickbar ${s ? "" : "fehlt"}" ${this._det(b.entity, b.titel, b.icon)}>
      <div class="b-halb">${awHalb(((v ?? min) - min) / ((max - min) || 1), farbe, s ? awEsc(awFmt(h, s)) : "—", b.titel || awName(h, b.entity))}</div>
    </div>`;
  }

  _zeile(e, extraKl = "") {
    const h = this._hass, s = h.states[e.entity];
    const dom = awDom(e.entity);
    let icon = e.icon || s?.attributes?.icon || AW_DOM_ICON[dom] || "mdi:information-outline";
    let kl = extraKl;
    if (s && ["switch", "input_boolean"].includes(dom) && awAn(s)) kl += " an";
    return `<div class="zeile ${kl} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
      <ha-icon icon="${awEsc(icon)}"></ha-icon>
      <div class="z-name">${awEsc(awName(h, e.entity, e.name))}</div>
      <div class="z-wert">${s ? awEsc(awDom(e.entity) === "select" ? awOptText(h, s, s.state) : this._wert(s)) : "—"}</div>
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
      const icon = e.icon || s?.attributes?.icon || AW_DOM_ICON[awDom(e.entity)] || "mdi:information-outline";
      return `<div class="wert ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <ha-icon icon="${awEsc(icon)}"></ha-icon>
        <div class="w-name">${awEsc(awName(h, e.entity, e.name))}</div>
        <div class="w-wert">${s ? awEsc(awFmt(h, s)) : "—"}</div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="werte">${html}</div></div>`;
  }

  _b_schalter(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).filter((e) => e.entity).map((e) => {
      const s = h.states[e.entity];
      const an = awAn(s);
      const icon = e.icon || s?.attributes?.icon || AW_DOM_ICON[awDom(e.entity)] || "mdi:power";
      return `<div class="schalter ${an ? "an" : ""} ${s ? "" : "fehlt"}" ${this._det(e.entity, e.name, icon)}>
        <button class="s-ikon" data-akt="toggle" data-ent="${awEsc(e.entity)}"><ha-icon icon="${awEsc(icon)}"></ha-icon></button>
        <div class="z-name">${awEsc(awName(h, e.entity, e.name))}<small>${s ? awEsc(awFmt(h, s)) : "nicht gefunden"}</small></div>
      </div>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="schalter-liste">${html}</div></div>`;
  }

  _b_tasten(b, i, kl, titel) {
    const h = this._hass;
    const html = (b.eintraege || []).map((e, j) => {
      if (!e.entity) return "";
      const s = h.states[e.entity];
      const icon = e.icon || s?.attributes?.icon || AW_DOM_ICON[awDom(e.entity)] || "mdi:gesture-tap-button";
      return `<button class="taste ${s ? "" : "fehlt"}" data-akt="taste" data-i="${i}" data-j="${j}"><ha-icon icon="${awEsc(icon)}"></ha-icon>${awEsc(awName(h, e.entity, e.name))}</button>`;
    }).join("");
    return `<div class="${kl}">${titel()}<div class="tasten">${html}</div></div>`;
  }


  /* ---------- Detail-Pop-up ---------- */

  _detailOeffnen(ent, name, icon, art, farbe, ri) {
    this._detail = { ent, name, icon, art, farbe, ri, h: this._detail?.h || 24, neu: !this._detail };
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
    const r = D.art === "raum" ? this._d_raum(D) : this._d_ent(D);
    if (!r) return this._detailZu();
    const neu = D.neu;
    D.neu = false;
    const scroll = host.querySelector(".d-inhalt")?.scrollTop || 0;
    host.innerHTML = `
      <div class="detail ${neu ? "" : "sichtbar"}">
        <div class="d-box ${r.breit || ""} ${hfBlockHell(this._config) ? "bl-hell" : ""}" style="--sf:${r.farbe || "var(--aw-akzent)"}">
          <div class="d-kopf">
            <div class="ikon"><ha-icon icon="${awEsc(r.icon)}"></ha-icon></div>
            <div class="kopf-text"><div class="name">${awEsc(r.titel)}</div><div class="status">${r.unter || ""}</div></div>
            <button class="zu" data-akt="dzu" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          </div>
          <div class="d-inhalt">${r.html}</div>
        </div>
      </div>`;
    if (neu) requestAnimationFrame(() => requestAnimationFrame(() => host.querySelector(".detail")?.classList.add("sichtbar")));
    const inh = host.querySelector(".d-inhalt");
    if (inh) inh.scrollTop = scroll;
  }

  /* Detail eines Raums: großer Plan, Werte, Zonen, Verlauf */
  _d_raum(D) {
    const inf = this._raumInfo(D.ri);
    if (!inf) return null;
    const r = inf.r;
    D.ent = r.belegung || "";
    const zonen = this._zonenZeilen([inf]);
    return {
      titel: r.name || "Raum", icon: r.icon || awRaumIcon(r.name), breit: "mittel", farbe: inf.an ? "var(--aw-akzent)" : "var(--aw-grau)",
      unter: awEsc(inf.an ? `Belegt${inf.aktiv.length ? " · " + inf.aktiv.map((x) => x.z.name).join(", ") : ""}` : inf.an === false ? "Frei" : "Nicht verfügbar"),
      html: `${awHatPlan(r) ? `<div class="d-plan">${awPlanSvg(r, inf)}</div>` : ""}
        <div class="d-mini">${this._raumMinis(inf)}</div>
        ${zonen ? `<div class="zonen-liste">${zonen}</div>` : ""}
        ${r.belegung ? this._graph(r.belegung, false) : ""}${this._mehrKnopf(r.belegung)}`,
    };
  }

  /* Verlauf: Zahlen als Linie, Belegung als Band mit Zeitleiste, sonst Zeitleiste */
  _graph(ent, zahl) {
    if (!ent || !this._hass.states[ent]) return "";
    const std = this._detail?.h || 24;
    const key = ent + "|" + std;
    const c = this._verlauf[key];
    if (!c || Date.now() - c.t > 60000) this._verlaufLaden(ent, std);
    const bereiche = [6, 24, 72, 168].map((x) => `<button class="${x === std ? "an" : ""}" data-akt="dbereich" data-h="${x}">${x < 24 ? x + " h" : x / 24 + " T"}</button>`).join("");
    const s = this._hass.states[ent];
    const einheit = s?.attributes?.unit_of_measurement || "";
    const belegung = awDom(ent) === "binary_sensor" || awDom(ent) === "person" || awDom(ent) === "device_tracker";
    let inhalt;
    if (!c) inhalt = `<div class="d-lade">Lade Verlauf …</div>`;
    else if (c.fehler) inhalt = `<div class="d-lade">Verlauf nicht verfügbar</div>`;
    else if (zahl) inhalt = awGraphSvg(c.d, std, { farbe: "var(--sf)", einheit });
    else if (belegung && awDom(ent) === "binary_sensor") inhalt = awBand(c.d, std, "var(--sf)") + this._zeitleiste(c.d, ent);
    else inhalt = this._zeitleiste(c.d, ent);
    return `<div class="d-graph">
      <div class="d-graph-kopf"><span>Verlauf</span><div class="bereich">${bereiche}</div></div>
      ${inhalt}</div>`;
  }

  /* Detail einer Entität: Belegung groß, Steuerung je nach Art, Verlauf, Attribute */
  _d_ent(D) {
    const h = this._hass, ent = D.ent, s = h.states[ent];
    if (!s) return { titel: D.name || ent, icon: D.icon || "mdi:help-circle-outline", unter: "nicht gefunden", html: `<div class="d-lade">Entität „${awEsc(ent)}“ nicht gefunden</div>` };
    const dom = awDom(ent);
    const icon = D.icon || s.attributes?.icon || AW_DOM_ICON[dom] || "mdi:information-outline";
    const seitMs = new Date(s.last_changed).getTime();
    const seit = `seit ${awZeit(seitMs)}`;
    const zahl = dom === "sensor" && !isNaN(parseFloat(s.state)) && isFinite(s.state) && s.attributes?.device_class !== "timestamp";
    const zahl2 = ["number", "input_number"].includes(dom);
    let oben = "", farbe = D.farbe || "var(--aw-akzent)";
    const e = awEsc(ent);
    if (dom === "binary_sensor") {
      const b = awBelegt(s);
      oben = `<div class="d-gross">
          <div class="d-rund ${b ? "da" : ""}"><ha-icon icon="${b ? "mdi:account" : b === false ? "mdi:account-off-outline" : "mdi:help"}"></ha-icon></div>
          <div class="d-wert">${b ? "Anwesend" : b === false ? "Frei" : awEsc(awFmt(h, s))}</div>
          <div class="d-unter">${awEsc(seit)} · ${awDauer(Date.now() - seitMs)}</div>
        </div>`;
    } else if (dom === "person" || dom === "device_tracker") {
      const bild = s.attributes?.entity_picture;
      const zuhause = s.state === "home";
      farbe = zuhause ? "var(--aw-gruen)" : "var(--aw-grau)";
      oben = `<div class="d-gross"><div class="d-avatar ${zuhause ? "" : "weg"}" ${bild ? `style="background-image:url('${awEsc(bild)}')"` : ""}>${bild ? "" : awEsc(awName(h, ent).charAt(0))}</div>
        <div class="d-wert">${awEsc(awFmt(h, s))}</div><div class="d-unter">${awEsc(seit)} · ${awDauer(Date.now() - seitMs)}</div></div>`;
    } else if (["switch", "input_boolean", "light", "fan", "siren"].includes(dom)) {
      const an = awAn(s);
      oben = `<div class="d-gross">
        <button class="d-rund ${an ? "an" : ""}" data-akt="toggle" data-ent="${e}"><ha-icon icon="${awEsc(icon)}"></ha-icon></button>
        <div class="d-wert">${awEsc(awFmt(h, s))}</div><div class="d-unter">Antippen zum Schalten</div>
      </div>`;
    } else if (zahl2) {
      const a = s.attributes || {};
      const min = parseFloat(a.min) || 0, max = parseFloat(a.max) || 100, step = parseFloat(a.step) || 1;
      const v = parseFloat(s.state) || 0;
      const ein = a.unit_of_measurement || "";
      oben = `<div class="d-gross"><div class="d-wert live-wert">${awRund(v)}${ein ? " " + awEsc(ein) : ""}</div></div>
        <div class="d-regler">
          <button class="d-knopf" data-akt="zahlschritt" data-ent="${e}" data-d="-1">−</button>
          <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-akt="zahl" data-ent="${e}" data-einheit="${awEsc(ein)}" style="--v:${((v - min) / ((max - min) || 1)) * 100}%">
          <button class="d-knopf" data-akt="zahlschritt" data-ent="${e}" data-d="1">+</button>
        </div>`;
    } else if (["select", "input_select"].includes(dom)) {
      oben = `<div class="d-gross"><div class="d-wert">${awEsc(awOptText(h, s, s.state))}</div></div>
        <div class="d-chips">${(s.attributes?.options || []).map((o) => `<button class="${o === s.state ? "an" : ""}" data-akt="option" data-ent="${e}" data-v="${awEsc(o)}">${awEsc(awOptText(h, s, o))}</button>`).join("")}</div>`;
    } else if (["button", "input_button", "script", "scene"].includes(dom)) {
      oben = `<div class="d-gross">
        <button class="d-rund" data-akt="druecken" data-ent="${e}"><ha-icon icon="${awEsc(icon)}"></ha-icon></button>
        <div class="d-unter">Antippen zum Ausführen</div></div>`;
    } else {
      if (s.attributes?.device_class === "illuminance") farbe = "#ffd166";
      oben = `<div class="d-gross"><div class="d-wert" style="color:${farbe}">${awEsc(this._wert(s))}</div><div class="d-unter">${awEsc(seit)}</div></div>`;
    }
    const zone = this._zoneZu(ent);
    const planHtml = zone && awHatPlan(zone.r) && D.plan !== false ? `<div class="d-plan">${awPlanSvg(zone.r, this._raumInfo(zone.ri))}</div>` : "";
    return {
      titel: awName(h, ent, D.name), icon, farbe, breit: zahl || zahl2 || dom === "binary_sensor" ? "mittel" : "",
      unter: awEsc(`${zone ? zone.r.name + " · " : ""}${dom === "select" ? awOptText(h, s, s.state) : dom === "binary_sensor" ? (awBelegt(s) ? "Anwesend" : "Frei") : this._wert(s)} · ${seit}`),
      html: `${oben}${planHtml}${this._graph(ent, zahl || zahl2)}${this._attrListe(s)}${this._mehrKnopf(ent)}`,
    };
  }

  /* Zu welchem Raum gehört eine Zonen-Entität? */
  _zoneZu(ent) {
    const raeume = this._config.raeume;
    for (let ri = 0; ri < raeume.length; ri++) {
      const zi = (raeume[ri].zonen || []).findIndex((z) => z.entity === ent);
      if (zi >= 0) return { r: raeume[ri], ri, zi };
    }
    return null;
  }

  _mehrKnopf(ent) {
    return ent && this._hass.states[ent]
      ? `<button class="mehr" data-akt="mehr" data-ent="${awEsc(ent)}"><ha-icon icon="mdi:open-in-new"></ha-icon>In Home Assistant öffnen</button>`
      : "";
  }

  _attrListe(s) {
    const weg = new Set(["friendly_name", "icon", "entity_picture", "attribution", "device_class", "unit_of_measurement", "state_class", "supported_features",
      "access_token", "options", "hvac_modes", "preset_modes", "fan_modes", "swing_modes", "min_temp", "max_temp", "target_temp_step", "min", "max", "step", "mode", "editable", "id", "code_format", "changed_by"]);
    if (awDom(s?.entity_id) === "climate") ["current_temperature", "temperature", "preset_mode", "fan_mode", "hvac_action", "target_temp_high", "target_temp_low"].forEach((k) => weg.add(k));
    if (awDom(s?.entity_id) === "device_tracker") ["latitude", "longitude", "gps_accuracy"].forEach((k) => weg.add(k));
    const zeilen = [];
    Object.entries(s?.attributes || {}).forEach(([k, v]) => {
      if (weg.has(k) || v === null || v === "" || typeof v === "object") return;
      let txt = awAttrFmt(this._hass, s, k);
      if (typeof v === "boolean" && txt === String(v)) txt = v ? "Ja" : "Nein";
      let name = k.replace(/_/g, " ");
      if (this._hass.formatEntityAttributeName) { try { name = this._hass.formatEntityAttributeName(s, k); } catch (e) { /* weiter */ } }
      zeilen.push([name, txt]);
    });
    if (!zeilen.length) return "";
    return `<div class="d-attr">${zeilen.map(([k, v]) => `<div><span>${awEsc(k)}</span><b title="${awEsc(v)}">${awEsc(v)}</b></div>`).join("")}</div>`;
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
      <div class="zl ${k === 0 ? "jetzt" : ""}"><span class="zl-punkt"></span><span class="zl-wert">${awEsc(text(p.s))}</span><span class="zl-zeit">${k === 0 ? "seit " : ""}${awZeit(p.t)}</span></div>`).join("")}</div>`;
  }


  /* ---------- Bedienung ---------- */

  _klick(e) {
    if (e.target.classList?.contains("detail")) return this._detailZu();
    const b = e.target.closest("[data-akt]");
    if (!b) {
      const d = e.target.closest("[data-detail]");
      if (d) this._detailOeffnen(d.dataset.detail, d.dataset.dname, d.dataset.dicon, "", d.dataset.dfarbe);
      return;
    }
    e.stopPropagation();
    const a = b.dataset.akt, ent = b.dataset.ent, h = this._hass, c = this._config;
    if (a === "zu") return this._schliessen();
    if (a === "dzu") return this._detailZu();
    if (a === "raum") return this._detailOeffnen("", "", "", "raum", "", +b.dataset.ri);
    if (a === "dbereich") { this._detail.h = +b.dataset.h; return this._detailRender(); }
    if (a === "mehr") {
      this._schliessen();
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
      return;
    }
    if (a === "toggle") return h.callService("homeassistant", "toggle", { entity_id: ent });
    if (a === "option") {
      const dom = awDom(ent) === "input_select" ? "input_select" : "select";
      return h.callService(dom, "select_option", { entity_id: ent, option: b.dataset.v });
    }
    if (a === "zahlschritt") {
      const s = h.states[ent], at = s?.attributes || {};
      const step = parseFloat(at.step) || 1;
      const v = Math.max(parseFloat(at.min) || 0, Math.min(parseFloat(at.max) || 100, (parseFloat(s?.state) || 0) + +b.dataset.d * step));
      return h.callService(awDom(ent), "set_value", { entity_id: ent, value: v });
    }
    if (a === "druecken") return this._druecken(ent);
    if (a === "taste") {
      const en = c.bloecke[+b.dataset.i]?.eintraege?.[+b.dataset.j];
      if (!en) return;
      if (en.bestaetigen) return this._frage(`„${awName(h, en.entity, en.name)}“ ausführen?`, () => this._druecken(en.entity));
      return this._druecken(en.entity);
    }
    if (a === "ja") { const f = this._frageFn; this._frageZu(); if (f) f(); return; }
    if (a === "nein") return this._frageZu();
  }

  _aenderung(e) {
    const t = e.target;
    if (t.dataset?.akt === "zahl") this._hass.callService(awDom(t.dataset.ent), "set_value", { entity_id: t.dataset.ent, value: parseFloat(t.value) });
  }

  _druecken(ent) {
    const dom = awDom(ent), h = this._hass;
    if (dom === "button" || dom === "input_button") return h.callService(dom, "press", { entity_id: ent });
    if (dom === "script" || dom === "scene") return h.callService(dom, "turn_on", { entity_id: ent });
    return h.callService("homeassistant", "toggle", { entity_id: ent });
  }

  _frage(text, fn) {
    this._frageFn = fn;
    this._pop.querySelector(".frage-host").innerHTML = `
      <div class="frage"><div class="frage-box">
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <div class="frage-text">${awEsc(text)}</div>
        <div class="frage-knoepfe"><button data-akt="nein">Abbrechen</button><button class="ja" data-akt="ja">Ja</button></div>
      </div></div>`;
  }

  _frageZu() {
    this._frageFn = null;
    if (this._pop) this._pop.querySelector(".frage-host").innerHTML = "";
  }
}

/* ---------------- Editor ---------------- */

const AW_EDITOR_CSS = `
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
.rblk { border: 1px solid var(--divider-color, rgba(127,127,127,.25)); border-radius: 12px; margin-bottom: 10px; overflow: hidden; background: var(--card-background-color); }
h4 { margin: 14px 0 8px; font-size: 13.5px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
.maler { border-radius: 14px; background: #18181b; padding: 10px; margin-bottom: 10px; color: #fff;
  --aw-akzent: #f1ede4; --aw-text: #fff; --aw-text2: #9a9aa0; }
.maler-leiste { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px; }
.maler-leiste select { flex: 1; min-width: 160px; padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,.15); background: #26262b; color: #fff; font: inherit; font-size: 13.5px; }
.maler-hilfe { font-size: 12px; color: #a8a8b0; margin: 0 0 8px; }
.mal-flaeche { display: flex; justify-content: center; }
.mal-flaeche svg { max-height: 440px; touch-action: none; cursor: crosshair; user-select: none; -webkit-user-select: none; }
.mal-flaeche .zelle { fill: transparent; stroke: rgba(255,255,255,.06); stroke-width: .3; }
.mal-flaeche .zelle.drin { fill: rgba(255,255,255,.14); }
.mal-flaeche .mal-ziel { fill: none; stroke: #fff; stroke-width: 1; stroke-dasharray: 2 1.5; pointer-events: none; }
.farbe-feld { display: flex; gap: 6px; align-items: flex-end; }
.farbe-feld input[type=color] { width: 44px; height: 42px; padding: 2px; border-radius: 10px; border: 1px solid var(--divider-color, rgba(127,127,127,.35)); background: none; cursor: pointer; flex: none; }
.farbe-feld label.f { flex: 1; }
.zonen-kopf { display: inline-block; width: 12px; height: 12px; border-radius: 4px; margin-right: 6px; vertical-align: -1px; }
`;

class AnwesenheitKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._auf = new Set();
    this._raumAuf = new Set([0]);
    this._mal = {};
  }

  setConfig(config) {
    const neu = awClone(config);
    if (this._config && JSON.stringify(neu) === JSON.stringify(this._config)) return;
    this._config = neu;
    if (!Array.isArray(this._config.raeume)) this._config.raeume = [];
    if (!Array.isArray(this._config.bloecke)) this._config.bloecke = [];
    if (!Array.isArray(this._config.kachel_infos)) this._config.kachel_infos = ["zone", "dauer"];
    if (this._malt) return;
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
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: awClone(this._config) }, bubbles: true, composed: true }));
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
    const pick = (p, l, doms) => `<ha-entity-picker data-p="${p}" data-l="${awEsc(l)}"${doms ? ` data-doms="${doms.join(",")}"` : ""}></ha-entity-picker>`;
    const txt = (p, l, typ = "text", ph = "") =>
      `<label class="f"><span>${l}</span><input data-p="${p}" data-typ="${typ}" type="${typ === "zahl" ? "number" : "text"}" value="${awEsc(this._get(p) ?? "")}" placeholder="${awEsc(ph)}"></label>`;
    const sel = (p, l, opts, std) => {
      const v = String(this._get(p) ?? std);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="zahl">${opts.map((o) => `<option value="${o}" ${String(o) === v ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    };
    const wahl = (p, l, opts, std, typ = "text") => {
      const v = String(this._get(p) ?? std);
      return `<label class="f"><span>${l}</span><select data-p="${p}" data-typ="${typ}">${opts.map(([k, t]) => `<option value="${awEsc(k)}" ${String(k) === v ? "selected" : ""}>${awEsc(t)}</option>`).join("")}</select></label>`;
    };
    const cb = (p, l, std = false) => {
      const v = this._get(p);
      return `<label class="cb"><input type="checkbox" data-p="${p}" data-typ="bool" ${(v === undefined ? std : v) ? "checked" : ""}>${l}</label>`;
    };
    const ib = (akt, icon, i, j = "", extra = "", titel = "") => `<button class="ib ${extra}" data-akt="${akt}" data-i="${i}" data-j="${j}" title="${titel}"><ha-icon icon="${icon}"></ha-icon></button>`;
    const raumNamen = c.raeume.map((r) => r.name).filter(Boolean);

    /* ----- Räume ----- */
    const raeume = c.raeume.map((r, ri) => {
      const offen = this._raumAuf.has(ri);
      const p = `raeume.${ri}`;
      const { sp, re } = awRaster(r);
      let inhalt = "";
      if (offen) {
        const zonen = (r.zonen || []).map((z, zi) => {
          const zp = `${p}.zonen.${zi}`;
          const farbe = awFarbe(z.farbe) || AW_ZONENFARBEN[zi % AW_ZONENFARBEN.length];
          return `<div class="ein"><div class="ein-kopf"><span><i class="zonen-kopf" style="background:${farbe}"></i>Zone ${zi + 1}${z.name ? ": " + awEsc(z.name) : ""}</span>
              ${ib("zMal", "mdi:brush", ri, zi, "", "Im Plan malen")}${ib("zHoch", "mdi:arrow-up", ri, zi)}${ib("zRunter", "mdi:arrow-down", ri, zi)}${ib("zWeg", "mdi:delete-outline", ri, zi, "rot")}</div>
            <div class="reihe klein">${txt(`${zp}.name`, "Name")}
              <div class="farbe-feld"><input type="color" data-farbe="${zp}.farbe" value="${hfHex(farbe) || "#8c9bff"}">${txt(`${zp}.farbe`, "Farbe", "text", farbe)}</div></div>
            <div class="reihe">${pick(`${zp}.entity`, "Belegung der Zone (binary_sensor)", ["binary_sensor", "input_boolean", "sensor"])}</div>
            <div class="reihe klein">${txt(`${zp}.bereich`, "Felder im Raster (x,y,Breite,Höhe; …)", "text", "3,0,4,5")}</div>
            ${cb(`${zp}.als_raum`, "Auf der Kachel und in „Räume“ als eigenen Raum zeigen (z. B. Küche, Bad)")}
          </div>`;
        }).join("");
        const moebel = (r.moebel || []).map((m, mi) => {
          const mp = `${p}.moebel.${mi}`;
          return `<div class="ein"><div class="ein-kopf"><span>${awEsc(AW_MOEBEL[m.typ] || m.typ || "Möbel")}</span>
              ${ib("mMal", "mdi:brush", ri, mi, "", "Im Plan aufziehen")}${ib("mDreh", "mdi:rotate-right", ri, mi, "", "Drehen")}${ib("mKopie", "mdi:content-copy", ri, mi)}${ib("mWeg", "mdi:delete-outline", ri, mi, "rot")}</div>
            <div class="reihe klein">${wahl(`${mp}.typ`, "Art", Object.entries(AW_MOEBEL), "platte")}${txt(`${mp}.bereich`, "Lage (x,y,Breite,Höhe)", "text", "0,0,2,1")}
              ${wahl(`${mp}.drehung`, "Drehung", [["0", "0°"], ["90", "90°"], ["180", "180°"], ["270", "270°"]], "0", "zahl")}</div>
          </div>`;
        }).join("");
        inhalt = `<div class="blk-inhalt">
          <div class="reihe klein">${txt(`${p}.name`, "Name")}${txt(`${p}.icon`, "Icon", "text", awRaumIcon(r.name))}</div>
          <div class="reihe">${pick(`${p}.belegung`, "Belegung des Raums (binary_sensor)", ["binary_sensor", "input_boolean", "sensor"])}
            ${pick(`${p}.personen`, "Personenzahl (optional)", ["sensor", "number"])}${pick(`${p}.lux`, "Helligkeit (optional)", ["sensor"])}</div>
          <h4>Raumplan</h4>
          <div class="reihe klein">${txt(`${p}.spalten`, "Spalten", "zahl", String(sp))}${txt(`${p}.reihen`, "Reihen", "zahl", String(re))}
            ${txt(`${p}.sensor`, "Sensor (x,y)", "text", "8,0")}${txt(`${p}.sensor_winkel`, "Blickrichtung (°, 90 = nach unten)", "zahl", "automatisch")}</div>
          ${cb(`${p}.raster`, "Raster im Plan zeigen", true)}
          ${this._malerHtml(ri)}
          <h4>Zonen</h4>
          ${zonen}
          <div class="neu"><button class="knopf zweit" data-akt="zNeu" data-i="${ri}">+ Zone</button></div>
          <h4>Möbel</h4>
          ${moebel}
          <div class="neu"><select id="moebelTyp${ri}">${Object.entries(AW_MOEBEL).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><button class="knopf zweit" data-akt="mNeu" data-i="${ri}">+ Möbel</button></div>
        </div>`;
      }
      const nz = (r.zonen || []).length, nm = (r.moebel || []).length;
      return `<div class="rblk">
        <div class="blk-kopf">
          ${ib("rAuf", offen ? "mdi:chevron-down" : "mdi:chevron-right", ri)}
          <span class="blk-name" data-akt="rAuf" data-i="${ri}">${awEsc(r.name || "Raum " + (ri + 1))}<small>${nz} ${nz === 1 ? "Zone" : "Zonen"}${awHatPlan(r) ? ` · Plan ${sp}×${re}${nm ? ` · ${nm} Möbel` : ""}` : ""}</small></span>
          ${ib("rHoch", "mdi:arrow-up", ri)}${ib("rRunter", "mdi:arrow-down", ri)}${ib("rKopie", "mdi:content-copy", ri)}${ib("rWeg", "mdi:delete-outline", ri, "", "rot")}
        </div>${inhalt}</div>`;
    }).join("");

    /* ----- Blöcke ----- */
    const raumWahl = (p, l, mitAlle) => wahl(p, l, [...(mitAlle ? [["", mitAlle]] : []), ...raumNamen.map((n) => [n, n])], mitAlle ? "" : raumNamen[0] || "");
    const bloecke = c.bloecke.map((b, i) => {
      const offen = this._auf.has(i);
      const p = `bloecke.${i}`;
      let inhalt = "";
      if (offen) {
        inhalt = `<div class="blk-inhalt">
          <div class="reihe klein">
            <label class="f"><span>Typ</span><select data-p="${p}.typ" data-typ="text">${Object.entries(AW_TYPEN).map(([k, v]) => `<option value="${k}" ${k === b.typ ? "selected" : ""}>${v}</option>`).join("")}</select></label>
            ${txt(`${p}.titel`, b.typ === "plan" ? "Titel (sonst Raumname)" : "Titel")}
            ${sel(`${p}.breite`, "Breite (Spalten)", [1, 2, 3, 4], 1)}
            ${sel(`${p}.hoehe`, "Höhe (Reihen)", [1, 2, 3], 1)}
          </div>`;
        if (b.typ === "plan") inhalt += `<div class="reihe klein">${raumWahl(`${p}.raum`, "Raum")}</div>${cb(`${p}.legende`, "Zonen zusätzlich als Liste unter dem Plan")}${cb(`${p}.beschriftung`, "Zonen im Plan beschriften", true)}`;
        else if (b.typ === "zonen") inhalt += `<div class="reihe klein">${raumWahl(`${p}.raum`, "Raum", "Alle Räume")}</div>`;
        else if (b.typ === "statistik") inhalt += `<div class="reihe klein">${raumWahl(`${p}.raum`, "Raum (dann Zonen dieses Raums)", "Alle Räume")}</div>`;
        else if (b.typ === "raeume") inhalt += cb(`${p}.zonen_als_raum`, "Zonen mit „als eigener Raum“ mit zeigen", true);
        else if (b.typ === "aktivitaet") inhalt += `<div class="reihe klein">${txt(`${p}.anzahl`, "Anzahl Einträge", "zahl", "12")}${wahl(`${p}.nur`, "Zeigen", [["", "Räume und Zonen"], ["raeume", "Nur Räume"], ["zonen", "Nur Zonen"]], "")}</div>`;
        else if (b.typ === "lux") inhalt += `<div class="reihe klein">${raumWahl(`${p}.raum`, "Raum")}${txt(`${p}.max`, "Max (lx)", "zahl", "500")}</div><div class="reihe">${pick(`${p}.entity`, "… oder eigener Helligkeitssensor", ["sensor"])}</div>`;
        else if (b.typ === "anzeige") inhalt += `<div class="reihe">${pick(`${p}.entity`, "Entität (Zahl)")}</div><div class="reihe klein">${txt(`${p}.min`, "Min", "zahl", "0")}${txt(`${p}.max`, "Max", "zahl", "100")}${txt(`${p}.farbe`, "Farbe", "text", "#f1ede4")}${txt(`${p}.icon`, "Icon", "text", "mdi:gauge")}</div>`;
        else if (b.typ === "personen") inhalt += `<p class="hinweis">Ohne Einträge zeigt der Block die Bewohner aus dem Abschnitt „Bewohner“.</p>`;
        if (AW_MIT_EINTRAEGEN.includes(b.typ)) {
          (b.eintraege || []).forEach((e, j) => {
            inhalt += `<div class="ein"><div class="ein-kopf"><span>Eintrag ${j + 1}</span>
              ${ib("eHoch", "mdi:arrow-up", i, j)}${ib("eRunter", "mdi:arrow-down", i, j)}${ib("eWeg", "mdi:delete-outline", i, j, "rot")}</div>
              <div class="reihe">${pick(`${p}.eintraege.${j}.entity`, b.typ === "personen" ? "Person" : "Entität", b.typ === "personen" ? ["person", "device_tracker"] : null)}</div>
              <div class="reihe klein">${txt(`${p}.eintraege.${j}.name`, "Name")}${b.typ !== "personen" ? txt(`${p}.eintraege.${j}.icon`, "Icon", "text", "mdi:…") : ""}</div>
              ${b.typ === "tasten" ? cb(`${p}.eintraege.${j}.bestaetigen`, "Rückfrage vor dem Ausführen") : ""}</div>`;
          });
          inhalt += `<div class="neu"><button class="knopf zweit" data-akt="eNeu" data-i="${i}">+ Eintrag hinzufügen</button></div>`;
        }
        inhalt += `</div>`;
      }
      const unter = AW_MIT_RAUM.includes(b.typ) && b.raum ? ` · ${b.raum}` : "";
      return `<div class="blk" data-blk="${i}">
        <div class="blk-kopf" draggable="true" data-zieh="${i}">
          <span class="griff" title="Ziehen zum Verschieben"><ha-icon icon="mdi:drag"></ha-icon></span>
          ${ib("auf", offen ? "mdi:chevron-down" : "mdi:chevron-right", i)}
          <span class="blk-name" data-akt="auf" data-i="${i}">${awEsc(b.titel || (b.typ === "plan" ? b.raum : "") || AW_TYPEN[b.typ] || b.typ)}<small>${awEsc(AW_TYPEN[b.typ] || b.typ)}${awEsc(unter)} · ${b.breite || 1}×${b.hoehe || 1}</small></span>
          ${ib("bHoch", "mdi:arrow-up", i)}${ib("bRunter", "mdi:arrow-down", i)}${ib("bKopie", "mdi:content-copy", i)}${ib("bWeg", "mdi:delete-outline", i, "", "rot")}
        </div>${inhalt}</div>`;
    }).join("");

    /* ----- Kachel ----- */
    const infos = c.kachel_infos || [];
    const infoListe = [...infos.filter((k) => AW_INFOS[k]), ...Object.keys(AW_INFOS).filter((k) => !infos.includes(k))].map((k) =>
      `<label><input type="checkbox" data-info="${k}" ${infos.includes(k) ? "checked" : ""}>${awEsc(AW_INFOS[k].kurz)}</label>`).join("");
    const extra = (c.kachel_extra || []).map((e, j) => `<div class="ein"><div class="ein-kopf"><span>Eigene Info ${j + 1}</span>${ib("xWeg", "mdi:delete-outline", "", j, "rot")}</div>${pick(`kachel_extra.${j}`, "Entität")}</div>`).join("");
    const bewohner = (c.bewohner || []).map((e, j) => `<div class="ein"><div class="ein-kopf"><span>Person ${j + 1}</span>${ib("pWeg", "mdi:delete-outline", "", j, "rot")}</div>${pick(`bewohner.${j}`, "Person", ["person", "device_tracker"])}</div>`).join("");
    const kr = c.kachel_raeume === false ? "aus" : c.kachel_raeume === "belegt" ? "belegt" : "alle";

    this.shadowRoot.innerHTML = `<style>${AW_PLAN_CSS}${AW_EDITOR_CSS}</style>
      <div class="abschnitt">
        <h3>Allgemein</h3>
        <div class="reihe">${txt("name", "Name")}${txt("icon", "Icon", "text", "mdi:home-account")}</div>
        <div class="reihe">${txt("popup_breite", "Pop-up-Breite (px)", "zahl", "1300")}</div>
      </div>
      <div class="abschnitt">
        <h3>Räume und Zonen <button class="knopf zweit klein" data-akt="suchen">Automatisch suchen</button></h3>
        <p class="hinweis">„Automatisch suchen“ findet Präsenzmelder (z. B. Aqara FP400/FP300/FP2) und ordnet Geräte wie „Presence Schlafzimmer Bett“ als Zone „Bett“ dem Raum „Schlafzimmer“ zu. Vorhandene Räume und Zonen mit gleichem Namen bekommen dabei nur fehlende Entitäten.</p>
        <p class="hinweis">Im Raumplan: Zone wählen und Felder mit Finger oder Maus anmalen (auf ein belegtes Feld tippen radiert). Möbel wählen und als Rechteck aufziehen. „Sensor“ wählen und Position antippen.</p>
        ${raeume}
        <div class="neu"><button class="knopf" data-akt="rNeu">+ Raum</button></div>
      </div>
      <div class="abschnitt">
        <h3>Kachel</h3>
        <div class="reihe klein">${Array.isArray(c.kachel_plan) ? `<p class="hinweis">Raumpläne auf der Kachel: ${awEsc(c.kachel_plan.join(", "))} (aus YAML)</p>` : wahl("kachel_plan", "Raumplan auf der Kachel", [["aktiv", "Belegter Raum (automatisch)"], ["alle", "Alle Pläne nebeneinander"], ["aus", "Kein Plan"], ...raumNamen.map((n) => [n, n])], "aktiv")}
          <label class="f"><span>Räume als Leiste unten</span><select data-p="kachel_raeume" data-typ="kraeume">${[["alle", "Alle Räume"], ["belegt", "Nur belegte"], ["aus", "Aus"]].map(([k, t]) => `<option value="${k}" ${k === kr ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
        ${cb("kachel_wo", "Groß anzeigen, wo gerade jemand ist", true)}
        ${cb("kachel_bewohner", "Bewohner als Bilder zeigen (wenn eingetragen)", true)}
        ${cb("kachel_beschriftung", "Infos mit Beschriftung")}
        <p class="hinweis">Diese Infos stehen als Chips auf der Kachel (Reihenfolge = Reihenfolge der Haken):</p>
        <div class="infos">${infoListe}</div>
        ${extra}
        <button class="knopf zweit" data-akt="xNeu">+ Eigene Info (beliebige Entität)</button>
      </div>
      <div class="abschnitt">
        <h3>Bewohner</h3>
        <p class="hinweis">Optional: Personen aus Home Assistant (person.…). Sie erscheinen als Bilder auf der Kachel und im Block „Bewohner“ (zuhause oder unterwegs).</p>
        ${bewohner}
        <button class="knopf zweit" data-akt="pNeu">+ Person</button>
      </div>
      <div class="abschnitt" id="farben"></div>
      <div class="abschnitt">
        <h3>Pop-up-Blöcke</h3>
        <p class="hinweis">Reihenfolge mit Ziehen (≡) oder den Pfeilen ändern. Das Pop-up hat 4 Spalten; die Blöcke füllen Lücken automatisch auf.</p>
        ${bloecke}
        <div class="neu">
          <select id="neuTyp">${Object.entries(AW_TYPEN).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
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
        if (el.dataset.p.startsWith("bewohner.") || el.dataset.p.startsWith("kachel_extra.")) {
          const k = el.dataset.p.split(".")[0];
          this._config[k] = (this._config[k] || []).filter((x, n) => x || n === +el.dataset.p.split(".")[1]);
        }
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
        ["keydown", "keyup", "keypress"].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
        el.addEventListener("input", () => {
          this._set(el.dataset.p, lesen(el));
          clearTimeout(this._tipp);
          this._tipp = setTimeout(() => { this._senden(); this._malerNeu(); }, 350);
        });
        el.addEventListener("change", () => {
          clearTimeout(this._tipp);
          this._set(el.dataset.p, lesen(el));
          this._senden();
          if (/\.(name|bereich|farbe|spalten|reihen)$/.test(el.dataset.p)) this._render();
        });
        return;
      }
      el.addEventListener("change", () => {
        if (el.dataset.typ === "kraeume") {
          if (el.value === "alle") delete this._config.kachel_raeume;
          else this._config.kachel_raeume = el.value === "aus" ? false : "belegt";
        } else this._set(el.dataset.p, lesen(el));
        if (el.dataset.p.endsWith(".typ") && el.dataset.p.startsWith("bloecke.")) this._typWechsel(+el.dataset.p.split(".")[1]);
        this._senden();
        this._render();
      });
    });
    this.shadowRoot.querySelectorAll("input[data-farbe]").forEach((el) => el.addEventListener("change", () => {
      this._set(el.dataset.farbe, el.value);
      this._senden();
      this._render();
    }));
    this.shadowRoot.querySelectorAll("input[data-info]").forEach((el) => el.addEventListener("change", () => {
      const k = el.dataset.info;
      const l = (this._config.kachel_infos || []).filter((x) => x !== k);
      if (el.checked) l.push(k);
      this._config.kachel_infos = l;
      this._senden();
      this._render();
    }));
    this.shadowRoot.querySelectorAll("[data-akt]").forEach((el) => el.addEventListener("click", () => this._aktion(el)));
    this.shadowRoot.querySelectorAll("select[data-malziel]").forEach((el) => el.addEventListener("change", () => {
      this._mal[+el.dataset.malziel] = el.value;
      this._malerNeu();
    }));
    this._malerEinbauen();
    this._ziehenEinbauen();
    this._farbenEinbauen();
  }

  /* ---------- Raumplan malen ---------- */

  _malZiel(ri) {
    const r = this._config.raeume[ri];
    let z = this._mal[ri];
    if (z === undefined) z = (r.zonen || []).length ? "z:0" : (r.moebel || []).length ? "m:0" : "s";
    const [art, n] = String(z).split(":");
    if (art === "z" && !(r.zonen || [])[+n]) return "s";
    if (art === "m" && !(r.moebel || [])[+n]) return "s";
    return z;
  }

  _malerHtml(ri) {
    const r = this._config.raeume[ri];
    const ziel = this._malZiel(ri);
    const opts = [
      ...(r.zonen || []).map((z, zi) => [`z:${zi}`, `Zone: ${z.name || "Zone " + (zi + 1)}`]),
      ...(r.moebel || []).map((m, mi) => [`m:${mi}`, `Möbel: ${AW_MOEBEL[m.typ] || m.typ} ${mi + 1}`]),
      ["s", "Sensor-Position"],
    ];
    return `<div class="maler">
      <div class="maler-leiste"><select data-malziel="${ri}">${opts.map(([k, t]) => `<option value="${k}" ${k === ziel ? "selected" : ""}>${awEsc(t)}</option>`).join("")}</select></div>
      <p class="maler-hilfe">${ziel.startsWith("z") ? "Felder anmalen. Auf ein Feld der Zone tippen und ziehen radiert." : ziel.startsWith("m") ? "Rechteck für das Möbelstück aufziehen. Drehen mit ⟳ in der Liste." : "Auf den Plan tippen, um den Sensor zu setzen (am besten an den Rand)."}</p>
      <div class="mal-flaeche" data-ri="${ri}">${this._malerSvg(ri)}</div>
    </div>`;
  }

  _malerSvg(ri) {
    const r = this._config.raeume[ri];
    const { sp, re } = awRaster(r);
    const S = 10, ziel = this._malZiel(ri);
    let drin = new Set(), rahmen = "";
    if (ziel.startsWith("z:")) drin = awZellen(awRects(r.zonen[+ziel.slice(2)].bereich));
    if (ziel.startsWith("m:")) {
      const m = awRects(r.moebel[+ziel.slice(2)].bereich)[0];
      if (m) rahmen = `<rect x="${m[0] * S}" y="${m[1] * S}" width="${m[2] * S}" height="${m[3] * S}" class="mal-ziel"/>`;
    }
    let zellen = "";
    for (let y = 0; y < re; y++) for (let x = 0; x < sp; x++) zellen += `<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" class="zelle ${drin.has(`${x},${y}`) ? "drin" : ""}"/>`;
    return awPlanSvg({ ...r, spalten: sp, reihen: re }, null, { malen: `<g class="mal-raster">${zellen}</g>${rahmen}` });
  }

  _malerNeu() {
    this.shadowRoot.querySelectorAll(".mal-flaeche").forEach((f) => {
      const ri = +f.dataset.ri;
      if (!this._config.raeume[ri]) return;
      f.innerHTML = this._malerSvg(ri);
    });
    this._malerEinbauen();
  }

  _malerEinbauen() {
    this.shadowRoot.querySelectorAll(".mal-flaeche").forEach((f) => {
      const ri = +f.dataset.ri;
      const svg = f.querySelector("svg");
      if (!svg || svg._mal) return;
      svg._mal = true;
      const feld = (e, rund) => {
        const pt = svg.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const { sp, re } = awRaster(this._config.raeume[ri]);
        if (rund) return [Math.max(0, Math.min(sp, Math.round(p.x / 10))), Math.max(0, Math.min(re, Math.round(p.y / 10)))];
        return [Math.max(0, Math.min(sp - 1, Math.floor(p.x / 10))), Math.max(0, Math.min(re - 1, Math.floor(p.y / 10)))];
      };
      svg.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const r = this._config.raeume[ri];
        const ziel = this._malZiel(ri);
        if (ziel === "s") {
          const [x, y] = feld(e, true);
          r.sensor = `${x},${y}`;
          this._senden();
          return this._render();
        }
        try { svg.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
        const start = feld(e);
        this._malt = true;
        let zellen = null, modus = true;
        if (ziel.startsWith("z:")) {
          const z = r.zonen[+ziel.slice(2)];
          zellen = awZellen(awRects(z.bereich));
          modus = !zellen.has(start.join(","));
        }
        const anwenden = (p) => {
          if (zellen) {
            const k = p.join(",");
            if (modus) zellen.add(k); else zellen.delete(k);
            r.zonen[+ziel.slice(2)].bereich = awRectText(awRectsAusZellen(zellen));
          } else {
            const x0 = Math.min(start[0], p[0]), y0 = Math.min(start[1], p[1]);
            r.moebel[+ziel.slice(2)].bereich = `${x0},${y0},${Math.abs(p[0] - start[0]) + 1},${Math.abs(p[1] - start[1]) + 1}`;
          }
          const neu = this._malerSvg(ri);
          const t = document.createElement("div");
          t.innerHTML = neu;
          const s2 = t.querySelector("svg");
          [...svg.childNodes].forEach((n) => n.remove());
          [...s2.childNodes].forEach((n) => svg.appendChild(n));
        };
        anwenden(start);
        let letzte = start.join(",");
        const bewegen = (ev) => {
          const p = feld(ev);
          if (p.join(",") === letzte) return;
          letzte = p.join(",");
          if (zellen) {
            /* Felder zwischen letzter und neuer Position mitnehmen (schnelles Ziehen) */
            anwenden(p);
          } else anwenden(p);
        };
        const ende = () => {
          svg.removeEventListener("pointermove", bewegen);
          svg.removeEventListener("pointerup", ende);
          svg.removeEventListener("pointercancel", ende);
          this._malt = false;
          if (zellen && !zellen.size) delete r.zonen[+ziel.slice(2)].bereich;
          this._senden();
          this._render();
        };
        svg.addEventListener("pointermove", bewegen);
        svg.addEventListener("pointerup", ende);
        svg.addEventListener("pointercancel", ende);
      });
    });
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
        hfUebernehmenIn(this._config, e.detail.werte, AW_FARBEN_OPT);
        this._senden();
      });
    }
    this._farben.optionen = AW_FARBEN_OPT;
    if (this._hass) this._farben.hass = this._hass;
    this._farben.config = this._config;
    ziel.appendChild(this._farben);
  }


  _typWechsel(i) {
    const b = this._config.bloecke[i];
    if (!AW_MIT_EINTRAEGEN.includes(b.typ)) delete b.eintraege;
    else if (!Array.isArray(b.eintraege)) b.eintraege = b.typ === "personen" ? [] : [{ entity: "" }];
    if (AW_MIT_RAUM.includes(b.typ) && b.typ === "plan" && !b.raum && this._config.raeume[0]) b.raum = this._config.raeume[0].name;
  }

  _aktion(el) {
    const a = el.dataset.akt, i = +el.dataset.i, j = +el.dataset.j;
    const c = this._config, bl = c.bloecke, rm = c.raeume;
    const tausch = (arr, x, y) => { if (!arr || y < 0 || y >= arr.length) return false; [arr[x], arr[y]] = [arr[y], arr[x]]; return true; };
    switch (a) {
      case "auf":
        this._auf.has(i) ? this._auf.delete(i) : this._auf.add(i);
        return this._render();
      case "rAuf":
        this._raumAuf.has(i) ? this._raumAuf.delete(i) : this._raumAuf.add(i);
        return this._render();
      case "suchen": {
        if (!this._hass) return;
        const n = awErgaenzen(c, this._hass);
        if (!n) { el.textContent = "Nichts Neues gefunden"; return; }
        if (!bl.length) bl.push(...awStandard(this._hass).bloecke);
        break;
      }
      case "rNeu":
        rm.push({ name: `Raum ${rm.length + 1}`, belegung: "", zonen: [] });
        this._raumAuf.add(rm.length - 1);
        break;
      case "rHoch":
      case "rRunter":
        if (!tausch(rm, i, a === "rHoch" ? i - 1 : i + 1)) return;
        this._raumAuf = new Set();
        this._mal = {};
        break;
      case "rKopie":
        rm.splice(i + 1, 0, { ...awClone(rm[i]), name: (rm[i].name || "Raum") + " (Kopie)" });
        this._raumAuf = new Set([i + 1]);
        this._mal = {};
        break;
      case "rWeg":
        rm.splice(i, 1);
        this._raumAuf = new Set();
        this._mal = {};
        break;
      case "zNeu": {
        const r = rm[i];
        r.zonen = r.zonen || [];
        r.zonen.push({ name: `Zone ${r.zonen.length + 1}`, entity: "" });
        this._mal[i] = `z:${r.zonen.length - 1}`;
        break;
      }
      case "zMal":
        this._mal[i] = `z:${j}`;
        return this._render();
      case "zHoch":
      case "zRunter":
        if (!tausch(rm[i].zonen, j, a === "zHoch" ? j - 1 : j + 1)) return;
        delete this._mal[i];
        break;
      case "zWeg":
        rm[i].zonen.splice(j, 1);
        delete this._mal[i];
        break;
      case "mNeu": {
        const r = rm[i];
        const typ = this.shadowRoot.getElementById(`moebelTyp${i}`)?.value || "platte";
        r.moebel = r.moebel || [];
        const gr = { bett: "0,0,4,5", sofa: "0,0,5,2", tisch: "0,0,3,3", tuer: "0,0,1,1", schrank: "0,0,3,1", kueche: "0,0,5,1", tv: "0,0,4,1", wc: "0,0,1,1", pflanze: "0,0,1,1" }[typ] || "0,0,2,2";
        r.moebel.push({ typ, bereich: gr });
        this._mal[i] = `m:${r.moebel.length - 1}`;
        break;
      }
      case "mMal":
        this._mal[i] = `m:${j}`;
        return this._render();
      case "mDreh": {
        const m = rm[i].moebel[j];
        m.drehung = ((parseInt(m.drehung) || 0) + 90) % 360;
        if (!m.drehung) delete m.drehung;
        const r0 = awRects(m.bereich)[0];
        if (r0) m.bereich = `${r0[0]},${r0[1]},${r0[3]},${r0[2]}`;
        break;
      }
      case "mKopie":
        rm[i].moebel.splice(j + 1, 0, awClone(rm[i].moebel[j]));
        break;
      case "mWeg":
        rm[i].moebel.splice(j, 1);
        delete this._mal[i];
        break;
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
        bl.splice(i + 1, 0, awClone(bl[i]));
        this._auf = new Set([...this._auf].map((x) => (x > i ? x + 1 : x)));
        break;
      case "bWeg":
        bl.splice(i, 1);
        this._auf = new Set([...this._auf].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x)));
        break;
      case "bNeu": {
        const typ = this.shadowRoot.getElementById("neuTyp").value;
        const neu = { typ, ...(typ === "plan" ? {} : { titel: AW_TYPEN[typ].replace(/ \(.*\)$/, "") }), breite: ["plan", "raeume", "personen"].includes(typ) ? 2 : 1, hoehe: ["plan", "aktivitaet", "statistik"].includes(typ) ? 2 : 1 };
        if (["plan", "lux"].includes(typ) && rm[0]) neu.raum = rm[0].name;
        if (AW_MIT_EINTRAEGEN.includes(typ)) neu.eintraege = typ === "personen" ? [] : [{ entity: "" }];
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
        (c.kachel_extra = c.kachel_extra || []).push("");
        break;
      case "xWeg":
        c.kachel_extra.splice(j, 1);
        if (!c.kachel_extra.length) delete c.kachel_extra;
        break;
      case "pNeu":
        (c.bewohner = c.bewohner || []).push("");
        break;
      case "pWeg":
        c.bewohner.splice(j, 1);
        if (!c.bewohner.length) delete c.bewohner;
        break;
      default:
        return;
    }
    this._senden();
    this._render();
  }
}

/* ---------------- Registrierung ---------------- */

hpAktivieren(AnwesenheitKarte);
hfEinbetten(AnwesenheitKarte, { open: (k) => k._oeffnen(), sperre: [[AnwesenheitKarte.prototype, '_schliessen', (p) => p]], zu: (k) => k._schliessen(true), css: HF_EINB_CSS.overlay });
if (!customElements.get("anwesenheit-karte")) customElements.define("anwesenheit-karte", AnwesenheitKarte);
if (!customElements.get("anwesenheit-karte-editor")) customElements.define("anwesenheit-karte-editor", AnwesenheitKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "anwesenheit-karte")) {
  window.customCards.push({
    type: "anwesenheit-karte",
    name: "Anwesenheit Karte",
    description: "Präsenzmelder (z. B. Aqara FP400): wer ist wo, Raumpläne mit leuchtenden Zonen, Aktivität und Belegung; Pop-up mit verschiebbaren Blöcken",
    preview: false,
  });
}

console.info(`%c ANWESENHEIT-KARTE %c v${AW_VERSION} `, "background:#f1ede4;color:#1c1c1e;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px", "background:#333;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px");
