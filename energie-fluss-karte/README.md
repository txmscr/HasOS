# Energie-Fluss-Karte

**Version 2.10.1**

Eine eigene Home-Assistant-Karte für den Stromfluss im Haus. Auf dem Dashboard zeigt eine Kachel nur das Wichtigste, zum Beispiel was aus dem Netz kommt, was die PV liefert und was ein Stockwerk verbraucht. Ein Klick öffnet ein großes Pop-up mit einer Übersicht aller Stockwerke, Räume und Geräte. Jeder Wert lässt sich anklicken und öffnet einen Verlaufsgraphen.

Der Stil passt zu den anderen HasOS-Karten (z. B. `raum-karte`, `server-karte`): runde Kachel mit Farbverlauf und dunkle Pop-ups mit unscharfem Hintergrund. Alles ist im visuellen Karten-Editor einstellbar.

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Energie-Fluss-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Energie-Fluss-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:energie-fluss-karte
name: Energie
icon: mdi:lightning-bolt
netz:
  name: Netz
  entity: sensor.netz_leistung        # + Bezug / − Einspeisung
zuhause:
  name: Zuhause
gruppen:
  - id: pv
    name: PV
    typ: erzeugung
    position: oben
    icon: mdi:solar-power-variant
    entities:
      - entity: sensor.wechselrichter_leistung
        name: Wechselrichter
  - id: haus
    name: Haus
    typ: verbrauch
    position: oben
    icon: mdi:flash
    entities:
      - entity: sensor.kuehlschrank_leistung
        name: Kühlschrank
```

</details>

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Energie-Fluss-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:energie-fluss-karte
name: Energie
icon: mdi:lightning-bolt
netz:
  name: Netz
  entity: sensor.netz_leistung        # + Bezug / − Einspeisung
zuhause:
  name: Zuhause
gruppen:
  - id: pv
    name: PV
    typ: erzeugung
    position: oben
    icon: mdi:solar-power-variant
    entities:
      - entity: sensor.wechselrichter_leistung
        name: Wechselrichter
  - id: haus
    name: Haus
    typ: verbrauch
    position: oben
    icon: mdi:flash
    entities:
      - entity: sensor.kuehlschrank_leistung
        name: Kühlschrank
```

## Installation

1. **Datei kopieren:** Lade `energie-fluss-karte.js` herunter und kopiere sie nach `/config/www/energie-fluss-karte.js`, z. B. mit dem File Editor oder Samba.
2. **Ressource einbinden:** Öffne **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**.
   - URL: `/local/energie-fluss-karte.js?v=2.16.6`
   - Ressourcentyp: **JavaScript-Modul**
3. **Browser-Cache leeren:** Am PC drückst du **Strg+F5**. In der Companion-App gehst du auf **Einstellungen → Companion App → Fehlerbehebung → Frontend-Cache zurücksetzen**.
4. **Karte hinzufügen:** Öffne das Dashboard → Bearbeiten → Karte hinzufügen und wähle **„Energie-Fluss-Karte“**. Oben rechts im Karten-Editor muss die aktuelle Version stehen.

> **Update:** Neue Datei unter gleichem Namen hochladen und die Zahl hinter `?v=` in der Ressource erhöhen (z. B. `?v=2.7.1`). Sonst lädt der Browser die alte Version aus dem Cache.

> **Fehler „Custom element doesn't exist“:** Ruf `http://DEINE-HA-ADRESSE:8123/local/energie-fluss-karte.js` im Browser auf. Kommt dort „404“, liegt die Datei nicht direkt in `/config/www/` oder heißt anders, z. B. `energie-fluss-karte (1).js`. Ein Neustart von Home Assistant hilft, wenn die Datei gerade erst hochgeladen wurde.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Energie-Fluss-Karte: Einstellungen">

</details>

## Funktionen

- **Dashboard-Kachel**
  - zeigt frei wählbare Werte, z. B. Netz, PV und Dachgeschoss, mit Balken
  - Status-Zeile, z. B. „PV deckt 23 % des Verbrauchs“ oder „Speist 300 W ins Netz ein“
  - das Icon wird gelb, sobald die PV Strom liefert
  - Hintergrund: Standard, eigene Farbe (mit Farbverlauf) oder Bild (mit Abdunkeln)
