# Optional reference captures on Windows. The reference app has a new user data
# folder, shared state and a copy of the fixture on a non-interactive Win32 desktop.
# Portable mode also keeps these test files out of the Windows recent-documents list.
[CmdletBinding()]
param([string] $Executable, [switch] $Source, [switch] $Navigation, [switch] $Contributions, [switch] $Media, [switch] $Inline, [switch] $Languages, [switch] $Editors, [switch] $Debugger, [switch] $Editing, [switch] $Hints, [switch] $Timeline, [switch] $Shortcuts, [switch] $Merge, [switch] $Resources, [switch] $Lenses, [switch] $Folding, [switch] $Diagnostics, [switch] $Reading)

$ErrorActionPreference = 'Stop'
if ([int]$Source.IsPresent + [int]$Navigation.IsPresent + [int]$Contributions.IsPresent + [int]$Media.IsPresent + [int]$Inline.IsPresent + [int]$Languages.IsPresent + [int]$Editors.IsPresent + [int]$Debugger.IsPresent + [int]$Editing.IsPresent + [int]$Hints.IsPresent + [int]$Timeline.IsPresent + [int]$Shortcuts.IsPresent + [int]$Merge.IsPresent + [int]$Resources.IsPresent + [int]$Lenses.IsPresent + [int]$Folding.IsPresent + [int]$Diagnostics.IsPresent + [int]$Reading.IsPresent -gt 1) { throw 'Run each reference set in a separate desktop.' }
if (!$IsWindows) { throw 'Use PowerShell 7 on Windows.' }
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$base = Join-Path $root '.ref'
if (!$Executable) {
    $app = Join-Path $base 'desktop'
    $Executable = Join-Path $app 'Code - Insiders.exe'
    if (!(Test-Path -LiteralPath $Executable)) {
        $zip = Join-Path $base 'desktop.zip'
        New-Item -ItemType Directory -Force $app | Out-Null
        $build = 'c8a9e84ff2ee7145a054e64601e1e08d43ac3951'
        if (!(Test-Path -LiteralPath $zip)) {
            curl.exe --fail --silent --show-error --location --retry 3 --output $zip "https://update.code.visualstudio.com/commit:$build/win32-x64-archive/insider"
            if ($LASTEXITCODE) { throw 'VS Code download failed' }
        }
        if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne '20619b3bdfa42b55140697b669b7a156edb443e34ce06775e691790e94c027a2') {
            throw 'Unexpected VS Code archive digest'
        }
        [System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $app)
    }
}
$exe = (Resolve-Path -LiteralPath $Executable).Path
if (Test-Path -LiteralPath (Join-Path (Split-Path $exe) 'data')) {
    throw 'Select a copy of Code without portable user data next to the executable.'
}
$runId = 'BloodeditReference' + [guid]::NewGuid().ToString('N')
$run = Join-Path $base $runId
$config = Join-Path $run 'user-data'
$settings = Join-Path $config 'User'
New-Item -ItemType Directory -Force $settings | Out-Null
$notes = Join-Path $run 'notes'
if ($Source -or $Merge) {
    $example = if ($Merge) { 'merge' } else { 'source' }
    node (Join-Path $PSScriptRoot 'repository.mjs') $run $example
    if ($LASTEXITCODE -ne 0) { throw 'Unable to prepare Git example.' }
} else {
    Copy-Item -Recurse -LiteralPath (Join-Path $PSScriptRoot 'notes') -Destination $notes
}
Copy-Item -Recurse -LiteralPath (Join-Path $PSScriptRoot 'before') -Destination (Join-Path $run 'before')
if ($Resources) {
    node (Join-Path $PSScriptRoot 'resources.mjs') $notes
    if ($LASTEXITCODE -ne 0) { throw 'Cannot prepare language settings fixture.' }
}
$preferences = @{
    'workbench.colorTheme' = 'Dark 2026'
    'workbench.startupEditor' = 'none'
    'workbench.tips.enabled' = $false
    'workbench.secondarySideBar.defaultVisibility' = 'hidden'
    'workbench.enableExperiments' = $false
    'workbench.welcomePage.walkthroughs.openOnInstall' = $false
    'workbench.editor.enablePreview' = $false
    'telemetry.telemetryLevel' = 'off'
    'extensions.autoUpdate' = $false
    'extensions.autoCheckUpdates' = $false
    'extensions.ignoreRecommendations' = $true
    'update.mode' = 'none'
    'chat.disableAIFeatures' = $true
    'git.autoRepositoryDetection' = ($Source -or $Merge)
    'git.autofetch' = $false
    'git.showActionButton' = $true
    'git.openRepositoryInParentFolders' = 'never'
    'window.commandCenter' = $true
    'window.zoomLevel' = 0
    'terminal.integrated.profiles.windows' = @{
        'Command Prompt' = @{ path = "$env:SystemRoot\System32\cmd.exe"; args = @('/D','/Q') }
    }
    'terminal.integrated.defaultProfile.windows' = 'Command Prompt'
    'security.workspace.trust.enabled' = $false
}
if ($Editing) { $preferences['window.dialogStyle'] = 'custom' }
if ($Timeline) {
    $preferences['workbench.localHistory.enabled'] = $true
    $preferences['workbench.localHistory.mergeWindow'] = 0
    $preferences['window.dialogStyle'] = 'custom'
}
if ($Diagnostics) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'diagnostics/outline.ts') -Destination (Join-Path $notes 'src/outline.ts')
}
if ($Folding) { $preferences['editor.showFoldingControls'] = 'always' }
if ($Lenses) {
    $preferences['js/ts.referencesCodeLens.enabled'] = $true
    $preferences['js/ts.referencesCodeLens.showOnAllFunctions'] = $true
    $preferences['js/ts.implementationsCodeLens.enabled'] = $true
}
if ($Hints) {
    $preferences['js/ts.inlayHints.parameterNames.enabled'] = 'all'
    $preferences['js/ts.inlayHints.parameterTypes.enabled'] = $true
    $preferences['js/ts.inlayHints.variableTypes.enabled'] = $true
    $preferences['js/ts.inlayHints.functionLikeReturnTypes.enabled'] = $true
    $preferences['js/ts.inlayHints.variableTypes.suppressWhenTypeMatchesName'] = $false
}
$preferences | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $settings 'settings.json') -Encoding utf8NoBOM

Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.ComponentModel;
using System.Runtime.InteropServices;
public class ReferenceWindow : IDisposable {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct Startup {
        public int size;
        public string reserved, desktop, title;
        public int x, y, width, height, cols, rows, fill, flags;
        public short show, reserved2;
        public IntPtr reserved3, input, output, error;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct Child { public IntPtr process, thread; public uint pid, tid; }
    [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern IntPtr CreateDesktop(string name, IntPtr device, IntPtr mode, uint flags, uint access, IntPtr sa);
    [DllImport("user32.dll")] static extern bool CloseDesktop(IntPtr desktop);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern bool CreateProcess(string app, StringBuilder args, IntPtr pa, IntPtr ta, bool inherit, uint flags,
        IntPtr env, string cwd, ref Startup si, out Child child);
    [DllImport("kernel32.dll", SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr sa, string name);
    [DllImport("kernel32.dll", SetLastError=true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    [DllImport("kernel32.dll")] static extern bool TerminateJobObject(IntPtr job, uint code);
    [DllImport("kernel32.dll")] static extern bool TerminateProcess(IntPtr process, uint code);
    [DllImport("kernel32.dll")] static extern uint ResumeThread(IntPtr thread);
    [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr handle, uint timeout);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    IntPtr desktop, job;
    Child child;
    public void Start(string id, string app, string args, string cwd) {
        desktop = CreateDesktop(id,IntPtr.Zero,IntPtr.Zero,0,0x1ff,IntPtr.Zero);
        if(desktop == IntPtr.Zero) throw new Win32Exception();
        job = CreateJobObject(IntPtr.Zero, null);
        if(job == IntPtr.Zero) throw new Win32Exception();
        var si = new Startup {size = Marshal.SizeOf<Startup>(), desktop = id};
        var cmd = new StringBuilder("\""+app+"\" "+args);
        if(!CreateProcess(app,cmd,IntPtr.Zero,IntPtr.Zero,false,4,IntPtr.Zero,cwd,ref si,out child)) throw new Win32Exception();
        if(!AssignProcessToJobObject(job,child.process)) {
            var error = new Win32Exception();
            TerminateProcess(child.process,1);
            throw error;
        }
        ResumeThread(child.thread);
    }
    public void Dispose() {
        if(job != IntPtr.Zero) { TerminateJobObject(job,0); CloseHandle(job); }
        if(child.thread != IntPtr.Zero) CloseHandle(child.thread);
        if(child.process != IntPtr.Zero) { WaitForSingleObject(child.process,3000); CloseHandle(child.process); }
        if(desktop != IntPtr.Zero) CloseDesktop(desktop);
    }
}
'@
if ($Inline) {
    $extensions = New-Item -ItemType Directory -Force -Path (Join-Path $run 'extensions')
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'inline') -Destination (Join-Path $extensions.FullName 'bloodedit-test.local-line-1.0.0') -Recurse
}
if ($Debugger) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'debug\totals.js') -Destination (Join-Path $notes 'src\totals.js')
    $launch = New-Item -ItemType Directory -Force -Path (Join-Path $notes '.vscode')
    $runtime = (node -p "process.execPath")
    @{
        version = '0.2.0'
        configurations = @(@{
            name = 'Debug Current File'
            type = 'node'
            request = 'launch'
            program = (Join-Path $notes 'src\totals.js')
            runtimeExecutable = $runtime
            console = 'internalConsole'
            skipFiles = @('<node_internals>/**')
        })
    } | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $launch.FullName 'launch.json') -Encoding utf8NoBOM
}
$window = [ReferenceWindow]::new()
$flags = @(
    '--user-data-dir', $config, '--shared-data-dir', (Join-Path $run 'shared-data'), '--extensions-dir', (Join-Path $run 'extensions'),
    '--new-window', '--disable-telemetry', '--disable-crash-reporter', '--disable-updates',
    '--skip-welcome', '--skip-release-notes', '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding', '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0', '--force-device-scale-factor=1',
    '--disable-gpu', $notes, (Join-Path $notes 'src\outline.ts')
)
try {
    $oldPortable = $env:VSCODE_PORTABLE
    $oldData = $env:VSCODE_APPDATA
    try {
        $env:VSCODE_PORTABLE = $run
        $env:VSCODE_APPDATA = $null
        $window.Start($runId, $exe, ('"' + ($flags -join '" "') + '"'), $run)
    } finally {
        $env:VSCODE_PORTABLE = $oldPortable
        $env:VSCODE_APPDATA = $oldData
    }
    $capture = if ($Navigation) { 'navigation' } elseif ($Contributions) { 'contributions' } elseif ($Media) { 'media' } elseif ($Inline) { 'inline' } elseif ($Languages) { 'languages' } elseif ($Editors) { 'editors' } elseif ($Debugger) { 'debugger' } elseif ($Editing) { 'editing' } elseif ($Hints) { 'hints' } elseif ($Timeline) { 'timeline' } elseif ($Shortcuts) { 'shortcuts' } elseif ($Merge) { 'merge' } elseif ($Resources) { 'resources' } elseif ($Lenses) { 'lenses' } elseif ($Folding) { 'folding' } elseif ($Diagnostics) { 'diagnostics' } elseif ($Reading) { 'reading' } else { 'workbench' }
    node (Join-Path $PSScriptRoot 'reference-windows.mjs') $run $capture
    if ($LASTEXITCODE -ne 0) { throw "Desktop reference failed. See logs under $config." }
} finally {
    $window.Dispose()
}
if ($run.StartsWith($base + '\', [StringComparison]::OrdinalIgnoreCase) -and (Split-Path $run -Leaf) -eq $runId) {
    Remove-Item -LiteralPath $run -Recurse -Force
}
