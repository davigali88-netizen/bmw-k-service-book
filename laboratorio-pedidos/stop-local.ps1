$ErrorActionPreference = 'Stop'

$stateRoot = Join-Path $env:LOCALAPPDATA 'AdentLab'
$pidFile = Join-Path $stateRoot 'api.pid'
$postgresRoot = Join-Path $stateRoot 'postgresql-17.12'
$pgCtl = Join-Path $postgresRoot 'pgsql\bin\pg_ctl.exe'
$dataDir = Join-Path $stateRoot 'data\postgres'
$apiExecutable = Join-Path $PSScriptRoot 'server\bin\Release\net10.0\win-x64\publish\AdentLab.Api.exe'

if (Test-Path -LiteralPath $pidFile) {
  $apiPid = 0
  if ([int]::TryParse((Get-Content -LiteralPath $pidFile -Raw).Trim(), [ref]$apiPid)) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $apiPid" -ErrorAction SilentlyContinue
    if ($process) {
      if (-not $process.ExecutablePath -or
          -not $process.ExecutablePath.Equals($apiExecutable, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'The saved Adent PID now belongs to another process; refusing to stop it.'
      }
      Stop-Process -Id $apiPid -ErrorAction Stop
      Wait-Process -Id $apiPid -Timeout 10 -ErrorAction SilentlyContinue
    }
  }
  Remove-Item -LiteralPath $pidFile -Force
}

if ((Test-Path -LiteralPath $pgCtl) -and (Test-Path -LiteralPath (Join-Path $dataDir 'PG_VERSION'))) {
  & $pgCtl -D $dataDir status *> $null
  if ($LASTEXITCODE -eq 0) {
    & $pgCtl -D $dataDir -m fast -w stop
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL did not stop cleanly.' }
  }
}

Write-Host 'Adent and PostgreSQL are stopped. Local database files have been kept.'
