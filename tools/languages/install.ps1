# Install language servers outside the app directory. No project package.json
# files, PATH entries or workspace trust settings are changed.
[CmdletBinding()]
param(
    [string] $ProfileRoot = $(if ($env:BLOODEDIT_HOME) { $env:BLOODEDIT_HOME } else { Join-Path $HOME '.bloodedit' }),
    [string] $ServerRoot = (Join-Path $env:LOCALAPPDATA 'Bloodedit\language-servers'),
    [string] $BloodSdk = (Join-Path $PSScriptRoot '..\..\.ref\sdk'),
    [string] $RustAnalyzer,
    [switch] $SkipRust
)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Run this helper in PowerShell 7 on Windows.' }
$node = node -p 'process.execPath'
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $node -PathType Leaf)) { throw 'Node.js is required.' }
$rust = $null
if (!$SkipRust) {
    if (!$RustAnalyzer) { $RustAnalyzer = rustup which rust-analyzer }
    if (!$RustAnalyzer -or !(Test-Path -LiteralPath $RustAnalyzer -PathType Leaf)) {
        throw 'Install rust-analyzer and rust-src with rustup or use -SkipRust.'
    }
    $rust = (Resolve-Path -LiteralPath $RustAnalyzer).Path
}
$BloodSdk = (Resolve-Path -LiteralPath $BloodSdk).Path
$program = Join-Path $BloodSdk 'bin\blood.exe'
if (!(Test-Path -LiteralPath $program)) { throw 'Run tools/bootstrap.ps1 or pass -BloodSdk.' }
$hash = (Get-FileHash -LiteralPath $program -Algorithm SHA256).Hash.Substring(0,16).ToLowerInvariant()
$blood = Join-Path $ServerRoot "blood-$hash"
$lock = Join-Path $PSScriptRoot 'package-lock.json'
$modules = Join-Path $ServerRoot ('node-' + (Get-FileHash -LiteralPath $lock).Hash.Substring(0,16).ToLowerInvariant())
foreach ($folder in $ProfileRoot,$ServerRoot) {
    $null = [IO.Directory]::CreateDirectory($folder)
    if ((Get-Item -LiteralPath $folder).LinkType) { throw "Unexpected directory link at $folder" }
}
$config = Join-Path $ProfileRoot 'language-servers.json'
$servers = [ordered]@{}
$original = $null
if (Test-Path -LiteralPath $config) {
    if ((Get-Item -LiteralPath $config).LinkType) { throw 'The server configuration is linked.' }
    $original = [IO.File]::ReadAllText($config)
    $servers = ConvertFrom-Json -AsHashtable -InputObject $original
    if ($servers -isnot [Collections.IDictionary]) { throw "Expected a JSON object at $config" }
}
if (!(Test-Path -LiteralPath $blood)) {
    $temp = Join-Path $ServerRoot ('blood-stage-' + [guid]::NewGuid().ToString('N'))
    Copy-Item -LiteralPath $BloodSdk -Destination $temp -Recurse
    [IO.Directory]::Move($temp,$blood)
}
if (!(Test-Path -LiteralPath $modules)) {
    $temp = Join-Path $ServerRoot ('node-stage-' + [guid]::NewGuid().ToString('N'))
    $null = [IO.Directory]::CreateDirectory($temp)
    foreach ($name in 'package.json','package-lock.json') { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $temp }
    npm ci --prefix $temp --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Language package installation failed.' }
    [IO.Directory]::Move($temp,$modules)
}
$bloodExe = Join-Path $blood 'bin\blood.exe'
$ts = Join-Path $modules 'node_modules\typescript-language-server\lib\cli.mjs'
$tsserver = Join-Path $modules 'node_modules\typescript\lib\tsserver.js'
$py = Join-Path $modules 'node_modules\pyright\langserver.index.js'
foreach ($file in $bloodExe,$ts,$tsserver,$py) {
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing $file" }
}
$typescript = [ordered]@{
    command = $node
    args = @($ts,'--stdio')
    initializationOptions = @{ tsserver = @{ path=$tsserver; useSyntaxServer='never' } }
}
$defaults = [ordered]@{
    blood = @{ command=$bloodExe; args=@('lsp','--stdio') }
    typescript = $typescript
    javascript = $typescript
    typescriptreact = $typescript
    javascriptreact = $typescript
    python = @{ command=$node; args=@($py,'--stdio') }
}
if ($rust) {
    $defaults.rust = @{
        command=$rust
        args=@()
        initializationOptions=@{
            cargo=@{buildScripts=@{enable=$false}}
            procMacro=@{enable=$false}
            checkOnSave=$false
        }
    }
}
$added = 0
foreach ($id in $defaults.Keys) {
    if ($servers.Contains($id)) { Write-Output "Preserved $id"; continue }
    $servers[$id] = $defaults[$id]
    $added += 1
}
if ($added) {
    $temp = "$config." + [guid]::NewGuid().ToString('N')
    [IO.File]::WriteAllText($temp, ($servers | ConvertTo-Json -Depth 40) + [Environment]::NewLine)
    if ($null -ne $original -and $original -cne [IO.File]::ReadAllText($config)) { throw 'Configuration changed while installing.' }
    [IO.File]::Move($temp,$config,($null -ne $original))
}
Write-Output "Configured $config"
