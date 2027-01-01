# Proxmox-Karte

Eine Home-Assistant-Karte für **Proxmox VE**: Hosts, Cluster, VMs, Container und Storages mit Auslastung, Hardware, Snapshots, Backups, Aufgaben und Verlaufsgraphen. Läuft mit einem einzelnen Host, einem Cluster und optional mit Proxmox Backup Server als Backup-Speicher. Die Daten kommen aus der **eigenen Proxmox-Integration von HasOS** (kein HACS-Zusatz nötig).

**Aktuelle Version:** 1.4.6 (benötigt HasOS 2.22.0)

> **Teststand:** Die Karte und die Integration sind mit Mock-Daten im Browser und mit Python-Tests (4970 grün) geprüft, **noch nicht an einem echten Proxmox und in einem echten Home Assistant**. Bitte melde, was nicht passt.

| Kachel | Pop-up |
|:---:|:---:|
| <img src="images/kachel.png" width="300" alt="Proxmox-Karte: Kachel"> | <img src="images/popup.png" width="520" alt="Proxmox-Karte: Pop-up"> |

<details>
<summary><b>Code zum Kopieren (YAML)</b></summary>

```yaml
type: custom:proxmox-karte
name: Proxmox
```

</details>

## Schnellstart

Zuerst die Integration einrichten (siehe unten), dann Dashboard → **Stift** → **+ Karte hinzufügen** → „Proxmox“ suchen **oder** **Manuell**:

```yaml
type: custom:proxmox-karte
name: Proxmox
```

Alles Weitere stellst du im visuellen Editor ein.

## Einstellungen

Alles lässt sich ohne YAML einstellen. Die Einstellungen aller HasOS-Karten sind gleich aufgebaut: zuerst **Allgemein**, dann die Abschnitte dieser Karte, dann **Farben** (bei Karten mit Pop-up-Blöcken folgen die Blöcke darunter).

<details>
<summary><b>Bild vom Editor</b></summary>

<img src="images/editor.png" width="420" alt="Proxmox-Karte: Einstellungen">

</details>

## Einrichtung der Integration

1. In Proxmox: **Rechenzentrum → Berechtigungen → API-Token → Hinzufügen**.
   - Benutzer z. B. `root@pam`, Token-ID z. B. `hasos`
   - **Privilegientrennung** abwählen (oder dem Token die Rolle `PVEAuditor` geben)
   - Das **Secret** wird nur einmal angezeigt, kopiere es.
2. In Home Assistant: **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Proxmox VE**.
3. Eintragen: Host (IP oder Name), Port (Standard 8006), Token-ID im Format `benutzer@realm!tokenname`, Secret. „SSL-Zertifikat prüfen“ ist aus, weil Proxmox meist ein selbst signiertes Zertifikat hat.
4. Das Token bleibt in Home Assistant. Der Browser spricht nur mit Home Assistant, nie direkt mit Proxmox (außer beim Konsolen-Knopf).

**Rechte für Aktionen:** Für Start/Stop/Neustart/Snapshot brauchst du die Rolle `PVEVMAdmin`, für Backups zusätzlich `PVEDatastoreUser`. Nur lesen genügt mit `PVEAuditor`; Gast-Agent-Angaben (IP-Adressen) brauchen evtl. mehr Rechte, die Karte zeigt dann „Berechtigung fehlt“.

## Installation der Karte

Über HACS (HasOS) ist die Karte automatisch dabei. Von Hand:

1. Lade [`proxmox-karte.js`](proxmox-karte.js) herunter und kopiere sie nach **`/config/www/`**.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**: URL `/local/proxmox-karte.js?v=1.4.6`, Typ **JavaScript-Modul**.
3. Cache leeren: am PC **Strg + F5**, in der Companion-App Frontend-Cache zurücksetzen.

> Bei Updates die Zahl hinter `?v=` erhöhen und den Cache leeren.

## Funktionen

