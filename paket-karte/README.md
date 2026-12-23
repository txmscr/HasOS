# Paket-Karte (`custom:paket-karte`)

Eine eigene Home-Assistant-Karte für Paketsendungen im Stil der anderen HasOS-Karten. Die Kachel zeigt nur zwei Zahlen: wie viele Pakete **versendet** und wie viele **in Zustellung** sind. Ein Klick öffnet ein Pop-up mit allen Paketen, und jedes Paket hat ein eigenes Detail-Pop-up mit Liefertag, Fortschritt und Sendungsverlauf. Im Tab **Bestellungen** stehen alle Bestellungen aus deinen Bestellbestätigungen mit ihren Paketen.

**Aktuelle Version:** 1.17.4 (ab HasOS 2.23.0)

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
- **Bestellungen** (Tab im Pop-up, abschaltbar mit `show_orders: false`)
  - Jede Bestellbestätigung aus dem E-Mail-Import wird eine Bestellung: Shop, Bestellnummer, Artikel mit Menge und Preis, Summe, Datum (z. B. „Vielen Dank für Ihre Bestellung“ von notebooksbilliger.de oder Amazon)
  - Pakete werden automatisch zugewiesen: Amazon-, eBay-, AliExpress- und Eventim-Bestellungen über ihre eigenen Einträge, alle anderen über die Bestellnummer in der Versandmail (oder die Versandmail des Shops, wenn nur eine Bestellung ohne Paket offen ist)
  - Von Hand zuweisen: in der Bestellung **Paket zuweisen**, im Paket-Pop-up die Kachel **Bestellung**; mit dem Ketten-Knopf nimmst du ein Paket wieder heraus
  - Sind alle Pakete einer Bestellung zugestellt, ist sie **abgeschlossen** (bleibt 30 Tage unter „Abgeschlossen“). Von Hand abschließen, wieder öffnen oder entfernen geht auch
  - Optional als Zähler auf der Kachel: `bestellungen` (offene Bestellungen)
- **Farben für alle Blöcke auf einmal:** eine Block-Farbe (mit Deckkraft) und eine Akzentfarbe, wie bei Drucker- und Energie-Fluss-Karte. Bei hellen Farben wird die Schrift automatisch dunkel.
- Visueller Editor für alle Optionen

## Paketverfolgung in der HasOS-Integration

- Liest neue Mails aus einem IMAP-Ordner (Standard `INBOX`) und erkennt Versand-, Zustell- und Abholmails. Auf Wunsch bleiben die Mails dabei ungelesen.
- Ein Sensor pro Paket (`sensor.paket_…`) mit Status, Liefertag, Zeitfenster, Standort, Abholpunkt, Zoll und Sendungsverlauf
- Sammel-Sensoren `sensor.pakete_heute` und `sensor.pakete_unterwegs`
- Live-Abfrage bei DPD, GLS, Hermes und UPS. **DHL auch ohne API-Key:** ohne Key (oder wenn DHL den Key ablehnt) fragt HasOS die öffentliche Sendungsverfolgung von dhl.de ab. Das ist keine offizielle Schnittstelle: DHL kann sie jederzeit ändern oder sperren, dann fehlt nur der DHL-Live-Status, die Mails kommen weiter an. Mit kostenlosem API-Key (developer.dhl.com) wird die offizielle API genutzt
- `sensor.bestellungen`: Zahl der offenen Bestellungen, alle Bestellungen im Attribut `orders` (nicht im Verlauf gespeichert). Mit „Namen ausblenden“ und bei Geschenken stehen dort keine Artikelnamen
- Dienste unter `hasos.*`: `refresh`, `add_parcel`, `remove_parcel`, `rename_parcel`, `mark_delivered`, `set_tracking_number`, `set_outgoing`, `set_gift`, `set_owner`, `order_link_parcel`, `order_unlink_parcel`, `order_set_done`, `order_remove`, `rescan_mail`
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
zaehler:                       # Zähler auf der Kachel
  - shipped                    # shipped | delivery | pickup | delivered | problem | unterwegs | bestellungen
  - delivery
