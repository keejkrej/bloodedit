#Requires -Version 7.2
# Exercise the packaged installer outside the real Programs and Start Menu trees.
[CmdletBinding()]
param([string] $Package)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Windows is required.' }
$install = Join-Path $PSScriptRoot 'install.ps1'
if (!$Package) {
    $zips = @(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot '../out') -File -Filter 'Bloodedit-*-windows-x64.zip')
    if ($zips.Count -ne 1) { throw 'Build one package first, or specify -Package.' }
    $Package = $zips[0].FullName
}
$root = [IO.Directory]::CreateTempSubdirectory('bloodedit-package-check-').FullName
try {
    $dest = Join-Path $root 'Programs/Bloodedit'
    $shortcut = Join-Path $root 'Menu/Bloodedit.lnk'
    $argsInstall = @('-NoLogo', '-NoProfile', '-File', $install, '-IsolatedRoot', $root, '-Package', $Package)
    & pwsh @argsInstall
    if ($LASTEXITCODE -ne 0) { throw 'Installation failed.' }
    $exe = Join-Path $dest 'bloodedit.exe'
    $receipt = Get-Content -Raw -LiteralPath (Join-Path $dest '.bloodedit-install.json') | ConvertFrom-Json -AsHashtable
    if ((Get-FileHash -LiteralPath $exe).Hash -ne $receipt.files['bloodedit.exe'] -or
        (Get-FileHash -LiteralPath $Package).Hash -ne $receipt.digest) { throw 'Installer receipt mismatch.' }
    if ((New-Object -ComObject WScript.Shell).CreateShortcut($shortcut).TargetPath -ne $exe) {
        throw 'Missing or incorrect shortcut.'
    }
    $readme = Join-Path $dest 'README.md'
    $before = [IO.File]::ReadAllBytes($readme)
    Add-Content -LiteralPath $readme -Value 'temporary locally edited copy'
    $modified = (Get-FileHash -LiteralPath $readme).Hash
    $failure = & pwsh @argsInstall 2>&1 | Out-String
    if ($LASTEXITCODE -eq 0 -or $failure -notmatch 'Leaving the installation unchanged' -or
        (Get-FileHash -LiteralPath $readme).Hash -ne $modified) { throw "Local edit guard failed. $failure" }
    [IO.File]::WriteAllBytes($readme, $before)
    & pwsh @argsInstall
    if ($LASTEXITCODE -ne 0) { throw 'Upgrade failed.' }

    # Launch from within the installation to catch Windows directory locks.
    $arguments = '-NoLogo -NoProfile -File install.ps1 -IsolatedRoot "{0}" -Uninstall' -f $root
    $run = Start-Process pwsh -WorkingDirectory $dest -ArgumentList $arguments -WindowStyle Hidden -PassThru -Wait
    if ($run.ExitCode -ne 0 -or (Test-Path -LiteralPath $dest) -or (Test-Path -LiteralPath $shortcut)) {
        throw 'Uninstall from the installed working directory failed.'
    }
    Write-Output 'Passed installation, checksums, shortcut, local edit guard, upgrade and removal.'
} finally {
    $path = (Resolve-Path -LiteralPath $root).Path
    if ([IO.Path]::GetDirectoryName($path) -eq [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetTempPath()) -and
        [IO.Path]::GetFileName($path) -match '^bloodedit-package-check-[a-zA-Z0-9.]+$' -and
        !(Get-Item -LiteralPath $path).LinkType) { Remove-Item -LiteralPath $path -Force -Recurse }
}
