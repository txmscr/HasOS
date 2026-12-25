/*
 * custom:claude-nutzung-karte
 * Zeigt die Claude-Nutzung (Session 5 h, Woche, optional ein drittes Limit)
 * mit Fortschrittsbalken, Plan-Strich, Reset-Countdown und Prognose.
 * Klick \u00f6ffnet ein Pop-up mit Details und Verlaufsgraph.
 * Version 1.3.0
 */

const CNK_VERSION = '1.14.5';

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


const CNK_DEFAULTS = {
  title: 'Claude Nutzung',
  icon: '',
  popup: true,
  session_name: 'Session (5 h)',
  session_window: 5,
  week_name: 'Woche \u00b7 alle Modelle',
  week_window: 168,
  extra_name: 'Woche \u00b7 Sonnet',
  extra_window: 168,
  extra_entities: [],
  warn_threshold: 70,
  bad_threshold: 90,
};
const CNK_FARBEN_OPT = {
  modus: 'status',
  status: 'Nach Status (grün / orange / rot)',
  akzentName: 'Symbolfarbe',
  akzentHilfe: 'Färbt den gewählten Zeitraum in den Verlaufs-Pop-ups. Blöcke sind die Kästen im Pop-up.',
};

const CNK_GRADIENT_POS = {
  oben_rechts: '100% 0%',
  oben_links: '0% 0%',
  unten_rechts: '100% 100%',
  unten_links: '0% 100%',
  oben: '50% 0%',
  unten: '50% 100%',
  mitte: '50% 50%',
};

const CNK_COLORS = {
  ok: '#5fa35a',
  warn: '#e0a63a',
  bad: '#e0584f',
  accent: '#d97757',
};

const CNK_SPARKLE = `
<svg viewBox="0 0 24 24" aria-hidden="true">
  <path fill="currentColor" d="M9 5.5c.55 4 2.6 6.05 6.6 6.6-4 .55-6.05 2.6-6.6 6.6-.55-4-2.6-6.05-6.6-6.6 4-.55 6.05-2.6 6.6-6.6z"/>
  <path fill="currentColor" d="M18 1.8c.28 2 1.3 3.02 3.3 3.3-2 .28-3.02 1.3-3.3 3.3-.28-2-1.3-3.02-3.3-3.3 2-.28 3.02-1.3 3.3-3.3z"/>
  <path fill="currentColor" d="M18.2 15.2c.2 1.45.95 2.2 2.4 2.4-1.45.2-2.2.95-2.4 2.4-.2-1.45-.95-2.2-2.4-2.4 1.45-.2 2.2-.95 2.4-2.4z"/>
</svg>`;

/* ---------- Hilfsfunktionen ---------- */

const cnkFire = (node, type, detail) => {
  node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
};

const cnkClamp = (v, a, b) => Math.max(a, Math.min(b, v));

