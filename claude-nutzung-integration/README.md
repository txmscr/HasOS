# Claude-Nutzung (Integration)

Teil der **HasOS-Integration** – du brauchst kein anderes HACS-Plugin mehr (bisher: „Claude Usage“ von trickv). Sie liest den Verbrauch deines Claude-Abos (Session 5 h, Woche, Sonnet/andere Modelle, Zusatznutzung) und legt ihn als Sensoren an. Die [Claude-Nutzung-Karte](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-karte) zeigt sie an.

> **Stand:** gebaut und mit automatischen Tests geprüft (Anmeldung, Sensoren, IDs). **Noch nicht in einem echten Home Assistant mit echtem Claude-Konto getestet.** Bitte nach dem Einspielen kurz prüfen, ob die Werte stimmen.

## Einrichten (neu)

1. **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Claude-Nutzung**
2. **Bei Claude anmelden**: den Link im Dialog öffnen, bei Claude anmelden und Zugriff erlauben.
3. Den danach angezeigten **Code** kopieren, im Dialog einfügen, **Absenden**.

Die Anmeldung bleibt in Home Assistant (nur Lesezugriff auf deinen Verbrauch, Berechtigung `user:profile`). Mehrere Konten gehen: den Dialog einfach noch einmal ausführen.

## Umstieg von „Claude Usage“ (HACS)

HasOS liest die Anmeldung der alten Integration nicht mehr aus, du meldest dich neu an. Wer früher schon übernommen hat, muss nichts tun.

1. **Einstellungen → Geräte & Dienste → Claude Usage → ⋮ → Löschen**.
2. In HACS **Claude Usage → ⋮ → Entfernen**, dann Home Assistant neu starten.
3. **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Claude-Nutzung** und anmelden (siehe oben).

Erst löschen, dann anmelden: Dann sind die Entitäts-IDs frei, und die neuen Sensoren bekommen bei gleichem Konto normalerweise dieselben IDs. Karte und Verlauf laufen dann weiter. Andernfalls hängt Home Assistant ein `_2` an, und du wählst die Sensoren in der Karte neu aus.

## Entitäten

Gerät: **Claude Usage (Name – Abo)**, z. B. `Claude Usage (Tim - Max)`. Daraus entstehen z. B.:

| Entität (Beispiel) | Bedeutung |
|---|---|
| `sensor.claude_usage_tim_max_session_usage` | Session (5 h) in % |
| `…_session_reset_time` | Reset der Session (Zeitstempel) |
| `…_week_usage` | Woche, alle Modelle, in % |
| `…_week_usage_pace` | Abstand zum gleichmäßigen Verbrauch in Prozentpunkten (positiv = schneller als geplant) |
| `…_weekly_reset_time` | Reset der Woche |
| `…_weekly_sonnet_usage`, `…_weekly_sonnet_reset_time` | Woche Sonnet |
| `…_extra_usage_enabled`, `…_extra_usage`, `…_extra_usage_credits`, `…_extra_usage_limit` | Zusatznutzung |
| `…_api_error` | 0 = ok, 1 = Abfrage fehlgeschlagen |
| `…_session_limit_usage`, `…_weekly_all_models_limit_usage`, `…_weekly_<modell>_limit_usage` | je Grenze, entstehen automatisch (Attribute: `resets_at`, `severity`, `is_active`, …) |
| `…_<programm>_promo_credits` | Aktionsguthaben, falls vorhanden |

## Optionen

| Option | Standard | Bedeutung |
|---|---|---|
| Abstand (Sekunden) | 300 | Wie oft abgefragt wird (60–3600). Einstellungen → HasOS (Claude-Eintrag) → ⚙ Konfigurieren |

Läuft die Anmeldung ab oder wird sie widerrufen, meldet Home Assistant **„Neu authentifizieren“**; dort wieder Link öffnen und Code einfügen.

## Hinweis

Die Abfrage nutzt die Schnittstelle, die auch Claude Code für die Nutzungsanzeige verwendet. Sie ist nicht offiziell dokumentiert und kann sich ändern. Die Auswertung folgt der MIT-lizenzierten Integration [hass-claude-usage](https://github.com/trickv/hass-claude-usage) von Patrick van Staveren (Lizenztext in der [LICENSE](https://github.com/txmscr/HasOS/blob/main/LICENSE)).

## Changelog

- Die Übernahme der Anmeldung von „Claude Usage“ ist entfallen; Umstieg per neuer Anmeldung.
### 2.19.0
- Neu: Claude-Nutzung als Teil der HasOS-Integration (Anmeldung per Code, Übernahme der Anmeldung von „Claude Usage“, gleiche Entitäts-IDs, Abfrage-Abstand einstellbar).
