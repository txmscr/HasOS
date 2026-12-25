/*
 * Wetter Pop-up Karte – custom:wetter-popup-karte
 * Kachel: große Uhr, Datum, aktuelle Temperatur, animiertes Wettersymbol
 *         passt sich automatisch an, wenn die Karte kleiner gezogen wird
 * Pop-up: Kopfbereich, Stundenverlauf (Temperatur + Regen), nächste Tage, Details
 *         alles anklickbar: Verlaufsgraphen, Stunden-Details, Tages-Details
 * Alles über den visuellen Editor anpassbar.
 */
const WPK_VERSION = '1.10.5';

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
const WPK_TAG = 'wetter-popup-karte';

const WPK_DEFAULTS = {
  entity: '',
  name: '',
  temperatur_sensor: '',
  luftfeuchte_sensor: '',
  wind_sensor: '',
  luftdruck_sensor: '',
  sonnen_entitaet: 'sun.sun',
  zeitformat: '24',
  sekunden: false,
  datum_anzeigen: true,
  kachel_layout: 'standard',
  kachel_infos: true,
  partikel: true,
  animationen: true,
  auto_anpassen: true,
  kachel_hoehe: 180,
  uhr_groesse: 64,
  icon_groesse: 84,
  nachkommastellen: 0,
  popup_breite: 880,
  popup_bereiche: ['kopf', 'stunden', 'tage', 'details'],
  stunden: 24,
  stunden_regen: 'auto',
  tage: 7,
  verlauf_zeitraum: '24',
  details: ['gefuehlt', 'luftfeuchte', 'wind', 'luftdruck', 'uv', 'sichtweite', 'taupunkt', 'sonne'],
};

/* Messwerte, für die es einen Verlauf gibt */
const WPK_METRICS = {
  temperatur: { l: 'Temperatur', i: 'mdi:thermometer', attr: 'temperature', sensor: 'temperatur_sensor', d: 1, temp: true },
  gefuehlt: { l: 'Gefühlte Temperatur', i: 'mdi:thermometer-lines', attr: 'apparent_temperature', d: 1, temp: true },
  taupunkt: { l: 'Taupunkt', i: 'mdi:water-thermometer-outline', attr: 'dew_point', d: 1, temp: true },
  luftfeuchte: { l: 'Luftfeuchte', i: 'mdi:water-percent', attr: 'humidity', sensor: 'luftfeuchte_sensor', u: '%', d: 0 },
  wind: { l: 'Wind', i: 'mdi:weather-windy', attr: 'wind_speed', sensor: 'wind_sensor', ua: 'wind_speed_unit', du: 'km/h', d: 0 },
  boeen: { l: 'Böen', i: 'mdi:weather-windy-variant', attr: 'wind_gust_speed', ua: 'wind_speed_unit', du: 'km/h', d: 0 },
  luftdruck: { l: 'Luftdruck', i: 'mdi:gauge', attr: 'pressure', sensor: 'luftdruck_sensor', ua: 'pressure_unit', du: 'hPa', d: 0 },
  uv: { l: 'UV-Index', i: 'mdi:sun-wireless-outline', attr: 'uv_index', u: '', d: 1 },
  sichtweite: { l: 'Sichtweite', i: 'mdi:eye-outline', attr: 'visibility', ua: 'visibility_unit', du: 'km', d: 0 },
  bewoelkung: { l: 'Bewölkung', i: 'mdi:cloud-percent-outline', attr: 'cloud_coverage', u: '%', d: 0 },
};

/* ---------------------------------------------------------------- Helfer */

const WPK_COND = {
  'clear-night': 'Klar',
  cloudy: 'Bewölkt',
  exceptional: 'Unwetter',
  fog: 'Nebel',
  hail: 'Hagel',
  lightning: 'Gewitter',
  'lightning-rainy': 'Gewitter mit Regen',
  partlycloudy: 'Teilweise bewölkt',
  pouring: 'Starkregen',
  rainy: 'Regen',
  snowy: 'Schnee',
  'snowy-rainy': 'Schneeregen',
  sunny: 'Sonnig',
  windy: 'Windig',
  'windy-variant': 'Windig & bewölkt',
  unavailable: 'Nicht verfügbar',
  unknown: 'Unbekannt',
};
const condLabel = (c) => WPK_COND[c] || (c ? String(c) : '–');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---------- Farben (HASOS-FARBEN) */
const WPK_FARBEN_OPT = {
  kachelExtra: [['transparent', 'Transparent']],
  popupStandard: 'wetter',
  popupExtra: [['wetter', 'Wetterfarbe (je nach Wetter)']],
  akzentName: 'Weiß bzw. Theme',
  akzentHilfe: 'Färbt die aktiven Zeitraum-Knöpfe im Verlauf. Blöcke sind die Kästen im Pop-up.',
};
/* Alte Option „hintergrund“ (dynamisch / karte / farbe / transparent) umrechnen */
function wpkNorm(cfg) {
  const c = hfNorm(cfg);
  if (typeof c.hintergrund === 'string') {
    const h = c.hintergrund;
    if (!hfDa(c.kachel_hintergrund)) c.kachel_hintergrund = h === 'farbe' ? 'farbe' : h === 'transparent' ? 'transparent' : 'standard';
    if (!hfDa(c.popup_hintergrund)) c.popup_hintergrund = h === 'dynamisch' ? 'wetter' : h === 'farbe' ? 'farbe' : 'standard';
    if (h === 'farbe' && !hfDa(c.popup_farbe)) c.popup_farbe = c.kachel_farbe;
  }
  if (typeof c.gradient === 'boolean' && typeof c.verlauf !== 'boolean') c.verlauf = c.gradient;
  return c;
}
/* Variablen fürs Pop-up: Hintergrund, Blöcke und Akzent */
function wpkPopVars(c) {
  let v = '';
  const p = hfPopup(c);
  if (p.farbe || p.bild) v += `--wpk-popbg:${p.farbe || p.bild};`;
  const b = hfBlock(c);
  if (b) v += `--wpk-blockbg:${b};`;
  const a = hfAkzent(c);
  if (a) v += `--wpk-akzent:${a.farbe};--wpk-akzent-text:${a.text};`;
  return v;
}

const isNum = (v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v));

const fmtNum = (v, d = 0) =>
  isNum(v) ? Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const unitHtml = (u) => (u === '°' ? '°' : u ? ` <small>${esc(u)}</small>` : '');

const rgb = (a) => `rgb(${a.map((v) => Math.round(v)).join(',')})`;
const WPK_TSTOPS = [
  [-15, [130, 150, 255]],
  [-5, [110, 185, 255]],
  [3, [100, 215, 230]],
  [12, [120, 220, 150]],
  [20, [255, 210, 90]],
  [28, [255, 145, 80]],
  [36, [255, 85, 110]],
];
function tempColor(t, isF) {
  t = Number(t);
  if (isNaN(t)) return '#cccccc';
  if (isF) t = ((t - 32) * 5) / 9;
  if (t <= WPK_TSTOPS[0][0]) return rgb(WPK_TSTOPS[0][1]);
  for (let i = 1; i < WPK_TSTOPS.length; i++) {
    const [t1, c1] = WPK_TSTOPS[i];
    if (t <= t1) {
      const [t0, c0] = WPK_TSTOPS[i - 1];
      const k = (t - t0) / (t1 - t0);
      return rgb(c0.map((v, j) => v + (c1[j] - v) * k));
    }
  }
  return rgb(WPK_TSTOPS[WPK_TSTOPS.length - 1][1]);
}

const WPK_BG = {
  sunny: ['#1f63c6', '#4b9ae8'],
  night: ['#0c1631', '#263461'],
  partly: ['#2c62a3', '#6890bf'],
  partlyN: ['#141d38', '#36425f'],
  cloudy: ['#3b4757', '#5f6b7c'],
  cloudyN: ['#1f2631', '#3a4353'],
  rain: ['#24364a', '#44596f'],
  rainN: ['#161f2b', '#2e3c4d'],
  storm: ['#1f1f36', '#4a4263'],
  snow: ['#4b6080', '#93a8c4'],
  snowN: ['#26324a', '#55678a'],
  fog: ['#4a5361', '#7d8695'],
  fogN: ['#262c36', '#4a525f'],
  wind: ['#2b5a78', '#5089a6'],
  windN: ['#16293a', '#2f4f66'],
};
function bgFor(cond, night) {
  let k;
  switch (cond) {
    case 'sunny': k = night ? 'night' : 'sunny'; break;
    case 'clear-night': k = 'night'; break;
    case 'partlycloudy': k = night ? 'partlyN' : 'partly'; break;
    case 'rainy': case 'pouring': k = night ? 'rainN' : 'rain'; break;
    case 'lightning': case 'lightning-rainy': case 'exceptional': k = 'storm'; break;
    case 'snowy': case 'snowy-rainy': case 'hail': k = night ? 'snowN' : 'snow'; break;
    case 'fog': k = night ? 'fogN' : 'fog'; break;
    case 'windy': case 'windy-variant': k = night ? 'windN' : 'wind'; break;
    default: k = night ? 'cloudyN' : 'cloudy';
  }
  const [a, b] = WPK_BG[k];
  return `linear-gradient(160deg, ${a} 0%, ${b} 100%)`;
}

function smoothPath(p) {
  if (!p.length) return '';
  let d = `M ${p[0][0]} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0]} ${p2[1].toFixed(1)}`;
  }
  return d;
}

const WPK_DIR_DE = ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const WPK_DIR_EN = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
function bearingDeg(b) {
  if (isNum(b)) return Number(b);
  if (typeof b === 'string') {
    const u = b.toUpperCase().trim();
    let i = WPK_DIR_EN.indexOf(u);
    if (i < 0) i = WPK_DIR_DE.indexOf(u);
    if (i >= 0) return i * 22.5;
  }
  return null;
}
const bearingText = (deg) => WPK_DIR_DE[Math.round(deg / 22.5) % 16];

function deriveDaily(hourly) {
  const map = new Map();
  for (const f of hourly) {
    const key = dayKey(new Date(f.datetime));
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(f);
  }
  const out = [];
  for (const list of map.values()) {
    const temps = list.map((f) => Number(f.temperature)).filter((v) => !isNaN(v));
    const probs = list.map((f) => f.precipitation_probability).filter(isNum).map(Number);
    const amts = list.map((f) => f.precipitation).filter(isNum).map(Number);
    const winds = list.map((f) => f.wind_speed).filter(isNum).map(Number);
    let mid = list[0];
    let best = 99;
    for (const f of list) {
      const diff = Math.abs(new Date(f.datetime).getHours() - 13);
      if (diff < best) { best = diff; mid = f; }
    }
    out.push({
      datetime: list[0].datetime,
      condition: mid.condition,
      temperature: temps.length ? Math.max(...temps) : null,
      templow: temps.length ? Math.min(...temps) : null,
      precipitation_probability: probs.length ? Math.max(...probs) : null,
      precipitation: amts.length ? amts.reduce((a, b) => a + b, 0) : null,
      wind_speed: winds.length ? Math.max(...winds) : null,
      wind_bearing: mid.wind_bearing,
    });
  }
  return out;
}

/* ------------------------------------------------------ Wettersymbole (SVG) */

const WPK_CLOUD = 'M18 44h28a9 9 0 0 0 1-17.9A13 13 0 0 0 22.3 23A10.5 10.5 0 0 0 18 44z';

function sunSvg(cx, cy, r) {
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
    rays += `<line x1="${(cx + c * (r + 4)).toFixed(1)}" y1="${(cy + s * (r + 4)).toFixed(1)}" x2="${(cx + c * (r + 8.5)).toFixed(1)}" y2="${(cy + s * (r + 8.5)).toFixed(1)}"/>`;
  }
  return `<g class="sun">
    <circle class="glow" cx="${cx}" cy="${cy}" r="${r + 7}" fill="#FFC94A" opacity=".18" style="transform-origin:${cx}px ${cy}px"/>
    <g class="rays" stroke="#FFC94A" stroke-width="3" stroke-linecap="round" style="transform-origin:${cx}px ${cy}px">${rays}</g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFC94A"/>
    <circle cx="${(cx - r * 0.3).toFixed(1)}" cy="${(cy - r * 0.3).toFixed(1)}" r="${(r * 0.45).toFixed(1)}" fill="#FFE08A" opacity=".7"/>
  </g>`;
}

function moonSvg(cx, cy, r) {
  const r2 = (r * 1.3).toFixed(1);
  const mx = cx + r * 0.35;
  return `<g class="moon">
    <circle class="glow" cx="${cx}" cy="${cy}" r="${r + 6}" fill="#F4E7B8" opacity=".12" style="transform-origin:${cx}px ${cy}px"/>
    <path d="M${mx} ${cy - r}A${r} ${r} 0 1 0 ${mx} ${cy + r}A${r2} ${r2} 0 0 1 ${mx} ${cy - r}Z" fill="#F4E7B8" transform="rotate(-18 ${cx} ${cy})"/>
  </g>`;
}

const starsSvg = () =>
  [[50, 14, 1.4, 0], [12, 20, 1.1, 0.8], [54, 40, 1.2, 1.6], [16, 48, 1, 2.2]]
    .map(([x, y, r, d]) => `<circle class="star" cx="${x}" cy="${y}" r="${r}" fill="#fff" style="animation-delay:${d}s"/>`)
    .join('');

