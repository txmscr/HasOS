# Claude Nutzung Karte

Eigene Home-Assistant-Karte (`custom:claude-nutzung-karte`), die die Nutzung deines Claude-Abos anzeigt: das 5-Stunden-Session-Limit, das Wochenlimit und optional ein drittes Limit (z. B. Woche · Sonnet). Mit Fortschrittsbalken, Plan-Strich, Reset-Countdown, Prognose und einem Pop-up mit Details und Verlaufsgraphen.

**Aktuelle Version:** 1.14.4

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Claude-Nutzung-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:claude-nutzung-karte
title: Claude Nutzung
session_entity: sensor.claude_usage_session_usage
session_reset_entity: sensor.claude_usage_session_reset_time
week_entity: sensor.claude_usage_week_usage
week_reset_entity: sensor.claude_usage_weekly_reset_time
```

## Funktionen

- Kachel mit Titel, Claude-Funken-Symbol und einem Balken pro Limit
- **Plan-Strich**: zeigt, wo du bei gleichmäßigem Verbrauch bis zum Reset stehen würdest
- **Tageslimit im Pop-up** (Wochenlimits): Limit ÷ Tage des Fensters (Woche = 14,3 % pro Tag), heute verbraucht, heute noch frei, Puffer gesamt und ein Balken
- **Reset-Countdown**, z. B. „Reset in 1 Std 50 Min · Mi., 19:29“
- **Prognose**: „Reicht bis zum Reset“ oder „Limit voraussichtlich Do., 23:15“
- Ampelfarben: grün, orange und rot, mit einstellbaren Schwellen
- **Automatische Größenanpassung**: Alles skaliert mit der Kartengröße. Bei wenig Höhe werden zuerst die Prognose-Zeile und dann die Reset-Zeile ausgeblendet.
- **Farbverlauf im Hintergrund**: Farbe nach Status, Symbolfarbe oder eigene Farbe; Position und Stärke einstellbar
- **Farbanpassung** im Editor für alle Farben
- **Pop-up** mit Verbraucht, Übrig, Zeit vergangen, Tempo, Prognose, Reset und einem Verlaufsgraphen über das aktuelle Zeitfenster
- **Fast alles anklickbar:**
  - Prozentzahl auf der Kachel → Verlaufs-Pop-up
  - Werte im Pop-up → Verlaufs-Pop-up oder Details der Entität
  - Graph → großer Verlauf mit Tooltip (Uhrzeit und Wert)
- **Verlaufs-Pop-up** mit den Zeiträumen Fenster, 24 Std, 7 Tage und 30 Tage sowie Minimum, Maximum, Durchschnitt und Anzahl der Resets
- Visueller Editor: Beim Hinzufügen werden die Claude-Sensoren automatisch gesucht

## Voraussetzungen

Die Karte braucht Sensoren mit der Claude-Nutzung in Prozent. Am einfachsten geht das mit der **HasOS-Integration** (ab 2.19.0): **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Claude-Nutzung**, siehe [Anleitung](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-integration) (auch zum Umstieg von der HACS-Integration „Claude Usage“). Sie liefert u. a.:

- Session-Nutzung in % und den Reset-Zeitpunkt der Session
- Wochennutzung (alle Modelle) in % und den Reset-Zeitpunkt der Woche
- Wochennutzung Sonnet in % und deren Reset-Zeitpunkt

Andere Quellen gehen auch, z. B. ccusage-mqtt. Als Reset-Sensor nimmt die Karte einen Zeitstempel oder eine Restzeit in Minuten.

## Installation

1. Kopiere `claude-nutzung-karte.js` nach `/config/www/claude-nutzung-karte.js`, z. B. mit dem File Editor oder über Samba.
   Wenn du den Ordner `www` neu angelegt hast, starte Home Assistant einmal neu.
2. Gehe zu **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**.
3. Trage ein:
   - URL: `/local/claude-nutzung-karte.js?v=1.12.2`
   - Ressourcen-Typ: **JavaScript-Modul**
4. Leere den Browser-Cache:
   - am PC mit **Strg + F5**
   - in der App unter Einstellungen → Companion App → Fehlerbehebung → Frontend-Cache zurücksetzen
5. Füge im Dashboard über **+ Karte hinzufügen** die Karte **„Claude Nutzung“** hinzu.

> Erhöhe bei jedem Update die Zahl hinter `?v=` in der Ressource, z. B. auf `?v=1.3.1`. Dann lädt der Browser die neue Datei.
>
> Wichtig: Die URL beginnt mit `/local/`, nicht mit `/config/www/`. Sonst kommt „Custom element doesn't exist“.

## YAML-Beispiel (alle Optionen)

```yaml
type: custom:claude-nutzung-karte
title: Claude Nutzung
icon: ""
popup: true

# Limit 1 – Session
session_name: Session (5 h)
session_entity: sensor.claude_usage_session_usage
session_reset_entity: sensor.claude_usage_session_reset_time
session_window: 5

