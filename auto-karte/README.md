# Auto-Karte (`custom:auto-karte`)

Eine Home-Assistant-Karte für dein Auto, gemacht für E-Autos (z. B. Tesla, VW, BMW, Hyundai/Kia, Renault). Die Kachel zeigt ein **Bild deines Autos**, den **Akkustand mit Reichweite** und die Infos, die **du im Editor auswählst**. Ein Tipp öffnet ein großes Pop-up mit frei anordnenbaren Blöcken: Akku, Reichweite, Auto mit Infos, Laden, Schlösser und Klappen, Klima, große Werte, Schalter und Tasten. **Alles im Pop-up ist antippbar** und öffnet ein Detail mit Steuerung, Verlauf und Attributen.

Die Karte ist an keinen Hersteller gebunden: Du ordnest jede Entität frei zu. **„Automatisch suchen“** im Editor füllt die Felder aus den Entitäten deines Autos.

**Aktuelle Version:** 1.7.4

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Auto Karte“ suchen. Die Karte sucht beim Hinzufügen selbst nach den Entitäten deines Autos. Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-IDs durch deine ersetzen):

```yaml
type: custom:auto-karte
name: Mein Auto
bild: /local/auto.png
akku: sensor.mein_auto_akkustand
reichweite: sensor.mein_auto_reichweite
laden: sensor.mein_auto_ladestatus
standort: device_tracker.mein_auto_standort
schloss: lock.mein_auto_tueren
klima: climate.mein_auto_klima
kachel_infos: [schloss, klima, aussen_temp]
```

Ohne `bloecke` ist das Pop-up leer. Am einfachsten fügst du die Karte über **+ Karte hinzufügen** ein: Dann ist ein Pop-up wie im Bild unten schon fertig angelegt.

## Funktionen

- **Kachel**
  - Bild des Autos: eigenes Bild (am besten PNG mit transparentem Hintergrund), Bild einer Entität oder eine eingebaute Zeichnung in deiner Farbe
  - Akkustand groß mit Balken, Ladelimit als Strich, Reichweite daneben; beim Laden grün mit Glanz
  - Status und Standort unter dem Namen (beim Laden „Lädt · 11 kW“)
  - **Frei wählbare Infos** als Chips: Schloss, Klima, Außen-/Innentemperatur, Standort, Status, Laden, Ladeleistung, Zeit bis voll, Ladelimit, Stecker, Kilometerstand, Wächtermodus und beliebige eigene Entitäten; optional mit Beschriftung
  - Offenes Schloss wird orange, Laden grün, Klima an in der Akzentfarbe
- **Pop-up** (wie bei der Drucker-Karte)
  - Blöcke frei anordnen (im Editor ziehen oder mit Pfeilen), Größe je Block 1–4 Spalten × 1–3 Reihen, Lücken füllen sich automatisch
  - **Akku** und **Reichweite** als Halbkreis, **Auto** mit Bild und Liste, **Laden** mit Status, Balken, Laden-Schalter und Werten (Leistung, Spannung, Strom, Energie)
  - **Schlösser / Klappen** als große Kacheln (Türen, Heckklappe, Frunk, Ladeklappe), offen = orange
  - **Klima** mit Soll-Temperatur, Innentemperatur, Modus und Knöpfen −, Ein/Aus, +
  - **Große Werte** (z. B. Außentemperatur, Status, Standort), **Schalter**, **Tasten** (mit Rückfrage) und **Listen**
  - Kopfzeile mit Akku und Reichweite
- **Detail-Pop-ups** für jedes Element
  - Schloss: Verriegeln, Entriegeln (mit Rückfrage)
  - Klappen: Öffnen (mit Rückfrage), Schließen, Stopp
  - Klima: Soll-Temperatur, Ein/Aus, Modi, Voreinstellungen (z. B. Enteisen, Hundemodus), Lüfterstufen
  - Schalter, Zahlen (Regler), Auswahlen, Tasten
  - Standort mit Koordinaten und Link zur Karte
  - Verlauf als Graph (Zahlen) oder Zeitleiste (Zustände) für 6 h, 1, 3 oder 7 Tage, Attribute, „In Home Assistant öffnen“
