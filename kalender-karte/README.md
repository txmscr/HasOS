# Kalender-Karte (`custom:kalender-karte`)

Eine eigene Home-Assistant-Karte für deine Termine, z. B. aus dem **Google Kalender**. Die Kachel zeigt die nächsten Termine, nach Tag gruppiert. Ein Klick öffnet ein Pop-up mit der Monatsansicht, der Tagesliste und den Details jedes Termins. Neue Termine legst du direkt im Pop-up an.

**Aktuelle Version:** 1.0.0

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Kalender-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen.

```yaml
type: custom:kalender-karte
name: Kalender
kalender:
  - entity: calendar.privat
    farbe: "#4f9dff"
```

## Google Kalender einbinden

Die Karte liest jede `calendar.*`-Entität. Für den Google Kalender brauchst du **keine HACS-Integration**, sondern eine der beiden offiziellen Integrationen von Home Assistant:

### Weg A: Google Calendar (empfohlen, lesen und Termine anlegen)

1. **Google Cloud Console** öffnen (console.cloud.google.com) → neues Projekt anlegen, z. B. „Home Assistant“.
2. **APIs & Dienste → Bibliothek** → „Google Calendar API“ suchen → **Aktivieren**.
3. **Google Auth Platform / OAuth-Zustimmungsbildschirm**: App-Name eintragen, Zielgruppe **Extern**, deine E-Mail als Kontakt. Danach die App **veröffentlichen** („In Produktion“), sonst läuft die Anmeldung nach 7 Tagen ab.
4. **Clients → Client erstellen** → Typ **Webanwendung** → bei „Autorisierte Weiterleitungs-URIs“ `https://my.home-assistant.io/redirect/oauth` eintragen → **Erstellen**. Client-ID und Client-Schlüssel notieren.
5. In Home Assistant: **Einstellungen → Geräte & Dienste → Integration hinzufügen → „Google Calendar“**.
6. Client-ID und Client-Schlüssel eingeben, mit deinem Google-Konto anmelden und den Zugriff erlauben (Zugriff: **Lesen/Schreiben**, damit „+ Termin“ funktioniert).
7. Jeder deiner Google-Kalender erscheint als eigene Entität, z. B. `calendar.max_mustermann_gmail_com`. Diese Entitäten im Editor der Karte auswählen.

Anleitung von Home Assistant: <https://www.home-assistant.io/integrations/google/>

### Weg B: Remote Calendar (schnell, nur lesen)

1. Im Google Kalender (Browser) → Zahnrad → **Einstellungen** → links deinen Kalender wählen → **Kalender integrieren** → **Privatadresse im iCal-Format** kopieren.
2. In Home Assistant: **Einstellungen → Geräte & Dienste → Integration hinzufügen → „Remote Calendar“** → Name und die kopierte Adresse eintragen.

Nachteile: nur lesen (kein „+ Termin“), und Home Assistant lädt den Kalender standardmäßig nur alle 24 Stunden neu. Die iCal-Adresse ist geheim, gib sie nicht weiter.

## Funktionen

- **Kachel**
  - Nächste Termine (Anzahl einstellbar), gruppiert nach „Heute“, „Morgen“, „Übermorgen“ und Datum
  - Farbbalken je Kalender, Uhrzeit oder „Ganztägig“, optional der Ort
  - Laufender Termin hervorgehoben mit „Läuft · noch 25 Min.“
  - Oben „Heute noch X Termine“ und das heutige Datum
- **Pop-up**
  - Monatsansicht (Montag bis Sonntag) mit Blättern und „Heute“-Knopf
  - Ganztägige und mehrtägige Termine als farbige Balken, andere mit Uhrzeit
  - Tag anklicken → Tagesliste daneben mit Zeit, Kalender und Ort
  - Termin anklicken → Detail-Pop-up mit Zeitraum, Ort (Link zu Google Maps), Kalender und Beschreibung
  - **+ Termin**: neuen Termin anlegen (Titel, Kalender, ganztägig, Beginn/Ende, Ort, Beschreibung), nur bei Kalendern, die das unterstützen
  - Kalender-Filter oben, um einzelne Kalender ein- und auszublenden
  - Auf dem Handy: Pop-up von unten, Monat mit farbigen Punkten statt Text
- **Farben** wie bei den anderen HasOS-Karten: Kachel-/Pop-up-Hintergrund, Block-Hintergrund und Akzentfarbe
- **Visueller Editor** mit Kalender-Auswahl, Farbe je Kalender und Sortierung

## Installation

