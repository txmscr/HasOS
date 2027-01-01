# Spotify-Karte

Eine Home-Assistant-Karte für **Spotify**: Die Kachel zeigt **Cover, Titel, Fortschritt, Steuerung, Lautstärke, das aktuelle Gerät** und deine **Playlists zum direkten Antippen**. Ein Tipp öffnet ein Pop-up mit frei anordnenbaren Blöcken: große Wiedergabe, **alle Spotify-Connect-Geräte** (antippen = dort weiterspielen), **Playlists**, **Bibliothek** (Lieblingssongs, Alben, Künstler, Podcasts, Zuletzt gehört, Top-Titel), **Suche**, **Warteschlange**, Favoriten und ein **Einschlaf-Timer**. Playlists, Alben und Künstler öffnen sich mit allen Titeln: einen Titel antippen spielt die Playlist ab dort, das Plus hängt ihn an die Warteschlange.

**Aktuelle Version:** 1.7.0

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Spotify-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Spotify-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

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

## Voraussetzungen

- Die **Spotify-Integration von Home Assistant** (Einstellungen → Geräte & Dienste → Integration hinzufügen → Spotify). Sie legt `media_player.spotify_…` an.
- **Spotify Premium** (Spotify erlaubt das Steuern nur mit Premium).
- Für Suche, Warteschlange, die Geräte-Liste mit Typ und Lautstärke, die Bibliothek, das Abspielen auf einem bestimmten Gerät und den Einschlaf-Timer: eine **Spotify-Anmeldung in HasOS** (siehe unten). Ohne sie gehen Wiedergabe, Geräte (aus der Quellen-Liste), Playlists, Bibliothek und Favoriten trotzdem über die Spotify-Integration.

### Spotify in HasOS anmelden (einmalig)

1. Auf [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) deine Spotify-App öffnen. Die App, die du für die Spotify-Integration angelegt hast, reicht. Sonst **Create app**, API **Web API**.
2. Als Redirect-URI muss `https://my.home-assistant.io/redirect/oauth` eingetragen sein. Unter **Settings** findest du **Client ID** und **Client secret**.
3. In Home Assistant: **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Spotify**.
4. Beim ersten Mal fragt Home Assistant nach Name, Client-ID und Client-Secret (Anwendungs-Anmeldedaten). Eintragen, dann bei Spotify **Zustimmen**.
5. Dashboard neu laden (**Strg + F5**).

Weitere Konten: Schritt 3 wiederholen. Spotify lässt neben dir höchstens fünf weitere Nutzer je App zu, die im Entwicklerportal unter **User Management** stehen müssen. Playlists von anderen Leuten kann Spotify für solche Apps sperren, dann steht in der Karte eine Fehlermeldung.

## Schnellstart

Über HACS installiert (HasOS-Integration)? Dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Spotify Karte“ suchen. Die Karte findet deinen Spotify-Player selbst. Oder **Manuell** wählen und diesen Basis-Code einfügen (Entity-ID durch deine ersetzen):

```yaml
type: custom:spotify-karte
entity: media_player.spotify_dein_konto
name: Spotify
bloecke:
  - typ: wiedergabe
    breite: 2
    hoehe: 2
  - typ: geraete
    titel: Geräte
    breite: 2
  - typ: warteschlange
    titel: Als Nächstes
    breite: 2
  - typ: playlists
    titel: Playlists
    breite: 4
  - typ: suche
    titel: Suche
    breite: 2
    hoehe: 2
  - typ: bibliothek
    titel: Bibliothek
    breite: 2
    hoehe: 2
```

Mit eigenen Gerätenamen, einem AV-Receiver, der erst eingeschaltet werden muss, und Favoriten:

