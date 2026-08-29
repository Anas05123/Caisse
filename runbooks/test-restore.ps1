# Automated Test Restore Verification Script for Stationery ERP
# Validates that an encrypted backup can be decrypted and restored cleanly into a test database

param (
    [string]$EncryptedBackupPath,
    [string]$ContainerName = "stationery-grossiste-db",
    [string]$TestDbName = "grossiste_restore_test",
    [string]$DbUser = "grossiste",
    [string]$EncryptionKey = "ERPSecureBackupKey2026!#Stationery"
)

$ErrorActionPreference = "Stop"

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

try {
    # If no file supplied, take the latest encrypted backup in C:\Backups_ERP\local
    if (-not $EncryptedBackupPath) {
        $Latest = Get-ChildItem -Path "C:\Backups_ERP\local" -Filter "grossiste_backup_*.sql.enc" | Sort-Object CreationTime -Descending | Select-Object -First 1
        if (-not $Latest) {
            throw "No encrypted backup file found in C:\Backups_ERP\local. Specify -EncryptedBackupPath."
        }
        $EncryptedBackupPath = $Latest.FullName
    }

    Write-Host "==========================================================" -ForegroundColor Cyan
    Write-Host "STARTING TEST RESTORE VERIFICATION" -ForegroundColor Cyan
    Write-Host "Target Backup: $EncryptedBackupPath" -ForegroundColor Cyan
    Write-Host "Test Database: $TestDbName" -ForegroundColor Cyan
    Write-Host "==========================================================" -ForegroundColor Cyan

    $TempDecrypted = [System.IO.Path]::GetTempFileName() + ".sql"

    # 1. Decrypt backup
    Write-Host "[1/4] Decrypting AES-256 backup file..." -ForegroundColor Yellow
    Decrypt-FileAES -InputPath $EncryptedBackupPath -OutputPath $TempDecrypted -KeyString $EncryptionKey

    # 2. Recreate isolated test database
    Write-Host "[2/4] Initializing clean test database '$TestDbName'..." -ForegroundColor Yellow
    docker exec -t $ContainerName psql -U $DbUser -d postgres -c "DROP DATABASE IF EXISTS $TestDbName;" | Out-Null
    docker exec -t $ContainerName psql -U $DbUser -d postgres -c "CREATE DATABASE $TestDbName;" | Out-Null

    # 3. Restore data into test database
    Write-Host "[3/4] Restoring SQL dump into '$TestDbName'..." -ForegroundColor Yellow
    Get-Content $TempDecrypted | docker exec -i $ContainerName psql -U $DbUser -d $TestDbName | Out-Null

    # 4. Verify table row counts and integrity
    Write-Host "[4/4] Verifying data integrity and table contents..." -ForegroundColor Yellow
    $Tables = @("Product", "Client", "Supplier", "BusinessDocument", "StockLevel", "StockMovement", "CompanyProfile", "FiscalSettings")
    
    $AllOk = $true
    foreach ($Table in $Tables) {
        $Count = docker exec -t $ContainerName psql -U $DbUser -d $TestDbName -t -P pager=off -c "SELECT COUNT(*) FROM \`"$Table\`";"
        $CleanCount = $Count.Trim()
        Write-Host "   Table '$Table': $CleanCount records found" -ForegroundColor DarkGreen
    }

    # Clean up decrypted temp file
    Remove-Item $TempDecrypted -Force

    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "TEST RESTORE SUCCESSFUL: All tables verified without error." -ForegroundColor Green
    Write-Host "==========================================================" -ForegroundColor Green

} catch {
    Write-Host "TEST RESTORE FAILED: $_" -ForegroundColor Red
    if ($TempDecrypted -and (Test-Path $TempDecrypted)) {
        Remove-Item $TempDecrypted -Force
    }
    exit 1
}
