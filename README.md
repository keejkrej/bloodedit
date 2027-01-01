# Bloodedit

A native [Blood](https://github.com/anomalyco/blood) editor and workbench based on [Code OSS](https://github.com/microsoft/vscode). The editor model, window, layout, controls, command dispatch, terminal and protocol clients run in the native executable. Windows x64 is the tested target.

This is an early port. It focuses on matching VS Code’s Windows layout, editing behavior and keyboard workflow. It has a working editor with native TextMate highlighting, code folding, multi-root workspaces, search and replace, a Git graph and diff editor, Markdown and image previews, integrated terminals, tasks, Node.js and Python debugging, and language server support. The [compatibility guide](docs/COMPATIBILITY.md) describes the boundaries, including which extension contributions work and the [known gaps](docs/COMPATIBILITY.md#known-gaps).

## Install on Windows

Use PowerShell 7 from the source checkout. The installer checks the package against its adjacent `.sha256` file, adds **Bloodedit** to Start and registers it in **Settings → Apps → Installed apps** for this Windows account. Close existing editor windows before updating. Uninstall keeps your profile, backups and separately installed language tools.

```powershell
pwsh -NoProfile -File tools/package.ps1
pwsh -NoProfile -File tools/install.ps1
```

With a release ZIP and its checksum, extract `install.ps1` and run `pwsh -NoProfile -File .\install.ps1 -Package <path-to-zip>`. Use a package and checksum from a trusted source. The build is unsigned.

## Read code

Open a folder with Ctrl+K then Ctrl+O. Read unfamiliar projects in Restricted Mode. When you trust the folder, opening a supported file starts the configured language server. Use Ctrl+P to open a file, F12 to jump to a definition and Alt+Left to return. Hold Ctrl over a name to see its definition, and press Shift+Alt+F12 to list every reference. F12 also works inside library files such as `lib.d.ts`, Python type stubs and the Rust standard library. The brackets icon in the status bar opens the language server menu.

To set up Blood, TypeScript, JavaScript, Python and Rust from source, run `tools/bootstrap.ps1` once and make sure Node.js, npm and rustup are available. Then run the commands below. Use `-SkipRust` if you do not have a Rust toolchain.

```powershell
rustup component add rust-analyzer rust-src
pwsh -NoProfile -File tools/languages/install.ps1
```

Language servers read their options from `settings.json`, and Bloodedit finds a `.venv` or `venv` folder for Python. See [language tools](docs/COMPATIBILITY.md#language-tools) for providers, trust settings and what works without a server. See [reading aids](docs/COMPATIBILITY.md#reading-aids) for highlights, links and bracket lines.

## Run the portable build

Extract the entire ZIP, keep `assets` next to `bloodedit.exe`, then launch it or open a project from PowerShell. These examples use the small TypeScript project included in the ZIP.

```powershell
.\bloodedit.exe examples\notes examples\notes\src\outline.ts
.\bloodedit.exe --theme "Light 2026" -g examples\notes\src\outline.ts:10:13
.\bloodedit.exe --diff examples\notes\src\types.ts examples\notes\src\outline.ts
```

To try the built-in Node.js debugger, open `examples\notes\src\totals.js` and press F9 on line 5. Press F5 and review the command. At the breakpoint, expand `values` and enter `sum * factor` in the Debug Console (Ctrl+Shift+Y). The result is `42`. Press F5 to finish.

You can also pass a `.code-workspace` file or several folders, drop files onto the window, or use **File → Open Folder**. Use `--no-profile` for a session without persisted settings or recovery. Use `--help` for the full command line.

## Build from source

On Windows x64, install PowerShell 7, Git, Node.js (tested with 24), Visual Studio C++ Build Tools and a Windows SDK. The bootstrap downloads the pinned Blood toolchain and portable LLVM to `.ref`, verifies their SHA-256 hashes and fetches the locked packages. Use `-UseSystemLlvm` if Clang and LLD are already on your PATH.

```powershell
pwsh -NoProfile -File tools/bootstrap.ps1
node tools/windows.mjs
.\out\bloodedit.exe tools\visual\notes tools\visual\notes\src\outline.ts
```

The build uses Blood 0.0.26. The executable runs without Node, npm, Electron, a browser or a checkout of VS Code. Node is used for build tools and for running or debugging JavaScript. Other integrations use the programs you install, such as Git, a language server or a debug adapter.

## Try it

| To do this | Use |
| --- | --- |
| Find a command or change a shortcut | F1 or Ctrl+Shift+P, Ctrl+K then Ctrl+S |
| Jump to a file, line, file symbol or workspace symbol | Ctrl+P, Ctrl+G, Ctrl+Shift+O, Ctrl+T |
| Switch recent tabs or reopen a workspace | Ctrl+Tab, Ctrl+R |
| Open a tab by position or the last tab | Alt+1 through Alt+9, Alt+0 |
| Move between the editor, panel and side bar | F6, Shift+F6 |
| Find a file name or search a folder from the Explorer | Ctrl+Alt+F, Shift+Alt+F |
| Find or replace in the file | Ctrl+F, Ctrl+H, then F3 and Shift+F3 |
| Search or replace across files | Ctrl+Shift+F, Ctrl+Shift+H |
| Step through search results | F4, Shift+F4 |
| Open search results in an editor | **Open in editor** in the Search sidebar |
| Go to a UTF-16 offset | Ctrl+G, then type a second colon |
| Peek a definition or its references | Alt+F12, Shift+F12 |
| Open a definition to the side | Ctrl+K then F12, or Ctrl+Alt+click |
| List all references in the side bar | Shift+Alt+F12, then F4 and Shift+F4 |
| See what calls a function | Shift+Alt+H |
| Go back, forward or to the last edit | Alt+Left, Alt+Right, Ctrl+K then Ctrl+Q |
| Scroll without moving the cursor | Ctrl+Up, Ctrl+Down, Alt+PageUp, Alt+PageDown |
| Move between uses of a highlighted symbol in the file | F7, Shift+F7 |
| Show hover information | Ctrl+K then Ctrl+I |
| Step through problems here or across files | Alt+F8, F8 (hold Shift to reverse) |
| Request inline completion from earlier lines | **Trigger Inline Suggestion**, then Tab or Ctrl+Right |
| Select the next match or all matches | Ctrl+D, Ctrl+Shift+L |
| Undo a cursor move | Ctrl+U |
| Expand or shrink a selection | Shift+Alt+Right, Shift+Alt+Left |
| Toggle a line or block comment | Ctrl+/, Shift+Alt+A |
| Browse built-in extensions | Ctrl+Shift+X, then enter `@builtin` |
| Review a local VSIX package | Drag the file into the window or run **Extensions: Install from VSIX** |
| Preview Markdown here or to the side | Ctrl+Shift+V, Ctrl+K then V |
| Split the editor and switch groups | Ctrl+\, Ctrl+1, Ctrl+2 |
| Show the Explorer, Git changes or Problems | Ctrl+Shift+E, Ctrl+Shift+G, Ctrl+Shift+M |
| Inspect the next Git change | Alt+F3 |
| See who last changed a line | Move the cursor there and read the status bar |
| Name a local version or compare earlier saves | **Local History: Create Entry**, then **Timeline** in Explorer |
| Resolve Git conflicts | **Merge Changes** in Source Control, then **Resolve in Merge Editor** |
| Open a commit or change branches | **Graph** in Source Control, branch name in the status bar |
| Open a terminal or create another | Ctrl+backtick, Ctrl+Shift+backtick |
| Complete, rename or jump to a definition | Ctrl+Space, F2, F12 |
| Preview a local rename | F2, type the new name, Ctrl+Enter |
| Toggle a breakpoint and start debugging | F9, F5 |
| Change language mode or configure a file association | Ctrl+K then M |
| Filter language settings | Ctrl+, then enter `@lang:typescript` |
| Pick a color theme or open settings | Ctrl+K then Ctrl+T, Ctrl+, |

The default profile is `$HOME\.bloodedit`. Set `BLOODEDIT_HOME` to redirect it. Automatic local file history is opt-in. Recovery snapshots and local history can contain **unencrypted file contents and unsaved edits**. See [settings, recovery, launch profiles and limits](docs/COMPATIBILITY.md) before opening sensitive projects.

## Verify the port

```powershell
node tools/windows.mjs test editor
node tools/windows.mjs test desktop
pwsh -NoProfile -File tools/smoke.ps1
```

The [development guide](docs/DEVELOPMENT.md) includes tests against the original TypeScript editor, a Windows desktop comparison viewer, real language server and debugger tests, headless rendering, and packaging. See [third-party notices](NOTICE.md) for Code OSS, the fonts and the built-in contributions.
