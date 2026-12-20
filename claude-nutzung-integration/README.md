# Claude-Nutzung (Integration)

Teil der **HasOS-Integration** – du brauchst kein anderes HACS-Plugin mehr (bisher: „Claude Usage“ von trickv). Sie liest den Verbrauch deines Claude-Abos (Session 5 h, Woche, Sonnet/andere Modelle, Zusatznutzung) und legt ihn als Sensoren an. Die [Claude-Nutzung-Karte](https://github.com/txmscr/HasOS/tree/main/claude-nutzung-karte) zeigt sie an.

> **Stand:** gebaut und mit automatischen Tests geprüft (Anmeldung, Übernahme, Sensoren, IDs). **Noch nicht in einem echten Home Assistant mit echtem Claude-Konto getestet.** Bitte nach dem Einspielen kurz prüfen, ob die Werte stimmen.

## Einrichten (neu)

1. **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Claude-Nutzung**
2. **Bei Claude anmelden**: den Link im Dialog öffnen, bei Claude anmelden und Zugriff erlauben.
3. Den danach angezeigten **Code** kopieren, im Dialog einfügen, **Absenden**.

Die Anmeldung bleibt in Home Assistant (nur Lesezugriff auf deinen Verbrauch, Berechtigung `user:profile`). Mehrere Konten gehen: den Dialog einfach noch einmal ausführen.

## Umstieg von „Claude Usage“ (HACS)

So bleiben Dashboard, Karte und Verlauf unverändert:

1. HasOS auf diese Version aktualisieren (HACS → HasOS → Aktualisieren), Home Assistant **neu starten**.
2. **Einstellungen → Geräte & Dienste → Integration hinzufügen → HasOS → Claude-Nutzung → „Anmeldung der Integration ‚Claude Usage‘ übernehmen“**.
3. Haken bei **„Alte Integration entfernen“** lassen (empfohlen) → **Absenden**. Die alte Integration wird entfernt, die neuen Sensoren bekommen **dieselben Entitäts-IDs** (gleicher Gerätename, gleiche Sensornamen), die Karte und der Verlauf laufen weiter.
4. Danach in HACS **Claude Usage → ⋮ → Entfernen**.
5. Karte im Browser neu laden (**Strg + F5**).

Ohne Haken bleibt die alte Integration bestehen; dann hängt Home Assistant an die neuen IDs ein `_2` an. Wenn die Übernahme nicht klappt: alte Integration von Hand löschen und über „Bei Claude anmelden“ neu anmelden.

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

### 2.19.0
- Neu: Claude-Nutzung als Teil der HasOS-Integration (Anmeldung per Code, Übernahme der Anmeldung von „Claude Usage“, gleiche Entitäts-IDs, Abfrage-Abstand einstellbar).
