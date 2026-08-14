param([Parameter(Mandatory = $true)][string]$Path)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
$ys = @(0.02, 0.05, 0.08, 0.10, 0.13, 0.15, 0.18, 0.22, 0.26, 0.30, 0.34, 0.38, 0.42, 0.46, 0.50, 0.54, 0.58, 0.62, 0.66, 0.70, 0.74, 0.78, 0.82, 0.86, 0.90, 0.94, 0.98)
foreach ($fy in $ys) {
  $y = [int]($fy * $h)
  $seg = 12
  $cellW = $w / $seg
  $line = ""
  for ($i = 0; $i -lt $seg; $i++) {
    $x = [int](($i + 0.5) * $cellW)
    $c = $img.GetPixel([Math]::Min($x, $w - 1), [Math]::Min($y, $h - 1))
    $line += "#{0:X2}{1:X2}{2:X2} " -f $c.R, $c.G, $c.B
  }
  "y={0} ({1}): {2}" -f $y, $fy, $line.Trim()
}
$img.Dispose()
