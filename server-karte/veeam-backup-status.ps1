# HasOS - Veeam-Backup-Status an Home Assistant senden
# Laeuft auf dem Veeam-Rechner (Windows PowerShell 5.1, als Administrator / SYSTEM).
# Liest Jobs, Protokoll und Repository-Speicher aus Veeam Backup & Replication und
# schickt sie als JSON an den HasOS-Webhook. Alle Angaben ausser der Adresse sind optional.
#
# Von Hand starten: Rechtsklick auf die Datei -> "Mit PowerShell ausfuehren" (fragt selbst nach
# Administratorrechten, das Fenster bleibt danach 60 Sekunden offen oder bis zu einem Tastendruck).
#
# Einrichtung: siehe README der Server-Karte (Abschnitt "Backup-Status").

# --- Hier eintragen: die Adresse aus dem Backup-Pop-up der Server-Karte (Einrichtung anzeigen) ---
# Wichtig: die Adresse steht zwischen den beiden Hochkommas '...'
$WebhookUrl = 'http://HOME-ASSISTANT-IP:8123/api/webhook/DEINE-KENNUNG'

# --- Einstellungen ---
$TageRueckwaerts = 120   # so alt duerfen die gelesenen Laeufe hoechstens sein
$LaeufeProJob    = 10    # wie viele letzte Laeufe pro Job mitgeschickt werden
$MaxMeldungen    = 200   # Protokollzeilen des letzten Laufs
$MaxMeldungenAlt = 100   # Protokollzeilen je frueherem Lauf
$MaxDetails      = 80    # Detailzeilen je Ordner/VM im letzten Lauf (Warnungen und Fehler immer)
$MaxDetailsAlt   = 20    # Detailzeilen je Ordner/VM in frueheren Laeufen
$Versuche        = 10    # Senden wiederholen, falls das Netzwerk nach dem Start noch nicht bereit ist
$WarteSekunden   = 30

$ErrorActionPreference = 'Stop'
$LogOrdner = Join-Path $env:ProgramData 'HasOS'
New-Item -ItemType Directory -Force -Path $LogOrdner | Out-Null
$LogDatei = Join-Path $LogOrdner 'veeam-status.log'

# Von Hand gestartet (eigene Windows-Sitzung) oder von der geplanten Aufgabe (Sitzung 0)?
$Fenster = (Get-Process -Id $PID).SessionId -ne 0

# Von Hand ohne Administratorrechte gestartet: genau EINMAL mit Rechten neu oeffnen.
# Der zweite Start bekommt 'erhoeht' mit und oeffnet nie wieder ein Fenster (keine Schleife moeglich).
if ($Fenster -and $env:OS -eq 'Windows_NT' -and $args -notcontains 'erhoeht') {
    $admin = $false
    try { $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator) } catch { }
    if (-not $admin) {
        try {
            Start-Process powershell.exe -Verb RunAs -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" erhoeht"
            exit 0
        } catch { Write-Host 'Ohne Administratorrechte kann Veeam evtl. nicht gelesen werden.' -ForegroundColor Yellow }
    }
}

# Ergebnis anzeigen und beenden. timeout statt Read-Host: so kann nie etwas haengen bleiben.
function Exit-Skript($code) {
    if ($Fenster) {
        if ($code -eq 0) { Write-Host "`nFERTIG: Home Assistant hat den Bericht bekommen." -ForegroundColor Green }
        else { Write-Host "`nFEHLGESCHLAGEN. Details oben oder in $LogDatei" -ForegroundColor Red }
        try { cmd /c timeout /t 60 } catch { }
    }
    exit $code
}

function Write-Log($text) {
    $zeile = '{0:yyyy-MM-dd HH:mm:ss}  {1}' -f (Get-Date), $text
    Add-Content -Path $LogDatei -Value $zeile -Encoding UTF8
    Write-Host $zeile
}

