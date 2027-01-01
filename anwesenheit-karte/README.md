# Anwesenheits-Karte

Eine Home-Assistant-Karte für **Präsenzmelder mit Zonen**, z. B. **Aqara FP400**, FP300 oder FP2 (über Matter oder die Aqara-Integration). Sie funktioniert aber mit jedem Belegungs-Sensor (`binary_sensor` mit „Belegt/Frei“).

Die Kachel zeigt **wo gerade jemand ist** (Raum, Zone, seit wann), eine Leiste aller Räume, einen **kleinen Raumplan** des belegten Raums und die Infos, die **du im Editor auswählst**. Ein Tipp öffnet ein großes Pop-up mit frei anordnenbaren Blöcken. Herzstück sind die **Raumpläne**: Zonen wie „Bett“, „Schreibtisch“ oder „Sofa“ liegen als farbige Flächen im Grundriss, mit gezeichneten Möbeln, Türen und dem Sichtfeld des Sensors. **Ist jemand in einer Zone, leuchtet sie** und ein Personen-Punkt pulsiert. **Alles ist antippbar** und öffnet ein Detail mit Dauer und Verlauf.

**Aktuelle Version:** 1.7.6

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Anwesenheits-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Anwesenheits-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:anwesenheit-karte
name: Anwesenheit
kachel_plan: alle            # alle Raumpläne nebeneinander auf der Kachel
kachel_infos: [zone, personen]
raeume:
  - name: Schlafzimmer
    belegung: binary_sensor.praesenz_schlafzimmer_belegung
    lux: sensor.praesenz_schlafzimmer_helligkeit
    spalten: 10
    reihen: 16
    sensor: "6,0"
    zonen:
      - name: Schreibtisch
        entity: binary_sensor.praesenz_schlafzimmer_schreibtisch_belegung
        bereich: "1,0,4,5"
      - name: Bett
        entity: binary_sensor.praesenz_schlafzimmer_bett_belegung
        bereich: "4,12,4,3"
    moebel:
      - typ: schreibtisch
        bereich: "1,0,1.7,4.7"
        drehung: 270
      - typ: bett
        bereich: "4.3,12.1,3.7,3"
        drehung: 90
bloecke:
  - typ: plan
    raum: Schlafzimmer
    breite: 2
    hoehe: 2
  - typ: aktivitaet
    titel: Aktivität
    hoehe: 2
  - typ: statistik
    titel: Belegung 24 h
    hoehe: 2
```

</details>

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Anwesenheit Karte“ suchen. Die Karte sucht beim Hinzufügen selbst nach deinen Präsenzmeldern. Geräte wie „Presence Schlafzimmer Bett“ werden dabei als Zone „Bett“ dem Raum „Schlafzimmer“ zugeordnet, Helligkeit und Personenzahl desselben Geräts gleich mit.

Danach im Editor unter **Räume und Zonen** die Zonen im Raster an die richtige Stelle malen und Möbel einzeichnen. Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-IDs durch deine ersetzen):

```yaml
type: custom:anwesenheit-karte
name: Anwesenheit
raeume:
  - name: Schlafzimmer
    belegung: binary_sensor.praesenz_schlafzimmer_belegung
    lux: sensor.praesenz_schlafzimmer_helligkeit
    zonen:
      - name: Bett
        entity: binary_sensor.praesenz_schlafzimmer_bett_belegung
        bereich: "4,12,4,3"
      - name: Schreibtisch
        entity: binary_sensor.praesenz_schlafzimmer_schreibtisch_belegung
        bereich: "1,0,4,5"
bloecke:
  - typ: plan
    raum: Schlafzimmer
    breite: 2
    hoehe: 2
```

## Installation

Die Karte ist Teil der **HasOS-Integration** (HACS), siehe [Haupt-README](https://github.com/txmscr/HasOS). Nach einem Update: Home Assistant neu starten und **Strg + F5**.

Ohne HACS:

1. [`anwesenheit-karte.js`](anwesenheit-karte.js) herunterladen und nach **`/config/www/`** kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/anwesenheit-karte.js?v=1.7.6`
   - Ressourcentyp: **JavaScript-Modul**
3. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
4. Karte hinzufügen: **+ Karte hinzufügen → „Anwesenheit Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `ANWESENHEIT-KARTE v1.1.2`.

### Raster und Zonen

Jeder Raum mit Plan hat ein Raster aus `spalten` × `reihen` Feldern (oben links ist 0,0). Eine Zone besteht aus einem oder mehreren Rechtecken `x,y,Breite,Höhe`, getrennt mit `;`. Am einfachsten malst du sie im Editor. Tipp: Den Grundriss aus der Aqara-App daneben legen und Feld für Feld übernehmen, das Raster der App passt gut zu 14 bis 16 Spalten.

Möbel haben dieselbe Angabe (dort sind auch Kommazahlen erlaubt, z. B. `4.3,12.1,3.7,3`) und eine `drehung` von 0, 90, 180 oder 270 Grad. Bei 0° liegt die Rückseite oben (Kopfende beim Bett, Lehne beim Sofa).

Der Sensor sitzt an `sensor: "x,y"` (am besten auf dem Rand, z. B. `"8,0"` oben in der Mitte oder `"14,0"` in der Ecke). Die Blickrichtung ergibt sich daraus, mit `sensor_winkel` (90 = nach unten) kannst du sie festlegen.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Anwesenheits-Karte: Einstellungen">

</details>

## Funktionen

- **Kachel**
  - Groß: wo gerade jemand ist (z. B. „Schlafzimmer“, darunter „Schreibtisch · seit 31 Min“), sonst „Alles frei“ und wo zuletzt jemand war
  - Kleiner Raumplan des belegten Raums mit leuchtender Zone, oder **mehrere Pläne nebeneinander** (z. B. Wohnzimmer und Schlafzimmer auf einer Kachel), ein fester Raum oder aus
  - Leiste aller Räume, belegte leuchten in der Akzentfarbe (oder nur belegte, oder aus)
  - **Frei wählbare Infos** als Chips: aktive Zone, Dauer, Personenzahl, Helligkeit, belegte Räume, Bewohner zuhause und beliebige eigene Entitäten
  - Optional **Bewohner** (person-Entitäten) als Bilder mit grünem Punkt, wenn zuhause
- **Pop-up** (wie bei der Drucker-, Auto- und Saugroboter-Karte)
  - Blöcke frei anordnen (im Editor ziehen oder mit Pfeilen), Größe je Block 1–4 Spalten × 1–3 Reihen
  - **Raumplan**: Grundriss im dunklen HasOS-Stil mit Zonen, Möbeln, Türen und Sensor-Sichtfeld; belegte Zonen leuchten und zeigen einen pulsierenden Personen-Punkt (bei mehr als einer Person mit Zahl); oben Dauer, Personenzahl und Helligkeit
  - **Räume**: alle Räume mit Status, aktiver Zone, Dauer, Personen und Helligkeit
  - **Zonen**: Liste aller Zonen (eines Raums oder aller) mit Farbe, Status und „seit“
  - **Aktivität**: wer wann welchen Raum oder welche Zone betreten oder verlassen hat (letzte 24 h)
  - **Belegung 24 h**: Balken, wie lange jeder Raum (oder jede Zone eines Raums) belegt war
  - **Bewohner**, **Helligkeit** (Halbkreis), **Große Werte**, **Schalter**, **Tasten**, **Listen**, **Halbkreis-Anzeige**
