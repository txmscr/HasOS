# Saugroboter-Karte

Eine Home-Assistant-Karte für **Saugroboter** und **Saug-Wisch-Roboter** (z. B. Roborock, Dreame, Ecovacs, Xiaomi/Mi, Eufy, iRobot, Neato). Die Kachel zeigt ein **Bild des Roboters**, den **Status**, den **Akku**, Schnelltasten für **Start/Pause** und **Zur Station** und die Infos, die **du im Editor auswählst**. Ein Tipp öffnet ein großes Pop-up mit frei anordnenbaren Blöcken: Roboter, Steuerung, Akku, Karte, Saugstufe, Wischen, Räume reinigen, Station, Wartung und Statistik. **Alles im Pop-up ist antippbar** und öffnet ein Detail mit Steuerung, Verlauf und Attributen.

Die Karte ist an keinen Hersteller gebunden: Sie nutzt die normale `vacuum`-Entität von Home Assistant, alle weiteren Entitäten ordnest du frei zu. **„Automatisch suchen“** im Editor füllt die Felder aus den Entitäten deines Roboters.

**Aktuelle Version:** 1.7.5

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Saugroboter-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Saugroboter-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:saugroboter-karte
name: Saugroboter
entity: vacuum.saugroboter
roboter_art: saug_wisch
karte: image.saugroboter_karte
kachel_infos: [saugstufe, wasserstufe, raum, flaeche]
bloecke:
  - typ: roboter
    breite: 2
    hoehe: 2
  - typ: karte
    hoehe: 2
  - typ: saugstufe
  - typ: raeume
    breite: 2
    eintraege:
      - name: Wohnzimmer
        icon: mdi:sofa-outline
        bereich: wohnzimmer
      - name: Küche
        icon: mdi:countertop-outline
        bereich: kueche
  - typ: wartung
    breite: 2
    hoehe: 2
    eintraege:
      - entity: sensor.saugroboter_hauptbuerste
        name: Hauptbürste
        max: 300
```

</details>

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Saugroboter Karte“ suchen. Die Karte sucht beim Hinzufügen selbst nach deinem Roboter, seinen Sensoren, Verbrauchsteilen, Tasten der Station und (bei Dreame/Ecovacs) den Räumen. Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-IDs durch deine ersetzen):

```yaml
type: custom:saugroboter-karte
name: Saugroboter
entity: vacuum.saugroboter
roboter_art: saug_wisch
akku: sensor.saugroboter_akku
karte: image.saugroboter_karte
wasserstufe: select.saugroboter_wasserstufe
kachel_infos: [saugstufe, wasserstufe, raum, flaeche]
```

Ohne `bloecke` ist das Pop-up leer. Am einfachsten fügst du die Karte über **+ Karte hinzufügen** ein: Dann ist ein Pop-up wie im Bild unten schon fertig angelegt.

## Installation

Die Karte ist Teil der **HasOS-Integration** (HACS), siehe [Haupt-README](https://github.com/txmscr/HasOS). Nach einem Update: Home Assistant neu starten und **Strg + F5**.

Ohne HACS:

1. [`saugroboter-karte.js`](saugroboter-karte.js) herunterladen und nach **`/config/www/`** kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/saugroboter-karte.js?v=1.7.5`
   - Ressourcentyp: **JavaScript-Modul**
3. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
4. Karte hinzufügen: **+ Karte hinzufügen → „Saugroboter Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `SAUGROBOTER-KARTE v1.1.1`.

### Bild deines Roboters

1. Ein Foto deines Roboters, am besten als **PNG mit transparentem Hintergrund** und schräg von oben, nach `/config/www/` legen, z. B. `/config/www/saugroboter.png`.
2. Im Editor unter **Allgemein → Eigenes Bild** `/local/saugroboter.png` eintragen.

