# HasOS – Home Assistant Projekte

Eigene Karten, Ansichten und ESPHome-Projekte für Home Assistant. Jedes Projekt liegt in einem eigenen Ordner mit Code, Anleitung (README) und Beispielbildern.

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

## Allgemeine Installation von Karten

1. Die `.js`-Datei nach `/config/www/` kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen** öffnen und `/local/DATEI.js?v=VERSION` als **JavaScript-Modul** hinzufügen.
3. Browser-Cache leeren (Strg + F5 bzw. in der App den Frontend-Cache zurücksetzen).

Die genauen Schritte und alle Optionen stehen in der README des jeweiligen Projektordners.
