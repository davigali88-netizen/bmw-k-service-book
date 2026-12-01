$ErrorActionPreference = 'Stop'

$installRoot = Join-Path $env:LOCALAPPDATA 'AdentLab\postgresql-17.12'
$requiredFiles = @(
  'pgsql\bin\initdb.exe',
  'pgsql\bin\pg_ctl.exe',
  'pgsql\bin\postgres.exe',
  'pgsql\bin\psql.exe',
  'pgsql\share\postgres.bki'
)
if (($requiredFiles | Where-Object { -not (Test-Path -LiteralPath (Join-Path $installRoot $_)) }).Count -eq 0) {
  Write-Host "Portable PostgreSQL is already installed in $installRoot"
  return
}

$archive = Join-Path $env:TEMP 'postgresql-17.12-2-windows-x64-binaries.zip'
$downloadUrl = 'https://get.enterprisedb.com/postgresql/postgresql-17.12-2-windows-x64-binaries.zip'
$expectedHash = '520c8c6f19abb3b31fa83ec5e486e2f769eedd7593d94e60a7cda8a5bfb4df91'
New-Item -ItemType Directory -Path $installRoot -Force | Out-Null

if (-not (Test-Path -LiteralPath $archive)) {
  Write-Host 'Downloading the official PostgreSQL 17 Windows binaries...'
  Invoke-WebRequest -UseBasicParsing -Uri $downloadUrl -OutFile $archive
}

$actualHash = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) {
  throw 'The PostgreSQL archive SHA-256 does not match the official EDB checksum.'
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($archive)
try {
  foreach ($entry in $zip.Entries) {
    if ($entry.FullName -notmatch '^pgsql/(bin|lib|share)(/|$)') { continue }
    $relativePath = $entry.FullName.Replace('/', [IO.Path]::DirectorySeparatorChar)
    $destination = Join-Path $installRoot $relativePath
    if ($entry.FullName.EndsWith('/')) {
      New-Item -ItemType Directory -Path $destination -Force | Out-Null
      continue
    }

    $destinationDir = Split-Path -Parent $destination
    New-Item -ItemType Directory -Path $destinationDir -Force | Out-Null
    $sourceStream = $entry.Open()
    $destinationStream = [IO.File]::Open($destination, [IO.FileMode]::Create, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
      $sourceStream.CopyTo($destinationStream)
    }
    finally {
      $destinationStream.Dispose()
      $sourceStream.Dispose()
    }
  }
}
finally {
  $zip.Dispose()
}

$missingFiles = @($requiredFiles | Where-Object { -not (Test-Path -LiteralPath (Join-Path $installRoot $_)) })
if ($missingFiles.Count -gt 0) {
  throw "The verified PostgreSQL archive is missing required runtime files: $($missingFiles -join ', ')"
}
Remove-Item -LiteralPath $archive -Force
Write-Host "Portable PostgreSQL 17 is installed in $installRoot"
