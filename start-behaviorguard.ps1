[CmdletBinding()]
param(
    [switch]$CheckOnly,
    [switch]$DefenseDemo,
    [ValidateRange(1,65535)][int]$ApiPort,
    [ValidateRange(1,65535)][int]$WebPort
)

$ErrorActionPreference = 'Stop'
$backend = Join-Path $PSScriptRoot 'backend'
$frontend = Join-Path $PSScriptRoot 'frontend'
$logs = Join-Path $PSScriptRoot '.behaviorguard-logs'
$processes = @()
$savedEnv = @{}
$demoDatabase = $null
if (-not $ApiPort) { $ApiPort = if ($DefenseDemo) { 18001 } else { 8001 } }
if (-not $WebPort) { $WebPort = if ($DefenseDemo) { 15173 } else { 5173 } }
if ($ApiPort -eq $WebPort) { throw 'Choose distinct API and frontend ports.' }
$apiUrl = "http://127.0.0.1:$ApiPort"
$webUrl = "http://127.0.0.1:$WebPort"

function Set-LaunchEnvironment([string]$Name, [string]$Value) {
    $savedEnv[$Name] = [Environment]::GetEnvironmentVariable($Name, 'Process')
    [Environment]::SetEnvironmentVariable($Name, $Value, 'Process')
}

function Assert-PortAvailable([int]$Port) {
    $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue)
    if ($listeners.Count) {
        $owners = ($listeners.OwningProcess | Sort-Object -Unique) -join ', '
        throw "Port $Port already in use (PID $owners). Close the owning service and retry."
    }
}

function Wait-Ready($Process, [string]$Url, [string]$Name) {
    $deadline = [DateTime]::UtcNow.AddSeconds(45)
    do {
        $Process.Refresh()
        if ($Process.HasExited) { throw "$Name exited. See $logs." }
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) {
                if ($Name -ne 'Backend' -or ($response.Content | ConvertFrom-Json).status -eq 'ok') {
                    Write-Host "$Name ready at $Url"
                    return
                }
            }
        } catch {
            # The service may still be starting.
        }
        Start-Sleep -Milliseconds 350
    } while ([DateTime]::UtcNow -lt $deadline)
    throw "$Name readiness timed out at $Url. See $logs."
}

