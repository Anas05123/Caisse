param([Parameter(Mandatory = $true)][string]$Path)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile($Path)
$w = $img.Width
$h = $img.Height
$pts = @(
  # header / navy band content
  "navy-text-1", 0.06, 0.115,
  "navy-text-2", 0.10, 0.115,
  "navy-text-3", 0.20, 0.115,
  "navy-text-4", 0.30, 0.115,
  "navy-right", 0.93, 0.115,
  # header gradient samples
  "hdr-l", 0.03, 0.03,
  "hdr-m", 0.50, 0.03,
  "hdr-r", 0.95, 0.03,
  # left form column
  "left-label-1", 0.08, 0.20,
  "left-input-1", 0.25, 0.20,
  "left-label-2", 0.08, 0.28,
  "left-input-2", 0.25, 0.28,
  "left-label-3", 0.08, 0.36,
  "left-input-3", 0.25, 0.36,
  # middle column
  "mid-label", 0.45, 0.20,
  "mid-input", 0.62, 0.20,
  # right column (image + meta)
  "right-img", 0.85, 0.38,
  "right-meta-1", 0.85, 0.50,
  "right-meta-2", 0.85, 0.56,
  # gold element
  "gold-el", 0.13, 0.82,
  "gold-el-2", 0.20, 0.82,
  # bottom buttons
  "bottom-btn-1", 0.88, 0.955,
  "bottom-btn-2", 0.75, 0.955,
  "bottom-area", 0.88, 0.92
)
for ($i = 0; $i -lt $pts.Count; $i += 3) {
  $name = $pts[$i]; $fx = [double]$pts[$i+1]; $fy = [double]$pts[$i+2]
  $x = [int]($fx * $w); $y = [int]($fy * $h)
  $c = $img.GetPixel([Math]::Min($x, $w-1), [Math]::Min($y, $h-1))
  "{0,-14} ({1,5},{2,5})  #{3:X2}{4:X2}{5:X2}  rgb({6},{7},{8})" -f $name, $x, $y, $c.R, $c.G, $c.B, $c.R, $c.G, $c.B
}
$img.Dispose()