# Protokollzeilen (Titel + Status) eines Laufs
function Get-Meldungen($session, $max) {
    try {
        return @($session.Logger.GetLog().UpdatedRecords | Select-Object -First $max | ForEach-Object {
            [ordered]@{ t = [string]$_.Title; s = [string]$_.Status }
        })
    } catch {
        Write-Log "Protokoll von '$($session.JobName)' nicht lesbar: $($_.Exception.Message)"
        return @()
    }
}

# Teilaufgaben eines Laufs (Ordner, Freigabe, VM) mit allen Detailzeilen wie in der Veeam-Konsole.
# Hier stehen die echten Warnungen, z. B. "Unable to backup ...: file is infected".
function Get-Details($tasks, $max) {
    $alle = @(foreach ($t in $tasks) {
        $zeilen = @()
        try {
            $n = 0
            $zeilen = @(foreach ($r in $t.Logger.GetLog().UpdatedRecords) {
                $n++
                if ($n -gt $max -and [string]$r.Status -notmatch 'Warn|Fail|Error') { continue }
                $sek = $null
                if ($r.StartTime -and $r.UpdateTime) { $sek = [int]($r.UpdateTime - $r.StartTime).TotalSeconds }
                [ordered]@{ t = [string]$r.Title; s = [string]$r.Status; z = Get-Zeit $r.StartTime; sek = $sek }
            })
        } catch { Write-Log "Details von '$($t.Name)' nicht lesbar: $($_.Exception.Message)" }
        [ordered]@{
            name    = [string]$t.Name
            status  = [string]$t.Status
            start   = Get-Zeit $t.Progress.StartTimeLocal
            end     = Get-Zeit $t.Progress.StopTimeLocal
            entries = $zeilen
        }
    })
    return , $alle
}

# Zeitpunkt als UTC-Text; "01.01.0001" (= nie) wird zu $null
function Get-Zeit($zeit) {
    if ($zeit -and ([datetime]$zeit).Year -gt 2000) { return ([datetime]$zeit).ToUniversalTime().ToString('o') }
    return $null
}

if ($WebhookUrl -notmatch '^https?://' -or $WebhookUrl -match 'HOME-ASSISTANT-IP|DEINE-KENNUNG') {
    Write-Log "FEHLER: Webhook-Adresse fehlt. Oben bei `$WebhookUrl zwischen den Hochkommas '...' eintragen."
    Exit-Skript 1
}

