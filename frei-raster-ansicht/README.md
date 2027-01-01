# Frei-Raster-Ansicht (`custom:frei-raster-ansicht`)

Ein eigener **Ansichtstyp** für Home-Assistant-Dashboards. Du fügst Karten wie gewohnt über „+“ hinzu und schiebst sie im Bearbeitungsmodus **frei auf ein feines Raster**. Lücken sind erlaubt, nichts rutscht automatisch zusammen, und die Karten sind bei jeder Fenstergröße gleich groß.

**Aktuelle Version:** 3.5.1

## Schnellstart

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

## Funktionen

- Karten wie gewohnt hinzufügen über „+“ und die normale Kartenauswahl
- Karten im Bearbeitungsmodus frei verschieben, sie rasten auf dem Raster ein
- Größe über die blaue Ecke ändern, ein Doppelklick auf die Ecke setzt die Höhe auf automatisch
- Pro Karte Knöpfe zum Bearbeiten, Duplizieren und Löschen, ein Doppelklick auf die Karte öffnet den Editor
- Positionen werden beim Loslassen sofort im Dashboard gespeichert
- Feste Zellgröße in Pixeln: Karten bleiben bei jeder Fenstergröße gleich groß, bei schmalem Fenster wird seitlich gescrollt
- Außerhalb des Bearbeitungsmodus wird der ganze Kartenblock mittig ausgerichtet, Abstände und Positionen bleiben gleich
- Gleicher Abstand rundum: Karten füllen ihren Kasten exakt aus
- Eigenes Handy-Layout: Unter einer einstellbaren Bildschirmbreite stehen alle Karten in voller Breite untereinander, in der Reihenfolge wie am PC. Optional gibt es ein eigenes frei verschiebbares Handy-Layout (`mobil_frei: true`)
- Knopf „Karten aus Abschnitten übernehmen“ holt beim Umstellen einer bestehenden Abschnitte-Ansicht alle Karten ins freie Raster
- Versionsanzeige im Bearbeitungsmodus, damit du siehst, ob die neue Datei geladen ist

## Installation

1. Kopiere `frei-raster-ansicht.js` nach **`/config/www/frei-raster-ansicht.js`**. Der Ordner `www` erscheint in Home Assistant als `/local/`.
2. Öffne in Home Assistant **Einstellungen → Dashboards → ⋮ (oben rechts) → Ressourcen → Ressource hinzufügen**.
   - URL: `/local/frei-raster-ansicht.js?v=3.5.1`
   - Ressourcentyp: **JavaScript-Modul**
3. Leere den Browser-Cache: am PC mit **Strg + F5**, in der Companion-App unter **Einstellungen → Companion App → Fehlerbehebung → Frontend-Cache zurücksetzen**, danach die App neu starten.
4. Öffne das Dashboard → Stift → Stift an der gewünschten Ansicht → **⋮ → Im YAML-Editor bearbeiten** und setze `type: custom:frei-raster-ansicht` (siehe Beispiel unten).
5. Wenn die Ansicht vorher eine Abschnitte-Ansicht war, erscheint im Bearbeitungsmodus der Knopf **„Karten aus Abschnitten übernehmen“**. Ein Klick verschiebt alle Karten ins freie Raster.

> **Update:** Erhöhe bei jedem Update die Zahl hinter `?v=` (zum Beispiel `?v=3.5.1`), sonst lädt der Browser die alte Datei aus dem Cache.

> **Hinweis:** Die Ansicht lässt sich im Dialog „Ansicht anpassen“ nicht als Layout auswählen, weil es ein eigener Typ ist. Du stellst ihn einmal im YAML der Ansicht ein.

## YAML-Beispiel (alle Optionen)

```yaml
views:
  - type: custom:frei-raster-ansicht
    title: Home
    path: home
    icon: mdi:home
    zellen_breite: 20          # feste Breite einer Rasterzelle am PC in px
    zeilen_hoehe: 16           # feste Höhe einer Rasterzeile in px
    abstand: 8                 # Abstand rund um jede Karte in px
    rand: 12                   # Außenrand der Ansicht in px
    std_breite: 16             # Breite neuer Karten in Zellen (16 × 20 px = 320 px)
    mittig: true               # Kartenblock außerhalb des Bearbeitungsmodus mittig ausrichten
    max_breite: 0              # maximale Breite der Ansicht in px (0 = unbegrenzt)
    mobil_unter: 800           # unter dieser Bildschirmbreite gilt das Handy-Layout (0 = nie)
    mobil_frei: false          # false = Handy: Karten untereinander | true = eigenes freies Handy-Layout
    mobil_spalten: 12          # Rasterspalten am Handy (nur bei mobil_frei: true)
    raster_farbe: "rgba(255,255,255,0.07)"   # Farbe der Rasterlinien im Bearbeitungsmodus
    cards:
      - type: custom:raum-karte
        name: Wohnzimmer
        climate: climate.wohnzimmer
        view_layout:           # wird beim Verschieben automatisch gesetzt
          spalte: 30           # Position von links in Zellen
          zeile: 0             # Position von oben in Zeilen
          breite: 16           # Breite in Zellen
          hoehe: 12            # Höhe in Zeilen (weglassen = automatisch)
          mobil:               # nur bei mobil_frei: true
            spalte: 0
            zeile: 0
            breite: 12
            hoehe: 12
      - type: custom:energie-fluss-karte
        # ... deine Kartenkonfiguration
        view_layout:
          spalte: 47
          zeile: 0
          breite: 16
          hoehe: 12
```

