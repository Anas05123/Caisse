Add-Type -AssemblyName System.Drawing
$path = 'C:/Users/Anas/AppData/Local/Temp/freebuff-desktop-pastes/paste-1786552382074-30848.png'
$bmp = New-Object System.Drawing.Bitmap($path)
# Measure vertical ink runs (stroke thickness) across the text band
$runs = @()
for ($x = 15; $x -lt 300; $x++) {
  $run = 0
  for ($y = 30; $y -lt 90; $y++) {
    $c = $bmp.GetPixel($x, $y)
    $luma = 0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B
    if ($luma -lt 140) { $run++ } else { if ($run -gt 0) { $runs += $run; $run = 0 } }
  }
  if ($run -gt 0) { $runs += $run }
}
# Histogram of run lengths
$hist = @{}
foreach ($r in $runs) { if ($hist.ContainsKey($r)) { $hist[$r]++ } else { $hist[$r] = 1 } }
$sorted = $hist.GetEnumerator() | Sort-Object { [int]$_.Key }
Write-Output "vertical ink run lengths (px):"
$sorted | ForEach-Object { Write-Output ("  {0}px: {1} runs" -f $_.Key, $_.Value) }
# Height of the text (darkest row span)
$minY = 999; $maxY = -1
for ($y = 30; $y -lt 90; $y++) {
  $rowDark = 0
  for ($x = 15; $x -lt 300; $x++) {
    $c = $bmp.GetPixel($x, $y)
    $luma = 0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B
    if ($luma -lt 140) { $rowDark++ }
  }
  if ($rowDark -gt 3) { if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y } }
}
Write-Output ("text band: y $minY -> $maxY (height {0}px)" -f ($maxY - $minY + 1))
$bmp.Dispose()