- **Pop-up „Übersicht“**
  - obere Leiste mit frei wählbaren Kacheln (Netz, Zuhause, Autarkie, Stockwerke, Räume)
  - Balken „Woher kommt der Strom?“ mit den Anteilen aus eigener Erzeugung und aus dem Netz
  - eine Karte pro Stockwerk mit Anteil am Hausverbrauch, eigenen Sensoren als Chips und den Räumen als aufklappbare Liste
  - Zeile „Sonstiges (nicht zugeordnet)“: was das Stockwerk mehr verbraucht als alle Räume zusammen
  - **Farben für alle Blöcke auf einmal:** eine Block-Farbe (mit Deckkraft) und eine Akzentfarbe für die Umschalter, bei hellen Farben wird die Schrift automatisch dunkel
- **Pop-up „Fluss“**
  - animiertes Fluss-Diagramm mit Netz, Zuhause, Stockwerken (rund) und Räumen (eckig)
  - die Punkte laufen schneller, je höher die Leistung ist
- **Verlaufs-Pop-ups**
  - für jeden Wert: Netz, PV, Stockwerk, Raum und jede einzelne Entität
  - Flächen-Graph mit Tooltip, Minimum und Maximum, Energie in kWh im Zeitraum
  - Zeitraum 6 Std., 24 Std. oder 7 Tage
  - beim Netz zusätzlich eine gestrichelte Linie für die Einspeisung
  - Daten aus der Home-Assistant-Statistik (schnell), sonst aus dem normalen Verlauf
- **Gruppen**
  - **Stockwerk / Gruppe** (rund) mit Typ „Erzeugung“ oder „Verbrauch“ und Position oben, unten, links oder rechts
  - **Raum** (eckig): direkt mit Zuhause verbunden oder mit einem Stockwerk
  - Räume werden **nicht** zum Stockwerk addiert, das Stockwerk zeigt nur seine eigenen Sensoren
  - mehrere Entitäten pro Gruppe werden zusammengerechnet, das Vorzeichen ist pro Entität umkehrbar
  - **Unterpunkte** unter einer Entität, z. B. Server 01/02/03 unter dem Server-Rack: werden nur angezeigt, nicht mitgerechnet
- **Netz**
  - ein kombinierter Sensor (+ Bezug / − Einspeisung) oder beliebig viele getrennte Sensoren für Bezug und Einspeisung, z. B. drei Phasen
  - ohne eigene Einspeisungs-Sensoren gilt ein negativer Bezug automatisch als Einspeisung
- **Zuhause**: eigener Sensor oder automatisch berechnet (Bezug − Einspeisung + Erzeugung)
- Werte in kW werden automatisch umgerechnet, ab 1000 W zeigt die Karte kW an
- Die Versionsnummer steht oben im Karten-Editor

## Optionen

### Karte

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `type` | string | – | `custom:energie-fluss-karte` |
| `name` | string | `Energie` | Name auf der Kachel und im Pop-up-Titel |
| `icon` | string | `mdi:lightning-bolt` | Icon der Kachel |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `kachel` | Liste | Netz, erste Erzeugung, erster Verbrauch | Werte auf der Dashboard-Kachel: `netz`, `zuhause` oder Gruppen-`id` |
| `popup_leiste` | Liste | wie `kachel` | Kacheln oben im Pop-up: `netz`, `zuhause`, `autarkie` oder Gruppen-`id` |
| `popup_ansicht` | string | `uebersicht` | Ansicht beim Öffnen: `uebersicht` oder `fluss` |
| `popup_breite` | string | `940px` | Breite des Pop-ups |
| `graph_breite` | string | `560px` | Breite der Verlaufs-Pop-ups |
| `direkt_anzeigen` | boolean | `false` | Fluss-Diagramm direkt im Dashboard statt Kachel + Pop-up |

### `netz`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | string | `Netz` | Anzeigename |
| `icon` | string | `mdi:transmission-tower` | Icon |
| `entity` | string | – | kombinierter Sensor: + = Bezug, − = Einspeisung |
| `invertieren` | boolean | `false` | Vorzeichen des kombinierten Sensors umkehren |
| `bezug_entities` | Liste | – | getrennte Bezugs-Sensoren (werden addiert), Einträge: `entity`, `invertieren` |
| `einspeisung_entities` | Liste | – | getrennte Einspeisungs-Sensoren (werden addiert), Einträge: `entity`, `invertieren` |
| `farbe_bezug` | Farbe | `#ff5722` | Farbe bei Bezug |
| `farbe_einspeisung` | Farbe | `#a78bfa` | Farbe bei Einspeisung |

