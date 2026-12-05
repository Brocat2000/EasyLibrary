# Safe stop for the USTB seat helper local service.
# Locate the process listening on the port, verify it is our server.py,
# terminate it, then confirm the port is released.
$ErrorActionPreference = "Stop"

$Port = if ($env:SEAT_TOOL_PORT) { [int]$env:SEAT_TOOL_PORT } else { 8765 }

function Test-Listening {
    param([int]$P)
    [bool](Get-NetTCPConnection -LocalPort $P -State Listen -ErrorAction SilentlyContinue)
}

Write-Host "==== Stop seat service (port $Port) ===="

if (-not (Test-Listening -P $Port)) {
    Write-Host "Service is not running. Nothing to stop."
    exit 0
}

# Collect every process listening on this port
$conns = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
$targetPids = $conns | Select-Object -ExpandProperty OwningProcess -Unique

foreach ($procId in $targetPids) {
    $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
    if (-not $proc) { continue }

    # Verify the command line contains server.py to avoid killing other programs
    $wmi = Get-CimInstance Win32_Process -Filter "ProcessId=$procId" -ErrorAction SilentlyContinue
    $cmd = if ($wmi) { $wmi.CommandLine } else { "" }

    if ($cmd -notmatch "server\.py") {
        Write-Host "Skip: PID $procId on port $Port is not this tool (no server.py). Not terminated."
        continue
    }

    Write-Host "Found service PID=$procId ($($proc.ProcessName)). Stopping..."

    # First try a graceful close of the main (console) window
    try { $proc.CloseMainWindow() | Out-Null } catch {}
    Start-Sleep -Seconds 2

    $still = Get-Process -Id $procId -ErrorAction SilentlyContinue
    if ($still) {
        # Force stop if it did not exit. DB uses short auto-commit connections,
        # so termination does not corrupt the data.
        Stop-Process -Id $procId -Force
        Write-Host "Terminated process $procId."
    } else {
        Write-Host "Process $procId exited on its own."
    }
}

# Poll until the port is released (up to about 10 seconds)
$ok = $false
for ($i = 0; $i -lt 10; $i++) {
    Start-Sleep -Seconds 1
    if (-not (Test-Listening -P $Port)) { $ok = $true; break }
}

if ($ok) {
    Write-Host "Port $Port released. Service stopped safely."
    exit 0
} else {
    Write-Host "WARNING: Port $Port is still in use. Check for other processes."
    exit 1
}
