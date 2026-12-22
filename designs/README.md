# HasOS Designs

Alle HasOS-Karten gibt es in **fünf Designs**. Das Design ändert Form und Farben von Kacheln, Pop-ups, Detail-Fenstern, Graphen und Knöpfen. Auch **fremde Karten** (z. B. die normalen Home-Assistant-Karten oder Karten anderer Entwickler) passen sich an, soweit sie die üblichen Home-Assistant-Theme-Werte nutzen (Kartenhintergrund, Ecken, Rahmen, Akzent- und Textfarben, Schrift).

**Aktuelle Version:** 1.4.0

| Design | Aussehen |
|---|---|
| **HasOS Modern** | Standard. Genau wie bisher: dunkel, Akzent Creme. Fremde Karten bekommen nur die gleichen runden Ecken. |
| **HasOS IOS** | Bunter Farbverlauf als Hintergrund, Karten aus dunklem Glas, sehr runde Formen, Akzent Orange |
| **HasOS Tec** | Eckiges Terminal-Design: Cyan, dünne Rahmen, Terminal-Schrift |
| **HasOS Silence** | Ruhig und neutral: dunkelgrau, flache Kacheln, leichtere Schrift. Nur Fehler sind kräftig rot, Warnungen dezent |
| **HasOS Signal** | Schwarzer Grund, volle Kacheln, kräftige Farben. Warnungen als orangener oder roter Rahmen, dazu mehr Infos auf einigen Kacheln |

Jedes Design hat feste Farben: Pop-ups, Blöcke, Graphen und Statusfarben werden an das Design angepasst (Tec: Cyan/Amber-Palette, IOS: Apple-Systemfarben, Silence: gedeckt und neutral). Das gilt unabhängig davon, welches Home-Assistant-Theme sonst aktiv ist.

## Design wählen

**Als Home-Assistant-Theme (am einfachsten):** Die HasOS-Integration bringt die fünf Designs als Themes mit: **HasOS Modern**, **HasOS IOS**, **HasOS Tec**, **HasOS Silence**, **HasOS Signal**. Du findest sie überall dort, wo Home Assistant ein Design anbietet:

- **Für dein Profil (alle Dashboards):** unten links auf deinen Namen tippen → **Theme** → „HasOS …“ wählen.
- **Nur für eine Ansicht:** Dashboard → Stift → bei der Ansicht den Stift → Feld **Design** → „HasOS …“ wählen (so kann eine Ansicht z. B. Silence sein, die andere Tec).
- **Für alle Nutzer als Standard:** Einstellungen → Dashboards bzw. Profil → Standard-Theme.

Die Karten folgen dem gewählten Theme automatisch. Sie erscheinen nach dem Neustart von Home Assistant und einem Neuladen der Seite (Strg+F5).

**Als Entität:** Wer lieber eine Auswahlliste mit Automationen schalten möchte: Die Entität **„HasOS Design“** (`select.hasos_design`) steht unter Einstellungen → Geräte & Dienste → Entitäten (dort ggf. den Filter „Kategorie“ so stellen, dass Konfigurations-Entitäten sichtbar sind, oder nach „HasOS Design“ suchen). Ein gewähltes Theme „HasOS …“ hat Vorrang vor der Entität.

```yaml
action: select.select_option
target:
  entity_id: select.hasos_design
data:
  option: HasOS Silence
```

**Nur für eine Karte:** Im Editor der Karte unter **Farben → Design** ein Design wählen, oder in YAML:

```yaml
type: custom:raum-karte
design: tec   # global (Standard), modern, ios, tec, silence oder signal
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` / `signal` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

Hinweis: Bei IOS, Tec, Silence und Signal setzt HasOS die Theme-Werte der Seite (Hintergrund, Kartenfarbe, Ecken, Akzent). Ein eigenes Home-Assistant-Theme wird dabei überdeckt. Mit **HasOS Modern** bleibt dein Theme bis auf die Ecken der Karten unverändert.

## Vorschau

Kachel, fremde Karte und Pop-up je Design:

| HasOS Modern | HasOS IOS |
|:---:|:---:|
| <img src="images/modern.png" width="420"> | <img src="images/ios.png" width="420"> |

| HasOS Tec | HasOS Silence |
|:---:|:---:|
| <img src="images/tec.png" width="420"> | <img src="images/silence.png" width="420"> |

HasOS Signal (Testdaten):

<img src="images/signal.png" width="640">

Pop-ups im Vergleich (oben links Modern, oben rechts IOS, unten links Tec, unten rechts Silence):

| Energie-Fluss | Claude-Nutzung |
|:---:|:---:|
| <img src="images/alle-energie-fluss.png" width="420"> | <img src="images/alle-claude-nutzung.png" width="420"> |

| Wetter |
|:---:|
| <img src="images/alle-wetter.png" width="640"> |

## Changelog

| Version | Änderung |
|---|---|
| 1.4.0 | **HasOS Silence** neu gestaltet (neutral, flach, leichtere Schrift, Warnrahmen) |
| 1.3.0 | Fünftes Design **HasOS Signal** |
| 1.2.0 | Farben in allen Pop-ups und Graphen durchgehend angepasst, Pop-ups nicht mehr grau, eigene Farbpalette je Design |
| 1.1.0 | Die Designs gibt es jetzt auch als Home-Assistant-Themes (Profil und pro Ansicht wählbar) |
| 1.0.0 | Erste Version (HasOS 2.15.0): vier Designs, Entität „HasOS Design“, Option `design` pro Karte, Anpassung fremder Karten |
