# Kamera-Karte

Eigene Home-Assistant-Karten für Kameras im Stil der anderen HasOS-Karten (dunkle Glas-Kacheln, runde Ecken, gelbes Symbol).

Die Datei `kamera-karte.js` enthält **zwei Karten**:

| Karte | Zweck |
|---|---|
| `custom:kamera-karte` | Kachel mit Live-Kamera als Hintergrund. Ein Klick öffnet ein Pop-up mit allen Kameras. |
| `custom:kamera-bewegung-karte` | Im Dashboard unsichtbar. Bei Bewegung öffnet sich ein Pop-up mit einer Kamera, das nach einer einstellbaren Zeit (Standard 20 s) von selbst schließt. |

**Aktuelle Version:** 1.12.7

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="kamera-karte: Kachel"> | <img src="images/popup.png" width="520" alt="kamera-karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:kamera-karte
titel: Kameras
hintergrund_kamera: camera.eingang
kameras:
  - entity: camera.eingang
    name: Eingang
  - entity: camera.garten
    name: Garten
```

```yaml
# Optional: unsichtbare Karte, die bei Bewegung ein Kamera-Pop-up öffnet
type: custom:kamera-bewegung-karte
kamera: camera.eingang
bewegung:
  - binary_sensor.eingang_bewegung
dauer: 20
```

</details>

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Kamera-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:kamera-karte
titel: Kameras
hintergrund_kamera: camera.eingang
kameras:
  - entity: camera.eingang
    name: Eingang
  - entity: camera.garten
    name: Garten
```

```yaml
# Optional: unsichtbare Karte, die bei Bewegung ein Kamera-Pop-up öffnet
type: custom:kamera-bewegung-karte
kamera: camera.eingang
bewegung:
  - binary_sensor.eingang_bewegung
dauer: 20
```

## Installation

1. Lade `kamera-karte.js` herunter.
2. Kopiere die Datei nach `/config/www/kamera-karte.js` (z. B. mit dem File-Editor- oder Samba-Add-on).
3. Öffne in Home Assistant **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen**.
4. Klicke auf **Ressource hinzufügen** und trage ein:
   - URL: `/local/kamera-karte.js?v=1.12.7`
   - Ressourcentyp: **JavaScript-Modul**
5. Leere den Browser-Cache bzw. lade die Seite mit **Strg + F5** neu (in der Companion-App: Einstellungen → Companion-App → Fehlerbehebung → Frontend-Cache zurücksetzen).
6. Füge die Karte im Dashboard über **Karte hinzufügen** hinzu („Kamera-Karte“ bzw. „Kamera Bewegungs-Pop-up“) oder per YAML.

> Bei einem Update die Versionsnummer in der Ressourcen-URL erhöhen (z. B. `?v=1.3.1`), damit der Browser die neue Datei lädt.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="kamera-karte: Einstellungen">

</details>

## Funktionen

### kamera-karte
- Live-Stream (oder Standbild alle 10 s) einer Kamera als Hintergrund der Kachel
- „LIVE“-Anzeige und Status „x von y online“
- Kachel in normaler oder doppelter Breite
- Pop-up mit allen Kameras als Live-Stream, mit Standbild als Vorschau bis der Stream läuft
- Frei anpassbare Anordnung:
  - Anzahl der Spalten, getrennt für PC und Handy
  - Breite pro Kamera in Spalten, z. B. 2 für breite Doppel-Kameras (32:9)
  - Seitenverhältnis pro Kamera, auch eigene Werte wie `5:2`
  - feste Position über Spalte und Zeile
  - Lücken automatisch füllen
  - Reihenfolge per Pfeil-Knöpfe im Editor
- Vorschau der Anordnung direkt im Karten-Editor
- Klick auf eine Kamera im Pop-up öffnet sie groß
- Schließen mit X, Esc oder Klick daneben
- Der Hintergrund-Stream pausiert, solange das Pop-up offen ist (schont die Browser-Verbindungen)