### `zuhause`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | string | `Zuhause` | Anzeigename |
| `icon` | string | `mdi:home` | Icon |
| `entity` | string | – | Sensor für den Hausverbrauch, ohne Sensor gilt: Bezug − Einspeisung + Erzeugung |

### `gruppen` (Stockwerke und Räume)

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `id` | string | automatisch | eindeutige ID, wird für `kachel`, `popup_leiste` und `verbunden_mit` genutzt |
| `art` | string | `stockwerk` | `stockwerk` (rund) oder `raum` (eckig mit runden Ecken) |
| `verbunden_mit` | string | – | nur bei `raum`: `id` des Stockwerks, leer = direkt mit Zuhause |
| `name` | string | – | Anzeigename |
| `typ` | string | `verbrauch` | `erzeugung` (fließt zum Haus) oder `verbrauch` (fließt vom Haus), verbundene Räume übernehmen den Typ des Stockwerks |
| `position` | string | `oben` | `oben`, `unten`, `links` oder `rechts`, bei verbundenen Räumen die Position am Stockwerk (leer = vom Haus weg) |
| `icon` | string | je nach Art/Typ | Icon |
| `farbe` | Farbe | grün/blau | Farbe, Räume übernehmen sonst die Farbe des Stockwerks |
| `einzel_anzeige` | string | `neben` (Raum: `klick`) | Einzelwerte im Fluss-Diagramm: `neben`, `oben`, `klick` oder `aus` |
| `entities` | Liste | `[]` | Sensoren der Gruppe, sie werden zusammengerechnet |

### Einträge in `entities`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `entity` | string | – | Leistungssensor (W oder kW) |
| `name` | string | Anzeigename der Entität | eigener Anzeigename |
| `invertieren` | boolean | `false` | Vorzeichen umkehren |
| `unter` | Liste | – | Unterpunkte (`entity`, `name`, `invertieren`), werden nur angezeigt, **nicht** mitgerechnet |

## YAML-Beispiel (alle Optionen)

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:energie-fluss-karte
name: Energie
icon: mdi:lightning-bolt

# Farben: siehe Abschnitt „Farben“ weiter unten

# Welche Werte auf der Dashboard-Kachel stehen (netz, zuhause oder Gruppen-ID)
kachel:
  - netz
  - pv
  - dachgeschoss

# Welche Kacheln oben im Pop-up stehen (zusätzlich: autarkie)
popup_leiste:
  - netz
  - pv
  - dachgeschoss

popup_ansicht: uebersicht   # uebersicht | fluss
popup_breite: 940px
graph_breite: 560px
direkt_anzeigen: false      # true = Fluss-Diagramm direkt im Dashboard statt Kachel

netz:
  name: Netz
  icon: mdi:transmission-tower
  farbe_bezug: '#ff5722'
  farbe_einspeisung: '#1eff00'
  # Variante A: ein kombinierter Sensor (+ Bezug / − Einspeisung)
  # entity: sensor.netz_leistung
  # invertieren: false
  # Variante B: getrennte Sensoren (werden addiert)
  bezug_entities:
    - entity: sensor.netz_phase_l1_leistung
    - entity: sensor.netz_phase_l2_leistung
    - entity: sensor.netz_phase_l3_leistung
  einspeisung_entities:
    - entity: sensor.netz_einspeisung_leistung

zuhause:
  name: Zuhause
  icon: mdi:home
  # entity: sensor.hausverbrauch   # ohne Sensor wird berechnet

gruppen:
  - id: pv
    art: stockwerk
    name: PV
    typ: erzeugung
    position: oben
    icon: mdi:solar-power-variant
    farbe: '#59ff00'
    einzel_anzeige: klick
    entities:
      - entity: sensor.wechselrichter_1_leistung
        name: PV alt
      - entity: sensor.wechselrichter_2_leistung
        name: PV neu

  - id: dachgeschoss
    art: stockwerk
    name: Dachgeschoss
    typ: verbrauch
    position: oben
    icon: mdi:home-roof
    farbe: '#3b5bff'
    einzel_anzeige: klick
    entities:
      - entity: sensor.dachgeschoss_phase_l1_leistung
        name: Phase 1
      - entity: sensor.dachgeschoss_phase_l2_leistung
        name: Phase 2
      - entity: sensor.dachgeschoss_phase_l3_leistung
        name: Phase 3

  - id: server
    art: raum
    verbunden_mit: dachgeschoss
    position: rechts
    name: Server
    icon: mdi:server
    einzel_anzeige: klick
    entities:
      - entity: sensor.server_rack_leistung
        name: Server-Rack
        unter:                       # nur Anzeige, wird nicht mitgerechnet
          - entity: sensor.server_01_leistung
            name: Server 01
          - entity: sensor.server_02_leistung
            name: Server 02
          - entity: sensor.server_03_leistung
            name: Server 03

  - id: schlafzimmer
    art: raum
    verbunden_mit: dachgeschoss
    position: rechts
    name: Schlafzimmer
    icon: mdi:bed
    einzel_anzeige: klick
    entities:
      - entity: sensor.pc_leistung
        name: PC
      - entity: sensor.lautsprecher_leistung
        name: Lautsprecher
      - entity: sensor.led_streifen_leistung
        name: LED-Streifen
        invertieren: false
