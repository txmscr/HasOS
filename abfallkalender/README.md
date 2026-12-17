# Abfallkalender (ZAW Darmstadt-Dieburg)

Teil der **HasOS-Integration** (keine eigene Karte, keine fremde HACS-Integration). Holt die Abfuhrtermine des ZAW Darmstadt-Dieburg für deine Straße und legt sie als Kalender `calendar.abfall` und als Sensoren in Home Assistant an. Den Kalender zeigt die [Kalender-Karte](https://github.com/txmscr/HasOS/tree/main/kalender-karte) an.

<img src="images/kachel.png" width="300"> <img src="images/popup.png" width="520">

## Einrichten

1. HasOS über HACS auf **v2.1.0** (oder neuer) aktualisieren und **Home Assistant neu starten**.
2. **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS**.
   - Ist HasOS schon eingerichtet (Pakete), geht es direkt zum Abfallkalender.
   - Sonst im Menü **Abfallkalender (ZAW Darmstadt-Dieburg)** wählen.
3. **Ort** wählen, dann **Straße** wählen → **Absenden**.
4. Fertig. Es gibt jetzt das Gerät **Abfall** mit Kalender und Sensoren.

Die Adresse bleibt in deiner Home-Assistant-Konfiguration. Für mehrere Adressen den Abfallkalender einfach noch einmal hinzufügen (die Entitäten bekommen dann `_2` angehängt).

**Abfallarten wählen:** Einstellungen → Geräte & Dienste → HasOS → beim Eintrag „Abfallkalender …“ **Konfigurieren**. Standardmäßig sind alle Arten an, die der ZAW nicht selbst ausblendet (die wöchentlichen Restmüll-Container sind aus).

## Entitäten

| Entität | Zustand | Attribute |
|---|---|---|
| `calendar.abfall` | an am Abfuhrtag | ganztägige Termine: Titel = Abfallart, Ort = Straße, Beschreibung = Name beim ZAW |
| `sensor.abfall_nachste_abholung` | Datum der nächsten Abfuhr | `arten`, `farben`, `tage`, `text` (z. B. „Morgen: Biotonne, Gelber Sack“) |
| `sensor.abfall_biotonne` | nächster Termin der Biotonne | `art`, `farbe`, `tage`, `text`, `termine` (die nächsten 5) |
| `sensor.abfall_gelber_sack` | … | … |
| `sensor.abfall_papier` | … | … |
| `sensor.abfall_restmull` | … | … |
| `sensor.abfall_schadstoffmobil` | … | … |

Die Termine werden alle 12 Stunden beim ZAW abgefragt. Ein Termin von heute bleibt bis Mitternacht sichtbar.

## Kalender-Karte

```yaml
type: custom:kalender-karte
name: Abfall
icon: mdi:trash-can-outline
anzahl: 4
kalender:
  - entity: calendar.abfall
    name: Abfall
    farbe: "#7bc67e"
```

Oder zusammen mit deinem normalen Kalender:

```yaml
type: custom:kalender-karte
name: Kalender
kalender:
  - entity: calendar.privat
    farbe: "#4f9dff"
  - entity: calendar.abfall
    name: Abfall
    farbe: "#7bc67e"
```

## Beispiel: Erinnerung am Vorabend

```yaml
triggers:
  - trigger: time
    at: "19:00:00"
conditions:
  - condition: template
    value_template: "{{ state_attr('sensor.abfall_nachste_abholung', 'tage') == 1 }}"
actions:
  - action: notify.notify
    data:
      message: "{{ state_attr('sensor.abfall_nachste_abholung', 'text') }} rausstellen"
```

## Optionen

| Option | Wo | Standard | Beschreibung |
|---|---|---|---|
| Ort | Einrichtung | – | Gemeinde im Landkreis Darmstadt-Dieburg |
| Straße | Einrichtung | – | Straße (bestimmt den Abfuhrbezirk) |
| Abfallarten | Konfigurieren | alle außer Restmüll-Container wöchentlich | Welche Abfuhren Kalender und Sensoren zeigen |

## Vorschau

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300"> | <img src="images/popup.png" width="520"> |

Die Bilder zeigen die Kalender-Karte mit Beispieldaten (ausgedachte Adresse).

## Changelog

- **1.0.0** (HasOS 2.1.0): Abfallkalender für den ZAW Darmstadt-Dieburg: Einrichtung über Ort und Straße, `calendar.abfall`, Sensor „Nächste Abholung“ und ein Sensor je Abfallart, Abfallarten in den Optionen wählbar.
