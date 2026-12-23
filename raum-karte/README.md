# Raum-Karte

Eigene Home-Assistant-Karte (`custom:raum-karte`) für einen Raum: eine Kachel mit Status auf dem Dashboard und ein Pop-up mit Heizung, Rollos, Licht und Schaltern – alles in einem dunklen, ruhigen Design. Keine weiteren HACS-Karten nötig.

**Aktuelle Version: 1.20.1**

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Raum-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:raum-karte
name: Wohnzimmer
icon: mdi:sofa
climate: climate.wohnzimmer
lights:
  - light.deckenlampe
  - light.stehlampe
switches:
  - switch.steckdose_tv
covers:
  - cover.rollo_wohnzimmer
```

## Funktionen

**Kachel (Dashboard)**
- Raumname, Status („2 von 14 an · 3 Schalter“ bzw. „Alles aus“) und ein Strich pro Lampe (grün = an)
- Oben rechts: Rollo-Position und eingestellte Soll-Temperatur
- Power-Knopf: schaltet alle Lichter aus (oder an, wenn alle aus sind)
- Antippen der Kachel öffnet das Pop-up
- Hintergrund wählbar: Standard (dunkel mit Schein oben rechts wie alle HasOS-Karten), eigene Farbe oder Bild
- Lässt sich beliebig schmal/niedrig ziehen, der Inhalt passt sich an

**Pop-up**
- **Heizung**: Ring mit Ist- und Soll-Temperatur, Status (Heizt/Hält/Aus); Antippen öffnet das Thermostat-Pop-up
- **Rollos**: Kachel neben der Heizung mit Fenster-Grafik; Antippen öffnet das Rollo-Pop-up
- **Licht** (ausklappbar): alle Lampen mit Schalter, Helligkeitsregler und letzter Änderung; Power-Knopf für alle Lichter
- **Schalter** (ausklappbar): alle Schalter mit Status und letzter Änderung
- Es ist immer nur ein Bereich (Licht oder Schalter) gleichzeitig aufgeklappt

**Thermostat-Pop-up**
- Großer Drehregler (ziehen) und −/+ Knöpfe
- **Temperatur-Presets** zwischen Drehregler und Heizprofilen: ein Tipp springt direkt auf die Temperatur (Standard: Eco 18 °C, Komfort 21,5 °C, Warm 23 °C). Anzahl, Namen und Werte frei wählbar, ganz ausblendbar
- HVAC-Modi und Presets (Zeitplan, Heizen, Boost, Eco, …) als Chips
- Verlaufsgraph mit Temperatur-Achse, Uhrzeiten, Soll-Temperatur als gestrichelte Stufenlinie
- Wert + Uhrzeit beim Drüberfahren/Antippen; Detailansicht mit 6 Std. / 24 Std. / 7 Tage

**Rollo-Pop-up**
- Karte „Alle Rollos“ und je eine Karte pro Rollo
- Schnellwahl (Standard 5 / 50 / 75 / 100 %), Auf / Stopp / Zu, Schieberegler

**Lampen-Pop-up** (Lampen-Symbol in der Licht-Liste antippen)
- Großer Helligkeitsregler in der aktuellen Lichtfarbe
- Schnellwahl: Warmweiß, Kaltweiß, Rot, Grün, Blau (rein, 255) und freie Farbauswahl
- Bei RGBWW-Lampen schaltet Warmweiß/Kaltweiß nur die jeweilige Weiß-LED; Farben werden ohne Weißanteil gesendet

**Editor**
- Entitäten für Lichter, Schalter und Rollos auswählen (bei Lichtern und Schaltern sind alle schaltbaren Entitäten erlaubt)
- Reihenfolge per Ziehen (Griff) oder Pfeilen ändern
- Jede Entität umbenennen (leer = Standardname)
- Abschnitt **Temperatur-Presets**: ein-/ausblenden, hinzufügen, entfernen, sortieren, Name und Temperatur ändern (Komma oder Punkt)

## Installation

1. **Datei kopieren:** `raum-karte.js` nach `/config/www/raum-karte.js` kopieren (z. B. mit dem File editor oder Samba).
2. **Ressource einbinden:** *Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen*
   - URL: `/local/raum-karte.js?v=1.19.2`
   - Ressourcentyp: **JavaScript-Modul**
3. **Browser-Cache leeren:** Seite mit **Strg+F5** neu laden. In der Companion-App: *Einstellungen → Companion App → Fehlerbehebung → Frontend-Cache zurücksetzen*.
4. **Karte hinzufügen:** Dashboard bearbeiten → *Karte hinzufügen* → „Raum-Karte“ suchen, oder manuell mit dem YAML unten.

> **Tipp für Updates:** Datei ersetzen und die Versionsnummer in der Ressourcen-URL ändern (z. B. `?v=1.9.2`). So lädt der Browser die neue Datei garantiert. In der Browser-Konsole (F12) steht die geladene Version als `RAUM-KARTE v…`.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:raum-karte
name: Wohnzimmer
icon: mdi:texture-box
climate: climate.wohnzimmer
temperature_sensor: sensor.wohnzimmer_temperatur
lights:
  - light.deckenlampe
  - light.led_streifen_tv
  - light.stehlampe
  - switch.lichterkette
switches:
  - switch.steckdose_1
  - switch.lautsprecher
covers:
  - cover.rollo_links
  - cover.rollo_rechts
names:
  light.led_streifen_tv: LED TV
  switch.lichterkette: Lichterkette
cover_presets: [5, 50, 75, 100]
temp_presets_anzeigen: true
temp_presets:
  - name: Eco
    temp: 18
  - name: Komfort
    temp: 21.5
  - name: Warm
    temp: 23
show_off_mode: false
popup_width: 540px
licht_immer_offen: false      # true = Lichter-Liste im Pop-up immer aufgeklappt
schalter_immer_offen: false   # true = Schalter-Liste im Pop-up immer aufgeklappt
# Farben: siehe Abschnitt „Farben“ weiter unten
```

