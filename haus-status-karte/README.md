# Haus-Status-Karte (`custom:haus-status-karte`)

Eine Home-Assistant-Karte, die auf einen Blick zeigt, **was im Haus gerade an oder offen ist**: Fenster, Türen, Rollläden, Lichter, Heizungen, Geräte, Schlösser und Melder. Die Kachel zeigt Zähler je Art (antippbar), die eingeschalteten Dinge als Chips und einen **„Gute Nacht“-Knopf**. Ein Tipp öffnet ein Pop-up, das nach Räumen sortiert **nur das zeigt, was an oder offen ist** – alles Ausgeschaltete ist ausgeblendet. Mit „Alles anzeigen“ siehst du auf Wunsch alle Geräte. **Alles ist antippbar**: schalten direkt in der Zeile, Details (Helligkeit, Farbe, Position, Solltemperatur, Verlauf) im Detail-Pop-up.

Die Räume kommen aus den **Bereichen** von Home Assistant: „Räume automatisch anlegen“ im Editor legt für jeden Bereich einen Raum-Block mit seinen Lichtern, Schaltern, Rollläden, Kontakten und Heizungen an.

**Aktuelle Version:** 1.8.4

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Haus-Status Karte“ suchen. Die Karte legt beim Hinzufügen die Räume aus deinen Bereichen selbst an. Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-IDs durch deine ersetzen):

```yaml
type: custom:haus-status-karte
name: Haus-Status
popup_ansicht: aktiv          # nur was an/offen ist; „alle“ zeigt alles
gute_nacht_aus: [licht]
gute_nacht_knopf: Gute Nacht
gute_nacht_position: auto
bloecke:
  - typ: raum
    titel: Wohnzimmer
    icon: mdi:sofa-outline
    eintraege:
      - entity: cover.wohnzimmer_rollladen
      - entity: light.wohnzimmer_decke
      - entity: climate.wohnzimmer
  - typ: raum
    titel: Schlafzimmer
    icon: mdi:bed-outline
    eintraege:
      - entity: binary_sensor.fenster_schlafzimmer
        art: fenster
      - entity: light.schlafzimmer_bett
  - typ: aktionen
    breite: 4
```

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:haus-status-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:haus-status-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

| Kachel | Pop-up (nur was an oder offen ist) |
|:---:|:---:|
| <img src="images/kachel.png" width="340"> | <img src="images/popup.png" width="560"> |

| Verschiedene Größen |
|:---:|
| <img src="images/groessen.png" width="720"> |

| Gute-Nacht-Knopf: unten, bei wenig Platz rechts neben den Zählern, eigener Text |
|:---:|
| <img src="images/gute-nacht.png" width="720"> |

| Detail Heizung | Handy | Editor |
|:---:|:---:|:---:|
| <img src="images/detail.png" width="320"> | <img src="images/handy.png" width="220"> | <img src="images/editor.png" width="280"> |

## Funktionen

- **Kachel**
  - **Frei in der Größe ziehbar**: kleiner gezogen blendet sie Unwichtiges aus (z. B. Chips, Zusatzzeilen) und verkleinert den Rest, größer gezogen wächst alles mit
  - Zähler je Art, z. B. „1 Fenster“, „3/4 Rollläden“, „3 Lichter“; offene Fenster/Türen/Rollläden in Orange; ein Tipp öffnet das Pop-up gefiltert auf diese Art
  - Eingeschaltetes und Offenes als Chips (bei gleichen Namen mit Raum, z. B. „Rollladen Straße · Wohnzimmer“), Rest als „+9“
  - **Gute Nacht**: schaltet Lichter (und auf Wunsch Geräte) aus und schließt die Rollläden, mit Rückfrage; oder startet dein eigenes Skript bzw. deine Szene
- **Pop-up**
  - Umschalter **„Nur an / offen“** und **„Alles anzeigen“**, dazu Filter nach Art (Fenster, Lichter …) mit Anzahl
  - Räume als Blöcke, frei anordnen (im Editor ziehen oder mit Pfeilen); Räume ohne aktive Geräte werden zu einer Zeile „Alles aus und zu“ zusammengefasst
  - Jede Zeile mit Schalter, Rollläden mit Auf/Stopp/Zu, Heizung mit Ist- und Solltemperatur
  - **Aktionen**: Alle Lichter aus, Alle Rollläden zu/auf, Alle Geräte aus, Gute Nacht und eigene Skripte/Szenen
  - **Werte, Liste, Schalter, Tasten**: beliebige eigene Entitäten
- **Detail-Pop-up** je Gerät: Licht mit Helligkeit und Farben, Rollladen mit Position, Heizung mit Solltemperatur und Modus, Ventilator mit Stufe, Verlauf 6 h bis 7 Tage, Attribute

## Installation

