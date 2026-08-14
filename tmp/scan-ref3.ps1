param([Parameter(Mandatory = $true)][string]$Path)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
$scans = @(
  @("bottom-row", 0.95, 0.55, 1.0, 24),
  @("mid-form", 0.24, 0.0, 1.0, 20),
  @("field-row-2", 0.30, 0.0, 1.0, 20),
  @("field-row-3", 0.38, 0.0, 1.0, 20),
  @("image-band", 0.40, 0.55, 1.0, 20),
  @("gold-band", 0.82, 0.0, 0.5, 20)
)
foreach ($s in $scans) {
  $name = $s[0]; $fy = [double]$s[1]; $x0 = [double]$s[2]; $x1 = [double]$s[3]; $n = [int]$s[4]
  $y = [int]($fy * $h)
  $line = ""
  for ($i = 0; $i -lt $n; $i++) {
    $x = [int](($x0 + ($x1 - $x0) * ($i + 0.5) / $n) * $w)
    $c = $img.GetPixel([Math]::Min($x, $w - 1), [Math]::Min($y, $h - 1))
    $line += "#{0:X2}{1:X2}{2:X2} " -f $c.R, $c.G, $c.B
  }
  "== $name (y=$y) =="
  $line.Trim()
}
$img.Dispose()