## Optionen

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `type` | string | – | Immer `custom:raum-karte` |
| `name` | string | `Raum` | Name des Raums (Kachel und Pop-up) |
| `icon` | string | `mdi:texture-box` | Icon oben links auf der Kachel |
| `climate` | entity | – | Thermostat (`climate.*`) für Heizung, Soll-Temperatur und Verlauf |
| `temperature_sensor` | entity | – | Optionaler Temperatursensor; ersetzt die Ist-Temperatur des Thermostats (auch im Verlauf) |
| `lights` | Liste | `[]` | Entitäten im Bereich „Licht“; zählen für „x von y an“, Striche und Power-Knopf. Erlaubt: `light`, `switch`, `input_boolean`, `fan`, `automation`, `script`, `group` |
| `switches` | Liste | `[]` | Entitäten im Bereich „Schalter“ (gleiche Domains wie `lights`) |
| `covers` | Liste | `[]` | Rollos (`cover.*`); zeigt die Rollo-Kachel und das Rollo-Pop-up |
| `names` | Map | – | Eigene Anzeigenamen: `entity_id: Name` |
| `licht_immer_offen` | boolean | `false` | Lichter-Liste im Pop-up immer aufgeklappt anzeigen (kein Aufklapp-Pfeil) |
| `schalter_immer_offen` | boolean | `false` | Schalter-Liste im Pop-up immer aufgeklappt anzeigen (kein Aufklapp-Pfeil) |
| `cover_presets` | Liste (Zahlen) | `[5, 50, 75, 100]` | Schnellwahl-Positionen im Rollo-Pop-up (in %) |
| `temp_presets_anzeigen` | boolean | `true` | Temperatur-Knöpfe im Thermostat-Pop-up anzeigen (`false` = ausgeblendet) |
| `temp_presets` | Liste | Eco 18 / Komfort 21,5 / Warm 23 | Temperatur-Knöpfe: je `name` (optional) und `temp` in °C. Beliebig viele, Reihenfolge wie in der Liste. Werte außerhalb des Thermostat-Bereichs werden begrenzt |
| `show_off_mode` | boolean | `false` | Zeigt den HVAC-Modus „Aus“ als Chip im Thermostat-Pop-up |
| `popup_width` | string | `540px` | Breite des Pop-ups am Desktop |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |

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
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: alle Kästen im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe, färbt aktive Knöpfe im Pop-up (Rollo-Schnellwahl, Zeitraum, Chips) |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:raum-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:raum-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

**Kacheln im Dashboard**

![Kacheln](images/kacheln.png)

**Pop-up mit Heizung, Rollos, Licht und Schaltern**