zaehler_reihenfolge: []        # Reihenfolge der Kacheln, z. B. [delivery, shipped]; leer = Standard
count_announced: true          # „Angekündigt“ bei Versendet mitzählen
show_stops: false              # Zustellstopps in der Kachel „In Zustellung“ (ab 1.16.0)
show_next: true                # „Kommt heute“ / „Nächstes: …“ unter dem Namen
show_delivered: true
show_outgoing: true
show_cancelled: false
hide_gifts: false
show_orders: true              # Tab „Bestellungen“ im Pop-up
show_done_orders: true         # abgeschlossene Bestellungen zeigen
orders_entity: sensor.bestellungen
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
| `zaehler` | Liste | `[shipped, delivery]` | Zähler auf der Kachel und im Pop-up-Kopf: `shipped` (Versendet), `delivery` (In Zustellung), `pickup` (Abholbereit), `delivered` (Zugestellt), `problem` (Problem), `unterwegs` (alle offenen), `bestellungen` (offene Bestellungen, öffnet den Tab Bestellungen). 1–7 Stück; ab 3 nebeneinander ohne Symbol, bei 4 zwei Reihen |
| `zaehler_reihenfolge` | Liste | leer (Standard-Reihenfolge) | Reihenfolge der Kacheln, z. B. `[delivery, shipped]`. Im Editor per Ziehen oder Pfeilen. Nicht genannte Kacheln folgen in der Standard-Reihenfolge |
| `count_announced` | bool | `true` | Pakete mit Status „Angekündigt“ bei „Versendet“ mitzählen |
| `show_stops` | bool | `false` | Zustellstopps (DHL) zusätzlich in der Kachel „In Zustellung“ zeigen; im Paket-Pop-up stehen sie immer |
| `show_next` | bool | `true` | Nächsten Liefertag unter dem Namen zeigen |
| `show_delivered` | bool | `true` | Zugestellte Pakete im Pop-up zeigen |
| `show_outgoing` | bool | `true` | Von dir verschickte Pakete im Pop-up zeigen |
| `show_cancelled` | bool | `false` | Stornierte Bestellungen im Pop-up zeigen |
| `hide_gifts` | bool | `false` | Als Geschenk markierte Pakete ausblenden (auch Bestellungen mit Geschenk) |
| `show_orders` | bool | `true` | Tab „Bestellungen“ im Pop-up zeigen |
| `show_done_orders` | bool | `true` | Abgeschlossene Bestellungen zeigen (bleiben 30 Tage) |
| `orders_entity` | Entität | `sensor.bestellungen` | Sensor mit den Bestellungen (ab HasOS 2.12.0) |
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

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:paket-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:paket-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

| Kachel | Pop-up | Paket-Pop-up |
|---|---|---|
| <img src="images/kachel.png" width="260"> | <img src="images/popup.png" width="260"> | <img src="images/paket.png" width="260"> |

**Bestellungen** (Liste, eine Bestellung mit zwei Paketen, Paket einer Bestellung zuweisen):

| Bestellungen | Bestellung | Zuweisen |
|---|---|---|
| <img src="images/bestellungen.png" width="260"> | <img src="images/bestellung.png" width="260"> | <img src="images/bestellung-zuweisen.png" width="260"> |

**Eigene Farben** (links Block-Farbe Dunkelblau mit Akzent Grün, rechts helle Blöcke mit Akzent Lila):

| Dunkle Blöcke | Helle Blöcke |
|---|---|
| <img src="images/vorschau-blau-gruen.png" width="380"> | <img src="images/vorschau-hell-lila.png" width="380"> |

**Eigene Zähler** (`zaehler: [delivery, delivered, problem]`):

<img src="images/vorschau-zaehler.png" width="380">

Die Vorschaubilder sind mit Testpaketen erzeugt.

## Changelog

### 1.17.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.17.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.17.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.17.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.17.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Roter Rahmen und Hinweis bei Paketen mit Problem.