- **Detail-Pop-ups**: Zone oder Raum antippen → „Anwesend/Frei seit …“, Plan mit der Zone, Belegung als Band über 6 h, 1, 3 oder 7 Tage (Belegt-Dauer, Anteil, wie oft betreten), Zeitleiste der Wechsel; Helligkeit und Personenzahl als Graph
- **Visueller Editor**
  - **Automatisch suchen** findet Präsenzmelder und ordnet Zonen den Räumen zu (über den Gerätenamen); bei vorhandenen Räumen werden nur leere Entitäten gefüllt, auch Zonen mit gleichem Namen in anderen Räumen (z. B. „Küche“ im Plan des Wohnzimmers)
  - **Raumplan malen**: Zone wählen und Felder mit Finger oder Maus anmalen, auf ein Feld der Zone tippen und ziehen radiert; Möbel als Rechteck aufziehen und drehen; Sensor antippen
  - 22 Möbel: Bett, Sofa, Sessel, Esstisch mit Stühlen, Couchtisch, Schreibtisch mit Stuhl, Tisch/Werkbank, Schrank, Regal, Küchenzeile, Kühlschrank, TV/Sideboard, Tür, Fenster, 3D-Drucker, Pflanze, Teppich, WC, Dusche, Badewanne, Waschbecken, Waschmaschine
- **Farben** wie bei allen HasOS-Karten (Kachel, Farbverlauf, Pop-up, Blöcke, Akzentfarbe); Farbverlauf optional grün, wenn jemand da ist
- Handy: Pop-up kommt von unten, Blöcke untereinander

## Optionen

### Allgemein und Kachel

| Option | Standard | Beschreibung |
|---|---|---|
| `name` | `Anwesenheit` | Name auf Kachel und Pop-up |
| `icon` | `mdi:home-account` | Icon neben dem Namen |
| `raeume` | – | Liste der Räume (siehe unten) |
| `bewohner` | – | Liste von `person`-Entitäten (wer ist zuhause) |
| `kachel_plan` | `aktiv` | `aktiv` = Plan des belegten Raums, `alle` = alle Pläne nebeneinander (bis 4), `aus`, ein Raumname oder eine Liste von Räumen, z. B. `[Wohnzimmer, Schlafzimmer]` |
| `kachel_raeume` | alle | `belegt` = nur belegte Räume, `false` = keine Leiste |
| `kachel_wo` | `true` | Groß anzeigen, wo gerade jemand ist |
| `kachel_bewohner` | `true` | Bewohner als Bilder auf der Kachel |
| `kachel_infos` | `[zone, dauer]` | Chips: `zone`, `dauer`, `personen`, `lux`, `belegt`, `bewohner` |
| `kachel_extra` | – | Liste beliebiger Entitäten als weitere Chips |
| `kachel_beschriftung` | `false` | Chips mit Beschriftung |
| `popup_breite` | `1300` | Breite des Pop-ups in Pixeln |

### Raum (`raeume`)

| Option | Beschreibung |
|---|---|
| `name`, `icon` | Name und Icon (ohne Icon wählt die Karte eins passend zum Namen) |
| `belegung` | Belegung des ganzen Raums (`binary_sensor`). Ohne Angabe: belegt, wenn eine Zone belegt ist |
| `personen` | Personenzahl (optional) |
| `lux` | Helligkeit (optional) |
| `spalten`, `reihen` | Größe des Rasters (ohne Angabe passend zu den Zonen) |
| `sensor`, `sensor_winkel`, `sensor_feld` | Position des Sensors, Blickrichtung in Grad, Breite des Sichtfelds (Standard 120°); `sensor_zeigen: false` blendet ihn aus |
| `raster` | `false` blendet das Raster im Plan aus |
| `zonen` | Liste: `name`, `entity` (Belegung), `bereich`, `farbe`, optional `personen`, `lux`, `icon` und `als_raum: true` (Zone erscheint auf der Kachel und unter „Räume“ wie ein eigener Raum, z. B. Küche oder Bad) |
| `moebel` | Liste: `typ`, `bereich`, `drehung` |

Möbel-Typen: `bett`, `sofa`, `sessel`, `tisch`, `couchtisch`, `schreibtisch`, `platte`, `schrank`, `regal`, `kueche`, `kuehlschrank`, `tv`, `tuer`, `fenster`, `drucker`, `pflanze`, `teppich`, `wc`, `dusche`, `wanne`, `waschbecken`, `waschmaschine`.

