# PowerShell Script to Generate a Local Authenticode Code Signing Certificate
# Run as Administrator on Developer Machine
# Usage: powershell.exe -ExecutionPolicy Bypass -File .\generate-code-signing-cert.ps1

param (
    [string]$CertSubject = "CN=Ste AL Aouda Edition Distribution Ben Arous, O=Ste AL Aouda, C=TN",
    [string]$OutputDir = "$PSScriptRoot\..\..\certs",
    [string]$CertPassword = "CodeSigningPassword2026!#"
)

$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "GENERATING AUTHENTICODE CODE SIGNING CERTIFICATE" -ForegroundColor Cyan
Write-Host "Subject: $CertSubject" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

if (-not (Test-Path -Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$PfxPath = Join-Path -Path $OutputDir -ChildPath "code-signing-cert.pfx"
$CerPath = Join-Path -Path $OutputDir -ChildPath "code-signing-cert.cer"

# 1. Generate self-signed Code Signing certificate valid for 5 years
Write-Host "[1/3] Creating Code Signing Certificate in Local Certificate Store..." -ForegroundColor Yellow
$Cert = New-SelfSignedCertificate `
    -Type CodeSigningCert `
    -Subject $CertSubject `
    -KeyUsage DigitalSignature `
    -KeySpec Signature `
    -KeyLength 3072 `
    -HashAlgorithm SHA256 `
    -CertStoreLocation "Cert:\CurrentUser\My" `
    -NotAfter (Get-Date).AddYears(5)

Write-Host "      Certificate Thumbprint: $($Cert.Thumbprint)" -ForegroundColor Green

# 2. Export Private Key PKCS#12 (.pfx) for electron-builder
Write-Host "[2/3] Exporting PKCS#12 (.pfx) for electron-builder..." -ForegroundColor Yellow
$SecurePass = ConvertTo-SecureString -String $CertPassword -Force -AsPlainText
Export-PfxCertificate -Cert $Cert -FilePath $PfxPath -Password $SecurePass | Out-Null
Write-Host "      Exported PFX: $PfxPath" -ForegroundColor Green

# 3. Export Public Certificate (.cer) for client PCs
Write-Host "[3/3] Exporting Public Certificate (.cer)..." -ForegroundColor Yellow
Export-Certificate -Cert $Cert -FilePath $CerPath | Out-Null
Write-Host "      Exported CER: $CerPath" -ForegroundColor Green

# 4. Optional: Trust on current machine
try {
    Import-Certificate -FilePath $CerPath -CertStoreLocation "Cert:\LocalMachine\Root" -ErrorAction SilentlyContinue | Out-Null
    Import-Certificate -FilePath $CerPath -CertStoreLocation "Cert:\LocalMachine\TrustedPublisher" -ErrorAction SilentlyContinue | Out-Null
    Write-Host "`n[SUCCESS] Certificate installed in Trusted Root and Trusted Publisher stores on this PC." -ForegroundColor Green
} catch {
    Write-Host "`nNote: Run as Administrator to automatically trust the root certificate on this PC." -ForegroundColor Yellow
}

Write-Host "`nTo use with electron-builder during build:" -ForegroundColor Cyan
Write-Host "Set environment variables on developer workstation:" -ForegroundColor DarkGray
Write-Host "  `$env:CSC_LINK = '$PfxPath'" -ForegroundColor Yellow
Write-Host "  `$env:CSC_KEY_PASSWORD = '$CertPassword'" -ForegroundColor Yellow