```yaml
type: custom:spotify-karte
entity: media_player.spotify_dein_konto
geraete:
  - name: Denon AVR          # genau wie in Spotify
    anzeige: Wohnzimmer
    icon: mdi:audio-video
    einschalten: media_player.wohnzimmer_receiver   # wird eingeschaltet, wenn das Gerät in Spotify fehlt
    quelle: HEOS Music                               # optional danach diese Quelle wählen
  - name: Fernseher
    verstecken: true
bloecke:
  - typ: wiedergabe
    breite: 2
    hoehe: 2
  - typ: geraete
    breite: 2
  - typ: favoriten
    titel: Favoriten
    breite: 2
    eintraege:
      - name: Lieblingsplaylist
        uri: https://open.spotify.com/playlist/DEINE_ID
      - name: Hörbuch-Podcast
        uri: spotify:show:DEINE_ID
  - typ: timer
    titel: Einschlaf-Timer
    breite: 2
```

## Installation

**Über HACS (empfohlen):** HasOS installieren bzw. aktualisieren, Home Assistant neu starten, Strg + F5. Die Karte ist dann unter **+ Karte hinzufügen** verfügbar.

**Von Hand (nur die Karte, ohne Suche, Warteschlange und Timer):**

1. `spotify-karte.js` nach `/config/www/spotify-karte.js` kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**: `/local/spotify-karte.js?v=1.7.0`, Typ **JavaScript-Modul**.
3. Browser mit **Strg + F5** neu laden.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Spotify-Karte: Einstellungen">

</details>

## Funktionen

- **Kachel:** Cover, Playlist, Titel, Künstler, Fortschritt, Zufall, Zurück, Play/Pause, Weiter, Wiederholen, Lautstärke, aktuelles Gerät (antippen zum Wechseln), laufender Timer und bis zu 8 Playlists zum direkten Abspielen. Der Farbverlauf nimmt die Farbe des Covers. Läuft nichts, öffnet der Play-Knopf die Geräteauswahl.
- **Passt sich jeder Größe an:** Wird die Kachel kleiner gezogen, verschwinden erst die Playlists, dann Gerät und Lautstärke, der Rest wird verkleinert.
- **Geräte:** alle Spotify-Connect-Geräte mit Typ (Handy, Computer, Lautsprecher, AV-Receiver …) und Lautstärke. Antippen überträgt die Wiedergabe dorthin. Geräte, die gerade aus sind, kannst du über Home Assistant **einschalten lassen** (`einschalten`), die Karte wartet, bis das Gerät in Spotify erscheint, und spielt dann dort.
- **Playlists und Bibliothek:** Playlists, Lieblingssongs, Alben, Künstler, Podcasts, Zuletzt gehört, Top-Titel und Top-Künstler. Alles lässt sich öffnen; „Abspielen“ und „Zufällig“ für die ganze Playlist, ein Titel spielt die Playlist ab dort.
- **Suche** nach Titeln, Künstlern, Alben, Playlists und Podcasts. Titel abspielen oder in die Warteschlange hängen.
- **Warteschlange:** was gerade läuft und was als Nächstes kommt.
- **Einschlaf-Timer:** 15, 30, 45, 60 oder 90 Minuten oder bis zum Songende; läuft in Home Assistant weiter, auch wenn das Dashboard zu ist.
- **Favoriten:** eigene Knöpfe für Playlists, Alben, Künstler oder Podcasts. Einfach den Spotify-Link einfügen (in Spotify: ⋯ → Teilen → Link kopieren).
- Dazu wie bei allen HasOS-Karten: Blöcke für **Schalter** (z. B. die Anlage), **Tasten**, **Werte** und **Listen**.

## Optionen

### Allgemein

| Option | Standard | Beschreibung |
|---|---|---|
| `entity` | – | Der Spotify-Player (`media_player.spotify_…`) |
| `name` | `Spotify` | Name im Pop-up |
| `icon` | `mdi:spotify` | Icon |
| `popup_breite` | `1100` | Breite des Pop-ups in Pixeln |

### Kachel

