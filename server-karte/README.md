# Server-Karte

Eine eigene Home-Assistant-Karte für einen Serverraum. Die Kachel zeigt den Zustand und den aktuellen Verbrauch aller Server. Ein Klick darauf öffnet ein Pop-up, in dem du die Server schaltest und den Verbrauchsverlauf siehst.

**Aktuelle Version:** 1.16.1

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Server-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Server-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:server-karte
name: Serverraum
light: light.serverraum
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
  - name: Server 02
    switch: switch.server_02
    power: sensor.server_02_leistung
```

</details>

## Schnellstart

Über HACS installiert (oder manuell, siehe unten)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Server-Karte“ suchen **oder** **Manuell** wählen und diesen Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

```yaml
type: custom:server-karte
name: Serverraum
light: light.serverraum
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
  - name: Server 02
    switch: switch.server_02
    power: sensor.server_02_leistung
```

## Installation

1. Lade [`server-karte.js`](server-karte.js) herunter.
2. Kopiere die Datei nach **`/config/www/`** (z. B. mit dem File-Editor- oder Samba-Add-on). Im Dashboard ist sie dann unter `/local/server-karte.js` erreichbar.
3. Binde die Ressource ein:
   **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**
   - URL: `/local/server-karte.js?v=1.16.1`
   - Ressourcentyp: **JavaScript-Modul**
4. Leere den Browser-Cache:
   - am PC: **Strg + F5** (Mac: Cmd + Shift + R)
   - in der Companion-App: Einstellungen → Companion App → Fehlerbehebung → **Frontend-Cache zurücksetzen**, dann App neu starten
5. Füge die Karte im Dashboard hinzu: **Karte hinzufügen → „Server-Karte“** oder per YAML (siehe unten).

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` in der Ressource erhöhen (z. B. `?v=1.3.1`) und den Cache leeren. Sonst lädt der Browser die alte Version.

Kontrolle: In der Browser-Konsole (F12) erscheint beim Laden `SERVER-KARTE v1.14.0`.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Server-Karte: Einstellungen">

</details>

## Funktionen

- **Kachel**
  - Alle Server nebeneinander, mit aktuellem Verbrauch (W/kW) und Name
  - Laufende Server haben einen grünen Rahmen, nicht erreichbare einen roten
  - Server lassen sich auf der Kachel **nicht** schalten (Schutz vor versehentlichem Ausschalten)
  - Gesamtverbrauch oben rechts, „x von y an“ unten
  - Optionaler **Licht-Knopf** unten rechts, der als einziges Element auf der Kachel schaltet
  - Hintergrund wählbar: Standard, eigene Farbe oder Bild (mit Abdunkeln)
- **Pop-up**
  - Server nebeneinander (auf dem Handy untereinander), jeder mit Schalter und aktuellem Verbrauch
  - **Einschalten** sofort, **Ausschalten** nur nach Bestätigung im Dialog
  - Unter jedem Server ein Verbrauchsgraph (Standard: letzte 24 Stunden) mit Minimum und Maximum
  - Licht-Knopf und Gesamtverbrauch im Kopf des Pop-ups
- **Verlaufs-Pop-up** (Klick auf einen Graphen)
  - Großer Graph mit ↓ Minimum / ↑ Maximum
  - Verbrauch im Zeitraum als kWh bzw. Wh
  - Zeitraum umschaltbar: 6 Std. / 24 Std. / 7 Tage
  - Link zum normalen Verlaufsfenster von Home Assistant
