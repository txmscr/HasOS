/*
 * frei-raster-ansicht.js  –  eigener Ansichtstyp für Home Assistant
 *
 * Karten wie gewohnt über "+" hinzufügen, im Bearbeitungsmodus frei auf einem
 * feinen Raster verschieben und in der Größe ändern. Lücken sind erlaubt.
 *
 * Das PC-Raster hat eine FESTE Zellgröße in Pixeln (zellen_breite x zeilen_hoehe).
 * Karten sind dadurch bei jeder Fenstergröße gleich groß. Ist das Fenster zu
 * schmal, kann seitlich gescrollt werden.
 * Außerhalb des Bearbeitungsmodus wird der Block aller Karten mittig
 * ausgerichtet (leere Spalten links/rechts entfallen, Abstände zwischen den
 * Karten und ihre Positionen zueinander bleiben gleich).
 *
 * Handy: Standard = alle Karten in voller Breite untereinander (Reihenfolge wie
 * am PC, von oben links nach unten rechts), einfach nach unten scrollen.
 * Mit "mobil_frei: true" kann das Handy ein eigenes freies Layout bekommen.
 *
 * Zwei getrennte Layouts:
 *   - PC     (Fenster breiter als mobil_unter)  -> view_layout: spalte/zeile/breite/hoehe
 *   - Handy  (Fenster schmaler als mobil_unter) -> view_layout.mobil: spalte/zeile/breite/hoehe
 * Ohne eigenes Handy-Layout stehen die Karten am Handy automatisch untereinander.
 *
 * Datei:      /config/www/frei-raster-ansicht.js
 * Ressource:  /local/frei-raster-ansicht.js   (JavaScript-Modul)
 * Ansicht:    type: custom:frei-raster-ansicht
 */

const FRA_VERSION = "3.5.0";