1. Lade [`kalender-karte.js`](kalender-karte.js) herunter.
2. Kopiere die Datei nach **`/config/www/`**.
3. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/kalender-karte.js?v=1.0.0`
   - Ressourcentyp: **JavaScript-Modul**
4. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
5. Karte hinzufügen: **+ Karte hinzufügen → „Kalender-Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `KALENDER-KARTE v1.0.0`.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:kalender-karte
name: Familienkalender
icon: mdi:calendar-month
kalender:
  - entity: calendar.familie
    name: Familie
    farbe: "#4f9dff"
  - entity: calendar.arbeit
    name: Arbeit
    farbe: "#ff8a3d"
  - entity: calendar.feiertage
    name: Feiertage
    farbe: "#34c759"
anzahl: 5
tage: 14
ort_zeigen: true
termin_erstellen: true
tagesliste: rechts          # rechts | links
popup_breite: 1150
kachel_hintergrund: standard   # standard | farbe | bild
kachel_farbe: "#1c1c1e"
kachel_bild: /local/kalender.jpg
kachel_abdunkeln: 45
popup_hintergrund: standard    # standard | farbe | bild
popup_farbe: "#1c1c1e"
popup_bild: /local/kalender.jpg
popup_abdunkeln: 55
block_hintergrund: standard    # standard | farbe
block_farbe: "#2c2c2e"
block_deckkraft: 100
akzent: standard               # standard | farbe
akzent_farbe: "#f1ede4"
```

## Optionen

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | `Kalender` | Name auf der Kachel und im Pop-up |
| `icon` | Symbol | `mdi:calendar-month` | Symbol oben links |
| `kalender` | Liste | – | Die Kalender (siehe unten), **Pflicht** |
| `anzahl` | Zahl (1–20) | `5` | Wie viele Termine die Kachel zeigt |
| `tage` | Zahl (1–365) | `14` | Wie viele Tage im Voraus die Kachel sucht |
| `ort_zeigen` | Ja/Nein | `true` | Ort hinter der Uhrzeit auf der Kachel |
| `termin_erstellen` | Ja/Nein | `true` | Knopf „+ Termin“ im Pop-up (nur bei Kalendern, die Anlegen unterstützen) |
| `tagesliste` | `rechts` / `links` | `rechts` | Seite der Tagesliste neben dem Monat |
| `popup_breite` | Zahl (px) | `1150` | Maximale Breite des Pop-ups |
| `kachel_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund der Kachel |
| `kachel_farbe` | Farbe | `#1c1c1e` | bei `farbe` |
| `kachel_bild` | URL | – | bei `bild`, z. B. `/local/kalender.jpg` |
| `kachel_abdunkeln` | Zahl (0–95, %) | `45` | Abdunkeln des Kachel-Bildes |
| `popup_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund des Pop-ups |
| `popup_farbe` | Farbe | `#1c1c1e` | bei `farbe` |
| `popup_bild` | URL | – | bei `bild` |
| `popup_abdunkeln` | Zahl (0–95, %) | `55` | Abdunkeln des Pop-up-Bildes |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke und Termin-Zeilen |
| `block_farbe` | Farbe | `#2c2c2e` | bei `farbe` |
| `block_deckkraft` | Zahl (0–100, %) | `100` | Deckkraft der Block-Farbe |
| `akzent` | `standard` / `farbe` | `standard` | Akzentfarbe (Standard Creme) |
| `akzent_farbe` | Farbe | `#f1ede4` | Färbt Symbol, „Heute“, laufenden Termin, gewählten Tag, aktive Filter und „+ Termin“ |

### Einträge unter `kalender`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `entity` | Entität (`calendar`) | – | Der Kalender |
| `name` | Text | Name der Entität | Anzeigename im Filter und in der Tagesliste |
| `farbe` | Farbe | automatisch | Farbe der Termine dieses Kalenders |

## Vorschau

**Kachel**

![Kachel](images/kachel.png)

**Pop-up mit Monatsansicht**

![Pop-up](images/popup.png)

**Termin-Details**

![Termin](images/popup-termin.png)

**Neuer Termin**

![Neuer Termin](images/popup-neu.png)

**Eigene Farben (Akzent Blau, blaue Blöcke)**

![Blau](images/vorschau-blau.png)

**Handy**

![Handy](images/popup-handy.png)

*Vorschaubilder mit Beispieldaten im Browser erzeugt.*

## Changelog

### 1.0.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.0.0
- Erste Version: Kachel mit anstehenden Terminen, Pop-up mit Monatsansicht, Tagesliste, Termin-Details, neuem Termin und Kalender-Filter, Farboptionen, visueller Editor
