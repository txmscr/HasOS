# HasOS – Home Assistant Projekte

Eigene Karten, Ansichten und ESPHome-Projekte für Home Assistant. Jedes Projekt liegt in einem eigenen Ordner mit Code, Anleitung (README) und Beispielbildern.

| Name | Kurzbeschreibung | Version | Link |
|---|---|---|---|
| server-karte | Serverraum-Kachel mit Verbrauch je Server, schaltbarem Licht, Pop-up mit Ausschalt-Bestätigung und Verlaufsgraphen | 1.3.0 | [server-karte/](server-karte/) |
| claude-nutzung-karte | Claude-Abo-Nutzung (Session 5 h, Woche) mit Prognose, Reset-Countdown, Farbverlauf und Verlaufs-Pop-ups | 1.3.0 | [claude-nutzung-karte/](claude-nutzung-karte/) |

## Allgemeine Installation von Karten

1. Die `.js`-Datei nach `/config/www/` kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen** öffnen und `/local/DATEI.js?v=VERSION` als **JavaScript-Modul** hinzufügen.
3. Browser-Cache leeren (Strg + F5 bzw. in der App den Frontend-Cache zurücksetzen).

Die genauen Schritte und alle Optionen stehen in der README des jeweiligen Projektordners.
