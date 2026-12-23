# Wetter Pop-up Karte (`custom:wetter-popup-karte`)

**Version:** 1.1.0

Eine Wetterkarte für Home Assistant mit großer Uhr, aktueller Temperatur und animiertem Wettersymbol. Ein Klick öffnet ein Pop-up mit Stundenverlauf, Regen, den nächsten Tagen und Detailwerten. Fast jeder Wert ist anklickbar und öffnet einen Verlaufsgraphen oder eine Detailansicht.

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Wetter-Pop-up-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:wetter-popup-karte
entity: weather.forecast_home
name: Zuhause
```

## Funktionen

**Kachel**
- Große Uhrzeit (24 h oder 12 h, optional mit Sekunden) und Datum
- Aktuelle Temperatur mit animiertem Wettersymbol (Sonne, Mond, Wolken, Regen, Schnee, Gewitter, Nebel, Wind)
- Dunkler Hintergrund mit weichem Schein oben rechts wie alle HasOS-Karten, bei `dynamisch` mit Effekten wie Regentropfen, Schneeflocken, Sonnenschein oder Sternen
- **Farben einstellbar** (Editor → Farben): eigene Kachel-Farbe, Farbe und Stärke des Verlaufs, Block-Farbe mit Deckkraft und Akzentfarbe im Pop-up
- Infozeile mit Höchst- und Tiefstwert, Regenwahrscheinlichkeit und Wind
- **Passt sich automatisch an die Kartengröße an:** Schriften und Symbol werden kleiner, dann werden Infozeile, Datum und Wettertext ausgeblendet. Ist die Karte schmal und hoch, werden die Inhalte untereinander angeordnet.

**Pop-up**
- Kopfbereich mit Symbol, Temperatur, gefühlter Temperatur, Höchst- und Tiefstwert und Uhr
- Stündlich: Temperaturkurve mit Farbverlauf, Regenwahrscheinlichkeit oder Regenmenge als Balken, Symbole pro Stunde. Scrollen mit Mausrad oder durch Ziehen.
- Nächste Tage: Temperaturbalken, Regen, Symbol, Markierung der aktuellen Temperatur
- Details: gefühlte Temperatur, Luftfeuchte, Wind mit Kompass, Böen, Luftdruck, UV-Index, Sichtweite, Taupunkt, Bewölkung, Regenmenge heute, Sonnenbogen mit Auf- und Untergang
- Am Handy öffnet sich das Pop-up als Sheet von unten

**Alles anklickbar**

| Element | Aktion |
|---|---|
| Kachel: Temperatur | Verlaufsgraph Temperatur |
| Kachel: Höchst/Tiefst-Chip, Regen-Chip | Detailansicht heute |
| Kachel: Wind-Chip | Verlaufsgraph Wind |
| Kachel: restliche Fläche | Pop-up öffnen |
| Pop-up: Temperatur, „Gefühlt“ | Verlaufsgraph |
| Pop-up: Symbol, Höchst/Tiefst | Detailansicht heute |
| Stunde im Stundenverlauf | Stunden-Detail (mit ‹ › blättern) |
| Tag in „Nächste Tage“ | Tagesansicht mit Stundenverlauf (mit ‹ › blättern) |
| Detail-Kacheln | Verlaufsgraph (24 Std. / 48 Std. / 7 Tage, Min/Max/Ø, Wert beim Darüberfahren) |
| Sonne | Infofenster von Home Assistant |

Die Verlaufsgraphen nutzen den Recorder von Home Assistant. Sind eigene Sensoren eingetragen, zeigt die Karte deren Werte und Verlauf, sonst die Attribute der Wetter-Entität.

Alle Einstellungen sind im visuellen Editor verfügbar.

## Installation

1. **Datei kopieren:** Lege `wetter-popup-karte.js` in den Ordner `/config/www/` deiner Home-Assistant-Installation (z. B. über den File Editor, Samba oder Studio Code Server). Gibt es den Ordner `www` noch nicht, lege ihn an und starte Home Assistant einmal neu.
2. **Ressource einbinden:** Öffne **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**.
   - URL: `/local/wetter-popup-karte.js?v=1.9.3`
   - Ressourcentyp: **JavaScript-Modul**
3. **Browser-Cache leeren:** Lade die Seite mit **Strg+F5** neu (Mac: Cmd+Shift+R). In der Companion-App: Einstellungen → Companion App → Fehlerbehebung → Frontend-Cache zurücksetzen.
4. **Karte hinzufügen:** Dashboard bearbeiten → Karte hinzufügen → „Wetter Pop-up Karte“ suchen.

**Update:** Datei in `/config/www/` ersetzen und in der Ressource die Versionsnummer erhöhen (z. B. `?v=1.1.0` → `?v=1.2.0`), dann den Browser-Cache leeren.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:wetter-popup-karte
entity: weather.forecast_home
name: Zuhause
temperatur_sensor: sensor.aussen_temperatur
luftfeuchte_sensor: sensor.aussen_luftfeuchte
wind_sensor: sensor.wind_geschwindigkeit
luftdruck_sensor: sensor.luftdruck
sonnen_entitaet: sun.sun
zeitformat: "24"
sekunden: false
datum_anzeigen: true
kachel_layout: standard
kachel_infos: true
partikel: true
animationen: true
auto_anpassen: true
kachel_hoehe: 180
uhr_groesse: 64
icon_groesse: 84
nachkommastellen: 0
popup_breite: 880
popup_bereiche:
  - kopf
  - stunden
  - tage
  - details
stunden: 24
stunden_regen: auto
tage: 7
details:
  - gefuehlt
  - luftfeuchte
  - wind
  - luftdruck
  - uv
  - sichtweite
  - taupunkt
  - sonne
```

