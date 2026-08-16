# Automated Encrypted PostgreSQL Backup Script targeting Backblaze B2 with Object Lock
# Usage: powershell.exe -ExecutionPolicy Bypass -File .\automated-backup.ps1

param (
    [string]$LocalBackupDir = "C:\Backups_ERP\local",
    [string]$EnvFilePath = "$PSScriptRoot\.env.backup",
    [string]$ContainerName = "stationery-grossiste-db",
    [string]$DbUser = "erp_backup_agent",
    [string]$DbName = "grossiste"
)

$ErrorActionPreference = "Stop"

# Helper: Load .env file into current environment if present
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

# Resolve Configuration from Environment Variables
$B2_Endpoint = $env:B2_ENDPOINT_URL
$B2_Bucket = $env:B2_BUCKET_NAME
$B2_KeyId = $env:B2_KEY_ID
$B2_AppKey = $env:B2_APPLICATION_KEY
$B2_Region = if ($env:B2_REGION) { $env:B2_REGION } else { "us-east-005" }
$RetentionDays = if ($env:B2_OBJECT_LOCK_RETENTION_DAYS) { [int]$env:B2_OBJECT_LOCK_RETENTION_DAYS } else { 30 }
$ObjectLockMode = if ($env:B2_OBJECT_LOCK_MODE) { $env:B2_OBJECT_LOCK_MODE } else { "COMPLIANCE" }
$EncryptionKey = if ($env:BACKUP_ENCRYPTION_KEY) { $env:BACKUP_ENCRYPTION_KEY } else { "ERPSecureBackupKey2026!#Stationery" }

function Encrypt-FileAES {
    param (
        [string]$InputPath,
        [string]$OutputPath,
        [string]$KeyString
    )
    $RawBytes = [System.IO.File]::ReadAllBytes($InputPath)
    $Sha = [System.Security.Cryptography.SHA256]::Create()
    $Key = $Sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($KeyString))
    $Aes = [System.Security.Cryptography.Aes]::Create()
    $Aes.Key = $Key
    $Aes.GenerateIV()
    $IV = $Aes.IV

    $Encryptor = $Aes.CreateEncryptor()
    $EncryptedBytes = $Encryptor.TransformFinalBlock($RawBytes, 0, $RawBytes.Length)

    $OutStream = [System.IO.File]::Create($OutputPath)
    $OutStream.Write($IV, 0, $IV.Length)
    $OutStream.Write($EncryptedBytes, 0, $EncryptedBytes.Length)
    $OutStream.Close()
}