- **Kachel** (komplett frei einstellbar): Blöcke Kopf, Zähler, Auslastung, Liste und Hinweise, jeweils an/aus, verschiebbar, duplizierbar
- **Pop-up** mit Reitern Übersicht, Knoten, VMs, Container, Storages, Aufgaben; Reiter und Abschnitte je Ansicht an/aus und sortierbar
- **Details** zu jedem Knoten, jeder VM, jedem Container und jedem Storage: Auslastung, Hardware, Netzwerk, Laufwerke, Snapshots, Backups, Aufgaben, SMART und ZFS
- **Alles antippbar:** jeder Wert öffnet einen Graphen mit Zeitraum Stunde / Tag / Woche / Monat / Jahr
- **Aktionen** (im Editor ein- und ausschaltbar, nur für Administratoren): Starten, Herunterfahren, Stoppen, Neustarten, Snapshot, Backup, jeweils mit Bestätigung
- **Konsole:** ein Knopf, der die Proxmox-Konsole in einem neuen Fenster öffnet (nur Administratoren)
- Farben, Designs (Modern, IOS, Tec, Silence) und „Pop-up als Karte“ wie bei allen HasOS-Karten

Entitäten der Integration: Zusammenfassungs-Sensoren, CPU und RAM je Knoten, Belegung je Storage in Prozent, „Knoten online“ und „Gast läuft“ als Binärsensoren.

## Grenzen

- Proxmox liefert keine CPU-Temperatur, nur Festplatten-Temperaturen per SMART.
- Netzwerk- und Platten-Zähler auf der Kachel sind seit dem Start summiert, die Graphen zeigen Raten.
- Die Übersicht sehen alle HA-Benutzer, Details, Aktionen und Konsole nur Administratoren.

## Optionen

| Option | Bedeutung | Standard |
|---|---|---|
| `name` | Titel der Karte | Proxmox |
| `icon` | Icon der Kachel | mdi:server |
| `entry_id` | Eintrag, falls mehrere Proxmox eingerichtet sind | erster |
| `aktionen` | Aktions-Knöpfe an/aus | an |
| `konsole` | Konsolen-Knopf an/aus | an |
| `aktualisieren` | Abfrage-Abstand der Karte in Sekunden | 15 |
| `listen_max` | Lange Listen im Pop-up (Netzwerk, Updates, Snapshots, Backups, Inhalt, Aufgaben, Hardware …) auf so viele Einträge kürzen, mit „Mehr anzeigen“ / „Weniger anzeigen“; `0` = nie kürzen | 6 |
| `zeitraum` | Standard-Zeitraum der Graphen | Tag |
| `schwelle_cpu`, `schwelle_ram`, `schwelle_speicher` | Warnschwelle in % | 80 / 85 / 85 |
| `kritisch_speicher` | kritische Schwelle Storage in % | 95 |
| `vorlagen_zeigen` | Vorlagen anzeigen | aus |
| `verstecke_gaeste`, `verstecke_storages`, `verstecke_knoten` | Liste von Namen/IDs, die ausgeblendet werden | leer |
| `kachel` | Blöcke der Kachel | siehe Editor |
| `reiter` | Reiter im Pop-up | alle |
| `ansicht_uebersicht`, `ansicht_knoten`, `ansicht_vm`, `ansicht_ct`, `ansicht_storage` | Abschnitte je Ansicht | alle |
| Farben, `design`, `popup_als_karte` | wie bei allen Karten | – |

Die genauen Werte setzt der Editor; im YAML erscheint nur, was vom Standard abweicht.

## Pop-up als Karte

Im Editor unter **Farben** den Schalter **„Pop-up als Karte im Dashboard anzeigen (Kachel aus)“** einschalten (YAML: `popup_als_karte: true`). Die Kachel verschwindet, der Inhalt des Pop-ups steht als Karte im Dashboard und bleibt antippbar.

## Designs

