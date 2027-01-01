# Medien-Karte

Eine Home-Assistant-Karte für **Musik und Fernseher**: Spotify, Sonos, Denon/HEOS, Echo, Google Cast, Fernseher und alles andere, was in Home Assistant ein `media_player` ist. Die Kachel zeigt **Cover, Titel, Fortschritt, Steuerung und Lautstärke** des Players, der gerade spielt, und darunter alle Player als Chips zum Umschalten. Ein Tipp öffnet ein Pop-up mit frei anordnenbaren Blöcken: große Wiedergabe, **alle Lautsprecher** mit Lautstärke und Gruppen, Quellen und Favoriten, Fernseher (mit Licht wie Ambilight) und Schalter für deine Anlage. **Alles im Pop-up ist antippbar** und öffnet ein Detail mit Steuerung, Verlauf und Attributen.

**Aktuelle Version:** 1.7.6

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Medien-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Medien-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:medien-karte
name: Medien
player:
  - media_player.wohnzimmer_receiver
  - media_player.schlafzimmer_lautsprecher
  - media_player.spotify
bloecke:
  - typ: wiedergabe
    breite: 2
    hoehe: 2
  - typ: lautsprecher
    breite: 2
  - typ: quellen
    breite: 4
  - typ: tv
    breite: 4
    entity: media_player.fernseher
    licht: light.fernseher_ambilight
```

</details>

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Medien Karte“ suchen. Die Karte sucht beim Hinzufügen deine Player, einen Fernseher und Schalter der Anlage (Lautsprecher, Subwoofer, Verstärker …). Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-IDs durch deine ersetzen):

```yaml
type: custom:medien-karte
name: Medien
player:
  - media_player.wohnzimmer_receiver
  - media_player.schlafzimmer_lautsprecher
  - media_player.spotify
bloecke:
  - typ: wiedergabe
    breite: 2
    hoehe: 2
  - typ: lautsprecher
    titel: Lautsprecher
    breite: 2
  - typ: quellen
    titel: Quellen und Favoriten
    breite: 4
    eintraege:
      - name: Lieblingsplaylist
        inhalt: spotify:playlist:DEINE_ID
        inhalt_typ: playlist
  - typ: tv
    titel: Fernseher
    breite: 4
    entity: media_player.fernseher
    licht: light.fernseher_ambilight
```

## Installation

Die Karte ist Teil der **HasOS-Integration** (HACS), siehe [Haupt-README](https://github.com/txmscr/HasOS). Nach einem Update: Home Assistant neu starten und **Strg + F5**.

Ohne HACS:

1. [`medien-karte.js`](medien-karte.js) herunterladen und nach **`/config/www/`** kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/medien-karte.js?v=1.7.6`
   - Ressourcentyp: **JavaScript-Modul**
3. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
4. Karte hinzufügen: **+ Karte hinzufügen → „Medien Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `MEDIEN-KARTE v1.1.0`.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Medien-Karte: Einstellungen">

</details>

## Funktionen

- **Kachel**
  - **Frei in der Größe ziehbar**: kleiner gezogen blendet sie Unwichtiges aus (z. B. Chips, Zusatzzeilen) und verkleinert den Rest, größer gezogen wächst alles mit
  - Cover, Titel, Interpret, App und Player, Fortschritt mit Zeit
  - Zufall, Zurück, Play/Pause, Weiter, Wiederholen und Lautstärke (nur was der Player kann)
  - Alle Player als Chips (grüner Punkt = spielt), ein Tipp wechselt den Player
  - Farbverlauf „Status“ nimmt die Farbe des Covers
- **Pop-up**
  - Blöcke frei anordnen (im Editor ziehen oder mit Pfeilen), Größe je Block 1–4 Spalten × 1–3 Reihen
  - **Wiedergabe**: großes Cover, Spulen, Steuerung, Lautstärke
  - **Lautsprecher**: alle Player mit Lautstärke, Stumm und An/Aus; **Gruppen** bilden und auflösen, wenn die Lautsprecher es können (Sonos, HEOS/Denon, Squeezebox, Music Assistant)
  - **Quellen und Favoriten**: Quellen des aktiven Players (z. B. HDMI, TV Audio, Tuner), Klang-Modi (z. B. Denon Stereo/Dolby), eigene Favoriten als Quelle, Inhalt (Playlist, Sender, URL) oder Skript
  - **Fernseher**: An/Aus, Lautstärke, Quellen, dazu ein Licht wie Ambilight
  - **Schalter, Tasten, Werte, Liste**: z. B. Steckdosen von Verstärker, Subwoofer und Mischpult