try {
    Assert-PortAvailable $ApiPort
    Assert-PortAvailable $WebPort
    if ($DefenseDemo) {
        $logs = Join-Path $logs ('defense-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Force -Path $logs | Out-Null
        $demoDatabase = Join-Path $logs 'temporary-demo.db'
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $bytes = New-Object byte[] 32
            $random.GetBytes($bytes)
            $demoJwt = [Convert]::ToBase64String($bytes)
            $random.GetBytes($bytes)
            $demoPassword = [Convert]::ToBase64String($bytes)
        } finally { $random.Dispose() }
        Set-LaunchEnvironment 'DATABASE_URL' ('sqlite:///' + $demoDatabase.Replace([char]92, [char]47))
        Set-LaunchEnvironment 'JWT_SECRET' $demoJwt
        Set-LaunchEnvironment 'CORS_ORIGINS' $webUrl
        Set-LaunchEnvironment 'PILOT_INSTITUTIONALLY_VALIDATED' 'false'
        Set-LaunchEnvironment 'BG_E2E_VITE_CACHE' (Join-Path $logs 'vite-cache')
    }
    if ($DefenseDemo -or $PSBoundParameters.ContainsKey('ApiPort')) {
        Set-LaunchEnvironment 'VITE_API_URL' $apiUrl
    }
    $node = (Get-Command node.exe -ErrorAction Stop).Source
    $npm = (Get-Command npm.cmd -ErrorAction Stop).Source
    $python = Join-Path $backend '.venv\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $python)) {
        & python -m venv (Join-Path $backend '.venv')
        if ($LASTEXITCODE -ne 0) { throw 'Could not create the Python virtual environment.' }
    }
    & $python -m pip install --quiet --disable-pip-version-check -r (Join-Path $backend 'requirements.txt')
    if ($LASTEXITCODE -ne 0) { throw 'Python dependencies could not be installed.' }
    Push-Location -LiteralPath $frontend
    try {
        $vite = Join-Path $frontend 'node_modules\vite\bin\vite.js'
        if (-not (Test-Path -LiteralPath $vite)) {
            & $npm ci
            if ($LASTEXITCODE -ne 0) { throw 'Frontend dependencies could not be installed.' }
        }
        & $npm ls --depth=0
        if ($LASTEXITCODE -ne 0) { throw 'Frontend dependencies are inconsistent. Run npm ci in frontend.' }
    } finally { Pop-Location }

    Push-Location -LiteralPath $backend
    try {
@"
from pathlib import Path
import secrets
from app.core.config import get_settings
from app.core.security import jwt_secret

if get_settings().jwt_secret is None:
    with Path(".env.local").open("x", encoding="utf-8") as env_file:
        env_file.write("JWT_SECRET=" + secrets.token_hex(32) + "\n")
    get_settings.cache_clear()
jwt_secret()
"@ | & $python -
        if ($LASTEXITCODE -ne 0) { throw 'JWT configuration is invalid. Check backend/.env, backend/.env.local and JWT_SECRET.' }
    } finally { Pop-Location }

    Assert-PortAvailable $ApiPort
    Assert-PortAvailable $WebPort
    New-Item -ItemType Directory -Force -Path $logs | Out-Null
    Write-Host "Logs: $logs"
    $api = Start-Process -FilePath $python -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port $ApiPort" -WorkingDirectory $backend -RedirectStandardOutput (Join-Path $logs 'backend.log') -RedirectStandardError (Join-Path $logs 'backend-error.log') -PassThru -WindowStyle Hidden
    $processes += $api
    Wait-Ready $api "$apiUrl/health" 'Backend'

    $web = Start-Process -FilePath $node -ArgumentList ('"{0}" --host 127.0.0.1 --port {1} --strictPort' -f $vite, $WebPort) -WorkingDirectory $frontend -RedirectStandardOutput (Join-Path $logs 'frontend.log') -RedirectStandardError (Join-Path $logs 'frontend-error.log') -PassThru -WindowStyle Hidden
    $processes += $web
    Wait-Ready $web "$webUrl/" 'Frontend'
    if ($DefenseDemo) {
        $credentials = @{ username = 'defense_demo'; password = $demoPassword } | ConvertTo-Json -Compress
        $null = Invoke-RestMethod -Method Post -Uri "$apiUrl/auth/register" -ContentType 'application/json' -Body $credentials
        $login = Invoke-RestMethod -Method Post -Uri "$apiUrl/auth/login" -ContentType 'application/json' -Body $credentials
        $headers = @{ Authorization = "Bearer $($login.access_token)" }
        $timeline = Invoke-RestMethod -Uri "$apiUrl/demo/timeline" -Headers $headers
        $benchmark = Invoke-RestMethod -Uri "$apiUrl/ml-experiment/synthetic-comparison" -Headers $headers
        if ($timeline.mode -ne 'DEMO' -or $benchmark.source -ne 'SYNTHETIC') {
            throw 'Synthetic endpoints did not return the expected modes.'
        }
        $research = Invoke-RestMethod -Uri "$apiUrl/research/participation" -Headers $headers
        $dashboard = Invoke-RestMethod -Uri "$apiUrl/dashboard/summary" -Headers $headers
        if ($research.pilot.ready -or $research.participant_id -or $dashboard.sessions -ne 0) {
            throw 'Defense launch is not isolated from study collection or existing telemetry.'
        }
        Write-Host 'Synthetic login, DEMO, ML and study lock verified.'
        if (-not $CheckOnly) {
            Write-Host "Synthetic demonstration: $webUrl/demo"
            Write-Host 'Temporary username: defense_demo'
            Write-Host "Temporary password: $demoPassword"
        }
    }
    if ($CheckOnly) { return }
    Write-Host 'Press Ctrl+C to stop both services.'
    while ($true) {
        foreach ($process in $processes) {
            $process.Refresh()
            if ($process.HasExited) { throw "A service exited. See $logs." }
        }
        Start-Sleep -Seconds 1
    }
} finally {
    foreach ($process in $processes) {
        if (-not $process.HasExited) {
            & taskkill.exe /PID $process.Id /T /F 2>$null | Out-Null
        }
    }
    foreach ($name in $savedEnv.Keys) {
        [Environment]::SetEnvironmentVariable($name, $savedEnv[$name], 'Process')
    }
    if ($demoDatabase -and (Test-Path -LiteralPath $demoDatabase)) {
        Remove-Item -LiteralPath $demoDatabase
    }
}


