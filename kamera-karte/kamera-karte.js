/*
 * kamera-karte.js – Home Assistant Custom Card
 * Live-Kamera als Kachel-Hintergrund, Klick öffnet Pop-up mit allen Kameras.
 * Stil passend zu raum-karte / server-karte / energie-fluss-karte.
 * Version 1.3.0
 */
const KK_VERSION = '1.4.0';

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
    background: radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, #f1ede4 12%, transparent), transparent 60%), var(--ha-card-background, var(--card-background-color, #1c1c1e));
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
  .icon.aktiv { background: #e6c463; color: #3b3220; }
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
    background: linear-gradient(145deg, rgba(58,58,60,0.97), rgba(36,36,38,0.97));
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
  .kopf .icon.aktiv { background: #e6c463; color: #3b3220; }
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
    border-radius: 16px; background: #111;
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
    this._config = { ...KK_STANDARD, ...config };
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
