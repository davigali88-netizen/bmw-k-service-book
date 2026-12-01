$ErrorActionPreference = 'Stop'

$projectRoot = $PSScriptRoot
$configPath = Join-Path $projectRoot '.env.local'
$examplePath = Join-Path $projectRoot '.env.local.example'
$stateRoot = Join-Path $env:LOCALAPPDATA 'AdentLab'
$postgresRoot = Join-Path $stateRoot 'postgresql-17.12'
$postgresBin = Join-Path $postgresRoot 'pgsql\bin'
$dataRoot = Join-Path $stateRoot 'data'
$dataDir = Join-Path $dataRoot 'postgres'
$logDir = Join-Path $stateRoot 'logs'
$pidFile = Join-Path $stateRoot 'api.pid'

function New-HexSecret {
  $bytes = New-Object byte[] 32
  $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $generator.GetBytes($bytes)
    return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
  }
  finally {
    $generator.Dispose()
  }
}

if (-not (Test-Path -LiteralPath $configPath)) {
  Copy-Item -LiteralPath $examplePath -Destination $configPath
}

$settings = @{}
foreach ($line in Get-Content -LiteralPath $configPath) {
  if ([string]::IsNullOrWhiteSpace($line) -or $line.TrimStart().StartsWith('#')) { continue }
  $separator = $line.IndexOf('=')
  if ($separator -gt 0) {
    $settings[$line.Substring(0, $separator).Trim()] = $line.Substring($separator + 1)
  }
}

$requiredSettings = @(
  'POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_ADMIN_PASSWORD',
  'INITIAL_ADMIN_EMAIL', 'INITIAL_ADMIN_NAME', 'INITIAL_ADMIN_PASSWORD',
  'LOCAL_PORT', 'LOCAL_ORIGIN'
)
foreach ($key in $requiredSettings) {
  if (-not $settings.ContainsKey($key)) { throw "Missing $key in .env.local." }
}
foreach ($key in @('POSTGRES_PASSWORD', 'POSTGRES_ADMIN_PASSWORD', 'INITIAL_ADMIN_PASSWORD')) {
  if ([string]::IsNullOrWhiteSpace($settings[$key])) {
    $settings[$key] = New-HexSecret
  }
}

if ($settings.POSTGRES_DB -notmatch '^[a-zA-Z_][a-zA-Z0-9_]{0,62}$' -or
    $settings.POSTGRES_USER -notmatch '^[a-zA-Z_][a-zA-Z0-9_]{0,62}$') {
  throw 'POSTGRES_DB and POSTGRES_USER must use only letters, numbers and underscores.'
}
foreach ($key in @('POSTGRES_PASSWORD', 'POSTGRES_ADMIN_PASSWORD')) {
  if ($settings[$key] -notmatch '^[0-9a-fA-F]{64}$') {
    throw "$key must be a 64-character hexadecimal secret. Re-run the script to generate one or edit .env.local."
  }
}
if ($settings.INITIAL_ADMIN_PASSWORD.Length -lt 12 -or
    $settings.INITIAL_ADMIN_PASSWORD.Length -gt 128) {
  throw 'INITIAL_ADMIN_PASSWORD must contain between 12 and 128 characters.'
}

$port = 0
if (-not [int]::TryParse($settings.LOCAL_PORT, [ref]$port) -or $port -lt 1 -or $port -gt 65535) {
  throw 'LOCAL_PORT must be a valid TCP port.'
}
$expectedOrigin = "http://127.0.0.1:$port"
if ($settings.LOCAL_ORIGIN -ne $expectedOrigin) {
  throw "This launcher is loopback-only. Set LOCAL_ORIGIN to $expectedOrigin."
}

$orderedKeys = @(
  'POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_ADMIN_PASSWORD',
  'INITIAL_ADMIN_EMAIL', 'INITIAL_ADMIN_NAME', 'INITIAL_ADMIN_PASSWORD',
  'LOCAL_BIND_ADDRESS', 'LOCAL_PORT', 'LOCAL_ORIGIN'
)
$configLines = foreach ($key in $orderedKeys) {
  if ($settings.ContainsKey($key)) { "$key=$($settings[$key])" }
}
Set-Content -LiteralPath $configPath -Value $configLines -Encoding ASCII

$initdb = Join-Path $postgresBin 'initdb.exe'
if (-not (Test-Path -LiteralPath $initdb)) {
  & (Join-Path $projectRoot 'setup-local.ps1')
  if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw 'PostgreSQL setup failed.' }
}
$pgCtl = Join-Path $postgresBin 'pg_ctl.exe'
$psql = Join-Path $postgresBin 'psql.exe'
$createdb = Join-Path $postgresBin 'createdb.exe'
foreach ($executable in @($initdb, $pgCtl, $psql, $createdb)) {
  if (-not (Test-Path -LiteralPath $executable)) { throw "Required PostgreSQL executable is missing: $executable" }
}

New-Item -ItemType Directory -Path $dataRoot, $logDir -Force | Out-Null
if (-not (Test-Path -LiteralPath (Join-Path $dataDir 'PG_VERSION'))) {
  $passwordFile = Join-Path $stateRoot 'postgres-init-password.tmp'
  [IO.File]::WriteAllText($passwordFile, "$($settings.POSTGRES_ADMIN_PASSWORD)`n", [Text.Encoding]::ASCII)
  try {
    & $initdb -D $dataDir -U postgres "--pwfile=$passwordFile" --auth-local=scram-sha-256 --auth-host=scram-sha-256
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL database initialization failed.' }
  }
  finally {
    if (Test-Path -LiteralPath $passwordFile) {
      Remove-Item -LiteralPath $passwordFile -Force
    }
  }
}