Ohne eigenes Bild zeigt die Karte eine Zeichnung. Unter **Art des Roboters** wählst du „Saugroboter“ oder „Saug- und Wischroboter“ (mit Wischmopps), unter **Farbe der eingebauten Zeichnung** z. B. `#24262b` für einen schwarzen Roboter.

### Räume reinigen

Jeder Raum im Block „Räume reinigen“ braucht **eins** davon:

| Feld | Wann | Was die Karte aufruft |
|---|---|---|
| `bereich` | Neuere Home-Assistant-Versionen, wenn dein Roboter „Bereich reinigen“ kann. Vorher in den Einstellungen der Roboter-Entität die Räume des Roboters den Home-Assistant-Bereichen zuordnen. | `vacuum.clean_area` mit den Bereichs-IDs |
| `segment` | Raum-/Segment-ID des Roboters (Roborock, Dreame, Xiaomi, Ecovacs) | je nach Integration (siehe unten) |
| `entity` | Eigenes Skript, eigene Szene oder Taste | `script.turn_on` / `button.press` |

Für `segment` erkennt die Karte die Integration selbst, du kannst sie aber mit `methode` am Block festlegen:

| `methode` | Aufruf |
|---|---|
| `roborock` | `vacuum.send_command` mit `app_segment_clean` und `[{segments: [...], repeat: n}]` |
| `dreame_vacuum` | `dreame_vacuum.vacuum_clean_segment` mit `segments` und `repeats` |
| `xiaomi_miio` | `xiaomi_miio.vacuum_clean_segment` mit `segments` |
| `ecovacs` | `vacuum.send_command` mit `spot_area` und `rooms` / `cleanings` |
| `standard` | `vacuum.send_command` mit `app_segment_clean` und der Liste der IDs |

Bei Dreame und Ecovacs füllt **Automatisch füllen** die Räume aus dem Attribut `rooms` des Roboters. Bei Roborock findest du die Segment-IDs z. B. mit der Aktion `roborock.get_maps`.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Saugroboter-Karte: Einstellungen">

</details>

## Funktionen

- **Kachel**
  - Bild des Roboters: eigenes Bild (am besten PNG mit transparentem Hintergrund), Bild einer Entität oder eine eingebaute Zeichnung in deiner Farbe; beim Saug-Wisch-Roboter mit Wischmopps; beim Reinigen dreht sich die Seitenbürste
  - Status mit farbigem Punkt (Reinigt grün, Fährt zur Station blau, Pausiert orange, Fehler rot), dazu genauer Status (z. B. „Wird geladen“) und beim Reinigen der aktuelle Raum
  - Akku groß mit Balken, beim Laden grün mit Glanz
  - Schnelltasten **Start/Pause** und **Zur Station** (abschaltbar)
  - **Frei wählbare Infos** als Chips: Saugstufe, Reinigungsmodus, Wischmodus, Wasserstufe, Raum, Fläche, Dauer, letzte Reinigung, Akku, Status, Station, Trocknen, Gesamtwerte und beliebige eigene Entitäten; optional mit Beschriftung
  - Fehler erscheinen als roter Chip
- **Pop-up** (wie bei der Drucker- und Auto-Karte)
  - Blöcke frei anordnen (im Editor ziehen oder mit Pfeilen), Größe je Block 1–4 Spalten × 1–3 Reihen, Lücken füllen sich automatisch
  - **Roboter** mit Bild, Status und Schnelltasten, **Steuerung** (Start/Weiter, Pause, Stopp, Zur Station, Spot, Orten – je nachdem, was dein Roboter kann)
  - **Akku** als Halbkreis, **Karte** (image- oder camera-Entität der Integration)
  - **Saugstufe** mit allen Stufen des Roboters (oder einer select-Entität)
  - **Wischen**: Reinigungsmodus (Saugen/Wischen/beides), Wischmodus/Route und Wasserstufe als Knöpfe
  - **Räume reinigen**: Räume antippen, Anzahl Durchgänge (1×–3×) wählen, „Räume reinigen“
  - **Station**: Status, Trocknen-Restzeit und Tasten wie Absaugen, Mopp waschen, Trocknen
  - **Wartung**: Verbrauchsteile (Haupt-/Seitenbürste, Filter, Sensoren, Wischtuch …) mit Restzeit, Balken in Ampelfarben und Zurücksetzen-Knopf (mit Rückfrage)
  - **Statistik**: Fläche, Dauer, letzte Reinigung, Fläche und Dauer gesamt, Anzahl Reinigungen
  - **Große Werte**, **Schalter**, **Tasten** (mit Rückfrage), **Listen** und **Halbkreis-Anzeige** für alles andere
  - Fehler-Hinweis oben im Pop-up
