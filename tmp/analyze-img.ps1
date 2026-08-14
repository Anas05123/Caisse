param([string]$Path, [int]$Cols = 80, [int]$Rows = 30)

Add-Type -AssemblyName System.Drawing

$img = [System.Drawing.Image]::FromFile($Path)
Write-Output ("SIZE: " + $img.Width + "x" + $img.Height)
$bmp = New-Object System.Drawing.Bitmap $img
$chars = ' .:-=+*#%@'

for ($r = 0; $r -lt $Rows; $r++) {
  $line = ''
  for ($c = 0; $c -lt $Cols; $c++) {
    $x = [int]($c * $img.Width / $Cols)
    $y = [int]($r * $img.Height / $Rows)
    $p = $bmp.GetPixel($x, $y)
    $lum = (0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B) / 255
    $idx = [int]($lum * ($chars.Length - 1))
    $line += $chars[$idx]
  }
  Write-Output $line
}

Write-Output '--- SAMPLE COLORS (x,y = r,g,b) ---'
$points = @(
  @(650, 100), @(650, 300), @(650, 500), @(650, 700),
  @(200, 400), @(1100, 400), @(130, 30), @(1200, 30),
  @(650, 50), @(100, 100), @(200, 100), @(400, 100)
)
foreach ($pt in $points) {
  $p = $bmp.GetPixel($pt[0], $pt[1])
  Write-Output ("(" + $pt[0] + "," + $pt[1] + ") = rgb(" + $p.R + "," + $p.G + "," + $p.B + ")")
}

$bmp.Dispose()
$img.Dispose()
