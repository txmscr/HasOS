# Drucker-Karte (`custom:drucker-karte`)

Eine eigene Home-Assistant-Karte für 3D-Drucker, gebaut für den **Bambu Lab H2D** mit der Integration [ha-bambulab](https://github.com/greghesp/ha-bambulab). Sie funktioniert aber mit jedem Drucker, dessen Werte als Entitäten in Home Assistant vorliegen.
Die Kachel zeigt den laufenden Druck. Ein Klick darauf öffnet ein breites Pop-up mit Kamera, AMS-Einheiten, Temperaturen, Lüftern und mehr. Jedes Element darin öffnet wiederum ein eigenes Detail-Pop-up mit Verlauf.

**Aktuelle Version:** 1.14.4

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Drucker-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:drucker-karte
name: 3D-Drucker
icon: mdi:printer-3d
fortschritt: sensor.drucker_druckfortschritt
restzeit: sensor.drucker_verbleibende_zeit
status: sensor.drucker_druckstatus
titelbild: image.drucker_titelbild
bloecke:
  - typ: fortschritt
    titel: Aktueller Druck
    breite: 2
    hoehe: 1
  - typ: kamera
    titel: Live-Kamera
    breite: 2
    hoehe: 2
    entity: camera.drucker_kamera
    modus: live
```

## Funktionen

- **Kachel**
  - Titelbild des aktuellen Drucks im Hintergrund, rechts scharf und dahinter weich gezeichnet
  - Fortschrittsbalken mit Glanz-Animation, Prozent und verbleibende Zeit
  - Status mit Punkt (Druckt, Pausiert, Fertig, Fehler …) und aktueller Arbeitsschritt
  - Schicht x / y und Uhrzeit, wann der Druck fertig ist
  - Hintergrund wählbar: Titelbild, eigene Farbe oder eigenes Bild
- **Pop-up** (breit, 4 Spalten, auf dem Handy einspaltig)
  - Frei anordnenbare **Blöcke** mit einstellbarer Breite (1–4 Spalten) und Höhe (1–3 Reihen)
  - **Fortschritt:** Titelbild, Datei, Status, Prozent, Restzeit, Schicht, Fertig-Uhrzeit
  - **Live-Kamera:** derselbe Player wie im Kamera-Dialog von Home Assistant; der Stream läuft bei Wertänderungen weiter
  - **AMS** (z. B. 2× AMS 2 Pro, 2× AMS HT): Spulen mit Farbe, Restmenge als Ring, Typ und Name, aktiver Slot hervorgehoben, Luftfeuchte und Temperatur; AMS-Name und Slot-Namen frei wählbar
  - **Temperaturen:** Ist- und Sollwert, Solltemperatur mit −/+ einstellbar
  - **Lüfter / Regler:** Schieberegler, Lüftersymbol dreht sich je nach Drehzahl
  - **Beleuchtung / Schalter** und **Sonstiges** (Kippschalter oder reine Anzeige, z. B. Düsengröße)
  - **Druckgeschwindigkeit** (Leise, Standard, Sport, Turbo)
  - **Sensoren** und **Steuerungstasten** (z. B. Pause/Stopp, optional mit Rückfrage)
  - Hintergrund wählbar: Standard, Farbe oder Bild mit Abdunkeln
  - **Farben für alle Blöcke auf einmal:** eine Block-Farbe (mit Deckkraft) und eine Akzentfarbe, bei hellen Farben wird die Schrift automatisch dunkel
- **Detail-Pop-ups** (jedes Element ist anklickbar)
  - Temperatur: runde Anzeige mit Soll-Markierung, Regler, Schnellwahl-Knöpfe, Verlauf
  - Lüfter: großes Lüftersymbol, Regler, Schnellwahl 0–100 %, Verlauf
  - AMS: alle Slots groß, Verlauf von Luftfeuchte und Temperatur
  - Spule: Restmenge, Farbcode, alle Filamentdaten, Filamentwechsel
  - Schalter: großer Ein/Aus-Knopf, „an seit …“, Schaltverlauf
  - Sensoren: großer Wert, Verlauf, Zusatzinfos
  - Kamera groß mit Player-Steuerung und Vollbild
  - Verlauf mit Min / Ø / Max, Zeitraum 1 h / 6 h / 1 Tag / 3 Tage
  - „In Home Assistant öffnen“ für den normalen Entitätsdialog
- **Visueller Editor:** Entitätsauswahl, Blöcke und Einträge hinzufügen, kopieren, entfernen und sortieren, Farbwähler für den Hintergrund

## Installation

1. Lade [`drucker-karte.js`](drucker-karte.js) herunter.
2. Kopiere die Datei nach **`/config/www/`** (z. B. mit dem File-Editor- oder Samba-Add-on). Im Dashboard ist sie dann unter `/local/drucker-karte.js` erreichbar.
3. Binde die Ressource ein:
   **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**
   - URL: `/local/drucker-karte.js?v=1.13.2`
   - Ressourcentyp: **JavaScript-Modul**
4. Leere den Browser-Cache:
   - am PC: **Strg + F5** (Mac: Cmd + Shift + R)
   - in der Companion-App: Einstellungen → Companion App → Fehlerbehebung → **Frontend-Cache zurücksetzen**, dann App neu starten
5. Füge die Karte im Dashboard hinzu: **Karte hinzufügen → „Drucker Karte“**. Dabei wird ein kompletter Beispielaufbau vorbelegt. Alternativ geht es per YAML (siehe unten).
6. Wähle im Editor deine Entitäten aus. Nicht gefundene Einträge erscheinen blass.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` in der Ressource erhöhen (z. B. `?v=1.6.1`) und den Cache leeren. Sonst lädt der Browser die alte Version.

Kontrolle: In der Browser-Konsole (F12) erscheint beim Laden `DRUCKER-KARTE v1.8.1`.

> **Kamera bleibt schwarz?** Prüfe zuerst, ob die Kamera im normalen Home-Assistant-Dialog ein Bild zeigt. Beim H2D muss am Druckerdisplay unter Einstellungen → Netzwerk **„LAN-Modus Liveview“** aktiv sein. Im Kamera-Block kannst du außerdem den Modus auf „Standbild“ oder „MJPEG-Stream“ umstellen.

## YAML-Beispiel (alle Optionen)

Die Entitäts-IDs sind Beispiele (ha-bambulab, deutsche Namen). Trag deine eigenen ein, am einfachsten über den Editor.

```yaml
type: custom:drucker-karte
name: H2D
icon: mdi:printer-3d
fortschritt: sensor.h2d_druckfortschritt
restzeit: sensor.h2d_verbleibende_zeit
restzeit_text: sensor.h2d_restzeit_text
status: sensor.h2d_druckstatus
titelbild: image.h2d_titelbild
datei: sensor.h2d_aufgabenname
arbeitsschritt: sensor.h2d_aktueller_arbeitsschritt
schicht: sensor.h2d_aktuelle_schicht
schichten: sensor.h2d_gesamtanzahl_der_schichten
titelbild_fuellen: false
popup_breite: 1300
bloecke:
  - typ: fortschritt
    titel: Aktueller Druck
    breite: 2
    hoehe: 1
  - typ: kamera
    titel: Live-Kamera
    breite: 2
    hoehe: 2
    entity: camera.h2d_kamera
    modus: live                   # live | bild | stream
  - typ: temperatur
    titel: Temperaturen
    breite: 1
    hoehe: 1
    eintraege:
      - entity: sensor.h2d_dusentemperatur_links
        soll: number.h2d_zieltemperatur_duse_links
        name: Düse links
        icon: mdi:printer-3d-nozzle
        schritt: 5
        min: 0
        max: 300
        vorgaben: "220,250,280"
      - entity: sensor.h2d_dusentemperatur_rechts
        soll: number.h2d_zieltemperatur_duse_rechts
        name: Düse rechts
        icon: mdi:printer-3d-nozzle
        schritt: 5
      - entity: sensor.h2d_druckbetttemperatur
        soll: number.h2d_zieltemperatur_druckbett
        name: Druckbett
        icon: mdi:radiator
        schritt: 5
        vorgaben: "55,65,90"
      - entity: sensor.h2d_druckraumtemperatur
        name: Druckraum
        icon: mdi:thermometer
  - typ: luefter
    titel: Lüfter
    breite: 1
    hoehe: 1
    eintraege:
      - entity: fan.h2d_bauteillufter
        name: Bauteil
        icon: mdi:fan
        schritt: 10
      - entity: fan.h2d_hilfslufter
        name: Hilfslüfter
      - entity: fan.h2d_druckraumlufter
        name: Druckraum
  - typ: ams
    titel: AMS 2 Pro rechts
    breite: 2
    hoehe: 1
    feuchte: sensor.h2d_ams_1_luftfeuchtigkeit
    temperatur: sensor.h2d_ams_1_temperatur
    eintraege:
      - entity: sensor.h2d_ams_1_slot_1
        name: Schwarz Ersatzrolle
      - entity: sensor.h2d_ams_1_slot_2
      - entity: sensor.h2d_ams_1_slot_3
      - entity: sensor.h2d_ams_1_slot_4
  - typ: ams
    titel: AMS 2 Pro links
    breite: 2
    hoehe: 1
    feuchte: sensor.h2d_ams_2_luftfeuchtigkeit
    temperatur: sensor.h2d_ams_2_temperatur
    eintraege:
      - entity: sensor.h2d_ams_2_slot_1
      - entity: sensor.h2d_ams_2_slot_2
      - entity: sensor.h2d_ams_2_slot_3
      - entity: sensor.h2d_ams_2_slot_4
  - typ: ams
    titel: AMS HT rechts
    breite: 1
    hoehe: 1
    feuchte: sensor.h2d_ams_ht_1_luftfeuchtigkeit
    temperatur: sensor.h2d_ams_ht_1_temperatur
    eintraege:
      - entity: sensor.h2d_ams_ht_1_slot_1
  - typ: ams
    titel: AMS HT links
    breite: 1
    hoehe: 1
    feuchte: sensor.h2d_ams_ht_2_luftfeuchtigkeit
    temperatur: sensor.h2d_ams_ht_2_temperatur
    eintraege:
      - entity: sensor.h2d_ams_ht_2_slot_1
  - typ: licht
    titel: Beleuchtung
    breite: 1
    hoehe: 1
    eintraege:
      - entity: light.h2d_druckraumbeleuchtung
        name: Druckraum
        icon: mdi:lightbulb
  - typ: sonstiges
    titel: Sonstiges
    breite: 1
    hoehe: 1
    eintraege:
      - entity: light.h2d_druckraumbeleuchtung
        name: Druckraum-LED
        icon: mdi:led-strip-variant
        art: schalter               # auto | schalter | anzeige
      - entity: sensor.h2d_linke_dusengrosse
        name: Düse links
        icon: mdi:printer-3d-nozzle
        art: anzeige
      - entity: sensor.h2d_rechte_dusengrosse
        name: Düse rechts
        icon: mdi:printer-3d-nozzle
        art: anzeige
  - typ: geschwindigkeit
    titel: Geschwindigkeit
    breite: 1
    hoehe: 1
    eintraege:
      - entity: select.h2d_druckgeschwindigkeit
  - typ: sensoren
    titel: Sensoren
    breite: 1
    hoehe: 1
    eintraege:
      - entity: sensor.h2d_druckgewicht
        name: Gewicht
        icon: mdi:weight-gram
  - typ: tasten
    titel: Steuerung
    breite: 1
    hoehe: 1
    eintraege:
      - entity: button.h2d_pause
        name: Pause
        icon: mdi:pause
      - entity: button.h2d_fortsetzen
        name: Fortsetzen
        icon: mdi:play
      - entity: button.h2d_stopp
        name: Stopp
        icon: mdi:stop
        bestaetigen: true
```

Minimal reicht:

```yaml
type: custom:drucker-karte
fortschritt: sensor.h2d_druckfortschritt
restzeit: sensor.h2d_verbleibende_zeit
bloecke:
  - typ: fortschritt
    breite: 2
```

## Optionen

### Karte

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | `3D-Drucker` | Name auf der Kachel und im Pop-up (die Vorlage im Editor setzt `H2D`) |
| `icon` | Symbol | `mdi:printer-3d` | Symbol oben links (in Statusfarbe) |
| `fortschritt` | Entität (`sensor`, %) | – | Druckfortschritt in Prozent |
| `restzeit` | Entität (`sensor`) | – | Verbleibende Zeit in min, h, s oder d; daraus werden die Anzeige „2h 15min“ und die Fertig-Uhrzeit berechnet |
| `restzeit_text` | Entität (`sensor`) | – | Optional: fertig formatierter Text für die Restzeit; hat Vorrang vor `restzeit` |
| `status` | Entität (`sensor`) | – | Druckstatus (`running`, `pause`, `finish`, `idle`, `failed`, `prepare` …). Ohne Angabe wird er aus dem Fortschritt abgeleitet |
| `titelbild` | Entität (`image`, `camera`) | – | Vorschaubild des aktuellen Drucks |
| `datei` | Entität (`sensor`) | – | Datei- bzw. Aufgabenname |
| `arbeitsschritt` | Entität (`sensor`) | – | Aktueller Arbeitsschritt (wird nur während des Drucks angezeigt) |
| `schicht` | Entität (`sensor`) | – | Aktuelle Schicht |
| `schichten` | Entität (`sensor`) | – | Anzahl Schichten gesamt |
| `titelbild_fuellen` | Ja/Nein | `false` | Titelbild auf der Kachel ganz füllen statt rechts eingepasst |
| `popup_breite` | Zahl (px) | `1300` | Maximale Breite des Pop-ups |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `bloecke` | Liste | – | Die Blöcke im Pop-up in ihrer Reihenfolge (siehe unten). Beim Hinzufügen über den Editor wird ein Beispielaufbau vorbelegt |

### Einträge unter `bloecke`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `typ` | `fortschritt` / `kamera` / `ams` / `temperatur` / `luefter` / `licht` / `sonstiges` / `geschwindigkeit` / `sensoren` / `tasten` | – | Art des Blocks, **Pflicht** |
| `titel` | Text | – | Überschrift des Blocks; bei `ams` der AMS-Name |
| `breite` | Zahl (1–4) | `1` | Breite in Spalten |
| `hoehe` | Zahl (1–3) | `1` | Höhe in Reihen |
| `entity` | Entität (`camera`, `image`) | – | Nur `kamera`: die Kamera |
| `modus` | `live` / `bild` / `stream` | `live` | Nur `kamera`: Live-Player, Standbild oder MJPEG-Stream |
| `feuchte` | Entität (`sensor`) | – | Nur `ams`: Luftfeuchtigkeit |
| `temperatur` | Entität (`sensor`) | – | Nur `ams`: Temperatur |
| `eintraege` | Liste | – | Einträge des Blocks (nicht bei `fortschritt` und `kamera`) |

### Einträge unter `eintraege`

| Name | Typ | Standard | Gilt für | Beschreibung |
|---|---|---|---|---|
| `entity` | Entität | – | alle | Haupt-Entität: Ist-Temperatur, Lüfter (`fan`, `number`, `light`, `sensor`), AMS-Slot, Schalter, Sensor, `select`, Taste (`button`, `script` …) |
| `name` | Text | Anzeigename der Entität | alle | Eigener Name; bei `ams` ersetzt er den Filamentnamen |
| `icon` | Symbol | je nach Typ | alle außer `ams`, `geschwindigkeit` | Eigenes Symbol |
| `soll` | Entität (`number`, `input_number`, `climate`) | – | `temperatur` | Solltemperatur; damit erscheinen −/+, Regler und „Aus“ |
| `schritt` | Zahl | `5` (Temperatur), `10` (Lüfter) | `temperatur`, `luefter` | Schrittweite für −/+ und Regler |
| `min` / `max` | Zahl | aus der Entität | `temperatur` | Grenzen der Solltemperatur |
| `vorgaben` | Text (Komma-Liste) | – | `temperatur` | Schnellwahl-Knöpfe im Detail-Pop-up, z. B. `"220,250,280"` |
| `art` | `auto` / `schalter` / `anzeige` | `auto` | `sonstiges` | Kippschalter oder reine Anzeige; `auto` macht Licht/Schalter zum Schalter, alles andere zur Anzeige |
| `bestaetigen` | Ja/Nein | `false` | `tasten` | Rückfrage vor dem Ausführen |

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`. Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim Speichern im Editor umgestellt.

```yaml
kachel_hintergrund: standard   # standard | titelbild (Titelbild des Drucks, Standard bei dieser Karte) | farbe | bild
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
| `kachel_hintergrund` | `standard` / `titelbild` (Titelbild des Drucks, Standard bei dieser Karte) / `farbe` / `bild` | `titelbild` | Hintergrund der Kachel. `standard` = dunkel mit weichem Schein |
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
| `akzent` | `standard` / `farbe` | `standard` (Orange) | Akzentfarbe, färbt Fortschrittsbalken, „Druckt“-Status, aktive Geschwindigkeit, aktiven AMS-Slot und heizende Temperaturen |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:drucker-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:drucker-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

**Kachel**

*Bild folgt.*

**Pop-up**

![Pop-up](images/popup.png)

*Screenshot aus Version 1.3, Drucker offline. Seit Version 1.4 öffnet jedes Element ein Detail-Pop-up.*

**Pop-up während eines Drucks**

![Pop-up während eines Drucks](images/popup-druck.png)

*Screenshot aus Version 1.1.*

**Editor (AMS-Block)**

![Editor](images/editor-ams.png)

**Detail-Pop-ups**

*Bild folgt.*

## Changelog

### 1.14.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.14.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.14.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
- Designs **Signal** und **Silence**: Die Temperaturen stehen nicht mehr auf der Kachel, das Druckbild bleibt frei. Im Pop-up sind sie wie bisher.

### 1.14.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.14.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Warnrahmen bei Fehler oder Pause, Temperaturen auf der Kachel.

### 1.13.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.13.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.13.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.12.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.11.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.10.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.9.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.9.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.9.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.8.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.8.0
- Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit

### 1.7.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`

### 1.6.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.6.0
- Neuer Editor-Abschnitt „Farben für alle Blöcke“: eine Block-Farbe mit Deckkraft gilt für alle Blöcke im Pop-up auf einmal
- Akzentfarbe einstellbar (Fortschrittsbalken, „Druckt“-Status, aktive Geschwindigkeit, aktiver AMS-Slot, heizende Temperaturen), auf Kachel und Pop-up
- Bei hellen Block-Farben wird die Schrift in den Blöcken automatisch dunkel

### 1.5.0
- Hintergrund wählbar: Kachel mit Titelbild, Farbe oder eigenem Bild; Pop-up mit Standard, Farbe oder Bild (mit Abdunkeln)
- Bei hellen Kachelfarben wird die Schrift automatisch dunkel
- Farbwähler und Textfeld für Farben im Editor

### 1.4.0
- Jedes Element öffnet ein eigenes Detail-Pop-up: Temperatur (Rundanzeige, Regler, Schnellwahl), Lüfter, AMS, Spule (Filamentdaten), Schalter, Sensoren, Geschwindigkeit, Kamera groß, Fortschritt
- Verlauf mit Min / Ø / Max und Zeitraum 1 h / 6 h / 1 Tag / 3 Tage, bei Schaltern und Texten als Zeitleiste
- Knopf „In Home Assistant öffnen“
- Neue Option `vorgaben` für Schnellwahl-Temperaturen

### 1.3.0
- Kamera im Modus „Live“ nutzt den Player des Home-Assistant-Kameradialogs (`ha-camera-stream`)
- Anzeige „Verbinde …“, bis das Bild kommt

### 1.2.0
- Kamera wird bei Wertänderungen nicht mehr neu aufgebaut, der Stream läuft durch
- Kamera-Modus wählbar: Live, Standbild, MJPEG-Stream

### 1.1.1
- Textfelder im Editor (AMS-Name, Slot-Name usw.) übernehmen Änderungen sofort beim Tippen und behalten den Fokus

### 1.1.0
- Neuer Block „Sonstiges“ mit Kippschaltern und reinen Anzeigen (z. B. Düsengröße)
- AMS-Name und Slot-Namen im Editor klar beschriftet
- Lüfter-Sensoren zeigen ihre Einheit

### 1.0.0
- Erste Version: Kachel mit Titelbild, Fortschritt, Restzeit und Prozent; Pop-up mit frei anordnenbaren Blöcken (Fortschritt, Kamera, AMS, Temperaturen, Lüfter, Licht, Geschwindigkeit, Sensoren, Tasten); visueller Editor
