# Energie-Kosten-Karte (`custom:energie-kosten-karte`)

Eine Home-Assistant-Karte, die zeigt, **was dein Strom kostet** und **was deine Solaranlage spart**. Die Kachel zeigt die Kosten von heute und diesem Monat (mit Prognose), den PV-Ertrag, den Eigenverbrauch und auf Wunsch das Laden des Autos. Ein Tipp öffnet ein Pop-up mit frei anordnenbaren Blöcken: Verlauf (Tag, Woche, Monat, Jahr in € oder kWh), Kennzahlen, größte Verbraucher, Auto laden und eigene Werte. **Alles im Pop-up ist antippbar** und öffnet ein Detail mit Heute/Monat/Jahr, Verlauf und Attributen.

Die Karte rechnet mit der **Langzeit-Statistik** von Home Assistant (wie das Energie-Dashboard). Du brauchst also nur Energie-Zähler in kWh oder Wh (`state_class: total_increasing` oder `total`), keinen extra Kosten-Sensor. Den Strompreis trägst du fest ein oder wählst einen Preis-Sensor (z. B. Tibber, Awattar).

**Aktuelle Version:** 1.8.4

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Energie-Kosten Karte“ suchen. Die Karte sucht beim Hinzufügen selbst deinen Stromzähler, Einspeisung, PV-Zähler und die größten Verbraucher. Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-IDs durch deine ersetzen):

```yaml
type: custom:energie-kosten-karte
name: Energie-Kosten
preis: 0.32
bezug: sensor.stromzaehler_energie
einspeisung: sensor.stromzaehler_einspeisung
pv:
  - sensor.wechselrichter_pv1_heute
  - sensor.wechselrichter_pv2_heute
pv_leistung: sensor.wechselrichter_leistung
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
      - entity: sensor.server_rack_energie
        name: Server-Rack
```

## Pop-up als Karte

Statt der Kachel kannst du den Inhalt des Pop-ups direkt als Karte ins Dashboard setzen. Im visuellen Editor ganz oben im Abschnitt **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten. Die Kachel verschwindet, der Inhalt des Pop-ups steht dauerhaft im Dashboard, bleibt antippbar und aktualisiert sich live. Der Schließen-Knopf entfällt. Weitere Fenster (z. B. Verläufe oder Details) öffnen sich weiter als Pop-up. Ausgeschaltet bleibt alles wie bisher. Die Karte passt sich jeder Größe an: kleiner gezogen wird der Inhalt passend verkleinert, größer gezogen wächst er mit (0,5- bis 1,4-fach), nichts läuft über den Rand.

```yaml
type: custom:energie-kosten-karte
popup_als_karte: true
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `popup_als_karte` | `true` / `false` | `false` | Kachel ausblenden und den Pop-up-Inhalt direkt als Karte im Dashboard zeigen |

## Designs

Die Karte gibt es in vier Designs: **HasOS Modern** (Standard, wie bisher), **HasOS IOS** (bunter Verlauf, Glas, runde Formen), **HasOS Tec** (eckig, Terminal-Look in Cyan) und **HasOS Silence** (ruhig, fast einfarbig, nur Fehler in Rot). Das Design gilt für Kachel, Pop-up, Detail-Fenster und Graphen. Gewählt wird es für alle Karten zentral als Home-Assistant-Theme **„HasOS Modern / IOS / Tec / Silence“** (Profil → Theme, oder pro Ansicht „Design“) oder mit der Entität **„HasOS Design“** (`select.hasos_design`). Nur für diese Karte abweichen: im Editor unter **Farben → Design**. Mehr dazu und Vorschauen: [Designs](https://github.com/txmscr/HasOS/tree/main/designs).

```yaml
type: custom:energie-kosten-karte
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

## Vorschau

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="340"> | <img src="images/popup.png" width="560"> |

| Balken angetippt: Werte des Tages | Stunden eines vergangenen Tages |
|:---:|:---:|
| <img src="images/verlauf-details.png" width="440"> | <img src="images/verlauf-stunden.png" width="440"> |

| Verschiedene Größen |
|:---:|
| <img src="images/groessen.png" width="720"> |

