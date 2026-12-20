# Server-Karte (`custom:server-karte`)

Eine eigene Home-Assistant-Karte für einen Serverraum. Die Kachel zeigt den Zustand und den aktuellen Verbrauch aller Server. Ein Klick darauf öffnet ein Pop-up, in dem du die Server schaltest und den Verbrauchsverlauf siehst.

**Aktuelle Version:** 1.11.0

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Server-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:server-karte
name: Serverraum
light: light.serverraum
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
  - name: Server 02
    switch: switch.server_02
    power: sensor.server_02_leistung
```

## Funktionen

- **Kachel**
  - Alle Server nebeneinander, mit aktuellem Verbrauch (W/kW) und Name
  - Laufende Server haben einen grünen Rahmen, nicht erreichbare einen roten
  - Server lassen sich auf der Kachel **nicht** schalten (Schutz vor versehentlichem Ausschalten)
  - Gesamtverbrauch oben rechts, „x von y an“ unten
  - Optionaler **Licht-Knopf** unten rechts, der als einziges Element auf der Kachel schaltet
  - Hintergrund wählbar: Standard, eigene Farbe oder Bild (mit Abdunkeln)
- **Pop-up**
  - Server nebeneinander (auf dem Handy untereinander), jeder mit Schalter und aktuellem Verbrauch
  - **Einschalten** sofort, **Ausschalten** nur nach Bestätigung im Dialog
  - Unter jedem Server ein Verbrauchsgraph (Standard: letzte 24 Stunden) mit Minimum und Maximum
  - Licht-Knopf und Gesamtverbrauch im Kopf des Pop-ups
- **Verlaufs-Pop-up** (Klick auf einen Graphen)
  - Großer Graph mit ↓ Minimum / ↑ Maximum
  - Verbrauch im Zeitraum als kWh bzw. Wh
  - Zeitraum umschaltbar: 6 Std. / 24 Std. / 7 Tage
  - Link zum normalen Verlaufsfenster von Home Assistant
- **Visueller Editor** mit Entitätsauswahl, Server hinzufügen, entfernen und sortieren
- Sensoren in kW werden automatisch in W umgerechnet

## Installation

1. Lade [`server-karte.js`](server-karte.js) herunter.
2. Kopiere die Datei nach **`/config/www/`** (z. B. mit dem File-Editor- oder Samba-Add-on). Im Dashboard ist sie dann unter `/local/server-karte.js` erreichbar.
3. Binde die Ressource ein:
   **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**
   - URL: `/local/server-karte.js?v=1.12.2`
   - Ressourcentyp: **JavaScript-Modul**
4. Leere den Browser-Cache:
   - am PC: **Strg + F5** (Mac: Cmd + Shift + R)
   - in der Companion-App: Einstellungen → Companion App → Fehlerbehebung → **Frontend-Cache zurücksetzen**, dann App neu starten
5. Füge die Karte im Dashboard hinzu: **Karte hinzufügen → „Server-Karte“** oder per YAML (siehe unten).

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` in der Ressource erhöhen (z. B. `?v=1.3.1`) und den Cache leeren. Sonst lädt der Browser die alte Version.

Kontrolle: In der Browser-Konsole (F12) erscheint beim Laden `SERVER-KARTE v1.7.0`.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:server-karte
name: Serverraum
icon: mdi:server-network
light: light.serverraum
light_icon: mdi:lightbulb
hours: 24
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
    icon: mdi:server
  - name: Server 02
    switch: switch.server_02
    power: sensor.server_02_leistung
    icon: mdi:server
  - name: Server 03
    switch: switch.server_03
    power: sensor.server_03_leistung
    icon: mdi:server
```

Minimal reicht:

```yaml
type: custom:server-karte
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
```

## Optionen

### Karte

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | `Serverraum` | Name auf der Kachel und im Pop-up |
| `icon` | Symbol | `mdi:server-network` | Symbol oben links (gelb, sobald ein Server läuft) |
| `light` | Entität (`light`, `switch`) | – | Licht im Raum, auf der Kachel und im Pop-up schaltbar. Ohne Angabe gibt es keinen Licht-Knopf |
| `light_icon` | Symbol | `mdi:lightbulb` | Symbol des Licht-Knopfs |
| `hours` | Zahl (1–168) | `24` | Zeitraum der Graphen im Pop-up in Stunden; ist auch der Startzeitraum im Verlaufs-Pop-up |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `server` | Liste | – | Die Server (siehe unten), **Pflicht** |

### Einträge unter `server`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | Entitäts-ID | Anzeigename (lange Namen werden auf der Kachel mit „…“ gekürzt) |
| `switch` | Entität (`switch`, `input_boolean`) | – | Schalter des Servers |
| `power` | Entität (`sensor`) | – | Leistungssensor in W oder kW, für Wattanzeige und Graphen |
| `icon` | Symbol | `mdi:server` | Symbol im Pop-up |

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`. Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim Speichern im Editor umgestellt.

