Add-Type -AssemblyName System.Drawing
$path = 'C:/Users/Anas/AppData/Local/Temp/freebuff-desktop-pastes/paste-1786552382074-30848.png'
$bmp = New-Object System.Drawing.Bitmap($path)
# Scan the region containing the text (label found at x21-291, y~40-80)
$darkCount = 0
$lightCount = 0
$minLuma = 999
$sample = @()
for ($y = 30; $y -lt 90; $y += 1) {
  for ($x = 15; $x -lt 300; $x += 1) {
    $c = $bmp.GetPixel($x, $y)
    $luma = 0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B
    if ($luma -lt $minLuma) { $minLuma = $luma }
    if ($luma -lt 130) {
      $darkCount++
      if ($sample.Count -lt 12) { $sample += "($x,$y) R=$($c.R) G=$($c.G) B=$($c.B)" }
    } else { $lightCount++ }
  }
}
Write-Output "dark(ink) px: $darkCount  light px: $lightCount  minLuma: $minLuma"
Write-Output "ink samples:"
$sample | ForEach-Object { Write-Output $_ }
$bmp.Dispose()