- **Detail-Pop-ups** für jedes Element: Roboter mit allen Werten und Steuerung, Karte groß, Auswahlen, Schalter, Tasten, Verlauf als Graph (Zahlen) oder Zeitleiste (Zustände) für 6 h, 1, 3 oder 7 Tage, Attribute, „In Home Assistant öffnen“
- **Farben** wie bei allen HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzentfarbe); Farbverlauf optional in der Farbe des Status
- **Visueller Editor** mit Entitätsauswahl, „Automatisch suchen“, Kachel-Infos per Haken und Block-Verwaltung; Wartung, Station und Räume mit „Automatisch füllen“
- Handy: Pop-up kommt von unten, Blöcke untereinander

## Optionen

### Allgemein

| Option | Standard | Beschreibung |
|---|---|---|
| `entity` | – | **Pflicht.** Die `vacuum`-Entität des Roboters |
| `name` | `Saugroboter` | Name auf Kachel und Pop-up |
| `icon` | `mdi:robot-vacuum` | Icon neben dem Namen |
| `roboter_art` | `saug` | `saug` oder `saug_wisch` – Zeichnung mit oder ohne Wischmopps |
| `roboter_farbe` | `#eceef2` | Farbe der eingebauten Zeichnung |
| `bild` | – | Eigenes Bild (URL, z. B. `/local/saugroboter.png`) |
| `bild_entity` | – | Bild einer Entität (`image`, `camera` oder mit `entity_picture`) |
| `popup_breite` | `1300` | Breite des Pop-ups in Pixeln |
| `stopp_rueckfrage` | `false` | Rückfrage vor „Stopp“ |

### Roboter-Entitäten (alle optional)

| Option | Beschreibung |
|---|---|
| `akku` | Akkustand in %. Ohne Angabe nutzt die Karte das Attribut `battery_level` des Roboters |
| `status` | Genauer Status (z. B. „Wird geladen“, „Staubbehälter wird geleert“) |
| `fehler` | Fehler-Sensor. „none“, „ok“, „0“ usw. gelten als kein Fehler |
| `raum` | Aktueller Raum |
| `karte` | Karte als `image`- oder `camera`-Entität |
| `saugstufe` | Saugstufe als `select`. Ohne Angabe die Stufen des Roboters (`fan_speed_list`) |
| `reinigungsmodus`, `wischmodus`, `wasserstufe` | Auswahlen für den Block „Wischen“ |
| `flaeche`, `dauer`, `letzte` | Fläche, Dauer und Zeitpunkt der aktuellen/letzten Reinigung |
| `gesamt_flaeche`, `gesamt_dauer`, `anzahl` | Gesamtwerte |
| `station_status`, `trocknen` | Status der Station und Trocknen (Restzeit-Sensor oder binary_sensor) |

### Kachel