Die Karte gibt es in fünf Designs: **HasOS Modern** (Standard), **HasOS IOS**, **HasOS Tec**, **HasOS Silence** und **HasOS Signal**. Alle Karten stellst du gemeinsam über die Entität **„HasOS Design“** (`select.hasos_design`) oder das gleichnamige Home-Assistant-Theme um. Für eine einzelne Karte: Editor → **Farben → Design** (YAML: `design: tec`). [Bilder aller Designs](https://github.com/txmscr/HasOS/tree/main/designs)

## Changelog

<details>
<summary><b>Alle Versionen</b></summary>

- **1.4.6**: Die Designs werden nicht mehr im Browser in die Theme-Liste von Home Assistant geschrieben; die Themes „HasOS …“ liefert die Integration als Datei.
- **1.4.5**: Einstellungen neu geordnet: in jeder HasOS-Karte gleich in Abschnitten mit Überschrift. Anleitung und Bilder neu. Am Aussehen der Karte ändert sich nichts.
- **1.4.4**: Design **Signal**: Hintergrund von Karten und Pop-ups ist jetzt RGB 20 20 20.
- **1.4.3**: Design **Signal**: Hintergründe wie bei Modern, kein blauer Verlauf mehr auf den Kacheln.
- **1.4.2**: Design **Signal**: Kartenhintergrund, Pop-ups und Ränder sind neutral grau statt leicht bläulich.
- **1.4.1:** Design **Silence** neu: neutrale, flache Kacheln, eckiger, leichtere Schrift, nur Fehler kräftig rot; Warnrahmen und Zusatzinfos wie bei Signal. Die anderen Designs sind unverändert.
- **1.4.0:** Neues 5. Design **HasOS Signal** (schwarzer Grund, kräftige Farben) für Kachel, Pop-ups und Graphen. Nur in diesem Design: Rahmen in Rot/Orange bei Fehlern und Warnungen.
- **Karte 1.3.0 / HasOS 2.26.0:** Die Kachel verkleinert sich nicht mehr, sondern zeigt je nach Größe mehr oder weniger. Klein: Kopf und Auslastung. Mittel: dazu die Zähler (VMs, Container). Groß: dazu Listen und Hinweise.
- **Karte 1.2.0 / HasOS 2.22.0:** Lange Listen im Pop-up werden gekürzt (Standard 6 Einträge) mit „Mehr anzeigen (N weitere)“ und „Weniger anzeigen“. Gilt für Netzwerkschnittstellen, Dateisysteme, Updates, Snapshots, Backups, Speicher-Inhalt, Aufgaben, Festplatten, Dienste und lange Hardware-Listen. Anzahl im Editor unter „Allgemein“ (`listen_max`, 0 = nie kürzen). Dadurch bleiben die Spalten ähnlich hoch.
- **Karte 1.1.1 / HasOS 2.21.1:** Handyansicht: Zeilen in den Listen (VMs, Container, Knoten, Storages, Kachel) brechen auf schmaler Breite um. Name und ID stehen immer oben, die Werte (CPU, RAM, Disk, Netz, Laufzeit …) darunter in einem Raster; nichts wird mehr abgeschnitten. Kopfzeile des Pop-ups mit Icon-Knopf für die Konsole, Zeitraum- und Metrik-Knöpfe passen in die Breite.
- **Karte 1.1.0 / HasOS 2.21.0:** Platzsparendere Anordnung: In allen Pop-ups (Übersicht, Host, VM, Container, Storage) stehen kleine Blöcke (Belegung, Eigenschaften, Leistung, Hardware …) nebeneinander und füllen die Breite, auf dem Handy untereinander. Große Blöcke (Verlauf, Listen, Aufgaben) gehen über die volle Breite. Die Reihenfolge im Editor bleibt verschiebbar. Auch die Kachel ordnet Zähler, Auslastung und Hinweise bei breiter Kachel nebeneinander an.
- **Karte 1.0.1 / HasOS 2.20.1:** Ein Klick neben das Pop-up schließt es wieder (wie bei allen anderen Karten). Bei `popup_als_karte: true` bleibt Schließen gesperrt.
- **Karte 1.0.0 / HasOS 2.20.0:** Erste Version mit eigener Proxmox-Integration; alle Balken und Werte in Listen sind beschriftet (CPU, RAM, Disk, Netz, Laufzeit, ID, Knoten).

</details>