Minimal reicht:

```yaml
type: custom:wetter-popup-karte
entity: weather.forecast_home
```

## Optionen

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `entity` | string | – (Pflicht) | Wetter-Entität (`weather.*`) |
| `name` | string | Name der Entität | Ort/Name im Pop-up und als Chip auf der Kachel |
| `temperatur_sensor` | string | – | Eigener Temperatursensor statt Wert der Wetter-Entität (Anzeige und Verlauf) |
| `luftfeuchte_sensor` | string | – | Eigener Luftfeuchte-Sensor |
| `wind_sensor` | string | – | Eigener Wind-Sensor |
| `luftdruck_sensor` | string | – | Eigener Luftdruck-Sensor |
| `sonnen_entitaet` | string | `sun.sun` | Sonnen-Entität für Tag/Nacht und Sonnenbogen |
| `zeitformat` | `"24"` / `"12"` | `"24"` | 24-Stunden- oder 12-Stunden-Anzeige (AM/PM) |
| `sekunden` | boolean | `false` | Sekunden auf der Kachel anzeigen |
| `datum_anzeigen` | boolean | `true` | Datum unter der Uhr anzeigen |
| `kachel_layout` | `standard` / `zentriert` | `standard` | Uhr links und Wetter rechts, oder alles zentriert untereinander |
| `kachel_infos` | boolean | `true` | Infozeile mit Höchst/Tiefst, Regen und Wind |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `partikel` | boolean | `true` | Wettereffekte im Hintergrund (nur bei `dynamisch`) |
| `animationen` | boolean | `true` | Animierte Wettersymbole |
| `auto_anpassen` | boolean | `true` | Inhalte automatisch an die Kartengröße anpassen |
| `kachel_hoehe` | number (px) | `180` | Mindesthöhe der Kachel (bei kleinerem Rasterplatz passt sie sich an) |
| `uhr_groesse` | number (px) | `64` | Maximale Schriftgröße der Uhr |
| `icon_groesse` | number (px) | `84` | Maximale Größe des Wettersymbols |
| `nachkommastellen` | number | `0` | Nachkommastellen der aktuellen Temperatur (0 oder 1) |
| `popup_breite` | number (px) | `880` | Breite des Pop-ups am PC |
| `popup_bereiche` | Liste | `[kopf, stunden, tage, details]` | Welche Bereiche im Pop-up erscheinen, in dieser Reihenfolge |
| `stunden` | number | `24` | Anzahl Stunden im Stundenverlauf |
| `stunden_regen` | `auto` / `wahrscheinlichkeit` / `menge` | `auto` | Regenanzeige pro Stunde (auto: Wahrscheinlichkeit, wenn vorhanden, sonst Menge) |
| `tage` | number | `7` | Anzahl Tage in „Nächste Tage“ |
| `details` | Liste | `[gefuehlt, luftfeuchte, wind, luftdruck, uv, sichtweite, taupunkt, sonne]` | Detail-Kacheln und Reihenfolge. Möglich: `gefuehlt`, `luftfeuchte`, `wind`, `boeen`, `luftdruck`, `uv`, `sichtweite`, `taupunkt`, `bewoelkung`, `niederschlag`, `sonne` |

