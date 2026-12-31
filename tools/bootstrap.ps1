# Windows x64 toolchain for Bloodedit. Leave PATH and the system installation alone.
[CmdletBinding()]
param([switch]$UseSystemLlvm, [switch]$SkipFetch)

$ErrorActionPreference = 'Stop'
if (-not $IsWindows -or [Runtime.InteropServices.RuntimeInformation]::OSArchitecture -ne 'X64') {
    throw 'This bootstrap is for Windows x64 and PowerShell 7.'
}
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$cache = Join-Path $root '.ref'
[void][IO.Directory]::CreateDirectory($cache)
foreach ($cmd in 'git.exe','node.exe','curl.exe','tar.exe') {
    if (-not (Get-Command $cmd -CommandType Application -ErrorAction SilentlyContinue)) {
        throw "Missing $cmd on PATH."
    }
}
function Get-BloodeditArchive([string]$Url, [string]$File, [string]$Hash) {
    if (-not (Test-Path -LiteralPath $File -PathType Leaf)) {
        $partial = "$File.download"
        Write-Host "Downloading $Url"
        curl.exe --fail --location --retry 3 --show-error --progress-bar --output $partial $Url
        if ($LASTEXITCODE -ne 0) { throw "Download failed for $Url" }
        if ((Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash -ne $Hash) {
            throw "Unexpected SHA-256 for $partial. The archive has not been extracted."
        }
        [IO.File]::Move($partial, $File)
    } elseif ((Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash -ne $Hash) {
        throw "Unexpected SHA-256 for $File. Check your cached archive."
    }
}

$sdk = Join-Path $cache 'sdk'
$compiler = Join-Path $sdk 'bin\blood.exe'
if (-not (Test-Path -LiteralPath $compiler -PathType Leaf)) {
    $archive = Join-Path $cache 'blood.zip'
    Get-BloodeditArchive 'https://github.com/anomalyco/blood/releases/download/v0.0.26/blood-0.0.26-windows-x86_64.zip' $archive '99ce754484151e748bb0a02d67c5e2889c25ba56f1b1a805a28bc4d96d3f3cbb'
    [void][IO.Directory]::CreateDirectory($sdk)
    tar.exe -xf $archive -C $sdk
    if ($LASTEXITCODE -ne 0) { throw 'Could not extract the Blood toolchain.' }
}
$llvm = Join-Path $cache 'llvm'
if ($UseSystemLlvm) {
    foreach ($cmd in 'clang.exe','lld-link.exe') {
        if (-not (Get-Command $cmd -CommandType Application -ErrorAction SilentlyContinue)) { throw "Missing $cmd on PATH." }
    }
} elseif (-not (Test-Path -LiteralPath (Join-Path $llvm 'bin\clang.exe'))) {
    $archive = Join-Path $cache 'llvm.tar.xz'
    Get-BloodeditArchive 'https://github.com/llvm/llvm-project/releases/download/llvmorg-21.1.8/clang+llvm-21.1.8-x86_64-pc-windows-msvc.tar.xz' $archive '749d22f565fcd5718dbed06512572d0e5353b502c03fe1f7f17ee8b8aca21a47'
    [void][IO.Directory]::CreateDirectory($llvm)
    $patterns = @('*/bin/clang.exe','*/bin/clang-cl.exe','*/bin/lld-link.exe','*/bin/lld.exe',
        '*/bin/llvm-ar.exe','*/bin/llvm-objdump.exe','*/bin/llvm-rc.exe','*/bin/llvm-lib.exe',
        '*/bin/LLVM-C.dll','*/bin/libclang.dll','*/lib/clang/*')
    $include = foreach ($pattern in $patterns) { '--include'; $pattern }
    tar.exe -xf $archive -C $llvm --strip-components=1 @include
    if ($LASTEXITCODE -ne 0) { throw 'Could not extract the LLVM toolchain.' }
}
$version = & $compiler --version
if ($LASTEXITCODE -ne 0 -or $version -notmatch 'blood 0\.0\.26\b') { throw 'Expected Blood 0.0.26 in .ref\sdk.' }
Write-Host $version
if (-not $SkipFetch) {
    Push-Location -LiteralPath $root
    try {
        node tools/windows.mjs pkg fetch
        if ($LASTEXITCODE -ne 0) { throw 'Fetching locked dependencies failed.' }
    } finally { Pop-Location }
}
Write-Host 'Build with node tools/windows.mjs'