const cloudSvg = (tx, ty, s, fill, cls) =>
  `<g class="cloud ${cls}"><path d="${WPK_CLOUD}" fill="${fill}" transform="translate(${tx} ${ty}) scale(${s})"/></g>`;

function wIcon(cond, night, anim, cls = '', attrs = '') {
  const CL = '#E8EEF6', CL2 = '#AEBACB', CLD = '#8E9AAD', CLDD = '#6F7A8C';
  const drops = (xs, col = '#5AB4FF') =>
    xs.map((x, i) => `<line class="drop" x1="${x}" y1="43" x2="${x - 3}" y2="51" stroke="${col}" stroke-width="3" stroke-linecap="round" style="animation-delay:${(i * 0.27).toFixed(2)}s"/>`).join('');
  const flakes = (xs, col = '#fff', r = 2.6) =>
    xs.map((x, i) => `<circle class="flake" cx="${x}" cy="${i % 2 ? 52 : 47}" r="${r}" fill="${col}" style="animation-delay:${(i * 0.6).toFixed(1)}s"/>`).join('');
  const bolt = `<polygon class="bolt" points="35,36 27,48 32.5,48 29,60 41,44 35.5,44 39,36" fill="#FFD54A"/>`;
  const wind = `<g class="windl" fill="none" stroke="#DFE8F3" stroke-width="3" stroke-linecap="round">
      <path d="M6 24h30a6 6 0 1 0-6-6"/><path d="M6 34h42a6 6 0 1 1-6 6"/><path d="M6 44h24"/></g>`;
  let g;
  switch (cond) {
    case 'sunny':
      g = night ? moonSvg(30, 32, 14) + starsSvg() : sunSvg(32, 32, 12);
      break;
    case 'clear-night':
      g = moonSvg(30, 32, 14) + starsSvg();
      break;
    case 'partlycloudy':
      g = (night ? moonSvg(22, 22, 10) : sunSvg(22, 22, 9)) + cloudSvg(8, 8, 0.9, CL, 'front');
      break;
    case 'cloudy':
      g = cloudSvg(14, -4, 0.75, CL2, 'back') + cloudSvg(-2, 4, 1, CL, 'front');
      break;
    case 'rainy':
      g = cloudSvg(0, -6, 1, CL, 'front') + drops([22, 32, 42]);
      break;
    case 'pouring':
      g = cloudSvg(0, -6, 1, CLD, 'front') + drops([16, 24, 32, 40, 48]);
      break;
    case 'snowy':
      g = cloudSvg(0, -6, 1, CL, 'front') + flakes([22, 32, 42]);
      break;
    case 'snowy-rainy':
      g = cloudSvg(0, -6, 1, CL, 'front') + drops([24]) + flakes([34, 44]);
      break;
    case 'hail':
      g = cloudSvg(0, -6, 1, CL2, 'front') + flakes([20, 28, 36, 44], '#D6ECFF', 3);
      break;
    case 'lightning':
      g = cloudSvg(0, -6, 1, CLDD, 'front') + bolt;
      break;
    case 'lightning-rainy':
    case 'exceptional':
      g = cloudSvg(0, -6, 1, CLDD, 'front') + drops([18, 48]) + bolt;
      break;
    case 'fog':
      g = cloudSvg(0, -8, 1, CL2, 'front') +
        `<g stroke="#CFD8E3" stroke-width="3" stroke-linecap="round">
          <line class="fogl" x1="12" y1="44" x2="52" y2="44"/>
          <line class="fogl" x1="8" y1="51" x2="44" y2="51" style="animation-delay:-1.3s"/>
          <line class="fogl" x1="18" y1="58" x2="54" y2="58" style="animation-delay:-2.6s"/></g>`;
      break;
    case 'windy':
      g = wind;
      break;
    case 'windy-variant':
      g = cloudSvg(14, -6, 0.7, CL, 'front') + `<g transform="translate(0 12)">${wind}</g>`;
      break;
    default:
      g = cloudSvg(0, 0, 1, CL2, 'front');
  }
  return `<svg class="wi ${anim ? 'anim' : ''} ${cls}" viewBox="0 0 64 64" ${attrs} aria-hidden="true">${g}</svg>`;
}

const WPK_ICON_CSS = `
.wi{width:100%;height:100%;overflow:visible;display:block}
.wi .rays,.wi .glow{transform-box:view-box}
.wi.anim .rays{animation:wpk-spin 22s linear infinite}
.wi.anim .glow{animation:wpk-pulse 4s ease-in-out infinite}
.wi.anim .cloud.front{animation:wpk-float 6s ease-in-out infinite}
.wi.anim .cloud.back{animation:wpk-float 8s ease-in-out infinite reverse}
.wi.anim .drop{animation:wpk-drop 1.1s linear infinite}
.wi.anim .flake{animation:wpk-flake 2.6s linear infinite}
.wi.anim .bolt{animation:wpk-bolt 3.2s ease-in-out infinite}
.wi.anim .fogl{animation:wpk-fog 4s ease-in-out infinite alternate}
.wi.anim .windl{animation:wpk-float 3s ease-in-out infinite}
.wi.anim .star{animation:wpk-tw 3s ease-in-out infinite}
@keyframes wpk-spin{to{transform:rotate(360deg)}}
@keyframes wpk-pulse{0%,100%{transform:scale(1);opacity:.16}50%{transform:scale(1.15);opacity:.3}}
@keyframes wpk-float{0%,100%{transform:translateX(0)}50%{transform:translateX(2.5px)}}
@keyframes wpk-drop{0%{transform:translateY(-5px);opacity:0}25%{opacity:1}100%{transform:translateY(9px);opacity:0}}
@keyframes wpk-flake{0%{transform:translate(0,-5px);opacity:0}25%{opacity:1}55%{transform:translate(2px,2px)}100%{transform:translate(-1px,10px);opacity:0}}
@keyframes wpk-bolt{0%,40%,48%,56%,100%{opacity:1}44%,52%{opacity:.15}}
@keyframes wpk-fog{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
@keyframes wpk-tw{0%,100%{opacity:1}50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.wi *{animation:none!important}}
`;

/* ------------------------------------------------------ Partikel auf der Kachel */

function particles(cond, night) {
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  let h = '';
  if (['rainy', 'pouring', 'lightning-rainy', 'snowy-rainy', 'exceptional'].includes(cond)) {
    const n = cond === 'pouring' ? 30 : 16;
    for (let i = 0; i < n; i++) {
      h += `<i class="pr" style="left:${(rnd(i) * 110 - 5).toFixed(1)}%;animation-duration:${(0.9 + rnd(i + 50) * 0.7).toFixed(2)}s;animation-delay:-${(rnd(i + 99) * 2).toFixed(2)}s;opacity:${(0.3 + rnd(i + 7) * 0.5).toFixed(2)}"></i>`;
    }
  }
  if (['snowy', 'snowy-rainy', 'hail'].includes(cond)) {
    for (let i = 0; i < 18; i++) {
      const s = (3 + rnd(i + 3) * 4).toFixed(1);
      h += `<i class="ps" style="left:${(rnd(i + 11) * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-duration:${(5 + rnd(i + 21) * 5).toFixed(1)}s;animation-delay:-${(rnd(i + 31) * 8).toFixed(1)}s;opacity:${(0.4 + rnd(i + 41) * 0.5).toFixed(2)}"></i>`;
    }
  }
  if (['lightning', 'lightning-rainy', 'exceptional'].includes(cond)) h += `<i class="pflash"></i>`;
  if ((cond === 'sunny' || cond === 'partlycloudy') && !night) h += `<i class="pglow"></i>`;
  if (night && ['clear-night', 'sunny', 'partlycloudy'].includes(cond)) {
    for (let i = 0; i < 16; i++) {
      h += `<i class="pst" style="left:${(rnd(i + 61) * 100).toFixed(1)}%;top:${(rnd(i + 71) * 75).toFixed(1)}%;animation-delay:-${(rnd(i + 81) * 3).toFixed(1)}s"></i>`;
    }
  }
  return h ? `<div class="particles">${h}</div>` : '';
}

/* ------------------------------------------------------ Styles Kachel */

const WPK_TILE_CSS = `
:host{display:block;height:100%}
ha-card.tile{--s:1;position:relative;overflow:hidden;height:100%;min-height:var(--tile-h);box-sizing:border-box;
  padding:calc(18px * var(--s)) calc(20px * var(--s));
  border-radius:var(--ha-card-border-radius,24px);cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;
  grid-template-rows:1fr auto;grid-template-areas:"clock wx" "chips chips";gap:calc(6px * var(--s)) calc(14px * var(--s));
  transition:transform .2s ease,box-shadow .2s ease;-webkit-tap-highlight-color:transparent;user-select:none;outline:none}
ha-card.tile:active{transform:scale(.985)}
ha-card.tile:focus-visible{box-shadow:0 0 0 2px var(--primary-color)}
.bg-hasos{background:var(--wkbg);color:#fff;border:1px solid rgba(255,255,255,.07)}
.bg-hasos.hell{color:#1c1c1e}
.bg-transparent{background:transparent;box-shadow:none;border:none}
.clockwrap{grid-area:clock;align-self:center;z-index:1;min-width:0}
.time{font-size:calc(var(--clock) * var(--s));font-weight:600;line-height:.95;letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}
.sec{font-size:.42em;font-weight:500;opacity:.7;letter-spacing:0;margin-left:2px}
.ap{font-size:.3em;font-weight:600;opacity:.75;margin-left:6px;letter-spacing:.05em}
.date{margin-top:calc(8px * var(--s));font-size:calc(14px * max(var(--s), .72));font-weight:500;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wx{grid-area:wx;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:1;min-width:0}
.icon{width:calc(var(--icon) * var(--s));height:calc(var(--icon) * var(--s));filter:drop-shadow(0 6px 12px rgba(0,0,0,.2))}
.tempwrap{text-align:center;margin-top:-2px}
.temp{font-size:calc(var(--clock) * .5 * var(--s));font-weight:600;line-height:1;border-radius:10px;padding:2px 6px;transition:background .15s}
.cond{font-size:calc(12.5px * max(var(--s), .75));opacity:.8;margin-top:4px;white-space:nowrap}
.chips{grid-area:chips;display:flex;gap:calc(6px * var(--s));flex-wrap:wrap;z-index:1}
.chip{display:inline-flex;align-items:center;gap:3px;padding:calc(4px * var(--s)) calc(10px * var(--s));border-radius:999px;
  font-size:calc(12.5px * max(var(--s), .8));font-weight:500;background:rgba(255,255,255,.15);
  backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);white-space:nowrap;transition:background .15s}
.bg-karte .chip,.bg-transparent .chip{background:var(--secondary-background-color,rgba(127,127,127,.12))}
.chip ha-icon{--mdc-icon-size:calc(16px * max(var(--s), .8));opacity:.85}
[data-act]{cursor:pointer}
@media (hover:hover){
  .chip[data-act]:hover{background:rgba(255,255,255,.28)}
  .temp[data-act]:hover{background:rgba(255,255,255,.14)}
  .bg-karte .chip[data-act]:hover,.bg-transparent .chip[data-act]:hover,.bg-karte .temp[data-act]:hover{background:rgba(127,127,127,.25)}
}
.lay-zentriert,.narrow{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto;align-content:center;
  grid-template-areas:"clock" "wx" "chips";justify-items:center;text-align:center}
.lay-zentriert .wx,.narrow .wx{flex-direction:row;gap:calc(12px * var(--s))}
.lay-zentriert .tempwrap,.narrow .tempwrap{text-align:left}
.lay-zentriert .chips,.narrow .chips{justify-content:center}
.nochips .chips{display:none}
.nodate .date,.nodate .cond{display:none}
.particles{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.pr{position:absolute;top:-30px;width:1.5px;height:16px;border-radius:2px;background:linear-gradient(transparent,rgba(255,255,255,.6));animation:wpk-pfall linear infinite}
.ps{position:absolute;top:-10px;border-radius:50%;background:#fff;animation:wpk-psnow linear infinite}
.pst{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;animation:wpk-tw 3s ease-in-out infinite}
.pglow{position:absolute;right:-50px;top:-70px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(255,214,102,.42),transparent 65%);animation:wpk-glow 7s ease-in-out infinite}
.pflash{position:absolute;inset:0;background:rgba(255,255,255,.0);animation:wpk-flash 7s linear infinite}
@keyframes wpk-pfall{from{transform:translate(0,0) rotate(12deg)}to{transform:translate(-40px,460px) rotate(12deg)}}
@keyframes wpk-psnow{0%{transform:translate(0,0)}50%{transform:translate(12px,220px)}100%{transform:translate(-6px,460px)}}
@keyframes wpk-glow{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.12);opacity:1}}
@keyframes wpk-flash{0%,88%,92%,96%,100%{background:rgba(255,255,255,0)}90%,94%{background:rgba(255,255,255,.18)}}
@media (prefers-reduced-motion:reduce){.particles{display:none}}
`;

/* ------------------------------------------------------ Styles Pop-up */

