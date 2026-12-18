# Paket-Karte (`custom:paket-karte`)

Eine eigene Home-Assistant-Karte für Paketsendungen im Stil der anderen HasOS-Karten. Die Kachel zeigt nur zwei Zahlen: wie viele Pakete **versendet** und wie viele **in Zustellung** sind. Ein Klick öffnet ein Pop-up mit allen Paketen, und jedes Paket hat ein eigenes Detail-Pop-up mit Liefertag, Fortschritt und Sendungsverlauf.

**Aktuelle Version:** 1.7.1

> **Die Pakete liefert die HasOS-Integration selbst.** Sie liest Versand- und Zustellmails (Amazon, DHL, DPD, GLS, Hermes, UPS, eBay …) aus deinem Postfach und legt für jedes Paket einen Sensor `sensor.paket_…` an. Eine weitere Integration brauchst du nicht. Du musst nur einmal den E-Mail-Import einrichten, siehe [Gmail einrichten](#gmail-einrichten).

## Schnellstart

HasOS über HACS installiert und den E-Mail-Import eingerichtet? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Paket-Karte“ suchen **oder** **Manuell** wählen und diesen Code einfügen:

```yaml
type: custom:paket-karte
name: Pakete
```

Entitäten musst du nicht eintragen. Die Karte findet alle `sensor.paket_…` von selbst.

## Funktionen

- **Kachel**
  - Zähler frei wählbar (`zaehler`): **Versendet**, **In Zustellung**, **Abholbereit**, **Zugestellt**, **Problem** oder **Unterwegs** (alle offenen). Standard sind Versendet und In Zustellung. Aktive Gruppen leuchten in ihrer Farbe
  - Klick auf eine Zahl öffnet das Pop-up direkt mit dieser Gruppe, Klick auf den Rest mit allen Paketen
  - Unter dem Namen „Kommt heute“ oder „Nächstes: Morgen“ (abschaltbar)
  - Hinweis „Alter Stand“, wenn die letzte Abfrage fehlgeschlagen ist
  - Farbverlauf nach Status, Symbolfarbe oder eigener Farbe; Hintergrund Standard, Farbe oder Bild
  - Größe passt sich automatisch an die Kachel an
- **Pop-up**
  - Alle Pakete nach Gruppen: In Zustellung, Abholbereit, Versendet (nach Liefertag sortiert), Problem, Zugestellt, von dir verschickt, storniert
  - Filter oben mit Anzahl je Gruppe
  - **Aktualisieren** fragt Postfach und alle Pakete sofort ab
  - Jede Zeile mit Logo des Paketdiensts, Liefertag, Zeitfenster, Standort und Fortschrittsbalken
- **Paket-Pop-up** (jedes Paket ist anklickbar)
  - Liefertag mit Zeitfenster und Fortschritt in 5 Schritten
  - Sendungsnummer (Antippen kopiert sie), Paketdienst, Status, Standort, Abholpunkt, Zoll
  - Kompletter Sendungsverlauf
  - Knöpfe: **Verfolgen** (öffnet die Seite des Paketdiensts), **Aktualisieren**, **Erhalten** (fragt vorher nach)
- **Farben für alle Blöcke auf einmal:** eine Block-Farbe (mit Deckkraft) und eine Akzentfarbe, wie bei Drucker- und Energie-Fluss-Karte. Bei hellen Farben wird die Schrift automatisch dunkel.
- Visueller Editor für alle Optionen

## Paketverfolgung in der HasOS-Integration

- Liest neue Mails aus einem IMAP-Ordner (Standard `INBOX`) und erkennt Versand-, Zustell- und Abholmails. Auf Wunsch bleiben die Mails dabei ungelesen.
- Ein Sensor pro Paket (`sensor.paket_…`) mit Status, Liefertag, Zeitfenster, Standort, Abholpunkt, Zoll und Sendungsverlauf
- Sammel-Sensoren `sensor.pakete_heute` und `sensor.pakete_unterwegs`
- Live-Abfrage bei DPD, GLS, Hermes und UPS; DHL optional mit kostenlosem API-Key
- Dienste unter `hasos.*`: `refresh`, `add_parcel`, `remove_parcel`, `rename_parcel`, `mark_delivered`, `set_tracking_number`, `set_outgoing`, `set_gift`, `set_owner`
- Gerätetrigger für Automationen (z. B. „Paket in Zustellung“)

## Gmail einrichten

1. **IMAP einschalten:** Gmail im Browser → Zahnrad → **Alle Einstellungen aufrufen** → **Weiterleitung und POP/IMAP** → **IMAP aktivieren** → **Änderungen speichern**
2. **App-Passwort erstellen:** [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (die Bestätigung in zwei Schritten muss an sein) → Name z. B. „Home Assistant“ → **Erstellen**. Das Passwort hat 16 Buchstaben. Das normale Gmail-Passwort funktioniert **nicht**.
3. **HasOS → Konfigurieren → Einstellungen → E-Mail-Import:**

| Feld | Wert |
|---|---|
| E-Mail-Import aktiv | an |
| IMAP-Server | `imap.gmail.com` |
| Port | `993` |
| Verbindung | Verschlüsselt (TLS, Standard) |
| Benutzername | deine Gmail-Adresse |
| Passwort | das App-Passwort, **ohne Leerzeichen** |
| Ordner | `INBOX` |
| Mails ungelesen lassen | an (empfohlen für das Hauptpostfach) |
| Verarbeitete Mails in Ordner verschieben | aus (Mails bleiben im Posteingang) |
| Postfach abfragen alle | `5` Minuten |

Gut zu wissen:

- **Mails ungelesen lassen an:** HasOS markiert nichts und verschiebt nichts. Neue Mails erkennt es an ihrer Nummer im Postfach, auch wenn du sie vorher schon geöffnet hast. Jede Mail wird nur einmal ausgewertet. Beim ersten Mal liest es die Mails der letzten 7 Tage.
- **Mails ungelesen lassen aus:** Gelesen werden nur **ungelesene** Mails, danach sind sie in Gmail als gelesen markiert. Eine schon geöffnete Versandmail wird übersprungen.
- **„Der Mailserver ist nicht erreichbar“**, obwohl Server und Port stimmen: fast immer ist IMAP in Gmail aus oder es steht das normale Passwort statt des App-Passworts drin.

## Installation

Die Paket-Karte ist Teil von HasOS, siehe [Installation über HACS](../README.md#installation-über-hacs-empfohlen) in der Haupt-README. Eine eigene Ressource brauchst du nicht, die Integration lädt die Karte selbst.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:paket-karte
name: Pakete
icon: mdi:package-variant-closed
entity_prefix: sensor.paket_
zaehler:                       # Zähler auf der Kachel (Reihenfolge fest)
  - shipped                    # shipped | delivery | pickup | delivered | problem | unterwegs
  - delivery
count_announced: true          # „Angekündigt“ bei Versendet mitzählen
show_next: true                # „Kommt heute“ / „Nächstes: …“ unter dem Namen
show_delivered: true
show_outgoing: true
show_cancelled: false
hide_gifts: false
accent_color: '#e8c766'        # Symbolfarbe
shipped_color: '#5b9bd5'
delivery_color: '#e8a33d'
pickup_color: '#a77fd8'
delivered_color: '#6dbf94'
problem_color: '#d65454'
```

## Optionen

| Option | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | string | `Pakete` | Name auf der Kachel und im Pop-up |
| `icon` | string | `mdi:package-variant-closed` | Symbol |
| `entity_prefix` | string | `sensor.paket_` | Nur ändern, wenn du die Sensoren umbenannt hast |
| `zaehler` | Liste | `[shipped, delivery]` | Zähler auf der Kachel und im Pop-up-Kopf: `shipped` (Versendet), `delivery` (In Zustellung), `pickup` (Abholbereit), `delivered` (Zugestellt), `problem` (Problem), `unterwegs` (alle offenen). 1–6 Stück; ab 3 nebeneinander ohne Symbol, bei 4 zwei Reihen |
| `count_announced` | bool | `true` | Pakete mit Status „Angekündigt“ bei „Versendet“ mitzählen |
| `show_next` | bool | `true` | Nächsten Liefertag unter dem Namen zeigen |
| `show_delivered` | bool | `true` | Zugestellte Pakete im Pop-up zeigen |
| `show_outgoing` | bool | `true` | Von dir verschickte Pakete im Pop-up zeigen |
| `show_cancelled` | bool | `false` | Stornierte Bestellungen im Pop-up zeigen |
| `hide_gifts` | bool | `false` | Als Geschenk markierte Pakete ausblenden |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `accent_color` | Farbe | `#e8c766` | Symbolfarbe (Kreis oben links, wenn Pakete unterwegs sind) |
| `shipped_color` | Farbe | `#5b9bd5` | Farbe „Versendet“ |
| `delivery_color` | Farbe | `#e8a33d` | Farbe „In Zustellung“ |
| `pickup_color` | Farbe | `#a77fd8` | Farbe „Abholbereit“ |
| `delivered_color` | Farbe | `#6dbf94` | Farbe „Zugestellt“ |
| `problem_color` | Farbe | `#d65454` | Farbe „Problem“ |

Farben gehen als `'#hex'`, `rgba(…)` oder `[r, g, b]` (so speichert sie der visuelle Editor).

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`. Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim Speichern im Editor umgestellt.

```yaml
kachel_hintergrund: standard   # standard | farbe | bild
kachel_farbe: "#1c1c1e"        # nur bei farbe
kachel_bild: /local/bild.jpg   # nur bei bild
kachel_abdunkeln: 40
verlauf: true
verlauf_modus: standard        # standard | status | eigene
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
| `verlauf_modus` | `standard` (Akzentfarbe) / `status` (Standard bei dieser Karte: In Zustellung / Versendet) / `eigene` | `status` | Farbe des Scheins |
| `verlauf_farbe` | Farbe | – | bei `eigene` |
| `verlauf_staerke` | 0–100 % | `30` | Stärke, 30 = wie alle HasOS-Karten |
| `verlauf_position` | `oben_rechts` / `oben_links` / `oben` / `mitte` / `unten` / `unten_rechts` / `unten_links` | `oben_rechts` | Ecke, aus der der Schein kommt |
| `popup_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund des Pop-ups |
| `popup_farbe` / `popup_bild` / `popup_abdunkeln` | wie bei der Kachel | `55` (Abdunkeln) | bei `farbe` bzw. `bild` |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Zahlen auf der Kachel, Paketzeilen und alle Kästen im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe, färbt aktiven Filter und den „Verfolgen“-Knopf im Paket-Pop-up |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Vorschau

| Kachel | Pop-up | Paket-Pop-up |
|---|---|---|
| <img src="images/kachel.png" width="260"> | <img src="images/popup.png" width="260"> | <img src="images/paket.png" width="260"> |

**Eigene Farben** (links Block-Farbe Dunkelblau mit Akzent Grün, rechts helle Blöcke mit Akzent Lila):

| Dunkle Blöcke | Helle Blöcke |
|---|---|
| <img src="images/vorschau-blau-gruen.png" width="380"> | <img src="images/vorschau-hell-lila.png" width="380"> |

**Eigene Zähler** (`zaehler: [delivery, delivered, problem]`):

<img src="images/vorschau-zaehler.png" width="380">

Die Vorschaubilder sind mit Testpaketen erzeugt.

## Changelog

### 1.7.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.7.0
- Kachel passt sich auch sehr kleinen Größen an: läuft der Inhalt über den Rand, wird er passend verkleinert

### Integration (HasOS 2.6.1)

- Neu im E-Mail-Import: **Mails ungelesen lassen**. HasOS liest neue Mails, ohne sie als gelesen zu markieren oder zu verschieben.

### 1.6.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`. `bg_*` und `gradient_*` funktionieren weiter, die Statusfarben stehen jetzt unter „Statusfarben“

### 1.5.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.5.0
- Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts, statt des grauen Verlaufs. Ist nichts unterwegs, leuchtet der Schein in der Akzentfarbe. `gradient_strength: 30` entspricht genau dem Look der anderen Karten

### 1.4.0

- Neu: **Zähler frei wählbar** (`zaehler`): Versendet, In Zustellung, Abholbereit, Zugestellt, Problem, Unterwegs; im visuellen Editor unter „Anzeige“
- Der Pop-up-Kopf zeigt dieselben Zähler

### 1.3.0

- Pakete kommen jetzt direkt aus der HasOS-Integration (Domain `hasos`), eine eigene Paket-Integration ist nicht mehr nötig
- Erkennt ältere Installationen (`hasos_pakete`) weiterhin

### 1.2.0

- Läuft mit der eigenen Integration **HasOS Pakete** (`hasos_pakete`)

### 1.1.0

- Neu: **Farben für alle Blöcke** wie bei Drucker- und Energie-Fluss-Karte: `block_hintergrund`, `block_farbe`, `block_deckkraft`
- Neu: **Akzentfarbe** (`akzent`, `akzent_farbe`) für den aktiven Filter und den „Verfolgen“-Knopf
- Helle Block-Farben schalten die Schrift automatisch auf dunkel
- Aufnahme ins HasOS-Paket (HACS)

### 1.0.0

- Erste Version: Kachel mit „Versendet“ und „In Zustellung“, Pop-up mit allen Paketen, Paket-Pop-up mit Verlauf und Aktionen