try {
    try { Import-Module Veeam.Backup.PowerShell -DisableNameChecking -ErrorAction Stop }
    catch { Add-PSSnapin VeeamPSSnapin -ErrorAction Stop }

    $grenze = (Get-Date).AddDays(-$TageRueckwaerts)
    $sessions = @(Get-VBRBackupSession | Where-Object { $_.CreationTime -gt $grenze } | Sort-Object CreationTime -Descending)

    $jobs = @()
    foreach ($gruppe in ($sessions | Group-Object JobName)) {
        $liste = @($gruppe.Group)       # neueste zuerst
        $s = $liste[0]

        $meldungen = Get-Meldungen $s $MaxMeldungen

        # gesicherte Datenmenge aus den Teilaufgaben (falls Veeam sie fuer diesen Jobtyp liefert)
        $bytes = 0.0
        $tasks = @()
        try { $tasks = @(Get-VBRTaskSession -Session $s) } catch { Write-Log "Teilaufgaben von '$($s.JobName)' nicht lesbar: $($_.Exception.Message)" }
        foreach ($t in $tasks) { $bytes += [double]$t.Progress.TransferedSize }

        $letzterErfolg = $liste | Where-Object { $_.Result -eq 'Success' } | Select-Object -First 1

        $naechster = $null
        try {
            $job = Get-VBRJob -Name $gruppe.Name -ErrorAction Stop | Select-Object -First 1
            $naechster = Get-Zeit $job.ScheduleOptions.NextRun
        } catch { }

        $verlauf = @($liste | Select-Object -First $LaeufeProJob | ForEach-Object {
            [ordered]@{
                start  = Get-Zeit $_.CreationTime
                end    = Get-Zeit $_.EndTime
                result = [string]$_.Result
                state  = [string]$_.State
                entries = Get-Meldungen $_ $MaxMeldungenAlt
                tasks   = Get-Details @(try { Get-VBRTaskSession -Session $_ } catch { }) $MaxDetailsAlt
            }
        })

        $jobs += [ordered]@{
            name         = [string]$gruppe.Name
            type         = [string]$s.JobTypeString
            result       = [string]$s.Result
            state        = [string]$s.State
            start        = Get-Zeit $s.CreationTime
            end          = Get-Zeit $s.EndTime
            progress     = [double]$s.BaseProgress
            bytes        = $bytes
            entries      = $meldungen
            tasks        = Get-Details $tasks $MaxDetails
            history      = $verlauf
            last_success = if ($letzterErfolg) { Get-Zeit $letzterErfolg.EndTime } else { $null }
            next_run     = $naechster
        }
    }

    $repos = @()
    foreach ($r in (Get-VBRBackupRepository)) {
        $gesamt = $null; $frei = $null
        try {
            # lokale Windows-Laufwerke: echter Wert; sonst der von Veeam zwischengespeicherte
            if ($r.Type -eq 'WinLocal' -and $r.Path -match '^([A-Za-z]):') {
                $d = Get-PSDrive -Name $Matches[1] -PSProvider FileSystem
                $frei = [double]$d.Free; $gesamt = [double]($d.Used + $d.Free)
            } else {
                $c = $r.GetContainer()
                $frei = [double]$c.CachedFreeSpace.InBytes; $gesamt = [double]$c.CachedTotalSpace.InBytes
            }
        } catch { Write-Log "Speicher von '$($r.Name)' nicht lesbar: $($_.Exception.Message)" }
        $repos += [ordered]@{ name = [string]$r.Name; path = [string]$r.Path; total = $gesamt; free = $frei }
    }

    $bericht = [ordered]@{
        version      = 1
        host         = $env:COMPUTERNAME
        sent         = Get-Zeit (Get-Date)
        jobs         = $jobs
        repositories = $repos
    }
    $json = ConvertTo-Json -InputObject $bericht -Depth 8 -Compress
    # Home Assistant nimmt hoechstens 1,5 MB an: dann die Details der frueheren Laeufe weglassen
    if ([Text.Encoding]::UTF8.GetByteCount($json) -gt 1400000) {
        foreach ($j in $jobs) { foreach ($h in $j.history) { $h.tasks = @() } }
        $json = ConvertTo-Json -InputObject $bericht -Depth 8 -Compress
        Write-Log 'Bericht zu gross: Details frueherer Laeufe weggelassen.'
    }
    $zeilen = 0; foreach ($j in $jobs) { foreach ($t in $j.tasks) { $zeilen += @($t.entries).Count } }
    Write-Log "Detailzeilen im letzten Lauf: $zeilen"
    Set-Content -Path (Join-Path $LogOrdner 'letzter-bericht.json') -Value $json -Encoding UTF8
    $daten = [Text.Encoding]::UTF8.GetBytes($json)

    for ($i = 1; $i -le $Versuche; $i++) {
        try {
            Invoke-RestMethod -Uri $WebhookUrl -Method Post -ContentType 'application/json; charset=utf-8' -Body $daten -TimeoutSec 30 | Out-Null
            Write-Log "Bericht gesendet ($($jobs.Count) Job(s), $($repos.Count) Repository(s))."
            break
        } catch {
            Write-Log "Senden fehlgeschlagen (Versuch $i von $Versuche): $($_.Exception.Message)"
            if ($i -eq $Versuche) { throw }
            Start-Sleep -Seconds $WarteSekunden
        }
    }
} catch {
    Write-Log "FEHLER: $($_.Exception.Message)"
    Exit-Skript 1
}
Exit-Skript 0