const WPK_POPUP_CSS = `
.ov{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;
  background:rgba(0,0,0,0);transition:background .25s ease,backdrop-filter .25s ease;
  font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,Roboto,'Segoe UI',sans-serif));-webkit-font-smoothing:antialiased}
.ov.show{background:rgba(0,0,0,.5);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.ov.hide{background:rgba(0,0,0,0);backdrop-filter:none}
.dlg{position:relative;width:min(var(--pw),100%);max-height:calc(100vh - 32px);overflow:auto;border-radius:28px;padding:22px;box-sizing:border-box;
  opacity:0;transform:translateY(16px) scale(.97);transition:opacity .25s ease,transform .32s cubic-bezier(.2,.9,.3,1.15);
  box-shadow:0 30px 80px rgba(0,0,0,.45);scrollbar-width:thin}
.ov.show .dlg{opacity:1;transform:none}
.ov.hide .dlg{opacity:0;transform:translateY(12px) scale(.98)}
.dyn .dlg,.dyn .sdlg{background:var(--wbg);color:#fff}
.card .dlg,.card .sdlg{background:var(--wpk-popbg,var(--ha-card-background,var(--card-background-color,#1e1e1e)));color:var(--primary-text-color,#fff)}
.x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:none;cursor:pointer;display:grid;place-items:center;
  background:rgba(255,255,255,.15);color:inherit;z-index:2;transition:background .2s}
.x:hover{background:rgba(255,255,255,.25)}
.card .x{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
.grid>section{grid-column:span 2;min-width:0}
.grid>section.half{grid-column:span 1}
.panel{background:var(--wpk-blockbg,rgba(255,255,255,.09));border-radius:20px;padding:14px 16px}
.card .panel{background:var(--wpk-blockbg,var(--secondary-background-color,rgba(127,127,127,.1)))}
.st{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;opacity:.8;margin-bottom:10px}
.st ha-icon{--mdc-icon-size:18px}
.legend{display:flex;gap:14px;margin-left:auto;text-transform:none;letter-spacing:0;font-weight:500}
.lg{display:inline-flex;align-items:center;gap:6px}
.lg i.l{width:16px;height:3px;border-radius:2px;background:linear-gradient(90deg,#64d7e6,#ffd25a,#ff9150)}
.lg i.b{width:8px;height:11px;border-radius:2px;background:#5AB4FF}
[data-act]{cursor:pointer}
.click{border-radius:12px;transition:background .15s,transform .15s}
.click:active{transform:scale(.98)}
@media (hover:hover){
  .click:hover{background:rgba(255,255,255,.1)}
  .card .click:hover{background:rgba(127,127,127,.15)}
  .dt[data-act]:hover,.ft[data-act]:hover{background:rgba(255,255,255,.16)}
  .card .dt[data-act]:hover{background:rgba(127,127,127,.18)}
}
/* Kopf */
.head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:18px;padding:4px 56px 4px 2px}
.hicon{width:120px;height:120px;filter:drop-shadow(0 10px 20px rgba(0,0,0,.25));padding:4px}
.hloc{display:flex;align-items:center;gap:4px;font-size:14px;opacity:.8}
.hloc ha-icon{--mdc-icon-size:16px}
.htemp{display:inline-block;font-size:72px;font-weight:300;line-height:1;letter-spacing:-.03em;padding:0 8px;margin-left:-8px}
.hcond{font-size:18px;font-weight:500;margin-top:2px}
.hsub{font-size:14px;opacity:.85;margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.hsub>span{padding:2px 6px;margin-left:-6px}
.hl{display:inline-flex;align-items:center}
.hl ha-icon{--mdc-icon-size:18px}
.hclock{text-align:right}
.pclock{font-size:42px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1}
.pclock small{font-size:.4em;margin-left:4px;opacity:.75}
.pdate{font-size:13px;opacity:.75;margin-top:4px}
/* Stunden */
.hours{overflow-x:auto;overflow-y:hidden;margin:0 -6px;padding:0 6px 4px;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
.hours.drag{cursor:grabbing}
.hsvg{display:block;color:inherit}
.hsvg text{fill:currentColor;font-family:inherit;pointer-events:none}
.tl{font-size:12px;text-anchor:middle;opacity:.7}
.tl.b{font-weight:700;opacity:1}
.tt{font-size:13px;font-weight:600;text-anchor:middle}
.rl{font-size:11px;text-anchor:middle;font-weight:600}
.hsvg text.rl{fill:#7cc4ff}
.card .hsvg text.rl{fill:#3a9bea}
.rl.z{opacity:.35}
.bt{fill:currentColor;opacity:.08}
.bf{fill:#5AB4FF}
.sep{stroke:currentColor;opacity:.22;stroke-dasharray:3 4}
.dot{stroke:rgba(0,0,0,.3);stroke-width:1}
.hit{fill:currentColor;fill-opacity:0;cursor:pointer;transition:fill-opacity .15s}
@media (hover:hover){.hit:hover{fill-opacity:.07}}
/* Tage */
.day{display:grid;grid-template-columns:64px 34px 54px 34px minmax(40px,1fr) 34px;align-items:center;gap:8px;padding:7px 8px;margin:0 -8px;
  border-top:1px solid rgba(255,255,255,.09)}
.card .day{border-top-color:var(--divider-color,rgba(127,127,127,.2))}
.day:first-of-type{border-top-color:transparent}
.dn{font-weight:600;font-size:15px;line-height:1.15}
.dd{display:block;font-size:11px;font-weight:500;opacity:.55}
.di{width:32px;height:32px}
.dp{font-size:12.5px;color:#7cc4ff;display:flex;align-items:center;gap:1px;font-weight:600;white-space:nowrap}
.card .dp{color:#3a9bea}
.dp.z{opacity:.35}
.dp ha-icon{--mdc-icon-size:14px}
.dl{text-align:right;opacity:.65;font-variant-numeric:tabular-nums}
.dh{font-weight:600;font-variant-numeric:tabular-nums}
.bar{position:relative;height:6px;border-radius:3px;background:rgba(255,255,255,.13)}
.card .bar{background:rgba(127,127,127,.22)}
.bar .fill{position:absolute;top:0;bottom:0;border-radius:3px}
.bar .now{position:absolute;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
/* Details */
.dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px}
.dt{background:rgba(255,255,255,.08);border-radius:16px;padding:12px 14px;min-height:96px;display:flex;flex-direction:column;gap:4px;box-sizing:border-box;min-width:0;
  transition:background .15s,transform .15s}
.dt[data-act]:active{transform:scale(.97)}
.card .dt{background:var(--ha-card-background,var(--card-background-color,rgba(127,127,127,.08)))}
.dt.wide{grid-column:span 2}
.dtl{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;opacity:.7}
.dtl ha-icon{--mdc-icon-size:16px}
.dtl .chev{margin-left:auto;opacity:.6;--mdc-icon-size:16px}
.dtv{font-size:26px;font-weight:600;line-height:1.1;white-space:nowrap}
.dtv small{font-size:13px;font-weight:500;opacity:.75}
.dts{font-size:12.5px;opacity:.75;margin-top:auto}
.mini{height:5px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden;margin-top:4px}
.card .mini{background:rgba(127,127,127,.22)}
.mini i{display:block;height:100%;border-radius:3px;background:#5AB4FF}
.uvb{position:relative;height:5px;border-radius:3px;background:linear-gradient(90deg,#3ecf6e,#f5d547,#f59a3a,#e8443a,#a35ce0);margin-top:4px}
.uvb i{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.3)}
.wrow{display:flex;align-items:center;gap:10px}
.comp{width:46px;height:46px;flex:none}
.sunarc{width:100%;height:58px;display:block}
.srow{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:600;gap:6px}
.srow span{display:inline-flex;align-items:center}
.srow .mid{font-weight:500;opacity:.65;font-size:12px;text-align:center}
.srow ha-icon{--mdc-icon-size:16px;margin-right:3px;opacity:.85}
.empty{opacity:.6;font-size:14px;padding:10px 0}
/* Unter-Pop-up (Verlauf, Stunde, Tag) */
.subov{position:fixed;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;
  background:rgba(0,0,0,0);transition:background .2s ease}
.subov.show{background:rgba(0,0,0,.38)}
.sdlg{position:relative;width:min(640px,100%);max-height:calc(100vh - 48px);overflow:auto;border-radius:24px;padding:18px;box-sizing:border-box;
  opacity:0;transform:translateY(10px) scale(.96);transition:opacity .2s ease,transform .26s cubic-bezier(.2,.9,.3,1.15);
  box-shadow:0 24px 60px rgba(0,0,0,.5);scrollbar-width:thin}
.subov.show .sdlg{opacity:1;transform:none}
.sh{display:flex;align-items:center;gap:8px;margin-bottom:14px}
.stitle{font-size:16px;font-weight:600;flex:1;display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stitle ha-icon{--mdc-icon-size:20px;opacity:.85}
.ib{width:36px;height:36px;border-radius:50%;border:none;background:rgba(255,255,255,.14);color:inherit;display:grid;place-items:center;cursor:pointer;flex:none;transition:background .15s}
.ib:hover{background:rgba(255,255,255,.24)}
.ib[disabled]{opacity:.3;cursor:default}
.card .ib{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.big{display:flex;align-items:center;gap:14px;margin-bottom:14px;flex-wrap:wrap}
.bi{width:72px;height:72px;flex:none}
.bv{font-size:44px;font-weight:300;line-height:1}
.bv small{font-size:16px;font-weight:500;opacity:.75}
.bs{font-size:14px;opacity:.8;margin-top:2px}
.ranges{display:flex;gap:6px;margin-left:auto}
.rb{border:none;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;background:rgba(255,255,255,.12);color:inherit}
.rb.on{background:var(--wpk-akzent,#fff);color:var(--wpk-akzent-text,#1d2533)}
.card .rb{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.card .rb.on{background:var(--wpk-akzent,var(--primary-color));color:var(--wpk-akzent-text,var(--text-primary-color,#fff))}
.hg{position:relative;min-height:200px}
.hg svg{display:block;touch-action:pan-y}
.hg text{fill:currentColor;font-size:11px;opacity:.6;font-family:inherit}
.hg .grd{stroke:currentColor;stroke-opacity:.1}
.tip{position:absolute;top:0;pointer-events:none;padding:4px 8px;border-radius:8px;background:rgba(0,0,0,.65);color:#fff;font-size:12px;font-weight:600;
  white-space:nowrap;transform:translateX(-50%);display:none}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.stat{background:rgba(255,255,255,.08);border-radius:14px;padding:8px 12px}
.card .stat,.card .ft{background:var(--secondary-background-color,rgba(127,127,127,.1))}
.stat span{display:block;font-size:11px;opacity:.65;text-transform:uppercase;letter-spacing:.05em;font-weight:600}
.stat b{font-size:17px}
.morebtn{margin-top:14px;width:100%;border:none;border-radius:14px;padding:10px;font:inherit;font-weight:600;cursor:pointer;background:rgba(255,255,255,.12);
  color:inherit;display:flex;align-items:center;justify-content:center;gap:6px}
.card .morebtn{background:var(--secondary-background-color,rgba(127,127,127,.15))}
.morebtn ha-icon{--mdc-icon-size:18px}
.fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-bottom:14px}
.ft{background:rgba(255,255,255,.08);border-radius:14px;padding:10px 12px;transition:background .15s}
.ftv{font-size:20px;font-weight:600;margin-top:2px;white-space:nowrap}
.ftv small{font-size:12px;font-weight:500;opacity:.75}
@media (max-width:700px){
  .ov{padding:0;align-items:flex-end}
  .dlg{width:100%;max-height:94vh;border-radius:26px 26px 0 0;padding:18px 14px calc(18px + env(safe-area-inset-bottom));transform:translateY(40px)}
  .ov.show .dlg{transform:none}
  .grid{grid-template-columns:minmax(0,1fr)}
  .grid>section,.grid>section.half{grid-column:span 1}
  .head{grid-template-columns:auto minmax(0,1fr);padding-right:46px;gap:12px}
  .hclock{display:none}
  .hicon{width:88px;height:88px}
  .htemp{font-size:56px}
  .day{grid-template-columns:54px 30px 50px 30px minmax(30px,1fr) 30px;gap:6px}
  .dgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .subov{padding:0;align-items:flex-end}
  .sdlg{width:100%;max-height:90vh;border-radius:24px 24px 0 0;padding:16px 14px calc(16px + env(safe-area-inset-bottom))}
  .ranges{margin-left:0;width:100%}
}
`;

/* ------------------------------------------------------ Pop-up */

class WetterPopup {
  constructor(card) {
    this.card = card;
    this.isOpen = false;
    this._stack = [];
    this._hcache = {};
  }

  open(act) {
    if (!this.isOpen) {
      this.isOpen = true;
      this._stack = [];
      this.host = document.createElement('div');
      this.host.className = 'wetter-popup-karte-host';
      this.root = this.host.attachShadow({ mode: 'open' });
      document.body.appendChild(this.host);
      this.root.addEventListener('click', (e) => this._onClick(e));
      this._key = (e) => {
        if (e.key !== 'Escape') return;
        if (this._stack.length) this._closeSub();
        else this.close();
      };
      window.addEventListener('keydown', this._key);
      this.render();
      requestAnimationFrame(() => requestAnimationFrame(() => this.root.querySelector('.ov')?.classList.add('show')));
    }
    if (act) this._act(act, false);
  }