### Pop-up-Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| `typ` | Inhalt | Weitere Optionen |
|---|---|---|
| `plan` | Raumplan mit leuchtenden Zonen | `raum`, `legende: true` (Zonen als Liste darunter), `beschriftung: false` |
| `raeume` | Alle Räume mit Status | `zonen_als_raum: false` |
| `zonen` | Zonen mit Status | `raum` (sonst alle) |
| `aktivitaet` | Betreten und Verlassen, letzte 24 h | `anzahl` (Standard 12), `nur: raeume` oder `nur: zonen` |
| `statistik` | Belegt-Dauer der letzten 24 h als Balken | `raum` (dann die Zonen dieses Raums) |
| `personen` | Bewohner zuhause oder unterwegs | `eintraege` (sonst `bewohner`) |
| `lux` | Helligkeit als Halbkreis | `raum` oder `entity`, `max` (Standard 500) |
| `werte`, `schalter`, `tasten`, `liste` | Beliebige Entitäten | `eintraege` |
| `anzeige` | Halbkreis für eine Zahl | `entity`, `min`, `max`, `farbe`, `icon` |

### Farben

Wie bei allen HasOS-Karten im Editor unter **Farben** (siehe [Haupt-README](https://github.com/txmscr/HasOS#farben--bei-allen-karten-gleich)): `kachel_hintergrund`, `kachel_farbe`, `kachel_bild`, `kachel_abdunkeln`, `verlauf`, `verlauf_modus` (`standard`, `status`, `eigene`), `verlauf_farbe`, `verlauf_staerke`, `verlauf_position`, `popup_hintergrund`, `popup_farbe`, `popup_bild`, `popup_abdunkeln`, `block_hintergrund`, `block_farbe`, `block_deckkraft`, `akzent`, `akzent_farbe`. Die Akzentfarbe (Standard Creme) färbt belegte Räume, das Sichtfeld des Sensors und aktive Knöpfe. Die Zonen behalten ihre eigenen Farben.

## YAML-Beispiel: zwei Räume mit Zonen und Möbeln

<details>
<summary><b>Beispiel anzeigen</b></summary>

Ein Wohnzimmer mit Küche, Essbereich, Sofa und Türen und ein Schlafzimmer mit Schreibtisch, Basteltisch, Bett und Abstellraum. Die Entitäten fehlen hier absichtlich: Code einfügen, Editor öffnen und **Automatisch suchen** drücken, dann trägt die Karte die Sensoren der gleichnamigen Zonen ein.

<details><summary>YAML anzeigen</summary>

```yaml
type: "custom:anwesenheit-karte"
name: Anwesenheit
kachel_plan: alle
raeume:
  - name: Wohnzimmer
    icon: "mdi:sofa-outline"
    spalten: 14
    reihen: 14
    sensor: "14,0"
    zonen:
      - name: Küche
        farbe: "#8c9bff"
        bereich: "0,0,4,2; 0,2,5,4"
        als_raum: true
      - name: Essbereich
        farbe: "#ffc27a"
        bereich: "4,0,4,2; 5,2,2,1"
      - name: Sofa
        farbe: "#6fe3c8"
        bereich: "8,0,6,2; 9,2,5,1; 11,3,3,1"
      - name: Freier Raum
        farbe: "#6cc8ff"
        bereich: "7,2,2,1; 5,3,6,1; 5,4,9,3; 4,7,6,1; 5,8,3,1; 4,9,4,2; 3,11,5,1; 3,12,2,1; 6,12,2,1"
      - name: Bad
        farbe: "#e09bd6"
        bereich: "4,8,1,1"
        als_raum: true
      - name: Ein und Ausgang
        farbe: "#e09bd6"
        bereich: "8,8,2,1"
      - name: Eingang zu Schlafzimmer
        farbe: "#e09bd6"
        bereich: "5,12,1,1"
    moebel:
      - typ: kueche
        bereich: "0,0,4,1.4"
      - typ: kueche
        bereich: "0,4.5,4.9,1.4"
        drehung: 180
      - typ: tisch
        bereich: "4.9,0,2.2,2.2"
      - typ: sofa
        bereich: "8.2,0,4.2,1.7"
      - typ: sofa
        bereich: "12.4,0,1.6,3.9"
        drehung: 90
      - typ: couchtisch
        bereich: "9.4,2.2,2,1.3"
      - typ: tv
        bereich: "10.2,5.4,3.8,1.6"
        drehung: 180
      - typ: tuer
        bereich: "3,8,1,1"
        drehung: 90
      - typ: tuer
        bereich: "10,7.6,0.9,0.9"
      - typ: tuer
        bereich: "5,12,1,1"
        drehung: 180
  - name: Schlafzimmer
    icon: "mdi:bed-king-outline"
    spalten: 10
    reihen: 16
    sensor: "6,0"
    zonen:
      - name: Schreibtisch
        farbe: "#8c9bff"
        bereich: "1,0,4,5"
      - name: Bastel Tisch
        farbe: "#ffc27a"
        bereich: "5,0,3,5"
      - name: Freier Raum
        farbe: "#6cc8ff"
        bereich: "3,5,5,3; 2,8,4,3; 4,11,2,1"
      - name: Sortiment Regal
        farbe: "#b0b6c3"
        bereich: "1,6,2,2"
      - name: AbstellRaum / 3D Drucker
        farbe: "#a6e36f"
        bereich: "1,10,2,1"
        als_raum: true
      - name: Kleiderschrank
        farbe: "#d5a6ff"
        bereich: "6,8,2,4"
      - name: Bett
        farbe: "#ff8fa3"
        bereich: "4,12,4,3"
    moebel:
      - typ: schreibtisch
        bereich: "1,0,1.7,4.7"
        drehung: 270
      - typ: platte
        bereich: "5,0,3.1,1.3"
      - typ: platte
        bereich: "6.7,0,1.4,4.6"
      - typ: regal
        bereich: "1,6,1.3,1.6"
        drehung: 270
      - typ: tuer
        bereich: "1,8,1,1"
        drehung: 90
      - typ: tuer
        bereich: "2,10,1,1"
        drehung: 180
      - typ: schrank
        bereich: "6.6,8.2,1.4,3.6"
        drehung: 270
      - typ: bett
        bereich: "4.3,12.1,3.7,3"
        drehung: 90
kachel_infos:
  - zone
  - personen
  - lux
bloecke:
  - typ: plan
    raum: Wohnzimmer
    breite: 2
    hoehe: 2
  - typ: plan
    raum: Schlafzimmer
    breite: 1
    hoehe: 2
  - typ: aktivitaet
    titel: Aktivität
    breite: 1
    hoehe: 2
  - typ: raeume
    titel: Räume
    breite: 2
    hoehe: 1
  - typ: statistik
    titel: Belegung 24 h
    breite: 1
    hoehe: 2
  - typ: zonen
    titel: Zonen Schlafzimmer
    raum: Schlafzimmer
    breite: 1
    hoehe: 2
```

</details>

</details>

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

### 1.7.6
- Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.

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

| Version | Änderung |
|---|---|
| 1.3.0 | Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert. |
| 1.2.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.2.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.2.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.1.2 | Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe) |
| 1.1.1 | Raumpläne auf der Kachel stehen mittig, wenn links kein Text angezeigt wird (vorher blieben sie rechts)
| 1.1.0 | Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit |
| 1.0.1 | Fehler behoben: Die Datei ließ sich als JavaScript-Modul nicht laden (doppelte Funktion), dadurch fielen in HasOS 2.7.0 alle Karten und die Frei-Raster-Ansicht aus |
| 1.0.0 | Erste Version: Kachel mit „wo ist jemand“, Raumleiste, kleinem Plan und wählbaren Infos; Pop-up mit Raumplänen (Zonen leuchten live, Möbel, Sensor-Sichtfeld), Räumen, Zonen, Aktivität, Belegung 24 h, Bewohnern und Helligkeit; Detail-Pop-ups mit Belegungs-Band und Zeitleiste; Editor mit „Automatisch suchen“ und Raumplan zum Malen |

</details>
