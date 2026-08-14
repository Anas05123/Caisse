param(
  [Parameter(Mandatory = $true)][string]$Path,
  [double]$X0 = 0, [double]$Y0 = 0, [double]$X1 = 1, [double]$Y1 = 1,
  [int]$Cols = 60, [int]$Rows = 20
)

Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
$sx = [int]($X0 * $w); $sy = [int]($Y0 * $h)
$ex = [int]($X1 * $w); $ey = [int]($Y1 * $h)
$cw = $ex - $sx; $ch = $ey - $sy

function Get-Bucket([System.Drawing.Color]$c) {
  $r = $c.R; $g = $c.G; $b = $c.B
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  $min = [Math]::Min($r, [Math]::Min($g, $b))
  $sat = if ($max -gt 0) { ($max - $min) / $max } else { 0 }
  $lum = (0.299 * $r + 0.587 * $g + 0.114 * $b) / 255
  if ($lum -gt 0.93 -and $sat -lt 0.06) { return " " }
  if ($lum -gt 0.80 -and $sat -lt 0.08) { return "." }
  if ($lum -gt 0.62 -and $sat -lt 0.10) { return "," }
  if ($lum -gt 0.45 -and $sat -lt 0.10) { return "-" }
  if ($b -gt 120 -and $b -gt $r * 1.25 -and $b -gt $g * 1.05) {
    if ($lum -gt 0.5) { return "c" }
    return "B"
  }
  if ($r -gt 130 -and $g -gt 100 -and $b -lt 110 -and $r -gt $b * 1.3 -and $g -gt $b * 1.1) { return "y" }
  if ($r -gt 150 -and $g -lt 110 -and $b -lt 110) { return "R" }
  if ($r -gt 90 -and $g -gt 70 -and $b -lt 90 -and $r -gt $b * 1.4) { return "o" }
  if ($g -gt 110 -and $g -gt $r * 1.15 -and $g -gt $b * 1.1) { return "g" }
  return "?"
}

$cellW = $cw / $Cols
$cellH = $ch / $Rows
for ($row = 0; $row -lt $Rows; $row++) {
  $line = ""
  for ($col = 0; $col -lt $Cols; $col++) {
    $x = [int]($sx + ($col + 0.5) * $cellW)
    $y = [int]($sy + ($row + 0.5) * $cellH)
    $c = $img.GetPixel([Math]::Min($x, $w - 1), [Math]::Min($y, $h - 1))
    $line += Get-Bucket $c
  }
  Write-Output $line
}
$img.Dispose()
