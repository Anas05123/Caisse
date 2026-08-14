param(
  [Parameter(Mandatory = $true)][string]$Path,
  [double]$Y = 0.03,
  [int]$Steps = 24
)

Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
$y = [int]($Y * $h)
for ($i = 0; $i -lt $Steps; $i++) {
  $x = [int](($i + 0.5) * $w / $Steps)
  $c = $img.GetPixel($x, $y)
  "#{0:X2}{1:X2}{2:X2}  rgb({3},{4},{5})  @x={6}" -f $c.R, $c.G, $c.B, $c.R, $c.G, $c.B, $x
}
$img.Dispose()