| Option | Standard | Beschreibung |
|---|---|---|
| `kachel_bild_zeigen` | `true` | Bild des Roboters anzeigen |
| `kachel_tasten` | `true` | Schnelltasten Start/Pause und Zur Station |
| `kachel_akku` | `true` | Akku groß mit Balken |
| `kachel_fehler` | `true` | Fehler als roten Chip |
| `kachel_beschriftung` | `false` | Infos mit Beschriftung („Saugstufe Turbo“) |
| `kachel_infos` | `[saugstufe, raum, flaeche, dauer]` | Infos als Chips: `saugstufe`, `reinigungsmodus`, `wischmodus`, `wasserstufe`, `raum`, `flaeche`, `dauer`, `letzte`, `akku`, `status`, `station_status`, `trocknen`, `gesamt_flaeche`, `anzahl` |
| `kachel_extra` | – | Weitere Entitäten als Chips |

### Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| `typ` | Inhalt | Eigene Optionen |
|---|---|---|
| `roboter` | Bild, Status, Schnelltasten | `steuerung: false` blendet die Tasten aus; `eintraege` für weitere Zeilen |
| `steuerung` | Start/Weiter, Pause, Stopp, Zur Station, Spot, Orten | – |
| `akku` | Akku als Halbkreis | `entity` (optional) |
| `karte` | Karte des Roboters | `entity` (optional) |
| `saugstufe` | Alle Saugstufen als Knöpfe | – |
| `wischen` | Reinigungsmodus, Wischmodus, Wasserstufe | `eintraege` für weitere Auswahlen |
| `raeume` | Räume wählen und reinigen | `eintraege` mit `name`, `icon` und `bereich`, `segment` oder `entity`; `methode`; `wiederholen: false` |
| `station` | Status, Trocknen, Tasten und Schalter der Station | `eintraege` mit `entity`, `name`, `icon`, `bestaetigen` |
| `wartung` | Verbrauchsteile | `eintraege` mit `entity`, `name`, `icon`, `reset` (Taste), `max` (Lebensdauer in Stunden, wenn der Sensor keine % liefert) |
| `statistik` | Fläche, Dauer, letzte Reinigung, Gesamtwerte | `felder` (Liste der Schlüssel), `eintraege` |
| `werte`, `schalter`, `tasten`, `liste` | Beliebige Entitäten | `eintraege` |
| `anzeige` | Halbkreis für eine Zahl | `entity`, `min`, `max`, `farbe`, `icon` |
| `einstellungen` | Schalter, Uhrzeiten, Lautstärke, Auswahlen | `eintraege` |
| `diagnose` | Wasser, Mopp, Fehler, Fortschritt | `eintraege` |

### Farben

