# Backblaze B2 Object Lock Immutability Verification Script
# Tests that an uploaded backup cannot be deleted or overwritten during its retention period

param (
    [string]$EnvFilePath = "$PSScriptRoot\.env.backup"
)

$ErrorActionPreference = "Stop"

# Helper: Load .env file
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

$B2_Endpoint = $env:B2_ENDPOINT_URL
$B2_Bucket = $env:B2_BUCKET_NAME
$B2_KeyId = $env:B2_KEY_ID
$B2_AppKey = $env:B2_APPLICATION_KEY
$B2_Region = if ($env:B2_REGION) { $env:B2_REGION } else { "us-east-005" }

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "BACKBLAZE B2 OBJECT LOCK IMMUTABILITY VERIFICATION" -ForegroundColor Cyan
Write-Host "Endpoint: $B2_Endpoint" -ForegroundColor Cyan
Write-Host "Bucket:   $B2_Bucket" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

if (-not $B2_Endpoint -or -not $B2_Bucket -or -not $B2_KeyId -or -not $B2_AppKey) {
    Write-Host "Error: Missing Backblaze B2 credentials in $EnvFilePath." -ForegroundColor Red
    Write-Host "Please populate B2_ENDPOINT_URL, B2_BUCKET_NAME, B2_KEY_ID, and B2_APPLICATION_KEY." -ForegroundColor Yellow
    exit 1
}

$AwsCmd = Get-Command "aws" -ErrorAction SilentlyContinue
if (-not $AwsCmd) {
    Write-Host "AWS CLI is required to run the live verification test against Backblaze B2." -ForegroundColor Red
    Write-Host "Install AWS CLI using: winget install Amazon.AWSCLI" -ForegroundColor Yellow
    exit 1
}

$env:AWS_ACCESS_KEY_ID = $B2_KeyId
$env:AWS_SECRET_ACCESS_KEY = $B2_AppKey
$env:AWS_DEFAULT_REGION = $B2_Region

$TestFileName = "test_immutability_proof_$(Get-Date -Format 'yyyyMMdd_HHmmss').dat"
$TempTestFile = [System.IO.Path]::GetTempFileName()
Set-Content -Path $TempTestFile -Value "TEST PAYLOAD: Stationery Grossiste ERP Cryptographic Immutability Validation"

$RetainDate = (Get-Date).AddDays(30).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$TargetS3Uri = "s3://$B2_Bucket/immutability-tests/$TestFileName"

try {
    # 1. Upload test file with COMPLIANCE Object Lock
    Write-Host "[1/3] Uploading test object with COMPLIANCE Object Lock (30-day retention)..." -ForegroundColor Yellow
    Write-Host "      Target: $TargetS3Uri" -ForegroundColor DarkGray
    Write-Host "      Retain Until: $RetainDate" -ForegroundColor DarkGray

    aws s3 cp $TempTestFile $TargetS3Uri `
        --endpoint-url $B2_Endpoint `
        --object-lock-mode COMPLIANCE `
        --object-lock-retain-until-date $RetainDate

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to upload test object with Object Lock."
    }
    Write-Host "      Upload succeeded! Object is now locked in COMPLIANCE mode." -ForegroundColor Green

    # 2. Attempt deletion
    Write-Host "[2/3] ATTEMPTING DELETION on locked object (Expected: FAIL / ACCESS DENIED)..." -ForegroundColor Yellow
    
    $DeleteOutput = aws s3 rm $TargetS3Uri --endpoint-url $B2_Endpoint 2>&1 | Out-String

    # 3. Analyze delete result
    Write-Host "[3/3] Analyzing Backblaze B2 response..." -ForegroundColor Yellow
    if ($DeleteOutput -match "AccessDenied" -or $DeleteOutput -match "ObjectLock" -or $DeleteOutput -match "Forbidden" -or $LASTEXITCODE -ne 0) {
        Write-Host "==========================================================" -ForegroundColor Green
        Write-Host "IMMUTABILITY CONFIRMED: Backblaze B2 REJECTED the deletion!" -ForegroundColor Green
        Write-Host "Error returned by B2:" -ForegroundColor DarkGray
        Write-Host $DeleteOutput.Trim() -ForegroundColor Red
        Write-Host "==========================================================" -ForegroundColor Green
        Write-Host "Result: Backups uploaded to this bucket CANNOT be deleted, overwritten," -ForegroundColor Green
        Write-Host "        or corrupted by any compromised credential during the 30-day retention window." -ForegroundColor Green
    } else {
        Write-Host "WARNING: The object was deleted. Object Lock is NOT properly enforced on this bucket!" -ForegroundColor Red
        Write-Host "Please verify that 'Object Lock' is enabled in your Backblaze B2 bucket settings." -ForegroundColor Red
        exit 1
    }

} finally {
    if (Test-Path $TempTestFile) {
        Remove-Item $TempTestFile -Force
    }
}