const cnkEsc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cnkFmtDur(ms) {
  if (ms <= 0) return 'jetzt';
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} Min`;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h < 24) return mm ? `${h} Std ${mm} Min` : `${h} Std`;
  const d = Math.floor(h / 24);
  const hh = h % 24;
  return hh ? `${d} T ${hh} Std` : `${d} T`;
}

function cnkFmtWhen(t) {
  const d = new Date(t);
  let wd = d.toLocaleDateString('de-DE', { weekday: 'short' });
  if (!wd.endsWith('.')) wd += '.';
  const tm = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `${wd}, ${tm}`;
}

function cnkFmtNum(v, digits = 0) {
  return Number(v).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function cnkParseTime(st) {
  if (!st) return null;
  const v = st.state;
  if (v == null || v === 'unknown' || v === 'unavailable' || v === '') return null;
  const n = Number(v);
  if (!isNaN(n) && String(v).trim() !== '') {
    if (n > 1e12) return n; // Epoch ms
    if (n > 1e9) return n * 1000; // Epoch s
    // Restzeit als Zahl (Minuten, Stunden, Sekunden)
    const unit = String(st.attributes?.unit_of_measurement || 'min').toLowerCase();
    let mult = 60000;
    if (unit.startsWith('h') || unit === 'std') mult = 3600000;
    else if (unit === 's' || unit.startsWith('sek') || unit.startsWith('sec')) mult = 1000;
    else if (unit === 'd' || unit.startsWith('tag') || unit.startsWith('day')) mult = 86400000;
    return Date.parse(st.last_updated) + n * mult;
  }
  const t = Date.parse(v);
  return isNaN(t) ? null : t;
}

function cnkColor(v, fallback) {
  if (v == null || v === '') return fallback;
  if (Array.isArray(v) && v.length >= 3) return `rgb(${v[0]}, ${v[1]}, ${v[2]})`;
  return String(v);
}

function cnkAutoFind(hass, include, exclude = []) {
  const ids = Object.keys(hass.states).filter((id) => id.startsWith('sensor.') && id.includes('claude'));
  return ids.find((id) => include.every((k) => id.includes(k)) && !exclude.some((e) => id.includes(e))) || '';
}

/* ---------- Karte ---------- */

class ClaudeNutzungKarte extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._s = 1;
    this._mode = 'full';
    this._nat = {};
    this._sig = '';
    this._hist = {};
    this._popup = null;
    this._popupSig = '';
  }

  static getConfigElement() {
    return document.createElement('claude-nutzung-karte-editor');
  }

  static getStubConfig(hass) {
    return {
      title: 'Claude Nutzung',
      session_entity: cnkAutoFind(hass, ['session'], ['reset', 'limit']),
      session_reset_entity: cnkAutoFind(hass, ['session', 'reset']),
      week_entity: cnkAutoFind(hass, ['week'], ['reset', 'sonnet', 'opus', 'fable', 'limit']),
      week_reset_entity: cnkAutoFind(hass, ['week', 'reset'], ['sonnet', 'opus', 'fable']),
    };
  }

  setConfig(config) {
    if (!config) throw new Error('Keine Konfiguration');
    this._config = hfNorm({ ...CNK_DEFAULTS, ...config });
    this._sig = '';
    this._popupSig = '';
    this._nat = {};
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
    if (this._popup) this._renderPopup();
    if (this._hpop) this._renderHistory();
  }

  getCardSize() {
    return 3;
  }

  getGridOptions() {
    return { columns: 6, rows: 'auto', min_columns: 3, min_rows: 2 };
  }

  connectedCallback() {
    this._timer = setInterval(() => {
      this._sig = '';
      this._render();
      if (this._popup) this._renderPopup();
    }, 30000);
    if (!this._ro) {
      this._ro = new ResizeObserver(() => this._layout());
    }
    this._ro.observe(this);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    if (this._ro) this._ro.disconnect();
    this._closePopup();
    this._closeHistory(true);
  }

  /* ----- Daten ----- */

  _resetFor(resetId, pctState) {
    if (resetId) return cnkParseTime(this._hass.states[resetId]);
    if (pctState && pctState.attributes) {
      for (const k of ['resets_at', 'reset_at', 'reset_time', 'resets', 'reset']) {
        const a = pctState.attributes[k];
        if (a == null) continue;
        const t = typeof a === 'number' ? (a > 1e12 ? a : a * 1000) : Date.parse(a);
        if (!isNaN(t)) return t;
      }
    }
    return null;
  }

  _limit(prefix) {
    const c = this._config;
    const id = c[`${prefix}_entity`];
    if (!id) return null;
    const st = this._hass.states[id];
    const pct = st ? parseFloat(st.state) : NaN;
    const windowMs = (Number(c[`${prefix}_window`]) || CNK_DEFAULTS[`${prefix}_window`]) * 3600000;
    const now = Date.now();
    let reset = this._resetFor(c[`${prefix}_reset_entity`], st);
    if (reset && reset < now - 60000) reset = null; // Reset schon vorbei
    let elapsed = null;
    if (reset) elapsed = cnkClamp(1 - (reset - now) / windowMs, 0, 1);

    let proj = null;
    let fullAt = null;
    if (!isNaN(pct) && elapsed != null && elapsed > 0.02) {
      proj = pct / elapsed;
      if (proj > 100 && pct > 0 && pct < 100) {
        const rate = pct / (elapsed * windowMs);
        fullAt = now + (100 - pct) / rate;
      }
    }

    const okC = this._col('ok_color', CNK_COLORS.ok);
    const warnC = this._col('warn_color', CNK_COLORS.warn);
    const badC = this._col('bad_color', CNK_COLORS.bad);
    const warnT = Number(c.warn_threshold) || 70;
    const badT = Number(c.bad_threshold) || 90;
    let color = okC;
    let status = 'Reicht bis zum Reset';
    if (isNaN(pct)) {
      color = 'var(--cnk-sub)';
      status = st ? 'Keine Daten' : 'Entit\u00e4t nicht gefunden';
    } else if (pct >= 100) {
      color = badC;
      status = reset ? `Limit erreicht \u00b7 frei in ${cnkFmtDur(reset - now)}` : 'Limit erreicht';
    } else if (fullAt && reset && fullAt < reset) {
      color = pct >= badT ? badC : warnC;
      status = `Limit voraussichtlich ${cnkFmtWhen(fullAt)}`;
    } else if (pct >= badT) {
      color = badC;
      status = 'Fast aufgebraucht';
    } else if (pct >= warnT) {
      color = warnC;
    }
    if (!isNaN(pct) && pct < 100 && elapsed == null && status === 'Reicht bis zum Reset') {
      status = reset === null && c[`${prefix}_reset_entity`] ? 'Reset f\u00e4llig' : '';
    }

    const resetText = reset ? `Reset in ${cnkFmtDur(reset - now)} \u00b7 ${cnkFmtWhen(reset)}` : 'Reset unbekannt';

    return {
      prefix,
      name: c[`${prefix}_name`] || CNK_DEFAULTS[`${prefix}_name`],
      entity: id,
      pct,
      windowMs,
      reset,
      elapsed,
      proj,
      fullAt,
      color,
      status,
      resetText,
    };
  }

  _col(key, fallback) {
    return cnkColor(this._config[key], fallback);
  }

  /* Statusfarbe für den Farbverlauf (HASOS-FARBEN, Modus „Nach Status“) */
  _statusFarbe(limits) {
    const valid = (limits || []).filter((l) => !isNaN(l.pct));
    if (!valid.length) return null;
    const badC = this._col('bad_color', CNK_COLORS.bad);
    const warnC = this._col('warn_color', CNK_COLORS.warn);
    if (valid.some((l) => l.color === badC)) return badC;
    if (valid.some((l) => l.color === warnC)) return warnC;
    return this._col('ok_color', CNK_COLORS.ok);
  }

  _themeVars(limits) {
    const c = this._config;
    const opt = { ...CNK_FARBEN_OPT, status: this._statusFarbe(limits) };
    const glow = hfGlow(c, opt);
    const basis = (c.kachel_hintergrund === 'farbe' && hfFarbe(c.kachel_farbe)) || HF_BASIS;
    const pop = hfPopup(c);
    const v = [
      `--cnk-kachel:${hfKachel(c, opt).bg}`,
      `--cnk-pop:${pop.farbe || pop.bild || (glow === 'none' ? basis : `${glow}, ${basis}`)}`,
      `--cnk-accent:${this._col('accent_color', CNK_COLORS.accent)}`,
      `--cnk-track:${this._col('track_color', 'rgba(127, 127, 127, .22)')}`,
      `--cnk-marker:${this._col('marker_color', 'var(--primary-text-color)')}`,
      `--cnk-text:${this._col('text_color', 'var(--primary-text-color)')}`,
      `--cnk-sub:${this._col('secondary_text_color', 'var(--secondary-text-color)')}`,
      `--cnk-bg:${pop.farbe || basis}`,
    ];
    const bl = hfBlock(c);
    if (bl) v.push(`--cnk-blockbg:${bl}`);
    const ak = hfAkzent(c);
    if (ak) v.push(`--cnk-akzent:${ak.farbe}`, `--cnk-akzent-text:${ak.text}`);
    return v.join(';');
  }

  _limits() {
    return ['session', 'week', 'extra'].map((p) => this._limit(p)).filter(Boolean);
  }

  /* ----- Karte rendern ----- */

  _iconHtml() {
    const ic = this._config.icon;
    if (ic) return `<ha-icon icon="${cnkEsc(ic)}"></ha-icon>`;
    return CNK_SPARKLE;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const limits = this._limits();
    const sig = JSON.stringify([this._config, limits.map((l) => [l.pct, l.status, l.resetText, l.elapsed && Math.round(l.elapsed * 500)])]);
    if (sig === this._sig) return;
    this._sig = sig;

    const body = limits.length
      ? limits.map((l) => this._limitHtml(l)).join('')
      : `<div class="empty">Bitte im Editor die Claude-Sensoren ausw\u00e4hlen.</div>`;

    this.shadowRoot.innerHTML = `
      <style>${CNK_CARD_CSS}</style>
      <ha-card ${limits.some((l) => l.color === this._col('bad_color', CNK_COLORS.bad)) ? 'data-alarm="err"' : limits.some((l) => l.color === this._col('warn_color', CNK_COLORS.warn)) ? 'data-alarm="warn"' : ''} class="${this._mode}" style="--s:${this._s};${this._themeVars(limits)}">
        <div class="inner">
          <div class="head">
            <span class="ico">${this._iconHtml()}</span>
            <span class="title">${cnkEsc(this._config.title)}</span>
          </div>
          ${body}
        </div>
      </ha-card>`;

    this.shadowRoot.querySelector('ha-card').addEventListener('click', (e) => {
      const h = e.target.closest && e.target.closest('[data-hist]');
      if (h) {
        e.stopPropagation();
        this._openHistory(h.dataset.hist);
        return;
      }
      this._tap();
    });
    this._layout();
  }

  _limitHtml(l) {
    const w = isNaN(l.pct) ? 0 : cnkClamp(l.pct, 0, 100);
    const mark = l.elapsed != null ? `<div class="mark" style="left:${(l.elapsed * 100).toFixed(2)}%"></div>` : '';
    return `
      <div class="limit">
        <div class="row">
          <span class="name">${cnkEsc(l.name)}</span>
          <span class="pct" data-hist="${l.prefix}" style="color:${l.color}">${isNaN(l.pct) ? '\u2013' : cnkFmtNum(l.pct) + ' %'}</span>
        </div>
        <div class="bar"><div class="fill" style="width:${w}%;background:${l.color}"></div>${mark}</div>
        <div class="sub rs">${cnkEsc(l.resetText)}</div>
        ${l.status ? `<div class="sub st">${cnkEsc(l.status)}</div>` : ''}
      </div>`;
  }

  _tap() {
    if (this._config.popup !== false) {
      this._openPopup();
    } else if (this._config.session_entity) {
      cnkFire(this, 'hass-more-info', { entityId: this._config.session_entity });
    }
  }

  /* ----- Automatische Gr\u00f6\u00dfenanpassung ----- */

  _layout() {
    if (this._layoutQueued) return;
    this._layoutQueued = true;
    requestAnimationFrame(() => {
      this._layoutQueued = false;
      this._doLayout(0);
    });
  }

  _doLayout(depth) {
    const card = this.shadowRoot.querySelector('ha-card');
    const inner = this.shadowRoot.querySelector('.inner');
    if (!card || !inner) return;
    const w = this.clientWidth || card.clientWidth;
    const h = this.clientHeight || card.clientHeight;
    if (!w) return;

    // aktuelle nat\u00fcrliche H\u00f6he (bei Skalierung 1) messen
    const measured = inner.scrollHeight / this._s;
    if (measured > 0) this._nat[this._mode] = measured;

    const n = Math.max(1, this.shadowRoot.querySelectorAll('.limit').length);
    const est = {
      full: 72 + n * 84 + (n - 1) * 16,
      compact: 72 + n * 62 + (n - 1) * 14,
      mini: 72 + n * 40 + (n - 1) * 12,
    };
    const nat = (m) => this._nat[m] || est[m];

    const sw = cnkClamp(w / 380, 0.6, 1.5);
    let mode = 'mini';
    let s = cnkClamp(Math.min(sw, h ? h / nat('mini') : sw), 0.5, 1.5);
    for (const m of ['full', 'compact']) {
      const sm = h ? Math.min(sw, h / nat(m)) : sw;
      if (sm >= Math.min(sw, 0.85) - 0.001) {
        mode = m;
        s = sm;
        break;
      }
    }
    s = Math.round(s * 100) / 100;

    if (mode !== this._mode || Math.abs(s - this._s) > 0.01) {
      this._mode = mode;
      this._s = s;
      card.className = mode;
      card.style.setProperty('--s', s);
      if (depth < 3) requestAnimationFrame(() => this._doLayout(depth + 1));
    }
  }

  /* ----- Pop-up ----- */

  _openPopup() {
    if (this._popup) return;
    const wrap = document.createElement('div');
    wrap.style.position = 'relative';
    wrap.style.zIndex = '9999';
    const root = wrap.attachShadow({ mode: 'open' });
    document.body.appendChild(wrap);
    this._popup = { wrap, root };
    this._popupSig = '';
    this._escHandler = (e) => {
      if (e.key === 'Escape' && !this._hpop) this._closePopup();
    };
    document.addEventListener('keydown', this._escHandler);
    this._renderPopup();
    this._loadAllHistory();
  }

  _closePopup() {
    if (!this._popup) return;
    const { wrap, root } = this._popup;
    const bd = root.querySelector('.bd');
    this._popup = null;
    document.removeEventListener('keydown', this._escHandler);
    if (bd) {
      bd.classList.add('closing');
      setTimeout(() => wrap.remove(), 180);
    } else {
      wrap.remove();
    }
  }

  async _loadAllHistory() {
    const limits = this._limits();
    await Promise.all(
      limits.map(async (l) => {
        const end = l.reset && l.reset > Date.now() ? l.reset : Date.now();
        const start = end - l.windowMs;
        try {
          this._hist[l.entity] = await this._loadHistory(l.entity, start);
        } catch (e) {
          this._hist[l.entity] = [];
        }
      })
    );
    this._popupSig = '';
    this._renderPopup();
  }

  async _loadHistory(id, startMs) {
    const res = await this._hass.callWS({
      type: 'history/history_during_period',
      start_time: new Date(startMs).toISOString(),
      end_time: new Date().toISOString(),
      entity_ids: [id],
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    });
    const arr = (res && res[id]) || [];
    return arr
      .map((p) => ({
        t: p.lu != null ? p.lu * 1000 : Date.parse(p.last_updated || p.last_changed),
        v: parseFloat(p.s != null ? p.s : p.state),
      }))
      .filter((p) => !isNaN(p.t) && !isNaN(p.v))
      .sort((a, b) => a.t - b.t);
  }

  _renderPopup() {
    const p = this._popup;
    if (!p || !this._hass) return;
    const limits = this._limits();
    const extras = (this._config.extra_entities || []).filter(Boolean);
    const sig = JSON.stringify([
      limits.map((l) => [l.pct, l.status, l.resetText, l.elapsed && Math.round(l.elapsed * 1000)]),
      extras.map((e) => this._hass.states[e]?.state),
      Object.keys(this._hist).map((k) => this._hist[k].length),
    ]);
    if (sig === this._popupSig) return;
    this._popupSig = sig;

    const oldDlg = p.root.querySelector('.dlg');
    const scroll = oldDlg ? oldDlg.scrollTop : 0;
    const firstOpen = !oldDlg;

    const extrasHtml = extras.length
      ? `<div class="sec">
           <div class="sec-title">Weitere Werte</div>
           ${extras
             .map((id) => {
               const st = this._hass.states[id];
               const name = st?.attributes?.friendly_name || id;
               let val = st ? st.state : 'nicht gefunden';
               const unit = st?.attributes?.unit_of_measurement || '';
               if (st && st.attributes?.device_class === 'timestamp') {
                 const t = Date.parse(st.state);
                 if (!isNaN(t)) val = cnkFmtWhen(t);
               } else if (st && !isNaN(parseFloat(val)) && isFinite(val)) {
                 val = cnkFmtNum(parseFloat(val), Number(val) % 1 ? 2 : 0) + (unit ? ` ${unit}` : '');
               } else if (unit) {
                 val += ` ${unit}`;
               }
               return `<div class="ex" data-id="${cnkEsc(id)}"><span>${cnkEsc(name)}</span><span class="exv">${cnkEsc(val)}</span></div>`;
             })
             .join('')}
         </div>`
      : '';

    p.root.innerHTML = `
      <style>${CNK_POPUP_CSS}</style>
      <div class="bd ${firstOpen ? 'opening' : ''}" style="${this._themeVars(limits)}">
        <div class="dlg" role="dialog" aria-modal="true">
          <div class="top">
            <span class="ico">${this._iconHtml()}</span>
            <span class="title">${cnkEsc(this._config.title)}</span>
            <button class="x" aria-label="Schlie\u00dfen">
              <svg viewBox="0 0 24 24"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="grid">
            ${limits.map((l) => this._popupLimitHtml(l)).join('')}
          </div>
          ${extrasHtml}
          <div class="legend"><span class="lg-mark"></span> Strich = Stand bei gleichm\u00e4\u00dfigem Verbrauch bis zum Reset</div>
        </div>
      </div>`;

    const dlg = p.root.querySelector('.dlg');
    dlg.scrollTop = scroll;
    p.root.querySelector('.bd').addEventListener('click', (e) => {
      if (e.target.classList.contains('bd')) this._closePopup();
    });
    p.root.querySelector('.x').addEventListener('click', () => this._closePopup());
    this._bindClicks(p.root);
    this._bindTips(p.root);
  }

  /* ----- Klick-Ziele ----- */

  _bindClicks(root) {
    root.querySelectorAll('[data-id]').forEach((el) =>
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        cnkFire(this, 'hass-more-info', { entityId: el.dataset.id });
      })
    );
    root.querySelectorAll('[data-hist]').forEach((el) =>
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this._openHistory(el.dataset.hist, el.dataset.range || 'window');
      })
    );
  }

  _popupLimitHtml(l) {
    const now = Date.now();
    const has = !isNaN(l.pct);
    const w = has ? cnkClamp(l.pct, 0, 100) : 0;
    const mark = l.elapsed != null ? `<div class="mark" style="left:${(l.elapsed * 100).toFixed(2)}%"></div>` : '';
    const resetId = this._config[`${l.prefix}_reset_entity`];

    let tempo = '\u2013';
    let tempoSub = '';
    if (has && l.elapsed != null && l.elapsed > 0.02) {
      const r = l.pct / (l.elapsed * 100);
      tempo = `${cnkFmtNum(r, 1)}\u00d7`;
      tempoSub = r < 0.95 ? 'langsamer als Plan' : r <= 1.05 ? 'im Plan' : 'schneller als Plan';
    }

    const hist = `data-hist="${l.prefix}"`;
    const resetAct = resetId ? `data-id="${cnkEsc(resetId)}"` : hist;

    const stats = [
      ['Verbraucht', has ? `${cnkFmtNum(l.pct)} %` : '\u2013', '', hist],
      ['\u00dcbrig', has ? `${cnkFmtNum(Math.max(0, 100 - l.pct))} %` : '\u2013', '', hist],
      ['Zeit vergangen', l.elapsed != null ? `${cnkFmtNum(l.elapsed * 100)} %` : '\u2013', l.reset ? `noch ${cnkFmtDur(l.reset - now)}` : '', resetAct],
      ['Tempo', tempo, tempoSub, `${hist} data-range="24h"`],
      ['Prognose', l.proj != null ? `${cnkFmtNum(Math.min(l.proj, 999))} %` : '\u2013', l.proj != null ? (l.proj <= 100 ? 'bis Reset, reicht' : 'bis Reset, reicht nicht') : '', hist],
      ['Reset', l.reset ? cnkFmtWhen(l.reset) : '\u2013', l.reset ? `in ${cnkFmtDur(l.reset - now)}` : '', resetAct],
    ];

    return `
      <div class="sec lim">
        <div class="lim-head">
          <span class="name click-t" data-id="${cnkEsc(l.entity)}">${cnkEsc(l.name)}</span>
          <span class="big click-t" ${hist} style="color:${l.color}">${has ? cnkFmtNum(l.pct) + ' %' : '\u2013'}</span>
        </div>
        <div class="bar click-b" ${hist}><div class="fill" style="width:${w}%;background:${l.color}"></div>${mark}</div>
        <div class="status" style="color:${l.color}">${cnkEsc(l.status || '')}</div>
        <div class="stats">
          ${stats
            .map(
              ([k, v, s, act]) => `
            <div class="stat click" ${act}>
              <div class="k">${k}</div>
              <div class="v">${cnkEsc(v)}</div>
              ${s ? `<div class="s">${cnkEsc(s)}</div>` : ''}
            </div>`
            )
            .join('')}
        </div>
        ${this._dayHtml(l)}
        ${this._chartHtml(l)}
      </div>`;
  }

  /* Tageslimit: Das Limit wird ab Fensterstart (Reset) gleichm\u00e4\u00dfig auf die Tage des Fensters verteilt, z. B. Woche = 7 Tage = 14,3 % pro Tag. Nur Limits ab 24 h. */
  _dayHtml(l) {
    if (l.windowMs < 86400000 || isNaN(l.pct) || !l.reset) return '';
    const now = Date.now();
    const DAY = 86400000;
    const total = l.windowMs / DAY;
    const perDay = 100 / total;
    const start = l.reset - l.windowMs;
    const idx = cnkClamp(Math.floor((now - start) / DAY), 0, Math.ceil(total) - 1);
    const dayStart = start + idx * DAY;
    const hist = `data-hist="${l.prefix}" data-range="tag"`;
    let base = null;
    let geschaetzt = false;
    if (idx === 0) base = 0; // erster Tag: alles seit dem Reset geh\u00f6rt zu heute
    else {
      const pts = this._hist[l.entity];
      if (pts) {
        for (const p of pts) if (p.t <= dayStart) base = p.v;
        if (base == null) {
          // Der Verlauf beginnt erst nach Tagesbeginn (z. B. nach dem Umstieg auf einen neuen Sensor):
          // Stand um Tagesbeginn gleichm\u00e4\u00dfig aus dem Verbrauch seit dem Reset sch\u00e4tzen.
          const span = now - start;
          base = span > 0 ? l.pct * cnkClamp((dayStart - start) / span, 0, 1) : 0;
          geschaetzt = true;
        }
      }
    }
    const allowed = Math.min(100, perDay * (idx + 1)); // bis Ende heute insgesamt erlaubt
    const stats = [['Tageslimit', `${cnkFmtNum(perDay, 1)} %`, `100 % \u00f7 ${cnkFmtNum(total, total % 1 ? 1 : 0)} Tage \u00b7 Tag ${idx + 1}`]];
    const nextStart = Math.min(dayStart + DAY, l.reset);
    const newDay = `Neuer Tag ${cnkFmtWhen(nextStart)} \u00b7 in ${cnkFmtDur(nextStart - now)}`;
    let verdict = '';
    let vcol = 'var(--cnk-sub)';
    let barW = null;
    let barPct = null;
    if (base != null) {
      const used = Math.max(0, l.pct - (l.pct < base ? 0 : base));
      const left = perDay - used;
      const r = used / perDay;
      if (geschaetzt) { verdict = 'Verlauf unvollst\u00e4ndig \u2013 Wert gesch\u00e4tzt'; vcol = 'var(--cnk-sub)'; }
      else if (r <= 0.8) { verdict = 'Im Tageslimit \u2013 alles gut'; vcol = this._col('ok_color', CNK_COLORS.ok); }
      else if (r <= 1) { verdict = 'Tageslimit fast erreicht \u2013 etwas langsamer machen'; vcol = this._col('warn_color', CNK_COLORS.warn); }
      else { verdict = 'Tageslimit \u00fcberschritten \u2013 langsamer machen'; vcol = this._col('bad_color', CNK_COLORS.bad); }
      barW = cnkClamp(r * 100, 0, 100);
      barPct = r * 100;
      const ca = geschaetzt ? '\u2248 ' : '';
      stats.push(['Heute verbraucht', `${ca}${cnkFmtNum(used, 1)} %`, geschaetzt ? 'gesch\u00e4tzt (Verlauf fehlt)' : `${cnkFmtNum(Math.min(r * 100, 999))} % vom Tageslimit`]);
      stats.push([left >= 0 ? 'Heute noch' : 'Heute dr\u00fcber', `${ca}${cnkFmtNum(Math.abs(left), 1)} %`, left >= 0 ? 'bis zum Tageslimit' : 'mehr als geplant']);
    } else {
      stats.push(['Heute verbraucht', '\u2013', 'Verlauf l\u00e4dt \u2026']);
    }
    const gesamt = allowed - l.pct;
    stats.push([gesamt >= 0 ? 'Puffer gesamt' : 'Minus gesamt', `${cnkFmtNum(Math.abs(gesamt), 1)} %`, `bis heute Abend erlaubt: ${cnkFmtNum(allowed, 1)} %`]);
    return `
        <div class="day-t">Tageslimit</div>
        ${verdict ? `<div class="status" style="color:${vcol};margin-bottom:8px">${cnkEsc(verdict)}</div>` : ''}
        ${barW != null ? `<div class="day-bar"><span style="color:${vcol}">${cnkFmtNum(Math.min(barPct, 999))} % vom Tageslimit</span><span>${cnkEsc(newDay)}</span></div>
        <div class="bar click-b" ${hist} style="margin:0 0 10px"><div class="fill" style="width:${barW.toFixed(1)}%;background:${vcol}"></div></div>` : `<div class="day-bar"><span></span><span>${cnkEsc(newDay)}</span></div>`}
        <div class="stats">
          ${stats
            .map(
              ([k, v, s]) => `
            <div class="stat click" ${hist}>
              <div class="k">${k}</div>
              <div class="v">${cnkEsc(v)}</div>
              <div class="s">${cnkEsc(s)}</div>
            </div>`
            )
            .join('')}
        </div>`;
  }

  _chartHtml(l) {
    const pts = this._hist[l.entity];
    if (!pts) return `<div class="chart-load">Lade Verlauf \u2026</div>`;
    const now = Date.now();
    const end = l.reset && l.reset > now ? l.reset : now;
    const start = end - l.windowMs;
    return `<div class="chart-wrap click-b" data-hist="${l.prefix}">${this._chartCore(`p-${l.prefix}`, pts, l.pct, start, end, l.color, true, 130)}</div>
      <div class="xl"><span>${cnkFmtWhen(start)}</span><span>${l.reset ? 'Reset ' + cnkFmtWhen(end) : 'jetzt'}</span></div>`;
  }

  /* Gemeinsamer Graph: Treppenlinie, Fl\u00e4che, Raster, optional Plan-Linie, Jetzt-Linie, Tooltip */
  _chartCore(key, pts, pct, start, end, color, plan, height) {
    const now = Date.now();
    const W = 600;
    const H = 140;
    const X = (t) => cnkClamp(((t - start) / (end - start)) * W, 0, W).toFixed(1);
    const Y = (v) => (H - (cnkClamp(v, 0, 100) / 100) * H).toFixed(1);

    let startVal = 0;
    const before = pts.filter((p) => p.t <= start);
    if (before.length) startVal = before[before.length - 1].v;
    else if (pts.length) startVal = pts[0].v;
    const data = pts.filter((p) => p.t > start && p.t <= now);

    let d = `M0,${Y(startVal)}`;
    for (const p of data) d += ` H${X(p.t)} V${Y(p.v)}`;
    if (!isNaN(pct)) d += ` H${X(now)} V${Y(pct)}`;
    else d += ` H${X(now)}`;
    const nowX = X(now);
    const area = `${d} V${H} H0 Z`;
    const gid = `g-${key}`;

    // Daten f\u00fcr Tooltip merken
    const tip = [{ t: start, v: startVal }, ...data];
    if (!isNaN(pct)) tip.push({ t: now, v: pct });
    this._tipData = this._tipData || {};
    this._tipData[key] = { pts: tip, start, end, now, color };

    return `
      <div class="chart" data-tip="${key}" style="height:${height}px">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <defs>
            <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${color}" stop-opacity=".35"/>
              <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
            </linearGradient>
          </defs>
          ${[25, 50, 75].map((g) => `<line x1="0" x2="${W}" y1="${Y(g)}" y2="${Y(g)}" class="gl"/>`).join('')}
          ${plan ? `<line x1="0" y1="${H}" x2="${W}" y2="0" class="plan"/>` : ''}
          <path d="${area}" fill="url(#${gid})"/>
          <path d="${d}" class="ln" style="stroke:${color}"/>
          ${Number(nowX) < W ? `<line x1="${nowX}" x2="${nowX}" y1="0" y2="${H}" class="now"/>` : ''}
        </svg>
        <div class="yl"><span>100 %</span><span>50 %</span><span>0 %</span></div>
        <div class="cur"></div>
        <div class="dot"></div>
        <div class="tip"></div>
      </div>`;
  }

  _bindTips(root) {
    root.querySelectorAll('.chart[data-tip]').forEach((el) => {
      const info = this._tipData && this._tipData[el.dataset.tip];
      if (!info) return;
      const svg = el.querySelector('svg');
      const cur = el.querySelector('.cur');
      const dot = el.querySelector('.dot');
      const tip = el.querySelector('.tip');
      const hide = () => el.classList.remove('hover');
      const move = (e) => {
        const r = svg.getBoundingClientRect();
        if (!r.width) return;
        const f = cnkClamp((e.clientX - r.left) / r.width, 0, 1);
        let t = info.start + f * (info.end - info.start);
        if (t > info.now) t = info.now;
        let v = info.pts[0] ? info.pts[0].v : NaN;
        for (const p of info.pts) {
          if (p.t <= t) v = p.v;
          else break;
        }
        if (isNaN(v)) return hide();
        const x = ((t - info.start) / (info.end - info.start)) * r.width + (r.left - el.getBoundingClientRect().left);
        const y = r.height - (cnkClamp(v, 0, 100) / 100) * r.height + (r.top - el.getBoundingClientRect().top);
        cur.style.left = `${x}px`;
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        dot.style.background = info.color;
        tip.textContent = `${cnkFmtWhen(t)} \u00b7 ${cnkFmtNum(v)} %`;
        const tw = tip.offsetWidth || 120;
        tip.style.left = `${cnkClamp(x - tw / 2, 0, el.clientWidth - tw)}px`;
        el.classList.add('hover');
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerdown', move);
      el.addEventListener('pointerleave', hide);
    });
  }

  /* ----- Verlaufs-Pop-up ----- */

  _histRange(l, range) {
    const now = Date.now();
    if (range === 'window' || range === 'tag') {
      const end = l.reset && l.reset > now ? l.reset : now;
      return { start: end - l.windowMs, end, plan: range === 'window' };
    }
    const ms = { '24h': 86400000, '7d': 604800000, '30d': 2592000000 }[range] || 86400000;
    return { start: now - ms, end: now, plan: false };
  }

  _openHistory(prefix, range = 'window') {
    const l = this._limits().find((x) => x.prefix === prefix);
    if (!l) return;
    this._closeHistory(true);
    const wrap = document.createElement('div');
    wrap.style.position = 'relative';
    wrap.style.zIndex = '10000';
    const root = wrap.attachShadow({ mode: 'open' });
    document.body.appendChild(wrap);
    const h = { wrap, root, prefix, range, data: null, sig: '' };
    this._hpop = h;
    h.esc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this._closeHistory();
      }
    };
    document.addEventListener('keydown', h.esc, true);
    this._renderHistory(true);
    this._loadHistoryRange();
  }

  _closeHistory(instant) {
    const h = this._hpop;
    if (!h) return;
    this._hpop = null;
    document.removeEventListener('keydown', h.esc, true);
    const bd = h.root.querySelector('.bd');
    if (bd && !instant) {
      bd.classList.add('closing');
      setTimeout(() => h.wrap.remove(), 180);
    } else {
      h.wrap.remove();
    }
  }

  async _loadHistoryRange() {
    const h = this._hpop;
    if (!h) return;
    const l = this._limits().find((x) => x.prefix === h.prefix);
    if (!l) return;
    const r = this._histRange(l, h.range);
    h.data = null;
    this._renderHistory(true);
    let data = [];
    try {
      data = await this._loadHistory(l.entity, r.start);
    } catch (e) {
      data = [];
    }
    if (this._hpop !== h) return;
    h.data = data;
    this._renderHistory(true);
  }

  _renderHistory(force) {
    const h = this._hpop;
    if (!h || !this._hass) return;
    const l = this._limits().find((x) => x.prefix === h.prefix);
    if (!l) return this._closeHistory(true);
    const sig = JSON.stringify([l.pct, l.color, h.range, h.data && h.data.length]);
    if (!force && sig === h.sig) return;
    h.sig = sig;

    const r = this._histRange(l, h.range);
    const now = Date.now();
    const ranges = [
      ['window', `Fenster (${cnkFmtDur(l.windowMs)})`],
      ...(l.windowMs >= 86400000 ? [['tag', 'Tageslimit']] : []),
      ['24h', '24 Std'],
      ['7d', '7 Tage'],
      ['30d', '30 Tage'],
    ];

    // Kennzahlen im gew\u00e4hlten Zeitraum
    let stats = '';
    if (h.data) {
      const inRange = h.data.filter((p) => p.t >= r.start - 1 && p.t <= now).map((p) => p.v);
      if (!isNaN(l.pct)) inRange.push(l.pct);
      if (inRange.length) {
        const min = Math.min(...inRange);
        const max = Math.max(...inRange);
        const avg = inRange.reduce((a, b) => a + b, 0) / inRange.length;
        let resets = 0;
        for (let i = 1; i < inRange.length; i++) if (inRange[i] < inRange[i - 1] - 5) resets++;
        const items = [
          ['Aktuell', isNaN(l.pct) ? '\u2013' : `${cnkFmtNum(l.pct)} %`],
          ['Minimum', `${cnkFmtNum(min)} %`],
          ['Maximum', `${cnkFmtNum(max)} %`],
          ['Durchschnitt', `${cnkFmtNum(avg)} %`],
          ['Resets im Zeitraum', `${resets}`],
          ['Messpunkte', `${h.data.length}`],
        ];
        stats = `<div class="stats">${items
          .map(([k, v]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`)
          .join('')}</div>`;
      }
    }

    const chart = h.data && h.range === 'tag'
      ? this._dayDetailHtml(l, h.data, r)
      : h.data
      ? `${this._chartCore(`h-${l.prefix}`, h.data, l.pct, r.start, r.end, l.color, r.plan, 240)}
         <div class="xl">${this._xTicks(r.start, r.end, h.range)}</div>`
      : `<div class="chart-load" style="height:240px;display:flex;align-items:center;justify-content:center">Lade Verlauf \u2026</div>`;

    const firstOpen = !h.root.querySelector('.dlg');
    h.root.innerHTML = `
      <style>${CNK_POPUP_CSS}</style>
      <div class="bd ${firstOpen ? 'opening' : ''}" style="${this._themeVars(this._limits())}">
        <div class="dlg hist">
          <div class="top">
            <span class="ico">${this._iconHtml()}</span>
            <span class="title">${cnkEsc(l.name)} \u00b7 Verlauf</span>
            <button class="x" aria-label="Schlie\u00dfen">
              <svg viewBox="0 0 24 24"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="ranges">
            ${ranges
              .map(([k, t]) => `<button class="rg ${k === h.range ? 'on' : ''}" data-r="${k}">${t}</button>`)
              .join('')}
            <span class="sp"></span>
            <button class="rg" data-more="${cnkEsc(l.entity)}">Details</button>
          </div>
          <div class="sec">
            ${chart}
          </div>
          ${stats ? `<div class="sec">${stats}</div>` : ''}
          ${r.plan ? '<div class="legend"><span class="lg-dash"></span> gestrichelt = gleichm\u00e4\u00dfiger Verbrauch bis zum Reset</div>' : ''}
        </div>
      </div>`;

    h.root.querySelector('.bd').addEventListener('click', (e) => {
      if (e.target.classList.contains('bd')) this._closeHistory();
    });
    h.root.querySelector('.x').addEventListener('click', () => this._closeHistory());
    h.root.querySelectorAll('[data-r]').forEach((b) =>
      b.addEventListener('click', () => {
        if (h.range === b.dataset.r) return;
        h.range = b.dataset.r;
        this._loadHistoryRange();
      })
    );
    h.root.querySelector('[data-more]').addEventListener('click', () =>
      cnkFire(this, 'hass-more-info', { entityId: l.entity })
    );
    this._bindTips(h.root);
  }

  /* Tageslimit-Detail: je Tag des Fensters, wie viel verbraucht wurde (aus dem Verlauf) gegen das Tageslimit. */
  _dayDetailHtml(l, pts, r) {
    const DAY = 86400000;
    const now = Date.now();
    const total = l.windowMs / DAY;
    const perDay = 100 / total;
    const start = r.end - l.windowMs;
    const n = Math.ceil(total);
    const valAt = (t) => {
      let v = null;
      for (const p of pts) if (p.t <= t) v = p.v;
      return v;
    };
    const dayName = (t) => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
    const rows = [];
    let sum = 0;
    let known = 0;
    for (let i = 0; i < n; i++) {
      const ds = start + i * DAY;
      const de = Math.min(ds + DAY, r.end);
      if (ds > now) break;
      const isToday = now < de;
      let a = i === 0 ? 0 : valAt(ds);
      const b = isToday ? l.pct : valAt(de);
      let est = false;
      if (a == null && isToday && b != null) {
        // Verlauf beginnt erst nach Tagesbeginn: Stand gleichm\u00e4\u00dfig sch\u00e4tzen
        a = l.pct * cnkClamp((ds - start) / Math.max(1, now - start), 0, 1);
        est = true;
      }
      let used = null;
      if (a != null && b != null) used = Math.max(0, b - a);
      if (used != null) { sum += used; known++; }
      const ratio = used == null ? null : used / perDay;
      const col = ratio == null ? 'var(--cnk-sub)' : ratio <= 0.8 ? this._col('ok_color', CNK_COLORS.ok) : ratio <= 1 ? this._col('warn_color', CNK_COLORS.warn) : this._col('bad_color', CNK_COLORS.bad);
      rows.push(`<div class="dd-row ${isToday ? 'today' : ''}">
        <span class="dd-d">${cnkEsc(dayName(ds))}${isToday ? ' \u00b7 heute' : ''}</span>
        <span class="dd-bar"><span class="dd-fill" style="width:${ratio == null ? 0 : cnkClamp(ratio * 50, 0, 100).toFixed(1)}%;background:${col}"></span><span class="dd-lim"></span></span>
        <span class="dd-v" style="color:${col}">${used == null ? '\u2013' : (est ? '\u2248 ' : '') + cnkFmtNum(used, 1) + ' %'}</span>
      </div>`);
    }
    const rest = Math.max(0, 100 - l.pct);
    const daysLeft = Math.max(0, (r.end - now) / DAY);
    const perLeft = daysLeft > 0 ? rest / daysLeft : 0;
    const items = [
      ['Tageslimit', `${cnkFmtNum(perDay, 1)} %`, `100 % \u00f7 ${cnkFmtNum(total, total % 1 ? 1 : 0)} Tage`],
      ['Rest der Woche', `${cnkFmtNum(rest, 1)} %`, `noch ${cnkFmtNum(daysLeft, 1)} Tage`],
      ['Pro Tag bis Reset', `${cnkFmtNum(perLeft, 1)} %`, perLeft > perDay ? 'mehr als das Tageslimit' : 'im Tageslimit'],
    ];
    const missing = known < rows.length;
    return `<div class="stats">${items.map(([k, v, sub]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${cnkEsc(sub)}</div></div>`).join('')}</div>
      <div class="day-t" style="margin-top:12px">Verbrauch je Tag</div>
      <div class="dd">${rows.join('')}</div>
      <div class="legend"><span class="dd-limk"></span> Strich = Tageslimit${missing ? ' \u00b7 \u2013 = f\u00fcr diesen Tag fehlt der Verlauf' : ''}</div>`;
  }

  _xTicks(start, end, range) {
    const n = 5;
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = start + ((end - start) * i) / (n - 1);
      const d = new Date(t);
      let lbl;
      if (range === '24h' || (range === 'window' && end - start <= 86400000)) {
        lbl = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      } else if (range === '30d') {
        lbl = d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
      } else {
        lbl = cnkFmtWhen(t);
      }
      out.push(`<span>${lbl}</span>`);
    }
    return out.join('');
  }
}

/* ---------- Styles ---------- */

const CNK_CARD_CSS = `
  :host { display: block; height: 100%; }
  ha-card {
    --s: 1;
    height: 100%;
    box-sizing: border-box;
    overflow: hidden;
    cursor: pointer;
    border-radius: var(--ha-card-border-radius, 16px);
    background: var(--cnk-kachel);
    transition: transform .12s ease;
    -webkit-tap-highlight-color: transparent;
  }
  ha-card:active { transform: scale(.985); }
  .inner {
    padding: calc(var(--s) * 16px) calc(var(--s) * 18px) calc(var(--s) * 16px);
    box-sizing: border-box;
  }
  .head {
    display: flex; align-items: center;
    gap: calc(var(--s) * 10px);
    margin-bottom: calc(var(--s) * 14px);
  }
  .ico { display: flex; color: var(--cnk-accent); }
  .ico svg, .ico ha-icon { width: calc(var(--s) * 26px); height: calc(var(--s) * 26px); --mdc-icon-size: calc(var(--s) * 26px); }
  .title {
    font-size: calc(var(--s) * 17px); font-weight: 600; line-height: 1.25;
    color: var(--cnk-text);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .limit + .limit { margin-top: calc(var(--s) * 16px); }
  .row {
    display: flex; justify-content: space-between; align-items: baseline;
    gap: calc(var(--s) * 8px);
    font-size: calc(var(--s) * 14.5px); font-weight: 600; line-height: 1.3;
    color: var(--cnk-text);
  }
  .name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pct {
    white-space: nowrap; font-variant-numeric: tabular-nums;
    padding: 0 calc(var(--s) * 6px); margin-right: calc(var(--s) * -6px);
    border-radius: calc(var(--s) * 8px);
    transition: background .15s;
  }
  .pct:hover { background: rgba(127, 127, 127, .18); }
  .bar {
    position: relative;
    height: calc(var(--s) * 8px);
    margin: calc(var(--s) * 8px) 0 calc(var(--s) * 7px);
    border-radius: 999px;
    background: var(--cnk-track);
  }
  .fill {
    position: absolute; left: 0; top: 0; bottom: 0;
    border-radius: 999px;
    transition: width .6s ease, background .3s;
  }
  .mark {
    position: absolute;
    top: calc(var(--s) * -3px); bottom: calc(var(--s) * -3px);
    width: 2px; margin-left: -1px;
    border-radius: 1px;
    background: var(--cnk-marker);
    opacity: .9;
  }
  .sub {
    font-size: calc(var(--s) * 12px); line-height: 1.35;
    color: var(--cnk-sub);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .sub.st { margin-top: calc(var(--s) * 5px); }
  .compact .sub.st { display: none; }
  .compact .limit + .limit { margin-top: calc(var(--s) * 12px); }
  .mini .sub { display: none; }
  .mini .head { margin-bottom: calc(var(--s) * 10px); }
  .mini .limit + .limit { margin-top: calc(var(--s) * 10px); }
  .mini .bar { margin-bottom: 0; }
  .empty { font-size: calc(var(--s) * 13px); color: var(--cnk-sub); }
`;

const CNK_POPUP_CSS = `
  .bd {
    position: fixed; inset: 0;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0, 0, 0, .55);
    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif));
    color: var(--cnk-text);
    z-index: 9999;
  }
  .bd.opening { animation: fade .18s ease; }
  .bd.opening .dlg { animation: pop .2s ease; }
  .bd.closing { animation: fade .18s ease reverse forwards; }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes pop { from { transform: scale(.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  .dlg {
    width: min(94vw, 860px);
    max-height: 90vh;
    overflow: auto;
    box-sizing: border-box;
    padding: 20px 22px 18px;
    border-radius: 22px;
    background: var(--cnk-pop);
    border: 1px solid rgba(127, 127, 127, .18);
    box-shadow: 0 20px 60px rgba(0, 0, 0, .5);
  }
  .top { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
  .ico { display: flex; color: var(--cnk-accent); }
  .ico svg, .ico ha-icon { width: 30px; height: 30px; --mdc-icon-size: 30px; }
  .title { font-size: 20px; font-weight: 600; flex: 1; }
  .x {
    width: 38px; height: 38px; border-radius: 50%;
    border: none; cursor: pointer;
    background: rgba(127, 127, 127, .16); color: var(--cnk-text);
    display: flex; align-items: center; justify-content: center;
  }
  .x:hover { background: rgba(127, 127, 127, .28); }
  .x svg { width: 20px; height: 20px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; align-items: stretch; }
  .sec {
    background: var(--cnk-blockbg, rgba(127, 127, 127, .08));
    border: 1px solid rgba(127, 127, 127, .12);
    border-radius: 16px;
    padding: 14px 16px;
  }
  .grid > .sec { margin: 0; }
  .grid + .sec { margin-top: 14px; }
  .sec-title { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
  .lim-head { display: flex; justify-content: space-between; align-items: baseline; cursor: pointer; }
  .lim-head .name { font-size: 15px; font-weight: 600; }
  .big { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .bar { position: relative; height: 10px; border-radius: 999px; background: var(--cnk-track); margin: 10px 0 8px; }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; }
  .mark { position: absolute; top: -4px; bottom: -4px; width: 2px; margin-left: -1px; border-radius: 1px; background: var(--cnk-marker); }
  .day-bar { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--cnk-sub); margin-bottom: 4px; font-variant-numeric: tabular-nums; }
  .day-bar span:first-child { font-weight: 600; }
  .dd { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
  .dd-row { display: grid; grid-template-columns: 96px 1fr 58px; align-items: center; gap: 8px; font-size: 12px; font-variant-numeric: tabular-nums; }
  .dd-row.today .dd-d { font-weight: 600; }
  .dd-d { color: var(--cnk-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dd-bar { position: relative; height: 10px; border-radius: 6px; background: rgba(127, 127, 127, .18); overflow: hidden; }
  .dd-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; }
  .dd-lim { position: absolute; left: 50%; top: -2px; bottom: -2px; width: 2px; background: var(--cnk-text, #fff); opacity: .7; }
  .dd-v { text-align: right; font-weight: 600; }
  .dd-limk { display: inline-block; width: 2px; height: 10px; background: var(--cnk-text, #fff); opacity: .7; vertical-align: middle; margin-right: 4px; }
  .day-t { font-size: 12px; font-weight: 600; color: var(--cnk-sub); text-transform: uppercase; letter-spacing: .05em; margin: 2px 0 6px; }
  .status { font-size: 13px; font-weight: 500; margin-bottom: 12px; min-height: 1em; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
  .stat { background: var(--cnk-blockbg, rgba(127, 127, 127, .08)); border-radius: 12px; padding: 8px 10px; min-width: 0; }
  .stat .k { font-size: 11px; color: var(--cnk-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .stat .v { font-size: 15px; font-weight: 600; margin-top: 2px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .stat .s { font-size: 11px; color: var(--cnk-sub); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .chart { position: relative; height: 130px; padding-left: 38px; margin-top: 24px; }
  .chart svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .gl { stroke: rgba(127, 127, 127, .18); stroke-width: 1; vector-effect: non-scaling-stroke; }
  .plan { stroke: var(--cnk-sub); stroke-width: 1.2; stroke-dasharray: 5 5; opacity: .6; vector-effect: non-scaling-stroke; }
  .ln { fill: none; stroke-width: 2.2; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .now { stroke: var(--cnk-text); stroke-width: 1; opacity: .5; stroke-dasharray: 2 3; vector-effect: non-scaling-stroke; }
  .yl {
    position: absolute; left: 0; top: -6px; bottom: -6px;
    display: flex; flex-direction: column; justify-content: space-between;
    font-size: 10px; color: var(--cnk-sub);
  }
  .xl { display: flex; justify-content: space-between; padding-left: 38px; margin-top: 6px; font-size: 11px; color: var(--cnk-sub); }
  .click, .click-t, .click-b { cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .click { transition: background .15s, transform .1s; }
  .click:hover { background: rgba(127, 127, 127, .17); }
  .click:active { transform: scale(.97); }
  .click-t { border-radius: 8px; padding: 0 6px; margin: 0 -6px; transition: background .15s; }
  .click-t:hover { background: rgba(127, 127, 127, .17); }
  .click-b { transition: filter .15s; }
  .click-b:hover { filter: brightness(1.15); }
  .lim-head { cursor: default; }
  .cur { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--cnk-text); opacity: 0; pointer-events: none; }
  .dot { position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; border: 2px solid var(--cnk-bg); opacity: 0; pointer-events: none; }
  .tip {
    position: absolute; top: -30px; padding: 3px 8px; border-radius: 8px;
    background: rgba(20, 20, 20, .92); color: #fff; font-size: 11px; white-space: nowrap;
    opacity: 0; pointer-events: none;
  }
  .chart.hover .cur { opacity: .35; }
  .chart.hover .dot, .chart.hover .tip { opacity: 1; }
  .chart { touch-action: pan-y; }
  .dlg.hist { width: min(94vw, 900px); }
  .dlg.hist .chart { margin-top: 30px; }
  .ranges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
  .ranges .sp { flex: 1; }
  .rg {
    border: none; cursor: pointer; font: inherit; font-size: 13px; font-weight: 500;
    padding: 7px 14px; border-radius: 999px;
    background: rgba(127, 127, 127, .14); color: var(--cnk-text);
    transition: background .15s;
  }
  .rg:hover { background: rgba(127, 127, 127, .26); }
  .rg.on { background: var(--cnk-akzent, var(--cnk-accent)); color: var(--cnk-akzent-text, #fff); }
  .lg-dash { width: 16px; height: 0; border-top: 1px dashed var(--cnk-sub); }
  .chart-load { font-size: 12px; color: var(--cnk-sub); padding: 20px 0; text-align: center; }
  .ex {
    display: flex; justify-content: space-between; gap: 12px;
    padding: 8px 0; font-size: 14px; cursor: pointer;
    border-top: 1px solid rgba(127, 127, 127, .14);
  }
  .ex:first-of-type { border-top: none; }
  .exv { font-weight: 600; white-space: nowrap; }
  .legend { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 11px; color: var(--cnk-sub); }
  .lg-mark { width: 2px; height: 12px; background: var(--cnk-marker); border-radius: 1px; }
  @media (max-width: 520px) {
    .dlg { padding: 16px 14px; border-radius: 18px; }
    .grid { grid-template-columns: 1fr; }
    .stats { grid-template-columns: repeat(2, 1fr); }
    .big { font-size: 24px; }
  }
`;

/* ---------- Editor ---------- */

const CNK_LABELS = {
  title: 'Titel',
  icon: 'Symbol (leer = Claude-Funken)',
  popup: 'Pop-up beim Klick \u00f6ffnen',
  session_name: 'Name',
  session_entity: 'Nutzung in % (Sensor)',
  session_reset_entity: 'Reset-Zeitpunkt (Sensor)',
  session_window: 'Zeitfenster',
  week_name: 'Name',
  week_entity: 'Nutzung in % (Sensor)',
  week_reset_entity: 'Reset-Zeitpunkt (Sensor)',
  week_window: 'Zeitfenster',
  extra_name: 'Name',
  extra_entity: 'Nutzung in % (Sensor, leer = ausgeblendet)',
  extra_reset_entity: 'Reset-Zeitpunkt (Sensor)',
  extra_window: 'Zeitfenster',
  accent_color: 'Symbolfarbe',
  ok_color: 'Farbe: reicht',
  warn_color: 'Farbe: Warnung',
  bad_color: 'Farbe: kritisch',
  warn_threshold: 'Warnung ab',
  bad_threshold: 'Kritisch ab',
  track_color: 'Balken-Hintergrund',
  marker_color: 'Plan-Strich',
  background_color: 'Kartenhintergrund',
  text_color: 'Textfarbe',
  secondary_text_color: 'Textfarbe klein',
  gradient: 'Farbverlauf anzeigen',
  gradient_mode: 'Farbe des Verlaufs',
  gradient_color: 'Eigene Verlaufsfarbe',
  gradient_strength: 'St\u00e4rke',
  gradient_position: 'Position',
  extra_entities: 'Zus\u00e4tzliche Werte im Pop-up (z. B. Extra-Credits)',
};

const cnkLimitSchema = (p) => [
  { name: `${p}_name`, selector: { text: {} } },
  { name: `${p}_entity`, selector: { entity: { domain: 'sensor' } } },
  { name: `${p}_reset_entity`, selector: { entity: { domain: 'sensor' } } },
  { name: `${p}_window`, selector: { number: { min: 1, max: 720, step: 1, mode: 'box', unit_of_measurement: 'h' } } },
];

const CNK_SCHEMA = [
  { name: 'title', selector: { text: {} } },
  {
    type: 'grid',
    name: '',
    schema: [
      { name: 'icon', selector: { icon: {} } },
      { name: 'popup', selector: { boolean: {} } },
    ],
  },
  { type: 'expandable', name: '', flatten: true, title: 'Limit 1 \u00b7 Session', icon: 'mdi:timer-sand', expanded: true, schema: cnkLimitSchema('session') },
  { type: 'expandable', name: '', flatten: true, title: 'Limit 2 \u00b7 Woche', icon: 'mdi:calendar-week', schema: cnkLimitSchema('week') },
  { type: 'expandable', name: '', flatten: true, title: 'Limit 3 \u00b7 optional', icon: 'mdi:plus-circle-outline', schema: cnkLimitSchema('extra') },
  {
    type: 'expandable',
    name: '',
    flatten: true,
    title: 'Statusfarben',
    icon: 'mdi:palette-swatch-outline',
    schema: [
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'accent_color', selector: { color_rgb: {} } },
          { name: 'ok_color', selector: { color_rgb: {} } },
          { name: 'warn_color', selector: { color_rgb: {} } },
          { name: 'bad_color', selector: { color_rgb: {} } },
          { name: 'track_color', selector: { color_rgb: {} } },
          { name: 'marker_color', selector: { color_rgb: {} } },
          { name: 'text_color', selector: { color_rgb: {} } },
          { name: 'secondary_text_color', selector: { color_rgb: {} } },
        ],
      },
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'warn_threshold', selector: { number: { min: 0, max: 100, step: 1, mode: 'box', unit_of_measurement: '%' } } },
          { name: 'bad_threshold', selector: { number: { min: 0, max: 100, step: 1, mode: 'box', unit_of_measurement: '%' } } },
        ],
      },
    ],
  },
  {
    type: 'expandable',
    name: '',
    flatten: true,
    title: 'Pop-up',
    icon: 'mdi:open-in-app',
    schema: [{ name: 'extra_entities', selector: { entity: { multiple: true } } }],
  },
];

class ClaudeNutzungKarteEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
    else this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('hasos-box-form');
      this._form.computeLabel = (s) => CNK_LABELS[s.name] || s.name;
      this._form.computeHelper = (s) =>
        s.name.endsWith('_reset_entity')
          ? 'Zeitstempel-Sensor oder Restzeit in Minuten'
          : s.name === 'gradient_color'
          ? 'Nur bei Farbe des Verlaufs = Eigene Farbe'
          : s.name.endsWith('_color')
          ? 'leer = Standardfarbe'
          : s.name === 'warn_threshold'
          ? 'Ab diesem Wert wird der Balken orange'
          : s.name === 'bad_threshold'
          ? 'Ab diesem Wert wird der Balken rot'
          : s.name.endsWith('_window')
          ? 'L\u00e4nge des Limits: Session 5 h, Woche 168 h'
          : undefined;
      this._form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const v = e.detail.value, neu = { ...this._config };
        const namen = (l) => l.flatMap((x) => (x.schema ? namen(x.schema) : x.name ? [x.name] : []));
        namen(CNK_SCHEMA).forEach((k) => {
          const w = v[k];
          if (w === undefined || w === '' || JSON.stringify(w) === JSON.stringify(CNK_DEFAULTS[k])) delete neu[k];
          else neu[k] = w;
        });
        this._config = neu;
        cnkFire(this, 'config-changed', { config: this._config });
      });
      this.appendChild(this._form);
      /* Farben (einheitlich für alle HasOS-Karten) */
      this._farben = document.createElement('hasos-farben-editor');
      this._farben.addEventListener('farben-changed', (e) => {
        this._config = hfUebernehmen(this._config, e.detail.werte, CNK_FARBEN_OPT);
        cnkFire(this, 'config-changed', { config: this._config });
      });
      this.appendChild(hfBox(null, this._farben));
    }
    this._form.hass = this._hass;
    this._form.data = { ...CNK_DEFAULTS, ...this._config };
    this._form.schema = CNK_SCHEMA;
    this._farben.optionen = CNK_FARBEN_OPT;
    this._farben.hass = this._hass;
    this._farben.config = this._config;
  }
}

/* ---------- Registrierung ---------- */

if (!customElements.get('claude-nutzung-karte')) {
  hpAktivieren(ClaudeNutzungKarte, { nurKleiner: true });
  hfEinbetten(ClaudeNutzungKarte, { open: (k) => k._openPopup(), sperre: [[ClaudeNutzungKarte.prototype, '_closePopup', (p) => p]], zu: (k) => k._closePopup(), css: HF_EINB_CSS.bd });
  customElements.define('claude-nutzung-karte', ClaudeNutzungKarte);
}
if (!customElements.get('claude-nutzung-karte-editor')) {
  customElements.define('claude-nutzung-karte-editor', ClaudeNutzungKarteEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'claude-nutzung-karte')) {
  window.customCards.push({
    type: 'claude-nutzung-karte',
    name: 'Claude Nutzung',
    description: 'Session- und Wochen-Limit von Claude mit Prognose, Reset-Countdown und Verlauf im Pop-up.',
    preview: true,
  });
}

console.info(`%c CLAUDE-NUTZUNG-KARTE %c v${CNK_VERSION} `, 'background:#d97757;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px', 'background:#333;color:#fff;border-radius:0 3px 3px 0;padding:2px 4px');
