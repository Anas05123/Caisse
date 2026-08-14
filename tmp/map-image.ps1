param(
  [Parameter(Mandatory = $true)][string]$Path,
  [int]$Cols = 48,
  [int]$Rows = 26
)

Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height

# Bucket function: classify a pixel color
function Get-Bucket([System.Drawing.Color]$c) {
  $r = $c.R; $g = $c.G; $b = $c.B
  $max = [Math]::Max($r, [Math]::Max($g, $b))
  $min = [Math]::Min($r, [Math]::Min($g, $b))
  $sat = if ($max -gt 0) { ($max - $min) / $max } else { 0 }
  $lum = (0.299 * $r + 0.587 * $g + 0.114 * $b) / 255
  # whites / near-white
  if ($lum -gt 0.93 -and $sat -lt 0.06) { return " " }        # white
  if ($lum -gt 0.80 -and $sat -lt 0.08) { return "." }        # light gray
  if ($lum -gt 0.62 -and $sat -lt 0.10) { return "," }        # mid gray
  if ($lum -gt 0.45 -and $sat -lt 0.10) { return "-" }        # dark gray
  # colored buckets
  if ($b -gt 120 -and $b -gt $r * 1.25 -and $b -gt $g * 1.05) {
    if ($lum -gt 0.5) { return "c" }                          # light blue
    return "B"                                                 # dark blue / navy
  }
  if ($r -gt 130 -and $g -gt 100 -and $b -lt 110 -and $r -gt $b * 1.3 -and $g -gt $b * 1.1) { return "y" } # gold/amber
  if ($r -gt 150 -and $g -lt 110 -and $b -lt 110) { return "R" } # red
  if ($r -gt 90 -and $g -gt 70 -and $b -lt 90 -and $r -gt $b * 1.4) { return "o" } # orange/brown
  if ($g -gt 110 -and $g -gt $r * 1.15 -and $g -gt $b * 1.1) { return "g" } # green
  return "?"
}

$cellW = $w / $Cols
$cellH = $h / $Rows
for ($row = 0; $row -lt $Rows; $row++) {
  $line = ""
  for ($col = 0; $col -lt $Cols; $col++) {
    $x = [int](($col + 0.5) * $cellW)
    $y = [int](($row + 0.5) * $cellH)
    $c = $img.GetPixel([Math]::Min($x, $w - 1), [Math]::Min($y, $h - 1))
    $line += Get-Bucket $c
  }
  Write-Output $line
}
Write-Output ""
Write-Output "Size: $($w)x$($h)  |  legend: ' '=white '.'=lgray ','=mgray '-'=dgray 'c'=ltblue 'B'=navy 'y'=gold 'R'=red 'o'=orange/brown 'g'=green"
$img.Dispose()
