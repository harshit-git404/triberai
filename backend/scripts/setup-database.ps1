Param(
  [string]$EnvFile = ".env"
)

Write-Host "== SocialAI DB Setup (PostgreSQL) ==" -ForegroundColor Cyan

# Ensure psql is available
$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql) {
  Write-Error "psql not found. Install PostgreSQL CLI tools and ensure 'psql' is in PATH."
  exit 1
}

# Load env vars
if (Test-Path $EnvFile) {
  Get-Content $EnvFile | ForEach-Object {
    if (-not ($_.StartsWith('#')) -and $_ -match '^(.*?)=(.*)$') {
      $name = $matches[1].Trim()
      $value = $matches[2].Trim()
      # Set environment variable safely for this process (compatible with PS 5.1)
      Set-Item -Path "Env:$name" -Value $value | Out-Null
    }
  }
  Write-Host "Loaded env vars from $EnvFile"
} else {
  Write-Warning ".env not found. Using current environment variables."
}

$host = $env:DB_HOST
$port = $env:DB_PORT
$user = $env:DB_USERNAME
$pass = $env:DB_PASSWORD
$db   = $env:DB_NAME

if (-not $host) { $host = 'localhost' }
if (-not $port) { $port = '5432' }
if (-not $user) { $user = 'postgres' }
if (-not $db)   { $db   = 'socialai' }

if (-not $pass) {
  Write-Warning "DB_PASSWORD is empty; psql may prompt for a password."
}

if ($pass) { $env:PGPASSWORD = $pass }

Write-Host ("Connecting to {0}:{1} as {2}" -f $host, $port, $user)

# Check if database exists
$checkCmd = "SELECT 1 FROM pg_database WHERE datname = '$db';"
$exists = & psql -h $host -p $port -U $user -t -c $checkCmd 2>$null | ForEach-Object { $_.Trim() } | Where-Object { $_ -eq '1' }

if ($exists) {
  Write-Host "Database '$db' already exists. Skipping create." -ForegroundColor Yellow
} else {
  Write-Host "Creating database '$db'..."
  & psql -h $host -p $port -U $user -c "CREATE DATABASE \"$db\";"
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Database '$db' created successfully." -ForegroundColor Green
  } else {
    Write-Error "Failed to create database '$db'"
    exit 1
  }
}

Write-Host "Done."
