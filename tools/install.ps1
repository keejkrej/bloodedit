# A per-user install of the verified portable package. No administrator,
# PATH change, file association, or write to the user's editor profile.
#Requires -Version 7.2
[CmdletBinding(DefaultParameterSetName='Install')]
param(
    [Parameter(ParameterSetName='Install')] [string] $Package,
    [Parameter(ParameterSetName='Install')] [string] $PreviousPackage,
    [Parameter(ParameterSetName='Remove',Mandatory)] [switch] $Uninstall,
    # Integration tests can exercise the entire file and shortcut lifecycle
    # without changing Windows Settings or the user's Start menu.
    [string] $IsolatedRoot
)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows -or [Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne 'X64') {
    throw 'Windows x64 is required.'
}
$root = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs'
$menu = [Environment]::GetFolderPath('Programs')
$registry = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Bloodedit'
if ($IsolatedRoot) {
    $base = (Resolve-Path -LiteralPath $IsolatedRoot).Path
    $root = Join-Path $base 'Programs'
    $menu = Join-Path $base 'Menu'
}
$null = [IO.Directory]::CreateDirectory($root)
$null = [IO.Directory]::CreateDirectory($menu)
$dest = Join-Path $root 'Bloodedit'
$exe = Join-Path $dest 'bloodedit.exe'
$shortcut = Join-Path $menu 'Bloodedit.lnk'
$manifest = Join-Path $dest '.bloodedit-install.json'
$shell = New-Object -ComObject WScript.Shell
function Assert-BloodeditLocation([string] $Path) {
    $item = Get-Item -LiteralPath $Path -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected link at $Path" }
}
function Read-BloodeditArchive([string] $File) {
    $zip = Get-Item -LiteralPath $File
    if ($zip.Name -notmatch '^Bloodedit-(\d+\.\d+\.\d+)-windows-x64\.zip$') { throw "Unexpected package name $zip" }
    $version = $Matches[1]
    $digest = (Get-FileHash -LiteralPath $zip.FullName -Algorithm SHA256).Hash
    $expected = ((Get-Content -Raw -LiteralPath ($zip.FullName + '.sha256')).Trim() -split '\s+')[0]
    if ($digest -ne $expected) { throw "Package checksum mismatch for $zip" }
    $archive = [IO.Compression.ZipFile]::OpenRead($zip.FullName)
    $files = @{}
    $size = 0L
    try {
        $prefix = $zip.BaseName + '/'
        foreach ($entry in $archive.Entries) {
            if (-not $entry.FullName.StartsWith($prefix, [StringComparison]::Ordinal)) { throw "Wrong package root in $zip" }
            $rel = $entry.FullName.Substring($prefix.Length)
            if ($rel -match '(^|/)(\.{1,2}|)($|/)|[\\:\x00-\x1f]|[ .](/|$)' -or $files.ContainsKey($rel)) { throw "Invalid package path $rel" }
            $size += $entry.Length
            if ($size -gt 256MB -or $files.Count -gt 4096) { throw 'Package exceeds expected limits.' }
            $stream = $entry.Open()
            try { $files[$rel] = (Get-FileHash -Algorithm SHA256 -InputStream $stream).Hash }
            finally { $stream.Dispose() }
        }
        if (!$files.ContainsKey('bloodedit.exe') -or !$files.ContainsKey('assets/codicon.ttf')) { throw 'Incomplete package.' }
    } finally { $archive.Dispose() }
    @{ version=$version; digest=$digest; files=$files; name=$zip.BaseName; path=$zip.FullName; size=$size }
}
function Test-BloodeditTree([string] $Path, [System.Collections.IDictionary] $Files, [switch] $Installed) {
    Assert-BloodeditLocation $Path
    $count = 0
    foreach ($item in Get-ChildItem -LiteralPath $Path -Force -Recurse) {
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected link at $item" }
        $relative = [IO.Path]::GetRelativePath($Path, $item.FullName).Replace('\','/')
        if ($item.PSIsContainer) {
            if (!($Files.Keys | Where-Object { $_.StartsWith("$relative/") } | Select-Object -First 1)) { throw "Unmanaged directory $item" }
            continue
        }
        if ($Installed -and $relative -eq '.bloodedit-install.json') { continue }
        if (!$Files.Contains($relative) -or (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash -ne $Files[$relative]) {
            throw "Leaving the installation unchanged. Move or back up this new or edited file first — $item"
        }
        $count++
    }
    if ($count -ne $Files.Count) { throw "Incomplete installation at $Path" }
}

Assert-BloodeditLocation $root
Assert-BloodeditLocation $menu
if (Test-Path -LiteralPath $shortcut) {
    Assert-BloodeditLocation $shortcut
    if ($shell.CreateShortcut($shortcut).TargetPath -ne $exe) { throw "A different shortcut uses $shortcut" }
}
if (!$IsolatedRoot -and (Test-Path -LiteralPath $registry)) {
    if ((Get-ItemProperty -LiteralPath $registry).InstallLocation -ne $dest) { throw 'Another install owns the Bloodedit uninstall entry.' }
}
$prior = $null
$hasManifest = Test-Path -LiteralPath $manifest
if (Test-Path -LiteralPath $dest) {
    Assert-BloodeditLocation $dest
    if ($hasManifest) {
        Assert-BloodeditLocation $manifest
        $prior = Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json -AsHashtable
        if (!$prior.files.Contains('bloodedit.exe')) { throw 'Missing installation manifest data.' }
    } elseif ($PreviousPackage) { $prior = Read-BloodeditArchive $PreviousPackage }
    else { throw 'Existing portable installation. Supply its original zip with -PreviousPackage to verify it.' }
    Test-BloodeditTree $dest $prior.files -Installed:$hasManifest
} elseif ($Uninstall) { throw 'Bloodedit is not installed here.' }

$staging = Join-Path $root ('Bloodedit-stage-' + [guid]::NewGuid().ToString('N'))
$backup = Join-Path $staging 'previous'
$null = [IO.Directory]::CreateDirectory($staging)
$oldMoved = $false
$newMoved = $false
$completed = $false
try {
    if (!$Uninstall) {
        if (!$Package) {
            $packages = @(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot '..\out') -File -Filter 'Bloodedit-*-windows-x64.zip')
            if ($packages.Count -ne 1) { throw 'Build one package first, or specify -Package.' }
            $Package = $packages[0].FullName
        }
        $release = Read-BloodeditArchive $Package
        [IO.Compression.ZipFile]::ExtractToDirectory($release.path, $staging)
        $next = Join-Path $staging $release.name
        Test-BloodeditTree $next $release.files
        if (!$release.files.ContainsKey('install.ps1')) { throw 'The package must include the uninstall script.' }
        $receipt = @{ version=$release.version; digest=$release.digest; files=$release.files }
        $receipt | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $next '.bloodedit-install.json') -Encoding utf8NoBOM
    }
    if ($prior) {
        if (Get-Process -Name bloodedit -ErrorAction SilentlyContinue | Where-Object Path -EQ $exe) {
            throw 'The running editor has been left open. Close it before replacing this installation.'
        }
        if ((Resolve-Path -LiteralPath $dest).Path -ne $dest -or [IO.Path]::GetDirectoryName($dest) -ne $root) { throw 'Unexpected installation path.' }
        # Windows locks the process working directory. Settings or a shell
        # can start the uninstaller from the installation itself.
        $cwd = [IO.Path]::TrimEndingDirectorySeparator([Environment]::CurrentDirectory)
        if ($cwd -eq $dest -or $cwd.StartsWith("$dest\", [StringComparison]::OrdinalIgnoreCase)) {
            [Environment]::CurrentDirectory = $root
        }
        [IO.Directory]::Move($dest, $backup)
        $oldMoved = $true
        Test-BloodeditTree $backup $prior.files -Installed:$hasManifest
    }
    if ($Uninstall) {
        if (Test-Path -LiteralPath $shortcut) { Remove-Item -LiteralPath $shortcut }
        if (!$IsolatedRoot -and (Test-Path -LiteralPath $registry)) { Remove-Item -LiteralPath $registry }
        Write-Output 'Removed Bloodedit. Your profile and language servers are preserved.'
    } else {
        [IO.Directory]::Move($next, $dest)
        $newMoved = $true
        $link = $shell.CreateShortcut($shortcut)
        $link.TargetPath = $exe
        $link.WorkingDirectory = $HOME
        $link.IconLocation = "$exe,0"
        $link.Description = 'Bloodedit - native code editor'
        $link.Save()
        if ($shell.CreateShortcut($shortcut).TargetPath -ne $exe) { throw 'Start menu registration failed.' }
        if (!$IsolatedRoot) {
            $pwsh = (Get-Command pwsh.exe -CommandType Application | Select-Object -First 1).Source
            $values = @{
                DisplayName='Bloodedit'; DisplayVersion=$release.version; DisplayIcon="$exe,0"
                InstallLocation=$dest; UninstallString=('"{0}" -NoLogo -NoProfile -File "{1}" -Uninstall' -f $pwsh,(Join-Path $dest 'install.ps1'))
            }
            if (!(Test-Path -LiteralPath $registry)) { $null = New-Item -Path $registry }
            foreach ($key in $values.Keys) { Set-ItemProperty -LiteralPath $registry -Name $key -Value $values[$key] -Type String }
            Set-ItemProperty -LiteralPath $registry -Name EstimatedSize -Type DWord -Value ([math]::Ceiling($release.size / 1KB))
            foreach ($key in 'NoModify','NoRepair') { Set-ItemProperty -LiteralPath $registry -Name $key -Type DWord -Value 1 }
        }
        Write-Output "Installed Bloodedit $($release.version) at $exe"
        Write-Output "Start menu shortcut $shortcut"
    }
    $completed = $true
} finally {
    if (!$completed) {
        if ($newMoved -and (Resolve-Path -LiteralPath $dest).Path -eq $dest) { [IO.Directory]::Move($dest, $next) }
        if ($oldMoved -and (Resolve-Path -LiteralPath $backup).Path -eq $backup) { [IO.Directory]::Move($backup, $dest) }
    }
    $resolved = (Resolve-Path -LiteralPath $staging).Path
    if ([IO.Path]::GetDirectoryName($resolved) -eq $root -and [IO.Path]::GetFileName($resolved) -match '^Bloodedit-stage-[0-9a-f]{32}$') {
        Assert-BloodeditLocation $resolved
        if (Test-Path -LiteralPath $backup) { Test-BloodeditTree $backup $prior.files -Installed:$hasManifest }
        Remove-Item -Recurse -Force -LiteralPath $resolved
    }
}