### 1.16.0 (HasOS 2.23.0)
- Neu: Bei DHL-Paketen **In Zustellung** zeigt das Paket-Pop-up neben dem Zeitfenster, wie viele Zustellstopps der Fahrer noch vor deinem Paket hat („Noch 20 Zustellstopps“, bei großen Zahlen „Noch mehr als 20“). Die Zahl kommt aus der Live-Verfolgung von dhl.de, wie in der DHL-App, und erscheint nur, wenn DHL sie nennt. Dafür muss die Postleitzahl des Pakets bekannt sein (steht meist in der Versandmail). Neue Sensor-Attribute `stops_away` und `stops_min`. Wahlweise auch in der Kachel unter „In Zustellung“: Haken „Zustellstopps in der Kachel zeigen“ im Editor (`show_stops`, Standard aus).

<img src="images/zustellstopps-popup.png" width="380"> <img src="images/zustellstopps-kachel.png" width="380">

Die Vorschaubilder sind mit Testdaten erzeugt (Symbole fehlen dort).

### 1.15.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.15.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.15.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.14.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.13.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.12.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.11.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.11.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.11.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.9.0 (HasOS 2.12.2)
- Die **Kacheln** (Versendet, In Zustellung, Zugestellt, Bestellungen …) lassen sich im visuellen Editor per Ziehen (≡) oder Pfeilen **in der Reihenfolge verschieben** (Abschnitt „Reihenfolge der Kacheln“)
- Neue Option `zaehler_reihenfolge`; ohne Angabe bleibt die bisherige Reihenfolge, bestehende Konfigurationen ändern sich nicht
- Nicht in Home Assistant getestet

### Integration (HasOS 2.13.2)
- **AliExpress-Artikel aus der Versandmail:** Der Block „Paketinfos“ (Name, Variante, Menge) wird gelesen und in die Bestellung übernommen, z. B. „2× Steckklemme 2,54 mm … (6Pin, 10Pcs)“. Der Name des Pakets bleibt wie bisher
- Bereits verarbeitete Versandmails liefern die Artikel beim Knopf „Postfach neu einlesen“ nach
- Nicht in Home Assistant getestet

### Integration (HasOS 2.13.1)
- **Artikelname statt Artikelnummer:** Steht unter dem Namen „Artikelnummer: …“, zeigt die Bestellung jetzt den Namen. Schon angelegte Bestellungen, die nur Nummern zeigen, bekommen den Namen beim nächsten Lesen der Mail (Knopf „Postfach neu einlesen“)
- **Artikel aus dem Paket:** Nennt keine Bestellmail die Artikel (z. B. AliExpress), übernimmt die Bestellung die Artikel aus der Versandmail oder den Namen des zugewiesenen Pakets. Kommt später eine Mail mit Artikelliste, ersetzt sie diese; echte Artikel werden nie überschrieben
- Nicht in Home Assistant getestet

### 1.10.0 (HasOS 2.13.0)
- Neuer Knopf **„Postfach neu einlesen“** unten im Tab Bestellungen: liest die Mails der letzten 7 Tage noch einmal, auch gelesene. Nichts wird markiert oder verschoben, schon verarbeitete Mails zählen nicht doppelt, **entfernte Bestellungen kommen wieder**
- Integration: neuer Dienst `hasos.rescan_mail` (Option `days`, 1–30, Standard 7), z. B. für eine Automation oder die Entwicklerwerkzeuge
- Hintergrund: Mit „Mails ungelesen lassen“ merkt sich HasOS, bis zu welcher Mail es gelesen hat. Eine ältere Mail nur wieder auf ungelesen zu setzen, reicht deshalb nicht – dafür ist dieser Knopf da
- Mit Testdaten geprüft (pytest), nicht in Home Assistant

