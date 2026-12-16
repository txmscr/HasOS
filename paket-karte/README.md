# Paket-Karte (`custom:paket-karte`)

Eine eigene Home-Assistant-Karte für Paketsendungen im Stil der anderen HasOS-Karten. Die Kachel zeigt nur zwei Zahlen: wie viele Pakete **versendet** und wie viele **in Zustellung** sind. Ein Klick öffnet ein Pop-up mit allen Paketen, und jedes Paket hat ein eigenes Detail-Pop-up mit Liefertag, Fortschritt und Sendungsverlauf.

**Aktuelle Version:** 1.1.0

> **Wichtig: Diese Karte braucht eine zweite Integration.**
> Die Pakete kommen aus der HACS-Integration **[Paket Tracker](https://github.com/SoerenKaiser99/parcel_tracker)** (`parcel_tracker`). Sie liest Versand- und Zustellmails (Amazon, DHL, DPD, GLS, Hermes, UPS, eBay …) aus deinem Postfach und legt für jedes Paket einen Sensor `sensor.paket_…` an. Ohne diese Integration zeigt die Karte „Keine Pakete gefunden“. Die Einrichtung steht unten unter [Voraussetzung: Paket Tracker](#voraussetzung-paket-tracker).

## Schnellstart

Paket Tracker eingerichtet und HasOS über HACS installiert? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Paket-Karte“ suchen **oder** **Manuell** wählen und diesen Code einfügen:

```yaml
type: custom:paket-karte
name: Pakete
```

Entitäten musst du nicht eintragen. Die Karte findet alle `sensor.paket_…` von selbst.

## Funktionen

- **Kachel**
  - Nur zwei Zahlen: **Versendet** (Blau) und **In Zustellung** (Orange), aktive Gruppen leuchten in ihrer Farbe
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

## Voraussetzung: Paket Tracker

### 1. Integration über HACS installieren

Paket Tracker ist nicht im Standard-Katalog von HACS, du trägst ihn als benutzerdefiniertes Repository ein:

1. **HACS** öffnen → oben rechts **⋮** → **Benutzerdefinierte Repositories**
2. Repository: `https://github.com/SoerenKaiser99/parcel_tracker` · Typ: **Integration** → **Hinzufügen**
3. In HACS nach **Paket Tracker** suchen → **Herunterladen**
4. **Home Assistant neu starten** (Einstellungen → System → Neustart)
5. **Einstellungen → Geräte & Dienste → Integration hinzufügen** → „Paket Tracker“

Paket Tracker braucht mindestens Home Assistant 2025.10.

### 2. Gmail vorbereiten

- **IMAP einschalten:** Gmail im Browser → Zahnrad → **Alle Einstellungen aufrufen** → **Weiterleitung und POP/IMAP** → **IMAP aktivieren** → **Änderungen speichern**
- **App-Passwort erstellen:** [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (dafür muss die Bestätigung in zwei Schritten an sein) → Name z. B. „Home Assistant“ → **Erstellen**. Das Passwort hat 16 Buchstaben. Dein normales Gmail-Passwort funktioniert **nicht**.

### 3. E-Mail-Import eintragen

**Einstellungen → Geräte & Dienste → Paket Tracker → Konfigurieren → E-Mail-Import:**

| Feld | Wert |
|---|---|
| E-Mail-Import aktiv | an |
| IMAP-Server | `imap.gmail.com` |
| Port | `993` |
| Verbindung | Verschlüsselt (TLS, Standard) |
| Benutzername | deine Gmail-Adresse |
| Passwort | das App-Passwort, **ohne Leerzeichen** |
| Ordner | `INBOX` (oder ein eigenes Gmail-Label, z. B. `Pakete`) |
| Verarbeitete Mails in Ordner verschieben | aus, wenn die Mails im Posteingang bleiben sollen |
| Postfach abfragen alle | `5` Minuten |

Gut zu wissen:

- Gelesen werden nur **ungelesene** Mails. Eine Versandmail, die du schon geöffnet hast, bevor Home Assistant sie abgeholt hat, wird übersprungen. In dem Fall die Mail wieder als ungelesen markieren.
- Mails, die die Integration gelesen hat, sind danach in Gmail als gelesen markiert.
- Meldung **„Der Mailserver ist nicht erreichbar“** obwohl Server und Port stimmen: Fast immer ist IMAP in Gmail aus oder es wurde das normale Passwort statt des App-Passworts eingetragen.

## Installation

### Über HACS (empfohlen)

Die Paket-Karte ist Teil des HasOS-Pakets. Wenn du HasOS schon über HACS installiert hast, kommt sie mit dem nächsten Update. Sonst siehe [Installation über HACS](../README.md#installation-über-hacs-empfohlen) in der Haupt-README. Danach Strg + F5 im Browser.

### Manuell

1. `paket-karte.js` nach `/config/www/paket-karte.js` kopieren
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/paket-karte.js?v=1.1.0`
   - Typ: **JavaScript-Modul**
3. Browser mit Strg + F5 neu laden

Bei jedem Update die Zahl hinter `?v=` erhöhen. Wenn du HasOS über HACS nutzt, die manuelle Ressource bitte entfernen.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:paket-karte
name: Pakete
icon: mdi:package-variant-closed
entity_prefix: sensor.paket_
count_announced: true          # „Angekündigt“ bei Versendet mitzählen
show_next: true                # „Kommt heute“ / „Nächstes: …“ unter dem Namen
show_delivered: true
show_outgoing: true
show_cancelled: false
hide_gifts: false
bg_type: standard              # standard | color | image
bg_color: [40, 44, 52]         # nur bei bg_type: color
bg_image: /local/pakete.jpg    # nur bei bg_type: image
bg_dim: 40                     # 0–90 %, nur bei bg_type: image
bg_popup: false                # Hintergrund auch im Pop-up
gradient: true
gradient_mode: status          # status | akzent | eigene
gradient_color: [91, 155, 213] # nur bei gradient_mode: eigene
gradient_position: oben_rechts # oben_rechts | oben_links | unten_rechts | unten_links | oben | unten | mitte
gradient_strength: 30
accent_color: '#e8c766'        # Symbolfarbe
shipped_color: '#5b9bd5'
delivery_color: '#e8a33d'
pickup_color: '#a77fd8'
delivered_color: '#6dbf94'
problem_color: '#d65454'
block_hintergrund: farbe       # standard | farbe – gilt für alle Blöcke
block_farbe: '#1e3a5f'         # nur bei block_hintergrund: farbe
block_deckkraft: 90            # 0–100 %, nur bei block_hintergrund: farbe
akzent: farbe                  # standard | farbe
akzent_farbe: '#4caf50'        # aktiver Filter und „Verfolgen“-Knopf
```

## Optionen

| Option | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | string | `Pakete` | Name auf der Kachel und im Pop-up |
| `icon` | string | `mdi:package-variant-closed` | Symbol |
| `entity_prefix` | string | `sensor.paket_` | Nur ändern, wenn du die Sensoren umbenannt hast |
| `count_announced` | bool | `true` | Pakete mit Status „Angekündigt“ bei „Versendet“ mitzählen |
| `show_next` | bool | `true` | Nächsten Liefertag unter dem Namen zeigen |
| `show_delivered` | bool | `true` | Zugestellte Pakete im Pop-up zeigen |
| `show_outgoing` | bool | `true` | Von dir verschickte Pakete im Pop-up zeigen |
| `show_cancelled` | bool | `false` | Stornierte Bestellungen im Pop-up zeigen |
| `hide_gifts` | bool | `false` | Als Geschenk markierte Pakete ausblenden |
| `bg_type` | `standard` / `color` / `image` | `standard` | Hintergrund der Kachel |
| `bg_color` | Farbe | – | Hintergrundfarbe bei `bg_type: color` |
| `bg_image` | string | – | Bild-URL bei `bg_type: image` (z. B. `/local/pakete.jpg`) |
| `bg_dim` | Zahl (0–90, %) | `40` | Bild abdunkeln |
| `bg_popup` | bool | `false` | Hintergrund auch im Pop-up verwenden |
| `gradient` | bool | `true` | Farbverlauf anzeigen |
| `gradient_mode` | `status` / `akzent` / `eigene` | `status` | Farbe des Verlaufs: nach Status, Symbolfarbe oder eigene Farbe |
| `gradient_color` | Farbe | – | Eigene Verlaufsfarbe |
| `gradient_position` | string | `oben_rechts` | Position des Verlaufs |
| `gradient_strength` | Zahl (0–100, %) | `30` | Stärke des Verlaufs |
| `accent_color` | Farbe | `#e8c766` | Symbolfarbe (Kreis oben links, wenn Pakete unterwegs sind) |
| `shipped_color` | Farbe | `#5b9bd5` | Farbe „Versendet“ |
| `delivery_color` | Farbe | `#e8a33d` | Farbe „In Zustellung“ |
| `pickup_color` | Farbe | `#a77fd8` | Farbe „Abholbereit“ |
| `delivered_color` | Farbe | `#6dbf94` | Farbe „Zugestellt“ |
| `problem_color` | Farbe | `#d65454` | Farbe „Problem“ |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund aller Blöcke auf einmal: Zahlen auf der Kachel, Paketzeilen und alle Kästen im Paket-Pop-up |
| `block_farbe` | Farbe | `#2c2c2e` | Block-Farbe bei `block_hintergrund: farbe` (`#hex`, `rgba(…)` oder `[r, g, b]`), bei hellen Farben wird die Schrift dunkel |
| `block_deckkraft` | Zahl (0–100, %) | `100` | Deckkraft der Block-Farbe |
| `akzent` | `standard` / `farbe` | `standard` | `standard` (Creme) oder `farbe` |
| `akzent_farbe` | Farbe | `#efeae2` | Akzentfarbe für den aktiven Filter und den „Verfolgen“-Knopf, die Schrift darauf passt sich an |

Farben gehen als `'#hex'`, `rgba(…)` oder `[r, g, b]` (so speichert sie der visuelle Editor).

## Vorschau

| Kachel | Pop-up | Paket-Pop-up |
|---|---|---|
| <img src="images/kachel.png" width="260"> | <img src="images/popup.png" width="260"> | <img src="images/paket.png" width="260"> |

**Eigene Farben** (links Block-Farbe Dunkelblau mit Akzent Grün, rechts helle Blöcke mit Akzent Lila):

| Dunkle Blöcke | Helle Blöcke |
|---|---|
| <img src="images/vorschau-blau-gruen.png" width="380"> | <img src="images/vorschau-hell-lila.png" width="380"> |

Die Vorschaubilder sind mit Testpaketen erzeugt.

## Changelog

### 1.1.0

- Neu: **Farben für alle Blöcke** wie bei Drucker- und Energie-Fluss-Karte: `block_hintergrund`, `block_farbe`, `block_deckkraft`
- Neu: **Akzentfarbe** (`akzent`, `akzent_farbe`) für den aktiven Filter und den „Verfolgen“-Knopf
- Helle Block-Farben schalten die Schrift automatisch auf dunkel
- Aufnahme ins HasOS-Paket (HACS)

### 1.0.0

- Erste Version: Kachel mit „Versendet“ und „In Zustellung“, Pop-up mit allen Paketen, Paket-Pop-up mit Verlauf und Aktionen
