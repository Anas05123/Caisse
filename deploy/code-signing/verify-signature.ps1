# PowerShell Tool to Verify Authenticode Signature of Installer / Update Binary
# Usage: powershell.exe -ExecutionPolicy Bypass -File .\verify-signature.ps1 -ExePath "apps\desktop\release\Grossiste-ERP-Setup-0.1.0.exe"

param (
    [Parameter(Mandatory=$false)]
    [string]$ExePath,
    [string]$ExpectedPublisher = "Ste AL Aouda Edition Distribution Ben Arous"
)

$ErrorActionPreference = "Stop"

if (-not $ExePath) {
    $Latest = Get-ChildItem -Path "$PSScriptRoot\..\..\apps\desktop\release" -Filter "*.exe" -ErrorAction SilentlyContinue | Sort-Object CreationTime -Descending | Select-Object -First 1
    if ($Latest) {
        $ExePath = $Latest.FullName
    } else {
        Write-Host "No executable specified and none found in release folder. Pass -ExePath." -ForegroundColor Red
        exit 1
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "VERIFYING AUTHENTICODE DIGITAL SIGNATURE" -ForegroundColor Cyan
Write-Host "Target Binary: $ExePath" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$Sig = Get-AuthenticodeSignature -FilePath $ExePath

Write-Host "Signature Status: $($Sig.Status)" -ForegroundColor $(if ($Sig.Status -eq 'Valid') { 'Green' } else { 'Red' })
Write-Host "Status Message:   $($Sig.StatusMessage)" -ForegroundColor DarkGray

if ($Sig.SignerCertificate) {
    Write-Host "Signer Subject:   $($Sig.SignerCertificate.Subject)" -ForegroundColor Yellow
    Write-Host "Issuer:           $($Sig.SignerCertificate.Issuer)" -ForegroundColor Yellow
    Write-Host "Valid Until:      $($Sig.SignerCertificate.NotAfter)" -ForegroundColor DarkGray
    Write-Host "Thumbprint:       $($Sig.SignerCertificate.Thumbprint)" -ForegroundColor DarkGray
    
    if ($Sig.SignerCertificate.Subject -match $ExpectedPublisher -or $Sig.SignerCertificate.Issuer -match $ExpectedPublisher) {
        Write-Host "`n[PASSED] Binary is legitimately signed by expected publisher '$ExpectedPublisher'." -ForegroundColor Green
    } else {
        Write-Host "`n[FAILED] Binary is signed, but publisher does NOT match expected '$ExpectedPublisher'!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "`n[FAILED] Binary is NOT signed! Client PCs running electron-updater will REJECT this update." -ForegroundColor Red
    exit 1
}