### Integration (HasOS 2.12.5 und 2.12.6)
- Diagnose für den Mail-Import: Im Diagnose-Download steht unter `mail_import.last_run_orders`, was der letzte Lauf mit Bestellbestätigungen gemacht hat (nur Zahlen: gelesene Mails, erkannte Bestellmails, neu angelegt, übersprungen, Lesefehler) sowie `orders_total`, `orders_removed_by_user`, `cursor_set`. Dazu eine Protokollzeile „Mail run …“ (nur Zahlen, keine Inhalte)
- **Bestelldatum aus der Mail:** Steht in der Mail „Bestellung 23603169 vom 19. Dezember“, gilt dieser Tag als Bestelldatum (mit der Uhrzeit der Mail), nicht der Zeitpunkt der Verarbeitung
- **Artikel und Summe aus dem Bestelleingang:** Kommen sie aus der ersten Mail („Ihre Bestellung … ist eingegangen“), werden sie der Bestellung auch dann zugeordnet, wenn die Auftragsbestätigung (Artikel nur als PDF) zuerst gelesen wurde; eine spätere Mail ohne Artikel überschreibt nichts. Wichtig: Eine Mail, die du schon geöffnet (gelesen) hast, liest HasOS ohne „Mails ungelesen lassen“ nicht mehr – sie muss ungelesen sein
- Nicht in Home Assistant getestet

### Integration (HasOS 2.12.3 und 2.12.4)
- **Entfernte Bestellung wieder einlesen:** Legst du die Bestätigungsmail nach „Entfernen“ wieder in den Posteingang (und markierst sie ungelesen), wird die Bestellung neu angelegt. Bisher blockierten zwei Dinge das: die Bestellung stand 90 Tage auf der Sperrliste, und die Mail war über ihre Message-ID schon „bekannt“. Beim erneuten Durchlesen des Postfachs (Ersteinrichtung, anderer UIDVALIDITY, einmaliges Nachlesen) bleiben entfernte Bestellungen weiter entfernt
- **Auftragsbestätigung gehört zur selben Bestellung:** Ein Betreff wie „Auftragsbestätigung B1234567 (SHP-12345678)“ wird der Bestellung 12345678 zugeordnet; die Zusatznummer B1234567 wird gemerkt (auch für die Paketzuordnung per Bestellnummer). Es entsteht keine zweite Bestellung
- Hinweis: Bei „Mails ungelesen lassen“ liest HasOS nur **neu eingetroffene** Mails (nach UID). Eine Mail, die du nur wieder als ungelesen markierst, ohne sie zu verschieben, wird dort nicht erneut gelesen – bitte in den Posteingang verschieben oder erneut zustellen
- Nur mit Testdaten geprüft (Bestelllogik), nicht in Home Assistant

### Integration (HasOS 2.12.1)
- Bestellbestätigungen, die vor dem Update eingetroffen sind, werden einmal nachgelesen (bei „Mails ungelesen lassen“ die Mails der letzten Tage; schon verarbeitete Mails zählen nicht doppelt)
- Eine neue Bestellung erscheint sofort in `sensor.bestellungen`, nicht erst bei der nächsten Abfrage
- Weitere Formulierungen erkannt („Ihre Bestellung … ist eingegangen und wird geprüft“)

### 1.8.0 (HasOS 2.12.0)
- Neuer Tab **Bestellungen** im Pop-up: Bestellbestätigungen aus dem E-Mail-Import mit Shop, Bestellnummer, Artikeln, Summe und Datum
- Pakete werden der Bestellung automatisch zugewiesen (Bestellnummer in der Versandmail, Shop-Bestellungen von Amazon & Co.) oder von Hand; sind alle Pakete zugestellt, ist die Bestellung abgeschlossen
- Paket-Pop-up zeigt die Bestellung des Pakets (antippen öffnet sie) oder bietet „Zuweisen“ an
- Neuer Zähler `bestellungen`, neue Optionen `show_orders`, `show_done_orders`, `orders_entity` (Editor-Abschnitt „Bestellungen“)
- Integration: neuer Sensor `sensor.bestellungen`, Dienste `order_link_parcel`, `order_unlink_parcel`, `order_set_done`, `order_remove`; DHL-Sendungsverfolgung auch ohne API-Key (öffentliche Abfrage von dhl.de, inoffiziell)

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