| Detail eines Verbrauchers | Handy | Editor |
|:---:|:---:|:---:|
| <img src="images/detail.png" width="320"> | <img src="images/handy.png" width="220"> | <img src="images/editor.png" width="280"> |

## Funktionen

- **Kachel**
  - **Frei in der Größe ziehbar**: kleiner gezogen blendet sie Unwichtiges aus (z. B. Chips, Zusatzzeilen) und verkleinert den Rest, größer gezogen wächst alles mit
  - Strom heute in € mit kWh vom Netz, dieser Monat mit **Prognose** fürs Monatsende
  - PV-Ertrag heute mit „gespart“ in €, **Eigenverbrauch** in % mit Balken
  - Optional: Autarkie, Einspeisung, Jahr, Auto laden, PV jetzt, Netz jetzt, Strompreis; Chip mit aktueller PV-Leistung oben rechts
- **Pop-up** (wie bei Drucker-, Auto- und Saugroboter-Karte)
  - Blöcke frei anordnen (im Editor ziehen oder mit Pfeilen), Größe je Block 1–4 Spalten × 1–3 Reihen
  - **Verlauf**: Balken für Tag (Stunden), Woche, Monat, Jahr; Netzbezug (bezahlt) und Sonne (gespart) gestapelt; in € oder kWh umschaltbar; Summe darunter
  - **Jeder Balken ist antippbar**: darunter erscheinen die echten Werte genau dieses Tags, dieser Stunde oder dieses Monats (Netzbezug in kWh und €, PV-Ertrag, selbst genutzt, gespart, Autarkie, Einspeisung mit Vergütung) und die größten Verbraucher in diesem Zeitraum; bei Woche und Monat zeigt „Stunden ansehen“ den Tag Stunde für Stunde
  - **Kennzahlen**: frei wählbare Werte als Kacheln
  - **Größte Verbraucher**: Geräte nach Verbrauch heute oder im Monat sortiert, mit kWh, € und Balken
  - **Auto laden**: kWh und € des Monats, heute
  - **Werte, Liste, Schalter, Tasten**: beliebige eigene Entitäten
- **Detail-Pop-up** für jeden Zähler: Heute/Monat/Jahr in kWh und €, Verlauf 6 h bis 7 Tage, Attribute
- **Preise**: fester Arbeitspreis oder Preis-Sensor (€ oder ct), Grundpreis pro Monat (wird anteilig eingerechnet), Einspeisevergütung
- **„Automatisch suchen“** im Editor füllt Zähler und Verbraucher

## Installation

