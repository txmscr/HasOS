# Universal-Karte

Eine Titelkachel für beliebige Karten. Antippen öffnet ein Pop-up, in dem deine Karten im selben 12er-Raster wie auf dem Dashboard liegen. Jede Karte verhält sich wie gewohnt und öffnet ihre eigenen Pop-ups darüber.

**Aktuelle Version:** 1.2.5

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Universal-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Universal-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:universal-karte
name: Wohnzimmer
icon: mdi:sofa
cards:
  - type: weather-forecast
    entity: weather.zuhause
    grid_options:
      columns: 12
      rows: auto
  - type: tile
    entity: light.wohnzimmer
    grid_options:
      columns: 6
      rows: 1
```

</details>

## Schnellstart

1. HasOS in HACS aktualisieren, Home Assistant neu starten, Strg+F5.
2. Karte hinzufügen → **Universal-Karte**.
3. Im Editor unten eine Karte auswählen. Über **▸** stellst du Breite, Höhe und die Karte selbst ein.

Ohne HasOS-Paket: `universal-karte.js` nach `/config/www/` kopieren und als Ressource (JavaScript-Modul) `/local/universal-karte.js?v=1.2.5` eintragen.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Universal-Karte: Einstellungen">

</details>

## Status auf der Titelkachel

Im Editor bei der Karte auf **▸** und unter **Auf der Titelkachel anzeigen** ankreuzen. Jede Karte bekommt eine Zeile.

| Karte | Wählbar |
|---|---|
| Proxmox | `cpu`, `ram`, `speicher`, `gaeste` |
| Server | `server`, `watt`, `backup` |
| Raum, Räume | `licht`, `schalter`, `rollos`, Raum auch `temperatur` |
| Haus-Status | `fenster`, `tuer`, `rollladen`, `licht`, `heizung`, `geraet` |
| Anwesenheit | `wo` |
| Energie-Fluss | `netz`, `erzeugung`, `verbrauch` |
| Energie-Kosten | `heute`, `monat`, `pv` |
| Claude-Nutzung | `session_entity`, `week_entity`, `extra_entity` |
| Drucker | `status`, `fortschritt`, `restzeit` |
| Auto | `akku`, `reichweite`, `laden`, `schloss`, `standort` |
| Saugroboter | `entity`, `akku` |
| Wetter | `wetter`, `luftfeuchte_sensor`, `wind_sensor` |
| Kalender | `termin` |
| Kamera | `online` |
| Medien, Spotify | `spielt`, Spotify auch `geraet` |
| Paket | `heute`, `unterwegs`, `problem` |
| Andere Karten mit `entity` | `zustand` |

Angeboten wird nur, was in der jeweiligen Karte eingerichtet ist.

In YAML steht die Auswahl bei der Karte: `kachel_status: [cpu, ram]`. Ab der dritten Zeile die Kachel im Dashboard höher ziehen.

## Breite und Höhe

Das Pop-up ist normal 540 px breit. Stellst du eine Karte auf mehr als 12 Spalten, wird es breiter (24 Spalten ≈ 1056 px), höchstens bildschirmbreit. 12er-Karten stehen dann nebeneinander. Ragt ein Inhalt mit fester Breite über seine Zelle hinaus, wächst das Pop-up ebenfalls. Am Handy bleibt alles bildschirmbreit. Die Höhe wächst mit den Karten, danach wird gescrollt.

## Optionen

| Option | Standard | Beschreibung |
|---|---|---|
| `name` | Meine Karten | Titel der Kachel und des Pop-ups |
| `icon` | `mdi:view-dashboard-outline` | Icon der Kachel |
| `cards` | `[]` | Beliebige Lovelace-Karten |
| `cards[].grid_options.columns` | wie die Karte es vorgibt | Breite, 1–36 oder `full` (= 12) |
| `cards[].grid_options.rows` | wie die Karte es vorgibt | Höhe in Rasterzeilen (56 px) oder `auto` |
| `popup_width` | automatisch | Feste Breite des Pop-ups, z. B. `800px` (nur im Code-Editor) |
| `design` | `global` | `modern`, `ios`, `tec`, `silence`, `signal` |

Farben wie bei allen HasOS-Karten im Editor unter **Farben**.

## YAML-Beispiel

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:universal-karte
name: Wohnzimmer
icon: mdi:sofa
cards:
  - type: weather-forecast
    entity: weather.zuhause
    grid_options:
      columns: 12
      rows: auto
  - type: tile
    entity: light.wohnzimmer
    grid_options:
      columns: 6
      rows: 1
```

</details>

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

- **1.2.5**: Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.
- **1.2.4**: Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.
- **1.2.3**: Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.
- **1.2.2**: Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.
- **1.2.1**: Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
- **1.2.0**: Statuswerte für alle HasOS-Karten.
- **1.1.0**: Status der enthaltenen Karten auf der Titelkachel, je Karte wählbar.
- **1.0.0**: Erste Version.

</details>