& $pgCtl -D $dataDir status *> $null
if ($LASTEXITCODE -ne 0) {
  $portListener = Get-NetTCPConnection -State Listen -LocalPort 5432 -ErrorAction SilentlyContinue
  if ($portListener) { throw 'Port 5432 is already in use by another process.' }
  $postgresLog = Join-Path $logDir 'postgres.log'
  & $pgCtl -D $dataDir -l $postgresLog -o '-h 127.0.0.1 -p 5432' -w start
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL failed to start. See $postgresLog." }
}

$env:PGPASSWORD = $settings.POSTGRES_ADMIN_PASSWORD
$roleSql = @'
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '__APP_USER__') THEN
    CREATE ROLE __APP_USER__ LOGIN PASSWORD '__APP_PASSWORD__';
  ELSE
    ALTER ROLE __APP_USER__ WITH LOGIN PASSWORD '__APP_PASSWORD__';
  END IF;
END
$$;
'@
$roleSql = $roleSql.Replace('__APP_USER__', $settings.POSTGRES_USER)
$roleSql = $roleSql.Replace('__APP_PASSWORD__', $settings.POSTGRES_PASSWORD)
& $psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c $roleSql
if ($LASTEXITCODE -ne 0) { throw 'Could not create or update the application database role.' }

$databaseExists = & $psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -tA -c "SELECT 1 FROM pg_database WHERE datname = '$($settings.POSTGRES_DB)'"
if ($LASTEXITCODE -ne 0) { throw 'Could not check the application database.' }
if (([string]($databaseExists -join '')).Trim() -ne '1') {
  & $createdb -h 127.0.0.1 -p 5432 -U postgres -O $settings.POSTGRES_USER $settings.POSTGRES_DB
  if ($LASTEXITCODE -ne 0) { throw 'Could not create the application database.' }
}
else {
  & $psql -h 127.0.0.1 -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "ALTER DATABASE `"$($settings.POSTGRES_DB)`" OWNER TO `"$($settings.POSTGRES_USER)`";"
  if ($LASTEXITCODE -ne 0) { throw 'Could not set the application database owner.' }
}

$env:PGPASSWORD = $settings.POSTGRES_PASSWORD
$appConnection = & $psql -h 127.0.0.1 -p 5432 -U $settings.POSTGRES_USER -d $settings.POSTGRES_DB -tA -c 'SELECT 1'
if ($LASTEXITCODE -ne 0 -or ([string]($appConnection -join '')).Trim() -ne '1') {
  throw 'The application database credentials could not be verified.'
}
$env:PGPASSWORD = $null

$publishDir = Join-Path $projectRoot 'server\bin\Release\net10.0\win-x64\publish'
$apiExecutable = Join-Path $publishDir 'AdentLab.Api.exe'
if (-not (Test-Path -LiteralPath $apiExecutable)) {
  throw 'The self-contained API build is missing. Publish server/AdentLab.Api.csproj for win-x64 with .NET 10, then run this script again.'
}

if (Test-Path -LiteralPath $pidFile) {
  $savedPid = 0
  if ([int]::TryParse((Get-Content -LiteralPath $pidFile -Raw).Trim(), [ref]$savedPid)) {
    $existing = Get-Process -Id $savedPid -ErrorAction SilentlyContinue
    if ($existing) {
      try {
        $health = Invoke-RestMethod -Uri "$expectedOrigin/api/health" -TimeoutSec 3
        if ($health.status -eq 'ok') {
          Write-Host "Adent is already running at $expectedOrigin"
          return
        }
      }
      catch {
        throw "An Adent process is already running but is not healthy. Stop it with .\stop-local.ps1. Details: $($_.Exception.Message)"
      }
    }
  }
}

$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ASPNETCORE_URLS = $expectedOrigin
$env:ConnectionStrings__Orders = "Host=127.0.0.1;Port=5432;Database=$($settings.POSTGRES_DB);Username=$($settings.POSTGRES_USER);Password=$($settings.POSTGRES_PASSWORD);Timeout=15;Command Timeout=30"
$env:InitialAdmin__Email = $settings.INITIAL_ADMIN_EMAIL
$env:InitialAdmin__DisplayName = $settings.INITIAL_ADMIN_NAME
$env:InitialAdmin__Password = $settings.INITIAL_ADMIN_PASSWORD
$env:PublicOrigin = $expectedOrigin

$stdout = Join-Path $logDir 'api.log'
$stderr = Join-Path $logDir 'api-error.log'
$apiProcess = Start-Process -FilePath $apiExecutable -WorkingDirectory $publishDir `
  -RedirectStandardOutput $stdout -RedirectStandardError $stderr -WindowStyle Hidden -PassThru
Set-Content -LiteralPath $pidFile -Value $apiProcess.Id -Encoding ASCII

$lastHealthError = 'The health endpoint did not become ready in time.'
for ($attempt = 0; $attempt -lt 30; $attempt++) {
  $apiProcess.Refresh()
  if ($apiProcess.HasExited) { break }
  try {
    $health = Invoke-RestMethod -Uri "$expectedOrigin/api/health" -TimeoutSec 3
    if ($health.status -eq 'ok') {
      Write-Host "Adent is ready at $expectedOrigin"
      Write-Host "Admin email: $($settings.INITIAL_ADMIN_EMAIL)"
      Write-Host "The initial password is stored in .env.local; change it after signing in."
      Write-Host "Logs: $logDir"
      return
    }
  }
  catch {
    $lastHealthError = $_.Exception.Message
  }
  Start-Sleep -Seconds 2
}

if (-not $apiProcess.HasExited) {
  Stop-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue
}
Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
throw "Adent did not start. $lastHealthError See $stdout and $stderr."