| Option | Standard | Beschreibung |
|---|---|---|
| `kachel_lautstaerke` | `true` | Lautstärke-Regler |
| `kachel_geraet` | `true` | Aktuelles Gerät als Knopf (öffnet die Geräteauswahl) |
| `kachel_playlists` | `5` | Wie viele Playlists unten auf der Kachel (`0` = keine) |

### Geräte (`geraete`)

Optional. Ohne Einträge zeigt die Karte einfach alle Geräte, die Spotify meldet.

| Option | Beschreibung |
|---|---|
| `name` | Name des Geräts **genau wie in Spotify** |
| `anzeige` | Eigener Name in der Karte |
| `icon` | Eigenes Icon |
| `einschalten` | Entität, die eingeschaltet wird, wenn das Gerät gerade nicht in Spotify auftaucht (`media_player`, `switch`, `script` …) |
| `quelle` | Optional: diese Quelle danach am `einschalten`-Player wählen (z. B. `HEOS Music`) |
| `verstecken` | `true` blendet das Gerät aus |

### Blöcke (`bloecke`)

Jeder Block hat `typ`, `titel`, `breite` (1–4) und `hoehe` (1–3).

| Typ | Inhalt | Eigene Optionen |
|---|---|---|
| `wiedergabe` | Großes Cover, Spulen, Steuerung, Lautstärke, Knöpfe für Gerät, Timer und Playlist | – |
| `geraete` | Spotify-Connect-Geräte | – |
| `playlists` | Deine Playlists als Cover | `anzahl` (Höhe 1 = Reihe zum Wischen, ab Höhe 2 Raster) |
| `bibliothek` | Reiter für Playlists, Lieblingssongs, Alben, Künstler, Podcasts, Zuletzt gehört, Top-Titel, Top-Künstler | `start` (erster Reiter, z. B. `current_user_saved_tracks`), `ausblenden` (Liste von Reitern) |
| `suche` | Suchfeld mit Filter | – (braucht HasOS 2.10) |
| `warteschlange` | Jetzt und als Nächstes | `anzahl` (Standard 20; braucht HasOS 2.10) |
| `favoriten` | Eigene Knöpfe | `eintraege` mit `name`, `uri` (Spotify-Link oder URI), `icon` |
| `timer` | Einschlaf-Timer | – (braucht HasOS 2.10) |
| `schalter`, `tasten`, `werte`, `liste` | Beliebige Entitäten | `eintraege` mit `entity`, `name`, `icon` |

### Farben