![Pop-up](images/popup.png)

**Thermostat-Pop-up** (Screenshot einer älteren Version, der Verlauf hat inzwischen Achsen, Uhrzeiten und eine Detailansicht; der Button „Mehr“ ist entfallen)

![Thermostat](images/heizung.png)

**Temperatur-Presets im Thermostat-Pop-up** (aktiver Knopf in Creme)

![Temperatur-Presets](images/temperatur-presets.png)

**Editor-Abschnitt Temperatur-Presets**

![Editor Temperatur-Presets](images/editor-temperatur-presets.png)

**Lampen-Pop-up mit Helligkeit, Schnellwahl und Farbauswahl**

![Lampe](images/lampe.png)

## Changelog

- **1.20.4**: Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.
- **1.20.3**: Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.
- **1.20.2**: Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
| Version | Änderungen |
|---|---|
| 1.20.1 | Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert. |
| 1.20.0 | Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Ist-Temperatur und „Heizt“ auf der Kachel, Warnung bei nicht erreichbaren Lampen/Schaltern. |
| 1.19.2 | Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe. |
| 1.19.1 | Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design. |
| 1.19.0 | Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert. |
| 1.18.0 | Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert. |
| 1.17.0 | Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch. |
| 1.16.0 | Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert. |
| 1.15.1 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.15.0 | Neu: Optionen `licht_immer_offen` und `schalter_immer_offen` (im Editor unter „Breite Pop-up“). Die Lichter- bzw. Schalter-Liste im Pop-up ist dann immer aufgeklappt, ohne Aufklapp-Pfeil. Dazu die Korrekturen von „Pop-up als Karte“: Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.14.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.13.0 | Neu: Temperatur-Presets im Thermostat-Pop-up zwischen Drehregler und Heizprofilen. Ein Tipp setzt die Soll-Temperatur (z. B. 21,5 °C). Im Editor ein-/ausblendbar, Anzahl, Namen und Werte frei (`temp_presets`, `temp_presets_anzeigen`) |
| 1.12.1 | Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe) |
| 1.12.0 | Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit |
| 1.11.0 | Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`, neu: Pop-up-Hintergrund, Blöcke und Akzent. `background_*` funktioniert weiter |
| 1.10.1 | Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten |
| 1.10.0 | Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts (auch bei eigener Farbe), statt des grauen Verlaufs |
| 1.9.1 | Kachel lässt sich beliebig schmal/niedrig ziehen (Mindestgröße 1×1), Inhalt passt sich an die Breite an |
| 1.9.0 | Kachel-Hintergrund wählbar: Standard, Farbe oder Bild (mit Abdunkelung) |
| 1.8.5 | Blauer Rahmen der Kachel entfernt |
| 1.8.4 | Rahmen nur noch bei eingeschalteten Lampen |
| 1.8.3 | Freie Farbauswahl im Lampen-Pop-up wieder ergänzt |
| 1.8.2 | Reine Farben bei RGBW/RGBWW (Kanäle direkt, Weiß-LEDs aus) |
| 1.8.1 | Feste Schnellwahl: Warmweiß, Kaltweiß, Rot, Grün, Blau |
| 1.8.0 | Lampen-Pop-up mit großem Helligkeitsregler und Schnellwahl |
| 1.7.0 | Entitäten im Editor umbenennbar (`names`) |
| 1.6.0 | Verlaufsgraph mit Achsen, Uhrzeiten, Soll-Linie, Wert-Anzeige und Detailansicht (6 Std. / 24 Std. / 7 Tage); Button „Mehr“ entfernt |
| 1.5.0 | Immer nur ein Bereich (Licht/Schalter) gleichzeitig aufgeklappt |
| 1.4.0 | Eigener Editor: Entitäten per Ziehen oder Pfeilen sortierbar |
| 1.3.0 | Lichter/Schalter: alle schaltbaren Entitäten wählbar; „Anpassen“-Button und Rollo-Symbol auf der Kachel entfernt |
| 1.2.0 | „Musik & TV“ entfernt, Licht-Kachel als Zeile |
| 1.1.0 | Rollos als Kachel neben der Heizung mit eigenem Rollo-Pop-up |
| 1.0.0 | Erste Version: Kachel, Pop-up mit Heizung, Licht, Schaltern und Rollos, Thermostat-Pop-up |
