# HasOS – Home Assistant Projekte

Eigene Karten, Ansichten und ESPHome-Projekte für Home Assistant. Jedes Projekt liegt in einem eigenen Ordner mit Code, Anleitung (README) und Beispielbildern.

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories)
[![Release](https://img.shields.io/github/v/release/txmscr/HasOS)](https://github.com/txmscr/HasOS/releases)

## Installation über HACS (empfohlen)

Alle Karten kommen als **ein Paket** (`hasos.js`). Einmal installieren, und alle Karten und die Frei-Raster-Ansicht sind verfügbar. Updates erscheinen automatisch in HACS.

1. **HACS** öffnen → oben rechts **⋮** → **Benutzerdefinierte Repositories**.
2. Repository: `https://github.com/txmscr/HasOS` · Typ: **Dashboard** → **Hinzufügen**.
3. In HACS nach **HasOS Karten** suchen → **Herunterladen**.
4. Browser neu laden (Strg + F5) bzw. in der App den Frontend-Cache zurücksetzen.

HACS trägt die Ressource (`/hacsfiles/HasOS/hasos.js`) selbst ein. Danach kannst du die Karten wie gewohnt über **+ Karte hinzufügen** auswählen (z. B. „Raum-Karte“, „Server-Karte“).

> **Wichtig:** Wenn du eine Karte vorher von Hand installiert hast (`/local/raum-karte.js?v=…`), entferne diese Ressource unter **Einstellungen → Dashboards → ⋮ → Ressourcen**. Sonst wird evtl. die alte Version geladen.

## Karten

| Name | Kurzbeschreibung | Version | Link |
|---|---|---|---|
| drucker-karte | 3D-Drucker-Kachel (Bambu H2D) mit Titelbild, Fortschritt und Restzeit; Pop-up mit Kamera, AMS, Temperaturen, Lüftern und Detail-Pop-ups mit Verlauf | 1.5.0 | [drucker-karte/](drucker-karte/) |
| server-karte | Serverraum-Kachel mit Verbrauch je Server, schaltbarem Licht, Pop-up mit Ausschalt-Bestätigung und Verlaufsgraphen | 1.3.0 | [server-karte/](server-karte/) |
| claude-nutzung-karte | Claude-Abo-Nutzung (Session 5 h, Woche) mit Prognose, Reset-Countdown, Farbverlauf und Verlaufs-Pop-ups | 1.3.0 | [claude-nutzung-karte/](claude-nutzung-karte/) |
| frei-raster-ansicht | Ansichtstyp mit freiem Raster: Karten frei verschieben und skalieren, feste Größen, mittig ausgerichtet, Handy-Layout | 3.5.0 | [frei-raster-ansicht/](frei-raster-ansicht/) |
| wetter-popup-karte | Große Uhr mit aktuellem Wetter, Pop-up mit Stundenverlauf, Regen, nächsten Tagen, Details und Verlaufsgraphen | 1.1.0 | [wetter-popup-karte/](wetter-popup-karte/) |
| raum-karte | Raum-Kachel mit Status und Alle-Lichter-Knopf, Pop-up mit Heizung (Thermostat + Verlauf), Rollos, Licht (inkl. Lampen-Pop-up) und Schaltern | 1.9.1 | [raum-karte/](raum-karte/) |
| energie-fluss-karte | Energie-Kachel (Netz, PV, Stockwerke) mit Pop-up-Übersicht aller Stockwerke, Räume und Geräte, Fluss-Diagramm und Verlaufs-Pop-ups für jeden Wert | 2.6.0 | [energie-fluss-karte/](energie-fluss-karte/) |
| kamera-karte | Kamera-Kachel mit Live-Hintergrund und Pop-up aller Kameras (frei anpassbare Anordnung), dazu ein unsichtbares Bewegungs-Pop-up | 1.3.0 | [kamera-karte/](kamera-karte/) |

## Vorschau

| Raum-Karte | Energie-Fluss-Karte | Server-Karte |
|---|---|---|
| <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/raum-karte/images/popup.png" width="260"> | <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/energie-fluss-karte/images/popup-uebersicht.png" width="260"> | <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/server-karte/images/popup.png" width="260"> |
| **Wetter-Pop-up-Karte** | **Drucker-Karte** | **Claude-Nutzung-Karte** |
| <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/wetter-popup-karte/images/popup.png" width="260"> | <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/drucker-karte/images/popup.png" width="260"> | <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/claude-nutzung-karte/images/kachel.png" width="260"> |

Weitere Bilder in den Projektordnern.

## Manuelle Installation einzelner Karten (ohne HACS)

1. Die `.js`-Datei nach `/config/www/` kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen** öffnen und `/local/DATEI.js?v=VERSION` als **JavaScript-Modul** hinzufügen.
3. Browser-Cache leeren (Strg + F5 bzw. in der App den Frontend-Cache zurücksetzen).

Die genauen Schritte und alle Optionen stehen in der README des jeweiligen Projektordners.

## Wie Updates entstehen

Die Karten werden in ihren Projektordnern gepflegt. Bei jeder Änderung an einer Karten-Datei auf `main` baut eine GitHub Action automatisch das Paket `dist/hasos.js` neu, erhöht die Paket-Version und erstellt ein Release. HACS zeigt das Update dann allen Nutzern an.

`dist/hasos.js` bitte nicht von Hand bearbeiten. Es wird mit `node scripts/build.mjs` erzeugt.