Wie bei allen HasOS-Karten im Editor unter **Farben** (siehe [Haupt-README](https://github.com/txmscr/HasOS#farben--bei-allen-karten-gleich)): `kachel_hintergrund`, `kachel_farbe`, `kachel_bild`, `kachel_abdunkeln`, `verlauf`, `verlauf_modus` (`standard`, `status` = Farbe des Covers, `eigene`), `verlauf_farbe`, `verlauf_staerke`, `verlauf_position`, `popup_hintergrund`, `popup_farbe`, `popup_bild`, `popup_abdunkeln`, `block_hintergrund`, `block_farbe`, `block_deckkraft`, `akzent`, `akzent_farbe`. Die Akzentfarbe (Standard Spotify-Grün `#1db954`) färbt Play/Pause, Fortschritt, Regler, das aktive Gerät und gewählte Reiter. Für den einheitlichen HasOS-Look `akzent: farbe` und `akzent_farbe: "#f1ede4"` setzen.

## Gut zu wissen

- Spotify zeigt nur Geräte, die gerade wach sind (Spotify-App offen oder Lautsprecher an). Für Geräte, die schlafen, gibt es `einschalten`.
- Die Suche liefert höchstens 10 Treffer je Art. Das ist eine Grenze von Spotify für eigene Apps.
- Lieblingssongs speichern („Herz“) geht nicht, weil die Spotify-Integration von Home Assistant dafür keine Berechtigung anfragt.

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

### 1.7.0
- Suche, Warteschlange, Geräte, Bibliothek und Timer laufen über eine eigene Spotify-Anmeldung in HasOS (einmal einrichten, siehe oben); die Spotify-Integration wird nicht mehr mitbenutzt. Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.

### 1.6.5
- Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.

### 1.6.4
- Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.

### 1.6.3
- Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.

### 1.6.2
- Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.

### 1.6.1
- Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.

### 1.6.0
- Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen.

### 1.5.2
- Design IOS: alle Pop-ups und Unter-Pop-ups (z. B. Wetter-Tag) haben jetzt dasselbe dichte, matte Glas wie die anderen Karten, Abdunkelung einheitlich mit Unschärfe.

### 1.5.1
- Designs gelten jetzt auch, wenn das Pop-up als Karte im Dashboard liegt (Pop-up als Karte); vorher blieb es im Standard-Design.

### 1.5.0
- Designs: Silence mit gedeckten, unterscheidbaren Farbtönen je Wert (Balken, Graphen) und dunkler Balken-Spur, Rot nur bei Fehlern; IOS-Wetter-Pop-up als buntes Wandbild statt grauem Glas. Modern unverändert.

### 1.4.0
- Designs IOS, Tec und Silence: Farben in Kachel, Pop-ups, Detail-Fenstern und Graphen durchgehend angepasst (Pop-up-Hintergründe nicht mehr grau, eigene Farbpalette je Design, Silence einfarbig mit Rot nur für Fehler). Modern unverändert.

### 1.3.0
- Die Designs gibt es jetzt auch als echte Home-Assistant-Themes „HasOS Modern/IOS/Tec/Silence“: wählbar im Profil (Theme) und pro Ansicht („Design“), die Karten folgen dem Theme automatisch.

### 1.2.0
- Neu: vier Designs (HasOS Modern, IOS, Tec, Silence) für Kachel, Pop-ups und Graphen, zentral über die Entität „HasOS Design“ oder pro Karte im Editor (Farben → Design). Modern bleibt unverändert.

| Version | Änderung |
|---|---|
| 1.1.3 | Kleine Vorsorge: Die Kachel wird nur noch neu gebaut, wenn sich der Inhalt wirklich ändert (gleiche Korrektur wie bei der Haus-Status-Karte, damit nichts flackert). |
| 1.1.2 | Fehler behoben (Pop-up als Karte): Detail-Fenster (z. B. Verlauf, Tag, Kamera-Vollbild) liegen jetzt über allen anderen Karten und in voller Größe, auch wenn die Karte verkleinert ist |
| 1.1.1 | Fehler behoben (Pop-up als Karte): Karte wird nach dem Verschieben im Raster wieder angezeigt, Bearbeiten-Symbole im Dashboard nicht mehr verdeckt, Hintergrund füllt die ganze Karte. Der Schalter steht jetzt im Abschnitt „Farben“ |
| 1.1.0 | Neu: Schalter „Pop-up als Karte im Dashboard anzeigen“ im Editor (`popup_als_karte`, ab HasOS 2.14.0). Die Kachel verschwindet, der Inhalt des Pop-ups steht direkt als Karte im Dashboard. Passt sich jeder Größe an (verkleinert oder vergrößert den Inhalt beim Ziehen). Ausgeschaltet ändert sich nichts |
| 1.0.1 | Playlists und Bibliothek gehen jetzt auch, wenn Spotify auf dem Handy spielt (vorher „Player does not support browsing media“). Mit HasOS ab 2.10.4 lädt die Karte die Bibliothek direkt über die Integration; Fehler werden nach 20 s neu versucht |
| 1.0.0 | Erste Version: Kachel mit Cover, Steuerung, Lautstärke, Gerät und Playlists; Pop-up mit Wiedergabe, Geräten (auch einschalten), Playlists, Bibliothek, Suche, Warteschlange, Favoriten und Einschlaf-Timer; Playlists, Alben und Künstler mit allen Titeln |

</details>
