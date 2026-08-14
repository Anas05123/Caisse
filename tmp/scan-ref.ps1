param(
  [Parameter(Mandatory = $true)][string]$Path,
  [double[]]$Ys
)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
foreach ($fy in $Ys) {
  $y = [int]($fy * $h)
  $seg = 10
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
