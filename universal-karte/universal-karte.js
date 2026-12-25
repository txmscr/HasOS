/* Universal-Karte: eine Titelkachel, deren Pop-up beliebige Karten im Raster des Dashboards zeigt. */
const UK_VERSION = "1.2.4";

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

const ukEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/* Größe wie im Abschnitts-Dashboard: 12 Spalten, Zeilen zu 56 px. Eigene Angaben gehen vor denen der Karte. */
/* 12 Spalten = 540 px; breitere Karten machen das Pop-up breiter (bis Bildschirmbreite) */
const UK_MAX = 36, UK_SPALTE = 43;
const ukSpalten = (wunsch, platz) => Math.max(12, Math.min(wunsch, Math.floor((platz - 540) / UK_SPALTE) + 12));
const ukGroesse = (eigen, karte) => {
  const g = { ...karte, ...eigen };
  const sp = g.columns === "full" ? 12 : Math.round(Number(g.columns));
  const ze = Math.round(Number(g.rows));
  return { spalten: sp >= 1 ? Math.min(UK_MAX, sp) : 12, zeilen: ze >= 1 ? ze : null };
};
const UK_HOEHE = 56, UK_ABSTAND = 8;

/* ===== Status auf der Titelkachel: je Karte wählbar (kachel_status) ===== */
const ukArt = (k) => String(k.type).replace(/^custom:/, "");
const ukKartenName = (h, k) => k.name || k.title || k.titel || h?.states[k.entity]?.attributes.friendly_name || ukArt(k).replace(/-karte$/, "");
/* Listen dürfen Entity-IDs oder { entity } enthalten */
const ukIds = (l) => (Array.isArray(l) ? l : l ? [l] : []).map((x) => (typeof x === "string" ? x : x?.entity)).filter(Boolean);
const ukZustand = (h, id) => {
  const st = h.states[id];
  if (!st) return "nicht gefunden";
  return h.formatEntityState ? h.formatEntityState(st) : `${st.state} ${st.attributes.unit_of_measurement || ""}`.trim();
};
const ukZahl = (h, id) => parseFloat(h.states[id]?.state);
const ukWatt = (h, ids) => ids.reduce((a, id) => {
  const v = ukZahl(h, id);
  return a + (isNaN(v) ? 0 : h.states[id].attributes.unit_of_measurement === "kW" ? v * 1000 : v);
}, 0);
const ukLeistung = (w) => (Math.abs(w) >= 1000 ? `${(w / 1000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} kW` : `${Math.round(w)} W`);
const ukAnzahl = (h, ids, aktiv, eins, mehr, aus) => {
  const n = ids.filter((id) => aktiv(h.states[id]?.state)).length;
  return n ? [`${n} ${n === 1 ? eins : mehr}`, "gelb"] : [aus, "gruen"];
};
const ukAn = (s) => s === "on";
const ukOffen = (s) => s === "open" || s === "opening";
/* Raum-Karte und Räume-Karte: dieselben Zähler, einmal über einen Raum, einmal über alle */
const ukRaumWerte = (raeume) => {
  const alle = (k, feld) => [...new Set(raeume(k).flatMap((x) => ukIds(x[feld])))];
  const da = (feld) => (k) => alle(k, feld).length > 0;
  return [
    ["licht", "Lichter an", da("lights"), (k, h) => ukAnzahl(h, alle(k, "lights"), ukAn, "Licht an", "Lichter an", "Licht aus")],
    ["schalter", "Schalter an", da("switches"), (k, h) => ukAnzahl(h, alle(k, "switches"), ukAn, "Schalter an", "Schalter an", "Schalter aus")],
    ["rollos", "Rollos offen", da("covers"), (k, h) => ukAnzahl(h, alle(k, "covers"), ukOffen, "Rollo offen", "Rollos offen", "Rollos zu")],
  ];
};
const ukEntity = (feld, label, f) => [feld, label, (k) => !!k[feld], f || ((k, h) => [ukZustand(h, k[feld])])];
const ukClaude = (feld, label, kurz) => [feld, label, (k) => !!k[feld], (k, h) => ukProzent(kurz, ukZahl(h, k[feld]), k.warn_threshold || 70, k.bad_threshold || 90)];
const ukSpielt = (h, ids) => {
  const an = ids.map((id) => h.states[id]).filter((st) => st?.state === "playing");
  if (!an.length) return ["alles still"];
  const a = an[0].attributes;
  return [`▶ ${a.media_title || a.friendly_name || "läuft"}${a.media_artist ? ` – ${a.media_artist}` : ""}${an.length > 1 ? ` (+${an.length - 1})` : ""}`, "gruen"];
};
const ukTermin = (h, k) => {
  const naechste = ukIds(k.kalender || k.entity).map((id) => h.states[id]?.attributes).filter((a) => a?.start_time)
    .map((a) => ({ t: new Date(a.start_time.replace(" ", "T")), text: a.message || "Termin", ganz: a.all_day }))
    .sort((a, b) => a.t - b.t)[0];
  if (!naechste) return ["keine Termine"];
  const tage = Math.round((new Date(naechste.t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  const tag = tage <= 0 ? "Heute" : tage === 1 ? "Morgen" : naechste.t.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric" });
  const uhr = naechste.ganz ? "" : ` ${naechste.t.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
  return [`${tag}${uhr}: ${naechste.text}`, tage <= 0 ? "gelb" : ""];
};
const ukGruppe = (k, typ) => (k.gruppen || []).filter((g) => g.typ === typ).flatMap((g) => ukIds(g.entities));
const ukHaus = (art, label, eins, mehr, aus) => [art, label, () => true, (k, h, el) => {
  const z = el._zaehlen(el._alle())[art];
  return !z ? null : z.an ? [`${z.an} ${z.an === 1 ? eins : mehr}`, art === "fenster" || art === "tuer" ? "rot" : "gelb"] : [aus, "gruen"];
}];
const ukEuro = (v) => (v == null ? "–" : `${v.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`);
/* Kosten brauchen die Statistik: rechnet die (unsichtbare) Karte selbst aus */
const ukKosten = (zeit, name) => (k, h, el) => (el._stat ? [`${name} ${ukEuro(el._zahlen(zeit).kosten)}`] : [`${name} lädt …`]);

/* Karte -> [Schlüssel, Name im Editor, verfügbar?, Wert [Text, Farbe] oder null] */
const UK_ANGEBOT = {
  "raum-karte": [
    ...ukRaumWerte((k) => [k]),
    ["temperatur", "Temperatur", (k) => !!(k.temperature_sensor || k.climate), (k, h) => {
      const v = parseFloat(k.temperature_sensor ? h.states[k.temperature_sensor]?.state : h.states[k.climate]?.attributes.current_temperature);
      return [isNaN(v) ? "Temperatur –" : `${v.toLocaleString("de-DE", { maximumFractionDigits: 1 })} °C`];
    }],
  ],
  "raeume-karte": ukRaumWerte((k) => k.rooms || []),
  "wetter-popup-karte": [
    ["wetter", "Wetter und Temperatur", (k) => !!k.entity, (k, h) => {
      const st = h.states[k.entity];
      const t = k.temperatur_sensor ? ukZahl(h, k.temperatur_sensor) : parseFloat(st?.attributes.temperature);
      return [`${ukZustand(h, k.entity)}${isNaN(t) ? "" : ` · ${Math.round(t)} °C`}`];
    }],
    ukEntity("luftfeuchte_sensor", "Luftfeuchte"),
    ukEntity("wind_sensor", "Wind"),
  ],
  "claude-nutzung-karte": [
    ukClaude("session_entity", "Session-Limit", "Session"),
    ukClaude("week_entity", "Wochen-Limit", "Woche"),
    ukClaude("extra_entity", "Drittes Limit", "Extra"),
  ],
  "drucker-karte": [
    ukEntity("status", "Druckstatus"),
    ukEntity("fortschritt", "Fortschritt"),
    ["restzeit", "Restzeit", (k) => !!(k.restzeit_text || k.restzeit), (k, h) => [`noch ${ukZustand(h, k.restzeit_text || k.restzeit)}`]],
  ],
  "auto-karte": [
    ukEntity("akku", "Akku", (k, h) => ukZahl(h, k.akku) < 20 ? [`Akku ${ukZustand(h, k.akku)}`, "rot"] : [`Akku ${ukZustand(h, k.akku)}`, "gruen"]),
    ukEntity("reichweite", "Reichweite"),
    ukEntity("laden", "Ladestatus"),
    ukEntity("schloss", "Schloss", (k, h) => h.states[k.schloss]?.state === "locked" ? ["abgeschlossen", "gruen"] : [ukZustand(h, k.schloss), "gelb"]),
    ukEntity("standort", "Standort"),
  ],
  "saugroboter-karte": [
    ukEntity("entity", "Status"),
    ["akku", "Akku", (k) => !!(k.akku || k.entity), (k, h) => {
      const v = parseFloat(k.akku ? h.states[k.akku]?.state : h.states[k.entity]?.attributes.battery_level);
      return isNaN(v) ? null : [`Akku ${Math.round(v)} %`, v < 20 ? "rot" : ""];
    }],
  ],
  "energie-fluss-karte": [
    ["netz", "Netz (Bezug/Einspeisung)", (k) => !!k.netz?.entity, (k, h) => {
      const w = ukWatt(h, [k.netz.entity]);
      return w < 0 ? [`Einspeisung ${ukLeistung(-w)}`, "gruen"] : [`Bezug ${ukLeistung(w)}`, "gelb"];
    }],
    ["erzeugung", "Erzeugung (PV)", (k) => ukGruppe(k, "erzeugung").length > 0, (k, h) => [`PV ${ukLeistung(ukWatt(h, ukGruppe(k, "erzeugung")))}`, "gruen"]],
    ["verbrauch", "Verbrauch", (k) => ukGruppe(k, "verbrauch").length > 0, (k, h) => [`Verbrauch ${ukLeistung(ukWatt(h, ukGruppe(k, "verbrauch")))}`]],
  ],
  "energie-kosten-karte": [
    ["heute", "Kosten heute", (k) => !!k.bezug, ukKosten("heute", "heute")],
    ["monat", "Kosten im Monat", (k) => !!k.bezug, ukKosten("monat", "Monat")],
    ["pv", "PV-Leistung jetzt", (k) => ukIds(k.pv_leistung).length > 0, (k, h) => [`PV ${ukLeistung(ukWatt(h, ukIds(k.pv_leistung)))}`, "gruen"]],
  ],
  "haus-status-karte": [
    ukHaus("fenster", "Offene Fenster", "Fenster offen", "Fenster offen", "Fenster zu"),
    ukHaus("tuer", "Offene Türen", "Tür offen", "Türen offen", "Türen zu"),
    ukHaus("rollladen", "Offene Rollläden", "Rollladen offen", "Rollläden offen", "Rollläden zu"),
    ukHaus("licht", "Lichter an", "Licht an", "Lichter an", "Licht aus"),
    ukHaus("heizung", "Heizungen an", "Heizung an", "Heizungen an", "Heizung aus"),
    ukHaus("geraet", "Geräte an", "Gerät an", "Geräte an", "Geräte aus"),
  ],
  "anwesenheit-karte": [
    ["wo", "Wo gerade jemand ist", () => true, (k, h, el) => {
      const d = el._daten();
      return d.belegt.length ? [d.belegt.map((x) => x.name).join(", "), "gruen"] : ["alles frei"];
    }],
  ],
  "paket-karte": [
    ["heute", "Kommt heute", () => true, (k, h, el) => {
      const n = el._summary().counts.delivery || 0;
      return n ? [`${n} ${n === 1 ? "kommt" : "kommen"} heute`, "gruen"] : ["heute nichts"];
    }],
    ["unterwegs", "Unterwegs", () => true, (k, h, el) => {
      const c = el._summary().counts;
      return [`${(c.shipped || 0) + (c.delivery || 0)} unterwegs`];
    }],
    ["problem", "Probleme und Abholungen", () => true, (k, h, el) => {
      const c = el._summary().counts;
      return c.problem ? [`${c.problem} mit Problem`, "rot"] : c.pickup ? [`${c.pickup} abholbereit`, "gelb"] : null;
    }],
  ],
  "kalender-karte": [["termin", "Nächster Termin", (k) => ukIds(k.kalender || k.entity).length > 0, (k, h) => ukTermin(h, k)]],
  "kamera-karte": [["online", "Kameras online", (k) => ukIds(k.kameras).length > 0, (k, h) => {
    const ids = ukIds(k.kameras);
    const an = ids.filter((id) => h.states[id] && h.states[id].state !== "unavailable").length;
    return an === ids.length ? [`${an} Kameras online`, "gruen"] : [`${ids.length - an} von ${ids.length} Kameras offline`, "rot"];
  }]],
  "medien-karte": [["spielt", "Was gerade läuft", (k) => ukIds(k.player).length > 0, (k, h) => ukSpielt(h, ukIds(k.player))]],
  "spotify-karte": [
    ["spielt", "Was gerade läuft", (k) => !!k.entity, (k, h) => ukSpielt(h, [k.entity])],
    ["geraet", "Gerät", (k) => !!k.entity, (k, h) => (h.states[k.entity]?.attributes.source ? [h.states[k.entity].attributes.source] : null)],
  ],
};
/* Nur diese Werte rechnen mit den Methoden der Karte selbst: dafür läuft je Eintrag eine unsichtbare Instanz mit */
const UK_MIT_KARTE = ["energie-kosten-karte", "haus-status-karte", "anwesenheit-karte", "paket-karte"];

const ukWahl = (k) => {
  const angebot = UK_ANGEBOT[ukArt(k)];
  if (angebot) return angebot.filter(([, , da]) => da(k)).map(([w, label]) => [w, label]);
  if (ukArt(k) === "proxmox-karte") return [["cpu", "Host: CPU"], ["ram", "Host: RAM"], ["speicher", "Speicher belegt"], ["gaeste", "VMs und Container"]];
  if (ukArt(k) === "server-karte") return [["server", "Server an/aus"], ["watt", "Verbrauch"], ...(k.backup ? [["backup", "Backup-Status"]] : [])];
  return k.entity ? [["zustand", "Zustand"]] : [];
};
const ukStatus = (k) => {
  const erlaubt = ukWahl(k).map(([w]) => w);
  return (Array.isArray(k.kachel_status) ? k.kachel_status : []).filter((w) => erlaubt.includes(w));
};
/* Abfragen, die die gewählten Werte brauchen: [Schlüssel, Nachricht, Abstand in s] */
const ukAbfrage = (k) => {
  const w = ukStatus(k);
  if (ukArt(k) === "proxmox-karte" && w.length) return [`pve:${k.entry_id || ""}`, { type: "hasos/proxmox_overview", ...(k.entry_id ? { entry_id: k.entry_id } : {}) }, 30];
  if (w.includes("backup")) return ["backup", { type: "hasos/backup_overview" }, 60];
  return null;
};
const ukProzent = (name, v, warn, rot) =>
  v == null || isNaN(v) ? [`${name} –`] : [`${name} ${Math.round(v)} %`, v >= rot ? "rot" : v >= warn ? "gelb" : "gruen"];
/* Liefert je gewähltem Wert [Text, Farbe]. Rechnet mit den Methoden der jeweiligen Karte, damit die Zahlen übereinstimmen. */
const ukWerte = (h, k, daten, karte) => {
  const wahl = ukStatus(k);
  const aus = [];
  const Karte = customElements.get(ukArt(k));
  const antwort = daten.get(ukAbfrage(k)?.[0]);
  if (UK_ANGEBOT[ukArt(k)]) {
    let el = null;
    if (UK_MIT_KARTE.includes(ukArt(k))) {
      el = karte(k, h);
      if (!el) return [["lädt …"]];
    }
    UK_ANGEBOT[ukArt(k)].filter(([w]) => wahl.includes(w)).forEach(([, , , wert]) => {
      const v = wert(k, h, el);
      if (v) aus.push(v);
    });
  } else if (ukArt(k) === "proxmox-karte") {
    if (antwort === null) return [["nicht erreichbar", "rot"]];
    if (!antwort?.data || !Karte) return [["lädt …"]];
    const px = Object.assign(Object.create(Karte.prototype), { _d: antwort.data, _config: k });
    const sum = px._summe(), z = px._zaehler();
    if (antwort.ok === false) aus.push(["nicht erreichbar", "rot"]);
    if (z.knoten.bad) aus.push(["Knoten offline", "rot"]);
    if (wahl.includes("cpu")) aus.push(ukProzent("CPU", sum.cpu, k.schwelle_cpu || 85, 97));
    if (wahl.includes("ram")) aus.push(ukProzent("RAM", sum.ram, k.schwelle_ram || 90, 97));
    if (wahl.includes("speicher")) aus.push(ukProzent("Speicher", sum.sp, k.schwelle_speicher || 85, k.kritisch_speicher || 95));
    if (wahl.includes("gaeste")) aus.push([`${z.laufend.a}/${z.laufend.b} laufen`]);
  } else if (ukArt(k) === "server-karte") {
    const server = Array.isArray(k.server) ? k.server : [];
    const schalter = server.filter((x) => x.switch);
    if (wahl.includes("server") && schalter.length) {
      const an = schalter.filter((x) => h.states[x.switch]?.state === "on").length;
      aus.push(an === schalter.length ? [`alle ${an} an`, "gruen"] : an ? [`${an} von ${schalter.length} an`, "gelb"] : ["alle aus"]);
    }
    if (wahl.includes("watt")) {
      const w = server.reduce((a, x) => {
        const st = h.states[x.power];
        const v = parseFloat(st?.state);
        return a + (isNaN(v) ? 0 : st.attributes.unit_of_measurement === "kW" ? v * 1000 : v);
      }, 0);
      aus.push([`${Math.round(w)} W`]);
    }
    if (wahl.includes("backup")) {
      if (antwort === null) aus.push(["Backup nicht abrufbar", "rot"]);
      else if (!antwort || !Karte) aus.push(["Backup lädt …"]);
      else {
        const sk = Object.assign(Object.create(Karte.prototype), { _config: { ...k, server }, _bk: antwort, _hass: h });
        const info = sk._bkInfo();
        if (!info) aus.push(["noch kein Backup-Bericht"]);
        else if (!info.hidden) aus.push([sk._bkText(info), { success: "gruen", running: "blau", error: "rot", unknown: "" }[info.st] ?? "gelb"]);
      }
    }
  } else if (wahl.includes("zustand")) aus.push([ukZustand(h, k.entity)]);
  return aus;
};

const UK_TILE_CSS = `
:host{display:block;height:100%;min-width:0}
ha-card{height:100%;min-height:56px;overflow:hidden;box-sizing:border-box;padding:12px 18px;border-radius:26px;border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;justify-content:center;gap:8px;cursor:pointer;color:#f4f4f4;user-select:none;-webkit-tap-highlight-color:transparent}
.top{display:flex;align-items:center;gap:12px;flex:none}
.stat{min-height:0;overflow:hidden;font-size:12.5px;line-height:1.5}
.stat:empty{display:none}
.stat div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stat b{font-weight:600}
.stat .gruen{color:#4fae92}.stat .gelb{color:#e0a92e}.stat .rot{color:#ff6b6b}.stat .blau{color:#5aa9ff}
ha-card.lightbg .stat span{color:inherit}
.ico{width:42px;height:42px;flex:none;border-radius:50%;background:#f2cd55;color:#2b2b2b;display:flex;align-items:center;justify-content:center;--mdc-icon-size:22px}
.txt{flex:1;min-width:0}
.name{font-size:16px;font-weight:700}
.sub{font-size:12.5px;color:#9a9a9a;margin-top:2px}
ha-card.lightbg{color:#1d1d1f}
ha-card.lightbg .sub{color:rgba(0,0,0,.6)}
ha-card.imgbg .txt{text-shadow:0 1px 4px rgba(0,0,0,.6)}
`;
/* Kein transform/backdrop-filter auf .dlg: sonst bleiben Pop-ups der enthaltenen Karten im Fenster gefangen. */
const UK_POPUP_CSS = `
:host{position:fixed;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;font-family:var(--ha-font-family-body,Roboto,sans-serif)}
*{box-sizing:border-box}
.backdrop{position:absolute;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.dlg{position:relative;width:min(var(--uk-w,var(--uk-auto,540px)),calc(100vw - 16px));max-height:calc(100vh - 24px);overflow:auto;padding:16px;color:#f2f2f2;background:var(--uk-popbg,#1d1d1f);border:1px solid rgba(255,255,255,.08);border-radius:28px;box-shadow:0 30px 80px rgba(0,0,0,.6);backdrop-filter:none!important;-webkit-backdrop-filter:none!important;scrollbar-width:thin;scrollbar-color:#444 transparent}
.head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;padding:0 4px}
.title{font-size:20px;font-weight:700}
.x{width:38px;height:38px;flex:none;border-radius:50%;border:none;background:rgba(255,255,255,.09);color:inherit;cursor:pointer;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:${UK_ABSTAND}px;color:var(--primary-text-color)}
.zelle{min-width:0}
.zelle[hidden]{display:none}
.zelle>*{display:block;height:100%}
.leer{color:#9a9a9a;padding:0 4px}
`;

class UniversalKarte extends HTMLElement {
  static getConfigElement() {
    return document.createElement("universal-karte-editor");
  }
  static getStubConfig() {
    return { name: "Meine Karten", cards: [] };
  }
  setConfig(config) {
    if (config.cards !== undefined && !Array.isArray(config.cards)) throw new Error("cards muss eine Liste sein");
    this._config = hfNorm({ name: "Meine Karten", icon: "mdi:view-dashboard-outline", ...config, cards: (config.cards || []).filter((c) => c && typeof c === "object" && c.type) });
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.innerHTML = `<style>${UK_TILE_CSS}</style><div class="kachel" style="height:100%"></div>`;
      const box = this.shadowRoot.querySelector(".kachel");
      box.addEventListener("click", () => this._open());
      box.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this._open(); }
      });
    }
    if (this._popup) this._popup.close();
    this._render();
    this._daten = new Map();
    this._geholt = new Map();
    this._hilfe = new Map();
    this._statusNeu();
  }
  set hass(h) {
    this._hass = h;
    if (this._popup) this._popup.hass = h;
    this._statusNeu();
  }
  connectedCallback() {
    this._timer = setInterval(() => this._statusNeu(), 10000);
    this._statusNeu();
  }
  _statusNeu() {
    const h = this._hass, c = this._config;
    if (!h || !c) return;
    const jetzt = Date.now();
    c.cards.forEach((k) => {
      const [key, msg, abstand] = ukAbfrage(k) || [];
      if (!key || !this.isConnected || jetzt - (this._geholt.get(key) || 0) < abstand * 1000 - 500) return;
      this._geholt.set(key, jetzt);
      const daten = this._daten;
      const fertig = (r) => { daten.set(key, r); if (daten === this._daten) this._zeigeStatus(); };
      h.callWS(msg).then(fertig).catch(() => fertig(null));
    });
    this._zeigeStatus();
  }
  _hilfskarte({ kachel_status, popup_als_karte, grid_options, ...cfg }, h) {
    const key = JSON.stringify(cfg);
    let el = this._hilfe.get(key);
    if (!el) {
      if (!customElements.get(ukArt(cfg))) return null;
      el = document.createElement(ukArt(cfg));
      el.setConfig(cfg);
      this._hilfe.set(key, el);
    }
    if (el._ukHass !== h) el.hass = el._ukHass = h;
    return el;
  }
  _zeigeStatus() {
    const box = this.shadowRoot?.querySelector(".stat");
    if (!box || !this._hass) return;
    const html = this._config.cards.filter((k) => ukStatus(k).length).map((k) => {
      let werte;
      try { werte = ukWerte(this._hass, k, this._daten, (x, h) => this._hilfskarte(x, h)); }
      catch (e) { console.error("Universal-Karte: Status", e); werte = [["Status nicht lesbar", "rot"]]; }
      const t = werte.map(([text, farbe]) => `<span class="${farbe || ""}">${ukEsc(text)}</span>`).join(" · ");
      return t ? `<div><b>${ukEsc(ukKartenName(this._hass, k))}:</b> ${t}</div>` : "";
    }).join("");
    if (box._html !== html) { box._html = html; box.innerHTML = html; }
  }
  getCardSize() {
    return 2;
  }
  getGridOptions() {
    const zeilen = (this._config?.cards || []).filter((k) => ukStatus(k).length).length;
    /* Kopf 80 px + 19 px je Statuszeile, Rasterzeile 56 px + 8 px */
    return { columns: zeilen ? 12 : 6, rows: Math.max(2, Math.ceil((80 + 19 * zeilen + UK_ABSTAND) / (UK_HOEHE + UK_ABSTAND))), min_rows: 1, min_columns: 3 };
  }
  _render() {
    const c = this._config;
    const k = hfKachel(c);
    const n = c.cards.length;
    this.shadowRoot.querySelector(".kachel").innerHTML = `<ha-card class="${k.hell ? "lightbg" : k.art === "bild" ? "imgbg" : ""}" style="background:${k.bg}" role="button" tabindex="0">
      <div class="top"><div class="ico"><ha-icon icon="${ukEsc(c.icon)}"></ha-icon></div>
      <div class="txt"><div class="name">${ukEsc(c.name)}</div><div class="sub">${n === 1 ? "1 Karte" : `${n} Karten`}</div></div></div>
      <div class="stat"></div>
    </ha-card>`;
  }
  async _open() {
    if (this._popup) return;
    const p = document.createElement("universal-karte-popup");
    p.card = this;
    this._popup = p;
    /* Im Baum von <home-assistant>, damit „Mehr Infos“ und Aktionen der Karten wie im Dashboard ankommen */
    (document.querySelector("home-assistant")?.shadowRoot || document.body).appendChild(p);
    try {
      await p.laden(this._config, this._hass);
    } catch (e) {
      console.error("Universal-Karte: Karten konnten nicht geladen werden", e);
      p.fehler();
    }
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    this._geholt?.clear();
    if (this._popup) this._popup.close();
  }
}

class UniversalKartePopup extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${UK_POPUP_CSS}</style><div class="backdrop" data-act="close"></div>
      <div class="dlg" role="dialog" aria-modal="true"><div class="head"><div class="title"></div><button class="x" data-act="close" aria-label="Schließen"><ha-icon icon="mdi:close"></ha-icon></button></div><div class="grid"></div></div>`;
    this.shadowRoot.addEventListener("click", (e) => {
      if (e.target.closest('[data-act="close"]')) this.close();
    });
    this._karten = [];
  }
  connectedCallback() {
    /* Escape schließt nur, wenn kein Pop-up einer enthaltenen Karte darüber liegt (capture: vor deren eigenem Handler) */
    this._key = (e) => {
      if (e.key === "Escape" && this.shadowRoot.elementFromPoint(2, 2)?.classList.contains("backdrop")) this.close();
    };
    this._weg = () => this.close();
    window.addEventListener("keydown", this._key, true);
    window.addEventListener("location-changed", this._weg);
    window.addEventListener("popstate", this._weg);
    this._groesse = () => this._breite();
    window.addEventListener("resize", this._groesse);
  }
  disconnectedCallback() {
    window.removeEventListener("keydown", this._key, true);
    window.removeEventListener("location-changed", this._weg);
    window.removeEventListener("popstate", this._weg);
    window.removeEventListener("resize", this._groesse);
    clearTimeout(this._nach);
  }
  async laden(c, hass) {
    this._hass = hass;
    const p = hfPopup(c);
    if (p.farbe || p.bild) this.style.setProperty("--uk-popbg", p.farbe || p.bild);
    if (c.popup_width) this.style.setProperty("--uk-w", c.popup_width);
    this.shadowRoot.querySelector(".title").textContent = c.name;
    const grid = this.shadowRoot.querySelector(".grid");
    if (!c.cards.length) {
      grid.outerHTML = `<div class="leer">Noch keine Karten. Im Editor hinzufügen.</div>`;
      return;
    }
    const helfer = customElements.get("hui-card") ? null : await window.loadCardHelpers();
    this._karten = c.cards.map(({ kachel_status, ...cfg }) => {
      const zelle = document.createElement("div");
      zelle.className = "zelle";
      let el;
      if (helfer) {
        el = helfer.createCardElement(cfg);
        el.hass = this._hass;
      } else {
        el = document.createElement("hui-card");
        el.hass = this._hass;
        el.config = cfg;
        el.load();
      }
      const groesse = () => {
        const g = ukGroesse(cfg.grid_options, el.getGridOptions?.());
        zelle.dataset.spalten = g.spalten;
        this._breite();
        zelle.style.height = g.zeilen ? `${g.zeilen * (UK_HOEHE + UK_ABSTAND) - UK_ABSTAND}px` : "";
        el.layout = g.zeilen ? "grid" : undefined;
      };
      el.addEventListener("card-updated", groesse);
      el.addEventListener("card-visibility-changed", () => (zelle.hidden = el.hidden));
      zelle.appendChild(el);
      grid.appendChild(zelle);
      zelle.hidden = !!el.hidden;
      groesse();
      /* eingebaute Karten (z. B. „tile“) haben keinen Elementnamen, whenDefined würde dort scheitern */
      if (String(cfg.type).startsWith("custom:")) customElements.whenDefined(cfg.type.slice(7)).then(() => setTimeout(groesse));
      return el;
    });
    this._breite();
    /* Passt ein Inhalt trotzdem nicht in seine Zelle (feste Breite), wächst das Pop-up nach */
    this._nach = setTimeout(() => this._ueberlauf(), 400);
  }
  _breite() {
    const zellen = [...this.shadowRoot.querySelectorAll(".zelle")];
    const spalten = ukSpalten(Math.max(12, ...zellen.map((z) => Number(z.dataset.spalten) || 12)), window.innerWidth - 16);
    this.shadowRoot.querySelector(".grid")?.style.setProperty("grid-template-columns", `repeat(${spalten},minmax(0,1fr))`);
    zellen.forEach((z) => (z.style.gridColumn = `span ${Math.min(spalten, Number(z.dataset.spalten) || 12)}`));
    this.style.setProperty("--uk-auto", `${Math.max(540 + (spalten - 12) * UK_SPALTE, this._mindest || 0)}px`);
  }
  _ueberlauf() {
    const dlg = this.shadowRoot.querySelector(".dlg");
    const fehlt = Math.max(0, ...[...this.shadowRoot.querySelectorAll(".zelle")].map((z) => {
      const anteil = z.clientWidth / (dlg.clientWidth - 32);
      return anteil ? (z.scrollWidth - z.clientWidth) / anteil : 0;
    }));
    if (fehlt <= 1) return;
    this._mindest = Math.ceil(dlg.offsetWidth + fehlt);
    this._breite();
  }
  set hass(h) {
    this._hass = h;
    this._karten.forEach((k) => (k.hass = h));
  }
  fehler() {
    this.shadowRoot.querySelector(".grid")?.insertAdjacentHTML("beforebegin", `<div class="leer">Die Karten konnten nicht geladen werden.</div>`);
  }
  close() {
    if (this.card._popup === this) this.card._popup = null;
    this.remove();
  }
}

const UK_EDITOR_CSS = `
.z{display:flex;align-items:center;gap:6px;margin-top:8px}
.z .auf{flex:1;min-width:0;text-align:left;font-weight:600;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
button{font:inherit;color:var(--primary-text-color);background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:8px 12px;cursor:pointer}
button[disabled]{opacity:.4;cursor:default}
.karte{border-left:3px solid var(--divider-color);padding:8px 0 8px 10px;margin-top:6px}
h3{margin:16px 0 4px}
.hint{font-size:12px;color:var(--secondary-text-color);margin-bottom:8px}
`;

/* Kartenauswahl und Karten-Editor von Home Assistant werden erst mit dem Stapel-Editor geladen */
const ukLadeHaEditor = async () => {
  if (customElements.get("hui-card-picker") && customElements.get("hui-card-element-editor")) return;
  const h = await window.loadCardHelpers();
  const stapel = await h.createCardElement({ type: "vertical-stack", cards: [] });
  await stapel.constructor.getConfigElement();
};

class UniversalKarteEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._offen = -1;
  }
  setConfig(config) {
    const next = { ...config, cards: Array.isArray(config.cards) ? config.cards : [] };
    if (this._config && JSON.stringify(next) === JSON.stringify(this._config)) return;
    this._config = next;
    this._render();
  }
  set hass(h) {
    const erst = !this._hass;
    this._hass = h;
    if (erst) return this._render();
    this.shadowRoot.querySelectorAll("ha-form,hui-card-picker,hui-card-element-editor,hasos-farben-editor").forEach((f) => (f.hass = h));
  }
  set lovelace(l) {
    this._lovelace = l;
    this.shadowRoot.querySelectorAll("hui-card-picker,hui-card-element-editor").forEach((f) => (f.lovelace = l));
  }
  connectedCallback() {
    ukLadeHaEditor()
      .then(() => this._render())
      .catch((e) => console.error("Universal-Karte: Home-Assistant-Editor nicht ladbar", e));
  }
  _emit() {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: { ...this._config } }, bubbles: true, composed: true }));
  }
  _setze(cards) {
    this._config = { ...this._config, cards };
    this._emit();
  }
  _ersetze(i, karte) {
    this._setze(this._config.cards.map((x, j) => (j === i ? karte : x)));
  }
  _form(schema, data, aendern, tag = "ha-form") {
    const f = document.createElement(tag);
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = (s) => s.label;
    f.addEventListener("value-changed", (e) => {
      e.stopPropagation();
      aendern(e.detail.value, f);
    });
    return f;
  }
  _render() {
    if (!this._config || !this._hass) return;
    const r = this.shadowRoot;
    r.innerHTML = `<style>${UK_EDITOR_CSS}</style>`;
    /* ShadowRoot kennt insertAdjacentHTML nicht */
    const html = (t) => r.append(document.createRange().createContextualFragment(t));
    const kopf = this._form(
      [
        { name: "name", label: "Titel", selector: { text: {} } },
        { name: "icon", label: "Icon", selector: { icon: {} } },
      ],
      { name: "Meine Karten", icon: "mdi:view-dashboard-outline", ...this._config },
      ({ name, icon }) => {
        this._config = { ...this._config, name, icon };
        this._emit();
      },
      "hasos-box-form"
    );
    const farben = document.createElement("hasos-farben-editor");
    farben.optionen = { popup: false };
    farben.hass = this._hass;
    farben.config = this._config;
    farben.addEventListener("farben-changed", (e) => {
      this._config = hfUebernehmen(this._config, e.detail.werte);
      this._emit();
    });
    r.append(kopf);
    const ab = r.children.length;
    const fertig = () => r.append(hfBox(null, ...[...r.children].slice(ab)), hfBox(null, farben));
    html(`<h3>Karten im Pop-up</h3><div class="hint">Breite in Spalten (12 = normale Pop-up-Breite, mehr macht das Pop-up breiter). Höhe in Rasterzeilen, 0 = automatisch. Unter ▸ wählst du auch, was die Titelkachel von der Karte anzeigt.</div>`);
    this._config.cards.forEach((karte, i) => this._zeile(karte, i));
    if (!customElements.get("hui-card-picker")) {
      html(`<div class="hint">Kartenauswahl wird geladen … Erscheint sie nicht, trag Karten im Code-Editor unter „cards“ ein.</div>`);
      return fertig();
    }
    html(`<h3>Karte hinzufügen</h3>`);
    const wahl = document.createElement("hui-card-picker");
    wahl.hass = this._hass;
    wahl.lovelace = this._lovelace;
    wahl.addEventListener("config-changed", (e) => {
      e.stopPropagation();
      this._offen = this._config.cards.length;
      this._setze([...this._config.cards, e.detail.config]);
      this._render();
    });
    r.appendChild(wahl);
    fertig();
  }
  _zeile(karte, i) {
    const r = this.shadowRoot;
    const z = document.createElement("div");
    z.className = "z";
    const knopf = (text, titel, fn, aus) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.title = titel;
      b.disabled = !!aus;
      b.onclick = fn;
      z.appendChild(b);
      return b;
    };
    const tausche = (j) => {
      const a = [...this._config.cards];
      [a[i], a[j]] = [a[j], a[i]];
      this._offen = this._offen === i ? j : this._offen === j ? i : this._offen;
      this._setze(a);
      this._render();
    };
    const name = `${String(karte.type).replace(/^custom:/, "")} ${karte.title || karte.name || karte.entity || ""}`;
    knopf(`${this._offen === i ? "▾" : "▸"} ${name}`, "Bearbeiten", () => { this._offen = this._offen === i ? -1 : i; this._render(); }).className = "auf";
    knopf("↑", "Nach oben", () => tausche(i - 1), i === 0);
    knopf("↓", "Nach unten", () => tausche(i + 1), i === this._config.cards.length - 1);
    knopf("✕", "Entfernen", () => {
      if (!confirm(`„${name.trim()}“ entfernen?`)) return;
      this._offen = -1;
      this._setze(this._config.cards.filter((_, j) => j !== i));
      this._render();
    });
    r.appendChild(z);
    if (this._offen !== i) return;
    const box = document.createElement("div");
    box.className = "karte";
    const wahl = ukWahl(karte);
    if (wahl.length) {
      box.appendChild(
        this._form(
          [{ name: "kachel_status", label: "Auf der Titelkachel anzeigen", selector: { select: { multiple: true, mode: "list", options: wahl.map(([value, label]) => ({ value, label })) } } }],
          { kachel_status: ukStatus(karte) },
          (v, f) => {
            f.data = v;
            const { kachel_status, ...rest } = this._config.cards[i];
            this._ersetze(i, v.kachel_status?.length ? { ...rest, kachel_status: v.kachel_status } : rest);
          }
        )
      );
    }
    const g = ukGroesse(karte.grid_options);
    box.appendChild(
      this._form(
        [
          { name: "columns", label: "Breite (Spalten)", selector: { number: { min: 1, max: UK_MAX, mode: "slider" } } },
          { name: "rows", label: "Höhe (Zeilen, 0 = automatisch)", selector: { number: { min: 0, max: 12, mode: "slider" } } },
        ],
        { columns: g.spalten, rows: g.zeilen || 0 },
        (v, f) => {
          f.data = v;
          this._ersetze(i, { ...this._config.cards[i], grid_options: { columns: v.columns, rows: v.rows || "auto" } });
        }
      )
    );
    if (customElements.get("hui-card-element-editor")) {
      const ed = document.createElement("hui-card-element-editor");
      ed.hass = this._hass;
      ed.lovelace = this._lovelace;
      const { kachel_status, ...ohne } = karte;
      ed.value = ohne;
      ed.addEventListener("config-changed", (e) => {
        e.stopPropagation();
        const { grid_options, kachel_status } = this._config.cards[i];
        this._ersetze(i, { ...e.detail.config, ...(grid_options && { grid_options }), ...(kachel_status && { kachel_status }) });
      });
      ed.addEventListener("GUImode-changed", (e) => e.stopPropagation());
      box.appendChild(ed);
    }
    r.appendChild(box);
  }
}

hfDesign(UniversalKarte);
customElements.get("universal-karte") || customElements.define("universal-karte", UniversalKarte);
customElements.get("universal-karte-popup") || customElements.define("universal-karte-popup", UniversalKartePopup);
customElements.get("universal-karte-editor") || customElements.define("universal-karte-editor", UniversalKarteEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "universal-karte"))
  window.customCards.push({ type: "universal-karte", name: "Universal-Karte", description: "Eine Titelkachel, deren Pop-up beliebige Karten zeigt", preview: false });
console.info(`%c UNIVERSAL-KARTE %c v${UK_VERSION} `, "background:#e8541e;color:#fff;border-radius:3px 0 0 3px", "background:#333;color:#fff;border-radius:0 3px 3px 0");
