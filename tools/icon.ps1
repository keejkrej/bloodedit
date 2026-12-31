# Rebuild the checked-in Windows icon from the same Codicon flame used in the title bar.
# Codicons are licensed CC BY 4.0, see docs/licenses/codicons.txt and NOTICE.md.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$assets = Join-Path $PSScriptRoot '..\desktop\assets'
$font = [Drawing.Text.PrivateFontCollection]::new()
$font.AddFontFile((Resolve-Path -LiteralPath (Join-Path $assets 'codicon.ttf')).Path)
$glyph = [Drawing.Drawing2D.GraphicsPath]::new()
$glyph.AddString([string][char]0xeaf2, $font.Families[0], 0, 256, [Drawing.PointF]::Empty, [Drawing.StringFormat]::GenericTypographic)
$bounds = $glyph.GetBounds()
if ($bounds.Height -le 0) { throw 'No Codicon outline.' }

function New-BloodeditIconFrame([int]$Size) {
    $scale = 4
    $n = $Size * $scale
    $bitmap = [Drawing.Bitmap]::new($n,$n)
    $g = [Drawing.Graphics]::FromImage($bitmap)
    $g.SmoothingMode = 'AntiAlias'
    $g.PixelOffsetMode = 'HighQuality'
    $tile = [Drawing.Drawing2D.GraphicsPath]::new()
    $d = 0.41 * $n
    $tile.AddArc(0,0,$d,$d,180,90)
    $tile.AddArc(($n-$d),0,$d,$d,270,90)
    $tile.AddArc(($n-$d),($n-$d),$d,$d,0,90)
    $tile.AddArc(0,($n-$d),$d,$d,90,90)
    $tile.CloseFigure()
    $box = [Drawing.Rectangle]::new(0,0,$n,$n)
    $bg = [Drawing.Drawing2D.LinearGradientBrush]::new($box,[Drawing.Color]::FromArgb(50,35,43),[Drawing.Color]::FromArgb(21,19,23),65)
    $fg = [Drawing.Drawing2D.LinearGradientBrush]::new($box,[Drawing.Color]::FromArgb(255,173,136),[Drawing.Color]::FromArgb(241,51,88),90)
    $g.FillPath($bg,$tile)
    $edge = [Drawing.Pen]::new([Drawing.Color]::FromArgb(61,255,255,255),[single]($n*0.016))
    $g.DrawPath($edge,$tile)
    $path = $glyph.Clone()
    $k = $n * 0.73 / $bounds.Height
    $matrix = [Drawing.Drawing2D.Matrix]::new($k,0,0,$k,($n*0.5-($bounds.X+$bounds.Width*0.5)*$k),($n*0.49-($bounds.Y+$bounds.Height*0.5)*$k))
    $path.Transform($matrix)
    $pen = [Drawing.Pen]::new($fg,[single]($n * $(if ($Size -le 24) { 0.043 } else { 0.029 })))
    $pen.LineJoin = 'Round'
    $g.DrawPath($pen,$path)
    $g.FillPath($fg,$path)
    foreach ($obj in $bg,$fg,$pen,$edge,$matrix,$tile,$path,$g) { $obj.Dispose() }
    $dest = [Drawing.Bitmap]::new($Size,$Size)
    $g = [Drawing.Graphics]::FromImage($dest)
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.PixelOffsetMode = 'HighQuality'
    $g.DrawImage($bitmap,0,0,$Size,$Size)
    $g.Dispose()
    $bitmap.Dispose()
    $stream = [IO.MemoryStream]::new()
    $dest.Save($stream, [Drawing.Imaging.ImageFormat]::Png)
    $dest.Dispose()
    $bytes = $stream.ToArray()
    $stream.Dispose()
    return ,$bytes
}

$sizes = 16,20,24,32,40,48,64,128,256
$images = foreach ($size in $sizes) { New-BloodeditIconFrame $size }
$glyph.Dispose()
$font.Dispose()
$ico = [IO.MemoryStream]::new()
$writer = [IO.BinaryWriter]::new($ico)
$writer.Write([uint16]0)
$writer.Write([uint16]1)
$writer.Write([uint16]$sizes.Length)
$offset = 6 + 16 * $sizes.Length
for ($i=0; $i -lt $sizes.Length; $i++) {
    $dimension = [byte]($sizes[$i] % 256)
    $writer.Write($dimension)
    $writer.Write($dimension)
    $writer.Write([uint16]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]32)
    $writer.Write([uint32]$images[$i].Length)
    $writer.Write([uint32]$offset)
    $offset += $images[$i].Length
}
foreach ($image in $images) { $writer.Write([byte[]]$image) }
$writer.Flush()
[IO.File]::WriteAllBytes((Join-Path $assets 'bloodedit.ico'), $ico.ToArray())
$writer.Dispose()
$ico.Dispose()
