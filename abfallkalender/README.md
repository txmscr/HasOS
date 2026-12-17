# Abfallkalender

Teil der **HasOS-Integration** (keine eigene Karte, keine fremde HACS-Integration). Holt die Abfuhrtermine deines Entsorgers für deine Straße und legt sie als Kalender `calendar.abfall` und als Sensoren in Home Assistant an. Den Kalender zeigt die [Kalender-Karte](https://github.com/txmscr/HasOS/tree/main/kalender-karte) an.

<img src="images/kachel.png" width="300"> <img src="images/popup.png" width="520">

## Welche Entsorger?

**1. Direkt aus der Liste** (Ort und Straße auswählen, keine Links nötig):

| Entsorger | Gebiet |
|---|---|
| ZAW Darmstadt-Dieburg | Landkreis Darmstadt-Dieburg |
| MyMüll.de | viele Städte und Kreise, z. B. Darmstadt, Ulm, Flensburg, Neumünster, Salzgitter, Wilhelmshaven, Bad Arolsen, Kamp-Lintfort, Seligenstadt, Usingen, Landkreise Aschaffenburg, Biberach, Eichstätt, Friesland, Leer, Mettmann, Paderborn, Wittmund |
| Landkreis Altötting · Landkreis Aurich (MKW) · Bad Homburg · Barnim · Celle (ZAC) · Grafschaft Bentheim · Hattersheim · Kreis Höxter · Ingolstadt (INKB) · Landkreis Harz (enwi) · Langen (KBL) · Lübbecke · Main-Kinzig-Kreis · Minden · Neustadt a. d. Weinstraße · Recklinghausen (KSR) · Rhein-Hunsrück · Rosbach · Uckermark (UDG) · Wolfenbüttel (ALW) | jeweiliges Gebiet |

**2. Alle anderen über die iCal-Adresse:** Fast jeder Entsorger bietet auf seiner Webseite den Abfuhrkalender als iCal-Datei oder „Kalender abonnieren“-Link an (endet auf `.ics` oder beginnt mit `webcal://`). Diesen Link fügst du bei **Anderer Entsorger: eigene iCal-Adresse** ein. So findest du ihn:

1. Webseite deines Entsorgers öffnen → Abfuhrkalender / Abfallkalender.
2. Adresse eingeben, dann nach **iCal**, **Kalender abonnieren**, **Export** oder **ICS** suchen.
3. Rechtsklick auf den Link → **Link-Adresse kopieren** (nicht die Datei herunterladen).

## Einrichten

1. HasOS über HACS auf **v2.2.0** (oder neuer) aktualisieren und **Home Assistant neu starten**.
2. **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS**.
   - Ist HasOS schon eingerichtet (Pakete), geht es direkt zum Abfallkalender.
   - Sonst im Menü **Abfallkalender** wählen.
3. **Entsorger** wählen.
   - Aus der Liste: **Ort**, dann **Straße** (bei manchen Straßen noch die **Hausnummer**) → **Absenden**.
   - iCal: Link einfügen, optional einen Namen → **Absenden**. Der Link wird sofort geprüft.
4. Fertig. Es gibt jetzt das Gerät **Abfall** mit Kalender und Sensoren.

Adresse und Link bleiben in deiner Home-Assistant-Konfiguration. Für mehrere Adressen den Abfallkalender einfach noch einmal hinzufügen (die Entitäten bekommen dann `_2` angehängt).

**Abfallarten wählen:** Einstellungen → Geräte & Dienste → HasOS → beim Eintrag „Abfallkalender …“ **Konfigurieren**. Standardmäßig sind alle Arten an, die der Entsorger nicht selbst ausblendet (beim ZAW sind z. B. die wöchentlichen Restmüll-Container aus).

## Entitäten

| Entität | Zustand | Attribute |
|---|---|---|
| `calendar.abfall` | an am Abfuhrtag | ganztägige Termine: Titel = Abfallart, Ort = Straße, Beschreibung = Name beim Entsorger |
| `sensor.abfall_nachste_abholung` | Datum der nächsten Abfuhr | `arten`, `farben`, `tage`, `text` (z. B. „Morgen: Biotonne, Gelber Sack“) |
| `sensor.abfall_<art>` | nächster Termin dieser Tonne, z. B. `sensor.abfall_biotonne` | `art`, `farbe`, `tage`, `text`, `termine` (die nächsten 5) |

Je Abfallart gibt es einen Sensor. Lange Namen des Entsorgers werden gekürzt („Restmüll Tonnen und Container 14-täglich“ → „Restmüll“). Bei iCal heißen die Sensoren wie die Termine im Kalender.

Die Termine werden alle 12 Stunden abgefragt. Ein Termin von heute bleibt bis Mitternacht sichtbar.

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
| Entsorger | Einrichtung | ZAW Darmstadt-Dieburg | Entsorger aus der Liste oder „eigene iCal-Adresse“ |
| Ort | Einrichtung | – | Gemeinde beim gewählten Entsorger |
| Straße | Einrichtung | – | Straße (bestimmt den Abfuhrbezirk) |
| Hausnummer | Einrichtung | – | nur, wenn eine Straße in mehreren Bezirken liegt |
| iCal-Adresse | Einrichtung | – | Link zum Kalender-Export des Entsorgers (`https://…` oder `webcal://…`) |
| Name | Einrichtung (iCal) | – | optional, nur für den Eintragsnamen |
| Abfallarten | Konfigurieren | alle, die der Entsorger nicht ausblendet | Welche Abfuhren Kalender und Sensoren zeigen |

## Vorschau

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300"> | <img src="images/popup.png" width="520"> |

Die Bilder zeigen die Kalender-Karte mit Beispieldaten (ausgedachte Adresse).

## Changelog

- **1.1.0** (HasOS 2.2.0): Entsorger wählbar: 22 Entsorger mit derselben Schnittstelle wie der ZAW (u. a. MyMüll.de mit vielen Städten und Kreisen) plus „eigene iCal-Adresse“ für alle anderen. Hausnummer-Auswahl, wenn eine Straße in mehreren Bezirken liegt. Bestehende ZAW-Einträge laufen unverändert weiter.
- **1.0.0** (HasOS 2.1.0): Abfallkalender für den ZAW Darmstadt-Dieburg: Einrichtung über Ort und Straße, `calendar.abfall`, Sensor „Nächste Abholung“ und ein Sensor je Abfallart, Abfallarten in den Optionen wählbar.