Die Karte ist Teil der **HasOS-Integration** (HACS), siehe [Haupt-README](https://github.com/txmscr/HasOS). Nach einem Update: Home Assistant neu starten und **Strg + F5**.

Ohne HACS:

1. [`haus-status-karte.js`](haus-status-karte.js) herunterladen und nach **`/config/www/`** kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/haus-status-karte.js?v=1.7.2`
   - Ressourcentyp: **JavaScript-Modul**
3. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
4. Karte hinzufügen: **+ Karte hinzufügen → „Haus-Status Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `HAUS-STATUS-KARTE v1.1.0`.

### Was zählt als „an“ oder „offen“?

| Art | Erkennt die Karte an | Gilt als aktiv, wenn |
|---|---|---|
| Fenster, Tür | `binary_sensor` mit Klasse `window`, `opening`, `door`, `garage_door` (oder `cover` mit Klasse `window`/`door`/`garage`) | offen |
| Rollladen | `cover` | nicht ganz zu |
| Licht | `light`, `switch` mit Licht-Namen | an |
| Heizung | `climate`, `water_heater` | heizt bzw. nicht aus |
| Gerät | `switch`, `input_boolean`, `fan`, `media_player` und alles andere | an bzw. spielt |
| Schloss | `lock` | nicht verriegelt |
| Melder | alle übrigen `binary_sensor` (z. B. Rauch, Wasser, Bewegung) | ausgelöst |

Passt die Art nicht, setzt du sie je Eintrag mit `art`.

## Optionen

### Allgemein

| Option | Standard | Beschreibung |
|---|---|---|
| `name` | `Haus-Status` | Name auf Kachel und Pop-up |
| `icon` | `mdi:home-outline` | Icon neben dem Namen |
| `popup_ansicht` | `aktiv` | `aktiv` = beim Öffnen nur was an/offen ist, `alle` = alles |
| `popup_breite` | `1000` | Breite des Pop-ups in Pixeln |

### Kachel

| Option | Standard | Beschreibung |
|---|---|---|
| `kachel_zaehler` | `[fenster, tuer, rollladen, licht, heizung, geraet]` | Zähler auf der Kachel: `fenster`, `tuer`, `rollladen`, `licht`, `heizung`, `geraet`, `schloss`, `sensor`. Es erscheinen nur Arten, die in deinen Räumen vorkommen |
| `kachel_chips` | `true` | Eingeschaltetes und Offenes als Chips |
| `kachel_chips_anzahl` | `4` | Höchstens so viele Chips |

### Gute Nacht

| Option | Standard | Beschreibung |
|---|---|---|
| `gute_nacht` | `true` | Knopf auf Kachel und im Block „Aktionen“ |
| `gute_nacht_rueckfrage` | `true` | Vorher nachfragen |
| `gute_nacht_rolllaeden` | `true` | Rollläden schließen |
| `gute_nacht_aus` | `[licht]` | Was ausgeschaltet wird: `licht`, `geraet` |
| `gute_nacht_entity` | – | Eigenes Skript oder eigene Szene statt der Standard-Aktion |
| `gute_nacht_knopf` | `Gute Nacht` | Text auf dem Knopf (Kachel, Block „Aktionen“ und Rückfrage) |
| `gute_nacht_text` | `Alles aus und zu?` | Text neben dem Knopf, wenn er unten steht |
| `gute_nacht_position` | `auto` | `auto` = unten, bei zu wenig Höhe rechts neben den Zählern; `unten` = immer unten (verschwindet bei wenig Platz); `rechts` = immer rechts neben den Zählern |

### Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| `typ` | Inhalt | Eigene Optionen |
|---|---|---|
| `raum` | Geräte eines Raums | `icon`; `eintraege` mit `entity`, `name`, `icon`, `art` |
| `aktionen` | Alle Lichter aus, Rollläden zu/auf, Gute Nacht | `geraete: true` zeigt „Alle Geräte aus“; `eintraege` für eigene Skripte/Szenen |
| `werte`, `liste`, `schalter`, `tasten` | Beliebige Entitäten | `eintraege` mit `entity`, `name`, `icon` |

### Farben

Wie bei allen HasOS-Karten im Editor unter **Farben** (siehe [Haupt-README](https://github.com/txmscr/HasOS#farben--bei-allen-karten-gleich)): `kachel_hintergrund`, `kachel_farbe`, `kachel_bild`, `kachel_abdunkeln`, `verlauf`, `verlauf_modus`, `verlauf_farbe`, `verlauf_staerke`, `verlauf_position`, `popup_hintergrund`, `popup_farbe`, `popup_bild`, `popup_abdunkeln`, `block_hintergrund`, `block_farbe`, `block_deckkraft`, `akzent`, `akzent_farbe`. Die Akzentfarbe (Standard Creme) färbt eingeschaltete Lichter, Schalter und den gewählten Filter.

## Changelog

### 1.8.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.8.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.8.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.8.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.8.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Orangener Rahmen bei offenem Fenster oder offener Tür.

### 1.7.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.7.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.7.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.6.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.5.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.4.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

| Version | Änderung |
|---|---|
| 1.3.3 | Fehler behoben: Die Kachel sprang ständig hin und her, weil sie bei jedem Zustands-Update (auch wenn sich nichts Sichtbares änderte, z. B. Strom- oder Zeitstempel einer Steckdose) komplett neu aufgebaut und neu angepasst wurde. Sie wird jetzt nur noch neu gebaut, wenn sich der Inhalt wirklich ändert. |
| 1.3.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.3.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.3.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.2.0 | Text auf dem Gute-Nacht-Knopf einstellbar (`gute_nacht_knopf`, auch im Editor, ebenso `gute_nacht_text`); ist unten zu wenig Platz, rückt der Knopf rechts neben die Zähler statt zu verschwinden; Position wählbar (`gute_nacht_position`) |
| 1.1.0 | Kachel passt sich jeder Größe an: wird sie kleiner gezogen, blendet sie Unwichtiges aus und verkleinert den Rest, größer gezogen wächst sie mit |
| 1.0.0 | Erste Version: Kachel mit Zählern, Chips und Gute-Nacht-Knopf; Pop-up nach Räumen, standardmäßig nur was an oder offen ist, Filter nach Art; Aktionen; Detail-Pop-ups mit Steuerung und Verlauf; Räume automatisch aus den Bereichen |