- **Backup-Status (optional, Veeam)**
  - Kachel: Pille mit Status und Zeit des letzten Backups („Backup OK · vor 2 Tagen“), antippbar
  - Pop-up: Knopf **Backup** öffnet ein Fenster mit allen Fehler-, Warn- und Erfolgsmeldungen, den gesicherten Ordnern (und welche fehlschlugen), freiem Speicher, gesicherter Datenmenge und den letzten Läufen
  - Zeigt den **zuletzt gespeicherten Stand**, auch wenn der Backup-Rechner aus ist (siehe [Backup-Status](#backup-status-veeam))
  - Alles einzeln im Editor ein- und ausschaltbar
- **Visueller Editor** mit Entitätsauswahl, Server hinzufügen, entfernen und sortieren
- Sensoren in kW werden automatisch in W umgerechnet

## Optionen

### Karte

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | `Serverraum` | Name auf der Kachel und im Pop-up |
| `icon` | Symbol | `mdi:server-network` | Symbol oben links (gelb, sobald ein Server läuft) |
| `light` | Entität (`light`, `switch`) | – | Licht im Raum, auf der Kachel und im Pop-up schaltbar. Ohne Angabe gibt es keinen Licht-Knopf |
| `light_icon` | Symbol | `mdi:lightbulb` | Symbol des Licht-Knopfs |
| `hours` | Zahl (1–168) | `24` | Zeitraum der Graphen im Pop-up in Stunden; ist auch der Startzeitraum im Verlaufs-Pop-up |
| Farben (`kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`) | – | – | Einheitlich für alle HasOS-Karten, siehe [Farben](#farben) |
| `server` | Liste | – | Die Server (siehe unten), **Pflicht** |

### Einträge unter `server`

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | Text | Entitäts-ID | Anzeigename (lange Namen werden auf der Kachel mit „…“ gekürzt) |
| `switch` | Entität (`switch`, `input_boolean`) | – | Schalter des Servers |
| `power` | Entität (`sensor`) | – | Leistungssensor in W oder kW, für Wattanzeige und Graphen |
| `icon` | Symbol | `mdi:server` | Symbol im Pop-up |

## Backup-Status (Veeam)

Zeigt den Stand von **Veeam Backup & Replication** (auch die Community Edition) in der Karte. Der Backup-Rechner ist oft aus. Deshalb fragt Home Assistant ihn nicht ab: Ein kleines PowerShell-Skript auf dem Veeam-Rechner schickt den Stand an Home Assistant, HasOS speichert den letzten Bericht dauerhaft. Die Karte zeigt ihn weiter an, auch wenn der Rechner wieder aus ist. Die Adresse (Webhook) funktioniert nur im Heimnetz. Dafür braucht es HasOS ab 2.24.0.

**Einrichten, Schritt für Schritt**

1. **Karte einschalten:** Karte bearbeiten → Schalter **„Backup-Status anzeigen (Veeam)“** an. Beim Server, auf dem Veeam läuft, den Schalter **„Das ist der Backup-Rechner“** setzen (damit „Server aus“ erkannt wird).
2. **Adresse holen:** Karte öffnen → Pop-up → Knopf **Backup** → **Einrichtung anzeigen** → **Adresse kopieren** (nur für Administratoren sichtbar). Sie sieht aus wie `http://HOME-ASSISTANT-IP:8123/api/webhook/…`. Auf dem Veeam-Rechner muss Home Assistant unter dieser Adresse erreichbar sein.
3. **Skript auf den Veeam-Rechner:** [`veeam-backup-status.ps1`](veeam-backup-status.ps1) herunterladen und nach `C:\HasOS\` legen. Im Skript oben bei `$WebhookUrl` die kopierte Adresse einfügen.
4. **Testen / von Hand starten:** Rechtsklick auf die Datei → **Mit PowerShell ausführen** → Administrator-Frage mit **Ja** bestätigen. Am Ende steht grün „FERTIG“ oder rot „FEHLGESCHLAGEN“. Oder in einer PowerShell **als Administrator**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\HasOS\veeam-backup-status.ps1
   ```
   Am Ende muss „Bericht gesendet“ stehen. Danach zeigt die Karte den Stand. Fehler stehen in `C:\ProgramData\HasOS\veeam-status.log`.
5. **Automatisch ausführen:** In derselben PowerShell (Administrator) einfügen. Das Skript läuft dann bei jedem Start des Rechners und danach alle 15 Minuten:
   ```powershell
   $aktion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\HasOS\veeam-backup-status.ps1"'
   $t1 = New-ScheduledTaskTrigger -AtStartup
   $t2 = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 15) -RepetitionDuration (New-TimeSpan -Days 3650)
   $einst = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 10) -MultipleInstances IgnoreNew
   Register-ScheduledTask -TaskName 'HasOS Veeam-Status' -Action $aktion -Trigger $t1,$t2 -Settings $einst -User 'SYSTEM' -RunLevel Highest
   Start-ScheduledTask -TaskName 'HasOS Veeam-Status'
   ```
   Ob das geklappt hat, zeigt `Get-ScheduledTaskInfo -TaskName 'HasOS Veeam-Status'` (`LastTaskResult` muss `0` sein). Meldet das Skript als SYSTEM Fehler beim Lesen der Veeam-Daten, die Aufgabe stattdessen unter deinem Windows-Benutzer anlegen (`-User` und `-Password` statt `-User 'SYSTEM'`).
6. **Browser-Cache leeren** (Strg + F5), Ressource `?v=1.14.0`.

**Was angezeigt wird:** (Zeitpunkt des letzten Berichts im Kopf, die letzten 10 Läufe antippbar) Gesamtstatus (Erfolgreich, Mit Warnungen, Fehlgeschlagen, Läuft, Unterbrochen, Veraltet), Zeit des letzten Laufs, gesicherte Datenmenge, freier und belegter Speicher im Repository, je Job Dauer, letzter Erfolg und letzte Läufe, gesicherte Ordner mit Status und Fehlertext sowie alle Meldungen des Protokolls (filterbar nach Fehlern, Warnungen, Erfolg). Ein Ordner, der nicht gesichert wurde, macht den Status rot, auch wenn Veeam den Job nur als Warnung meldet.

```yaml
type: custom:server-karte
backup: true
backup_kachel: true
backup_popup: true
backup_offline_hinweis: true
backup_offline_ausblenden: false
backup_veraltet_tage: 8
server:
  - name: Server 01 (Backup)
    switch: switch.server_01
    power: sensor.server_01_leistung
    backup_server: true
```

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `backup` | ja/nein | `false` | Backup-Status insgesamt ein- oder ausschalten |
| `backup_kachel` | ja/nein | `true` | Statuspille auf der Kachel zeigen (nur wenn `backup` an ist) |
| `backup_popup` | ja/nein | `true` | Knopf **Backup** im Pop-up zeigen (nur wenn `backup` an ist) |
| `backup_offline_hinweis` | ja/nein | `true` | „Server aus“ zeigen, solange der Backup-Rechner nicht erreichbar ist. Der letzte Stand bleibt sichtbar |
| `backup_offline_ausblenden` | ja/nein | `false` | Backup ganz ausblenden, solange der Backup-Rechner aus ist |
| `backup_veraltet_tage` | Zahl (1–60) | `8` | Nach so vielen Tagen ohne Lauf wird ein „Erfolgreich“ als **Veraltet** markiert |
| `backup_server` (unter `server`) | ja/nein | `false` | Dieser Server ist der Backup-Rechner. Ist er aus, gilt das Backup als „offline“. Ohne Markierung gilt der Rechner als offline, wenn seit 30 Minuten kein Bericht kam |

**Für Automationen:** Bei jedem Bericht löst HasOS das Ereignis `hasos_backup_report` aus (`status`: `success`, `warning`, `error`, `running`, `unknown`; dazu `last_run` und `jobs`). Damit lässt sich zum Beispiel eine Handy-Mitteilung bei `error` bauen.

**Hinweise:** Die Kennung in der Adresse ist zufällig und bleibt in Home Assistant. Der Webhook nimmt nur Anfragen aus dem Heimnetz an. Das Skript liest nur (Jobs, Protokoll, Speicher) und ändert nichts in Veeam.

## YAML-Beispiel (alle Optionen)

<details>
<summary><b>Beispiel anzeigen</b></summary>

```yaml
type: custom:server-karte
name: Serverraum
icon: mdi:server-network
light: light.serverraum
light_icon: mdi:lightbulb
hours: 24
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
    icon: mdi:server
  - name: Server 02
    switch: switch.server_02
    power: sensor.server_02_leistung
    icon: mdi:server
  - name: Server 03
    switch: switch.server_03
    power: sensor.server_03_leistung
    icon: mdi:server
```

Minimal reicht:

```yaml
type: custom:server-karte
server:
  - name: Server 01
    switch: switch.server_01
    power: sensor.server_01_leistung
```

</details>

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
| `block_hintergrund` | `standard` / `farbe` | `standard` | Hintergrund der Blöcke: Server-Kästen und Graphen im Pop-up |
| `block_farbe` / `block_deckkraft` | Farbe / 0–100 % | `100` (Deckkraft) | bei `farbe` |
| `akzent` | `standard` / `farbe` | `standard` (Creme) | Akzentfarbe, färbt gewählten Zeitraum in den Verlaufs-Pop-ups |
| `akzent_farbe` | Farbe | – | bei `farbe`, die Schrift darauf passt sich an |

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

### 1.16.1
- Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.

### 1.16.0
- Skript: Fehler behoben, durch den es sich beim Start von Hand endlos neu öffnete. Kopfkommentar und Zeichensatz robuster (nur noch ASCII).
- Skript: lässt sich per Rechtsklick → „Mit PowerShell ausführen“ von Hand starten (holt sich Adminrechte, zeigt das Ergebnis). Fehlt die Adresse, steht das sofort da.
- Backup-Pop-up: Die **echte Warnung oder Fehlermeldung** von Veeam steht jetzt direkt unter dem Ordner bzw. der VM. Antippen zeigt alle Detailzeilen mit Uhrzeit und Dauer wie in der Veeam-Konsole. Dafür das neue Skript auf dem Backup-Rechner einspielen (eigene Adresse wieder eintragen) und HasOS aktualisieren.

### 1.15.5
- Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.

### 1.15.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.15.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.15.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.15.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.15.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Warnrahmen und Hinweis, wenn ein Server nicht erreichbar ist.

### 1.14.0
- Backup-Pop-up: die **letzten 10 Läufe** (Berichte) lassen sich ansehen. Ein Tipp auf einen Eintrag unter „Letzte Läufe“ zeigt den ganzen Lauf wie den aktuellen: Zeiten, Dauer, gesicherte Ordner mit Status, alle Meldungen. Dafür schickt das Skript jetzt je Lauf das Protokoll mit (Skript neu holen und ersetzen, HasOS ab 2.25.0). Ältere Läufe aus früheren Berichten zeigen so lange nur Zeit und Ergebnis, bis das neue Skript einmal gelaufen ist.
- Backup-Pop-up: **wann der letzte Bericht kam** steht jetzt gut sichtbar im Kopf („Letzter Bericht: 21.12., 20:29 · vor 1 Std.“).

### 1.13.1
- Backup-Pop-up: Fehler behoben, bei dem das Fenster ständig auf- und zuging („pulsierte“). Es wird jetzt nur noch neu gezeichnet, wenn sich der Inhalt wirklich ändert, und ohne erneute Öffnungs-Animation. Scrollposition und geöffnete Unter-Fenster bleiben stehen.
- Backup-Pop-up: alles ist antippbar. Status (mit allen Problemen), Letzter Lauf, Gesichert und Speicher öffnen je ein Detail-Fenster. Ebenso jeder Job, jeder gesicherte Ordner, jede Meldung (voller Text, markierbar) und jeder frühere Lauf. Schließen mit dem X, dem Hintergrund oder Esc.

### 1.13.0
- Neu: optionaler Backup-Status für Veeam Backup & Replication. Pille auf der Kachel, Knopf **Backup** im Pop-up mit allen Meldungen, gesicherten und fehlgeschlagenen Ordnern, freiem Speicher, gesicherter Datenmenge und letzten Läufen. Zeigt den letzten gespeicherten Stand, auch wenn der Backup-Rechner aus ist. Alles im Editor ein- und ausschaltbar (siehe [Backup-Status](#backup-status-veeam)). Braucht HasOS ab 2.24.0.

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

### 1.7.0
- Verlaufs-Pop-up: Graph antippen oder darüberstreichen zeigt Fadenkreuz, Punkt und Tooltip mit genauem Wert und Uhrzeit (wie bei den anderen Karten)

### 1.6.1
- Fehler behoben: Kachel wurde mit der Zeit immer runder (Eckenradius wuchs beim automatischen Anpassen der Größe)

### 1.6.0
- Kachel passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert (nichts läuft mehr über den Rand), größer gezogen wächst er mit

### 1.5.0
- Einheitlicher Editor-Abschnitt **Farben** wie bei allen HasOS-Karten: Kachel (Standard, Farbe, Bild), Farbverlauf (Farbe, Stärke, Position), Pop-up-Hintergrund, Blöcke im Pop-up und Akzentfarbe. Neue Schlüssel `kachel_*`, `verlauf_*`, `popup_*`, `block_*`, `akzent*`, neu: Blöcke und Akzent. `bg_*` funktioniert weiter

### 1.4.1
- Farbverlauf der Kachel etwas schwächer, gleich bei allen HasOS-Karten

### 1.4.0
- Kachel-Hintergrund an Kalender- und Drucker-Karte angeglichen: dunkler Grund mit weichem Schein oben rechts (auch bei eigener Farbe), statt des grauen Verlaufs

### 1.3.0
- Neues Verlaufs-Pop-up beim Klick auf einen Graphen: großer Graph, Min/Max, Verbrauch in kWh/Wh, Zeitraum 6 Std. / 24 Std. / 7 Tage, Link zum Verlauf in Home Assistant
- Y-Achse bei sehr kleinen Werten (z. B. 0 W) korrigiert
- Werte im Verlaufs-Pop-up aktualisieren sich live

### 1.2.0
- „An/Aus“-Text und Statuspunkt auf der Kachel entfernt; laufende Server haben einen grünen Rahmen, nicht erreichbare einen roten
- Kachel kompakter (weniger Innenabstand, Mindesthöhe 165 px), damit alles sichtbar bleibt
- Voller Servername als Tooltip

### 1.1.0
- Hintergrund wählbar: Standard, Farbe (Farbwähler) oder Bild mit Abdunkeln
- Option, den Hintergrund auch im Pop-up zu verwenden

### 1.0.0
- Erste Version: Kachel mit Serverstatus und Verbrauch, schaltbares Licht, Pop-up mit Schaltern, Ausschalt-Bestätigung und 24-h-Verbrauchsgraphen, visueller Editor

</details>