  close(immediate) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._stack = [];
    window.removeEventListener('keydown', this._key);
    const host = this.host;
    const ov = this.root?.querySelector('.ov');
    if (immediate || !ov) { host.remove(); return; }
    ov.classList.remove('show');
    ov.classList.add('hide');
    setTimeout(() => host.remove(), 280);
  }

  updateClock() {
    const el = this.root?.querySelector('.pclock');
    if (!el) return;
    const t = this.card._fmtTime(new Date(), false);
    el.innerHTML = `${t.hm}${t.ap ? `<small>${t.ap}</small>` : ''}`;
    const d = this.root.querySelector('.pdate');
    if (d) d.textContent = this.card._fmtDate(new Date());
  }

  /* --- Klicks (alles läuft über data-act) */
  _onClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.classList?.contains('ov')) { this.close(); return; }
    if (t.classList?.contains('subov')) { this._closeSub(); return; }
    if (t.closest('.x')) { this.close(); return; }
    if (t.closest('.sx')) { this._closeSub(); return; }
    if (t.closest('[data-back]')) { this._stack.pop(); this._renderSub(false); return; }
    const nav = t.closest('[data-nav]');
    if (nav) { if (!nav.disabled) this._nav(Number(nav.dataset.nav)); return; }
    const rng = t.closest('[data-range]');
    if (rng) {
      const top = this._stack[this._stack.length - 1];
      if (top) { top.range = Number(rng.dataset.range); this._renderSub(false); }
      return;
    }
    const a = t.closest('[data-act]');
    if (!a) return;
    if (a.closest('.hours') && this._dragged) return;
    this._act(a.dataset.act, !!a.closest('.subov'));
  }

  _act(act, fromSub) {
    const i = act.indexOf(':');
    const type = i < 0 ? act : act.slice(0, i);
    const arg = i < 0 ? '' : act.slice(i + 1);
    const c = this.card._config;
    let entry = null;
    if (type === 'hist' && WPK_METRICS[arg]) entry = { type: 'hist', metric: arg, range: Number(c.verlauf_zeitraum) || 24 };
    else if (type === 'hour') entry = { type: 'hour', t: Number(arg) };
    else if (type === 'day') entry = { type: 'day', key: arg === 'today' ? dayKey(new Date()) : arg };
    else if (type === 'more' && arg) {
      this.close();
      this.card.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: arg }, bubbles: true, composed: true }));
      return;
    }
    if (!entry) return;
    const fresh = !this._stack.length;
    if (fromSub) this._stack.push(entry);
    else this._stack = [entry];
    this._renderSub(fresh);
  }

  _closeSub() {
    this._stack = [];
    this._renderSub(false);
  }

  _nav(dir) {
    const top = this._stack[this._stack.length - 1];
    if (!top) return;
    if (top.type === 'hour') {
      const list = this.card._hourly();
      const idx = list.findIndex((f) => new Date(f.datetime).getTime() === top.t);
      const n = list[idx + dir];
      if (n) top.t = new Date(n.datetime).getTime();
    } else if (top.type === 'day') {
      const days = this.card._daily();
      const idx = days.findIndex((d) => dayKey(new Date(d.datetime)) === top.key);
      const n = days[idx + dir];
      if (n) top.key = dayKey(new Date(n.datetime));
    }
    this._renderSub(false);
  }

  /* --- Hauptansicht */
  render() {
    if (!this.isOpen || !this.root) return;
    const card = this.card, c = card._config;
    const { cond } = card._cur();
    const night = cond === 'clear-night' || card._isNight();
    const dyn = (c.popup_hintergrund || 'wetter') === 'wetter';
    const oldHours = this.root.querySelector('.dlg .hours');
    const keepH = oldHours ? oldHours.scrollLeft : 0;
    const oldDlg = this.root.querySelector('.dlg');
    const keepD = oldDlg ? oldDlg.scrollTop : 0;
    const wasShown = this.root.querySelector('.ov')?.classList.contains('show');

    const order = Array.isArray(c.popup_bereiche) && c.popup_bereiche.length ? c.popup_bereiche : WPK_DEFAULTS.popup_bereiche;
    const half = new Set();
    for (let i = 0; i < order.length - 1; i++) {
      const p = [order[i], order[i + 1]];
      if (p.includes('tage') && p.includes('details')) { half.add('tage'); half.add('details'); }
    }
    const html = order.map((k) => (typeof this['_sec_' + k] === 'function' ? this['_sec_' + k](half.has(k)) : '')).join('');

    this.root.innerHTML = `<style>${WPK_ICON_CSS}${WPK_POPUP_CSS}</style>
      <div class="ov ${dyn ? 'dyn' : 'card'} ${wasShown ? 'show' : ''}" style="--pw:${Number(c.popup_breite) || 880}px;${dyn ? `--wbg:${bgFor(cond, night)};` : ''}${wpkPopVars(c)}">
        <div class="dlg" role="dialog" aria-modal="true" aria-label="Wetter">
          <button class="x" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
          <div class="grid">${html}</div>
        </div>
      </div>`;

    this.root.querySelector('.dlg').scrollTop = keepD;
    const hours = this.root.querySelector('.dlg .hours');
    if (hours) hours.scrollLeft = keepH;
    this._bindHours(this.root.querySelector('.dlg'));
    if (this._stack.length) this._renderSub(false);
  }

  _bindHours(scope) {
    if (!scope) return;
    scope.querySelectorAll('.hours').forEach((hours) => {
      hours.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && hours.scrollWidth > hours.clientWidth) {
          hours.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });
      let drag = null;
      hours.addEventListener('pointerdown', (e) => {
        this._dragged = false;
        if (e.pointerType !== 'mouse') return;
        drag = { x: e.clientX, s: hours.scrollLeft };
      });
      hours.addEventListener('pointermove', (e) => {
        if (!drag || !(e.buttons & 1)) return;
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 5) { this._dragged = true; hours.classList.add('drag'); }
        if (this._dragged) hours.scrollLeft = drag.s - dx;
      });
      const end = () => { drag = null; hours.classList.remove('drag'); };
      hours.addEventListener('pointerup', end);
      hours.addEventListener('pointerleave', end);
      hours.addEventListener('pointercancel', end);
    });
  }

  /* --- Kopfbereich */
  _sec_kopf() {
    const card = this.card, c = card._config;
    const { cond, temp } = card._cur();
    const night = cond === 'clear-night' || card._isNight();
    const today = card._todayForecast();
    const name = c.name || card._st?.attributes?.friendly_name || 'Wetter';
    const feel = card._val('gefuehlt');
    const sub = [];
    if (feel !== null) sub.push(`<span class="click" data-act="hist:gefuehlt">Gefühlt ${fmtNum(feel, 0)}°</span>`);
    if (today && isNum(today.temperature)) {
      sub.push(`<span class="hl click" data-act="day:today"><ha-icon icon="mdi:arrow-up-thin"></ha-icon>${fmtNum(today.temperature, 0)}°${isNum(today.templow) ? `&nbsp;<ha-icon icon="mdi:arrow-down-thin"></ha-icon>${fmtNum(today.templow, 0)}°` : ''}</span>`);
    }
    const t = card._fmtTime(new Date(), false);
    return `<section class="head">
      <div class="hicon click" data-act="day:today" title="Heute im Detail">${wIcon(cond, night, c.animationen)}</div>
      <div class="hmain">
        <div class="hloc"><ha-icon icon="mdi:map-marker-outline"></ha-icon>${esc(name)}</div>
        <div class="htemp click" data-act="hist:temperatur" title="Temperaturverlauf">${isNum(temp) ? fmtNum(temp, c.nachkommastellen) + '°' : '–'}</div>
        <div class="hcond">${condLabel(cond)}</div>
        <div class="hsub">${sub.join('')}</div>
      </div>
      <div class="hclock"><div class="pclock">${t.hm}${t.ap ? `<small>${t.ap}</small>` : ''}</div><div class="pdate">${card._fmtDate(new Date())}</div></div>
    </section>`;
  }

  /* --- Stündlich */
  _useProb(list) {
    const c = this.card._config;
    const hasProb = list.some((f) => isNum(f.precipitation_probability));
    return c.stunden_regen === 'wahrscheinlichkeit' || (c.stunden_regen !== 'menge' && hasProb);
  }

  _sec_stunden() {
    const card = this.card, c = card._config;
    const now = Date.now();
    const list = card._hourly().filter((f) => new Date(f.datetime).getTime() > now - 3600e3).slice(0, Math.max(1, Number(c.stunden) || 24));
    const useProb = this._useProb(list);
    const unit = card._st?.attributes?.precipitation_unit || 'mm';
    return `<section class="panel">
      <div class="st"><ha-icon icon="mdi:clock-outline"></ha-icon>Stündlich
        <span class="legend"><span class="lg"><i class="l"></i>Temperatur</span><span class="lg"><i class="b"></i>${useProb ? 'Regenwahrscheinlichkeit' : `Niederschlag (${esc(unit)})`}</span></span>
      </div>
      ${this._hourlySvg(list, useProb)}
    </section>`;
  }

  _hourlySvg(list, useProb) {
    const card = this.card;
    const n = list.length;
    if (!n) return `<div class="empty">Keine Stundenvorhersage verfügbar.</div>`;
    const isF = card._cur().isF;
    const W = 60, H = 214, padX = W / 2, width = n * W;
    const temps = list.map((f) => Number(f.temperature));
    const valid = temps.filter((v) => !isNaN(v));
    let tmin = valid.length ? Math.min(...valid) : 0, tmax = valid.length ? Math.max(...valid) : 1;
    if (tmax - tmin < 4) { const m = (tmax + tmin) / 2; tmin = m - 2; tmax = m + 2; }
    const yT = 86, yB = 136;
    const yOf = (t) => (isNaN(t) ? (yT + yB) / 2 : yB - ((t - tmin) / (tmax - tmin)) * (yB - yT));
    const pts = list.map((f, i) => [padX + i * W, yOf(temps[i])]);
    const maxAmt = Math.max(1, ...list.map((f) => Number(f.precipitation) || 0));
    const barBase = 188, barMax = 34;
    const gid = 'wpk' + Math.random().toString(36).slice(2, 8);
    const stops = list.map((f, i) => `<stop offset="${n > 1 ? ((i / (n - 1)) * 100).toFixed(2) : 0}%" stop-color="${tempColor(temps[i], isF)}"/>`).join('');

    let s = `<defs>
      <linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${padX}" y1="0" x2="${padX + Math.max(1, n - 1) * W}" y2="0">${stops}</linearGradient>
      <linearGradient id="${gid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="currentColor" stop-opacity=".16"/><stop offset="100%" stop-color="currentColor" stop-opacity="0"/></linearGradient>
    </defs>`;

    list.forEach((f, i) => {
      if (i > 0 && new Date(f.datetime).getHours() === 0) {
        const x = padX + i * W - W / 2;
        s += `<line class="sep" x1="${x}" y1="24" x2="${x}" y2="${H - 4}"/>`;
      }
    });

    const path = smoothPath(pts);
    if (n > 1) {
      s += `<path d="${path} L ${pts[n - 1][0]} ${barBase - barMax - 6} L ${pts[0][0]} ${barBase - barMax - 6} Z" fill="url(#${gid}a)"/>`;
      s += `<path d="${path}" fill="none" stroke="url(#${gid})" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    let hits = '';
    list.forEach((f, i) => {
      const x = padX + i * W;
      const [px, py] = pts[i];
      const d = new Date(f.datetime);
      const isNow = i === 0 && d.getTime() <= Date.now();
      const midnight = d.getHours() === 0;
      const label = isNow ? 'Jetzt' : midnight ? d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '') : card._hourLabel(d);
      s += `<text class="tl ${isNow || midnight ? 'b' : ''}" x="${x}" y="16">${label}</text>`;
      s += wIcon(f.condition, card._hourNight(f), false, '', `x="${x - 15}" y="24" width="30" height="30"`);
      if (!isNaN(temps[i])) {
        s += `<circle class="dot" cx="${px}" cy="${py.toFixed(1)}" r="3.5" fill="${tempColor(temps[i], isF)}"/>`;
        s += `<text class="tt" x="${px}" y="${(py - 10).toFixed(1)}">${fmtNum(temps[i], 0)}°</text>`;
      }
      let v, frac, txt;
      if (useProb) {
        v = Number(f.precipitation_probability) || 0;
        frac = Math.min(1, v / 100);
        txt = `${Math.round(v)}%`;
      } else {
        v = Number(f.precipitation) || 0;
        frac = Math.min(1, v / maxAmt);
        txt = v > 0 ? fmtNum(v, v < 10 ? 1 : 0) : '0';
      }
      const bh = Math.max(2, frac * barMax);
      s += `<rect class="bt" x="${x - 9}" y="${barBase - barMax}" width="18" height="${barMax}" rx="5"/>`;
      s += `<rect class="bf" x="${x - 9}" y="${(barBase - bh).toFixed(1)}" width="18" height="${bh.toFixed(1)}" rx="5" style="opacity:${(0.35 + frac * 0.65).toFixed(2)}"/>`;
      s += `<text class="rl ${v > 0 ? '' : 'z'}" x="${x}" y="${barBase + 16}">${txt}</text>`;
      hits += `<rect class="hit" data-act="hour:${d.getTime()}" x="${x - W / 2 + 2}" y="2" width="${W - 4}" height="${H - 4}" rx="12"><title>Details für ${esc(label)}</title></rect>`;
    });

    return `<div class="hours"><svg class="hsvg" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${s}${hits}</svg></div>`;
  }

  /* --- Nächste Tage */
  _sec_tage(half) {
    const card = this.card, c = card._config;
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const days = card._daily().filter((d) => new Date(d.datetime) >= start || sameDay(new Date(d.datetime), start)).slice(0, Math.max(1, Number(c.tage) || 7));
    return `<section class="panel ${half ? 'half' : ''}">
      <div class="st"><ha-icon icon="mdi:calendar-week"></ha-icon>Nächste Tage</div>
      ${this._daysHtml(days)}
    </section>`;
  }

  _dayName(dt, long) {
    const today = new Date();
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    if (sameDay(dt, today)) return 'Heute';
    if (sameDay(dt, tomorrow)) return 'Morgen';
    return dt.toLocaleDateString('de-DE', { weekday: long ? 'long' : 'short' }).replace('.', '');
  }

  _daysHtml(days) {
    if (!days.length) return `<div class="empty">Keine Tagesvorhersage verfügbar.</div>`;
    const card = this.card;
    const { temp: curT, isF } = card._cur();
    const lows = days.map((d) => Number(isNum(d.templow) ? d.templow : d.temperature)).filter((v) => !isNaN(v));
    const highs = days.map((d) => Number(d.temperature)).filter((v) => !isNaN(v));
    if (!lows.length || !highs.length) return `<div class="empty">Keine Temperaturen in der Vorhersage.</div>`;
    const lo = Math.min(...lows), hi = Math.max(...highs), span = Math.max(1, hi - lo);
    const today = new Date();
    return days.map((d) => {
      const dt = new Date(d.datetime);
      const isToday = sameDay(dt, today);
      const th = Number(d.temperature);
      const tl = Number(isNum(d.templow) ? d.templow : d.temperature);
      const w = Math.max(4, ((th - tl) / span) * 100);
      const left = Math.min(100 - w, Math.max(0, ((tl - lo) / span) * 100));
      const p = d.precipitation_probability, amt = d.precipitation;
      let rain = '', rz = true;
      if (isNum(p)) { rain = `<ha-icon icon="mdi:water"></ha-icon>${Math.round(p)}%`; rz = Number(p) <= 0; }
      else if (isNum(amt)) { rain = `${fmtNum(amt, 1)} mm`; rz = Number(amt) <= 0; }
      const dot = isToday && isNum(curT) ? `<i class="now" style="left:${Math.min(100, Math.max(0, ((curT - lo) / span) * 100)).toFixed(1)}%"></i>` : '';
      return `<div class="day click" data-act="day:${dayKey(dt)}" title="Details anzeigen">
        <div class="dn">${this._dayName(dt, false)}<span class="dd">${dt.getDate()}.${dt.getMonth() + 1}.</span></div>
        <div class="di">${wIcon(d.condition, false, false)}</div>
        <div class="dp ${rz ? 'z' : ''}">${rain}</div>
        <div class="dl">${fmtNum(tl, 0)}°</div>
        <div class="bar"><i class="fill" style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%;background:linear-gradient(90deg,${tempColor(tl, isF)},${tempColor(th, isF)})"></i>${dot}</div>
        <div class="dh">${fmtNum(th, 0)}°</div>
      </div>`;
    }).join('');
  }

  /* --- Details */
  _sec_details(half) {
    const card = this.card, c = card._config;
    const { temp, a } = card._cur();
    const today = card._todayForecast();
    const list = Array.isArray(c.details) ? c.details : WPK_DEFAULTS.details;
    const chev = `<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>`;
    const tile = (act, icon, label, value, sub = '', extra = '', cls = '') =>
      `<div class="dt ${cls}" data-act="${act}"><div class="dtl"><ha-icon icon="${icon}"></ha-icon>${label}${chev}</div><div class="dtv">${value}</div>${extra}${sub ? `<div class="dts">${sub}</div>` : ''}</div>`;
    const V = (k) => card._val(k);
    const U = (k) => unitHtml(card._unit(k));

    const build = {
      gefuehlt: () => {
        const v = V('gefuehlt');
        if (v === null) return '';
        const diff = v - Number(temp);
        let sub = 'Ähnlich wie gemessen';
        if (!isNaN(diff) && diff >= 1) sub = 'Wärmer als gemessen';
        if (!isNaN(diff) && diff <= -1) sub = (V('wind') || 0) >= 15 ? 'Kälter durch Wind' : 'Kälter als gemessen';
        return tile('hist:gefuehlt', 'mdi:thermometer-lines', 'Gefühlt', `${fmtNum(v, 0)}°`, sub);
      },
      luftfeuchte: () => {
        const v = V('luftfeuchte');
        if (v === null) return '';
        const dp = V('taupunkt');
        return tile('hist:luftfeuchte', 'mdi:water-percent', 'Luftfeuchte', `${Math.round(v)}${U('luftfeuchte')}`, dp !== null ? `Taupunkt ${fmtNum(dp, 0)}°` : '',
          `<div class="mini"><i style="width:${Math.min(100, v)}%"></i></div>`);
      },
      wind: () => {
        const v = V('wind');
        if (v === null) return '';
        const deg = bearingDeg(a.wind_bearing);
        const gust = V('boeen');
        const parts = [];
        if (deg !== null) parts.push(`aus ${bearingText(deg)}`);
        if (gust !== null) parts.push(`Böen ${fmtNum(gust, 0)}`);
        const compass = deg === null ? '' : `<svg class="comp" viewBox="0 0 46 46">
          <circle cx="23" cy="23" r="20" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>
          <text x="23" y="10" text-anchor="middle" font-size="7" font-weight="700" fill="currentColor" opacity=".75">N</text>
          <g transform="rotate(${deg + 180} 23 23)"><path d="M23 9 L28 25 L23 22 L18 25 Z" fill="#5AB4FF"/><path d="M23 22 L23 35" stroke="#5AB4FF" stroke-width="2.5" stroke-linecap="round"/></g></svg>`;
        return `<div class="dt" data-act="hist:wind"><div class="dtl"><ha-icon icon="mdi:weather-windy"></ha-icon>Wind${chev}</div>
          <div class="wrow">${compass}<div class="dtv">${fmtNum(v, 0)}${U('wind')}</div></div>
          ${parts.length ? `<div class="dts">${parts.join(' · ')}</div>` : ''}</div>`;
      },
      boeen: () => { const v = V('boeen'); return v === null ? '' : tile('hist:boeen', 'mdi:weather-windy-variant', 'Böen', `${fmtNum(v, 0)}${U('boeen')}`); },
      luftdruck: () => { const v = V('luftdruck'); return v === null ? '' : tile('hist:luftdruck', 'mdi:gauge', 'Luftdruck', `${fmtNum(v, 0)}${U('luftdruck')}`); },
      uv: () => {
        const u = V('uv');
        if (u === null) return '';
        const sub = u < 3 ? 'Niedrig' : u < 6 ? 'Mäßig' : u < 8 ? 'Hoch' : u < 11 ? 'Sehr hoch' : 'Extrem';
        return tile('hist:uv', 'mdi:sun-wireless-outline', 'UV-Index', fmtNum(u, 0), sub, `<div class="uvb"><i style="left:${Math.min(100, (u / 11) * 100).toFixed(1)}%"></i></div>`);
      },
      sichtweite: () => {
        const v = V('sichtweite');
        if (v === null) return '';
        const sub = v >= 10 ? 'Klare Sicht' : v >= 4 ? 'Leicht eingeschränkt' : v >= 1 ? 'Eingeschränkt' : 'Sehr schlechte Sicht';
        return tile('hist:sichtweite', 'mdi:eye-outline', 'Sichtweite', `${fmtNum(v, 0)}${U('sichtweite')}`, sub);
      },
      taupunkt: () => { const v = V('taupunkt'); return v === null ? '' : tile('hist:taupunkt', 'mdi:water-thermometer-outline', 'Taupunkt', `${fmtNum(v, 0)}°`); },
      bewoelkung: () => {
        const v = V('bewoelkung');
        return v === null ? '' : tile('hist:bewoelkung', 'mdi:cloud-percent-outline', 'Bewölkung', `${Math.round(v)}${U('bewoelkung')}`, '',
          `<div class="mini"><i style="width:${Math.min(100, v)}%;background:#cfd8e3"></i></div>`);
      },
      niederschlag: () => (today && isNum(today.precipitation)
        ? tile('day:today', 'mdi:weather-rainy', 'Regen heute', `${fmtNum(today.precipitation, 1)} <small>${esc(a.precipitation_unit || 'mm')}</small>`,
          isNum(today.precipitation_probability) ? `Wahrscheinlichkeit ${Math.round(today.precipitation_probability)} %` : '')
        : ''),
      sonne: () => this._sunTile(chev),
    };
    const tiles = list.map((k) => (build[k] ? build[k]() : '')).join('');
    if (!tiles) return '';
    return `<section class="panel ${half ? 'half' : ''}">
      <div class="st"><ha-icon icon="mdi:view-grid-outline"></ha-icon>Details</div>
      <div class="dgrid">${tiles}</div>
    </section>`;
  }

  _sunTile(chev) {
    const s = this.card._sun;
    if (!s?.attributes?.next_rising || !s?.attributes?.next_setting) return '';
    const nr = new Date(s.attributes.next_rising), ns = new Date(s.attributes.next_setting);
    const up = s.state === 'above_horizon';
    const rise = up ? new Date(nr.getTime() - 864e5) : nr;
    const set = ns;
    let dot = '';
    if (up) {
      const t = Math.min(1, Math.max(0, (Date.now() - rise) / (set - rise)));
      const th = Math.PI * (1 - t);
      const x = (50 + 40 * Math.cos(th)).toFixed(1), y = (48 - 38 * Math.sin(th)).toFixed(1);
      dot = `<circle cx="${x}" cy="${y}" r="10" fill="#FFC94A" opacity=".25"/><circle cx="${x}" cy="${y}" r="5.5" fill="#FFC94A"/>`;
    }
    const ft = (d) => { const t = this.card._fmtTime(d, false); return t.hm + (t.ap ? ' ' + t.ap : ''); };
    const len = Math.max(0, (set - rise) / 36e5);
    const h = Math.floor(len), m = Math.round((len - h) * 60);
    return `<div class="dt wide" data-act="more:${esc(s.entity_id || this.card._config.sonnen_entitaet)}"><div class="dtl"><ha-icon icon="mdi:weather-sunset"></ha-icon>Sonne${up ? '' : ' (nächster Tag)'}${chev}</div>
      <svg class="sunarc" viewBox="0 0 100 54" preserveAspectRatio="xMidYMax meet">
        <line x1="2" y1="48" x2="98" y2="48" stroke="currentColor" stroke-opacity=".25"/>
        <path d="M10 48 A40 38 0 0 1 90 48" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.5" stroke-dasharray="2 3"/>
        ${dot}
      </svg>
      <div class="srow"><span><ha-icon icon="mdi:weather-sunset-up"></ha-icon>${ft(rise)}</span><span class="mid">${h} h ${m} min Tageslicht</span><span><ha-icon icon="mdi:weather-sunset-down"></ha-icon>${ft(set)}</span></div>
    </div>`;
  }

  /* ------------------------------------------------ Unter-Pop-ups */

  _renderSub(fresh) {
    const ov = this.root?.querySelector('.ov');
    if (!ov) return;
    let w = this.root.querySelector('.subov');
    const top = this._stack[this._stack.length - 1];
    if (!top) {
      if (w) { w.classList.remove('show'); setTimeout(() => w.remove(), 220); }
      return;
    }
    if (!w) {
      w = document.createElement('div');
      w.className = 'subov' + (fresh ? '' : ' show');
      ov.appendChild(w);
      if (fresh) requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('show')));
    }
    let title = '', nav = '', body = '';
    if (top.type === 'hist') ({ title, body } = this._subHist(top));
    else if (top.type === 'hour') ({ title, nav, body } = this._subHour(top));
    else if (top.type === 'day') ({ title, nav, body } = this._subDay(top));

    w.innerHTML = `<div class="sdlg" role="dialog" aria-modal="true">
      <div class="sh">
        ${this._stack.length > 1 ? `<button class="ib" data-back aria-label="Zurück"><ha-icon icon="mdi:arrow-left"></ha-icon></button>` : ''}
        <div class="stitle">${title}</div>
        ${nav}
        <button class="ib sx" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${body}
    </div>`;
    this._bindHours(w);
    if (top.type === 'hist') this._fillHist(w, top);
  }

  _navBtns(prevOk, nextOk) {
    return `<button class="ib" data-nav="-1" ${prevOk ? '' : 'disabled'} aria-label="Zurück"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
      <button class="ib" data-nav="1" ${nextOk ? '' : 'disabled'} aria-label="Weiter"><ha-icon icon="mdi:chevron-right"></ha-icon></button>`;
  }

  _fieldTiles(f) {
    const a = this.card._st?.attributes || {};
    const wu = a.wind_speed_unit || 'km/h', pu = a.pressure_unit || 'hPa', ru = a.precipitation_unit || 'mm';
    const T = (i, l, v) => `<div class="ft"><div class="dtl"><ha-icon icon="${i}"></ha-icon>${l}</div><div class="ftv">${v}</div></div>`;
    const out = [];
    if (isNum(f.precipitation_probability)) out.push(T('mdi:water-percent', 'Regenrisiko', `${Math.round(f.precipitation_probability)} <small>%</small>`));
    if (isNum(f.precipitation)) out.push(T('mdi:weather-rainy', 'Niederschlag', `${fmtNum(f.precipitation, 1)} <small>${esc(ru)}</small>`));
    if (isNum(f.apparent_temperature)) out.push(T('mdi:thermometer-lines', 'Gefühlt', `${fmtNum(f.apparent_temperature, 0)}°`));
    if (isNum(f.wind_speed)) {
      const deg = bearingDeg(f.wind_bearing);
      out.push(T('mdi:weather-windy', 'Wind', `${fmtNum(f.wind_speed, 0)} <small>${esc(wu)}${deg !== null ? ' · ' + bearingText(deg) : ''}</small>`));
    }
    if (isNum(f.wind_gust_speed)) out.push(T('mdi:weather-windy-variant', 'Böen', `${fmtNum(f.wind_gust_speed, 0)} <small>${esc(wu)}</small>`));
    if (isNum(f.humidity)) out.push(T('mdi:water-percent', 'Luftfeuchte', `${Math.round(f.humidity)} <small>%</small>`));
    if (isNum(f.cloud_coverage)) out.push(T('mdi:cloud-percent-outline', 'Bewölkung', `${Math.round(f.cloud_coverage)} <small>%</small>`));
    if (isNum(f.uv_index)) out.push(T('mdi:sun-wireless-outline', 'UV-Index', fmtNum(f.uv_index, 0)));
    if (isNum(f.pressure)) out.push(T('mdi:gauge', 'Luftdruck', `${fmtNum(f.pressure, 0)} <small>${esc(pu)}</small>`));
    if (isNum(f.dew_point)) out.push(T('mdi:water-thermometer-outline', 'Taupunkt', `${fmtNum(f.dew_point, 0)}°`));
    return out.length ? `<div class="fgrid">${out.join('')}</div>` : '';
  }

  _subHour(top) {
    const card = this.card, c = card._config;
    const list = card._hourly();
    let idx = list.findIndex((f) => new Date(f.datetime).getTime() === top.t);
    if (idx < 0) idx = 0;
    const f = list[idx];
    if (!f) return { title: 'Stunde', nav: '', body: `<div class="empty">Keine Daten für diese Stunde.</div>` };
    const d = new Date(f.datetime);
    const title = `<ha-icon icon="mdi:clock-outline"></ha-icon>${this._dayName(d, true)}, ${card._hourLabel(d)}`;
    const body = `<div class="big">
        <div class="bi">${wIcon(f.condition, card._hourNight(f), c.animationen)}</div>
        <div><div class="bv">${fmtNum(f.temperature, c.nachkommastellen)}°</div><div class="bs">${condLabel(f.condition)}</div></div>
      </div>
      ${this._fieldTiles(f)}
      <button class="morebtn" data-act="day:${dayKey(d)}"><ha-icon icon="mdi:calendar-today"></ha-icon>Ganzen Tag anzeigen</button>`;
    return { title, nav: this._navBtns(idx > 0, idx < list.length - 1), body };
  }

  _subDay(top) {
    const card = this.card, c = card._config;
    const days = card._daily();
    let idx = days.findIndex((d) => dayKey(new Date(d.datetime)) === top.key);
    if (idx < 0) idx = 0;
    const f = days[idx];
    if (!f) return { title: 'Tag', nav: '', body: `<div class="empty">Keine Daten für diesen Tag.</div>` };
    const d = new Date(f.datetime);
    const key = dayKey(d);
    const title = `<ha-icon icon="mdi:calendar"></ha-icon>${this._dayName(d, true)}, ${d.getDate()}.${d.getMonth() + 1}.`;
    const now = Date.now();
    const hours = card._hourly().filter((h) => dayKey(new Date(h.datetime)) === key && new Date(h.datetime).getTime() > now - 3600e3);
    const hi = isNum(f.temperature) ? `${fmtNum(f.temperature, 0)}°` : '–';
    const lo = isNum(f.templow) ? ` <small>/ ${fmtNum(f.templow, 0)}°</small>` : '';
    const body = `<div class="big">
        <div class="bi">${wIcon(f.condition, false, c.animationen)}</div>
        <div><div class="bv">${hi}${lo}</div><div class="bs">${condLabel(f.condition)}</div></div>
      </div>
      ${this._fieldTiles(f)}
      ${hours.length ? `<div class="st"><ha-icon icon="mdi:clock-outline"></ha-icon>Stündlich</div>${this._hourlySvg(hours, this._useProb(hours))}` : ''}`;
    return { title, nav: this._navBtns(idx > 0, idx < days.length - 1), body };
  }

  _subHist(top) {
    const card = this.card;
    const m = WPK_METRICS[top.metric];
    const v = card._val(top.metric);
    const src = card._metricSrc(top.metric);
    const ranges = [[24, '24 Std.'], [48, '48 Std.'], [168, '7 Tage']];
    const title = `<ha-icon icon="${m.i}"></ha-icon>${m.l}`;
    const body = `<div class="big">
        <div><div class="bv">${v !== null ? fmtNum(v, m.d) + unitHtml(card._unit(top.metric)) : '–'}</div><div class="bs">Aktuell</div></div>
        <div class="ranges">${ranges.map(([r, l]) => `<button class="rb ${r === top.range ? 'on' : ''}" data-range="${r}">${l}</button>`).join('')}</div>
      </div>
      <div class="hg"><div class="empty">Verlauf wird geladen …</div></div>
      <div class="stats"></div>
      <button class="morebtn" data-act="more:${esc(src.entity)}"><ha-icon icon="mdi:open-in-new"></ha-icon>Mehr Infos</button>`;
    return { title, body };
  }

  async _loadHist(key, range) {
    const ck = `${key}|${range}`;
    const hit = this._hcache[ck];
    if (hit && Date.now() - hit.ts < 120000) return hit.pts;
    const src = this.card._metricSrc(key);
    const hass = this.card._hass;
    const end = new Date();
    const start = new Date(end.getTime() - range * 36e5);
    const res = await hass.callWS({
      type: 'history/history_during_period',
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      entity_ids: [src.entity],
      minimal_response: !src.attr,
      no_attributes: !src.attr,
      significant_changes_only: false,
    });
    const raw = res?.[src.entity] || [];
    const pts = [];
    for (const p of raw) {
      const t = (p.lu ?? p.lc ?? 0) * 1000;
      const v = src.attr ? p.a?.[src.attr] : p.s;
      if (isNum(v)) pts.push({ t: Math.max(t, start.getTime()), v: Number(v) });
    }
    pts.sort((x, y) => x.t - y.t);
    this._hcache[ck] = { ts: Date.now(), pts };
    return pts;
  }

  _fillHist(w, top) {
    const hg = w.querySelector('.hg');
    const stats = w.querySelector('.stats');
    this._loadHist(top.metric, top.range)
      .then((pts) => {
        if (!hg.isConnected || this._stack[this._stack.length - 1] !== top) return;
        const st = this._drawHist(hg, pts, top.metric, top.range);
        if (!st) { stats.innerHTML = ''; return; }
        const m = WPK_METRICS[top.metric];
        const u = unitHtml(this.card._unit(top.metric));
        stats.innerHTML = [['Min', st.min], ['Max', st.max], ['Ø', st.avg]]
          .map(([l, v]) => `<div class="stat"><span>${l}</span><b>${fmtNum(v, m.d)}${u}</b></div>`).join('');
      })
      .catch((err) => {
        console.warn(`${WPK_TAG}: Verlauf konnte nicht geladen werden`, err);
        if (hg.isConnected) hg.innerHTML = `<div class="empty">Verlauf konnte nicht geladen werden.</div>`;
      });
  }

  _drawHist(el, pts, key, range) {
    const card = this.card;
    const m = WPK_METRICS[key];
    if (!pts.length) {
      el.innerHTML = `<div class="empty">Kein Verlauf vorhanden. Wird die Entität vom Recorder aufgezeichnet?</div>`;
      return null;
    }
    const W = Math.max(260, el.clientWidth || 560), H = 200, L = 38, R = 10, T = 12, B = 24;
    const now = Date.now(), t0 = now - range * 36e5;
    const p = [...pts, { t: now, v: pts[pts.length - 1].v }];
    const nb = Math.max(20, Math.min(240, Math.floor((W - L - R) / 2)));
    const bw = (now - t0) / nb;
    const buckets = [];
    let last = p[0].v, j = 0;
    for (let b = 0; b < nb; b++) {
      const bs = t0 + b * bw, be = bs + bw;
      let sum = 0, n = 0;
      while (j < p.length && p[j].t < be) {
        if (p[j].t >= bs) { sum += p[j].v; n++; }
        last = p[j].v;
        j++;
      }
      buckets.push({ t: bs + bw / 2, v: n ? sum / n : last });
    }
    const vals = buckets.map((b) => b.v);
    const realMin = Math.min(...pts.map((x) => x.v)), realMax = Math.max(...pts.map((x) => x.v));
    let mn = Math.min(...vals), mx = Math.max(...vals);
    if (mx - mn < 1e-6) { mn -= 1; mx += 1; }
    const pad = (mx - mn) * 0.12;
    mn -= pad; mx += pad;
    const xOf = (t) => L + ((t - t0) / (now - t0)) * (W - L - R);
    const yOf = (v) => T + (1 - (v - mn) / (mx - mn)) * (H - T - B);
    const dec = m.d > 0 && mx - mn < 6 ? 1 : 0;
    const isF = card._cur().isF;

    let g = '';
    for (let k = 0; k <= 3; k++) {
      const v = mn + ((mx - mn) * k) / 3;
      const y = yOf(v).toFixed(1);
      g += `<line class="grd" x1="${L}" y1="${y}" x2="${W - R}" y2="${y}"/><text x="${L - 6}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end">${fmtNum(v, dec)}</text>`;
    }
    const start = new Date(t0);
    if (range <= 48) {
      const step = range <= 24 ? 6 : 12;
      const d = new Date(start); d.setMinutes(0, 0, 0);
      d.setHours(Math.ceil((d.getHours() + (start.getMinutes() > 0 ? 1 : 0)) / step) * step);
      for (; d.getTime() < now; d.setHours(d.getHours() + step)) {
        const x = xOf(d.getTime());
        if (x < L + 10 || x > W - R - 10) continue;
        const lbl = d.getHours() === 0 ? this._dayName(d, false) : card._hourLabel(d);
        g += `<line class="grd" x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${H - B}"/><text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle">${lbl}</text>`;
      }
    } else {
      const d = new Date(start); d.setHours(24, 0, 0, 0);
      for (; d.getTime() < now; d.setDate(d.getDate() + 1)) {
        const x = xOf(d.getTime());
        g += `<line class="grd" x1="${x.toFixed(1)}" y1="${T}" x2="${x.toFixed(1)}" y2="${H - B}"/><text x="${(x + 4).toFixed(1)}" y="${H - 6}">${d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '')}</text>`;
      }
    }

    const gid = 'wph' + Math.random().toString(36).slice(2, 8);
    const line = buckets.map((b, i) => `${i ? 'L' : 'M'} ${xOf(b.t).toFixed(1)} ${yOf(b.v).toFixed(1)}`).join(' ');
    const area = `${line} L ${xOf(buckets[buckets.length - 1].t).toFixed(1)} ${H - B} L ${xOf(buckets[0].t).toFixed(1)} ${H - B} Z`;
    const stroke = m.temp
      ? `<linearGradient id="${gid}s" gradientUnits="userSpaceOnUse" x1="0" y1="${yOf(mx - pad)}" x2="0" y2="${yOf(mn + pad)}"><stop offset="0%" stop-color="${tempColor(mx - pad, isF)}"/><stop offset="100%" stop-color="${tempColor(mn + pad, isF)}"/></linearGradient>`
      : '';
    const col = m.temp ? `url(#${gid}s)` : '#5AB4FF';
    const fillCol = m.temp ? tempColor(realMax, isF) : '#5AB4FF';

    el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
        <defs>${stroke}<linearGradient id="${gid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${fillCol}" stop-opacity=".35"/><stop offset="100%" stop-color="${fillCol}" stop-opacity="0"/></linearGradient></defs>
        ${g}
        <path d="${area}" fill="url(#${gid}a)"/>
        <path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        <line class="cur" x1="0" y1="${T}" x2="0" y2="${H - B}" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="3 3" style="display:none"/>
        <circle class="curd" r="5" fill="#fff" stroke="${m.temp ? tempColor(realMax, isF) : '#5AB4FF'}" stroke-width="2.5" style="display:none"/>
      </svg><div class="tip"></div>`;

    const svg = el.querySelector('svg');
    const cur = svg.querySelector('.cur'), curd = svg.querySelector('.curd'), tip = el.querySelector('.tip');
    const unit = unitHtml(card._unit(key));
    const show = (clientX) => {
      const r = svg.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) * W;
      const i = Math.min(nb - 1, Math.max(0, Math.floor(((x - L) / (W - L - R)) * nb)));
      const b = buckets[i];
      const bx = xOf(b.t), by = yOf(b.v);
      cur.setAttribute('x1', bx); cur.setAttribute('x2', bx); cur.style.display = '';
      curd.setAttribute('cx', bx); curd.setAttribute('cy', by); curd.style.display = '';
      const d = new Date(b.t);
      const tm = card._fmtTime(d, false);
      const when = range > 24 ? `${this._dayName(d, false)} ${tm.hm}${tm.ap ? ' ' + tm.ap : ''}` : `${tm.hm}${tm.ap ? ' ' + tm.ap : ''}`;
      tip.innerHTML = `${fmtNum(b.v, m.d)}${unit} · ${when}`;
      tip.style.display = 'block';
      const px = (bx / W) * r.width;
      tip.style.left = `${Math.min(r.width - 60, Math.max(60, px))}px`;
    };
    const hide = () => { cur.style.display = 'none'; curd.style.display = 'none'; tip.style.display = 'none'; };
    svg.addEventListener('pointermove', (e) => show(e.clientX));
    svg.addEventListener('pointerdown', (e) => show(e.clientX));
    svg.addEventListener('pointerleave', hide);

    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    return { min: realMin, max: realMax, avg };
  }
}

/* ------------------------------------------------------ Karte */

class WetterPopupKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement('wetter-popup-karte-editor');
  }

  static getStubConfig(hass) {
    const e = Object.keys(hass?.states || {}).find((k) => k.startsWith('weather.'));
    return { entity: e || '' };
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._fc = { hourly: null, daily: null };
    this._subs = [];
    this._gen = 0;
    this._subscribed = false;
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error('Bitte eine Wetter-Entität (weather.*) angeben');
    const oldEntity = this._config?.entity;
    this._config = wpkNorm({ ...WPK_DEFAULTS, ...config });
    if (oldEntity && oldEntity !== config.entity) {
      this._unsub();
      this._fc = { hourly: null, daily: null };
    }
    this._lastFit = '';
    this._render();
    this._subscribe();
    this._startClock();
    if (this._popup?.isOpen) this._popup.render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    const c = this._config;
    const st = hass.states[c.entity];
    const ts = c.temperatur_sensor ? hass.states[c.temperatur_sensor] : null;
    const sun = hass.states[c.sonnen_entitaet];
    const extra = ['luftfeuchte_sensor', 'wind_sensor', 'luftdruck_sensor'].map((k) => (c[k] ? hass.states[c[k]] : null));
    const extraChanged = extra.some((s, i) => s !== this._extra?.[i]);
    if (first || st !== this._st || ts !== this._ts || sun?.state !== this._sun?.state || extraChanged) {
      this._st = st;
      this._ts = ts;
      this._sun = sun;
      this._extra = extra;
      this._render();
      if (this._popup?.isOpen) this._popup.render();
    } else {
      this._sun = sun;
    }
    this._subscribe();
  }

  connectedCallback() {
    clearTimeout(this._discT);
    this._subscribe();
    this._startClock();
    if (!this._ro && window.ResizeObserver) {
      this._ro = new ResizeObserver(() => this._scheduleFit());
      this._ro.observe(this);
    }
    this._scheduleFit();
  }

  disconnectedCallback() {
    clearTimeout(this._discT);
    this._discT = setTimeout(() => {
      if (this.isConnected) return;
      this._unsub();
      this._stopClock();
      this._popup?.close(true);
      this._ro?.disconnect();
      this._ro = null;
    }, 300);
  }

  getCardSize() {
    return Math.max(2, Math.ceil((Number(this._config?.kachel_hoehe) || 180) / 50));
  }

  getGridOptions() {
    return { columns: 6, rows: 3, min_columns: 2, min_rows: 1 };
  }

  /* --- Daten */
  _subscribe() {
    if (!this._hass || !this._config || !this.isConnected || this._subscribed) return;
    if (!this._hass.connection) return;
    this._subscribed = true;
    const gen = ++this._gen;
    const ent = this._config.entity;
    const sf = this._hass.states[ent]?.attributes?.supported_features;
    const want = [];
    if (sf === undefined) want.push(['hourly', 'hourly'], ['daily', 'daily']);
    else {
      if (sf & 2) want.push(['hourly', 'hourly']);
      else if (sf & 4) want.push(['twice_daily', 'hourly']);
      if (sf & 1) want.push(['daily', 'daily']);
    }
    for (const [type, key] of want) {
      this._hass.connection
        .subscribeMessage(
          (ev) => {
            if (gen !== this._gen) return;
            this._fc[key] = Array.isArray(ev?.forecast) ? ev.forecast : [];
            this._dataChanged();
          },
          { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: ent }
        )
        .then((unsub) => {
          if (gen !== this._gen) { try { unsub(); } catch (e) { /* egal */ } }
          else this._subs.push(unsub);
        })
        .catch((err) => console.warn(`${WPK_TAG}: Vorhersage "${type}" nicht verfügbar`, err));
    }
  }

  _unsub() {
    this._gen++;
    this._subs.forEach((u) => { try { u(); } catch (e) { /* egal */ } });
    this._subs = [];
    this._subscribed = false;
  }

  _dataChanged() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      this._render();
      if (this._popup?.isOpen) this._popup.render();
    });
  }

  _hourly() {
    return this._fc.hourly || [];
  }

  _daily() {
    if (this._fc.daily && this._fc.daily.length) return this._fc.daily;
    const attr = this._st?.attributes?.forecast;
    if (Array.isArray(attr) && attr.length) return attr;
    const h = this._fc.hourly;
    return h && h.length ? deriveDaily(h) : [];
  }

  _todayForecast() {
    const d = this._daily();
    const now = new Date();
    return d.find((f) => sameDay(new Date(f.datetime), now)) || null;
  }

  _cur() {
    const st = this._st;
    const a = st?.attributes || {};
    const temp = this._val('temperatur');
    const unit = a.temperature_unit || this._hass?.config?.unit_system?.temperature || '°C';
    return { cond: st?.state, temp, a, isF: String(unit).includes('F') };
  }

  /* Woher kommt ein Messwert: eigener Sensor oder Attribut der Wetter-Entität */
  _metricSrc(key) {
    const m = WPK_METRICS[key];
    const c = this._config;
    const sens = m?.sensor ? c[m.sensor] : '';
    if (sens && this._hass?.states[sens]) return { entity: sens, attr: null };
    return { entity: c.entity, attr: m?.attr };
  }

  _val(key) {
    const src = this._metricSrc(key);
    if (!src.attr) {
      const s = this._hass?.states[src.entity];
      return isNum(s?.state) ? Number(s.state) : null;
    }
    const v = this._st?.attributes?.[src.attr];
    return isNum(v) ? Number(v) : null;
  }

  _unit(key) {
    const m = WPK_METRICS[key];
    if (!m) return '';
    if (m.temp) return '°';
    const src = this._metricSrc(key);
    if (!src.attr) return this._hass?.states[src.entity]?.attributes?.unit_of_measurement || m.u || m.du || '';
    if (m.u !== undefined) return m.u;
    return this._st?.attributes?.[m.ua] || m.du || '';
  }

  _isNight() {
    const s = this._sun;
    if (s && (s.state === 'below_horizon' || s.state === 'above_horizon')) return s.state === 'below_horizon';
    const h = new Date().getHours();
    return h < 7 || h >= 19;
  }

  _hourNight(f) {
    if (typeof f.is_daytime === 'boolean') return !f.is_daytime;
    const d = new Date(f.datetime);
    const h = d.getHours() + d.getMinutes() / 60;
    const a = this._sun?.attributes;
    const r = a?.next_rising ? new Date(a.next_rising) : null;
    const s = a?.next_setting ? new Date(a.next_setting) : null;
    const rise = r ? r.getHours() + r.getMinutes() / 60 : 7;
    const set = s ? s.getHours() + s.getMinutes() / 60 : 19;
    return h < rise || h >= set;
  }

  /* --- Zeit */
  _fmtTime(d, withSec) {
    const h12 = this._config?.zeitformat === '12';
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const s = String(d.getSeconds()).padStart(2, '0');
    let ap = '';
    if (h12) { ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; }
    return { hm: `${h12 ? h : String(h).padStart(2, '0')}:${m}`, sec: withSec ? `:${s}` : '', ap };
  }

  _fmtDate(d) {
    return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  _hourLabel(d) {
    if (this._config?.zeitformat === '12') {
      const h = d.getHours();
      return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
    }
    return `${String(d.getHours()).padStart(2, '0')} Uhr`;
  }

  _startClock() {
    this._stopClock();
    if (!this._config) return;
    const tick = () => {
      this._updateClock();
      const ms = this._config?.sekunden ? 1000 - (Date.now() % 1000) : 60000 - (Date.now() % 60000);
      this._clockT = setTimeout(tick, ms + 20);
    };
    tick();
  }

  _stopClock() {
    clearTimeout(this._clockT);
  }

  _updateClock() {
    const r = this.shadowRoot;
    if (!r || !this._config) return;
    const t = this._fmtTime(new Date(), this._config.sekunden);
    const hm = r.querySelector('.hm');
    if (hm) {
      hm.textContent = t.hm;
      r.querySelector('.sec').textContent = t.sec;
      r.querySelector('.ap').textContent = t.ap;
    }
    const dt = r.querySelector('.date');
    if (dt) dt.textContent = this._fmtDate(new Date());
    if (this._popup?.isOpen) this._popup.updateClock();
  }

  /* --- Kachel */
  _render() {
    if (!this._config) return;
    const c = this._config;
    const { cond, temp, a } = this._cur();
    const night = cond === 'clear-night' || this._isNight();
    const kachel = hfKachel(c, WPK_FARBEN_OPT);
    const dyn = kachel.art === 'standard';
    const t = this._fmtTime(new Date(), c.sekunden);
    const today = this._todayForecast();
    const now = Date.now();
    const next = this._hourly().find((f) => new Date(f.datetime).getTime() > now - 3600e3);
    const prob = isNum(next?.precipitation_probability) ? next.precipitation_probability : today?.precipitation_probability;
    const wind = this._val('wind');

    let chips = '';
    if (c.kachel_infos) {
      const ch = [];
      if (c.name) ch.push(`<span class="chip"><ha-icon icon="mdi:map-marker-outline"></ha-icon>${esc(c.name)}</span>`);
      if (today && isNum(today.temperature)) {
        ch.push(`<span class="chip" data-act="day:today" title="Heute im Detail"><ha-icon icon="mdi:arrow-up-thin"></ha-icon>${fmtNum(today.temperature, 0)}°${isNum(today.templow) ? `<ha-icon icon="mdi:arrow-down-thin"></ha-icon>${fmtNum(today.templow, 0)}°` : ''}</span>`);
      }
      if (isNum(prob)) ch.push(`<span class="chip" data-act="day:today" title="Regen heute"><ha-icon icon="mdi:water-outline"></ha-icon>${Math.round(prob)} %</span>`);
      if (wind !== null) ch.push(`<span class="chip" data-act="hist:wind" title="Windverlauf"><ha-icon icon="mdi:weather-windy"></ha-icon>${fmtNum(wind, 0)} ${esc(this._unit('wind'))}</span>`);
      chips = ch.length ? `<div class="chips">${ch.join('')}</div>` : '';
    }

    const stunden = c.kachel_infos ? this._hourly().filter((f) => new Date(f.datetime).getTime() > now).slice(0, 7).map((f) =>
      `<span>${new Date(f.datetime).getHours()} Uhr<b>${isNum(f.temperature) ? fmtNum(f.temperature, 0) + '°' : '–'}</b>${isNum(f.precipitation_probability) ? Math.round(f.precipitation_probability) + ' %' : ''}</span>`).join('') : '';

    this.shadowRoot.innerHTML = `<style>${WPK_ICON_CSS}${WPK_TILE_CSS}</style>
      <ha-card class="tile bg-${kachel.art === 'transparent' ? 'transparent' : 'hasos'}${kachel.hell ? ' hell' : ''} lay-${esc(c.kachel_layout)}" role="button" tabindex="0" aria-label="Wetter-Details öffnen"
        style="--tile-h:${Number(c.kachel_hoehe) || 180}px;--clock:${Number(c.uhr_groesse) || 64}px;--icon:${Number(c.icon_groesse) || 84}px;--wkbg:${kachel.bg};">
        ${dyn && c.partikel && c.animationen ? particles(cond, night) : ''}
        <div class="clockwrap">
          <div class="time"><span class="hm">${t.hm}</span><span class="sec">${t.sec}</span><span class="ap">${t.ap}</span></div>
          ${c.datum_anzeigen ? `<div class="date">${this._fmtDate(new Date())}</div>` : ''}
        </div>
        <div class="wx">
          <div class="icon">${wIcon(cond, night, c.animationen)}</div>
          <div class="tempwrap">
            <div class="temp" data-act="hist:temperatur" title="Temperaturverlauf">${isNum(temp) ? fmtNum(temp, c.nachkommastellen) + '°' : '–'}</div>
            <div class="cond">${condLabel(cond)}</div>
          </div>
        </div>
        ${chips}
        ${hfMehr(stunden, 'stunden')}
      </ha-card>`;

    const card = this.shadowRoot.querySelector('ha-card');
    card.addEventListener('pointerdown', (e) => { this._pd = { x: e.clientX, y: e.clientY }; });
    card.addEventListener('click', (e) => {
      const p = this._pd;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) return;
      const actEl = e.composedPath().find((n) => n?.dataset?.act);
      this._open(actEl ? actEl.dataset.act : null);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._open(null); }
    });
    this._lastFit = '';
    this._scheduleFit();
  }

  _open(act) {
    this.dispatchEvent(new CustomEvent('haptic', { detail: 'light', bubbles: true, composed: true }));
    if (!this._popup) this._popup = new WetterPopup(this);
    this._popup.open(act);
  }

  /* --- Automatische Anpassung an die Kartengröße */
  _scheduleFit() {
    if (this._fitRaf) return;
    this._fitRaf = requestAnimationFrame(() => {
      this._fitRaf = null;
      this._fit();
    });
  }

  _fit() {
    const c = this._config;
    const card = this.shadowRoot?.querySelector('ha-card');
    if (!c || !card || !this.isConnected) return;
    const tileH = Number(c.kachel_hoehe) || 180;

    if (!c.auto_anpassen) {
      card.style.minHeight = `${tileH}px`;
      card.style.setProperty('--s', '1');
      card.classList.remove('nochips', 'nodate', 'narrow');
      return;
    }

    // 1) Wie viel Platz gibt der Container vor? (Karte kurz auf 0 setzen und Elternelement messen)
    const prevH = this.style.height, prevO = this.style.overflow;
    card.style.minHeight = '0px';
    this.style.height = '0px';
    this.style.overflow = 'hidden';
    let avail = 0, el = this;
    for (let i = 0; i < 5; i++) {
      el = el.parentElement || (el.getRootNode && el.getRootNode().host);
      if (!el) break;
      const h = el.getBoundingClientRect().height;
      if (h > 4) { avail = h; break; }
    }
    this.style.height = prevH;
    this.style.overflow = prevO;
    card.style.minHeight = avail && avail < tileH ? '0px' : `${tileH}px`;

    const w = card.clientWidth, h = card.clientHeight;
    if (!w || !h) return;
    const key = `${w}x${h}`;
    if (key === this._lastFit) return;

    // 2) Schmal und hoch? -> untereinander anordnen
    card.classList.toggle('narrow', c.kachel_layout !== 'zentriert' && w < 250 && h > w * 0.75);

    // 3) Schrittweise verkleinern, erst Infozeile, dann Datum/Wettertext ausblenden
    const clockwrap = this.shadowRoot.querySelector('.clockwrap');
    const time = this.shadowRoot.querySelector('.time');
    const tempwrap = this.shadowRoot.querySelector('.tempwrap');
    const wx = this.shadowRoot.querySelector('.wx');
    const fits = () => {
      if (card.scrollHeight > card.clientHeight + 1) return false;
      if (card.scrollWidth > card.clientWidth + 1) return false;
      if (time && clockwrap && time.scrollWidth > clockwrap.clientWidth + 1) return false;
      if (tempwrap && wx && tempwrap.scrollWidth > wx.clientWidth + 1 && wx.clientWidth > 0) return false;
      return true;
    };
    const set = (s, lvl) => {
      card.style.setProperty('--s', s.toFixed(3));
      card.classList.toggle('nochips', lvl >= 1);
      card.classList.toggle('nodate', lvl >= 2);
    };
    // Stundenleiste (Design Signal) weicht zuerst, bevor etwas kleiner wird
    card.classList.remove('nostunden');
    set(1, 0);
    if (!fits()) card.classList.add('nostunden');
    const plan = [[0, 0.8], [1, 0.6], [2, 0.3]];
    let done = false;
    for (const [lvl, minS] of plan) {
      let s = 1;
      for (;;) {
        set(s, lvl);
        if (fits()) { done = true; break; }
        if (s <= minS) break;
        s = Math.max(minS, s * 0.93);
      }
      if (done) break;
    }
    this._lastFit = `${card.clientWidth}x${card.clientHeight}`;
  }
}

/* ------------------------------------------------------ Editor */

const WPK_LABELS = {
  entity: 'Wetter-Entität',
  name: 'Ort / Name (optional)',
  temperatur_sensor: 'Temperatur-Sensor (z. B. Außenfühler)',
  luftfeuchte_sensor: 'Luftfeuchte-Sensor',
  wind_sensor: 'Wind-Sensor',
  luftdruck_sensor: 'Luftdruck-Sensor',
  sonnen_entitaet: 'Sonnen-Entität',
  zeitformat: 'Zeitformat',
  sekunden: 'Sekunden anzeigen',
  datum_anzeigen: 'Datum anzeigen',
  kachel_layout: 'Anordnung',
  kachel_infos: 'Infozeile (Höchst/Tiefst, Regen, Wind)',
  partikel: 'Wettereffekte im Hintergrund (Regen, Schnee, Sterne)',
  animationen: 'Animierte Symbole',
  auto_anpassen: 'Automatisch an Kartengröße anpassen',
  kachel_hoehe: 'Kachel-Höhe (Mindesthöhe)',
  uhr_groesse: 'Schriftgröße Uhr (maximal)',
  icon_groesse: 'Größe Wettersymbol (maximal)',
  nachkommastellen: 'Nachkommastellen Temperatur',
  popup_breite: 'Pop-up-Breite (PC)',
  popup_bereiche: 'Bereiche im Pop-up (Reihenfolge per Ziehen)',
  stunden: 'Anzahl Stunden',
  stunden_regen: 'Regenanzeige stündlich',
  tage: 'Anzahl Tage',
  verlauf_zeitraum: 'Standard-Zeitraum Verlaufsgraph',
  details: 'Detail-Kacheln (Reihenfolge per Ziehen)',
};

const WPK_SCHEMA = [
  { name: 'entity', required: true, selector: { entity: { domain: 'weather' } } },
  { name: 'name', selector: { text: {} } },
  {
    type: 'expandable', name: '', flatten: true, title: 'Kachel', icon: 'mdi:card-outline',
    schema: [
      {
        type: 'grid', name: '', flatten: true,
        schema: [
          { name: 'zeitformat', selector: { select: { mode: 'dropdown', options: [{ value: '24', label: '24 Stunden' }, { value: '12', label: '12 Stunden (AM/PM)' }] } } },
          { name: 'kachel_layout', selector: { select: { mode: 'dropdown', options: [{ value: 'standard', label: 'Uhr links, Wetter rechts' }, { value: 'zentriert', label: 'Zentriert untereinander' }] } } },
          { name: 'nachkommastellen', selector: { number: { min: 0, max: 1, step: 1, mode: 'box' } } },
          { name: 'kachel_hoehe', selector: { number: { min: 60, max: 400, step: 5, mode: 'box', unit_of_measurement: 'px' } } },
          { name: 'uhr_groesse', selector: { number: { min: 24, max: 140, step: 2, mode: 'box', unit_of_measurement: 'px' } } },
          { name: 'icon_groesse', selector: { number: { min: 32, max: 180, step: 2, mode: 'box', unit_of_measurement: 'px' } } },
        ],
      },
      { name: 'auto_anpassen', selector: { boolean: {} } },
      { name: 'sekunden', selector: { boolean: {} } },
      { name: 'datum_anzeigen', selector: { boolean: {} } },
      { name: 'kachel_infos', selector: { boolean: {} } },
      { name: 'animationen', selector: { boolean: {} } },
      { name: 'partikel', selector: { boolean: {} } },
    ],
  },
  {
    type: 'expandable', name: '', flatten: true, title: 'Pop-up', icon: 'mdi:arrow-expand',
    schema: [
      {
        name: 'popup_bereiche',
        selector: { select: { multiple: true, reorder: true, mode: 'list', options: [
          { value: 'kopf', label: 'Kopfbereich (aktuelles Wetter + Uhr)' },
          { value: 'stunden', label: 'Stündlich (Temperatur & Regen)' },
          { value: 'tage', label: 'Nächste Tage' },
          { value: 'details', label: 'Details' },
        ] } },
      },
      {
        type: 'grid', name: '', flatten: true,
        schema: [
          { name: 'popup_breite', selector: { number: { min: 480, max: 1600, step: 10, mode: 'box', unit_of_measurement: 'px' } } },
          { name: 'stunden', selector: { number: { min: 6, max: 72, step: 1, mode: 'box' } } },
          { name: 'tage', selector: { number: { min: 2, max: 14, step: 1, mode: 'box' } } },
          { name: 'stunden_regen', selector: { select: { mode: 'dropdown', options: [
            { value: 'auto', label: 'Automatisch' },
            { value: 'wahrscheinlichkeit', label: 'Wahrscheinlichkeit (%)' },
            { value: 'menge', label: 'Menge (mm)' },
          ] } } },
          { name: 'verlauf_zeitraum', selector: { select: { mode: 'dropdown', options: [
            { value: '24', label: '24 Stunden' },
            { value: '48', label: '48 Stunden' },
            { value: '168', label: '7 Tage' },
          ] } } },
        ],
      },
    ],
  },
  {
    type: 'expandable', name: '', flatten: true, title: 'Details im Pop-up', icon: 'mdi:view-grid-outline',
    schema: [
      {
        name: 'details',
        selector: { select: { multiple: true, reorder: true, mode: 'list', options: [
          { value: 'gefuehlt', label: 'Gefühlte Temperatur' },
          { value: 'luftfeuchte', label: 'Luftfeuchtigkeit' },
          { value: 'wind', label: 'Wind (mit Kompass)' },
          { value: 'boeen', label: 'Böen' },
          { value: 'luftdruck', label: 'Luftdruck' },
          { value: 'uv', label: 'UV-Index' },
          { value: 'sichtweite', label: 'Sichtweite' },
          { value: 'taupunkt', label: 'Taupunkt' },
          { value: 'bewoelkung', label: 'Bewölkung' },
          { value: 'niederschlag', label: 'Regenmenge heute' },
          { value: 'sonne', label: 'Sonnenauf- und -untergang' },
        ] } },
      },
    ],
  },
  {
    type: 'expandable', name: '', flatten: true, title: 'Eigene Sensoren (optional, für Werte und Verlauf)', icon: 'mdi:thermometer',
    schema: [
      { name: 'temperatur_sensor', selector: { entity: { domain: 'sensor', device_class: 'temperature' } } },
      { name: 'luftfeuchte_sensor', selector: { entity: { domain: 'sensor', device_class: 'humidity' } } },
      { name: 'wind_sensor', selector: { entity: { domain: 'sensor' } } },
      { name: 'luftdruck_sensor', selector: { entity: { domain: 'sensor' } } },
      { name: 'sonnen_entitaet', selector: { entity: { domain: 'sun' } } },
    ],
  },
];

/* Felder ausblenden, die nur bei einer bestimmten Auswahl gelten */
function wpkSchemaFuer(cfg) {
  const zeigen = (s) => !(
    (s.only === 'kachel' && cfg.hintergrund !== 'farbe') ||
    (s.only === 'gradient' && cfg.gradient === false) ||
    (s.only === 'block' && cfg.block_hintergrund !== 'farbe') ||
    (s.only === 'akzent' && cfg.akzent !== 'farbe'));
  const filtern = (liste) => liste.filter(zeigen).map((s) => (s.schema ? { ...s, schema: filtern(s.schema) } : s));
  return filtern(WPK_SCHEMA);
}

class WetterPopupKarteEditor extends HTMLElement {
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
      this._form.computeLabel = (s) => WPK_LABELS[s.name] ?? s.title ?? s.name;
      this._form.addEventListener('value-changed', (e) => this._changed(e));
      this.appendChild(this._form);
      /* Farben (einheitlich für alle HasOS-Karten) */
      this._farben = document.createElement('hasos-farben-editor');
      this._farben.addEventListener('farben-changed', (e) => {
        const c = hfUebernehmen(this._config, e.detail.werte, WPK_FARBEN_OPT);
        delete c.hintergrund;
        this._config = c;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: c }, bubbles: true, composed: true }));
      });
      this.appendChild(hfBox(null, this._farben));
    }
    this._form.hass = this._hass;
    this._form.schema = wpkSchemaFuer(this._config);
    this._form.data = { ...WPK_DEFAULTS, ...this._config };
    this._farben.optionen = WPK_FARBEN_OPT;
    this._farben.hass = this._hass;
    this._farben.config = wpkNorm(this._config);
  }

  _changed(e) {
    e.stopPropagation();
    const v = { ...e.detail.value };
    const out = { ...this._config, type: this._config.type || `custom:${WPK_TAG}`, entity: v.entity || '' };
    const namen = (l) => l.flatMap((x) => (x.schema ? namen(x.schema) : x.name ? [x.name] : []));
    for (const k of namen(WPK_SCHEMA)) {
      if (k === 'type' || k === 'entity') continue;
      const val = v[k];
      if (val === undefined || val === null || val === '' || JSON.stringify(val) === JSON.stringify(WPK_DEFAULTS[k])) delete out[k];
      else out[k] = val;
    }
    this._config = out;
    if (this._form) {
      this._form.schema = wpkSchemaFuer(out);
      this._form.data = { ...WPK_DEFAULTS, ...out };
    }
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: out }, bubbles: true, composed: true }));
  }
}

/* ------------------------------------------------------ Registrierung */

hfEinbetten(WetterPopupKarte, {
  open: (k) => { if (!k._popup) k._popup = new WetterPopup(k); k._popup.open(null); },
  sperre: [[WetterPopup.prototype, 'close', (p) => p.card]],
  zu: (k) => k._popup && k._popup.close(true),
  css: HF_EINB_CSS.wetter,
}); 
if (!customElements.get(WPK_TAG)) customElements.define(WPK_TAG, WetterPopupKarte);
if (!customElements.get('wetter-popup-karte-editor')) customElements.define('wetter-popup-karte-editor', WetterPopupKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === WPK_TAG)) {
  window.customCards.push({
    type: WPK_TAG,
    name: 'Wetter Pop-up Karte',
    description: 'Große Uhr mit aktuellem Wetter – Pop-up mit Stundenverlauf, Regen, nächsten Tagen, Details und Verlaufsgraphen',
    preview: true,
  });
}

console.info(`%c WETTER-POPUP-KARTE %c v${WPK_VERSION} `, 'background:#2c62a3;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#5089a6;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