# Limit 2 – Woche
week_name: Woche · alle Modelle
week_entity: sensor.claude_usage_week_usage
week_reset_entity: sensor.claude_usage_weekly_reset_time
week_window: 168

# Limit 3 – optional (weglassen = ausgeblendet)
extra_name: Woche · Sonnet
extra_entity: sensor.claude_usage_weekly_sonnet_usage
extra_reset_entity: sensor.claude_usage_weekly_sonnet_reset_time
extra_window: 168

# Zusätzliche Werte im Pop-up
extra_entities:
  - sensor.claude_usage_extra_usage_credits
  - sensor.claude_usage_extra_usage_limit

# Schwellen
warn_threshold: 70
bad_threshold: 90

# Farben: siehe Abschnitt „Farben“ weiter unten

# Farben (leer lassen = Standard/Theme)
accent_color:
  - 217
  - 119
  - 87
ok_color:
  - 95
  - 163
  - 90
warn_color:
  - 224
  - 166
  - 58
bad_color:
  - 224
  - 88
  - 79
track_color: "rgba(127, 127, 127, .22)"
marker_color: "var(--primary-text-color)"
text_color: "var(--primary-text-color)"
secondary_text_color: "var(--secondary-text-color)"
```

Passe die Entity-IDs an deine Sensoren an. Am einfachsten wählst du sie im visuellen Editor aus.

## Optionen

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `type` | string | – | `custom:claude-nutzung-karte` |
| `title` | string | `Claude Nutzung` | Titel der Karte |
| `icon` | string | leer | MDI-Symbol, z. B. `mdi:robot`; leer = Claude-Funken |
| `popup` | boolean | `true` | Klick öffnet das Pop-up; `false` = Details der Session-Entität |
| `session_name` | string | `Session (5 h)` | Name von Limit 1 |
| `session_entity` | entity | – | Sensor mit der Session-Nutzung in % |
| `session_reset_entity` | entity | – | Reset-Zeitpunkt (Zeitstempel oder Restzeit in Minuten) |
| `session_window` | number (h) | `5` | Länge des Zeitfensters in Stunden |
| `week_name` | string | `Woche · alle Modelle` | Name von Limit 2 |
| `week_entity` | entity | – | Sensor mit der Wochennutzung in % |
| `week_reset_entity` | entity | – | Reset-Zeitpunkt der Woche |
| `week_window` | number (h) | `168` | Länge des Zeitfensters in Stunden |
| `extra_name` | string | `Woche · Sonnet` | Name von Limit 3 |
| `extra_entity` | entity | – | Sensor in %; leer = Limit 3 ausgeblendet |
| `extra_reset_entity` | entity | – | Reset-Zeitpunkt von Limit 3 |
| `extra_window` | number (h) | `168` | Länge des Zeitfensters in Stunden |
| `extra_entities` | Liste | `[]` | Zusätzliche Werte im Pop-up, z. B. Extra-Credits |
| `warn_threshold` | number (%) | `70` | Ab diesem Wert wird der Balken orange |
| `bad_threshold` | number (%) | `90` | Ab diesem Wert wird der Balken rot |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `accent_color` | Farbe | `#d97757` | Farbe des Symbols |
| `ok_color` | Farbe | `#5fa35a` | Farbe „reicht“ |
| `warn_color` | Farbe | `#e0a63a` | Farbe „Warnung“ |
| `bad_color` | Farbe | `#e0584f` | Farbe „kritisch“ |
| `track_color` | Farbe | grau, halbtransparent | Hintergrund der Balken |
| `marker_color` | Farbe | Theme-Textfarbe | Farbe des Plan-Strichs |
| `text_color` | Farbe | Theme-Textfarbe | Haupttext |
| `secondary_text_color` | Farbe | Theme-Nebentextfarbe | Kleiner Text |

Farben kannst du als RGB-Liste (`[217, 119, 87]`, so speichert es der Editor) oder als CSS-Wert (`"#d97757"`, `"rgba(…)"`, `"var(--…)"`) angeben.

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
| `verlauf_modus` | `standard` (Akzentfarbe) / `status` (Standard bei dieser Karte: grün / orange / rot) / `eigene` | `status` | Farbe des Scheins |
| `verlauf_farbe` | Farbe | – | bei `eigene` |
| `verlauf_staerke` | 0–100 % | `30` | Stärke, 30 = wie alle HasOS-Karten |
| `verlauf_position` | `oben_rechts` / `oben_links` / `oben` / `mitte` / `unten` / `unten_rechts` / `unten_links` | `oben_rechts` | Ecke, aus der der Schein kommt |
| `popup_hintergrund` | `standard` / `farbe` / `bild` | `standard` | Hintergrund des Pop-ups |
| `popup_farbe` / `popup_bild` / `popup_abdunkeln` | wie bei der Kachel | `55` (Abdunkeln) | bei `farbe` bzw. `bild` |
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Kästen im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Symbolfarbe) | Akzentfarbe, färbt gewählten Zeitraum in den Verlaufs-Pop-ups |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:claude-nutzung-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