**Hinweis zum Regen:** Die Regenwahrscheinlichkeit pro Stunde liefern nur manche Integrationen (z. B. DWD, OpenWeatherMap). Met.no (Standard in Home Assistant) liefert nur die Regenmenge. Dann zeigt die Karte automatisch Millimeter an.

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`. Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim Speichern im Editor umgestellt.

```yaml
kachel_hintergrund: standard   # standard | transparent | farbe | bild
kachel_farbe: "#1c1c1e"        # nur bei farbe
kachel_bild: /local/bild.jpg   # nur bei bild
kachel_abdunkeln: 40
verlauf: true
verlauf_modus: standard        # standard | eigene
verlauf_farbe: "#f1ede4"       # nur bei eigene
verlauf_staerke: 30            # 30 = wie alle HasOS-Karten
verlauf_position: oben_rechts
popup_hintergrund: standard    # standard | farbe | bild | wetter
block_hintergrund: standard    # standard | farbe
block_farbe: "#2c2c2e"
block_deckkraft: 100
akzent: standard               # standard | farbe
akzent_farbe: "#f1ede4"
```

| Name | Werte | Standard | Beschreibung |
|---|---|---|---|
| `kachel_hintergrund` | `standard` / `transparent` / `farbe` / `bild` | `standard` | Hintergrund der Kachel. `standard` = dunkel mit weichem Schein |
| `kachel_farbe` | Farbe | – | bei `farbe`, bei hellen Farben wird die Schrift dunkel |
| `kachel_bild` | URL | – | bei `bild`, z. B. `/local/bild.jpg` (Datei in `/config/www/`) |
| `kachel_abdunkeln` | 0–95 % | `40` | Abdunkeln des Kachel-Bildes |
| `verlauf` | ja/nein | `true` | Schein auf der Kachel anzeigen |
| `verlauf_modus` | `standard` (Akzentfarbe) / `eigene` | `standard` | Farbe des Scheins |
| `verlauf_farbe` | Farbe | – | bei `eigene` |
| `verlauf_staerke` | 0–100 % | `30` | Stärke, 30 = wie alle HasOS-Karten |
| `verlauf_position` | `oben_rechts` / `oben_links` / `oben` / `mitte` / `unten` / `unten_rechts` / `unten_links` | `oben_rechts` | Ecke, aus der der Schein kommt |
| `popup_hintergrund` | `standard` / `farbe` / `bild` / `wetter` (Wetterfarbe, Standard bei dieser Karte) | `wetter` | Hintergrund des Pop-ups |
| `popup_farbe` / `popup_bild` / `popup_abdunkeln` | wie bei der Kachel | `55` (Abdunkeln) | bei `farbe` bzw. `bild` |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Kästen im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Weiß bzw. Theme) | Akzentfarbe, färbt aktiven Zeitraum-Knöpfe im Verlauf |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:wetter-popup-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:wetter-popup-karte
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

**Farboptionen** (Standard, eigene Farbe dunkel/hell, eigene Verlaufsfarbe, ohne Verlauf; im Browser mit Testdaten)

![Farboptionen](images/vorschau-farben.png)

## Changelog

### 1.10.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.10.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.10.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.10.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.10.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Stundenleiste auf der Kachel (wenn genug Platz ist).

### 1.9.3
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.9.2
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.9.1
- Design IOS: Wetter-Pop-up wieder im dunklen Glas wie die anderen Karten (bunter Hintergrund aus 1.9.0 zurückgenommen).

### 1.9.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.8.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.7.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.6.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.5.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.5.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.5.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.4.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`. Die alte Option `hintergrund` (dynamisch/karte/farbe/transparent) funktioniert weiter; die Wetterfarbe im Pop-up ist jetzt `popup_hintergrund: wetter`

### 1.3.0
- Neuer Editor-Abschnitt **Farben**: eigene Kachel-Farbe (`hintergrund: farbe`), Verlaufsfarbe und -stärke (`gradient`, `gradient_color`, `gradient_strength`), Block-Farbe mit Deckkraft und Akzentfarbe im Pop-up, wie bei den anderen HasOS-Karten

### 1.2.1
- Kachel hat jetzt auch bei `hintergrund: dynamisch` genau denselben cremefarbenen Schein oben rechts wie Kalender- und Drucker-Karte (vorher kaum sichtbar in Wetterfarbe)
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.2.0
- Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts. Bei `hintergrund: dynamisch` hat der Schein die Farbe des Wetters, bei `karte` dieselbe Farbe wie die anderen Karten. Das Pop-up bleibt unverändert

### 1.1.0
- Alles anklickbar: Temperatur, Chips, Detail-Kacheln, Stunden und Tage öffnen Verlaufsgraphen bzw. Detailansichten
- Verlaufs-Pop-up mit 24 Std. / 48 Std. / 7 Tage, Min/Max/Durchschnitt und Wertanzeige beim Darüberfahren
- Stunden- und Tagesansicht mit Blättern (‹ ›) und „Zurück“-Navigation
- Automatische Anpassung der Kachel an die Kartengröße (Verkleinern, Ausblenden, schmales Layout)
- Eigene Sensoren für Luftfeuchte, Wind und Luftdruck
- Neue Optionen: `auto_anpassen`, `verlauf_zeitraum`, `luftfeuchte_sensor`, `wind_sensor`, `luftdruck_sensor`

### 1.0.0
- Erste Version: Kachel mit großer Uhr, Temperatur und animiertem Wettersymbol
- Pop-up mit Kopfbereich, Stundenverlauf (Temperatur und Regen), nächsten Tagen und Details
- Dynamischer Hintergrund mit Wettereffekten
- Visueller Editor mit allen Optionen
