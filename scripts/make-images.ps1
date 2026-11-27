# Rebuilds the link-preview image and favicons from og.html. Needs Microsoft Edge and internet.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$public = Join-Path (Split-Path $PSScriptRoot) 'public'
$work = Join-Path $env:TEMP ('synergy-img-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory $work | Out-Null
$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
$src = 'file:///' + ((Join-Path $PSScriptRoot 'og.html') -replace '\\', '/')

function Save-Shot($url, $out, $w, $h) {
  $a = @('--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
    "--user-data-dir=""$work\profile-$w""", '--virtual-time-budget=8000',
    "--window-size=$w,$h", "--screenshot=""$out""", $url)
  Start-Process -FilePath $edge -ArgumentList $a -Wait -WindowStyle Hidden
}

Save-Shot $src (Join-Path $public 'og-image.png') 1200 630
$icon = Join-Path $work 'icon.png'
Save-Shot "$src`?v=icon" $icon 512 512

$source = [System.Drawing.Image]::FromFile($icon)
foreach ($t in @(@(48, 'favicon-48.png'), @(180, 'apple-touch-icon.png'), @(192, 'icon-192.png'))) {
  $bmp = New-Object System.Drawing.Bitmap $t[0], $t[0]
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.DrawImage($source, 0, 0, $t[0], $t[0])
  $bmp.Save((Join-Path $public $t[1]), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}

# favicon.ico: a small wrapper around the 48px PNG, for browsers that ask for it by name.
$png = [System.IO.File]::ReadAllBytes((Join-Path $public 'favicon-48.png'))
$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter $ms
$bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]1)
$bw.Write([byte]48); $bw.Write([byte]48); $bw.Write([byte]0); $bw.Write([byte]0)
$bw.Write([uint16]1); $bw.Write([uint16]32); $bw.Write([uint32]$png.Length); $bw.Write([uint32]22)
$bw.Write($png); $bw.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $public 'favicon.ico'), $ms.ToArray())

$source.Dispose()
Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
Get-ChildItem $public | Select-Object Name, Length