### kamera-bewegung-karte
- Im Dashboard unsichtbar, im Bearbeitungsmodus als Platzhalter mit **Testen**-Knopf
- Löst aus, wenn einer der gewählten Bewegungsmelder von „aus“ auf „an“ springt
- Pop-up mit einem einzigen Kamerastream, Countdown und ablaufendem Balken
- Schließt sich nach der eingestellten Zeit automatisch
- Neue Bewegung startet die Zeit wieder neu (abschaltbar)
- Funktioniert auch, wenn Home Assistant die unsichtbare Karte ausblendet (eigenes Abo auf Zustandsänderungen)

## YAML-Beispiel: kamera-karte

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:kamera-karte
titel: Kameras
symbol: mdi:cctv
hintergrund_kamera: camera.eingang
kachel_breite: normal
kachel_hoehe: 190
kachel_ansicht: live
spalten: 2
spalten_mobil: 1
abstand: 10
popup_breite: 1600
popup_anpassung: cover
popup_ansicht: live
luecken_fuellen: true
namen_anzeigen: true
kameras:
  - entity: camera.garten
    name: Garten
    breite: 1
    format: "16:9"
    spalte: 0
    zeile: 0
  - entity: camera.einfahrt
    name: Einfahrt
  - entity: camera.hausseite
    name: Hausseite
  - entity: camera.eingang
    name: Eingang
  - entity: camera.carport
    name: Carport
    breite: 2
    format: "32:9"
```

### Optionen: kamera-karte

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `titel` | Text | `Kameras` | Titel auf der Kachel und im Pop-up |
| `symbol` | Icon | `mdi:cctv` | Symbol oben links |
| `hintergrund_kamera` | Entität (`camera`) | erste Kamera der Liste | Kamera, die als Hintergrund der Kachel läuft |
| `kachel_breite` | `normal` / `doppelt` | `normal` | Breite der Kachel im Abschnitte-Layout |
| `kachel_hoehe` | Zahl (px) | `190` | Mindesthöhe der Kachel |
| `kachel_ansicht` | `live` / `auto` | `live` | Hintergrund als Live-Stream oder als Standbild (alle 10 s) |
| `spalten` | Zahl | `2` | Spalten im Pop-up |
| `spalten_mobil` | Zahl | `1` | Spalten im Pop-up auf schmalen Bildschirmen (≤ 700 px) |
| `abstand` | Zahl (px) | `10` | Abstand zwischen den Kameras |
| `popup_breite` | Zahl (px) | `1400` | Maximale Breite des Pop-ups |
| `popup_anpassung` | `cover` / `contain` | `cover` | Bild füllen (zuschneiden) oder ganzes Bild zeigen |
| `popup_ansicht` | `live` / `auto` | `live` | Kameras im Pop-up live oder als Standbild |
| `luecken_fuellen` | Boolean | `true` | Lücken im Raster automatisch auffüllen |
| `namen_anzeigen` | Boolean | `true` | Kameranamen im Pop-up anzeigen |
| `kameras` | Liste | – | Kameras im Pop-up (siehe unten) |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |

#### Optionen pro Kamera (`kameras`)

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `entity` | Entität (`camera`) | – | Kamera-Entität (Pflicht) |
| `name` | Text | Anzeigename der Entität | Eigener Name im Pop-up |
| `breite` | Zahl | `1` | Wie viele Spalten die Kamera belegt |
| `format` | Text | `auto` | Seitenverhältnis: `16:9`, `4:3`, `3:2`, `21:9`, `32:9`, `1:1`, `9:16` oder eigener Wert wie `5:2`. `auto` = 16:9 bei Breite 1, 32:9 ab Breite 2 |
| `spalte` | Zahl | `0` | Feste Startspalte, `0` = automatisch |
| `zeile` | Zahl | `0` | Feste Zeile, `0` = automatisch |

</details>

## YAML-Beispiel: kamera-bewegung-karte

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:kamera-bewegung-karte
kamera: camera.eingang
bewegung:
  - binary_sensor.eingang_bewegung
  - binary_sensor.eingang_person
dauer: 20
verlaengern: true
titel: Bewegung am Eingang
format: "16:9"
anpassung: cover
ansicht: live
```

