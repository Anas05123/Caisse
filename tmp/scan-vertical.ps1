param(
  [Parameter(Mandatory = $true)][string]$Path,
  [double]$X = 0.5,
  [int]$Steps = 20
)

Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
$x = [int]($X * $w)
for ($i = 0; $i -lt $Steps; $i++) {
  $y = [int](($i + 0.5) * $h / $Steps)
  $c = $img.GetPixel($x, $y)
  "#{0:X2}{1:X2}{2:X2}  rgb({3},{4},{5})  @y={6}" -f $c.R, $c.G, $c.B, $c.R, $c.G, $c.B, $y
}
$img.Dispose()
