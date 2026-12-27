/*
 * paket-karte.js  –  v1.4.0
 * Home Assistant Custom Card: custom:paket-karte
 *
 * Datenquelle: HasOS-Integration (Domain hasos), E-Mail-Import für Pakete
 *              – liest alle sensor.paket_<nummer> automatisch ein.
 *
 * Kachel:  nur zwei Zahlen: Pakete „Versendet“ und „In Zustellung“.
 *          Klick auf eine Zahl öffnet das Pop-up mit genau dieser Gruppe.
 * Pop-up:  alle Pakete genau aufgelistet (In Zustellung, Abholbereit,
 *          Versendet nach Liefertag, Problem, Zugestellt, Verschickt),
 *          Filter oben, jedes Paket anklickbar.
 * Paket-Pop-up: Liefertag + Zeitfenster, Fortschritt, Standort, Abholpunkt,
 *          Zoll, kompletter Sendungsverlauf, Sendungsverfolgung öffnen,
 *          Aktualisieren, „Erhalten“ (mit Rückfrage), Bestellung zuweisen.
 * Bestellungen (Tab im Pop-up, sensor.bestellungen): Shop, Bestellnummer, Artikel,
 *          Summe, Datum und die zugewiesenen Pakete. Sind alle Pakete da, ist die
 *          Bestellung abgeschlossen. Pakete zuweisen/entfernen, abschließen, entfernen.
 */