Die Karte ist Teil der **HasOS-Integration** (HACS), siehe [Haupt-README](https://github.com/txmscr/HasOS). Nach einem Update: Home Assistant neu starten und **Strg + F5**.

Ohne HACS:

1. [`energie-kosten-karte.js`](energie-kosten-karte.js) herunterladen und nach **`/config/www/`** kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**
   - URL: `/local/energie-kosten-karte.js?v=1.7.2`
   - Ressourcentyp: **JavaScript-Modul**
3. Browser-Cache leeren: am PC **Strg + F5**, in der App „Frontend-Cache zurücksetzen“.
4. Karte hinzufügen: **+ Karte hinzufügen → „Energie-Kosten Karte“**.

> **Bei Updates:** Datei ersetzen, die Zahl hinter `?v=` erhöhen und den Cache leeren.

Kontrolle: In der Browser-Konsole (F12) erscheint `ENERGIE-KOSTEN-KARTE v1.2.0`.

### Welcher Zähler?

- `bezug`: der Hauptzähler (Netzbezug gesamt, z. B. Shelly 3EM „Total active energy“). Nicht einen Unterzähler nehmen.
- `pv`: ein oder mehrere PV-Zähler. Tageszähler (z. B. „PV1 heute“ in Wh) gehen auch, die Statistik rechnet die Tagessprünge heraus.
- Ohne Statistik (neue Sensoren) zeigt die Karte erst ab der nächsten vollen Stunde Werte.

## Optionen

### Allgemein

| Option | Standard | Beschreibung |
|---|---|---|
| `name` | `Energie-Kosten` | Name auf Kachel und Pop-up |
| `icon` | `mdi:currency-eur` | Icon neben dem Namen |
| `popup_breite` | `1100` | Breite des Pop-ups in Pixeln |

### Preise

| Option | Standard | Beschreibung |
|---|---|---|
| `preis` | `0.32` | Arbeitspreis in €/kWh |
| `preis_entity` | – | Preis-Sensor (€/kWh oder ct/kWh), ersetzt `preis` |
| `grundpreis` | `0` | Grundpreis in € pro Monat |
| `grundpreis_einrechnen` | `true` | Grundpreis anteilig in Tag/Monat/Jahr einrechnen |
| `verguetung` | `0` | Einspeisevergütung in €/kWh (z. B. `0.082`) |

### Zähler

| Option | Beschreibung |
|---|---|
| `bezug` | **Pflicht.** Netzbezug in kWh/Wh |
| `einspeisung` | Einspeisung ins Netz in kWh/Wh |
| `pv` | PV-Ertrag, eine Entität oder Liste |
| `pv_leistung` | PV-Leistung jetzt in W, eine Entität oder Liste |
| `netz_leistung` | Netzleistung jetzt in W |
| `auto` | Energie fürs Auto-Laden in kWh/Wh |

### Kachel

| Option | Standard | Beschreibung |
|---|---|---|
| `kachel_werte` | `[heute, monat, pv, eigen]` (+ `auto`) | Werte auf der Kachel: `heute`, `monat`, `jahr`, `pv`, `gespart`, `eigen`, `autarkie`, `einspeisung`, `auto`, `pv_jetzt`, `netz_jetzt`, `preis` |
| `kachel_pv_jetzt` | `true` | Chip mit PV-Leistung oben rechts |

### Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| `typ` | Inhalt | Eigene Optionen |
|---|---|---|
| `verlauf` | Kosten und Sonne als Balken | `zeitraum` (`tag`, `woche`, `monat`, `jahr`), `einheit` (`eur`, `kwh`) |
| `kennzahlen` | Werte als Kacheln | `werte` (Schlüssel wie bei `kachel_werte`) |
| `verbraucher` | Geräte nach Verbrauch | `eintraege` mit `entity`, `name`, `icon`; `zeitraum` (`heute`, `monat`); `sortierung` (`wert`, `liste`) |
| `auto` | Auto laden | `eintraege` für weitere Zeilen |
| `werte`, `liste`, `schalter`, `tasten` | Beliebige Entitäten | `eintraege` mit `entity`, `name`, `icon` |

### Farben

Wie bei allen HasOS-Karten im Editor unter **Farben** (siehe [Haupt-README](https://github.com/txmscr/HasOS#farben--bei-allen-karten-gleich)): `kachel_hintergrund`, `kachel_farbe`, `kachel_bild`, `kachel_abdunkeln`, `verlauf`, `verlauf_modus`, `verlauf_farbe`, `verlauf_staerke`, `verlauf_position`, `popup_hintergrund`, `popup_farbe`, `popup_bild`, `popup_abdunkeln`, `block_hintergrund`, `block_farbe`, `block_deckkraft`, `akzent`, `akzent_farbe`. Die Akzentfarbe (Standard Creme) färbt die Netz-Balken, den gewählten Zeitraum und die Balken der Verbraucher.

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

| Version | Änderung |
|---|---|
| 1.3.3 | Kleine Vorsorge: Die Kachel wird nur noch neu gebaut, wenn sich der Inhalt wirklich ändert (gleiche Korrektur wie bei der Haus-Status-Karte, damit nichts flackert). |
| 1.3.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.3.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.3.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.2.0 | Kachel passt sich jeder Größe an: wird sie kleiner gezogen, blendet sie Unwichtiges aus und verkleinert den Rest, größer gezogen wächst sie mit; Statistik wird zwischengespeichert, „Lade Statistik …“ bleibt nicht mehr hängen |
| 1.1.0 | Balken im Verlauf antippbar: Werte und größte Verbraucher des gewählten Tags, der Stunde oder des Monats; „Stunden ansehen“ für vergangene Tage |
| 1.0.0 | Erste Version: Kachel mit Kosten heute/Monat, Prognose, PV-Ertrag und Eigenverbrauch; Pop-up mit Verlauf, Kennzahlen, Verbrauchern, Auto laden und eigenen Blöcken; Detail-Pop-ups; Preis fest oder als Sensor; „Automatisch suchen“ |