```

</details>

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
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: alle Blöcke im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe, färbt aktive Umschalter im Pop-up (Übersicht/Fluss) und in den Verlaufs-Pop-ups |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

- **2.16.6**: Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.
- **2.16.5**: Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.
- **2.16.4**: Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.
- **2.16.3**: Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.
- **2.16.2**: Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
| Version | Änderungen |
|---|---|
| 2.16.1 | Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert. |
| 2.16.0 | Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. |
| 2.15.2 | Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe. |
| 2.15.1 | Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design. |
| 2.15.0 | Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert. |
| 2.14.0 | Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert. |
| 2.13.0 | Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch. |
| 2.12.0 | Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert. |
| 2.11.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 2.11.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 2.11.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 2.10.1 | Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe) |
| 2.10.0 | Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit |
| 2.9.0 | Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`, neu: Pop-up-Hintergrund. `hintergrund: {art, …}` funktioniert weiter |
| 2.8.1 | Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten |
| 2.8.0 | Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts (auch bei eigener Farbe), statt des grauen Verlaufs |
| 2.7.0 | Neuer Editor-Abschnitt „Farben für alle Blöcke“: eine Block-Farbe mit Deckkraft für alle Blöcke im Pop-up (Übersicht, Fluss, Verlauf) und eine Akzentfarbe für die Umschalter, bei hellen Block-Farben wird die Schrift automatisch dunkel |
| 2.6.0 | Eigenes Verlaufs-Pop-up für einzelne Entitäten und Unterpunkte statt der Standard-Ansicht, Zahnrad öffnet bei Bedarf die Home-Assistant-Einstellungen |
| 2.5.1 | Farb-Hintergrund mit demselben leichten Verlauf wie die anderen Karten |
| 2.5.0 | Kachel-Hintergrund wählbar: Standard, eigene Farbe oder Bild (mit Abdunkeln) |
| 2.4.0 | Unterpunkte unter Entitäten (nur Anzeige, werden nicht mitgerechnet) |
| 2.3.0 | Obere Leiste im Pop-up frei wählbar (`popup_leiste`), Autarkie optional |
| 2.2.0 | Neue Pop-up-Übersicht mit Stockwerk-Karten, Raumliste, „Woher kommt der Strom?“, Umschalter Übersicht/Fluss |
| 2.1.0 | Klick auf einen Wert öffnet ein Verlaufs-Pop-up (6 Std. / 24 Std. / 7 Tage, kWh) |
| 2.0.1 | Watt-Anzeige oben rechts auf der Kachel entfernt |
| 2.0.0 | Umbau: Kachel im Stil der `raum-karte`, Fluss-Diagramm im Pop-up, Werte auf der Kachel wählbar |
| 1.5.2 | Ohne Einspeisungs-Sensor gilt ein negativer Netzbezug als Einspeisung |
| 1.5.1 | Räume werden nicht mehr zum Stockwerk addiert |
| 1.5.0 | Positionsfeld direkt neben „Art“ |
| 1.4.0 | Positionen oben/unten/links/rechts für Stockwerke und Räume |
| 1.3.0 | Art „Stockwerk“ (rund) oder „Raum“ (eckig), Räume mit Stockwerken verbindbar |
| 1.2.0 | Räume innerhalb von Gruppen (Kreis oder Rechteck) |
| 1.1.1 | Versionsanzeige im Editor |
| 1.1.0 | Mehrere Sensoren für Bezug und Einspeisung, breitere Auswahlfelder im Editor |
| 1.0.0 | Erste Version: Netz, Zuhause, frei wählbare Gruppen, animierte Flusslinien, visueller Editor |

</details>