(() => {
  const VERSION = '1.17.6';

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

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const toCssColor = (c, fallback) => {
    if (Array.isArray(c) && c.length >= 3) return `rgb(${c[0]},${c[1]},${c[2]})`;
    if (typeof c === 'string' && c.trim()) return c.trim();
    return fallback;
  };

  /* Helligkeit einer Farbe (#hex oder [r,g,b]) – für dunkle Schrift auf hellen Blöcken */
  const isLight = (c) => {
    let r, g, b;
    if (Array.isArray(c) && c.length >= 3) [r, g, b] = c;
    else {
      const m = String(c || '').trim().match(/^#?([0-9a-f]{6})/i);
      if (!m) return false;
      const n = parseInt(m[1], 16);
      r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255;
    }
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
  };
  const colorOk = (c) => Array.isArray(c)
    || /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([^;{}<>"']*\)|var\(--[\w-]+\)|[a-z]+)$/i.test(String(c || '').trim());

  const COLORS = {
    shipped: '#5b9bd5',
    delivery: '#e8a33d',
    pickup: '#a77fd8',
    delivered: '#6dbf94',
    problem: '#d65454',
    accent: '#e8c766',
  };

  const GRADIENT_POS = {
    oben_rechts: '100% 0%',
    oben_links: '0% 0%',
    unten_rechts: '100% 100%',
    unten_links: '0% 100%',
    oben: '50% 0%',
    unten: '50% 100%',
    mitte: '50% 50%',
  };

  /* Status der Integration -> Gruppe, Text, Farbe, Symbol */
  const STATUS = {
    pre_transit: { group: 'shipped', label: 'Angekündigt', icon: 'mdi:email-fast-outline' },
    in_transit: { group: 'shipped', label: 'Unterwegs', icon: 'mdi:truck-fast-outline' },
    at_delivery_depot: { group: 'shipped', label: 'Im Zustelldepot', icon: 'mdi:warehouse' },
    out_for_delivery: { group: 'delivery', label: 'In Zustellung', icon: 'mdi:truck-delivery' },
    awaiting_pickup: { group: 'pickup', label: 'Abholbereit', icon: 'mdi:store-marker-outline' },
    delivered: { group: 'delivered', label: 'Zugestellt', icon: 'mdi:package-variant-closed-check' },
    exception: { group: 'problem', label: 'Problem', icon: 'mdi:alert-circle-outline' },
    cancelled: { group: 'cancelled', label: 'Storniert', icon: 'mdi:cancel' },
    unknown: { group: 'problem', label: 'Unbekannt', icon: 'mdi:help-circle-outline' },
  };

  const GROUPS = {
    delivery: { title: 'In Zustellung', icon: 'mdi:truck-delivery' },
    pickup: { title: 'Abholbereit', icon: 'mdi:store-marker-outline' },
    shipped: { title: 'Versendet', icon: 'mdi:truck-fast-outline' },
    ordered: { title: 'Bestellt', icon: 'mdi:receipt-text-outline' },
    problem: { title: 'Problem', icon: 'mdi:alert-circle-outline' },
    delivered: { title: 'Zugestellt', icon: 'mdi:package-variant-closed-check' },
    outgoing: { title: 'Von dir verschickt', icon: 'mdi:package-up' },
    cancelled: { title: 'Storniert', icon: 'mdi:cancel' },
  };
  /* Zähler auf der Kachel (Option zaehler) – Reihenfolge = Anzeige */
  const ZAEHLER = {
    shipped: { label: 'Versendet', sub: 'versendet', icon: 'mdi:truck-fast-outline', color: 'var(--pk-shipped)', filter: 'shipped' },
    delivery: { label: 'In Zustellung', sub: 'in Zustellung', icon: 'mdi:truck-delivery', color: 'var(--pk-delivery)', filter: 'delivery' },
    pickup: { label: 'Abholbereit', sub: 'abholbereit', icon: 'mdi:store-marker-outline', color: 'var(--pk-pickup)', filter: 'pickup' },
    delivered: { label: 'Zugestellt', sub: 'zugestellt', icon: 'mdi:package-variant-closed-check', color: 'var(--pk-delivered)', filter: 'delivered' },
    problem: { label: 'Problem', sub: 'mit Problem', icon: 'mdi:alert-circle-outline', color: 'var(--pk-problem)', filter: 'problem' },
    unterwegs: { label: 'Unterwegs', sub: 'unterwegs', icon: 'mdi:package-variant', color: 'var(--pk-accent)', filter: 'all' },
    bestellungen: { label: 'Bestellungen', sub: 'Bestellungen offen', icon: 'mdi:shopping-outline', color: 'var(--pk-accent)', filter: 'orders' },
  };
  const ZAEHLER_STD = ['shipped', 'delivery'];
  const zaehlerListe = (c) => {
    const w = Array.isArray(c.zaehler) ? c.zaehler : typeof c.zaehler === 'string' ? c.zaehler.split(',') : ZAEHLER_STD;
    const l = Object.keys(ZAEHLER).filter((k) => w.map((x) => String(x).trim()).includes(k));
    const liste = l.length ? l : ZAEHLER_STD;
    /* Option zaehler_reihenfolge: eigene Reihenfolge der Kacheln (ohne Angabe: Standard-Reihenfolge) */
    const r = Array.isArray(c.zaehler_reihenfolge) ? c.zaehler_reihenfolge.map((x) => String(x).trim()) : [];
    if (!r.length) return liste;
    return [...r.filter((k, i) => liste.includes(k) && r.indexOf(k) === i), ...liste.filter((k) => !r.includes(k))];
  };

  const GROUP_ORDER = ['delivery', 'pickup', 'shipped', 'ordered', 'problem', 'delivered', 'outgoing', 'cancelled'];

  /* Bestellungen (sensor.bestellungen der HasOS-Integration) */
  const ORDER_STATE = {
    ordered: { label: 'Bestellt', icon: 'mdi:receipt-text-outline', color: 'var(--pk-accent)' },
    shipped: { label: 'Unterwegs', icon: 'mdi:truck-fast-outline', color: 'var(--pk-shipped)' },
    partly: { label: 'Teilweise da', icon: 'mdi:package-variant', color: 'var(--pk-delivery)' },
    done: { label: 'Abgeschlossen', icon: 'mdi:check-circle-outline', color: 'var(--pk-delivered)' },
    cancelled: { label: 'Storniert', icon: 'mdi:cancel', color: '#8d8d8d' },
  };
  const ORDER_OPEN = ['ordered', 'shipped', 'partly'];
  const SHOP_COLORS = ['#5b9bd5', '#e8a33d', '#a77fd8', '#6dbf94', '#d6735a', '#4fb3bf', '#c98bb9'];

  const fmtMoney = (v, cur) => {
    const n = Number(v);
    if (v == null || v === '' || isNaN(n)) return '';
    try { return n.toLocaleString('de-DE', { style: 'currency', currency: cur || 'EUR' }); } catch (e) { return `${n.toFixed(2)} ${cur || ''}`.trim(); }
  };

  function readOrder(o) {
    const st = ORDER_STATE[o.state] ? o.state : 'ordered';
    const parcels = Array.isArray(o.parcels) ? o.parcels : [];
    const items = Array.isArray(o.items) ? o.items : [];
    return {
      id: String(o.id || ''),
      shop: String(o.shop || ''),
      shopName: String(o.shop_name || o.shop || 'Shop'),
      number: String(o.number || ''),
      orderedAt: parseTime(o.ordered_at),
      closedAt: parseTime(o.closed_at),
      state: st,
      open: ORDER_OPEN.includes(st),
      doneManual: !!o.done_manual,
      items,
      itemsHidden: !!o.items_hidden,
      gift: !!o.gift,
      total: o.total,
      currency: o.currency || 'EUR',
      parcels,
    };
  }

  /* Abzeichen eines Shops: bekannte Shops wie die Paketdienste, sonst Anfangsbuchstabe */
  const shopBadge = (o, cls = '') => {
    if (CARRIERS[o.shop]) return badge(o.shop, cls);
    const name = o.shopName.replace(/^www\./, '');
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const col = SHOP_COLORS[h % SHOP_COLORS.length];
    return `<div class="badge ${cls}" style="background:color-mix(in srgb, ${col} 26%, #1f1f21);color:${col}">${esc((name[0] || '?').toUpperCase())}</div>`;
  };

  const itemsText = (o) => {
    if (!o.items.length) return o.itemsHidden ? 'Artikel ausgeblendet' : 'Artikel unbekannt';
    const n = o.items.reduce((a, i) => a + (Number(i.quantity) || 1), 0);
    if (o.itemsHidden) return o.gift ? `Geschenk · ${n} Artikel` : `${n} Artikel`;
    const first = o.items[0];
    const q = Number(first.quantity) > 1 ? `${first.quantity}× ` : '';
    return `${q}${first.title || 'Artikel'}${o.items.length > 1 ? ` (+${o.items.length - 1})` : ''}`;
  };

  /* Paketdienste: Abzeichen-Farben */
  const CARRIERS = {
    dhl: { bg: '#ffcc00', fg: '#d40511', txt: 'DHL', name: 'DHL' },
    dpd: { bg: '#dc0032', fg: '#fff', txt: 'DPD', name: 'DPD' },
    gls: { bg: '#061ab1', fg: '#ffd100', txt: 'GLS', name: 'GLS' },
    hermes: { bg: '#0091cd', fg: '#fff', txt: 'H', name: 'Hermes' },
    ups: { bg: '#351c15', fg: '#ffb500', txt: 'UPS', name: 'UPS' },
    amazon: { bg: '#232f3e', fg: '#ff9900', txt: 'a', name: 'Amazon' },
    ebay: { bg: '#f5f5f5', fg: '#e53238', txt: 'eb', name: 'eBay' },
    aliexpress: { bg: '#e43225', fg: '#fff', txt: 'AE', name: 'AliExpress' },
    eventim: { bg: '#002b55', fg: '#ffd500', txt: 'EV', name: 'Eventim' },
    other: { bg: 'rgba(255,255,255,0.14)', fg: '#d6d6d6', icon: 'mdi:package-variant', name: 'Sonstige' },
  };
  const carrierInfo = (k) => CARRIERS[(k || '').toLowerCase()] || CARRIERS.other;

  const badge = (key, cls = '') => {
    const c = carrierInfo(key);
    const inner = c.icon ? `<ha-icon icon="${c.icon}"></ha-icon>` : esc(c.txt);
    return `<div class="badge ${cls} ${c.txt && c.txt.length >= 3 ? 'long' : ''}" style="background:${c.bg};color:${c.fg}">${inner}</div>`;
  };

  /* ---------- Datum & Zeit ---------- */
  const DAYS = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const DAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  /* "YYYY-MM-DD" als lokales Datum, sonst Date.parse */
  const parseDay = (s) => {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(s);
    return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  const parseTime = (s) => {
    if (!s) return null;
    const d = new Date(s);
    return isNaN(d) ? null : d;
  };
  const startOfToday = () => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  const dayDiff = (d) => (d ? Math.round((d - startOfToday()) / 86400e3) : null);

  const fmtDayShort = (d) => `${DAYS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`;
  const fmtDay = (d) => {
    if (!d) return '';
    const diff = dayDiff(d);
    if (diff === 0) return 'Heute';
    if (diff === 1) return 'Morgen';
    if (diff === 2) return 'Übermorgen';
    if (diff === -1) return 'Gestern';
    return fmtDayShort(d);
  };
  const fmtClock = (d) => (d ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '');
  const fmtWindow = (from, to) => {
    const f = parseTime(from), t = parseTime(to);
    if (f && t) return `${fmtClock(f)}–${fmtClock(t)} Uhr`;
    if (f) return `ab ${fmtClock(f)} Uhr`;
    if (t) return `bis ${fmtClock(t)} Uhr`;
    return '';
  };
  const fmtStamp = (s) => {
    const d = parseTime(s);
    if (!d) return '';
    return `${fmtDay(new Date(d.getFullYear(), d.getMonth(), d.getDate()))}, ${fmtClock(d)}`;
  };
  const ago = (s) => {
    const d = parseTime(s);
    if (!d) return '–';
    const sec = (Date.now() - d.getTime()) / 1000;
    if (sec < 60) return 'gerade eben';
    const m = Math.floor(sec / 60);
    if (m < 60) return `vor ${m} Min.`;
    const h = Math.floor(m / 60);
    if (h < 48) return `vor ${h} Std.`;
    return `vor ${Math.floor(h / 24)} Tagen`;
  };

  /* ---------- Paket aus Sensor lesen ---------- */
  function readParcel(id, st) {
    const a = st.attributes || {};
    const status = STATUS[st.state] ? st.state : 'unknown';
    const s = STATUS[status];
    const eta = parseDay(a.eta_date);
    const etaLast = parseDay(a.eta_latest);
    let group = s.group;
    // Beim Shop nur bestellt: noch nicht versendet
    const ordered = status === 'pre_transit' && ['amazon', 'ebay', 'aliexpress', 'eventim'].includes(a.carrier);
    if (ordered) group = 'ordered';
    if (a.outgoing) group = 'outgoing';
    return {
      id,
      status,
      group,
      label: ordered ? 'Bestellt' : s.label,
      icon: ordered ? 'mdi:receipt-text-outline' : s.icon,
      carrier: a.carrier || 'other',
      carrierName: a.carrier_name || carrierInfo(a.carrier).name,
      viaCarrier: a.tracking_carrier && a.tracking_carrier !== a.carrier ? a.tracking_carrier : null,
      number: a.number || '',
      trackingRef: a.tracking_ref || '',
      name: a.name || a.number || st.attributes.friendly_name || id,
      more: Number(a.more_items) || 0,
      gift: !!a.gift,
      outgoing: !!a.outgoing,
      eta,
      etaLast: etaLast && eta && etaLast.getTime() !== eta.getTime() ? etaLast : null,
      etaFrom: a.eta_from,
      etaTo: a.eta_to,
      stopsAway: Number(a.stops_away) > 0 ? Number(a.stops_away) : 0,
      stopsMin: !!a.stops_min,
      daysUntil: a.days_until ?? (eta ? dayDiff(eta) : null),
      location: a.location || '',
      pickupPoint: a.pickup_point || '',
      pickupUntil: parseDay(a.pickup_until),
      statusText: a.status_text || '',
      lastUpdate: a.last_update,
      stale: !!a.stale,
      progress: Number(a.progress) || 0,
      deliveredAt: a.delivered_at,
      manualDelivered: !!a.manual_delivered,
      assumedDelivered: !!a.assumed_delivered,
      events: Array.isArray(a.events) ? a.events : [],
      trackingUrl: a.tracking_url || '',
      customsAmount: a.customs_amount,
      customsCurrency: a.customs_currency || 'EUR',
      customsCash: !!a.customs_cash,
      hasCode: !!a.has_delivery_code,
      owner: a.owner || '',
    };
  }

  /* Liefertext: "Heute · 10:00–12:00 Uhr", "Fr. 19.12. – Mo. 22.12." */
  function etaText(p) {
    if (p.group === 'delivered') {
      return p.deliveredAt ? `Zugestellt ${fmtStamp(p.deliveredAt)}` : p.assumedDelivered ? 'Abgeschlossen (ohne Zustellbestätigung)' : 'Zugestellt';
    }
    if (p.group === 'pickup') {
      return p.pickupUntil ? `Abholbar bis ${fmtDay(p.pickupUntil)}` : 'Liegt zur Abholung bereit';
    }
    if (p.status === 'out_for_delivery' && !p.eta) {
      const w = fmtWindow(p.etaFrom, p.etaTo);
      return w ? `Heute · ${w}` : 'Heute';
    }
    if (!p.eta) return p.status === 'pre_transit' ? 'Liefertag noch offen' : 'Kein Liefertag bekannt';
    let t = p.etaLast ? `${fmtDay(p.eta)} – ${fmtDay(p.etaLast)}` : fmtDay(p.eta);
    const w = fmtWindow(p.etaFrom, p.etaTo);
    if (w) t += ` · ${w}`;
    return t;
  }

  /* ---------- Styles ---------- */
  const TILE_CSS = `
    :host { display:block; height:100%; }
    ha-card.tile {
      --s:1;
      position:relative; height:100%; min-height:150px; box-sizing:border-box;
      padding:calc(var(--s) * 14px); border-radius:22px; cursor:pointer; overflow:hidden;
      background:var(--pk-bg, var(--ha-card-background, var(--card-background-color, #1c1c1e)));
      border:1px solid rgba(255,255,255,0.06);
      display:flex; flex-direction:column; justify-content:space-between; gap:calc(var(--s) * 10px);
      color:#fff; -webkit-tap-highlight-color:transparent; transition:transform .12s ease, border-color .3s;
    }
    ha-card.tile::before {
      content:""; position:absolute; inset:0; pointer-events:none;
      background:var(--pk-glow, none); transition:background .4s;
    }
    ha-card.tile:active { transform:scale(.985); }
    ha-card.tile > * { position:relative; }
    .top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
    .icon {
      width:calc(var(--s) * 44px); height:calc(var(--s) * 44px); border-radius:50%; flex:0 0 auto;
      display:flex; align-items:center; justify-content:center;
      background:rgba(255,255,255,0.12); color:#bdbdbd; transition:all .25s;
    }
    .icon.on { background:var(--pk-accent); color:#2b2b2b; }
    .icon ha-icon { --mdc-icon-size:calc(var(--s) * 24px); }
    .stale { display:flex; align-items:center; gap:4px; font-size:calc(var(--s) * 12px); font-weight:600; color:#e0a63a; }
    .stale ha-icon { --mdc-icon-size:calc(var(--s) * 15px); }
    .stale[hidden] { display:none; }

    .counts { display:grid; grid-template-columns:1fr 1fr; gap:calc(var(--s) * 8px); }
    .counts.c3 .ci { display:none; }
    .counts.c3 .cnt { padding:calc(var(--s) * 9px) calc(var(--s) * 11px); }
    .cnt {
      border-radius:calc(var(--s) * 16px); padding:calc(var(--s) * 9px) calc(var(--s) * 10px);
      background:var(--pk-blockbg, rgba(255,255,255,0.06)); border:1.5px solid rgba(255,255,255,0.05);
      display:flex; align-items:center; gap:calc(var(--s) * 9px); min-width:0; transition:all .25s;
    }
    .cnt:hover { border-color:rgba(255,255,255,0.16); }
    .cnt .ci {
      width:calc(var(--s) * 34px); height:calc(var(--s) * 34px); border-radius:50%; flex:0 0 auto;
      display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.08); color:#8d8d8d;
    }
    .cnt .ci ha-icon { --mdc-icon-size:calc(var(--s) * 19px); }
    .cnt .cv { min-width:0; }
    .cnt .n { font-size:calc(var(--s) * 24px); font-weight:800; line-height:1; color:#8d8d8d; }
    .cnt .l { font-size:calc(var(--s) * 11.5px); color:#9a9a9a; margin-top:calc(var(--s) * 3px); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .cnt.act { background:color-mix(in srgb, var(--c) 14%, var(--pk-blockbg, transparent)); border-color:var(--c); box-shadow:0 0 10px color-mix(in srgb, var(--c) 28%, transparent); }
    .cnt.act .ci { background:color-mix(in srgb, var(--c) 24%, transparent); color:var(--c); }
    .cnt.act .n { color:#fff; }
    .cnt.act .l { color:#d6d6d6; }
    .cnt .stp { font-size:calc(var(--s) * 10.5px); font-weight:700; color:var(--c); margin-top:calc(var(--s) * 2px); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

    .bottom { display:flex; justify-content:space-between; align-items:flex-end; gap:10px; min-width:0; }
    .bottom > div { min-width:0; }
    .name { font-size:calc(var(--s) * 17px); font-weight:700; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sub { font-size:calc(var(--s) * 13px); margin-top:calc(var(--s) * 3px); color:#9a9a9a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sub.on { color:var(--pk-delivery); }
    .sub.sh { color:var(--pk-shipped); }
    .sub[hidden] { display:none; }
    .empty { font-size:13px; color:#9a9a9a; }
    .bl-hell .cnt .n, .bl-hell .cnt.act .n { color:#1e1e1e; }
    .bl-hell .cnt .l, .bl-hell .cnt.act .l { color:#4a4a4a; }
    .bl-hell .cnt .ci { background:rgba(0,0,0,0.08); color:#555; }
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
      position:relative; width:min(820px,96vw); max-height:92vh; overflow:auto;
      background:#2a2a2c; border-radius:26px; padding:22px;
      border:1px solid rgba(255,255,255,0.07); box-shadow:0 20px 60px rgba(0,0,0,0.5);
      animation:pop .2s ease;
    }
    .dlg::before { content:""; position:absolute; inset:0; pointer-events:none; border-radius:inherit; background:var(--pk-glow,none); }
    .dlg > * { position:relative; }
    .head { display:flex; align-items:center; gap:14px; margin-bottom:16px; }
    .h-ic { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex:0 0 auto;
      background:rgba(255,255,255,0.12); color:#bdbdbd; }
    .h-ic.on { background:var(--pk-accent); color:#2b2b2b; }
    .h-txt { flex:1; min-width:0; }
    .h-name { font-size:20px; font-weight:700; }
    .h-sub { font-size:13px; color:#9a9a9a; margin-top:2px; }
    .h-sub b { color:#e6e6e6; font-weight:600; }
    .hbtn {
      height:40px; border-radius:20px; border:none; cursor:pointer; padding:0 14px; flex:0 0 auto;
      display:flex; align-items:center; gap:6px; font-size:13px; font-weight:600;
      background:rgba(255,255,255,0.1); color:#e0e0e0; font-family:inherit;
    }
    .hbtn:hover { background:rgba(255,255,255,0.16); }
    .hbtn.close { width:40px; padding:0; justify-content:center; }
    .hbtn ha-icon { --mdc-icon-size:20px; }
    .hbtn.spin ha-icon { animation:spin 1s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }

    .views { display:flex; gap:8px; margin-bottom:10px; }
    .views[hidden] { display:none; }
    .vb { flex:1; height:44px; border-radius:15px; cursor:pointer; font-family:inherit; font-size:14px; font-weight:700;
      display:flex; align-items:center; justify-content:center; gap:8px; color:#d6d6d6;
      background:var(--pk-blockbg, rgba(255,255,255,0.05)); border:1.5px solid rgba(255,255,255,0.06); transition:all .15s; }
    .vb ha-icon { --mdc-icon-size:19px; }
    .vb i { font-style:normal; min-width:22px; height:22px; border-radius:11px; padding:0 7px; font-size:12px;
      display:inline-flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.12); }
    .vb:hover { border-color:rgba(255,255,255,0.16); }
    .vb.act { border-color:var(--pk-akzent,#efeae2); color:#fff; background:color-mix(in srgb, var(--pk-akzent,#efeae2) 12%, var(--pk-blockbg, transparent)); }
    .vb.act i { background:var(--pk-akzent,#efeae2); color:var(--pk-akzent-text,#222); }
    .oprog { display:grid; grid-template-columns:repeat(var(--n,1),1fr); gap:3px; margin-top:8px; max-width:260px; }
    .oprog i { height:4px; border-radius:2px; background:rgba(255,255,255,0.1); }
    .oprog i.on { background:var(--pk-delivered); }
    .oprog.big { max-width:none; margin-top:14px; gap:4px; }
    .oprog.big i { height:6px; border-radius:3px; }
    .ois { padding-bottom:8px; }
    .oi { display:flex; gap:10px; align-items:baseline; padding:6px 0; font-size:14px; border-bottom:1px solid rgba(255,255,255,0.05); }
    .oi:last-child { border-bottom:none; }
    .oi b { flex:0 0 auto; color:var(--c); min-width:26px; }
    .oi span { flex:1; min-width:0; line-height:1.35; }
    .oi em { flex:0 0 auto; font-style:normal; color:#9a9a9a; font-size:13px; }
    .ops { display:flex; flex-direction:column; gap:8px; padding-bottom:8px; }
    .op, .pi { display:flex; align-items:center; gap:10px; padding:10px; border-radius:16px; cursor:pointer;
      background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.05); }
    .op:hover, .pi:hover { border-color:rgba(255,255,255,0.16); }
    .op.off { cursor:default; opacity:.7; }
    .op .badge, .pi .badge { width:36px; height:36px; font-size:15px; border-radius:11px; }
    .op .badge.long, .pi .badge.long { font-size:11px; }
    .op .pk-name, .pi .pk-name { font-size:14px; }
    .op-x { width:34px; height:34px; border-radius:50%; border:none; cursor:pointer; flex:0 0 auto;
      background:rgba(255,255,255,0.08); color:#bdbdbd; display:flex; align-items:center; justify-content:center; }
    .op-x:hover { background:rgba(214,84,84,0.25); color:#fff; }
    .op-x ha-icon { --mdc-icon-size:17px; }
    .cf.pick { width:min(460px,94vw); text-align:left; }
    .cf.pick .cf-t, .cf.pick .cf-s { text-align:center; }
    .cf.pick .cf-s { margin-bottom:14px; }
    .pis { display:flex; flex-direction:column; gap:8px; max-height:52vh; overflow:auto; margin-bottom:16px; }
    .or .pk-meta { white-space:normal; }
    .cf-ic.rm { background:rgba(214,84,84,0.2); color:#e57373; }
    .cf-yes.rm { background:#d65454; color:#fff; }
    .it .v u { text-decoration:underline; color:var(--pk-akzent,#efeae2); }

    .flt { display:flex; gap:6px; background:#1d1d1f; border-radius:16px; padding:5px; margin-bottom:16px; overflow-x:auto; scrollbar-width:none; }
    .flt::-webkit-scrollbar { display:none; }
    .fb { flex:1 0 auto; height:38px; border:none; border-radius:12px; cursor:pointer; font-size:13px; font-weight:700; padding:0 12px;
      font-family:inherit; background:none; color:#e6e6e6; transition:all .15s; display:flex; align-items:center; justify-content:center; gap:6px; white-space:nowrap; }
    .fb:hover { background:rgba(255,255,255,0.06); }
    .fb.act { background:var(--pk-akzent,#efeae2); color:var(--pk-akzent-text,#222); }
    .fb i { font-style:normal; min-width:20px; height:20px; border-radius:10px; padding:0 6px; font-size:11.5px;
      display:inline-flex; align-items:center; justify-content:center; background:rgba(255,255,255,0.12); }
    .fb.act i { background:rgba(0,0,0,0.12); }

    .sec { margin-bottom:18px; }
    .sec:last-child { margin-bottom:0; }
    .sec-h { display:flex; align-items:center; gap:8px; font-size:13px; font-weight:700; color:#bdbdbd; margin:0 4px 8px;
      text-transform:uppercase; letter-spacing:.5px; }
    .sec-h ha-icon { --mdc-icon-size:17px; color:var(--c,#bdbdbd); }
    .sec-h span { margin-left:auto; font-weight:600; color:#8a8a8e; text-transform:none; letter-spacing:0; }
    .day { font-size:12px; font-weight:700; color:#8a8a8e; margin:10px 4px 6px; }
    .list { display:flex; flex-direction:column; gap:8px; }

    .pk { display:flex; align-items:center; gap:12px; padding:12px; border-radius:18px; cursor:pointer;
      background:var(--pk-blockbg, rgba(255,255,255,0.05)); border:1px solid rgba(255,255,255,0.05); transition:border-color .15s, background .15s; }
    .pk:hover { border-color:rgba(255,255,255,0.16); background:var(--pk-blockbg, rgba(255,255,255,0.07)); }
    .pk.g-delivery { border-color:color-mix(in srgb, var(--pk-delivery) 45%, transparent); background:color-mix(in srgb, var(--pk-delivery) 8%, var(--pk-blockbg, rgba(255,255,255,0.04))); }
    .pk.g-pickup { border-color:color-mix(in srgb, var(--pk-pickup) 40%, transparent); }
    .pk.g-problem { border-color:color-mix(in srgb, var(--pk-problem) 45%, transparent); }
    .pk.g-delivered, .pk.g-cancelled { opacity:.72; }
    .badge { width:42px; height:42px; border-radius:13px; flex:0 0 auto; display:flex; align-items:center; justify-content:center;
      font-weight:900; font-size:18px; letter-spacing:-.5px; font-family:Arial, sans-serif; box-shadow:inset 0 0 0 1px rgba(255,255,255,0.08); }
    .badge.long { font-size:13px; }
    .badge ha-icon { --mdc-icon-size:22px; }
    .badge.big { width:52px; height:52px; border-radius:16px; font-size:22px; }
    .badge.big.long { font-size:16px; }
    .pk-txt { flex:1; min-width:0; }
    .pk-name { font-size:15px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pk-name small { color:#9a9a9a; font-weight:600; font-size:12.5px; margin-left:4px; }
    .pk-name ha-icon { --mdc-icon-size:15px; color:#e0a63a; vertical-align:-2px; margin-right:3px; }
    .pk-eta { font-size:13px; color:#d6d6d6; margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .pk-eta b { color:#fff; }
    .pk-meta { font-size:12px; color:#8d8d8d; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .prog { display:grid; grid-template-columns:repeat(5,1fr); gap:3px; margin-top:8px; max-width:260px; }
    .prog i { height:4px; border-radius:2px; background:rgba(255,255,255,0.1); }
    .prog i.on { background:var(--c); }
    .pill { flex:0 0 auto; display:flex; align-items:center; gap:5px; height:28px; padding:0 10px; border-radius:14px; font-size:12px; font-weight:700;
      background:color-mix(in srgb, var(--c) 18%, transparent); color:var(--c); white-space:nowrap; }
    .pill ha-icon { --mdc-icon-size:15px; }
    .chev { color:#6d6d70; --mdc-icon-size:20px; flex:0 0 auto; }
    .none { text-align:center; color:#8d8d8d; font-size:14px; padding:34px 10px; }
    .none ha-icon { --mdc-icon-size:42px; color:#5f5f62; display:block; margin:0 auto 10px; }
    .foot { margin-top:16px; text-align:center; font-size:12px; color:#7d7d80; }
    .foot button { background:none; border:none; color:#9a9a9a; font:inherit; text-decoration:underline; cursor:pointer; }

    /* Paket-Pop-up */
    .dt-back { position:fixed; inset:0; z-index:10000; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff; }
    .dt { width:min(640px,96vw); max-height:92vh; overflow:auto; background:#2a2a2c; border-radius:28px; padding:22px;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 60px rgba(0,0,0,0.6); animation:pop .18s ease; }
    .dt-head { display:flex; align-items:center; gap:14px; margin-bottom:16px; }
    .dt-txt { flex:1; min-width:0; }
    .dt-name { font-size:19px; font-weight:700; line-height:1.25; }
    .dt-name small { color:#9a9a9a; font-weight:600; font-size:13px; }
    .dt-sub { font-size:13px; color:#9a9a9a; margin-top:3px; }
    .dt-close { width:40px; height:40px; border-radius:50%; border:none; cursor:pointer; flex:0 0 auto;
      background:rgba(255,255,255,0.1); color:#e0e0e0; display:flex; align-items:center; justify-content:center; }

    .hero { border-radius:22px; padding:16px; margin-bottom:12px; position:relative; overflow:hidden;
      background:var(--pk-blockbg, #232325); border:1px solid rgba(255,255,255,0.05); }
    .hero::before { content:""; position:absolute; inset:0; pointer-events:none;
      background:radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--c) 30%, transparent) 0%, transparent 70%); }
    .hero > * { position:relative; }
    .hero-top { display:flex; justify-content:space-between; align-items:center; gap:10px; }
    .hero-l { font-size:12.5px; color:#9a9a9a; }
    .hero-d { font-size:26px; font-weight:800; margin-top:4px; line-height:1.15; }
    .hero-w { font-size:14px; color:#d6d6d6; margin-top:3px; }
    .hero-w-row { display:flex; flex-wrap:wrap; align-items:center; gap:4px 10px; margin-top:3px; }
    .hero-w-row .hero-w { margin-top:0; }
    .stops { display:inline-flex; align-items:center; gap:5px; font-size:13px; font-weight:700; color:var(--c, #e8c98a);
      background:color-mix(in srgb, var(--c, #e8c98a) 16%, transparent); border-radius:999px; padding:3px 10px 3px 8px; }
    .stops ha-icon { --mdc-icon-size:16px; }
    .steps { display:grid; grid-template-columns:repeat(5,1fr); gap:4px; margin-top:16px; }
    .st { text-align:center; font-size:10.5px; color:#7d7d80; }
    .st i { display:block; height:6px; border-radius:3px; background:rgba(255,255,255,0.1); margin-bottom:6px; }
    .st.on { color:#d6d6d6; }
    .st.on i { background:var(--c); }
    .st.cur { color:#fff; font-weight:700; }
    .st.cur i { box-shadow:0 0 10px var(--c); }

    .info { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:8px; margin-bottom:12px; }
    .it { background:var(--pk-blockbg, #232325); border-radius:16px; padding:11px 12px; border:1px solid rgba(255,255,255,0.05); min-width:0; }
    .it.click { cursor:pointer; }
    .it.click:hover { border-color:rgba(255,255,255,0.16); }
    .it .k { font-size:11.5px; color:#8d8d8d; display:flex; align-items:center; gap:5px; }
    .it .k ha-icon { --mdc-icon-size:14px; }
    .it .v { font-size:14px; font-weight:600; margin-top:4px; word-break:break-word; }
    .it.warn { border-color:rgba(224,166,58,0.5); }
    .it.warn .v { color:#e0a63a; }

    .tl-box { background:var(--pk-blockbg, #232325); border-radius:20px; padding:14px 14px 6px; border:1px solid rgba(255,255,255,0.05); margin-bottom:12px; }
    .tl-h { font-size:13px; color:#bdbdbd; font-weight:700; margin-bottom:10px; display:flex; justify-content:space-between; }
    .tl-h span { font-weight:600; color:#8d8d8d; }
    .tl { position:relative; }
    .ev { position:relative; padding:0 0 12px 22px; }
    .ev::before { content:""; position:absolute; left:5px; top:6px; bottom:-6px; width:2px; background:rgba(255,255,255,0.08); }
    .ev:last-child::before { display:none; }
    .ev::after { content:""; position:absolute; left:1px; top:3px; width:10px; height:10px; border-radius:50%;
      background:#4a4a4d; border:2px solid var(--pk-blockbg, #232325); }
    .ev:first-child::after { background:var(--c); box-shadow:0 0 8px var(--c); }
    .ev .et { font-size:13.5px; color:#e6e6e6; line-height:1.35; }
    .ev:not(:first-child) .et { color:#bdbdbd; }
    .ev .es { font-size:11.5px; color:#8d8d8d; margin-top:2px; }
    .ev-more { display:block; width:100%; background:none; border:none; color:#9a9a9a; font:inherit; font-size:12.5px;
      text-decoration:underline; cursor:pointer; padding:2px 0 10px; }
    .tl-empty { color:#7d7d80; font-size:13px; padding:6px 0 12px; }

    .acts { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:8px; }
    .act { height:46px; white-space:nowrap; overflow:hidden; padding:0 12px; border-radius:23px; border:none; cursor:pointer; font-family:inherit; font-size:13.5px; font-weight:700;
      display:flex; align-items:center; justify-content:center; gap:7px; background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .act:hover { background:rgba(255,255,255,0.16); }
    .act ha-icon { --mdc-icon-size:19px; }
    .act.pri { background:var(--pk-akzent,#efeae2); color:var(--pk-akzent-text,#222); }
    .act.ok { background:color-mix(in srgb, var(--pk-delivered) 22%, transparent); color:var(--pk-delivered); }
    .act.spin ha-icon { animation:spin 1s linear infinite; }

    /* Rückfrage */
    .cf-back { position:fixed; inset:0; z-index:10001; background:rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center; padding:16px; animation:fade .15s ease;
      font-family:Roboto, "Noto Sans", "Segoe UI", sans-serif; color:#fff; }
    .cf { width:min(380px,92vw); background:#2f2f31; border-radius:24px; padding:24px 22px 20px; text-align:center;
      border:1px solid rgba(255,255,255,0.08); box-shadow:0 20px 50px rgba(0,0,0,0.55); animation:pop .18s ease; }
    .cf-ic { width:56px; height:56px; border-radius:50%; margin:0 auto 14px; display:flex; align-items:center; justify-content:center;
      background:color-mix(in srgb, var(--pk-delivered) 20%, transparent); color:var(--pk-delivered); }
    .cf-ic ha-icon { --mdc-icon-size:28px; }
    .cf-t { font-size:18px; font-weight:700; margin-bottom:6px; }
    .cf-s { font-size:13.5px; color:#a8a8a8; line-height:1.45; margin-bottom:20px; }
    .cf-s b { color:#e6e6e6; }
    .cf-b { display:flex; gap:10px; }
    .cf-b button { flex:1; height:44px; border-radius:22px; border:none; cursor:pointer; font-size:14px; font-weight:600; font-family:inherit; }
    .cf-no { background:rgba(255,255,255,0.1); color:#e6e6e6; }
    .cf-yes { background:var(--pk-delivered); color:#1e1e1e; }

    /* Helle Block-Farbe: dunkle Schrift in den Blöcken */
    .bl-hell .pk, .bl-hell .hero, .bl-hell .it, .bl-hell .tl-box, .bl-hell .vb { color:#1e1e1e; border-color:rgba(0,0,0,0.12); }
    .bl-hell .pk-eta, .bl-hell .hero-w, .bl-hell .ev .et, .bl-hell .ev:not(:first-child) .et, .bl-hell .tl-h { color:#2e2e2e; }
    .bl-hell .pk-eta b { color:#000; }
    .bl-hell .pk-name small, .bl-hell .pk-meta, .bl-hell .hero-l, .bl-hell .it .k, .bl-hell .ev .es, .bl-hell .tl-h span, .bl-hell .st { color:#5a5a5a; }
    .bl-hell .st.on, .bl-hell .st.cur { color:#1e1e1e; }
    .bl-hell .prog i, .bl-hell .st i, .bl-hell .ev::before { background:rgba(0,0,0,0.12); }

    @media (max-width:560px) {
      .backdrop, .dt-back { padding:8px; }
      .dlg, .dt { padding:16px; border-radius:22px; max-height:94vh; }
      .h-name { font-size:18px; }
      .hbtn.rf span { display:none; }
      .hbtn.rf { width:40px; padding:0; justify-content:center; }
      .pk { padding:10px; gap:10px; }
      .badge { width:38px; height:38px; font-size:16px; }
      .badge.long { font-size:12px; }
      .pill span { display:none; }
      .pill { padding:0 7px; }
      .hero-d { font-size:22px; }
    }
  `;

  /* ---------- Karte ---------- */
  class PaketKarte extends HTMLElement {
    static getConfigElement() {
      return document.createElement('paket-karte-editor');
    }

    static getStubConfig() {
      return { name: 'Pakete', icon: 'mdi:package-variant-closed' };
    }

    setConfig(config) {
      if (!config) throw new Error('Keine Konfiguration angegeben');
      this._config = hfNorm({
        name: 'Pakete',
        icon: 'mdi:package-variant-closed',
        entity_prefix: 'sensor.paket_',
        count_announced: true,
        show_next: true,
        show_delivered: true,
        show_outgoing: true,
        show_cancelled: false,
        hide_gifts: false,
        show_orders: true,
        show_done_orders: true,
        orders_entity: 'sensor.bestellungen',
        ...config,
      });
      this._sig = null;
      this._built = false;
      this._renderTile();
      if (this._popup) this._renderPopup();
    }

    set hass(h) {
      this._hass = h;
      if (!this._config) return;
      const sig = this._signature();
      if (sig !== this._sig) {
        this._sig = sig;
        this._renderTile();
        if (this._popup) {
          this._renderPopup();
          this._renderDetail();
          this._renderOrder();
          this._renderPick();
        }
      }
    }

    getCardSize() { return 3; }
    getGridOptions() { return { columns: 6, rows: 3, min_columns: 4, min_rows: 2 }; }

    connectedCallback() {
      if (!this._ro) this._ro = new ResizeObserver(() => this._layout());
      this._ro.observe(this);
      // Relative Tage ("Heute", "Morgen") nach Mitternacht aktualisieren
      this._tick = setInterval(() => {
        this._sig = null;
        if (this._hass) this.hass = this._hass;
      }, 60 * 1000);
    }

    disconnectedCallback() {
      clearInterval(this._tick);
      if (this._ro) this._ro.disconnect();
      this._closePopup();
    }

    /* ----- Daten ----- */
    _parcelIds() {
      const pre = this._config.entity_prefix || 'sensor.paket_';
      if (!this._hass) return [];
      return Object.keys(this._hass.states).filter((id) => {
        if (!id.startsWith(pre)) return false;
        const a = this._hass.states[id].attributes;
        return a && a.number != null && a.carrier != null;
      });
    }

    _signature() {
      const ids = this._parcelIds();
      this._ids = ids;
      return ids.map((id) => {
        const st = this._hass.states[id];
        return `${id}|${st.state}|${st.last_updated}`;
      }).join(';') + `|${startOfToday().getTime()}|${this._ordersSig()}`;
    }

    /* ----- Bestellungen ----- */
    _ordersOn() { return this._config.show_orders !== false; }

    _ordersSt() {
      if (!this._hass || !this._ordersOn()) return null;
      return this._hass.states[this._config.orders_entity || 'sensor.bestellungen'] || null;
    }

    _ordersSig() {
      const st = this._ordersSt();
      return st ? `${st.state}@${st.last_updated}` : '-';
    }

    _orders() {
      const st = this._ordersSt();
      const list = st && Array.isArray(st.attributes.orders) ? st.attributes.orders : [];
      const c = this._config;
      return list.map(readOrder).filter((o) => !(c.hide_gifts && o.gift));
    }

    /* Bestellung, zu der ein Paket gehört */
    _orderOf(number, orders) {
      return (orders || this._orders()).find((o) => o.parcels.some((p) => p.number === number)) || null;
    }

    _parcels() {
      if (!this._hass) return [];
      const c = this._config;
      return (this._ids || this._parcelIds())
        .map((id) => this._hass.states[id])
        .filter((st) => st && st.state !== 'unavailable')
        .map((st) => readParcel(st.entity_id, st))
        .filter((p) => !(c.hide_gifts && p.gift));
    }

    /* Option show_stops: nächstes Paket des Fahrers = kleinste Stopp-Zahl der Pakete „In Zustellung“ */
    _stopsText(delivery) {
      const l = delivery.filter((p) => p.stopsAway > 0).sort((a, b) => a.stopsAway - b.stopsAway);
      if (!l.length) return '';
      const p = l[0];
      if (p.stopsAway === 1) return 'Noch 1 Stopp';
      return p.stopsMin ? `Noch ${p.stopsAway}+ Stopps` : `Noch ${p.stopsAway} Stopps`;
    }

    _summary(list) {
      const all = list || this._parcels();
      const inc = all.filter((p) => !p.outgoing);
      const shipped = inc.filter((p) => p.group === 'shipped' && (this._config.count_announced !== false || p.status !== 'pre_transit'));
      const delivery = inc.filter((p) => p.group === 'delivery');
      const next = shipped
        .filter((p) => p.eta)
        .sort((a, b) => a.eta - b.eta)[0];
      const stale = all.some((p) => p.stale && p.group !== 'delivered');
      const grp = (g) => inc.filter((p) => p.group === g).length;
      const counts = {
        shipped: shipped.length,
        delivery: delivery.length,
        pickup: grp('pickup'),
        delivered: grp('delivered'),
        problem: grp('problem'),
      };
      const stopsText = this._stopsText(delivery);
      counts.unterwegs = counts.shipped + counts.delivery + counts.pickup;
      counts.bestellungen = this._orders().filter((o) => o.open).length;
      return { all, shipped, delivery, next, stale, counts, stopsText };
    }

    _col(key, fallback) { return toCssColor(this._config[key], fallback); }

    /* Statusfarbe für den Farbverlauf (HASOS-FARBEN, Modus „Nach Status“) */
    _statusFarbe(sum) {
      if (sum.delivery.length) return this._col('delivery_color', COLORS.delivery);
      if (sum.shipped.length) return this._col('shipped_color', COLORS.shipped);
      return null;
    }

    _glow(sum) {
      return hfGlow(this._config, { ...PK_FARBEN_OPT, status: this._statusFarbe(sum) });
    }

    /* Grund der Kachel ohne Verlauf (der liegt per ::before darüber) */
    _bg() {
      return hfKachel({ ...this._config, verlauf: false }).bg;
    }

    _vars(sum) {
      const v = {
        '--pk-accent': this._col('accent_color', COLORS.accent),
        '--pk-shipped': this._col('shipped_color', COLORS.shipped),
        '--pk-delivery': this._col('delivery_color', COLORS.delivery),
        '--pk-pickup': this._col('pickup_color', COLORS.pickup),
        '--pk-delivered': this._col('delivered_color', COLORS.delivered),
        '--pk-problem': this._col('problem_color', COLORS.problem),
        '--pk-glow': this._glow(sum),
      };
      const bg = this._bg();
      if (bg) v['--pk-bg'] = bg;
      const c = this._config;
      const bl = hfBlock(c);
      if (bl) v['--pk-blockbg'] = bl;
      const ak = hfAkzent(c);
      if (ak) { v['--pk-akzent'] = ak.farbe; v['--pk-akzent-text'] = ak.text; }
      return v;
    }

    _blockHell() {
      return hfBlockHell(this._config);
    }

    /* Variablen setzen und alte (nicht mehr gesetzte) entfernen */
    _applyVars(el, v) {
      ['--pk-bg', '--pk-blockbg', '--pk-akzent', '--pk-akzent-text'].forEach((k) => { if (!(k in v)) el.style.removeProperty(k); });
      Object.entries(v).forEach(([k, val]) => el.style.setProperty(k, val));
      el.classList.toggle('bl-hell', this._blockHell());
    }

    _groupColor(g) {
      return {
        delivery: 'var(--pk-delivery)',
        shipped: 'var(--pk-shipped)',
        ordered: 'var(--pk-accent)',
        pickup: 'var(--pk-pickup)',
        delivered: 'var(--pk-delivered)',
        problem: 'var(--pk-problem)',
        outgoing: 'var(--pk-shipped)',
        cancelled: '#8d8d8d',
      }[g] || '#8d8d8d';
    }

    /* ----- Kachel ----- */
    _buildTile() {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = `
        <style>${TILE_CSS}</style>
        <ha-card class="tile">
          <div class="top">
            <div class="icon"><ha-icon></ha-icon></div>
            <div class="stale" title="Letzte Abfrage fehlgeschlagen – älterer Stand"><ha-icon icon="mdi:cloud-alert"></ha-icon><span>Alter Stand</span></div>
          </div>
          <hd-mehr class="err problem" style="display:none" hidden></hd-mehr>
          <div class="counts">
          </div>
          <div class="bottom">
            <div>
              <div class="name"></div>
              <div class="sub"></div>
            </div>
          </div>
        </ha-card>`;
      const card = this.shadowRoot.querySelector('ha-card');
      card.addEventListener('click', (e) => {
        const cnt = e.composedPath().find((n) => n.classList && n.classList.contains('cnt'));
        this._openPopup(cnt ? cnt.dataset.g : 'all');
      });
      this._built = true;
      this._layout();
    }

    _renderTile() {
      if (!this._config) return;
      if (!this._built) this._buildTile();
      const r = this.shadowRoot;
      const c = this._config;
      const sum = this._summary();
      const card = r.querySelector('ha-card');
      this._applyVars(card, this._vars(sum));

      const ic = r.querySelector('.icon');
      ic.classList.toggle('on', sum.delivery.length + sum.shipped.length > 0);
      ic.querySelector('ha-icon').setAttribute('icon', c.icon || 'mdi:package-variant-closed');
      r.querySelector('.stale').hidden = !sum.stale;
      const kaputt = sum.counts.problem;
      hfAlarm(card, kaputt ? 'err' : '');
      const hinweis = r.querySelector('hd-mehr.problem');
      hinweis.textContent = kaputt ? `⚠ ${kaputt} ${kaputt === 1 ? 'Paket' : 'Pakete'} mit Problem` : '';
      hinweis.toggleAttribute('hidden', !kaputt);

      // Zähler (Option zaehler)
      const liste = zaehlerListe(c);
      const box = r.querySelector('.counts');
      const key = liste.join(',');
      if (box.dataset.k !== key) {
        box.dataset.k = key;
        const n = liste.length;
        box.style.gridTemplateColumns = `repeat(${n <= 3 ? n : n === 4 ? 2 : 3}, minmax(0, 1fr))`;
        box.classList.toggle('c3', n === 3 || n > 4);
        box.innerHTML = liste.map((k) => {
          const z = ZAEHLER[k];
          return `<div class="cnt" data-z="${k}" data-g="${z.filter}" style="--c:${z.color}">
              <div class="ci"><ha-icon icon="${z.icon}"></ha-icon></div>
              <div class="cv"><div class="n">0</div><div class="l">${z.label}</div>${k === 'delivery' ? '<div class="stp" hidden></div>' : ''}</div>
            </div>`;
        }).join('');
      }
      box.querySelectorAll('.cnt').forEach((el) => {
        const n = sum.counts[el.dataset.z] || 0;
        el.classList.toggle('act', n > 0);
        el.querySelector('.n').textContent = n;
        const stp = el.querySelector('.stp');
        if (stp) {
          const t = c.show_stops === true && n > 0 ? sum.stopsText : '';
          stp.textContent = t;
          stp.hidden = !t;
        }
      });

      r.querySelector('.name').textContent = c.name || 'Pakete';
      const sub = r.querySelector('.sub');
      sub.hidden = c.show_next === false;
      sub.classList.remove('on', 'sh');
      if (!this._hass) {
        sub.textContent = '';
      } else if (!this._ids || !this._ids.length) {
        sub.textContent = 'Keine Pakete gefunden';
      } else if (sum.delivery.length) {
        sub.textContent = sum.delivery.length === 1 ? 'Kommt heute' : `${sum.delivery.length} kommen heute`;
        sub.classList.add('on');
      } else if (sum.next) {
        const d = fmtDay(sum.next.eta);
        sub.textContent = `Nächstes: ${d}`;
        sub.classList.add('sh');
      } else if (sum.shipped.length) {
        sub.textContent = 'Liefertag noch offen';
      } else {
        sub.textContent = 'Nichts unterwegs';
      }
    }

    /* automatische Größenanpassung */
    _layout() {
      const card = this.shadowRoot && this.shadowRoot.querySelector('ha-card');
      if (!card) return;
      const w = this.clientWidth, h = this.clientHeight;
      if (!w) return;
      let s = w / 300;
      if (h > 60) s = Math.min(s, h / 200);
      s = Math.round(clamp(s, 0.72, 1.45) * 100) / 100;
      if (s !== this._s) {
        this._s = s;
        card.style.setProperty('--s', s);
      }
    }

    /* ----- Pop-up ----- */
    _openPopup(filter = 'all') {
      if (filter === 'orders' && this._ordersOn()) {
        this._view = 'orders';
        this._filter = 'all';
      } else {
        this._view = 'parcels';
        this._filter = filter === 'orders' ? 'all' : filter;
      }
      if (this._popup) { this._renderPopup(); return; }
      const host = document.createElement('div');
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `
        <style>${POPUP_CSS}</style>
        <div class="backdrop">
          <div class="dlg">
            <div class="head"></div>
            <div class="views"></div>
            <div class="flt"></div>
            <div class="body"></div>
            <div class="foot"></div>
          </div>
        </div>
        <div class="od-layer"></div>
        <div class="dt-layer"></div>
        <div class="cf-layer"></div>`;
      document.body.appendChild(host);
      this._popup = { host, root };

      root.addEventListener('click', (e) => this._popupClick(e));
      this._onKey = (e) => {
        if (e.key !== 'Escape') return;
        if (this._pending || this._pick || this._askRemove) this._closeConfirm();
        else if (this._detail) this._closeDetail();
        else if (this._order) this._closeOrder();
        else this._closePopup();
      };
      document.addEventListener('keydown', this._onKey);
      this._renderPopup();
    }

    _closePopup() {
      if (!this._popup) return;
      document.removeEventListener('keydown', this._onKey);
      this._popup.host.remove();
      this._popup = null;
      this._pending = null;
      this._detail = null;
      this._order = null;
      this._pick = null;
      this._askRemove = null;
    }

    _popupClick(e) {
      const path = e.composedPath();
      const target = path[0];
      const find = (cls) => path.find((n) => n.classList && n.classList.contains(cls));
      const isBg = (cls) => target.classList && target.classList.contains(cls);

      // Auswahl (Paket zuweisen / Bestellung wählen)
      const pi = find('pi');
      if (pi && this._pick) {
        const pick = this._pick;
        this._closeConfirm();
        if (pick.mode === 'parcel') this._service('order_link_parcel', { order_id: pick.order, number: pi.dataset.v }, 'Paket zugewiesen');
        else this._service('order_link_parcel', { order_id: pi.dataset.v, number: pick.number }, 'Bestellung zugewiesen');
        return;
      }
      // Rückfrage
      if (find('cf-yes')) {
        const num = this._pending;
        const rm = this._askRemove;
        this._closeConfirm();
        if (rm) {
          this._closeOrder();
          this._service('order_remove', { order_id: rm }, 'Bestellung entfernt');
        } else if (num) this._service('mark_delivered', { number: num }, 'Als erhalten markiert');
        return;
      }
      if (find('cf-no') || isBg('cf-back')) { this._closeConfirm(); return; }
      if (find('cf')) return;

      // Bestell-Pop-up
      if (find('od-back')) {
        if (find('od-close') || isBg('od-back')) { this._closeOrder(); return; }
        const oa = find('oa');
        if (oa) { this._orderAction(oa.dataset.a); return; }
        const opx = find('op-x');
        if (opx && this._order) { this._service('order_unlink_parcel', { order_id: this._order, number: opx.dataset.n }, 'Paket aus der Bestellung genommen'); return; }
        const op = find('op');
        if (op && op.dataset.id) { this._openDetail(op.dataset.id); return; }
        const oit = find('it');
        if (oit && oit.dataset.copy) this._copy(oit.dataset.copy);
        return;
      }

      // Paket-Pop-up
      if (find('dt-close') || isBg('dt-back')) { this._closeDetail(); return; }
      const act = find('act');
      if (act) { this._detailAction(act.dataset.a); return; }
      if (find('ev-more')) { this._detail.all = true; this._renderDetail(); return; }
      const it = find('it');
      if (it && it.dataset.copy) { this._copy(it.dataset.copy); return; }
      if (it && it.dataset.order && find('dt')) { this._closeDetail(); this._openOrder(it.dataset.order); return; }
      if (it && it.dataset.pickorder && find('dt')) { this._openPick({ mode: 'order', number: it.dataset.pickorder }); return; }
      if (find('dt')) return;

      // Haupt-Pop-up
      if (find('close')) { this._closePopup(); return; }
      if (find('rf')) { this._refresh(); return; }
      const vb = find('vb');
      if (vb) { this._view = vb.dataset.v; this._filter = 'all'; this._renderPopup(); return; }
      const fb = find('fb');
      if (fb) { this._filter = fb.dataset.f; this._renderPopup(); return; }
      const orow = find('or');
      if (orow) { this._openOrder(orow.dataset.o); return; }
      const pk = find('pk');
      if (pk) { this._openDetail(pk.dataset.id); return; }
      if (find('rescan')) {
        this._service('rescan_mail', { days: 7 }, 'Postfach wird neu eingelesen (letzte 7 Tage)');
        return;
      }
      if (find('ha-link')) {
        const id = this._view === 'orders' ? (this._config.orders_entity || 'sensor.bestellungen') : 'sensor.pakete_unterwegs';
        this._closePopup();
        fire(this, 'hass-more-info', { entityId: id });
        return;
      }
      if (isBg('backdrop')) this._closePopup();
    }

    /* Domain der Integration (hasos; ältere Installationen: hasos_pakete, parcel_tracker) */
    _domain() {
      const sv = (this._hass && this._hass.services) || {};
      return ['hasos', 'hasos_pakete', 'parcel_tracker'].find((d) => sv[d]) || 'hasos';
    }

    _service(service, data, okMsg) {
      if (!this._hass) return Promise.resolve();
      return this._hass
        .callService(this._domain(), service, data)
        .then(() => { if (okMsg) fire(this, 'hass-notification', { message: okMsg }); })
        .catch((err) => fire(this, 'hass-notification', { message: `Fehler: ${err && err.message ? err.message : err}` }));
    }

    _refresh(number) {
      if (this._busy) return;
      this._busy = number || 'all';
      this._renderPopup();
      this._renderDetail();
      this._service('refresh', number ? { number } : {}).finally(() => {
        setTimeout(() => {
          this._busy = null;
          this._renderPopup();
          this._renderDetail();
        }, 1200);
      });
    }

    _copy(text) {
      const done = () => fire(this, 'hass-notification', { message: `Kopiert: ${text}` });
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => this._copyFallback(text, done));
      } else this._copyFallback(text, done);
    }

    _copyFallback(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* egal */ }
      ta.remove();
    }

    _visible(all) {
      const c = this._config;
      return all.filter((p) => {
        if (p.group === 'delivered' && c.show_delivered === false) return false;
        if (p.group === 'outgoing' && c.show_outgoing === false) return false;
        if (p.group === 'cancelled' && !c.show_cancelled) return false;
        return true;
      });
    }

    _renderPopup() {
      if (!this._popup || !this._hass) return;
      const c = this._config;
      const r = this._popup.root;
      const all = this._parcels();
      const sum = this._summary(all);
      const vis = this._visible(all);
      const dlg = r.querySelector('.dlg');
      const vars = this._vars(sum);
      [dlg, r.querySelector('.od-layer'), r.querySelector('.dt-layer'), r.querySelector('.cf-layer')].forEach((el) => this._applyVars(el, vars));
      const pop = hfPopup(c);
      dlg.style.background = pop.farbe || pop.bild || '';

      const liste = zaehlerListe(c);
      const parts = liste.map((k) => `<b>${sum.counts[k] || 0}</b> ${ZAEHLER[k].sub}`);
      if (!liste.includes('pickup') && !liste.includes('unterwegs') && sum.counts.pickup) parts.push(`<b>${sum.counts.pickup}</b> abholbereit`);

      r.querySelector('.head').innerHTML = `
        <div class="h-ic ${sum.shipped.length + sum.delivery.length ? 'on' : ''}"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>
        <div class="h-txt">
          <div class="h-name">${esc(c.name || 'Pakete')}</div>
          <div class="h-sub">${parts.join(' · ')}</div>
        </div>
        <button class="hbtn rf ${this._busy === 'all' ? 'spin' : ''}" title="Alle Pakete und das Postfach jetzt abfragen"><ha-icon icon="mdi:refresh"></ha-icon><span>Aktualisieren</span></button>
        <button class="hbtn close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>`;

      // Tabs Pakete / Bestellungen
      const ordersOn = this._ordersOn() && !!this._ordersSt();
      if (!ordersOn) this._view = 'parcels';
      const orders = ordersOn ? this._orders() : [];
      const views = r.querySelector('.views');
      views.hidden = !ordersOn;
      views.innerHTML = ordersOn
        ? [['parcels', 'Pakete', 'mdi:package-variant-closed', vis.filter((p) => !['delivered', 'cancelled'].includes(p.group)).length],
          ['orders', 'Bestellungen', 'mdi:shopping-outline', orders.filter((o) => o.open).length]]
          .map(([v, l, ic, n]) => `<button class="vb ${this._view === v ? 'act' : ''}" data-v="${v}"><ha-icon icon="${ic}"></ha-icon>${l}<i>${n}</i></button>`).join('')
        : '';
      if (this._view === 'orders') {
        this._renderOrders(r, orders);
        this._renderOrder();
        this._renderPick();
        return;
      }

      // Filter
      const count = (g) => vis.filter((p) => p.group === g).length;
      const filters = [
        { f: 'all', label: 'Alle', n: vis.length },
        { f: 'delivery', label: 'In Zustellung', n: count('delivery') },
        { f: 'shipped', label: 'Versendet', n: count('shipped') },
        { f: 'ordered', label: 'Bestellt', n: count('ordered'), hide: true },
        { f: 'pickup', label: 'Abholbereit', n: count('pickup'), hide: true },
        { f: 'problem', label: 'Problem', n: count('problem'), hide: true },
        { f: 'delivered', label: 'Zugestellt', n: count('delivered'), hide: true },
        { f: 'outgoing', label: 'Verschickt', n: count('outgoing'), hide: true },
      ].filter((x) => !x.hide || x.n > 0 || this._filter === x.f);
      if (!filters.some((x) => x.f === this._filter)) this._filter = 'all';
      r.querySelector('.flt').innerHTML = filters
        .map((x) => `<button class="fb ${x.f === this._filter ? 'act' : ''}" data-f="${x.f}">${x.label}<i>${x.n}</i></button>`)
        .join('');

      // Liste
      const groups = this._filter === 'all' ? GROUP_ORDER : [this._filter];
      let html = '';
      groups.forEach((g) => {
        let list = vis.filter((p) => p.group === g);
        if (!list.length) return;
        list = this._sort(g, list);
        const col = this._groupColor(g);
        html += `<div class="sec" style="--c:${col}">
          <div class="sec-h"><ha-icon icon="${GROUPS[g].icon}"></ha-icon>${GROUPS[g].title}<span>${list.length}</span></div>`;
        if (g === 'shipped') {
          // nach Liefertag gruppieren
          let last = null;
          html += '<div class="list">';
          list.forEach((p) => {
            const key = p.eta ? fmtDay(p.eta) : 'Ohne Liefertag';
            if (key !== last) {
              if (last !== null) html += '</div><div class="list">';
              html += `<div class="day">${esc(key)}</div>`;
              last = key;
            }
            html += this._row(p);
          });
          html += '</div>';
        } else {
          html += `<div class="list">${list.map((p) => this._row(p)).join('')}</div>`;
        }
        html += '</div>';
      });
      if (!html) {
        const msg = !this._ids || !this._ids.length
          ? 'Keine Pakete gefunden.<br>Ist in der HasOS-Integration der E-Mail-Import eingerichtet?'
          : this._filter === 'all' ? 'Gerade ist nichts unterwegs.' : 'In dieser Gruppe ist gerade nichts.';
        html = `<div class="none"><ha-icon icon="mdi:package-variant"></ha-icon>${msg}</div>`;
      }
      r.querySelector('.body').innerHTML = html;

      const lu = all.map((p) => parseTime(p.lastUpdate)).filter(Boolean).sort((a, b) => b - a)[0];
      r.querySelector('.foot').innerHTML = lu
        ? `Letzte Abfrage ${ago(lu.toISOString())} · <button class="ha-link">In Home Assistant öffnen</button>`
        : '';
    }

    _sort(g, list) {
      const t = (d) => (d ? d.getTime() : Infinity);
      if (g === 'delivered') {
        return list.sort((a, b) => (parseTime(b.deliveredAt) || 0) - (parseTime(a.deliveredAt) || 0));
      }
      if (g === 'pickup') return list.sort((a, b) => t(a.pickupUntil) - t(b.pickupUntil));
      return list.sort((a, b) => {
        const d = t(a.eta) - t(b.eta);
        if (d) return d;
        const fa = parseTime(a.etaFrom), fb = parseTime(b.etaFrom);
        if (fa && fb) return fa - fb;
        return (b.progress || 0) - (a.progress || 0);
      });
    }

    _row(p) {
      const col = this._groupColor(p.group);
      const meta = [];
      meta.push(p.viaCarrier ? `${p.carrierName} · via ${carrierInfo(p.viaCarrier).name}` : p.carrierName);
      if (p.group === 'pickup' && p.pickupPoint) meta.push(p.pickupPoint);
      else if (p.location) meta.push(p.location);
      else if (p.statusText && p.group !== 'delivered') meta.push(p.statusText);
      const steps = p.progress > 0 && p.group !== 'delivered'
        ? `<div class="prog" style="--c:${col}">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= p.progress ? 'on' : ''}"></i>`).join('')}</div>`
        : '';
      const name = `${p.gift ? '<ha-icon icon="mdi:gift"></ha-icon>' : ''}${esc(p.name)}${p.more ? `<small>(+${p.more})</small>` : ''}`;
      const eta = esc(etaText(p)).replace(/^(Heute|Morgen)/, '<b>$1</b>');
      return `
        <div class="pk g-${p.group}" data-id="${esc(p.id)}" style="--c:${col}">
          ${badge(p.carrier)}
          <div class="pk-txt">
            <div class="pk-name">${name}</div>
            <div class="pk-eta">${eta}</div>
            <div class="pk-meta">${esc(meta.join(' · '))}</div>
            ${steps}
          </div>
          <div class="pill"><ha-icon icon="${p.icon}"></ha-icon><span>${esc(p.label)}</span></div>
          <ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>
        </div>`;
    }

    /* ----- Bestellungen: Liste ----- */
    _renderOrders(r, orders) {
      const c = this._config;
      const open = orders.filter((o) => o.open);
      const closed = orders.filter((o) => !o.open);
      const filters = [
        { f: 'all', label: 'Offen', n: open.length },
        { f: 'done', label: 'Abgeschlossen', n: closed.length, hide: c.show_done_orders === false },
      ].filter((x) => !x.hide);
      if (!filters.some((x) => x.f === this._filter)) this._filter = 'all';
      r.querySelector('.flt').innerHTML = filters
        .map((x) => `<button class="fb ${x.f === this._filter ? 'act' : ''}" data-f="${x.f}">${x.label}<i>${x.n}</i></button>`)
        .join('');
      const list = this._filter === 'done' ? closed : open;
      let html = '';
      if (list.length) {
        const sorted = [...list].sort((a, b) => (b.orderedAt || 0) - (a.orderedAt || 0));
        html = `<div class="list">${sorted.map((o) => this._orderRow(o)).join('')}</div>`;
      } else {
        const msg = !orders.length
          ? 'Noch keine Bestellungen.<br>Bestellbestätigungen aus dem E-Mail-Import erscheinen hier.'
          : this._filter === 'done' ? 'Noch keine abgeschlossene Bestellung.' : 'Gerade ist keine Bestellung offen.';
        html = `<div class="none"><ha-icon icon="mdi:shopping-outline"></ha-icon>${msg}</div>`;
      }
      r.querySelector('.body').innerHTML = html;
      r.querySelector('.foot').innerHTML = `${orders.length} Bestellung${orders.length === 1 ? '' : 'en'} · <button class="rescan" title="Liest die Mails der letzten 7 Tage noch einmal, auch gelesene; entfernte Bestellungen kommen wieder">Postfach neu einlesen</button> · <button class="ha-link">In Home Assistant öffnen</button>`;
    }

    _orderProgress(o) {
      const total = o.parcels.length;
      const done = o.parcels.filter((p) => this._linkedGroup(p) === 'delivered').length;
      return { total, done };
    }

    /* Gruppe eines zugewiesenen Pakets (live aus seinem Sensor, sonst gespeicherter Stand) */
    _linkedGroup(lp) {
      const st = lp.entity_id && this._hass.states[lp.entity_id];
      const status = st ? st.state : lp.status;
      if (lp.gone && !st) return status === 'cancelled' ? 'cancelled' : 'delivered';
      return (STATUS[status] || STATUS.unknown).group;
    }

    _orderRow(o) {
      const s = ORDER_STATE[o.state];
      const pr = this._orderProgress(o);
      const day = o.orderedAt ? fmtDay(new Date(o.orderedAt.getFullYear(), o.orderedAt.getMonth(), o.orderedAt.getDate())) : '';
      const meta = [day ? `Bestellt ${/^(Heute|Gestern|Morgen|Übermorgen)$/.test(day) ? day.toLowerCase() : day}` : '', fmtMoney(o.total, o.currency)].filter(Boolean);
      const sub = pr.total
        ? `${pr.done} von ${pr.total} Paket${pr.total === 1 ? '' : 'en'} zugestellt`
        : o.open ? 'Noch kein Paket zugewiesen' : '';
      const bar = pr.total
        ? `<div class="oprog" style="--n:${Math.min(pr.total, 8)}">${o.parcels.slice(0, 8).map((p) => `<i class="${this._linkedGroup(p) === 'delivered' ? 'on' : ''}"></i>`).join('')}</div>`
        : '';
      return `
        <div class="pk or ${o.open ? '' : 'g-delivered'}" data-o="${esc(o.id)}" style="--c:${s.color}">
          ${shopBadge(o)}
          <div class="pk-txt">
            <div class="pk-name">${o.gift ? '<ha-icon icon="mdi:gift"></ha-icon>' : ''}${esc(o.shopName)} <small>Nr. ${esc(o.number)}</small></div>
            <div class="pk-eta">${esc(itemsText(o))}</div>
            <div class="pk-meta">${esc([...meta, sub].filter(Boolean).join(' · '))}</div>
            ${bar}
          </div>
          <div class="pill"><ha-icon icon="${s.icon}"></ha-icon><span>${esc(s.label)}</span></div>
          <ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>
        </div>`;
    }

    /* ----- Bestell-Pop-up ----- */
    _openOrder(id) {
      this._order = id;
      this._renderOrder();
    }

    _closeOrder() {
      this._order = null;
      if (this._popup) this._popup.root.querySelector('.od-layer').innerHTML = '';
    }

    _orderAction(a) {
      const o = this._orders().find((x) => x.id === this._order);
      if (!o) return;
      if (a === 'add') this._openPick({ mode: 'parcel', order: o.id });
      else if (a === 'done') this._service('order_set_done', { order_id: o.id, done: true }, 'Bestellung abgeschlossen');
      else if (a === 'reopen') this._service('order_set_done', { order_id: o.id, done: false }, 'Bestellung wieder offen');
      else if (a === 'remove') this._openRemove(o);
      else if (a === 'copy') this._copy(o.number);
    }

    _renderOrder() {
      if (!this._popup || !this._order || !this._hass) return;
      const o = this._orders().find((x) => x.id === this._order);
      if (!o) return this._closeOrder();
      const s = ORDER_STATE[o.state];
      const pr = this._orderProgress(o);

      let heroD = s.label;
      let heroW = '';
      if (o.state === 'done') heroW = o.doneManual ? 'Von Hand abgeschlossen' : o.closedAt ? `Alle Pakete da · ${fmtStamp(o.closedAt.toISOString())}` : 'Alle Pakete da';
      else if (pr.total) heroW = `${pr.done} von ${pr.total} Paket${pr.total === 1 ? '' : 'en'} zugestellt`;
      else if (o.state === 'ordered') heroW = 'Sobald eine Versandmail kommt, wird das Paket hier zugewiesen';
      const bar = pr.total
        ? `<div class="oprog big" style="--n:${Math.min(pr.total, 8)}">${o.parcels.slice(0, 8).map((p) => `<i class="${this._linkedGroup(p) === 'delivered' ? 'on' : ''}"></i>`).join('')}</div>`
        : '';

      const info = [];
      info.push(`<div class="it click" data-copy="${esc(o.number)}" title="Antippen zum Kopieren"><div class="k"><ha-icon icon="mdi:pound"></ha-icon>Bestellnummer</div><div class="v">${esc(o.number)}</div></div>`);
      if (o.orderedAt) info.push(`<div class="it"><div class="k"><ha-icon icon="mdi:calendar-outline"></ha-icon>Bestellt</div><div class="v">${esc(fmtStamp(o.orderedAt.toISOString()))}</div></div>`);
      if (o.total != null) info.push(`<div class="it"><div class="k"><ha-icon icon="mdi:cash"></ha-icon>Summe</div><div class="v">${esc(fmtMoney(o.total, o.currency))}</div></div>`);
      info.push(`<div class="it"><div class="k"><ha-icon icon="mdi:storefront-outline"></ha-icon>Shop</div><div class="v">${esc(o.shopName)}</div></div>`);

      const items = o.items.length
        ? o.items.map((i) => `
            <div class="oi"><b>${Number(i.quantity) || 1}×</b><span>${esc(i.title || (o.itemsHidden ? (o.gift ? 'Geschenk' : 'Artikel (ausgeblendet)') : 'Artikel'))}</span>${i.price != null ? `<em>${esc(fmtMoney(i.price, o.currency))}</em>` : ''}</div>`).join('')
        : '<div class="tl-empty">Die Bestätigung nennt keine Artikel.</div>';

      const parcels = o.parcels.length
        ? o.parcels.map((lp) => {
          const st = lp.entity_id && this._hass.states[lp.entity_id];
          const p = st ? readParcel(st.entity_id, st) : null;
          const g = this._linkedGroup(lp);
          const col = this._groupColor(g);
          const label = p ? p.label : lp.gone ? (g === 'cancelled' ? 'Storniert' : 'Nicht mehr verfolgt') : (STATUS[lp.status] || STATUS.unknown).label;
          const name = p ? p.name : (lp.name || lp.number);
          const eta = p ? etaText(p) : '';
          return `
            <div class="op ${p ? '' : 'off'}" ${p ? `data-id="${esc(p.id)}"` : ''} style="--c:${col}">
              ${badge(p ? p.carrier : lp.carrier)}
              <div class="pk-txt">
                <div class="pk-name">${esc(name)}</div>
                <div class="pk-meta">${esc([eta, lp.manual ? 'von Hand zugewiesen' : 'automatisch zugewiesen'].filter(Boolean).join(' · '))}</div>
              </div>
              <div class="pill"><span>${esc(label)}</span></div>
              <button class="op-x" data-n="${esc(lp.number)}" title="Aus der Bestellung nehmen"><ha-icon icon="mdi:link-variant-off"></ha-icon></button>
            </div>`;
        }).join('')
        : '<div class="tl-empty">Noch kein Paket zugewiesen.</div>';

      const acts = ['<button class="oa act pri" data-a="add"><ha-icon icon="mdi:link-variant-plus"></ha-icon>Paket zuweisen</button>'];
      if (o.open) acts.push('<button class="oa act ok" data-a="done"><ha-icon icon="mdi:check"></ha-icon>Abschließen</button>');
      else acts.push('<button class="oa act" data-a="reopen"><ha-icon icon="mdi:restore"></ha-icon>Wieder öffnen</button>');
      acts.push('<button class="oa act" data-a="remove"><ha-icon icon="mdi:delete-outline"></ha-icon>Entfernen</button>');

      this._popup.root.querySelector('.od-layer').innerHTML = `
        <div class="dt-back od-back">
          <div class="dt od" style="--c:${s.color}">
            <div class="dt-head">
              ${shopBadge(o, 'big')}
              <div class="dt-txt">
                <div class="dt-name">${o.gift ? '🎁 ' : ''}${esc(o.shopName)}</div>
                <div class="dt-sub">Bestellung ${esc(o.number)}</div>
              </div>
              <button class="dt-close od-close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
            </div>
            <div class="hero">
              <div class="hero-top">
                <div>
                  <div class="hero-l">Bestellung</div>
                  <div class="hero-d">${esc(heroD)}</div>
                  ${heroW ? `<div class="hero-w">${esc(heroW)}</div>` : ''}
                </div>
                <div class="pill"><ha-icon icon="${s.icon}"></ha-icon><span>${esc(s.label)}</span></div>
              </div>
              ${bar}
            </div>
            <div class="info">${info.join('')}</div>
            <div class="tl-box">
              <div class="tl-h">Artikel<span>${o.items.length ? `${o.items.reduce((a, i) => a + (Number(i.quantity) || 1), 0)} Stück` : ''}</span></div>
              <div class="ois">${items}</div>
            </div>
            <div class="tl-box">
              <div class="tl-h">Pakete<span>${pr.total ? `${pr.done}/${pr.total} zugestellt` : ''}</span></div>
              <div class="ops">${parcels}</div>
            </div>
            <div class="acts">${acts.join('')}</div>
          </div>
        </div>`;
    }

    /* ----- Auswahl: Paket für eine Bestellung / Bestellung für ein Paket ----- */
    _openPick(pick) {
      this._pick = pick;
      this._renderPick();
    }

    _renderPick() {
      if (!this._popup || !this._pick || !this._hass) return;
      const orders = this._orders();
      let title, sub, rows;
      if (this._pick.mode === 'parcel') {
        const o = orders.find((x) => x.id === this._pick.order);
        if (!o) { this._closeConfirm(); return; }
        const taken = new Set(orders.flatMap((x) => x.parcels.map((p) => p.number)));
        const free = this._parcels()
          .filter((p) => !p.outgoing && !taken.has(p.number))
          .sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group));
        title = 'Paket zuweisen';
        sub = `zu ${o.shopName} · ${o.number}`;
        rows = free.map((p) => `
          <div class="pi" data-v="${esc(p.number)}" style="--c:${this._groupColor(p.group)}">
            ${badge(p.carrier)}
            <div class="pk-txt"><div class="pk-name">${esc(p.name)}</div><div class="pk-meta">${esc(`${p.carrierName} · ${p.label}`)}</div></div>
          </div>`).join('') || '<div class="tl-empty">Kein freies Paket. Jedes Paket gehört schon zu einer Bestellung.</div>';
      } else {
        const choices = orders.filter((o) => o.state !== 'cancelled').sort((a, b) => (b.open - a.open) || ((b.orderedAt || 0) - (a.orderedAt || 0)));
        title = 'Bestellung wählen';
        sub = 'Zu welcher Bestellung gehört das Paket?';
        rows = choices.map((o) => `
          <div class="pi" data-v="${esc(o.id)}">
            ${shopBadge(o)}
            <div class="pk-txt"><div class="pk-name">${esc(o.shopName)} <small>Nr. ${esc(o.number)}</small></div><div class="pk-meta">${esc([itemsText(o), ORDER_STATE[o.state].label].join(' · '))}</div></div>
          </div>`).join('') || '<div class="tl-empty">Noch keine Bestellung vorhanden.</div>';
      }
      this._popup.root.querySelector('.cf-layer').innerHTML = `
        <div class="cf-back">
          <div class="cf pick">
            <div class="cf-t">${esc(title)}</div>
            <div class="cf-s">${esc(sub)}</div>
            <div class="pis">${rows}</div>
            <div class="cf-b"><button class="cf-no">Abbrechen</button></div>
          </div>
        </div>`;
    }

    _openRemove(o) {
      this._askRemove = o.id;
      this._popup.root.querySelector('.cf-layer').innerHTML = `
        <div class="cf-back">
          <div class="cf">
            <div class="cf-ic rm"><ha-icon icon="mdi:delete-outline"></ha-icon></div>
            <div class="cf-t">Bestellung entfernen?</div>
            <div class="cf-s"><b>${esc(o.shopName)} · ${esc(o.number)}</b> verschwindet aus den Bestellungen. Die Pakete bleiben.</div>
            <div class="cf-b">
              <button class="cf-no">Abbrechen</button>
              <button class="cf-yes rm">Entfernen</button>
            </div>
          </div>
        </div>`;
    }

    /* ----- Paket-Pop-up ----- */
    _openDetail(id) {
      this._detail = { id, all: false };
      this._renderDetail();
    }

    _closeDetail() {
      this._detail = null;
      if (this._popup) this._popup.root.querySelector('.dt-layer').innerHTML = '';
    }

    _detailAction(a) {
      const st = this._hass && this._detail && this._hass.states[this._detail.id];
      if (!st) return;
      const p = readParcel(st.entity_id, st);
      if (a === 'track' && p.trackingUrl) window.open(p.trackingUrl, '_blank', 'noopener');
      else if (a === 'refresh') this._refresh(p.number);
      else if (a === 'got') this._openConfirm(p);
      else if (a === 'info') {
        const id = p.id;
        this._closePopup();
        fire(this, 'hass-more-info', { entityId: id });
      }
    }

    _renderDetail() {
      if (!this._popup || !this._detail || !this._hass) return;
      const st = this._hass.states[this._detail.id];
      if (!st) return this._closeDetail();
      const p = readParcel(st.entity_id, st);
      const col = this._groupColor(p.group);

      // Hero: Liefertag
      let heroL = 'Voraussichtliche Zustellung';
      let heroD = '';
      let heroW = '';
      if (p.group === 'delivered') {
        heroL = p.manualDelivered ? 'Von Hand als erhalten markiert' : 'Zugestellt';
        const d = parseTime(p.deliveredAt);
        heroD = d ? fmtDay(new Date(d.getFullYear(), d.getMonth(), d.getDate())) : 'Zugestellt';
        heroW = d ? `${fmtClock(d)} Uhr` : '';
      } else if (p.group === 'pickup') {
        heroL = 'Liegt zur Abholung bereit';
        heroD = p.pickupPoint || 'Abholbereit';
        heroW = p.pickupUntil ? `Abholbar bis ${fmtDay(p.pickupUntil)}${dayDiff(p.pickupUntil) > 2 ? '' : ` (${fmtDayShort(p.pickupUntil)})`}` : '';
      } else if (p.group === 'outgoing') {
        heroL = 'Von dir verschickt';
        heroD = p.eta ? (p.etaLast ? `${fmtDay(p.eta)} – ${fmtDay(p.etaLast)}` : fmtDay(p.eta)) : p.label;
        heroW = fmtWindow(p.etaFrom, p.etaTo);
      } else if (p.status === 'out_for_delivery' && !p.eta) {
        heroD = 'Heute';
        heroW = fmtWindow(p.etaFrom, p.etaTo);
      } else if (p.eta) {
        const win = fmtWindow(p.etaFrom, p.etaTo);
        if (p.etaLast) {
          heroD = `${fmtDay(p.eta)} – ${fmtDay(p.etaLast)}`;
          heroW = win || 'Lieferspanne';
        } else if (dayDiff(p.eta) >= 0 && dayDiff(p.eta) <= 2) {
          heroD = fmtDay(p.eta);
          heroW = `${fmtDayShort(p.eta)} · ${win || 'Zeitfenster noch offen'}`;
        } else {
          heroD = `${DAYS_LONG[p.eta.getDay()]}, ${p.eta.getDate()}.${p.eta.getMonth() + 1}.`;
          heroW = win || (dayDiff(p.eta) < 0 ? 'Liefertag überschritten' : 'Zeitfenster noch offen');
        }
      } else {
        heroD = p.status === 'pre_transit' ? 'Noch offen' : 'Unbekannt';
        heroW = p.group === 'ordered' ? 'Noch nicht versendet' : p.status === 'pre_transit' ? 'Der Versender hat das Paket angekündigt' : '';
      }

      // Zustellstopps (DHL-Live-Verfolgung, nur während „In Zustellung“)
      let stopsTxt = '';
      if (p.status === 'out_for_delivery' && p.stopsAway) {
        stopsTxt = p.stopsAway === 1 ? 'Noch 1 Zustellstopp'
          : p.stopsMin ? `Noch mehr als ${p.stopsAway} Zustellstopps` : `Noch ${p.stopsAway} Zustellstopps`;
      }

      const stepNames = [p.group === 'ordered' ? 'Bestellt' : 'Angekündigt', 'Unterwegs', 'Depot', p.status === 'awaiting_pickup' ? 'Abholbereit' : 'Zustellung', 'Zugestellt'];
      const steps = p.progress > 0
        ? `<div class="steps">${stepNames.map((n, k) => `<div class="st ${k + 1 <= p.progress ? 'on' : ''} ${k + 1 === p.progress ? 'cur' : ''}"><i></i>${n}</div>`).join('')}</div>`
        : '';

      // Infos
      const info = [];
      const add = (k, icon, v, extra = '') => { if (v) info.push(`<div class="it ${extra}"><div class="k"><ha-icon icon="${icon}"></ha-icon>${k}</div><div class="v">${v}</div></div>`); };
      info.push(`<div class="it click" data-copy="${esc(p.trackingRef || p.number)}" title="Antippen zum Kopieren"><div class="k"><ha-icon icon="mdi:barcode"></ha-icon>${p.trackingRef ? 'Sendungsnummer' : 'Nummer'}</div><div class="v">${esc(p.trackingRef || p.number)}</div></div>`);
      add('Paketdienst', 'mdi:truck-outline', esc(p.viaCarrier ? `${p.carrierName} · via ${carrierInfo(p.viaCarrier).name}` : p.carrierName));
      add('Status', 'mdi:information-outline', esc(p.statusText || p.label));
      add('Standort', 'mdi:map-marker-outline', esc(p.location));
      if (p.group !== 'pickup') add('Abholpunkt', 'mdi:store-marker-outline', esc(p.pickupPoint));
      if (p.customsAmount != null && p.customsAmount !== '') {
        const amt = Number(p.customsAmount).toLocaleString('de-DE', { style: 'currency', currency: p.customsCurrency || 'EUR' });
        add('Zoll bei Zustellung', 'mdi:cash', `${esc(amt)}${p.customsCash ? ' · bar' : ''}`, 'warn');
      }
      if (p.hasCode) add('Zustell-Code', 'mdi:key-outline', 'Vorhanden (in der HasOS-Paketübersicht aufdecken)');
      if (p.owner && this._hass.states[p.owner]) add('Gehört', 'mdi:account-outline', esc(this._hass.states[p.owner].attributes.friendly_name || p.owner));
      if (this._ordersOn() && this._ordersSt() && !p.outgoing) {
        const ord = this._orderOf(p.number);
        info.push(ord
          ? `<div class="it click" data-order="${esc(ord.id)}" title="Bestellung öffnen"><div class="k"><ha-icon icon="mdi:shopping-outline"></ha-icon>Bestellung</div><div class="v">${esc(ord.shopName)} · ${esc(ord.number)}</div></div>`
          : `<div class="it click" data-pickorder="${esc(p.number)}" title="Einer Bestellung zuweisen"><div class="k"><ha-icon icon="mdi:shopping-outline"></ha-icon>Bestellung</div><div class="v">Keiner zugewiesen · <u>Zuweisen</u></div></div>`);
      }
      add('Letzte Abfrage', p.stale ? 'mdi:cloud-alert' : 'mdi:update', esc(ago(p.lastUpdate)) + (p.stale ? ' · fehlgeschlagen' : ''), p.stale ? 'warn' : '');

      // Verlauf
      const evs = [...p.events].sort((a, b) => (parseTime(b.timestamp) || 0) - (parseTime(a.timestamp) || 0));
      const shown = this._detail.all ? evs : evs.slice(0, 6);
      const tl = evs.length
        ? `<div class="tl">${shown.map((ev) => `
            <div class="ev"><div class="et">${esc(ev.text)}</div>
              <div class="es">${esc([fmtStamp(ev.timestamp), ev.location].filter(Boolean).join(' · '))}</div></div>`).join('')}</div>
           ${evs.length > shown.length ? `<button class="ev-more">Alle ${evs.length} Ereignisse anzeigen</button>` : ''}`
        : '<div class="tl-empty">Noch keine Ereignisse vom Paketdienst.</div>';

      const acts = [];
      if (p.trackingUrl) acts.push('<button class="act pri" data-a="track"><ha-icon icon="mdi:open-in-new"></ha-icon>Verfolgen</button>');
      if (p.group !== 'delivered' && p.group !== 'cancelled') {
        acts.push(`<button class="act ${this._busy === p.number ? 'spin' : ''}" data-a="refresh"><ha-icon icon="mdi:refresh"></ha-icon>Aktualisieren</button>`);
        if (!p.outgoing) acts.push('<button class="act ok" data-a="got"><ha-icon icon="mdi:check"></ha-icon>Erhalten</button>');
      }
      acts.push('<button class="act" data-a="info"><ha-icon icon="mdi:information-outline"></ha-icon>Details</button>');

      const name = `${esc(p.name)}${p.more ? ` <small>(+${p.more})</small>` : ''}`;
      this._popup.root.querySelector('.dt-layer').innerHTML = `
        <div class="dt-back">
          <div class="dt" style="--c:${col}">
            <div class="dt-head">
              ${badge(p.carrier, 'big')}
              <div class="dt-txt">
                <div class="dt-name">${p.gift ? '🎁 ' : ''}${name}</div>
                <div class="dt-sub">${esc(p.carrierName)} · ${esc(p.label)}</div>
              </div>
              <button class="dt-close" title="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
            </div>
            <div class="hero">
              <div class="hero-top">
                <div>
                  <div class="hero-l">${esc(heroL)}</div>
                  <div class="hero-d">${esc(heroD)}</div>
                  ${heroW || stopsTxt ? `<div class="hero-w-row">${heroW ? `<div class="hero-w">${esc(heroW)}</div>` : ''}${stopsTxt ? `<div class="stops" title="Zustellstopps des Fahrers vor deinem Paket"><ha-icon icon="mdi:map-marker-path"></ha-icon>${esc(stopsTxt)}</div>` : ''}</div>` : ''}
                </div>
                <div class="pill"><ha-icon icon="${p.icon}"></ha-icon><span>${esc(p.label)}</span></div>
              </div>
              ${steps}
            </div>
            <div class="info">${info.join('')}</div>
            <div class="tl-box">
              <div class="tl-h">Sendungsverlauf<span>${evs.length ? evs.length + ' Ereignisse' : ''}</span></div>
              ${tl}
            </div>
            <div class="acts">${acts.join('')}</div>
          </div>
        </div>`;
    }

    /* ----- Rückfrage "Erhalten" ----- */
    _openConfirm(p) {
      this._pick = null;
      this._askRemove = null;
      this._pending = p.number;
      this._popup.root.querySelector('.cf-layer').innerHTML = `
        <div class="cf-back">
          <div class="cf">
            <div class="cf-ic"><ha-icon icon="mdi:package-variant-closed-check"></ha-icon></div>
            <div class="cf-t">Paket erhalten?</div>
            <div class="cf-s"><b>${esc(p.name)}</b> wird als zugestellt markiert und nicht mehr abgefragt.</div>
            <div class="cf-b">
              <button class="cf-no">Abbrechen</button>
              <button class="cf-yes">Erhalten</button>
            </div>
          </div>
        </div>`;
    }

    _closeConfirm() {
      this._pending = null;
      this._pick = null;
      this._askRemove = null;
      if (this._popup) this._popup.root.querySelector('.cf-layer').innerHTML = '';
    }
  }

  /* ---------- Editor ---------- */
  const SCHEMA = [
    { name: 'name', selector: { text: {} } },
    { name: 'icon', selector: { icon: {} } },
    {
      type: 'expandable', name: '', flatten: true, title: 'Anzeige', icon: 'mdi:eye-outline',
      schema: [
        { name: 'zaehler', selector: { select: { multiple: true, mode: 'list', options: [
          { value: 'shipped', label: 'Versendet' },
          { value: 'delivery', label: 'In Zustellung' },
          { value: 'pickup', label: 'Abholbereit' },
          { value: 'delivered', label: 'Zugestellt' },
          { value: 'problem', label: 'Problem' },
          { value: 'unterwegs', label: 'Unterwegs (alle offenen)' },
          { value: 'bestellungen', label: 'Bestellungen (offene)' },
        ] } } },
        { name: 'count_announced', selector: { boolean: {} } },
        { name: 'show_stops', selector: { boolean: {} } },
        { name: 'show_next', selector: { boolean: {} } },
        { name: 'show_delivered', selector: { boolean: {} } },
        { name: 'show_outgoing', selector: { boolean: {} } },
        { name: 'show_cancelled', selector: { boolean: {} } },
        { name: 'hide_gifts', selector: { boolean: {} } },
        { name: 'entity_prefix', selector: { text: {} } },
      ],
    },
    {
      type: 'expandable', name: '', flatten: true, title: 'Bestellungen', icon: 'mdi:shopping-outline',
      schema: [
        { name: 'show_orders', selector: { boolean: {} } },
        { name: 'show_done_orders', selector: { boolean: {} } },
        { name: 'orders_entity', selector: { entity: { domain: 'sensor' } } },
      ],
    },
    {
      type: 'expandable', name: '', flatten: true, title: 'Statusfarben', icon: 'mdi:palette-swatch-outline',
      schema: [
        {
          type: 'grid', name: '',
          schema: [
            { name: 'accent_color', selector: { color_rgb: {} } },
            { name: 'shipped_color', selector: { color_rgb: {} } },
            { name: 'delivery_color', selector: { color_rgb: {} } },
            { name: 'pickup_color', selector: { color_rgb: {} } },
            { name: 'delivered_color', selector: { color_rgb: {} } },
            { name: 'problem_color', selector: { color_rgb: {} } },
          ],
        },
      ],
    },
  ];

  const schemaFor = () => SCHEMA;
  const schemaNamen = (list = SCHEMA) => list.flatMap((x) => (x.schema ? schemaNamen(x.schema) : x.name ? [x.name] : []));
  const PK_FARBEN_OPT = {
    modus: 'status',
    status: 'Nach Status (Versendet / In Zustellung)',
    akzent: '#efeae2',
    akzentName: 'Creme',
    akzentHilfe: 'Färbt den aktiven Filter und den „Verfolgen“-Knopf im Paket-Pop-up. Blöcke sind die Zahlen auf der Kachel, Paketzeilen und alle Kästen im Pop-up.',
  };

  const LABELS = {
    name: 'Name',
    icon: 'Symbol',
    zaehler: 'Zähler auf der Kachel',
    count_announced: '„Angekündigt“ bei Versendet mitzählen',
    show_stops: 'Zustellstopps in der Kachel „In Zustellung“ zeigen',
    show_next: 'Unter dem Namen den nächsten Liefertag zeigen',
    show_delivered: 'Zugestellte Pakete im Pop-up zeigen',
    show_outgoing: 'Von dir verschickte Pakete im Pop-up zeigen',
    show_cancelled: 'Stornierte Bestellungen im Pop-up zeigen',
    hide_gifts: 'Geschenke ausblenden',
    entity_prefix: 'Sensor-Präfix',
    show_orders: 'Tab „Bestellungen“ im Pop-up zeigen',
    show_done_orders: 'Abgeschlossene Bestellungen zeigen',
    orders_entity: 'Bestellungen-Sensor',
    bg_type: 'Hintergrund',
    bg_color: 'Hintergrundfarbe',
    bg_image: 'Bild-URL (z. B. /local/pakete.jpg)',
    bg_dim: 'Bild abdunkeln',
    bg_popup: 'Hintergrund auch im Pop-up verwenden',
    gradient: 'Farbverlauf anzeigen',
    gradient_mode: 'Farbe des Verlaufs',
    gradient_color: 'Eigene Verlaufsfarbe',
    gradient_position: 'Position',
    gradient_strength: 'Stärke',
    accent_color: 'Symbolfarbe',
    shipped_color: 'Versendet',
    delivery_color: 'In Zustellung',
    pickup_color: 'Abholbereit',
    delivered_color: 'Zugestellt',
    problem_color: 'Problem',
    block_hintergrund: 'Block-Hintergrund',
    block_farbe: 'Block-Farbe',
    block_deckkraft: 'Deckkraft',
    akzent: 'Akzentfarbe',
    akzent_farbe: 'Akzent-Farbe',
  };

  const HELPERS = {
    show_stops: 'Zeigt in der Kachel unter „In Zustellung“, wie viele Zustellstopps der Fahrer noch hat (nur DHL, wenn DHL sie nennt).',
    zaehler: 'Was auf der Kachel gezählt wird (Standard: Versendet und In Zustellung). Antippen öffnet das Pop-up mit dieser Gruppe.',
    count_announced: 'Aus: nur Pakete, die wirklich unterwegs sind',
    entity_prefix: 'Standard: sensor.paket_ (nur ändern, wenn du die Sensoren umbenannt hast)',
    show_orders: 'Bestellbestätigungen aus dem E-Mail-Import mit Shop, Nummer, Artikeln, Summe und ihren Paketen. Sind alle Pakete da, ist die Bestellung abgeschlossen.',
    show_done_orders: 'Abgeschlossene Bestellungen bleiben 30 Tage sichtbar',
    orders_entity: 'Standard: sensor.bestellungen (ab HasOS 2.12.0)',
    gradient_color: 'Nur bei Farbe des Verlaufs = Eigene Farbe',
    bg_color: 'Nur bei Hintergrund = Farbe',
    bg_image: 'Nur bei Hintergrund = Bild',
    block_hintergrund: 'Gilt für alle Blöcke: Zahlen auf der Kachel, Paketzeilen und alle Kästen im Paket-Pop-up',
    akzent_farbe: 'Aktiver Filter und „Verfolgen“-Knopf im Paket-Pop-up, die Schrift darauf passt sich an',
  };

  const EDITOR_DEFAULTS = {
    name: 'Pakete',
    icon: 'mdi:package-variant-closed',
    zaehler: ['shipped', 'delivery'],
    count_announced: true,
    show_stops: false,
    show_next: true,
    show_delivered: true,
    show_outgoing: true,
    show_cancelled: false,
    hide_gifts: false,
    entity_prefix: 'sensor.paket_',
    show_orders: true,
    show_done_orders: true,
    orders_entity: 'sensor.bestellungen',
  };

  class PaketKarteEditor extends HTMLElement {
    setConfig(config) {
      this._config = { ...config };
      this._render();
    }

    set hass(h) {
      this._hass = h;
      if (this._form) this._form.hass = h;
      else this._render();
    }

    _render() {
      if (!this._hass || !this._config) return;
      if (!this._form) {
        this._form = document.createElement('hasos-box-form');
        this._form.computeLabel = (s) => LABELS[s.name] || s.name;
        this._form.computeHelper = (s) => HELPERS[s.name] || (s.name.endsWith('_color') ? 'leer = Standardfarbe' : undefined);
        this._form.addEventListener('value-changed', (e) => {
          e.stopPropagation();
          const v = e.detail.value, neu = { ...this._config };
          schemaNamen().forEach((k) => {
            const w = v[k];
            if (w === undefined || w === '' || JSON.stringify(w) === JSON.stringify(EDITOR_DEFAULTS[k])) delete neu[k];
            else neu[k] = w;
          });
          this._config = neu;
          fire(this, 'config-changed', { config: this._config });
        });
        this.appendChild(this._form);
        /* Reihenfolge der Kacheln (Ziehen oder Pfeile) */
        this._reihe = document.createElement('div');
        this._reihe.className = 'pk-reihe';
        this._reihe.style.cssText = 'margin:4px 16px 16px;padding:12px;border:1px solid var(--divider-color,rgba(127,127,127,.35));border-radius:12px';
        this.appendChild(this._reihe);
        /* Farben (einheitlich für alle HasOS-Karten) */
        this._farben = document.createElement('hasos-farben-editor');
        this._farben.addEventListener('farben-changed', (e) => {
          this._config = hfUebernehmen(this._config, e.detail.werte, PK_FARBEN_OPT);
          fire(this, 'config-changed', { config: this._config });
        });
        this.appendChild(hfBox(null, this._farben));
      }
      this._form.hass = this._hass;
      this._form.data = { ...EDITOR_DEFAULTS, ...this._config };
      this._form.schema = schemaFor();
      this._farben.optionen = PK_FARBEN_OPT;
      this._farben.hass = this._hass;
      this._farben.config = this._config;
      this._renderReihe();
    }

    /* Kacheln der Kachel-Ansicht: Reihenfolge per Ziehen (≡) oder Pfeilen ändern */
    _renderReihe() {
      const box = this._reihe;
      if (!box) return;
      const liste = zaehlerListe(this._config);
      const ib = 'flex:none;width:32px;height:32px;border:0;border-radius:8px;background:transparent;color:var(--primary-text-color);cursor:pointer;display:grid;place-items:center;--mdc-icon-size:18px;padding:0';
      box.innerHTML = `<div style="font-weight:500;margin-bottom:2px">Reihenfolge der Kacheln</div>
        <div style="font-size:12.5px;color:var(--secondary-text-color);margin-bottom:10px">Mit Ziehen (≡) oder den Pfeilen verschieben. Welche Kacheln erscheinen, wählst du oben bei „Zähler auf der Kachel“.</div>
        ${liste.map((k, i) => `<div class="pk-rz" draggable="true" data-i="${i}" style="display:flex;align-items:center;gap:4px;padding:4px 6px;margin-bottom:6px;border:1px solid var(--divider-color,rgba(127,127,127,.35));border-radius:10px;background:var(--secondary-background-color,rgba(127,127,127,.08))">
          <span style="cursor:grab;color:var(--secondary-text-color);display:grid;place-items:center;--mdc-icon-size:20px" title="Ziehen zum Verschieben"><ha-icon icon="mdi:drag"></ha-icon></span>
          <ha-icon icon="${ZAEHLER[k].icon}" style="--mdc-icon-size:20px;color:${ZAEHLER[k].color}"></ha-icon>
          <span style="flex:1;margin-left:4px">${esc(ZAEHLER[k].label)}</span>
          <button type="button" data-hoch="${i}" style="${ib}" title="Nach oben" ${i === 0 ? 'disabled' : ''}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
          <button type="button" data-runter="${i}" style="${ib}" title="Nach unten" ${i === liste.length - 1 ? 'disabled' : ''}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
        </div>`).join('')}`;
      const setze = (von, nach) => {
        if (von === nach || nach < 0 || nach >= liste.length) return;
        const neu = liste.slice();
        const [x] = neu.splice(von, 1);
        neu.splice(nach, 0, x);
        const c = { ...this._config };
        /* Standard-Reihenfolge = Option weglassen */
        const std = zaehlerListe({ ...c, zaehler_reihenfolge: undefined });
        if (JSON.stringify(neu) === JSON.stringify(std)) delete c.zaehler_reihenfolge;
        else c.zaehler_reihenfolge = neu;
        this._config = c;
        fire(this, 'config-changed', { config: this._config });
        this._renderReihe();
      };
      box.querySelectorAll('[data-hoch]').forEach((b) => b.addEventListener('click', () => setze(+b.dataset.hoch, +b.dataset.hoch - 1)));
      box.querySelectorAll('[data-runter]').forEach((b) => b.addEventListener('click', () => setze(+b.dataset.runter, +b.dataset.runter + 1)));
      let zieht = null;
      box.querySelectorAll('.pk-rz').forEach((z) => {
        z.addEventListener('dragstart', (e) => {
          zieht = +z.dataset.i;
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', String(zieht)); } catch (x) { /* egal */ }
          z.style.opacity = '.5';
        });
        z.addEventListener('dragend', () => {
          zieht = null;
          box.querySelectorAll('.pk-rz').forEach((x) => { x.style.opacity = ''; x.style.borderColor = ''; });
        });
        z.addEventListener('dragover', (e) => {
          if (zieht === null) return;
          e.preventDefault();
          box.querySelectorAll('.pk-rz').forEach((x) => { x.style.borderColor = x === z ? 'var(--primary-color)' : ''; });
        });
        z.addEventListener('drop', (e) => {
          e.preventDefault();
          const von = zieht;
          zieht = null;
          if (von === null) return this._renderReihe();
          setze(von, +z.dataset.i);
        });
      });
    }
  }

  /* ---------- Registrierung ---------- */
  hpAktivieren(PaketKarte, { nurKleiner: true });
  hfEinbetten(PaketKarte, { open: (k) => k._openPopup(), sperre: [[PaketKarte.prototype, '_closePopup', (p) => p]], zu: (k) => k._closePopup(), css: HF_EINB_CSS.backdrop });
  if (!customElements.get('paket-karte')) customElements.define('paket-karte', PaketKarte);
  if (!customElements.get('paket-karte-editor')) customElements.define('paket-karte-editor', PaketKarteEditor);

  window.customCards = window.customCards || [];
  if (!window.customCards.find((c) => c.type === 'paket-karte')) {
    window.customCards.push({
      type: 'paket-karte',
      name: 'Paket-Karte',
      description: 'Pakete „Versendet“ und „In Zustellung“ auf der Kachel, alle Sendungen mit Liefertag und Verlauf und alle Bestellungen im Pop-up (HasOS)',
      preview: true,
    });
  }

  console.info(`%c PAKET-KARTE %c v${VERSION} `, 'background:#e8a33d;color:#222;font-weight:700', 'background:#333;color:#fff');
})();
