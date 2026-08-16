# Developer Tool: List and Download Encrypted PostgreSQL Backups from Backblaze B2
# Usage: powershell.exe -ExecutionPolicy Bypass -File .\download-backup.ps1

param (
    [string]$DownloadDir = "C:\Backups_ERP\developer_inspect",
    [string]$EnvFilePath = "$PSScriptRoot\.env.developer",
    [switch]$Decrypt,
    [string]$EncryptionKey = ""
)

$ErrorActionPreference = "Stop"

# Helper: Load .env.developer file
if (Test-Path -Path $EnvFilePath) {
    Get-Content -Path $EnvFilePath | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $value = $parts[1].Trim()
            [System.Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
}

# Read-Only Developer Credentials
$B2_Endpoint = $env:B2_ENDPOINT_URL
$B2_Bucket = $env:B2_BUCKET_NAME
$B2_KeyId = $env:B2_READONLY_KEY_ID
$B2_AppKey = $env:B2_READONLY_APPLICATION_KEY
$B2_Region = if ($env:B2_REGION) { $env:B2_REGION } else { "us-east-005" }

if (-not $EncryptionKey -and $env:BACKUP_ENCRYPTION_KEY) {
    $EncryptionKey = $env:BACKUP_ENCRYPTION_KEY
}

function Decrypt-FileAES {
    param (
        [string]$InputPath,
        [string]$OutputPath,
        [string]$KeyString
    )
    $InStream = [System.IO.File]::OpenRead($InputPath)
    $IV = New-Object byte[] 16
    $InStream.Read($IV, 0, 16) | Out-Null

    $EncryptedBytes = New-Object byte[] ($InStream.Length - 16)
    $InStream.Read($EncryptedBytes, 0, $EncryptedBytes.Length) | Out-Null
    $InStream.Close()

    $Sha = [System.Security.Cryptography.SHA256]::Create()
    $Key = $Sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($KeyString))
    $Aes = [System.Security.Cryptography.Aes]::Create()
    $Aes.Key = $Key
    $Aes.IV = $IV

    $Decryptor = $Aes.CreateDecryptor()
    $DecryptedBytes = $Decryptor.TransformFinalBlock($EncryptedBytes, 0, $EncryptedBytes.Length)

    [System.IO.File]::WriteAllBytes($OutputPath, $DecryptedBytes)
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "DEVELOPER READ-ONLY BACKUP RETRIEVAL TOOL" -ForegroundColor Cyan
Write-Host "Endpoint: $B2_Endpoint" -ForegroundColor Cyan
Write-Host "Bucket:   $B2_Bucket" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

if (-not $B2_Endpoint -or -not $B2_Bucket -or -not $B2_KeyId -or -not $B2_AppKey) {
    Write-Host "Error: Missing Developer Read-Only B2 credentials in $EnvFilePath." -ForegroundColor Red
    Write-Host "Required variables: B2_ENDPOINT_URL, B2_BUCKET_NAME, B2_READONLY_KEY_ID, B2_READONLY_APPLICATION_KEY." -ForegroundColor Yellow
    exit 1
}

$env:AWS_ACCESS_KEY_ID = $B2_KeyId
$env:AWS_SECRET_ACCESS_KEY = $B2_AppKey
$env:AWS_DEFAULT_REGION = $B2_Region

# 1. Ensure target directory exists
if (-not (Test-Path -Path $DownloadDir)) {
    New-Item -ItemType Directory -Path $DownloadDir -Force | Out-Null
}

Write-Host "[1/3] Listing available backups in Backblaze B2 bucket..." -ForegroundColor Yellow
aws s3 ls "s3://$B2_Bucket/backups/" --endpoint-url $B2_Endpoint | Out-Host

# 2. Download the most recent backup
Write-Host "`n[2/3] Syncing latest backup archives to '$DownloadDir'..." -ForegroundColor Yellow
aws s3 sync "s3://$B2_Bucket/backups/" $DownloadDir --endpoint-url $B2_Endpoint --exclude "*" --include "*.sql.enc" --include "*.sha256" | Out-Host

$LatestDownloaded = Get-ChildItem -Path $DownloadDir -Filter "*.sql.enc" | Sort-Object CreationTime -Descending | Select-Object -First 1

if ($LatestDownloaded) {
    Write-Host "`n[SUCCESS] Downloaded latest encrypted backup: $($LatestDownloaded.Name)" -ForegroundColor Green
    
    # 3. Optional Decryption
    if ($Decrypt) {
        if (-not $EncryptionKey) {
            Write-Host "Cannot decrypt: Encryption key not provided. Set BACKUP_ENCRYPTION_KEY or pass -EncryptionKey." -ForegroundColor Yellow
        } else {
            $DecryptedOutput = Join-Path -Path $DownloadDir -ChildPath ($LatestDownloaded.Name -replace "\.sql\.enc$", "_decrypted.sql")
            Write-Host "[3/3] Decrypting archive to '$DecryptedOutput'..." -ForegroundColor Cyan
            Decrypt-FileAES -InputPath $LatestDownloaded.FullName -OutputPath $DecryptedOutput -KeyString $EncryptionKey
            Write-Host "[SUCCESS] Dump decrypted and ready for local development / testing!" -ForegroundColor Green
        }
    }
} else {
    Write-Host "No backup archives found in bucket." -ForegroundColor Yellow
}
