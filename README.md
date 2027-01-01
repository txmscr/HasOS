# HasOS – Home Assistant Projekte

Eigene Karten, Ansichten, eine Integration für Paketverfolgung, Abfallkalender und Claude-Nutzung und ESPHome-Projekte für Home Assistant. Jedes Projekt liegt in einem eigenen Ordner mit Code, Anleitung (README) und Beispielbildern.

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories)
[![Release](https://img.shields.io/github/v/release/txmscr/HasOS)](https://github.com/txmscr/HasOS/releases)

**Inhalt:** [Installation](#installation-über-hacs-empfohlen) · [Alle Karten](#karten) · [Bei allen Karten gleich](#bei-allen-karten-gleich) · [Karten mit Bildern und Code](#karten-mit-bildern-und-code) · [Manuelle Installation](#manuelle-installation-ohne-hacs)

## Installation über HACS (empfohlen)

HasOS ist **eine Integration**, die alle Karten, die Frei-Raster-Ansicht, die Paketverfolgung (E-Mail-Import), den Abfallkalender (viele Entsorger plus iCal) und die Claude-Nutzung (Abo-Limits, ersetzt „Claude Usage“) mitbringt. Einmal installieren, und alles ist verfügbar. Updates erscheinen automatisch in HACS.

1. **HACS** öffnen → oben rechts **⋮** → **Benutzerdefinierte Repositories**.
2. Repository: `https://github.com/txmscr/HasOS` · Typ: **Integration** → **Hinzufügen**.
3. In HACS nach **HasOS** suchen → **Herunterladen**.
4. **Home Assistant neu starten** (Einstellungen → System → Neustart).
5. **Einstellungen → Geräte & Dienste → Integration hinzufügen** → „HasOS“ → **Paketverfolgung** wählen → **Absenden** (alle Felder optional). Den **Abfallkalender** fügst du genauso hinzu, siehe unten.
6. Browser neu laden (Strg + F5) bzw. in der App den Frontend-Cache zurücksetzen.

Die Integration trägt die Ressource (`/hasos/hasos-pakete-card.js`) selbst ein und lädt darüber alle Karten. Danach kannst du die Karten wie gewohnt über **+ Karte hinzufügen** auswählen (z. B. „Raum-Karte“, „Server-Karte“). Nach jedem Update: Home Assistant neu starten und Strg + F5.

Für die **Paket-Karte** richtest du zusätzlich den E-Mail-Import ein, siehe [paket-karte/](https://github.com/txmscr/HasOS/tree/main/paket-karte).

<details>
<summary><b>Umstieg von der alten Installation (HasOS Karten + HasOS Pakete)</b></summary>

1. **Einstellungen → Geräte & Dienste → HasOS Pakete → ⋮ → Löschen** (falls installiert)
2. In HACS **HasOS Karten** und **HasOS Pakete** jeweils → **⋮ → Entfernen**
3. In HACS unter **Benutzerdefinierte Repositories** den alten Eintrag `txmscr/HasOS` (Dashboard) löschen
4. Unter **Einstellungen → Dashboards → ⋮ → Ressourcen** übrig gebliebene Einträge `/hacsfiles/HasOS/hasos.js` und `/hasos_pakete/…` löschen
5. Danach wie oben installieren. Deine Dashboards und Karten bleiben unverändert.

</details>

> **Wichtig:** Wenn du eine Karte vorher von Hand installiert hast (`/local/raum-karte.js?v=…`), entferne diese Ressource unter **Einstellungen → Dashboards → ⋮ → Ressourcen**. Sonst wird evtl. die alte Version geladen.

## Karten

| Name | Kurzbeschreibung | Version | Link |
|---|---|---|---|
| frei-raster-ansicht | Ansichtstyp mit freiem Raster: Karten frei verschieben und skalieren, feste Größen, mittig ausgerichtet, Handy-Layout | 3.5.1 | [frei-raster-ansicht/](https://github.com/txmscr/HasOS/tree/main/frei-raster-ansicht) |
| raum-karte | Raum-Kachel mit Status und Alle-Lichter-Knopf, Pop-up mit Heizung (Thermostat + Verlauf + Temperatur-Presets), Rollos, Licht (inkl. Lampen-Pop-up) und Schaltern | 1.20.7 | [raum-karte/](https://github.com/txmscr/HasOS/tree/main/raum-karte) |
| raeume-karte | Eine Kachel für alle Räume, mit Anzeige was an ist; Pop-up mit jedem Raum, ein Tipp öffnet den Raum wie bei der Raum-Karte | 1.1.6 | [raeume-karte/](https://github.com/txmscr/HasOS/tree/main/raeume-karte) |
| server-karte | Serverraum-Kachel mit Verbrauch je Server, schaltbarem Licht, Pop-up mit Ausschalt-Bestätigung und Verlaufsgraphen, optional Veeam-Backup-Status | 1.16.1 | [server-karte/](https://github.com/txmscr/HasOS/tree/main/server-karte) |
| energie-fluss-karte | Energie-Kachel (Netz, PV, Stockwerke) mit Pop-up-Übersicht aller Stockwerke, Räume und Geräte, Fluss-Diagramm und Verlaufs-Pop-ups für jeden Wert | 2.16.6 | [energie-fluss-karte/](https://github.com/txmscr/HasOS/tree/main/energie-fluss-karte) |
| wetter-popup-karte | Große Uhr mit aktuellem Wetter, Pop-up mit Stundenverlauf, Regen, nächsten Tagen, Details und Verlaufsgraphen | 1.10.7 | [wetter-popup-karte/](https://github.com/txmscr/HasOS/tree/main/wetter-popup-karte) |
| kamera-karte | Kamera-Kachel mit Live-Hintergrund und Pop-up aller Kameras (frei anpassbare Anordnung), dazu ein unsichtbares Bewegungs-Pop-up | 1.12.7 | [kamera-karte/](https://github.com/txmscr/HasOS/tree/main/kamera-karte) |
| drucker-karte | 3D-Drucker-Kachel (Bambu H2D) mit Titelbild, Fortschritt und Restzeit; Pop-up mit Kamera, AMS, Temperaturen, Lüftern und Detail-Pop-ups mit Verlauf | 1.14.6 | [drucker-karte/](https://github.com/txmscr/HasOS/tree/main/drucker-karte) |
| claude-nutzung-karte | Claude-Abo-Nutzung (Session 5 h, Woche) mit Prognose, Reset-Countdown, Farbverlauf, Tageslimit und Verlaufs-Pop-ups | 1.14.6 | [claude-nutzung-karte/](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-karte) |
| kalender-karte | Kalender-Kachel mit anstehenden Terminen (z. B. Google Kalender), Pop-up mit Monatsansicht, Tagesliste, Termin-Details und neuem Termin | 1.8.6 | [kalender-karte/](https://github.com/txmscr/HasOS/tree/main/kalender-karte) |
| paket-karte | Paket-Kachel mit frei wählbaren Zählern (Versendet, In Zustellung, Zugestellt …), Pop-up mit allen Sendungen, Liefertag, Fortschritt und Verlauf, Tab „Bestellungen“ mit Artikeln, Summe und zugewiesenen Paketen; Pakete kommen per E-Mail-Import der HasOS-Integration, DHL auch ohne API-Key | 1.17.7 | [paket-karte/](https://github.com/txmscr/HasOS/tree/main/paket-karte) |
| auto-karte | Auto-Kachel (E-Auto, z. B. Tesla) mit Bild des Autos, Akku, Reichweite und frei wählbaren Infos; Pop-up wie bei der Drucker-Karte mit verschiebbaren Blöcken (Akku, Reichweite, Laden, Schlösser/Klappen, Klima, Standort …), alles antippbar mit Steuerung und Verlauf | 1.7.6 | [auto-karte/](https://github.com/txmscr/HasOS/tree/main/auto-karte) |
| saugroboter-karte | Saugroboter- und Saug-Wisch-Roboter-Kachel mit Bild, Status, Akku, Start/Pause und frei wählbaren Infos; Pop-up mit verschiebbaren Blöcken (Steuerung, Karte, Saugstufe, Wischen, Räume reinigen, Station, Wartung, Statistik), alles antippbar | 1.8.1 | [saugroboter-karte/](https://github.com/txmscr/HasOS/tree/main/saugroboter-karte) |
| anwesenheit-karte | Präsenzmelder-Kachel (z. B. Aqara FP400): wo gerade jemand ist, Raumleiste und kleiner Raumplan; Pop-up mit Raumplänen, deren Zonen live leuchten (Möbel, Sensor-Sichtfeld), Räumen, Aktivität und Belegung 24 h, alles antippbar; Zonen im Editor anmalen | 1.7.6 | [anwesenheit-karte/](https://github.com/txmscr/HasOS/tree/main/anwesenheit-karte) |
| energie-kosten-karte | Stromkosten-Kachel: Kosten heute und im Monat mit Prognose, PV-Ertrag, gespart und Eigenverbrauch; Pop-up mit Verlauf (Tag bis Jahr in € oder kWh), Kennzahlen, größten Verbrauchern und Auto laden; jeder Balken antippbar mit den Werten dieses Tages; rechnet mit der Langzeit-Statistik | 1.8.6 | [energie-kosten-karte/](https://github.com/txmscr/HasOS/tree/main/energie-kosten-karte) |
| haus-status-karte | Haus-Kachel: was an oder offen ist (Fenster, Türen, Rollläden, Lichter, Heizungen, Geräte) mit Zählern, Chips und Gute-Nacht-Knopf; Pop-up nach Räumen, zeigt nur Aktives, alles schaltbar | 1.8.6 | [haus-status-karte/](https://github.com/txmscr/HasOS/tree/main/haus-status-karte) |
| medien-karte | Medien-Kachel für Spotify, Sonos, Denon/HEOS, Echo und Fernseher mit Cover, Steuerung und Lautstärke; Pop-up mit allen Lautsprechern und Gruppen, Quellen, Favoriten, Fernseher und Anlage | 1.7.6 | [medien-karte/](https://github.com/txmscr/HasOS/tree/main/medien-karte) |
| spotify-karte | Spotify-Kachel mit Cover, Steuerung, Lautstärke, aktuellem Gerät und Playlists zum Antippen; Pop-up mit Spotify-Connect-Geräten (auch einschalten), Playlists, Bibliothek, Suche, Warteschlange, Favoriten und Einschlaf-Timer | 1.7.0 | [spotify-karte/](https://github.com/txmscr/HasOS/tree/main/spotify-karte) |
| abfallkalender | Abfuhrtermine als Kalender `calendar.abfall` und Sensoren (nächste Abholung, je Tonne), eingerichtet in der HasOS-Integration: 22 Entsorger direkt (z. B. ZAW Darmstadt-Dieburg, MyMüll.de), alle anderen per iCal-Adresse; Anzeige mit der Kalender-Karte | 1.1.0 | [abfallkalender/](https://github.com/txmscr/HasOS/tree/main/abfallkalender) |
| claude-nutzung-integration | Verbrauch deines Claude-Abos (Session, Woche, Modelle, Zusatznutzung) als Sensoren, eingerichtet in der HasOS-Integration per Anmeldung bei Claude; ersetzt die HACS-Integration „Claude Usage“, gleiche Entitäts-IDs nach dem Entfernen der alten | 2.19.0 | [claude-nutzung-integration/](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-integration) |
| proxmox-karte | Proxmox-VE-Karte (Host, Cluster, VMs, Container, Storages) mit Auslastung, Hardware, Snapshots, Backups, Aufgaben und Graphen zu jedem Wert; frei einstellbare Kachel und Ansichten, schaltbare Aktionen, Konsolen-Knopf; Daten aus der eigenen Proxmox-Integration von HasOS per API-Token | 1.4.6 | [proxmox-karte/](https://github.com/txmscr/HasOS/tree/main/proxmox-karte) |
| universal-karte | Titelkachel mit Pop-up, in dem beliebige Karten im Dashboard-Raster liegen, Breite und Höhe je Karte einstellbar | 1.2.5 | [universal-karte/](https://github.com/txmscr/HasOS/tree/main/universal-karte) |

## Bei allen Karten gleich

### Einstellungen

Jede Karte hat einen visuellen Editor. Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

### Farben

Jede Karte hat im Editor denselben Abschnitt **Farben** mit denselben Optionen in derselben Reihenfolge: **Kachel** (Standard, eigene Farbe oder Bild), **Farbverlauf** (an/aus, Farbe, Stärke, Position), **Pop-up** (Standard, Farbe oder Bild), **Blöcke im Pop-up** (Farbe mit Deckkraft) und **Akzentfarbe**. Standard ist überall der dunkle Hintergrund mit weichem Schein oben rechts.

```yaml
kachel_hintergrund: farbe      # standard | farbe | bild
kachel_farbe: "#1e2a3a"
verlauf_staerke: 30            # 30 = Standard
popup_hintergrund: standard    # standard | farbe | bild
block_hintergrund: farbe
block_farbe: "#2c2c2e"
block_deckkraft: 90
akzent: farbe
akzent_farbe: "#f1ede4"
```

Alte Schlüssel (`bg_*`, `background_*`, `gradient_*`, `hintergrund`) funktionieren weiter und werden beim nächsten Speichern im Editor umgestellt. Alle Werte stehen in der Anleitung jeder Karte im Abschnitt „Farben“.

### Designs

Alle Karten gibt es in fünf Designs. Umstellen mit der Entität **„HasOS Design“** (`select.hasos_design`), als Theme (HasOS legt dafür `/config/themes/hasos.yaml` an), oder pro Karte unter **Farben → Design**. [Mehr dazu](https://github.com/txmscr/HasOS/tree/main/designs)

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/designs/images/modern.png" width="260" alt="Design modern"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/designs/images/ios.png" width="260" alt="Design ios"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/designs/images/tec.png" width="260" alt="Design tec"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/designs/images/silence.png" width="260" alt="Design silence"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/designs/images/signal.png" width="260" alt="Design signal">

### Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Das geht bei allen Karten mit Pop-up. Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Karten mit Bildern und Code

So fügst du eine Karte ein: Dashboard → **Stift** (Bearbeiten) → **+ Karte hinzufügen** → nach dem Kartennamen suchen (z. B. „Raum-Karte“) **oder** ganz unten **Manuell** wählen und den Basis-Code einfügen. Entity-IDs durch deine eigenen ersetzen. Alle weiteren Optionen stehen weiter unten bzw. lassen sich im visuellen Editor einstellen.

### Raum-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/raum-karte)

Raum-Kachel mit Pop-up (Heizung, Rollos, Licht, Schalter). Im Thermostat-Pop-up springen Temperatur-Presets per Tipp auf eine feste Temperatur (z. B. 21,5 °C), im Editor anpassbar oder ausblendbar.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/raum-karte/images/kachel.png" width="280" alt="Raum-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/raum-karte/images/popup.png" width="480" alt="Raum-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:raum-karte
name: Wohnzimmer
icon: mdi:sofa
climate: climate.wohnzimmer
temp_presets:          # optional, Standard: Eco 18 / Komfort 21,5 / Warm 23
  - name: Eco
    temp: 18
  - name: Komfort
    temp: 21.5
  - name: Warm
    temp: 23
lights:
  - light.deckenlampe
  - light.stehlampe
switches:
  - switch.steckdose_tv
covers:
  - cover.rollo_wohnzimmer
```

</details>

### Räume-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/raeume-karte)

Eine Kachel für alle Räume, mit Anzeige was an ist; Pop-up mit jedem Raum.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/raeume-karte/images/kachel.png" width="280" alt="Räume-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/raeume-karte/images/popup.png" width="480" alt="Räume-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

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

</details>

### Server-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/server-karte)

Server mit Verbrauch, Pop-up mit Ausschalt-Bestätigung und Graphen. Optional zeigt sie den Stand deines Veeam-Backups (letzter Lauf, Meldungen, fehlgeschlagene Ordner, freier Speicher), auch wenn der Backup-Rechner aus ist.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/server-karte/images/kachel.png" width="280" alt="Server-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/server-karte/images/popup.png" width="480" alt="Server-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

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

### Energie-Fluss-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/energie-fluss-karte)

Energie-Kachel (Netz, PV, Verbraucher) mit Pop-up und Fluss-Diagramm.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/energie-fluss-karte/images/kachel.png" width="280" alt="Energie-Fluss-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/energie-fluss-karte/images/popup.png" width="480" alt="Energie-Fluss-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:energie-fluss-karte
name: Energie
icon: mdi:lightning-bolt
netz:
  name: Netz
  entity: sensor.netz_leistung        # + Bezug / − Einspeisung
zuhause:
  name: Zuhause
gruppen:
  - id: pv
    name: PV
    typ: erzeugung
    position: oben
    icon: mdi:solar-power-variant
    entities:
      - entity: sensor.wechselrichter_leistung
        name: Wechselrichter
  - id: haus
    name: Haus
    typ: verbrauch
    position: oben
    icon: mdi:flash
    entities:
      - entity: sensor.kuehlschrank_leistung
        name: Kühlschrank
```

</details>

### Energie-Kosten-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/energie-kosten-karte)

Zeigt, was dein Strom kostet und was die Solaranlage spart. Am einfachsten über **+ Karte hinzufügen → „Energie-Kosten Karte“**: Die Karte findet Stromzähler, Einspeisung, PV-Zähler und die größten Verbraucher selbst. Gerechnet wird mit der Langzeit-Statistik wie im Energie-Dashboard.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/energie-kosten-karte/images/kachel.png" width="280" alt="Energie-Kosten-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/energie-kosten-karte/images/popup.png" width="480" alt="Energie-Kosten-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:energie-kosten-karte
name: Energie-Kosten
preis: 0.32
grundpreis: 12
bezug: sensor.stromzaehler_energie
einspeisung: sensor.stromzaehler_einspeisung
pv: [sensor.wechselrichter_pv1_heute, sensor.wechselrichter_pv2_heute]
pv_leistung: sensor.wechselrichter_leistung
kachel_werte: [heute, monat, pv, eigen]
bloecke:
  - typ: verlauf
    breite: 4
    hoehe: 2
  - typ: kennzahlen
    breite: 4
    werte: [pv_jetzt, einspeisung, autarkie, jahr]
  - typ: verbraucher
    titel: Größte Verbraucher heute
    breite: 2
    hoehe: 2
    eintraege:
      - entity: sensor.pc_energie
        name: PC
```

</details>

### Wetter Pop-up Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/wetter-popup-karte)

Große Uhr mit Wetter, Pop-up mit Stunden- und Tagesvorschau.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/wetter-popup-karte/images/kachel.png" width="280" alt="Wetter Pop-up Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/wetter-popup-karte/images/popup.png" width="480" alt="Wetter Pop-up Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:wetter-popup-karte
entity: weather.forecast_home
name: Zuhause
```

</details>

### Kamera-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/kamera-karte)

Kamera-Kachel mit Live-Hintergrund und Pop-up aller Kameras.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/kamera-karte/images/kachel.png" width="280" alt="Kamera-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/kamera-karte/images/popup.png" width="480" alt="Kamera-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:kamera-karte
titel: Kameras
hintergrund_kamera: camera.eingang
kameras:
  - entity: camera.eingang
    name: Eingang
  - entity: camera.garten
    name: Garten
```

```yaml
# Optional: unsichtbare Karte, die bei Bewegung ein Kamera-Pop-up öffnet
type: custom:kamera-bewegung-karte
kamera: camera.eingang
bewegung:
  - binary_sensor.eingang_bewegung
dauer: 20
```

</details>

### Drucker-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/drucker-karte)

3D-Drucker-Kachel mit Fortschritt, Restzeit und Pop-up (Kamera, Temperaturen).

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/drucker-karte/images/kachel.png" width="280" alt="Drucker-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/drucker-karte/images/popup.png" width="480" alt="Drucker-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:drucker-karte
name: 3D-Drucker
icon: mdi:printer-3d
fortschritt: sensor.drucker_druckfortschritt
restzeit: sensor.drucker_verbleibende_zeit
status: sensor.drucker_druckstatus
titelbild: image.drucker_titelbild
bloecke:
  - typ: fortschritt
    titel: Aktueller Druck
    breite: 2
    hoehe: 1
  - typ: kamera
    titel: Live-Kamera
    breite: 2
    hoehe: 2
    entity: camera.drucker_kamera
    modus: live
```

</details>

### Claude Nutzung Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-karte)

Claude-Abo-Nutzung (Session 5 h, Woche) mit Prognose, Reset-Countdown und Tageslimit im Pop-up. Die Sensoren liefert die HasOS-Integration selbst: **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Claude-Nutzung** ([Anleitung, Umstieg von „Claude Usage“](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-integration)).

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/claude-nutzung-karte/images/kachel.png" width="280" alt="Claude Nutzung Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/claude-nutzung-karte/images/popup.png" width="480" alt="Claude Nutzung Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:claude-nutzung-karte
title: Claude Nutzung
session_entity: sensor.claude_usage_session_usage
session_reset_entity: sensor.claude_usage_session_reset_time
week_entity: sensor.claude_usage_week_usage
week_reset_entity: sensor.claude_usage_weekly_reset_time
```

</details>

### Kalender-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/kalender-karte)

Kalender-Kachel mit anstehenden Terminen, Pop-up mit Monatsansicht und neuem Termin. Liest jede `calendar.*`-Entität (z. B. Google Kalender).

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/kalender-karte/images/kachel.png" width="280" alt="Kalender-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/kalender-karte/images/popup.png" width="480" alt="Kalender-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:kalender-karte
name: Kalender
kalender:
  - entity: calendar.privat
    farbe: "#4f9dff"
```

</details>

### Paket-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/paket-karte)

Pakete „Versendet“ und „In Zustellung“, Pop-up mit allen Sendungen. Im Tab **Bestellungen** stehen alle Bestellbestätigungen (Shop, Nummer, Artikel, Summe) mit ihren Paketen; sind alle Pakete da, ist die Bestellung abgeschlossen. DHL-Pakete werden auch ohne API-Key verfolgt (öffentliche Abfrage von dhl.de, inoffiziell); bei „In Zustellung“ steht dabei, wie viele Zustellstopps der Fahrer noch hat. Die Pakete kommen aus dem E-Mail-Import der HasOS-Integration (Einstellungen → Geräte & Dienste → HasOS → Konfigurieren). Entitäten musst du nicht eintragen. Mit „Mails ungelesen lassen“ bleiben deine Mails im Postfach unverändert ungelesen. Fehlt eine Bestellung, liest „Postfach neu einlesen“ (unten im Tab Bestellungen) die Mails der letzten 7 Tage noch einmal.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/paket-karte/images/kachel.png" width="280" alt="Paket-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/paket-karte/images/popup.png" width="480" alt="Paket-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:paket-karte
name: Pakete
zaehler:          # optional: shipped, delivery, pickup, delivered, problem, unterwegs, bestellungen
  - shipped
  - delivery
```

</details>

### Auto-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/auto-karte)

Auto-Kachel mit Bild, Akku und Reichweite; die Infos auf der Kachel wählst du im Editor per Haken. Am einfachsten über **+ Karte hinzufügen → „Auto Karte“**: Die Karte sucht die Entitäten deines Autos selbst und legt das Pop-up fertig an. Eigenes Bild als PNG nach `/config/www/auto.png` legen.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/auto-karte/images/kachel.png" width="280" alt="Auto-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/auto-karte/images/popup.png" width="480" alt="Auto-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:auto-karte
name: Mein Auto
bild: /local/auto.png
akku: sensor.mein_auto_akkustand
reichweite: sensor.mein_auto_reichweite
laden: sensor.mein_auto_ladestatus
standort: device_tracker.mein_auto_standort
schloss: lock.mein_auto_tueren
klima: climate.mein_auto_klima
kachel_infos: [schloss, klima, aussen_temp]
bloecke:
  - typ: akku
  - typ: reichweite
  - typ: klima
    hoehe: 2
  - typ: schloesser
    breite: 2
    eintraege:
      - entity: lock.mein_auto_tueren
        name: Türen
      - entity: cover.mein_auto_heckklappe
        name: Heckklappe
```

</details>

### Saugroboter-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/saugroboter-karte)

Für Saugroboter und Saug-Wisch-Roboter (Roborock, Dreame, Ecovacs, Xiaomi …). Am einfachsten über **+ Karte hinzufügen → „Saugroboter Karte“**: Die Karte sucht die Entitäten deines Roboters selbst (Akku, Karte, Wischmodus, Verbrauchsteile, Station …) und legt das Pop-up fertig an.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/saugroboter-karte/images/kachel.png" width="280" alt="Saugroboter-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/saugroboter-karte/images/popup.png" width="480" alt="Saugroboter-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:saugroboter-karte
name: Saugroboter
entity: vacuum.saugroboter
roboter_art: saug_wisch
karte: image.saugroboter_karte
kachel_infos: [saugstufe, wasserstufe, raum, flaeche]
bloecke:
  - typ: roboter
    breite: 2
    hoehe: 2
  - typ: karte
    hoehe: 2
  - typ: saugstufe
  - typ: raeume
    breite: 2
    eintraege:
      - name: Wohnzimmer
        icon: mdi:sofa-outline
        bereich: wohnzimmer
      - name: Küche
        icon: mdi:countertop-outline
        bereich: kueche
  - typ: wartung
    breite: 2
    hoehe: 2
    eintraege:
      - entity: sensor.saugroboter_hauptbuerste
        name: Hauptbürste
        max: 300
```

</details>

### Anwesenheits-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/anwesenheit-karte)

Für Präsenzmelder mit Zonen (Aqara FP400, FP300, FP2 oder jeder Belegungs-Sensor). Am einfachsten über **+ Karte hinzufügen → „Anwesenheit Karte“**: Die Karte findet deine Präsenzmelder und ordnet Geräte wie „Presence Schlafzimmer Bett“ als Zone „Bett“ dem Schlafzimmer zu. Die Lage der Zonen und die Möbel malst du im Editor ins Raster.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/anwesenheit-karte/images/kachel.png" width="280" alt="Anwesenheits-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/anwesenheit-karte/images/popup.png" width="480" alt="Anwesenheits-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:anwesenheit-karte
name: Anwesenheit
kachel_plan: alle            # alle Raumpläne nebeneinander auf der Kachel
kachel_infos: [zone, personen]
raeume:
  - name: Schlafzimmer
    belegung: binary_sensor.praesenz_schlafzimmer_belegung
    lux: sensor.praesenz_schlafzimmer_helligkeit
    spalten: 10
    reihen: 16
    sensor: "6,0"
    zonen:
      - name: Schreibtisch
        entity: binary_sensor.praesenz_schlafzimmer_schreibtisch_belegung
        bereich: "1,0,4,5"
      - name: Bett
        entity: binary_sensor.praesenz_schlafzimmer_bett_belegung
        bereich: "4,12,4,3"
    moebel:
      - typ: schreibtisch
        bereich: "1,0,1.7,4.7"
        drehung: 270
      - typ: bett
        bereich: "4.3,12.1,3.7,3"
        drehung: 90
bloecke:
  - typ: plan
    raum: Schlafzimmer
    breite: 2
    hoehe: 2
  - typ: aktivitaet
    titel: Aktivität
    hoehe: 2
  - typ: statistik
    titel: Belegung 24 h
    hoehe: 2
```

</details>

### Haus-Status-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/haus-status-karte)

Was ist gerade an oder offen? Am einfachsten über **+ Karte hinzufügen → „Haus-Status Karte“**: Die Karte legt die Räume aus deinen Bereichen in Home Assistant selbst an. Das Pop-up zeigt standardmäßig nur, was an oder offen ist; „Alles anzeigen“ blendet den Rest ein.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/haus-status-karte/images/kachel.png" width="280" alt="Haus-Status-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/haus-status-karte/images/popup.png" width="480" alt="Haus-Status-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:haus-status-karte
name: Haus-Status
popup_ansicht: aktiv
gute_nacht_aus: [licht]
gute_nacht_knopf: Gute Nacht   # Text auf dem Knopf
gute_nacht_position: auto     # auto | unten | rechts
bloecke:
  - typ: raum
    titel: Wohnzimmer
    icon: mdi:sofa-outline
    eintraege:
      - entity: cover.wohnzimmer_rollladen
      - entity: light.wohnzimmer_decke
      - entity: climate.wohnzimmer
  - typ: aktionen
    breite: 4
```

</details>

### Medien-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/medien-karte)

Für alle `media_player`: Spotify, Sonos, Denon/HEOS, Echo, Fernseher. Am einfachsten über **+ Karte hinzufügen → „Medien Karte“**: Die Karte findet deine Player, den Fernseher und Schalter der Anlage selbst. Lautsprecher lassen sich im Pop-up gruppieren, wenn sie es können.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/medien-karte/images/kachel.png" width="280" alt="Medien-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/medien-karte/images/popup.png" width="480" alt="Medien-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:medien-karte
name: Medien
player:
  - media_player.wohnzimmer_receiver
  - media_player.schlafzimmer_lautsprecher
  - media_player.spotify
bloecke:
  - typ: wiedergabe
    breite: 2
    hoehe: 2
  - typ: lautsprecher
    breite: 2
  - typ: quellen
    breite: 4
  - typ: tv
    breite: 4
    entity: media_player.fernseher
    licht: light.fernseher_ambilight
```

</details>

### Spotify-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/spotify-karte)

Für die **Spotify-Integration von Home Assistant** (Spotify Premium). Playlists, Bibliothek, Geräte wechseln, Suche, Warteschlange und Einschlaf-Timer. Suche, Warteschlange, Geräte-Liste und Timer kommen von der HasOS-Integration mit [eigener Spotify-Anmeldung](https://github.com/txmscr/HasOS/tree/main/spotify-karte#spotify-in-hasos-anmelden-einmalig). Am einfachsten über **+ Karte hinzufügen → „Spotify Karte“**.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/spotify-karte/images/kachel.png" width="280" alt="Spotify-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/spotify-karte/images/popup.png" width="480" alt="Spotify-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:spotify-karte
entity: media_player.spotify_dein_konto
geraete:
  - name: Denon AVR        # Name in Spotify
    anzeige: Wohnzimmer
    einschalten: media_player.wohnzimmer_receiver
bloecke:
  - typ: wiedergabe
    breite: 2
    hoehe: 2
  - typ: geraete
    breite: 2
  - typ: warteschlange
    breite: 2
  - typ: playlists
    breite: 4
  - typ: suche
    breite: 2
    hoehe: 2
  - typ: bibliothek
    breite: 2
    hoehe: 2
```

</details>

### Proxmox-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/proxmox-karte)

Zeigt Proxmox VE (Einzelhost oder Cluster). Zuerst unter **Einstellungen → Geräte & Dienste → HasOS hinzufügen → Proxmox VE** mit einem API-Token einrichten (Schritte in der Anleitung).

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/proxmox-karte/images/kachel.png" width="280" alt="Proxmox-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/proxmox-karte/images/popup.png" width="480" alt="Proxmox-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:proxmox-karte
name: Proxmox
```

</details>

### Universal-Karte · [Anleitung](https://github.com/txmscr/HasOS/tree/main/universal-karte)

Titelkachel mit Pop-up, in dem beliebige Karten im Dashboard-Raster liegen, Breite und Höhe je Karte einstellbar.

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/universal-karte/images/kachel.png" width="280" alt="Universal-Karte: kachel"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/universal-karte/images/popup.png" width="480" alt="Universal-Karte: popup">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:universal-karte
name: Wohnzimmer
icon: mdi:sofa
cards:
  - type: weather-forecast
    entity: weather.zuhause
    grid_options:
      columns: 12
      rows: auto
  - type: tile
    entity: light.wohnzimmer
    grid_options:
      columns: 6
      rows: 1
```

</details>

### Frei-Raster-Ansicht (Dashboard-Layout) · [Anleitung](https://github.com/txmscr/HasOS/tree/main/frei-raster-ansicht)

<details>
<summary><b>Einrichten und Code anzeigen</b></summary>

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/frei-raster-ansicht/images/vorschau-ansicht.png" width="260"> <img src="https://raw.githubusercontent.com/txmscr/HasOS/main/frei-raster-ansicht/images/vorschau-bearbeiten.png" width="260">

Die Raster-Ansicht ist keine Karte, sondern ein **Ansichtstyp**. Er lässt sich nicht im Dialog „Ansicht anpassen“ auswählen, sondern wird einmal per YAML gesetzt:

1. Dashboard öffnen → **Stift** (Bearbeiten) → Stift an der Ansicht (oder **+** für eine neue Ansicht).
2. **⋮ → Im YAML-Editor bearbeiten**.
3. Ganz oben `type: custom:frei-raster-ansicht` eintragen bzw. den folgenden Code einfügen und **Speichern**.
4. Karten danach wie gewohnt über **+ Karte hinzufügen** einfügen und im Bearbeitungsmodus frei verschieben.

Code für die Ansicht (im YAML-Editor der Ansicht ohne die Zeilen `views:` und `- `):

```yaml
type: custom:frei-raster-ansicht
title: Home
path: home
icon: mdi:home
cards: []
```

Oder im **Rohkonfigurations-Editor** des ganzen Dashboards (⋮ → Rohkonfigurations-Editor) als neue Ansicht:

```yaml
views:
  - type: custom:frei-raster-ansicht
    title: Home
    path: home
    icon: mdi:home
    cards: []
```

</details>

### Abfallkalender · [Anleitung](https://github.com/txmscr/HasOS/tree/main/abfallkalender)

Teil der HasOS-Integration: **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Abfallkalender**, Entsorger wählen, dann Ort und Straße. Direkt dabei sind 22 Entsorger (u. a. ZAW Darmstadt-Dieburg und MyMüll.de mit vielen Städten und Kreisen); für alle anderen fügst du den iCal-Link (.ics / webcal://) von der Webseite deines Entsorgers ein. Danach gibt es `calendar.abfall`, `sensor.abfall_nachste_abholung` und je Tonne einen Sensor (z. B. `sensor.abfall_biotonne`). Angezeigt wird der Kalender mit der Kalender-Karte:

<img src="https://raw.githubusercontent.com/txmscr/HasOS/main/abfallkalender/images/popup.png" width="480" alt="Abfallkalender">

<details>
<summary><b>Code anzeigen</b></summary>

```yaml
type: custom:kalender-karte
name: Abfall
icon: mdi:trash-can-outline
kalender:
  - entity: calendar.abfall
    farbe: "#7bc67e"
```

</details>

## Manuelle Installation (ohne HACS)

1. Den Ordner `custom_components/hasos` aus diesem Repository nach `/config/custom_components/hasos` kopieren.
2. Home Assistant neu starten.
3. **Einstellungen → Geräte & Dienste → Integration hinzufügen** → „HasOS“.
4. Browser-Cache leeren (Strg + F5 bzw. in der App den Frontend-Cache zurücksetzen).

Die genauen Optionen jeder Karte stehen in der README des jeweiligen Projektordners.

## Wie Updates entstehen

Die Karten werden in ihren Projektordnern gepflegt, die Integration in `custom_components/hasos`. Bei jeder Änderung auf `main` baut eine GitHub Action automatisch `custom_components/hasos/frontend/hasos.js` neu, setzt die Version in `manifest.json` und erstellt ein Release. HACS zeigt das Update dann allen Nutzern an.

`custom_components/hasos/frontend/hasos.js` bitte nicht von Hand bearbeiten. Es wird mit `node scripts/build.mjs` erzeugt.