- **Farben** wie bei allen HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzentfarbe)
- **Visueller Editor** mit Entitätsauswahl, „Automatisch suchen“, Kachel-Infos per Haken und Block-Verwaltung
- Handy: Pop-up kommt von unten, Blöcke untereinander

## Installation

Die Karte ist Teil der **HasOS-Integration** (HACS), siehe [Haupt-README](../README.md). Nach einem Update: Home Assistant neu starten und **Strg + F5**.

Ohne HACS:

1. [`auto-karte.js`](auto-karte.js) herunterladen und nach **`/config/www/`** kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/auto-karte.js?v=1.6.2`
   - Ressourcentyp: **JavaScript-Modul**
3. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
4. Karte hinzufügen: **+ Karte hinzufügen → „Auto Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `AUTO-KARTE v1.1.1`.

### Bild deines Autos

1. Ein Bild deines Autos, am besten als **PNG mit transparentem Hintergrund** und von der Seite, nach `/config/www/` legen, z. B. `/config/www/auto.png`.
2. Im Editor unter **Allgemein → Bild des Autos** `/local/auto.png` eintragen.

Alternativ: eine Entität mit Bild (`image.*`, `camera.*` oder eine mit `entity_picture`) unter „Bild einer Entität“ wählen. Ohne Bild zeigt die Karte eine Zeichnung, deren Farbe du mit `auto_farbe` einstellst.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:auto-karte
name: Mein Auto
icon: mdi:car-electric
bild: /local/auto.png
# bild_entity: image.mein_auto_bild
auto_farbe: "#3b6fe0"
popup_breite: 1300

# Fahrzeug
akku: sensor.mein_auto_akkustand
reichweite: sensor.mein_auto_reichweite
laden: sensor.mein_auto_ladestatus
ladeleistung: sensor.mein_auto_ladeleistung
restladezeit: sensor.mein_auto_zeit_bis_voll
ladelimit: number.mein_auto_ladelimit
ladestecker: binary_sensor.mein_auto_ladestecker
kilometerstand: sensor.mein_auto_kilometerstand
status: sensor.mein_auto_status
standort: device_tracker.mein_auto_standort
schloss: lock.mein_auto_tueren
klima: climate.mein_auto_klima
innen_temp: sensor.mein_auto_innentemperatur
aussen_temp: sensor.mein_auto_aussentemperatur
waechter: switch.mein_auto_waechtermodus

# Kachel
kachel_bild_zeigen: true
kachel_akku: true
kachel_ort_im_titel: true
kachel_beschriftung: false
kachel_infos: [schloss, klima, aussen_temp]
kachel_extra:
  - sensor.mein_auto_reifendruck_vorne_links

# Pop-up
bloecke:
  - typ: akku
    titel: Akku
    breite: 1
    hoehe: 1
  - typ: auto
    breite: 2
    hoehe: 2
    eintraege:
      - entity: sensor.mein_auto_kilometerstand
        name: Kilometerstand
        icon: mdi:counter
      - entity: switch.mein_auto_waechtermodus
        name: Wächtermodus
        icon: mdi:cctv
      - entity: binary_sensor.mein_auto_ladestecker
        name: Ladestecker
        icon: mdi:ev-plug-type2
  - typ: klima
    titel: Klima
    breite: 1
    hoehe: 2
  - typ: reichweite
    titel: Reichweite
    max: 500
  - typ: laden
    titel: Laden
    hoehe: 2
    schalter: switch.mein_auto_laden
    eintraege:
      - entity: sensor.mein_auto_ladeleistung
        name: Leistung
        icon: mdi:flash
      - entity: sensor.mein_auto_ladespannung
        name: Spannung
        icon: mdi:flash
      - entity: sensor.mein_auto_ladestrom
        name: Strom
        icon: mdi:flash
      - entity: sensor.mein_auto_energie_geladen
        name: Energie geladen
        icon: mdi:battery-charging
  - typ: schloesser
    breite: 2
    hoehe: 2
    eintraege:
      - entity: lock.mein_auto_tueren
        name: Türen
        icon: mdi:car-door-lock
      - entity: cover.mein_auto_heckklappe
        name: Heckklappe
      - entity: cover.mein_auto_frunk
        name: Frunk
      - entity: cover.mein_auto_ladeklappe
        name: Ladeklappe
  - typ: werte
    hoehe: 2
    eintraege:
      - entity: sensor.mein_auto_aussentemperatur
        name: Außentemperatur
        icon: mdi:thermometer
      - entity: sensor.mein_auto_status
        name: Status
        icon: mdi:car-info
      - entity: device_tracker.mein_auto_standort
        name: Standort
        icon: mdi:crosshairs-gps
  - typ: tasten
    titel: Aktionen
    breite: 2
    eintraege:
      - entity: button.mein_auto_hupen
        name: Hupen
        icon: mdi:bullhorn
        bestaetigen: true
      - entity: button.mein_auto_lichthupe
        name: Lichthupe
        icon: mdi:car-light-high
```