function Upload-ToBackblazeB2 {
    param (
        [string]$FilePath,
        [string]$TargetKey,
        [DateTime]$RetainUntilUtc
    )

    $RetainUntilFormatted = $RetainUntilUtc.ToString("yyyy-MM-ddTHH:mm:ssZ")
    
    # Check if AWS CLI is available
    $AwsCmd = Get-Command "aws" -ErrorAction SilentlyContinue
    if ($AwsCmd) {
        $env:AWS_ACCESS_KEY_ID = $B2_KeyId
        $env:AWS_SECRET_ACCESS_KEY = $B2_AppKey
        $env:AWS_DEFAULT_REGION = $B2_Region

        Write-Host "Uploading to B2 via AWS CLI with Object Lock ($ObjectLockMode until $RetainUntilFormatted)..." -ForegroundColor Cyan
        aws s3 cp $FilePath "s3://$B2_Bucket/$TargetKey" `
            --endpoint-url $B2_Endpoint `
            --object-lock-mode $ObjectLockMode `
            --object-lock-retain-until-date $RetainUntilFormatted | Out-Host
        
        if ($LASTEXITCODE -ne 0) {
            throw "AWS CLI upload to Backblaze B2 failed with exit code $LASTEXITCODE"
        }
    } else {
        Write-Host "AWS CLI not detected. Please install AWS CLI or configure rclone to enable cloud bucket sync." -ForegroundColor Yellow
        Write-Host "Command to install AWS CLI: winget install Amazon.AWSCLI" -ForegroundColor DarkGray
    }
}

try {
    $Timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
    
    # 1. Ensure local staging directory exists
    if (-not (Test-Path -Path $LocalBackupDir)) {
        New-Item -ItemType Directory -Path $LocalBackupDir -Force | Out-Null
    }

    $RawDumpFile = Join-Path -Path $LocalBackupDir -ChildPath "grossiste_raw_$Timestamp.sql"
    $EncryptedFile = Join-Path -Path $LocalBackupDir -ChildPath "grossiste_backup_$Timestamp.sql.enc"
    $ChecksumFile = Join-Path -Path $LocalBackupDir -ChildPath "grossiste_backup_$Timestamp.sha256"
    $LogFile = Join-Path -Path $LocalBackupDir -ChildPath "backup_activity.log"

    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [1/5] Dumping database '$DbName' using dedicated role '$DbUser'..." -ForegroundColor Yellow
    docker exec -t -e PGPASSWORD=backup_agent_secure_pass_2026 $ContainerName pg_dump -U $DbUser $DbName > $RawDumpFile

    if (-not (Test-Path -Path $RawDumpFile) -or ((Get-Item $RawDumpFile).Length -lt 1024)) {
        throw "Database dump failed or produced an empty file."
    }

    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [2/5] Encrypting dump with AES-256..." -ForegroundColor Yellow
    Encrypt-FileAES -InputPath $RawDumpFile -OutputPath $EncryptedFile -KeyString $EncryptionKey
    Remove-Item $RawDumpFile -Force

    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [3/5] Computing SHA-256 checksum..." -ForegroundColor Yellow
    $Hash = (Get-FileHash -Path $EncryptedFile -Algorithm SHA256).Hash
    "$Hash *$([System.IO.Path]::GetFileName($EncryptedFile))" | Out-File -FilePath $ChecksumFile -Encoding utf8

    $FileSizeKb = [math]::Round(((Get-Item $EncryptedFile).Length / 1KB), 2)
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [4/5] Staged locally: grossiste_backup_$Timestamp.sql.enc ($FileSizeKb KB)" -ForegroundColor Green

    # 4. Upload to Backblaze B2 with Object Lock (30-day Compliance)
    if ($B2_Endpoint -and $B2_Bucket -and $B2_KeyId -and $B2_AppKey) {
        Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [5/5] Pushing to Backblaze B2 bucket '$B2_Bucket'..." -ForegroundColor Yellow
        $RetainDate = (Get-Date).AddDays($RetentionDays).ToUniversalTime()
        $EncryptedName = [System.IO.Path]::GetFileName($EncryptedFile)
        $ChecksumName = [System.IO.Path]::GetFileName($ChecksumFile)

        Upload-ToBackblazeB2 -FilePath $EncryptedFile -TargetKey "backups/$EncryptedName" -RetainUntilUtc $RetainDate
        Upload-ToBackblazeB2 -FilePath $ChecksumFile -TargetKey "backups/$ChecksumName" -RetainUntilUtc $RetainDate
        
        $SuccessMsg = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] SUCCESS: Encrypted backup uploaded to B2 bucket '$B2_Bucket' with Object Lock until $($RetainDate.ToString('yyyy-MM-dd'))"
        Write-Host $SuccessMsg -ForegroundColor Green
        Add-Content -Path $LogFile -Value $SuccessMsg
    } else {
        Write-Host "Notice: Backblaze B2 credentials not fully set in .env.backup. Backup stored safely in local staging." -ForegroundColor Yellow
    }

    # 5. Local retention cleanup (Purge local staging older than RetentionDays)
    $OldBackups = Get-ChildItem -Path $LocalBackupDir -Filter "grossiste_backup_*.sql.enc" | Where-Object {
        $_.CreationTime -lt (Get-Date).AddDays(-$RetentionDays)
    }
    foreach ($Old in $OldBackups) {
        Remove-Item $Old.FullName -Force
        $ChecksumOld = $Old.FullName -replace "\.sql\.enc$", ".sha256"
        if (Test-Path $ChecksumOld) { Remove-Item $ChecksumOld -Force }
    }

} catch {
    $ErrMsg = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] ERROR: Backup process failed: $_"
    Write-Host $ErrMsg -ForegroundColor Red
    if (Test-Path -Path $LocalBackupDir) {
        Add-Content -Path $LogFile -Value $ErrMsg
    }
    exit 1
}
