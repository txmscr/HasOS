# Räume-Karte

Eine Kachel für alle Räume. Du siehst, wie viele Lichter und Schalter an sind und welche. Antippen öffnet die Raumliste, ein Raum öffnet das gewohnte Pop-up der [Raum-Karte](../raum-karte/README.md) mit Heizung, Rollos, Licht und Schaltern.

**Aktuelle Version:** 1.1.6

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Räume-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Räume-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:raeume-karte
name: Räume
chips_anzahl: 6
rooms:
  - name: Schlafzimmer
    icon: mdi:bed
    climate: climate.schlafzimmer
    lights:
      - light.schlafzimmer_decke
      - light.schlafzimmer_bett
    switches:
      - switch.schlafzimmer_lautsprecher
    covers:
      - cover.schlafzimmer_rollo
  - name: Wohnzimmer
    icon: mdi:sofa
    lights:
      - light.wohnzimmer_decke
```

</details>

## Schnellstart

1. HasOS in HACS aktualisieren, Home Assistant neu starten, Strg+F5.
2. Karte hinzufügen → **Räume-Karte**.
3. Im Editor **Raum hinzufügen** und Entitäten wählen.

Ohne HasOS-Paket: `raeume-karte.js` **und** `raum-karte.js` nach `/config/www/` kopieren und beide als Ressource (JavaScript-Modul) eintragen, z. B. `/local/raeume-karte.js?v=1.1.6`.

**Vorhandene Raum-Karten übernehmen:** Im Code-Editor der alten Karte alles außer der Zeile `type:` kopieren und als Eintrag unter `rooms:` einfügen.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Räume-Karte: Einstellungen">

</details>

## Optionen

| Option | Standard | Beschreibung |
|---|---|---|
| `name` | `Räume` | Titel auf Kachel und Raumliste |
| `icon` | `mdi:home-outline` | Icon auf der Kachel |
| `rooms` | `[]` | Liste der Räume, je Raum alle [Optionen der Raum-Karte](../raum-karte/README.md#optionen) |
| `chips_anzahl` | `6` | So viele eingeschaltete Geräte stehen mit Namen auf der Kachel, der Rest als „+3“ |
| `popup_width` | `540px` | Breite der Raumliste |
| `popup_als_karte` | `false` | Kachel ausblenden, Raumliste direkt im Dashboard zeigen |
| `design`, `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*` | – | Wie bei allen HasOS-Karten |

Der Power-Knopf auf der Kachel schaltet nach Rückfrage **alle Lichter** aus. Schalter bleiben an, damit nicht aus Versehen Geräte wie ein 3D-Drucker ausgehen. Der Knopf in der Raumliste schaltet die Lichter dieses Raums.

## YAML-Beispiel

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:raeume-karte
name: Räume
chips_anzahl: 6
rooms:
  - name: Schlafzimmer
    icon: mdi:bed
    climate: climate.schlafzimmer
    lights:
      - light.schlafzimmer_decke
      - light.schlafzimmer_bett
    switches:
      - switch.schlafzimmer_lautsprecher
    covers:
      - cover.schlafzimmer_rollo
  - name: Wohnzimmer
    icon: mdi:sofa
    lights:
      - light.wohnzimmer_decke
```

</details>

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

- **1.1.6**: Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.
- **1.1.5**: Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.
- **1.1.4**: Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.
- **1.1.3**: Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.
- **1.1.2**: Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
| Version | Änderung |
|---|---|
| 1.1.1 | Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert. |
| 1.1.0 | Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. |
| 1.0.0 | Erste Version |

</details>
