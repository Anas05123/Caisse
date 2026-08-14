param(
  [Parameter(Mandatory = $true)][string]$Path
)

Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height

function Sample($name, $fx, $fy) {
  $x = [int]($fx * $w); $y = [int]($fy * $h)
  $c = $img.GetPixel($x, $y)
  "{0,-28} ({1,5},{2,5})  #{3:X2}{4:X2}{5:X2}  rgb({6},{7},{8})" -f $name, $x, $y, $c.R, $c.G, $c.B, $c.R, $c.G, $c.B
}

# Header area
Sample "header-left-logo"    0.03 0.04
Sample "header-mid"          0.50 0.03
Sample "header-text-band"    0.50 0.08
# Body
Sample "body-top-left"       0.20 0.20
Sample "body-mid"            0.50 0.50
Sample "body-mid-2"          0.50 0.30
Sample "body-field-row-1"    0.20 0.24
Sample "body-field-row-2"    0.20 0.31
# Field strip at row 14 (y ~0.42-0.45 of full image)
Sample "field-strip-a"       0.15 0.42
Sample "field-strip-b"       0.30 0.42
Sample "field-strip-c"       0.60 0.42
Sample "field-strip-d"       0.85 0.42
# Right side
Sample "right-mid"           0.88 0.30
Sample "right-lower"         0.88 0.55
# Bottom
Sample "bottom-red-btn"      0.72 0.83
Sample "bottom-navy-block"   0.88 0.94
Sample "bottom-bar"          0.88 0.97
Sample "bottom-left"         0.10 0.94
$img.Dispose()