![Pop-up als Karte](images/popup-als-karte.png)

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:claude-nutzung-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

**Kachel**

![Kachel](images/kachel.png)

**Pop-up**

![Pop-up](images/popup.png)

> Ein Bild vom Verlaufs-Pop-up (neu in v1.3.0) folgt noch.

## Changelog

### 1.14.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.14.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.14.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.14.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.14.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Rahmen in Orange/Rot, wenn ein Limit knapp wird.

### 1.13.0
- Tageslimit: Fehlt der Verlauf ab Tagesbeginn (z. B. nach dem Umstieg auf die HasOS-Integration, neuer Sensor), stand „Heute verbraucht 0,0 %“. Jetzt wird der Wert aus dem Verbrauch seit dem Reset geschätzt und mit „≈“ und „geschätzt“ gekennzeichnet, ohne rote/grüne Bewertung.
- Die Tageslimit-Kacheln öffnen jetzt ein eigenes Pop-up „Tageslimit“ (Tageslimit, Rest der Woche, nötig pro Tag, Verbrauch je Tag als Balken gegen das Tageslimit) statt des allgemeinen Verlaufs. Tab „Tageslimit“ auch im Verlaufs-Pop-up.

### 1.12.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.12.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.12.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.11.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.10.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.9.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

### 1.8.2
- Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist

### 1.8.1
- Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“

### 1.8.0
- Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts

### 1.7.3
- Tageslimit-Balken mit Prozentzahl (Anteil vom heutigen Tageslimit, auch über 100 %) und Uhrzeit, wann der neue Tag beginnt, mit Restzeit, z. B. „Neuer Tag Sa., 20:00 · in 5 Std 12 Min“

### 1.7.2
- Tageslimit mit Balken: füllt sich, bis das Tageslimit von heute voll ist (grün, orange, rot wie der Hinweis). Antippen öffnet den Verlauf

### 1.7.1
- Tageslimit neu gerechnet: Die Tage zählen ab dem Start des Fensters (Reset), das Limit wird durch die Tage geteilt (Woche: 100 % ÷ 7 = 14,3 % pro Tag). Angezeigt: Tageslimit mit Tagesnummer, heute verbraucht (mit Anteil am Tageslimit), heute noch bzw. drüber und der Puffer gesamt. Funktioniert auch direkt nach dem Reset ohne Verlauf

### 1.7.0
- Neu im Pop-up bei Wochenlimits (alle Limits ab 24 h): **Tageslimit**. Zeigt, wie viel Prozent pro Tag übrig sind (Rest ÷ Tage bis Reset), wie viel du heute schon verbraucht hast und wie viel heute noch geht. Dazu ein Hinweis: „Im Tageslimit“, „fast erreicht“ oder „überschritten – langsamer machen“. Tippen öffnet den 24-Std-Verlauf

### 1.6.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.6.0
- Kachel passt sich auch sehr kleinen Größen an: läuft der Inhalt über den Rand, wird er passend verkleinert

### 1.5.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`, neu: Kachel-Bild, Pop-up-Hintergrund, Blöcke und Akzent. `gradient_*` und `background_color` funktionieren weiter, die übrigen Farben stehen unter „Statusfarben“

### 1.4.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.4.0
- Farbverlauf an Kalender- und Drucker-Karte angeglichen: gleiche Form und weicher Schein aus der Ecke. `gradient_strength: 30` entspricht jetzt genau dem Look der anderen Karten

### 1.3.0
- Fast alles anklickbar: Prozentzahl auf der Kachel, Werte, Balken und Graph im Pop-up
- Neues Verlaufs-Pop-up mit den Zeiträumen Fenster, 24 Std, 7 Tage und 30 Tage sowie Minimum, Maximum, Durchschnitt und Resets
- Tooltip mit Uhrzeit und Wert beim Überfahren der Graphen
- Hover-Effekte auf anklickbaren Flächen

### 1.2.0
- Farbverlauf im Hintergrund von Kachel und Pop-up (nach Status, Symbolfarbe oder eigene Farbe; Position und Stärke einstellbar)

### 1.1.0
- Farbanpassung im Editor: Symbol, Hintergrund, Status-Farben, Balken, Plan-Strich, Texte
- Einstellbare Schwellen für Warnung und kritisch

### 1.0.2
- Pop-up: Blöcke von Limit 1 und 2 sind jetzt gleich hoch ausgerichtet
- Abgeschnittene Beschriftungen gekürzt (Prognose, Tempo)

### 1.0.1
- Datei ist reines ASCII (Umlaute als Codes), damit beim Hochladen nichts kaputtgeht

### 1.0.0
- Erste Version: Kachel mit Session- und Wochenlimit, Plan-Strich, Reset-Countdown, Prognose, automatische Größenanpassung, Pop-up mit Details und Verlauf, visueller Editor
