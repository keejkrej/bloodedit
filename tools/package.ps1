# Build, archive and exercise the exact files shipped in the portable folder.
[CmdletBinding()]
param([switch]$SkipBuild, [switch]$SkipWindowTest)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows -or [Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne 'X64') {
    throw 'Packaging needs Windows x64 and PowerShell 7.'
}
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$out = Join-Path $root 'out'
[void][IO.Directory]::CreateDirectory($out)
if ((Get-Item -LiteralPath $out).LinkType) { throw "Unexpected output link at $out" }
if (-not $SkipBuild) {
    node (Join-Path $PSScriptRoot 'windows.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Bloodedit build failed.' }
}
$manifest = Get-Content -LiteralPath (Join-Path $root 'desktop\package.blood') -Raw
if ($manifest -notmatch 'version:\s*"([0-9.]+)"') { throw 'Could not read the app version' }
$version = $Matches[1]
$name = "Bloodedit-$version-windows-x64"
$folder = Join-Path $out ('package-' + [guid]::NewGuid().ToString('N'))
$zip = Join-Path $folder "$name.zip"
$dest = Join-Path $out "$name.zip"
$hashFile = "$dest.sha256"
[void][IO.Directory]::CreateDirectory($folder)
try {
    # Use an explicit allowlist. No local profile, tools, comparison render or
    # compiler artifact should be distributed by copying the build directory.
    $files = @{}
    $files['bloodedit.exe'] = Join-Path $out 'bloodedit.exe'
    $files['install.ps1'] = Join-Path $PSScriptRoot 'install.ps1'
    $files['examples\notes\src\totals.js'] = Join-Path $root 'tools\visual\debug\totals.js'
    foreach ($doc in 'README.md','NOTICE.md','docs\COMPATIBILITY.md','docs\DEVELOPMENT.md') {
        $files[$doc] = Join-Path $root $doc
    }
    foreach ($tree in @(
        @{ Src = 'desktop\assets'; Dest = 'assets' },
        @{ Src = 'docs\licenses'; Dest = 'docs\licenses' },
        @{ Src = 'tools\visual\notes'; Dest = 'examples\notes' }
    )) {
        $src = Join-Path $root $tree.Src
        foreach ($file in Get-ChildItem -LiteralPath $src -Force -File -Recurse) {
            if ($file.LinkType) { throw "Refusing to ship a link, $file" }
            $rel = [IO.Path]::GetRelativePath($src, $file.FullName)
            if ($rel -match '(^|[\\/])(\.git|node_modules|\.bloodedit)([\\/]|$)') { continue }
            if ($file.Extension -notin '.ico','.png','.svg','.ttf','.json','.code-snippets','.txt','.md','.ts','.gitignore') { continue }
            $files[(Join-Path $tree.Dest $rel)] = $file.FullName
        }
    }
    $archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
    try {
        foreach ($rel in $files.Keys | Sort-Object -CaseSensitive) {
            $entry = $archive.CreateEntry("$name/$($rel.Replace('\','/'))", [IO.Compression.CompressionLevel]::Optimal)
            $entry.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
            $reader = [IO.File]::OpenRead($files[$rel])
            try {
                $writer = $entry.Open()
                try { $reader.CopyTo($writer) } finally { $writer.Dispose() }
            } finally { $reader.Dispose() }
        }
    } finally { $archive.Dispose() }
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, $folder)
    $portable = Join-Path $folder $name
    $binary = Join-Path $portable 'bloodedit.exe'
    Push-Location -LiteralPath $portable
    try {
        $actual = & $binary --version | Out-String
        if ($LASTEXITCODE -ne 0 -or $actual.Trim() -ne "Bloodedit $version") { throw "Version mismatch, $actual" }
        $shot = Join-Path $folder 'portable.png'
        & $binary --headless-render $shot --frames 3 --theme Monokai examples\notes examples\notes\src\outline.ts | Out-Host
        if ($LASTEXITCODE -ne 0 -or (Get-Item -LiteralPath $shot).Length -lt 4096) { throw 'Packaged render failed.' }
        if (-not $SkipWindowTest) { & (Join-Path $PSScriptRoot 'smoke.ps1') -Executable $binary }
    } finally { Pop-Location }
    $digest = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
    [IO.File]::Move($zip, $dest, $true)
    [IO.File]::WriteAllText($hashFile, "$digest  $name.zip" + [Environment]::NewLine)
    Write-Host "Packaged $($files.Count) files in $dest"
    Write-Host "SHA-256 $digest"
} finally {
    $target = (Resolve-Path -LiteralPath $folder).Path
    if ([IO.Path]::GetDirectoryName($target) -eq $out -and [IO.Path]::GetFileName($target) -match '^package-[0-9a-f]{32}$' -and
        -not (Get-Item -LiteralPath $target).LinkType) {
        Remove-Item -LiteralPath $target -Recurse -Force
    }
}