- **Detail-Pop-up** je Player oder Schalter: Steuerung, Verlauf 6 h bis 7 Tage, Attribute

## Optionen

### Allgemein

| Option | Standard | Beschreibung |
|---|---|---|
| `name` | `Medien` | Name im Pop-up |
| `icon` | `mdi:music` | Icon im Pop-up |
| `player` | – | **Pflicht.** Liste der Player, als Entity-ID oder mit `entity`, `name`, `icon` |
| `aktiver_player` | `auto` | `auto` = der, der gerade spielt; `erster` = immer der erste |
| `popup_breite` | `1100` | Breite des Pop-ups in Pixeln |

### Kachel

| Option | Standard | Beschreibung |
|---|---|---|
| `kachel_lautstaerke` | `true` | Lautstärke-Regler auf der Kachel |
| `kachel_player` | `true` | Player als Chips zum Umschalten |

### Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| `typ` | Inhalt | Eigene Optionen |
|---|---|---|
| `wiedergabe` | Cover, Titel, Spulen, Steuerung, Lautstärke | `entity` (fester Player, sonst der aktive) |
| `lautsprecher` | Player mit Lautstärke, Stumm, An/Aus, Gruppen | `eintraege` mit `entity`, `name` (ohne Einträge alle Player der Karte) |
| `quellen` | Quellen, Klang-Modi, Favoriten | `quellen: false`, `klang: false`, `max_quellen`; `eintraege` mit `name`, `icon` und `quelle` **oder** `inhalt` + `inhalt_typ` (`music`, `playlist`, `channel`, `url`, `video`) **oder** `entity` (Skript/Szene/Taste); optional `player` |
| `tv` | Fernseher | `entity`, `licht` (z. B. Ambilight), `licht_name`, `name`, `icon` |
| `schalter`, `tasten`, `werte`, `liste` | Beliebige Entitäten | `eintraege` mit `entity`, `name`, `icon` |

### Farben

Wie bei allen HasOS-Karten im Editor unter **Farben** (siehe [Haupt-README](https://github.com/txmscr/HasOS#farben--bei-allen-karten-gleich)): `kachel_hintergrund`, `kachel_farbe`, `kachel_bild`, `kachel_abdunkeln`, `verlauf`, `verlauf_modus` (`standard`, `status` = Farbe des Covers, `eigene`), `verlauf_farbe`, `verlauf_staerke`, `verlauf_position`, `popup_hintergrund`, `popup_farbe`, `popup_bild`, `popup_abdunkeln`, `block_hintergrund`, `block_farbe`, `block_deckkraft`, `akzent`, `akzent_farbe`. Die Akzentfarbe (Standard Creme) färbt Play/Pause, Fortschritt, Regler, den aktiven Player und gewählte Quellen.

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

### 1.3.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

| Version | Änderung |
|---|---|
| 1.2.3 | Kleine Vorsorge: Die Kachel wird nur noch neu gebaut, wenn sich der Inhalt wirklich ändert (gleiche Korrektur wie bei der Haus-Status-Karte, damit nichts flackert). |
| 1.2.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.2.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.2.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.1.0 | Kachel passt sich jeder Größe an: wird sie kleiner gezogen, blendet sie Unwichtiges aus und verkleinert den Rest, größer gezogen wächst sie mit |
| 1.0.0 | Erste Version: Kachel mit Cover, Steuerung, Lautstärke und Player-Chips; Pop-up mit Wiedergabe, Lautsprechern und Gruppen, Quellen und Favoriten, Fernseher und Anlage; Detail-Pop-ups; „Automatisch suchen“ |

</details>