`view_layout` musst du nicht von Hand eintragen. Es wird gesetzt, sobald du eine Karte im Bearbeitungsmodus verschiebst oder ihre Größe änderst. Karten ohne `view_layout` werden automatisch unter den anderen eingereiht.

## Optionen der Ansicht

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `type` | Text | – | Immer `custom:frei-raster-ansicht` |
| `zellen_breite` | Zahl (px) | `20` | Feste Breite einer Rasterzelle am PC. Karten bleiben dadurch bei jeder Fenstergröße gleich breit |
| `zeilen_hoehe` | Zahl (px) | `16` | Feste Höhe einer Rasterzeile |
| `abstand` | Zahl (px) | `8` | Abstand rund um jede Karte |
| `rand` | Zahl (px) | `12` | Außenrand der ganzen Ansicht |
| `std_breite` | Zahl (Zellen) | `16` | Breite neu hinzugefügter Karten am PC |
| `mittig` | Ja/Nein | `true` | Richtet den Kartenblock außerhalb des Bearbeitungsmodus waagerecht mittig aus |
| `max_breite` | Zahl (px) | `0` | Maximale Breite der Ansicht, `0` = unbegrenzt |
| `mobil_unter` | Zahl (px) | `800` | Unter dieser Bildschirmbreite gilt das Handy-Layout, `0` = nie |
| `mobil_frei` | Ja/Nein | `false` | `false`: Karten am Handy in voller Breite untereinander. `true`: eigenes, frei verschiebbares Handy-Layout |
| `mobil_spalten` | Zahl | `12` | Anzahl der Rasterspalten am Handy, nur bei `mobil_frei: true` |
| `raster_farbe` | CSS-Farbe | `rgba(255,255,255,0.07)` | Farbe der Rasterlinien im Bearbeitungsmodus |

## Optionen pro Karte (`view_layout`)

| Name | Typ | Standard | Beschreibung |
|---|---|---|---|
| `spalte` | Zahl | – | Position von links in Rasterzellen |
| `zeile` | Zahl | – | Position von oben in Rasterzeilen |
| `breite` | Zahl | `std_breite` | Breite in Rasterzellen |
| `hoehe` | Zahl | automatisch | Höhe in Rasterzeilen, ohne Angabe richtet sie sich nach dem Inhalt |
| `mobil` | Objekt | – | Eigene Position am Handy (`spalte`, `zeile`, `breite`, `hoehe`), nur bei `mobil_frei: true` |

Die Schlüssel sind bewusst deutsch. `x`/`y` würden nicht funktionieren, weil Home Assistant `y` in YAML als `true` liest.

## Bedienung

| Aktion | So geht's |
|---|---|
| Karte hinzufügen | Bearbeitungsmodus → „+“ unter den Karten |
| Verschieben | Karte anfassen und ziehen |
| Größe ändern | Blaue Ecke unten rechts ziehen |
| Höhe automatisch | Doppelklick auf die blaue Ecke |
| Bearbeiten | Stift-Knopf oder Doppelklick auf die Karte |
| Duplizieren / Löschen | Knöpfe oben rechts an der Karte |
| Handy-Layout zurücksetzen | Bearbeitungsmodus am Handy (nur bei `mobil_frei: true`) |

## Vorschau

**Ansicht (Kartenblock mittig ausgerichtet)**

![Frei-Raster-Ansicht – normale Ansicht](images/vorschau-ansicht.png)

**Bearbeitungsmodus mit Raster, Verschieben, Größenecke und Knöpfen**

![Frei-Raster-Ansicht – Bearbeitungsmodus](images/vorschau-bearbeiten.png)

Das Kamerabild ist in den Vorschaubildern unkenntlich gemacht.

## Changelog

### 3.5.1
- Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.

### 3.5.0
- Karten füllen ihren Rasterkasten exakt aus, der Abstand ist dadurch oben, unten und seitlich überall gleich
- Überstehender Inhalt wird in der normalen Ansicht abgeschnitten, im Bearbeitungsmodus nicht

### 3.4.0
- Die Handy-Erkennung richtet sich nach der Bildschirmbreite und nicht mehr nach der (durch das Raster verbreiterten) Fläche
- Versionsanzeige im Bearbeitungsmodus

### 3.3.0
- Handy: Standardmäßig stehen alle Karten in voller Breite untereinander, in der Reihenfolge wie am PC
- Neue Option `mobil_frei` für ein eigenes, frei verschiebbares Handy-Layout

### 3.2.0
- Kartenblock wird außerhalb des Bearbeitungsmodus mittig ausgerichtet (Option `mittig`)

### 3.1.0
- Feste Zellgröße am PC (`zellen_breite`): Karten sind bei jeder Fenstergröße gleich groß, bei schmalem Fenster wird seitlich gescrollt
- Neue Standardbreite für neue Karten: 16 Zellen

### 3.0.0
- Getrennte Layouts für PC und Handy (`mobil_unter`, `mobil_spalten`)
- Höhe wird beim Verschieben fest gespeichert, damit das Layout stabil bleibt
- Knopf „Handy-Layout zurücksetzen“

### 2.1.0
- Positions-Schlüssel auf `spalte`, `zeile`, `breite`, `hoehe` umgestellt, weil `y` in YAML als `true` gelesen wird

### 2.0.0
- Erste Version als eigener Ansichtstyp: Karten über „+“ hinzufügen, frei verschieben, Größe ändern, bearbeiten, duplizieren, löschen
- Knopf „Karten aus Abschnitten übernehmen“

### 1.0.0
- Vorgänger `custom:frei-raster-karte` als einzelne Karte in einer Panel-Ansicht (ersetzt durch diesen Ansichtstyp)
