$files = @(
  "C:\Users\Anas\AppData\Local\Temp\freebuff-desktop-pastes\paste-1786548678624-30848.png",
  "C:\Users\Anas\AppData\Local\Temp\freebuff-desktop-pastes\paste-1786539777250-30848.png",
  "C:\Users\Anas\AppData\Local\Temp\freebuff-desktop-pastes\paste-1786538278128-30848.png"
)
foreach ($f in $files) {
  if (Test-Path $f) {
    $h = (Get-FileHash $f -Algorithm MD5).Hash
    Write-Output "$h  $f"
  } else {
    Write-Output "MISSING  $f"
  }
}