```yaml
kachel_hintergrund: standard   # standard | farbe | bild
kachel_farbe: "#1c1c1e"        # nur bei farbe
kachel_bild: /local/bild.jpg   # nur bei bild
kachel_abdunkeln: 40
verlauf: true
verlauf_modus: standard        # standard | eigene
verlauf_farbe: "#f1ede4"       # nur bei eigene
verlauf_staerke: 30            # 30 = wie alle HasOS-Karten
verlauf_position: oben_rechts
popup_hintergrund: standard    # standard | farbe | bild
block_hintergrund: standard    # standard | farbe
block_farbe: "#2c2c2e"
block_deckkraft: 100
akzent: standard               # standard | farbe
akzent_farbe: "#f1ede4"
```

| Name | Werte | Standard | Beschreibung |
|---|---|---|---|
| `kachel_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund der Kachel. `standard` = dunkel mit weichem Schein |
| `kachel_farbe` | Farbe | – | bei `farbe`, bei hellen Farben wird die Schrift dunkel |
| `kachel_bild` | URL | – | bei `bild`, z. B. `/local/bild.jpg` (Datei in `/config/www/`) |
| `kachel_abdunkeln` | 0–95 % | `40` | Abdunkeln des Kachel-Bildes |
| `verlauf` | ja/nein | `true` | Schein auf der Kachel anzeigen |
| `verlauf_modus` | `standard` (Akzentfarbe) / `eigene` | `standard` | Farbe des Scheins |
| `verlauf_farbe` | Farbe | – | bei `eigene` |
| `verlauf_staerke` | 0–100 % | `30` | Stärke, 30 = wie alle HasOS-Karten |
| `verlauf_position` | `oben_rechts` / `oben_links` / `oben` / `mitte` / `unten` / `unten_rechts` / `unten_links` | `oben_rechts` | Ecke, aus der der Schein kommt |
| `popup_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund des Pop-ups |
| `popup_farbe` / `popup_bild` / `popup_abdunkeln` | wie bei der Kachel | `55` (Abdunkeln) | bei `farbe` bzw. `bild` |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Server-Kästen und Graphen im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe, färbt gewählten Zeitraum in den Verlaufs-Pop-ups |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:server-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:server-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

**Kachel**

![Kachel](images/kachel.png)

*Screenshot aus Version 1.1. Seit Version 1.2 steht kein „An/Aus“ mehr in den Server-Kästchen, laufende Server erkennt man am grünen Rahmen.*

**Pop-up**

![Pop-up](images/popup.png)

*Screenshot aus Version 1.2. Seit Version 1.3 zeigt die Achse bei 0 W sauber 0–4 W.*

**Verlaufs-Pop-up**

*Bild folgt.*

## Changelog

### 1.12.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.12.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.12.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.11.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.10.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.9.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.8.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.8.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.8.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.7.0
- Verlaufs-Pop-up: Graph antippen oder darüberstreichen zeigt Fadenkreuz, Punkt und Tooltip mit genauem Wert und Uhrzeit (wie bei den anderen Karten)

### 1.6.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.6.0
- Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit

### 1.5.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`, neu: Blöcke und Akzent. `bg_*` funktioniert weiter

### 1.4.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.4.0
- Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts (auch bei eigener Farbe), statt des grauen Verlaufs

### 1.3.0
- Neues Verlaufs-Pop-up beim Klick auf einen Graphen: großer Graph, Min/Max, Verbrauch in kWh/Wh, Zeitraum 6 Std. / 24 Std. / 7 Tage, Link zum Verlauf in Home Assistant
- Y-Achse bei sehr kleinen Werten (z. B. 0 W) korrigiert
- Werte im Verlaufs-Pop-up aktualisieren sich live

### 1.2.0
- „An/Aus“-Text und Statuspunkt auf der Kachel entfernt; laufende Server haben einen grünen Rahmen, nicht erreichbare einen roten
- Kachel kompakter (weniger Innenabstand, Mindesthöhe 165 px), damit alles sichtbar bleibt
- Voller Servername als Tooltip

### 1.1.0
- Hintergrund wählbar: Standard, Farbe (Farbwähler) oder Bild mit Abdunkeln
- Option, den Hintergrund auch im Pop-up zu verwenden

### 1.0.0
- Erste Version: Kachel mit Serverstatus und Verbrauch, schaltbares Licht, Pop-up mit Schaltern, Ausschalt-Bestätigung und 24-h-Verbrauchsgraphen, visueller Editor