Wie bei allen HasOS-Karten im Editor unter **Farben** (siehe [Haupt-README](https://github.com/txmscr/HasOS#farben--bei-allen-karten-gleich)): `kachel_hintergrund`, `kachel_farbe`, `kachel_bild`, `kachel_abdunkeln`, `verlauf`, `verlauf_modus` (`standard`, `status`, `eigene`), `verlauf_farbe`, `verlauf_staerke`, `verlauf_position`, `popup_hintergrund`, `popup_farbe`, `popup_bild`, `popup_abdunkeln`, `block_hintergrund`, `block_farbe`, `block_deckkraft`, `akzent`, `akzent_farbe`. Die Akzentfarbe (Standard Creme) färbt die Start-Taste, die gewählte Saugstufe, gewählte Räume und aktive Knöpfe.

## YAML-Beispiel (alle Optionen)

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:saugroboter-karte
name: Saugroboter
icon: mdi:robot-vacuum
roboter_art: saug_wisch          # saug oder saug_wisch (nur für die Zeichnung)
roboter_farbe: "#eceef2"
bild: /local/saugroboter.png
# bild_entity: image.saugroboter_bild
popup_breite: 1300
stopp_rueckfrage: false

# Roboter
entity: vacuum.saugroboter
akku: sensor.saugroboter_akku
status: sensor.saugroboter_status
fehler: sensor.saugroboter_fehler
raum: sensor.saugroboter_aktueller_raum
karte: image.saugroboter_karte
saugstufe: select.saugroboter_saugstufe        # nur nötig, wenn der Roboter keine Stufen meldet
reinigungsmodus: select.saugroboter_reinigungsmodus
wischmodus: select.saugroboter_wischmodus
wasserstufe: select.saugroboter_wasserstufe
flaeche: sensor.saugroboter_reinigungsflaeche
dauer: sensor.saugroboter_reinigungsdauer
letzte: sensor.saugroboter_letzte_reinigung
gesamt_flaeche: sensor.saugroboter_flaeche_gesamt
gesamt_dauer: sensor.saugroboter_dauer_gesamt
anzahl: sensor.saugroboter_anzahl_reinigungen
station_status: sensor.saugroboter_station_status
trocknen: sensor.saugroboter_trocknen_restzeit

# Kachel
kachel_bild_zeigen: true
kachel_tasten: true
kachel_akku: true
kachel_fehler: true
kachel_beschriftung: false
kachel_infos: [saugstufe, wasserstufe, raum, flaeche, dauer]
kachel_extra:
  - sensor.saugroboter_wlan_signal

# Pop-up
bloecke:
  - typ: roboter
    breite: 2
    hoehe: 2
  - typ: akku
    titel: Akku
  - typ: karte
    titel: Karte
    hoehe: 2
  - typ: saugstufe
    titel: Saugstufe
  - typ: wischen
    titel: Wischen
    breite: 2
  - typ: raeume
    titel: Räume
    breite: 2
    # methode: roborock
    eintraege:
      - name: Wohnzimmer
        icon: mdi:sofa-outline
        bereich: wohnzimmer
      - name: Küche
        icon: mdi:countertop-outline
        segment: 17
      - name: Flur
        icon: mdi:door
        entity: script.flur_saugen
  - typ: station
    titel: Station
    breite: 2
    eintraege:
      - entity: button.saugroboter_absaugen
        name: Absaugen
        icon: mdi:delete-empty
      - entity: button.saugroboter_mopp_waschen
        name: Mopp waschen
        icon: mdi:water-sync
      - entity: switch.saugroboter_trocknen
        name: Trocknen
        icon: mdi:weather-windy
  - typ: wartung
    titel: Wartung
    breite: 2
    hoehe: 2
    eintraege:
      - entity: sensor.saugroboter_hauptbuerste
        name: Hauptbürste
        icon: mdi:brush
        reset: button.saugroboter_hauptbuerste_zuruecksetzen
        max: 300
      - entity: sensor.saugroboter_filter
        name: Filter
        icon: mdi:air-filter
        max: 150
  - typ: statistik
    titel: Statistik
    breite: 2
```

</details>

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

### 1.8.1
- Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.

### 1.8.0
- Entitäten werden jetzt auch bei deutschen IDs gefunden (über den festen Schlüssel der Integration).
- Bei Roborock zählt die Station als eigenes Gerät mit: Moppwäsche, Staubentleerung, Fehler beheben, Stationsbürste, Schmutzfänger.
- Neue Pop-up-Blöcke „Einstellungen“ (Nicht stören mit Uhrzeiten, Lautstärke, Kindersicherung, Kontrollleuchte, Entleerungsmodus, Kartenwahl) und „Diagnose“ (Mopp, Wasserkasten, Tanks, Fehler …). Deaktivierte oder fehlende Entitäten tauchen nicht auf.
- Bestehende Karten bleiben, wie sie sind. Im Editor „Block hinzufügen“ wählen, die Einträge füllen sich selbst.

### 1.7.5
- Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.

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

| Version | Änderung |
|---|---|
| 1.2.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.2.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.2.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.1.1 | Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe) |
| 1.1.0 | Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit |
| 1.0.0 | Erste Version: Kachel mit Bild, Status, Akku, Schnelltasten und wählbaren Infos; Pop-up mit Roboter, Steuerung, Akku, Karte, Saugstufe, Wischen, Räumen, Station, Wartung und Statistik; Detail-Pop-ups mit Verlauf; „Automatisch suchen“ |

</details>