## Optionen

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | `Auto` | Name auf Kachel und Pop-up |
| `icon` | Symbol | `mdi:car` | Symbol oben links |
| `bild` | URL | – | Bild des Autos, z. B. `/local/auto.png` |
| `bild_entity` | Entität | – | Statt `bild`: Bild einer Entität (`image`, `camera`, `entity_picture`) |
| `auto_farbe` | Farbe | `#3b6fe0` | Farbe der eingebauten Zeichnung (nur ohne Bild) |
| `popup_breite` | Zahl (px) | `1300` | Maximale Breite des Pop-ups |
| `akku` | Entität | – | Akkustand in % |
| `reichweite` | Entität | – | Reichweite |
| `laden` | Entität | – | Ladestatus (`sensor` mit z. B. „charging“ oder `binary_sensor`). Ohne: Ladeleistung > 0 gilt als Laden |
| `ladeleistung` | Entität | – | Ladeleistung |
| `restladezeit` | Entität | – | Zeit bis voll / Ladeende |
| `ladelimit` | Entität | – | Ladelimit in % (`number` oder Sensor), als Strich im Balken |
| `ladestecker` | Entität | – | Ladestecker eingesteckt (`binary_sensor`) |
| `kilometerstand` | Entität | – | Kilometerstand |
| `status` | Entität | – | Fahrzeugstatus |
| `standort` | Entität | – | Standort (`device_tracker`) |
| `schloss` | Entität | – | Zentralverriegelung (`lock`) |
| `klima` | Entität | – | Klima (`climate`) |
| `innen_temp` / `aussen_temp` | Entität | – | Innen- und Außentemperatur |
| `waechter` | Entität | – | Wächtermodus / Alarm (`switch` oder `alarm_control_panel`) |
| `kachel_bild_zeigen` | Ja/Nein | `true` | Bild auf der Kachel |
| `kachel_akku` | Ja/Nein | `true` | Akkustand groß mit Balken und Reichweite |
| `kachel_ort_im_titel` | Ja/Nein | `true` | Status und Standort unter dem Namen |
| `kachel_beschriftung` | Ja/Nein | `false` | Chips mit Beschriftung („Standort Zuhause“) |
| `kachel_infos` | Liste | `[schloss, klima, aussen_temp]` | Infos auf der Kachel, Namen wie die Fahrzeug-Optionen (`reichweite`, `laden`, `standort`, `kilometerstand` …) |
| `kachel_extra` | Liste | – | Weitere beliebige Entitäten als Chips |
| `bloecke` | Liste | – | Blöcke im Pop-up, siehe unten |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |

### Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| `typ` | Inhalt | Eigene Optionen |
|---|---|---|
| `akku` | Akkustand als Halbkreis, Laden und Ladelimit | `entity` (statt `akku`), `limit_zeigen` |
| `reichweite` | Reichweite als Halbkreis | `entity` (statt `reichweite`), `max` (Standard 500), `farbe` |
| `anzeige` | Beliebige Zahl als Halbkreis | `entity`, `min`, `max`, `farbe`, `icon` |
| `auto` | Bild des Autos und Liste | `eintraege` |
| `laden` | Ladestatus, Balken, Laden an/aus, Werte | `schalter` (switch), `eintraege` |
| `schloesser` | Große Kacheln für Schlösser und Klappen | `eintraege`, `zustand_zeigen` |
| `klima` | Klima mit Soll-Temperatur und Knöpfen | `entity` (statt `klima`) |
| `werte` | Große Werte untereinander | `eintraege` |
| `schalter` | Schalter-Kacheln | `eintraege` |
| `tasten` | Tasten (`button`, `script`, `scene`) | `eintraege` mit `bestaetigen: true` für eine Rückfrage |
| `liste` | Einfache Liste | `eintraege` |

Einträge (`eintraege`): `entity`, `name`, `icon`.

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`.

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
| `kachel_bild` | URL | – | bei `bild`, z. B. `/local/garage.jpg` |
| `kachel_abdunkeln` | 0–95 % | `40` | Abdunkeln des Kachel-Bildes |
| `verlauf` | ja/nein | `true` | Schein auf der Kachel anzeigen |
| `verlauf_modus` | `standard` (Akzentfarbe) / `eigene` | `standard` | Farbe des Scheins |
| `verlauf_farbe` | Farbe | – | bei `eigene` |
| `verlauf_staerke` | 0–100 % | `30` | Stärke, 30 = wie alle HasOS-Karten |
| `verlauf_position` | `oben_rechts` / `oben_links` / `oben` / `mitte` / `unten` / `unten_rechts` / `unten_links` | `oben_rechts` | Ecke, aus der der Schein kommt |
| `popup_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund des Pop-ups |
| `popup_farbe` / `popup_bild` / `popup_abdunkeln` | wie bei der Kachel | `55` (Abdunkeln) | bei `farbe` bzw. `bild` |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe: aktive Knöpfe, Soll-Temperatur, Ladelimit-Strich, Symbol oben links, „Klima an“ |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:auto-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:auto-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

**Kachel**

![Kachel](images/kachel.png)

**Pop-up**

![Pop-up](images/popup.png)

**Detail: Klima**

![Klima](images/d-klima.png)

**Detail: Akku mit Verlauf**

![Akku](images/d-akku.png)

**Detail: Türen entriegeln mit Rückfrage**

![Schloss](images/d-schloss.png)

**Detail: Ladeklappe**

![Ladeklappe](images/d-ladeklappe.png)

**Eigene Farben (Akzent Blau, blaue Blöcke, Infos mit Beschriftung)**

![Kachel Blau](images/kachel-blau.png)

![Pop-up Blau](images/popup-blau.png)

**Handy**

![Handy](images/handy.png)

**Editor: Infos auf der Kachel und Blöcke**

![Editor Kachel](images/editor-kachel.png)

![Editor Blöcke](images/editor-bloecke.png)

*Vorschaubilder mit Beispieldaten im Browser erzeugt, ohne Bild des Autos (eingebaute Zeichnung).*

## Changelog

### 1.7.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.7.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.7.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.7.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.7.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen.

### 1.6.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.6.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.6.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.5.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.4.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.3.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.2.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.2.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.2.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.1.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.1.0
- Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit

### 1.0.0
- Erste Version: Kachel mit Bild des Autos, Akku, Reichweite und wählbaren Infos; Pop-up mit frei anordnenbaren Blöcken (Akku, Reichweite, Auto, Laden, Schlösser/Klappen, Klima, Werte, Schalter, Tasten, Liste, Anzeige); Detail-Pop-ups mit Steuerung, Verlauf und Attributen; „Automatisch suchen“ im Editor; Farboptionen wie bei allen HasOS-Karten