### Optionen: kamera-bewegung-karte

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `kamera` | Entität (`camera`) | – | Kamera, die im Pop-up gezeigt wird (Pflicht) |
| `bewegung` | Entität oder Liste (`binary_sensor`) | – | Bewegungsmelder, die das Pop-up auslösen (Pflicht) |
| `dauer` | Zahl (s) | `20` | Wie lange das Pop-up offen bleibt (min. 3 s) |
| `verlaengern` | Boolean | `true` | Neue Bewegung während das Pop-up offen ist, startet die Zeit neu |
| `titel` | Text | `Bewegung · <Kameraname>` | Text oben links im Pop-up |
| `format` | Text | `auto` | Seitenverhältnis der Kamera, wie bei `kamera-karte` |
| `anpassung` | `cover` / `contain` | `cover` | Bild füllen oder ganzes Bild zeigen |
| `ansicht` | `live` / `auto` | `live` | Live-Stream oder Standbild |

**Hinweise**
- Das Pop-up öffnet sich nur, wenn die Dashboard-Ansicht mit dieser Karte gerade offen ist (z. B. auf einem Wandtablet). Für mehrere Ansichten die Karte in jede Ansicht legen.
- Ausgelöst wird, wenn der Zustand auf `on` wechselt. Bewegungsmelder anderer Entitätstypen (z. B. `event.…`) werden nicht erkannt.
- Für eine zweite Kamera einfach eine zweite Karte anlegen.

</details>

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`. Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim Speichern im Editor umgestellt.

```yaml
kachel_hintergrund: standard   # standard | live (Live-Kamerabild, Standard bei dieser Karte) | farbe | bild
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
| `kachel_hintergrund` | `standard` / `live` (Live-Kamerabild, Standard bei dieser Karte) / `farbe` / `bild` | `live` | Hintergrund der Kachel. `standard` = dunkel mit weichem Schein |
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
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Kamera-Kacheln im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Gelb) | Akzentfarbe, färbt Symbol, wenn eine Kamera Bewegung meldet |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

### 1.12.7
- Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.

### 1.12.6
- Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.

### 1.12.5
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.12.4
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.12.3
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.12.2
- Signal und Silence: Die Kameranamen liegen nicht mehr über dem Bild. „x von y online“ und der Warnrahmen bleiben.

### 1.12.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.12.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Kameraliste auf der Kachel, Warnung wenn eine Kamera offline ist.

### 1.11.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.11.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.11.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.10.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.9.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.8.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.7.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.7.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.7.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.6.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.6.0
- Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit

### 1.5.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`, neu: Kachel statt Live-Bild in Farbe oder mit Bild, Pop-up-Hintergrund, Blöcke und Akzent (Bewegungs-Symbol)

### 1.4.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.4.0 (2026-12-17)
- Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts, sichtbar solange noch kein Kamerabild geladen ist

### 1.3.0 (2026-12-15)
- `kamera-bewegung-karte`: Erkennung über ein eigenes Abo auf Zustandsänderungen, damit das Pop-up auch aufgeht, wenn Home Assistant die unsichtbare Karte ausblendet
- `kamera-bewegung-karte`: Pop-up hängt direkt in der Home-Assistant-Oberfläche und holt sich laufend aktuelle Kameradaten

### 1.2.0 (2026-12-15)
- Neue Karte `kamera-bewegung-karte`: Pop-up mit einer Kamera bei Bewegung, schließt nach einstellbarer Zeit automatisch, mit Countdown und Testen-Knopf

### 1.1.0 (2026-12-15)
- Pop-up als `<dialog>` innerhalb der Karte, damit die Live-Streams laden
- Standbild als Vorschau, bis der Live-Stream läuft
- Hintergrund-Stream pausiert, solange das Pop-up offen ist
- Kamera-Anzahl-Anzeige auf der Kachel entfernt

### 1.0.0 (2026-12-15)
- Erste Version von `kamera-karte`: Live-Hintergrund, Pop-up mit allen Kameras, anpassbare Anordnung, Editor mit Vorschau

</details>
