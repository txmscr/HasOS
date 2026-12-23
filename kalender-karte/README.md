# Kalender-Karte (`custom:kalender-karte`)

Eine eigene Home-Assistant-Karte für deine Termine, z. B. aus dem **Google Kalender**. Die Kachel zeigt die nächsten Termine, nach Tag gruppiert. Ein Klick öffnet ein Pop-up mit der Monatsansicht, der Tagesliste und den Details jedes Termins. Neue Termine legst du direkt im Pop-up an.

**Aktuelle Version:** 1.8.4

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
   - URL: `/local/kalender-karte.js?v=1.7.2`
   - Ressourcentyp: **JavaScript-Modul**
4. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
5. Karte hinzufügen: **+ Karte hinzufügen → „Kalender-Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `KALENDER-KARTE v1.2.1`.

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
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |

### Einträge unter `kalender`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `entity` | Entität (`calendar`) | – | Der Kalender |
| `name` | Text | Name der Entität | Anzeigename im Filter und in der Tagesliste |
| `farbe` | Farbe | automatisch | Farbe der Termine dieses Kalenders |

## Farben

Im Editor unter **Farben**, bei allen HasOS-Karten gleich aufgebaut: Kachel, Farbverlauf, Pop-up, Blöcke im Pop-up, Akzentfarbe. Farben gehen als `#hex`, `rgb(…)` oder `[r, g, b]`. Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim Speichern im Editor umgestellt.

```yaml
kachel_hintergrund: standard   # standard | farbe | bild
kachel_farbe: "#1c1c1e"        # nur bei farbe
kachel_bild: /local/bild.jpg   # nur bei bild
kachel_abdunkeln: 40
verlauf: true
verlauf_modus: standard        # standard | eigene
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
| `verlauf_modus` | `standard` (Akzentfarbe) / `eigene` | `standard` | Farbe des Scheins |
| `verlauf_farbe` | Farbe | – | bei `eigene` |
| `verlauf_staerke` | 0–100 % | `30` | Stärke, 30 = wie alle HasOS-Karten |
| `verlauf_position` | `oben_rechts` / `oben_links` / `oben` / `mitte` / `unten` / `unten_rechts` / `unten_links` | `oben_rechts` | Ecke, aus der der Schein kommt |
| `popup_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund des Pop-ups |
| `popup_farbe` / `popup_bild` / `popup_abdunkeln` | wie bei der Kachel | `55` (Abdunkeln) | bei `farbe` bzw. `bild` |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Termin-Zeilen auf der Kachel und die Blöcke im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe, färbt Kalender-Symbol, „Heute“, laufenden Termin, gewählten Tag, aktive Filter und den „+ Termin“-Knopf |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:kalender-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:kalender-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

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

### 1.8.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.8.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.8.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.8.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.8.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen.

### 1.7.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.7.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.7.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.6.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.5.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.4.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.3.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.3.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.3.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.2.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.2.0
- Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit

### 1.1.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`

### 1.0.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.0.0
- Erste Version: Kachel mit anstehenden Terminen, Pop-up mit Monatsansicht, Tagesliste, Termin-Details, neuem Termin und Kalender-Filter, Farboptionen, visueller Editor
