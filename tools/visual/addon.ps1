# Disposable mixed data and code extension for the real Win32 drop test.
param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference = 'Stop'
$parts = [ordered]@{
    'package.json' = @'
{
  "name": "slate", "publisher": "samples", "displayName": "Slate",
  "description": "A dark color theme and snippets for TypeScript.",
  "version": "1.2.0", "engines": { "vscode": "^1.100.0" },
  "main": "./never-load.js", "activationEvents": ["*"],
  "contributes": {
    "themes": [{ "label": "Slate", "uiTheme": "vs-dark", "path": "./themes/slate.json" }],
    "snippets": [{ "language": "typescript", "path": "./snippets.json" }]
  }
}
'@
    'themes/slate.json' = '{"include":"../base.json","colors":{"editor.background":"#20252f"}}'
    'base.json' = '{"colors":{"editor.foreground":"#edf5ff"}}'
    'snippets.json' = '{"Log selection":{"prefix":"logsel","body":"console.log($TM_SELECTED_TEXT);"}}'
    'never-load.js' = 'throw Error("extension code is not part of this test");'
}
$zip = [IO.Compression.ZipFile]::Open($Destination,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($name in $parts.Keys) {
        $entry = $zip.CreateEntry('extension/' + $name)
        $stream = $entry.Open()
        try {
            $bytes = [Text.Encoding]::UTF8.GetBytes($parts[$name])
            $stream.Write($bytes,0,$bytes.Length)
        } finally { $stream.Dispose() }
    }
} finally { $zip.Dispose() }
