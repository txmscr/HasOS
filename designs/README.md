# HasOS Designs

Alle HasOS-Karten gibt es in **vier Designs**. Das Design ändert Form und Farben von Kacheln, Pop-ups, Detail-Fenstern, Graphen und Knöpfen. Auch **fremde Karten** (z. B. die normalen Home-Assistant-Karten oder Karten anderer Entwickler) passen sich an, soweit sie die üblichen Home-Assistant-Theme-Werte nutzen (Kartenhintergrund, Ecken, Rahmen, Akzent- und Textfarben, Schrift).

**Aktuelle Version:** 1.0.0 (HasOS 2.15.0)

| Design | Aussehen |
|---|---|
| **HasOS Modern** | Standard. Genau wie bisher: dunkel, Akzent Creme. Fremde Karten bekommen nur die gleichen runden Ecken. |
| **HasOS IOS** | Bunter Farbverlauf als Hintergrund, Karten aus dunklem Glas, sehr runde Formen, Akzent Orange |
| **HasOS Tec** | Eckiges Terminal-Design: Cyan, dünne Rahmen, Terminal-Schrift |
| **HasOS Silence** | Ganz ruhig: dunkles Blaugrau, fast einfarbig. Nur Fehler werden rot. |

## Design wählen

**Für alle Karten:** Die HasOS-Integration legt die Entität **„HasOS Design“** (`select.hasos_design`) an. Einstellungen → Geräte & Dienste → HasOS → Entität „HasOS Design“ öffnen und das Design auswählen. Alle Karten wechseln sofort. Das geht auch per Automation:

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
design: tec   # global (Standard), modern, ios, tec oder silence
```

| Option | Werte | Standard | Beschreibung |
|---|---|---|---|
| `design` | `global` / `modern` / `ios` / `tec` / `silence` | `global` | Design nur dieser Karte; `global` folgt der Entität „HasOS Design“ |

Hinweis: Bei IOS, Tec und Silence setzt HasOS die Theme-Werte der Seite (Hintergrund, Kartenfarbe, Ecken, Akzent). Ein eigenes Home-Assistant-Theme wird dabei überdeckt. Mit **HasOS Modern** bleibt dein Theme bis auf die Ecken der Karten unverändert.

## Vorschau

Kachel, fremde Karte und Pop-up je Design:

| HasOS Modern | HasOS IOS |
|:---:|:---:|
| <img src="images/modern.png" width="420"> | <img src="images/ios.png" width="420"> |

| HasOS Tec | HasOS Silence |
|:---:|:---:|
| <img src="images/tec.png" width="420"> | <img src="images/silence.png" width="420"> |

## Changelog

| Version | Änderung |
|---|---|
| 1.0.0 | Erste Version (HasOS 2.15.0): vier Designs, Entität „HasOS Design“, Option `design` pro Karte, Anpassung fremder Karten |
