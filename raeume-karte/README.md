# Räume-Karte (`custom:raeume-karte`)

Eine Kachel für alle Räume. Du siehst, wie viele Lichter und Schalter an sind und welche. Antippen öffnet die Raumliste, ein Raum öffnet das gewohnte Pop-up der [Raum-Karte](../raum-karte/README.md) mit Heizung, Rollos, Licht und Schaltern.

**Aktuelle Version:** 1.1.4

## Schnellstart

1. HasOS in HACS aktualisieren, Home Assistant neu starten, Strg+F5.
2. Karte hinzufügen → **Räume-Karte**.
3. Im Editor **Raum hinzufügen** und Entitäten wählen.

Ohne HasOS-Paket: `raeume-karte.js` **und** `raum-karte.js` nach `/config/www/` kopieren und beide als Ressource (JavaScript-Modul) eintragen, z. B. `/local/raeume-karte.js?v=1.0.0`.

**Vorhandene Raum-Karten übernehmen:** Im Code-Editor der alten Karte alles außer der Zeile `type:` kopieren und als Eintrag unter `rooms:` einfügen.

## Vorschau

Die Bilder stammen aus einem Test im Browser mit Beispieldaten, nicht aus Home Assistant.

| Kachel | Raumliste | Raum |
|:---:|:---:|:---:|
| <img src="images/kachel.png" width="300"> | <img src="images/liste.png" width="260"> | <img src="images/raum.png" width="260"> |

## YAML-Beispiel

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

## Changelog

- **1.1.4**: Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.
- **1.1.3**: Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.
- **1.1.2**: Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
| Version | Änderung |
|---|---|
| 1.1.1 | Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert. |
| 1.1.0 | Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. |
| 1.0.0 | Erste Version |