class FreiRasterAnsicht extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cards = [];
    this._pending = {};   // lokale Positionen bis die neue Konfig da ist
    this._computed = [];  // berechnete Positionen (auch automatische)
    this._raf = null;
    this._built = false;
    this._profile = null;
  }

  /* ---------- Properties von Home Assistant ---------- */

  setConfig(config) {
    this._cfg = {
      zellen_breite: 20,    // feste Breite einer Rasterzelle am PC in px
      mobil_spalten: 12,    // Raster Handy (nur bei mobil_frei: true)
      mobil_frei: false,    // false = Handy: Karten untereinander | true = eigenes freies Handy-Layout
      mobil_unter: 800,     // unter dieser Breite gilt das Handy-Layout (0 = nie)
      zeilen_hoehe: 16,
      abstand: 8,
      rand: 12,
      max_breite: 0,
      mittig: true,         // außerhalb des Bearbeitungsmodus Karten mittig ausrichten
      std_breite: 16,       // Breite neuer Karten am PC in Zellen (16 x 20 px = 320 px)
      raster_farbe: "rgba(255,255,255,0.07)",
      ...config,
    };
    this._schedule();
  }
  set hass(h) { this._hass = h; }
  set lovelace(l) { this._lovelace = l; this._schedule(); }
  get lovelace() { return this._lovelace; }
  set index(i) { this._index = i; this._schedule(); }
  set cards(c) { this._cards = c || []; this._pending = {}; this._schedule(); }
  set badges(b) { this._badges = b || []; }
  set narrow(n) { this._narrow = n; this._schedule(); }
  set isStrategy(v) { this._isStrategy = v; }

  connectedCallback() {
    this._onWin = this._onWin || (() => this._onResize());
    window.addEventListener("resize", this._onWin);
    this._schedule();
  }
  disconnectedCallback() {
    window.removeEventListener("resize", this._onWin);
    if (this._ro) { this._ro.disconnect(); this._ro = null; this._built = false; }
  }

  /* ---------- Hilfen ---------- */

  get _edit() { return !!(this._lovelace && this._lovelace.editMode); }
  get _mobil() { return this._profile === "mobil"; }
  get _stack() { return this._mobil && !this._cfg.mobil_frei; }
  // Am PC gibt es keine feste Spaltenzahl – das Raster geht nach rechts beliebig weiter
  get _cols() { return this._mobil ? this._cfg.mobil_spalten : 100000; }
  get _stdW() { return this._mobil ? this._cfg.mobil_spalten : this._cfg.std_breite; }

  _viewConf() {
    const l = this._lovelace;
    return (l && l.config && l.config.views && l.config.views[this._index]) || {};
  }

  _fire(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  _toast(message) { this._fire("hass-notification", { message }); }

  _schedule() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = null; this._render(); });
  }

  _profileFor(width) {
    const c = this._cfg;
    // Bildschirmbreite zählt – nicht die (evtl. durch das Raster verbreiterte) Fläche
    const w = window.innerWidth || document.documentElement.clientWidth || width;
    return c.mobil_unter > 0 && w < c.mobil_unter ? "mobil" : "pc";
  }

  /* ---------- Aufbau ---------- */

  _buildShell() {
    const c = this._cfg;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:block; width:100%; max-width:100vw; min-width:0; overflow:hidden; box-sizing:border-box; }
        .outer { padding: ${c.rand}px; box-sizing:border-box; overflow-x:auto; }
        .outer.stack { overflow-x:hidden; }
        .grid.stack { display:flex; flex-direction:column; gap:${c.abstand}px; background:none !important; width:auto !important; min-height:0 !important; }
        .grid.stack .item { position:relative !important; left:auto !important; top:auto !important; width:auto !important; height:auto !important; }
        .grid.stack .item > :first-child, .grid.stack .item > :first-child > * { height:auto; }
        .grid.stack .item { overflow:visible !important; }
        .grid.stack .rs { display:none; }
        .grid.stack .ov { cursor:default; touch-action:auto; }
        .grid.stack .add { position:relative !important; left:auto !important; top:auto !important; width:auto !important; order:999999; }
        .wrap { position:relative; margin:0 auto; min-width:0; }
        .grid { position:relative; min-height: 120px; }
        .grid.raster {
          background-image:
            linear-gradient(to right, var(--fra-line) 1px, transparent 1px),
            linear-gradient(to bottom, var(--fra-line) 1px, transparent 1px);
          background-size: var(--fra-cell) var(--fra-row);
        }
        .item { position:absolute; box-sizing:border-box; }
        .item > * { display:block; }
        .item.fixh > :first-child { height:100%; }
        /* Karte füllt ihren Kasten exakt -> überall gleicher Abstand */
        .item.fixh > :first-child > * { height:100%; display:block; box-sizing:border-box; }
        .grid:not(.edit) .item.fixh {
          overflow:hidden;
          border-radius: var(--ha-card-border-radius, 16px);
        }

        .ov {
          position:absolute; inset:-2px; z-index:5;
          border:2px dashed var(--primary-color, #03a9f4); border-radius:16px;
          background: rgba(0,0,0,0.001);
          cursor:grab; touch-action:none;
        }
        .ov.active { cursor:grabbing; background: rgba(3,169,244,0.15); }
        .tools { position:absolute; top:6px; right:6px; display:flex; gap:4px; }
        .tools button, .add, .topbtn {
          border:none; cursor:pointer; color:#fff;
          background: rgba(30,30,30,0.85);
          display:flex; align-items:center; justify-content:center;
        }
        .tools button { width:32px; height:32px; border-radius:50%; }
        .tools button:hover { background: var(--primary-color, #03a9f4); }
        .tools button.del:hover { background: #e53935; }
        .rs {
          position:absolute; right:-2px; bottom:-2px; width:28px; height:28px;
          border-radius:0 0 16px 0; background: var(--primary-color, #03a9f4);
          cursor:nwse-resize; touch-action:none; color:#fff; font-size:15px;
          display:flex; align-items:center; justify-content:center;
        }
        .pos {
          position:absolute; left:8px; bottom:8px; padding:2px 8px; border-radius:8px;
          background: rgba(0,0,0,0.7); color:#fff; font-size:11px; pointer-events:none;
          display:none;
        }
        .ov.active .pos { display:block; }
        .add {
          position:absolute; height:54px; border-radius:14px;
          border:2px dashed var(--primary-color, #03a9f4); background:transparent;
          color: var(--primary-text-color, #fff);
        }
        .add:hover { background: rgba(3,169,244,0.12); }
        .top { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:10px; }
        .top:empty { display:none; }
        .badge {
          padding:6px 12px; border-radius:12px; font-size:13px;
          background: rgba(3,169,244,0.18); color: var(--primary-text-color,#fff);
        }
        .topbtn { padding:8px 14px; border-radius:12px; font-size:13px; }
        .topbtn.primary { background: var(--primary-color, #03a9f4); }
      </style>
      <div class="outer">
        <div class="wrap">
          <div class="top"></div>
          <div class="grid"></div>
        </div>
      </div>
    `;
    this._outer = this.shadowRoot.querySelector(".outer");
    this._wrapEl = this.shadowRoot.querySelector(".wrap");
    this._top = this.shadowRoot.querySelector(".top");
    this._grid = this.shadowRoot.querySelector(".grid");
    this._ro = new ResizeObserver(() => this._onResize());
    this._ro.observe(this._wrapEl);
    this._built = true;
  }

  _onResize() {
    if (!this._wrapEl) return;
    const prof = this._profileFor(this._wrapEl.clientWidth);
    if (prof !== this._profile) {
      this._profile = prof;
      this._render();           // anderes Layout -> Overlays/Kopfzeile neu
    } else {
      this._layout();
    }
  }

  _render() {
    if (!this._cfg) return;
    if (!this._built) this._buildShell();
    const c = this._cfg;

    this._grid.style.setProperty("--fra-line", c.raster_farbe);
    this._grid.classList.toggle("edit", this._edit);
    this._wrapEl.style.maxWidth = c.max_breite ? `${c.max_breite}px` : "";
    if (this._wrapEl.clientWidth) this._profile = this._profileFor(this._wrapEl.clientWidth);
    if (!this._profile) this._profile = this._profileFor(window.innerWidth);

    this._renderTop();

    // Karten-Wrapper neu aufbauen
    this._grid.innerHTML = "";
    this._items = this._cards.map((card, i) => {
      const wrap = document.createElement("div");
      wrap.className = "item";
      wrap.appendChild(card);
      if (this._edit) this._addOverlay(wrap, i);
      this._grid.appendChild(wrap);
      new ResizeObserver(() => this._layoutSoon()).observe(wrap);
      return { wrap, i };
    });

    // Plus-Knopf
    this._addBtn = null;
    if (this._edit) {
      const add = document.createElement("button");
      add.className = "add";
      add.innerHTML = `<ha-icon icon="mdi:plus"></ha-icon>`;
      add.title = "Karte hinzufügen";
      add.addEventListener("click", () => this._fire("ll-create-card", {}));
      this._grid.appendChild(add);
      this._addBtn = add;
    }

    this._layout();
  }

  _renderTop() {
    this._top.innerHTML = "";
    if (!this._edit) return;
    const vc = this._viewConf();

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = this._stack
      ? "Handy: Karten untereinander (Reihenfolge wie am PC)"
      : (this._mobil ? "Du bearbeitest: Handy-Layout" : "Du bearbeitest: PC-Layout");
    badge.textContent += ` · v${FRA_VERSION}`;
    this._top.appendChild(badge);

    if (this._mobil && !this._stack) {
      const hasMobil = (vc.cards || []).some((cc) => cc && cc.view_layout && cc.view_layout.mobil);
      if (hasMobil) {
        const b = document.createElement("button");
        b.className = "topbtn";
        b.textContent = "Handy-Layout zurücksetzen";
        b.addEventListener("click", () => this._resetMobil());
        this._top.appendChild(b);
      }
    }

    const secCount = (vc.sections || []).reduce((n, s) => n + ((s.cards || []).length), 0);
    if (secCount > 0) {
      const b = document.createElement("button");
      b.className = "topbtn primary";
      b.textContent = `Karten aus Abschnitten übernehmen (${secCount})`;
      b.addEventListener("click", () => this._migrate());
      this._top.appendChild(b);
    }
  }

  _layoutSoon() {
    if (this._drag) return;
    if (this._lraf) return;
    this._lraf = requestAnimationFrame(() => { this._lraf = null; this._layout(); });
  }

  /* ---------- Positionen ---------- */

  _confPos(i) {
    if (this._pending[i]) return this._pending[i];
    const cc = (this._viewConf().cards || [])[i];
    const base = cc && cc.view_layout;
    const vl = this._mobil ? (base && base.mobil) : base;
    if (vl && Number.isFinite(vl.spalte) && Number.isFinite(vl.zeile)) {
      return {
        x: vl.spalte, y: vl.zeile,
        w: Number.isFinite(vl.breite) ? vl.breite : this._stdW,
        h: Number.isFinite(vl.hoehe) ? vl.hoehe : null,
      };
    }
    return null;
  }

  // Reihenfolge der Karten nach PC-Layout (für automatisches Handy-Layout)
  _pcOrder() {
    const cards = this._viewConf().cards || [];
    return this._items.map((it) => {
      const vl = cards[it.i] && cards[it.i].view_layout;
      const has = vl && Number.isFinite(vl.zeile);
      return { it, y: has ? vl.zeile : 1e9, x: has ? (vl.spalte || 0) : 0, i: it.i };
    }).sort((a, b) => a.y - b.y || a.x - b.x || a.i - b.i).map((o) => o.it);
  }

  _layout() {
    if (!this._grid || !this._items) return;
    const c = this._cfg;
    const W = this._wrapEl.clientWidth;
    if (!W) return;

    // Handy: einfach untereinander, nach unten scrollen
    const stack = this._stack;
    this._outer.classList.toggle("stack", stack);
    this._grid.classList.toggle("stack", stack);
    if (stack) {
      this._grid.classList.remove("raster");
      this._pcOrder().forEach((it, n) => {
        it.wrap.style.order = String(n);
        it.wrap.classList.remove("fixh");
      });
      this._grid.style.width = "";
      this._grid.style.minHeight = "";
      return;
    }
    this._items.forEach((it) => { it.wrap.style.order = ""; });

    const cols = this._cols;
    // PC: feste Zellbreite in px  |  Handy: an Bildschirmbreite angepasst
    this._cell = this._mobil ? W / cols : c.zellen_breite;
    this._grid.style.width = "";
    this._grid.classList.toggle("raster", this._edit);
    this._grid.style.setProperty("--fra-cell", `${this._cell}px`);
    this._grid.style.setProperty("--fra-row", `${c.zeilen_hoehe}px`);

    const rowH = c.zeilen_hoehe;
    let bottom = 0;
    this._computed = [];

    // 1) Karten mit fester Position
    const autos = [];
    const order = this._mobil ? this._pcOrder() : this._items;
    order.forEach((it) => {
      const p = this._confPos(it.i);
      if (!p) { autos.push(it); return; }
      p.w = Math.min(Math.max(1, p.w), cols);
      p.x = Math.min(Math.max(0, p.x), cols - p.w);
      this._computed[it.i] = { ...p };
      this._place(it.wrap, p);
    });
    let right = 0;
    this._items.forEach((it) => {
      if (!this._computed[it.i]) return;
      bottom = Math.max(bottom, it.wrap.offsetTop + it.wrap.offsetHeight);
      right = Math.max(right, it.wrap.offsetLeft + it.wrap.offsetWidth);
    });

    // 2) Karten ohne Position automatisch darunter einreihen
    let y = bottom ? Math.ceil((bottom + c.abstand) / rowH) : 0;
    let x = 0, rowMax = 0;
    // Wie viele Zellen passen nebeneinander (nur für automatisches Einreihen)
    const fitCols = this._mobil ? cols : Math.max(this._stdW, Math.floor(W / this._cell));
    autos.forEach((it) => {
      const w = Math.min(this._stdW, cols);
      if (x > 0 && x + w > fitCols) {
        y += Math.ceil((rowMax + c.abstand) / rowH);
        x = 0; rowMax = 0;
      }
      const p = { x, y, w, h: null };
      this._computed[it.i] = p;
      this._place(it.wrap, p);
      rowMax = Math.max(rowMax, it.wrap.offsetHeight);
      bottom = Math.max(bottom, it.wrap.offsetTop + it.wrap.offsetHeight);
      right = Math.max(right, it.wrap.offsetLeft + it.wrap.offsetWidth);
      x += w;
    });

    // Ansicht (nicht bearbeiten): ganzen Kartenblock waagerecht mittig setzen
    if (!this._edit && !this._mobil && c.mittig && this._items.length) {
      let minL = Infinity, maxR = 0;
      this._items.forEach((it) => {
        if (it.wrap.offsetWidth === 0 && it.wrap.offsetHeight === 0) return; // ausgeblendete Karten
        minL = Math.min(minL, it.wrap.offsetLeft);
        maxR = Math.max(maxR, it.wrap.offsetLeft + it.wrap.offsetWidth);
      });
      if (minL !== Infinity) {
        const blockW = maxR - minL;
        const shift = Math.max(0, (W - blockW) / 2) - minL;
        this._items.forEach((it) => {
          it.wrap.style.left = `${parseFloat(it.wrap.style.left) + shift}px`;
        });
        right = maxR + shift;
      }
    }

    // Plus-Knopf unter den Karten
    let extra = c.abstand;
    if (this._addBtn) {
      const top = Math.ceil((bottom + c.abstand) / rowH) * rowH;
      const bw = this._mobil ? W - c.abstand : this._cell * this._stdW - c.abstand;
      Object.assign(this._addBtn.style, {
        left: `${c.abstand / 2}px`,
        top: `${top}px`,
        width: `${bw}px`,
      });
      bottom = top + 54;
      extra = rowH * 10; // Platz zum Runterziehen
    }
    this._grid.style.minHeight = `${Math.max(120, bottom + extra)}px`;
    // PC: Fläche wächst nach rechts mit, wenn Karten über den Rand hinausgehen
    if (!this._mobil) {
      const needW = right + (this._edit ? this._cell * 10 : c.abstand);
      if (needW > W) this._grid.style.width = `${needW}px`;
    }
  }

  _place(wrap, p) {
    const c = this._cfg;
    const g = c.abstand / 2;
    const s = wrap.style;
    s.left = `${p.x * this._cell + g}px`;
    s.top = `${p.y * c.zeilen_hoehe + g}px`;
    s.width = `${p.w * this._cell - c.abstand}px`;
    if (p.h) { s.height = `${p.h * c.zeilen_hoehe - c.abstand}px`; wrap.classList.add("fixh"); }
    else { s.height = ""; wrap.classList.remove("fixh"); }
  }

  _measureH(wrap) {
    const c = this._cfg;
    return Math.max(2, Math.round((wrap.offsetHeight + c.abstand) / c.zeilen_hoehe));
  }

  /* ---------- Bearbeiten ---------- */

  _addOverlay(wrap, i) {
    const ov = document.createElement("div");
    ov.className = "ov";
    ov.innerHTML = `
      <div class="tools">
        <button class="edit" title="Bearbeiten"><ha-icon icon="mdi:pencil" style="--mdc-icon-size:18px"></ha-icon></button>
        <button class="dup" title="Duplizieren"><ha-icon icon="mdi:content-copy" style="--mdc-icon-size:18px"></ha-icon></button>
        <button class="del" title="Löschen"><ha-icon icon="mdi:delete" style="--mdc-icon-size:18px"></ha-icon></button>
      </div>
      <div class="pos"></div>
      <div class="rs" title="Größe ändern (Doppelklick = Höhe automatisch)">⤡</div>
    `;
    const stop = (e) => e.stopPropagation();
    ov.querySelectorAll(".tools button").forEach((b) => b.addEventListener("pointerdown", stop));
    ov.querySelector(".edit").addEventListener("click", (e) => {
      e.stopPropagation(); this._fire("ll-edit-card", { path: [this._index, i] });
    });
    ov.querySelector(".dup").addEventListener("click", (e) => { e.stopPropagation(); this._duplicate(i); });
    ov.querySelector(".del").addEventListener("click", (e) => {
      e.stopPropagation(); this._fire("ll-delete-card", { path: [this._index, i], confirm: true });
    });
    ov.addEventListener("dblclick", (e) => {
      if (e.target.closest(".rs")) return;
      this._fire("ll-edit-card", { path: [this._index, i] });
    });

    const rs = ov.querySelector(".rs");
    rs.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      this._commit(i, { ...this._computed[i], h: null });
    });
    ov.addEventListener("pointerdown", (e) => this._startDrag(e, wrap, ov, i, "move"));
    rs.addEventListener("pointerdown", (e) => { e.stopPropagation(); this._startDrag(e, wrap, ov, i, "resize"); });
    ov.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); });
    wrap.appendChild(ov);
  }

  _startDrag(e, wrap, ov, i, mode) {
    if (e.button > 0 || this._stack) return;
    e.preventDefault();
    const c = this._cfg;
    const cols = this._cols;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    ov.classList.add("active");
    const start = { ...this._computed[i] };
    // Höhe wird immer fest gespeichert -> Layout bleibt bei jeder Fenstergröße gleich
    if (!start.h) start.h = this._measureH(wrap);
    const sx = e.clientX, sy = e.clientY;
    const p = { ...start };
    const posEl = ov.querySelector(".pos");
    const info = () => { posEl.textContent = `Spalte ${p.x} · Zeile ${p.y} · Breite ${p.w} · Höhe ${p.h}`; };
    info();
    this._drag = true;
    wrap.style.zIndex = "20";
    let moved = false;

    const move = (ev) => {
      const dx = (ev.clientX - sx) / this._cell;
      const dy = (ev.clientY - sy) / c.zeilen_hoehe;
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 4) moved = true;
      if (mode === "move") {
        p.x = Math.min(Math.max(0, Math.round(start.x + dx)), cols - p.w);
        p.y = Math.max(0, Math.round(start.y + dy));
      } else {
        p.w = Math.min(Math.max(1, Math.round(start.w + dx)), cols - p.x);
        p.h = Math.max(2, Math.round(start.h + dy));
      }
      this._place(wrap, p);
      info();
      const need = wrap.offsetTop + wrap.offsetHeight + c.zeilen_hoehe * 10;
      if (need > this._grid.offsetHeight) this._grid.style.minHeight = `${need}px`;
      const needW = wrap.offsetLeft + wrap.offsetWidth + this._cell * 10;
      if (!this._mobil && needW > this._grid.offsetWidth) this._grid.style.width = `${needW}px`;
    };
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      ov.classList.remove("active");
      wrap.style.zIndex = "";
      this._drag = false;
      const old = this._computed[i];
      const changed = moved && (p.x !== old.x || p.y !== old.y || p.w !== old.w || p.h !== old.h);
      if (changed) this._commit(i, p);
      else this._place(wrap, old);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  }

  /* ---------- Speichern ---------- */

  async _save(mutator) {
    const l = this._lovelace;
    if (!l || !l.saveConfig) { this._toast("Speichern nicht möglich"); return; }
    try {
      const raw = l.rawConfig || l.config;
      const cfg = JSON.parse(JSON.stringify(raw));
      const view = cfg.views[this._index];
      mutator(view);
      await l.saveConfig(cfg);
    } catch (err) {
      this._toast("Fehler beim Speichern: " + (err.message || err));
      this._pending = {};
      this._layout();
    }
  }

  _toVl(p) {
    // deutsche Schlüssel: "y" würde in YAML als true gelesen
    const vl = { spalte: p.x, zeile: p.y, breite: p.w };
    if (p.h) vl.hoehe = p.h;
    return vl;
  }

  _commit(i, p) {
    const mobil = this._mobil;
    this._pending[i] = { ...p };
    this._layout();
    this._save((view) => {
      view.cards = view.cards || [];
      const cc = view.cards[i];
      if (!cc) return;
      const old = cc.view_layout || {};
      if (mobil) {
        cc.view_layout = { ...old, mobil: this._toVl(p) };
      } else {
        const keep = old.mobil ? { mobil: old.mobil } : {};
        cc.view_layout = { ...keep, ...this._toVl(p) };
      }
    });
  }

  _duplicate(i) {
    this._save((view) => {
      const cc = JSON.parse(JSON.stringify(view.cards[i]));
      delete cc.view_layout;     // Kopie landet unten und kann verschoben werden
      view.cards.push(cc);
    });
  }

  _resetMobil() {
    this._save((view) => {
      (view.cards || []).forEach((cc) => {
        if (cc && cc.view_layout && cc.view_layout.mobil) {
          delete cc.view_layout.mobil;
          if (!Object.keys(cc.view_layout).length) delete cc.view_layout;
        }
      });
    });
  }

  _migrate() {
    this._save((view) => {
      const moved = [];
      (view.sections || []).forEach((s) => (s.cards || []).forEach((cc) => {
        const copy = JSON.parse(JSON.stringify(cc));
        delete copy.grid_options;
        delete copy.layout_options;
        delete copy.view_layout;
        moved.push(copy);
      }));
      view.cards = [...(view.cards || []), ...moved];
      delete view.sections;
      delete view.max_columns;
      delete view.dense_section_placement;
    });
  }
}

customElements.define("frei-raster-ansicht", FreiRasterAnsicht);

console.info(
  `%c FREI-RASTER-ANSICHT %c v${FRA_VERSION} `,
  "background:#03a9f4;color:#fff", "background:#333;color:#fff"
);
