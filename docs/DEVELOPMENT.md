# Building and checking Bloodedit

Commands assume PowerShell 7 from the source checkout. The reference environment is Windows 11 x64, Visual Studio C++ Build Tools, a Windows SDK, Node 24, Blood 0.0.26 and LLVM 21.1.8. The comparison tools use separate npm locks. No npm dependencies are needed for the app build.

## Build

```powershell
pwsh -NoProfile -File tools/bootstrap.ps1
node tools/windows.mjs --version
node tools/windows.mjs check desktop
node tools/windows.mjs build desktop --dev -o ..\bloodedit.exe
.\out\bloodedit.exe tools\visual\notes tools\visual\notes\src\outline.ts
```

The bootstrap requires `git.exe`, `node.exe`, `curl.exe` and `tar.exe` on PATH. It downloads the Windows x64 Blood release and a large LLVM archive, extracts the required compiler and linker files under `.ref`, then runs `blood pkg fetch`. Pass `-UseSystemLlvm` to use an existing LLVM instead of downloading it. The script does not change your machine’s PATH. The toolchain and build outputs are ignored by Git.

Blood 0.0.26 rejects the assembly in Clang’s Windows x86 headers when it checks C from external UI packages. The wrapper stages the pinned UI and VT packages as local members under `out/windows`. It copies packages from the Blood cache, rewrites only the staged manifests and lockfile, and skips dependency tests. The original source, SDK and package cache stay intact. For a non-default cache, set `BLOOD_PKG_CACHE` to the directory containing the package hash directories. The desktop compiler’s output path is relative to `out/windows`. The editor, TextMate library, Node inspector transport and comparison tools build from the project root.

Run `node tools/windows.mjs` with no arguments for the optimized `out/bloodedit.exe` and its `out/assets` directory. For a portable ZIP and SHA-256 file, run the following command.

```powershell
pwsh -NoProfile -File tools/package.ps1
pwsh -NoProfile -File tools/test-install.ps1
```

The packager builds the optimized binary, includes fonts, declarative extensions, documentation, notices and an example project, then extracts the archive into a fresh directory. It checks the version, renders the bundled example with a named theme and exercises a real application window. Use `-SkipBuild` to package the last build. Use `-SkipWindowTest` only on a host without a desktop session.

## Checks

```powershell
node tools/windows.mjs check desktop
node tools/windows.mjs lint
node tools/windows.mjs test editor
node tools/windows.mjs test textmate
node tools/windows.mjs test inspector
node tools/windows.mjs test desktop
pwsh -NoProfile -File tools/smoke.ps1
```

To capture the running program, pass `-Capture` to the smoke test. It sends shortcuts only to a child on a private Windows desktop and uses `PrintWindow` to save the editor, command palette, Find and workspace search in `out/window-*.png`. After running `node tools/visual/check.mjs` with the same executable, run `node tools/visual/window.mjs` to compare the live pixels with the corresponding headless views.

Put a test that uses helpers from a `*_tests.blood` file in another `*_tests.blood` file. App builds leave those files out, so a test in an ordinary source file cannot see the helpers.

The editor tests exercise the balanced piece tree, Unicode, multi-cursor editing, history, file formats, wrapping, folding, snippets, search and replacement. Desktop tests use native windows and filesystem APIs, temporary Git repositories, actual pseudoterminals and protocol fixtures. The smoke test uses a private Win32 desktop and an isolated profile. It drives the application through window messages, including Unicode input, file drops, closing a modified file, saving, crash recovery, named profiles, and launching another window for a profile without losing its workspace. It also checks Ctrl+A, Ctrl+S, multi-cursor editing via Ctrl+D, undo and redo, Quick Open, accepting Ctrl+Tab on modifier release and the Ctrl+K Ctrl+W chord. The temporary test window and its helper thread share keyboard state only on that private desktop.

To include live TypeScript, Node inspector and Python protocol tests, install the pinned development dependencies and point the test harness at the executables. The example uses `uv` to create a disposable Python environment. The Blood language server comes with the SDK. No user profile is required.

```powershell
npm ci --prefix tools/visual --ignore-scripts --no-audit --no-fund
uv venv --python 3.13 .ref/debugpy
uv pip install --python .ref/debugpy/Scripts/python.exe debugpy==1.8.20
$env:BLOODEDIT_TEST_PYTHON = (Resolve-Path .ref/debugpy/Scripts/python.exe).Path
$env:BLOODEDIT_TEST_TS = (Resolve-Path tools/visual/node_modules/typescript-language-server/lib/cli.mjs).Path
$env:BLOODEDIT_TEST_NODE = node -p "process.execPath"
# Optional. Run only with trusted language-server commands in that profile.
$env:BLOODEDIT_TEST_LSP_HOME = (Join-Path $HOME '.bloodedit')
node tools/windows.mjs test inspector
node tools/windows.mjs test desktop --slowest 4
```

For an optional latency check, first build the optimized executable with `node tools/windows.mjs`. Run `pwsh -NoProfile -File tools/smoke.ps1 -Measure`. It reports the time from a Win32 edit message to the dirty-title update in disposable files, including large and very long lines. This measures the window’s response, not GPU presentation. If the sibling Code OSS checkout exists, the test includes a private copy of `textModel.ts`.

The optional reading tests open disposable workspaces for Blood, TypeScript, JavaScript, Python and Rust. They exercise hover, definitions, references and symbols without modifying the source. Each language also gets a cross-file F12 test before the server handshake finishes, followed by Back and Forward. A mixed-language test switches between active clients, stops a provider and revokes trust. The commands below drive the installed Windows app. The first opens a mixed-language folder and follows F12 and Alt+Left through all five languages. The second captures the trust prompt, hover, workspace symbols, scoped highlights and cross-file navigation. Each disposable profile copies only `language-servers.json`.

```powershell
pwsh -NoProfile -File tools/smoke.ps1 -CheckProviders -LanguageProfile "$HOME\.bloodedit" -Executable "$env:LOCALAPPDATA\Programs\Bloodedit\bloodedit.exe"
pwsh -NoProfile -File tools/smoke.ps1 -CaptureReading -LanguageProfile "$HOME\.bloodedit" -Executable "$env:LOCALAPPDATA\Programs\Bloodedit\bloodedit.exe"
```

### Compare behavior with Code OSS

The reference source revision is [ad79150669ec7bdb26575cddb46783b9c3595d87](https://github.com/microsoft/vscode/commit/ad79150669ec7bdb26575cddb46783b9c3595d87). Supply a checkout as the first argument to the runner. The default is `$HOME/workspace/refs/vscode`. This checkout is read-only for the tests. The script bundles the actual TypeScript implementations with esbuild and compares their output with a separate native Blood driver.

```powershell
npm ci --prefix tools/parity --ignore-scripts --no-audit --no-fund
node tools/windows.mjs build tools/parity --dev -o out\parity.exe
node tools/parity/run.mjs "$HOME\workspace\refs\vscode"
```

The corpus includes randomly chunked Unicode documents, 5,760 edits, 2,424 indentation choices, 1,072 fold maps, 48,688 indentation guide checks, 841 case-preserving replacement examples, 810 block comment operations, 2,356 text drags, 2,328 merge resolutions, 263 cursor positions for word movement and 6,939 double-click drags. Folding and guide tests use the original indentation provider and guide model with mixed tabs, off-side languages, blank lines, marker pairs and caret positions. The merge cases run the conflict scanner and resolution edits from the Code OSS merge-conflict extension with a small document adapter. The word tests run the original `WordOperations` for Ctrl+Left, Ctrl+Right, word deletion and dragging after a double-click. The block comment comparison runs the original command and checks its post-edit selection, undo and redo. The runner checks the buffer text, UTF-16 file lengths, offsets, positions, and history, and reports the isolated single-CR discrepancy explicitly. A passing run covers only these inputs and behaviors.

### Compare grammar behavior

```powershell
npm ci --prefix tools/visual --ignore-scripts --no-audit --no-fund
node tools/windows.mjs build tools/scopes -o out\scopes.exe
node tools/visual/scopes.mjs "$HOME\workspace\refs\vscode"
```

This runs VS Code’s TextMate library with Oniguruma alongside the native Blood tokenizer. It compares all non-whitespace characters in 14 sample files, checks complete coverage of the input bytes and writes differences to `out/scopes.json`. The renderer uses its own Blood implementation. The JavaScript packages and WebAssembly module are test and asset-import dependencies only.

### Compare UI

```powershell
npm ci --prefix tools/visual --ignore-scripts --no-audit --no-fund
node tools/visual/check.mjs
node tools/visual/themes.mjs
```

The native renderer uses the same workbench state and paint path as the application. The visual tests use the project under `tools/visual/notes`, a temporary Git repository and recorded terminal input. They check dimensions, key color samples, visible content and theme output. Inspect `out/visual/gallery.html` for a searchable gallery, `out/visual/native-dark.png` for the basic workbench and `out/visual/themes/index.html` for the theme grid. For a single view, use the built-in renderer.

```powershell
.\out\bloodedit.exe tools\visual\notes tools\visual\notes\src\outline.ts --view replace --query import --headless-render out\replace.png --frames 3
```

Optional reference capture uses Microsoft’s Windows Insiders and web builds at [c8a9e84ff2ee7145a054e64601e1e08d43ac3951](https://github.com/microsoft/vscode/commit/c8a9e84ff2ee7145a054e64601e1e08d43ac3951). That build is distinct from the source used for the differential tests. The Windows script can download the pinned archive, or take an existing `-Executable`. It uses a temporary data directory, a copy of the example and a private desktop. The web tool uses a loopback test server and Edge. Set `BLOODEDIT_BROWSER` to another installed Playwright Chromium channel if needed. These tools run separately from Bloodedit.

```powershell
pwsh -NoProfile -File tools/visual/reference-windows.ps1
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Source
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Navigation
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Contributions
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Media
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Inline
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Languages
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Editors
node tools/visual/reference.mjs
node tools/visual/check.mjs
```

For optional live debugger comparisons, use the commands below. Each capture launches the sample in `tools/visual/debug/totals.js` in a temporary copy of the notes folder. The Bloodedit capture drives a separate Win32 desktop, confirms the launch using F5 and Enter, evaluates an expression, opens a variable, steps and continues. The visual check includes these seven live images only when requested. It rejects images older than the executable.

```powershell
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Debugger
pwsh -NoProfile -File tools/smoke.ps1 -CaptureDebug
pwsh -NoProfile -File tools/smoke.ps1 -CaptureVsix
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Editing
pwsh -NoProfile -File tools/smoke.ps1 -CaptureEditing
$env:BLOODEDIT_LIVE_DEBUG = '1'
$env:BLOODEDIT_LIVE_VSIX = '1'
$env:BLOODEDIT_LIVE_EDITING = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Hints
pwsh -NoProfile -File tools/smoke.ps1 -CaptureHints
$env:BLOODEDIT_LIVE_HINTS = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Timeline
pwsh -NoProfile -File tools/smoke.ps1 -CaptureTimeline
$env:BLOODEDIT_LIVE_HISTORY = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Shortcuts
pwsh -NoProfile -File tools/smoke.ps1 -CaptureShortcuts
$env:BLOODEDIT_LIVE_SHORTCUTS = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Merge
pwsh -NoProfile -File tools/smoke.ps1 -CaptureMerge
$env:BLOODEDIT_LIVE_MERGE = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Resources
pwsh -NoProfile -File tools/smoke.ps1 -CaptureResources
$env:BLOODEDIT_LIVE_RESOURCES = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Lenses
pwsh -NoProfile -File tools/smoke.ps1 -CaptureLenses
$env:BLOODEDIT_LIVE_LENSES = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Folding
pwsh -NoProfile -File tools/smoke.ps1 -CaptureFolding
$env:BLOODEDIT_LIVE_FOLDING = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Diagnostics
pwsh -NoProfile -File tools/smoke.ps1 -CaptureDiagnostics
$env:BLOODEDIT_LIVE_DIAGNOSTICS = '1'
pwsh -NoProfile -File tools/visual/reference-windows.ps1 -Reading
pwsh -NoProfile -File tools/smoke.ps1 -CaptureReading
$env:BLOODEDIT_LIVE_READING = '1'
node tools/visual/check.mjs
Remove-Item Env:BLOODEDIT_LIVE_READING, Env:BLOODEDIT_LIVE_DIAGNOSTICS, Env:BLOODEDIT_LIVE_FOLDING, Env:BLOODEDIT_LIVE_LENSES, Env:BLOODEDIT_LIVE_RESOURCES, Env:BLOODEDIT_LIVE_MERGE, Env:BLOODEDIT_LIVE_SHORTCUTS, Env:BLOODEDIT_LIVE_HISTORY, Env:BLOODEDIT_LIVE_DEBUG, Env:BLOODEDIT_LIVE_VSIX, Env:BLOODEDIT_LIVE_EDITING, Env:BLOODEDIT_LIVE_HINTS
```

`-Folding` and `-CaptureFolding` use the TypeScript sample with gutter controls always visible. They exercise nested folding, reopening a parent, folding all or a specific level, and creating a manual range. The native run needs the same TypeScript server as the CodeLens check.

`-Lenses` and `-CaptureLenses` check the TypeScript reference and implementation counts above the same declarations, including hover color and the inline locations list. The native run starts the test language server in a temporary profile.

`-Resources` captures VS Code language mode selection, file associations and language-specific settings. `-CaptureResources` drives Ctrl+K then M in a disposable Bloodedit profile. It updates the TypeScript font, changes a workspace file association and checks the contents of both settings files.

`-Merge` and `-CaptureMerge` create disposable repositories with two conflicting changes in one file. The native window test accepts both sides, undoes the second choice, resolves the next conflict and cancels completion. It checks that the original file is untouched before confirmation. After **Save and Stage**, it checks the saved text, index entries and working tree.

`-CaptureShortcuts` opens the keyboard shortcut editor, records a conflict, edits a condition and adds an alternate binding. It then uses the new shortcut in a TypeScript file, saves, undoes the edit and verifies both versions on disk.

`-CaptureHints` starts the pinned TypeScript language server with the sample’s inlay preferences, captures the actual window and checks typed labels and virtual spacing against Windows VS Code.

`-CaptureEditing` uses a disposable copy of the notes project. It checks text dragging, a four-file replacement, grouped undo and redo, then reads each file back after Save All.

`-CaptureVsix` drops an archive onto a real window, cancels, retries and confirms installation. It verifies the files in a disposable profile and captures the review and installed extension page.

The `-Editors` run covers the file tree, editor groups, Outline, sticky headers, pickers, Run and Debug and Monokai. The `-Languages` run opens 13 more source files and the token inspector. The visual check samples foreground colors inside the reference token rectangles. It tolerates differences in rasterization between Chromium and the Blood font renderer.

The `-Inline` run places a small test provider in the temporary VS Code extension directory. It proposes a previous line from the same document. The test captures the proposal, Ctrl+Right and Tab. The provider is only for the reference app and stays out of the Bloodedit distribution.

The `-Media` run opens local SVG and PNG samples and captures the image viewer, XML source, color picker and Markdown with inline images before and after scrolling.

The `-Contributions` run captures the Extensions sidebar, built-in theme and language lists and the Monokai and TypeScript extension pages. Use `node tools/contributions.mjs` with a local Code OSS checkout to rebuild the bundled assets.

The `-Navigation` run captures hover, completion lists, F2 and Refactor Preview, in-file Find and F4 result navigation with the built-in TypeScript service active.

The `-Source` run uses a separate, temporary Git repository with a linear commit history, a branch, a staged file, an unstaged edit and an untracked file. It captures the actual Source Control panes, graph, branch picker and diffs. The regular reference run keeps repository detection off. Running `node tools/visual/check.mjs` after the captures adds all available pairs to the local viewer and checks TypeScript and Markdown foreground colors against measured editor tokens.

Open `out/visual/index.html` for a wipe slider and side-by-side comparison. The report in `out/visual/comparison.json` measures mean absolute RGB channel error on a 0–255 scale for selected regions of the dark and light fixtures. It reduces a 2× native render to logical pixels before comparing. The report is useful for detecting shifts in layout, font metrics and color. It does not measure feature completeness. Native text rasterization, window controls, user-specific paths, inactive services and platform integrations can differ.

## Source map

* `editor/src` contains the text model and editing algorithms. This package has no OS capabilities.
* `desktop/src/main.blood` owns the app runner, OS resources and process lifetimes. `workbench.blood` holds application state. `actions.blood`, `keys.blood`, `layout_keys.blood` and `input.blood` route commands and input. `catalog.blood` lists menu entries and palette commands, and `command_ids.blood` gives them their VS Code names.
* `layout.blood` defines logical geometry. `paint.blood` records layers, text, rectangles and hit targets. Chrome, editor, sidebars, panels, menus and overlays consume the same geometry for painting and input.
* `groups.blood` and `tabs.blood` manage shared documents with independent selections and scroll positions. `markdown_preview.blood`, `picture_texture.blood`, `search_document.blood` and `preference_tabs.blood` support specialized editors.
* `textmate/src` compiles grammar repositories, resolves includes and tokenizes an incremental window. `scope_cache.blood` prepares visible source for both groups. `scope_theme.blood` resolves theme selectors and `scope_view.blood` produces native spans.
* `workspace.blood`, `search_workers.blood`, `search_tree.blood` and `review.blood` manage file discovery, bounded background reads, search matches and multi-file preview. `language.blood` and `debug.blood` are stdio protocol clients. `terminal.blood` owns the PTY and VT session logic.
* `quick_open.blood` and `file_score.blood` rank files and commands. `exclude_settings.blood` applies `files.exclude` and `search.exclude`. `tree_find.blood`, `tree_compact.blood` and `file_decorations.blood` handle Explorer search, joined folder rows, and problem and Git colors.
* `server_settings.blood`, `python_environment.blood`, `watched_files.blood` and `server_restart.blood` give language servers their settings, Python interpreter and file changes, and restart them after a crash. `library_files.blood` keeps files outside the workspace attached to a server. `output_channels.blood` stores what servers print, and `problem_files.blood` stores problems for files that are not open.
* `code_lookup.blood` maps the definition and reference commands to server requests. `reference_search.blood` and `call_tree.blood` fill the References view. `definition_link.blood`, `link_computer.blood` and `link_opener.blood` handle links under the pointer. All links open through `link_opener.blood`.
* `reveal.blood`, `scroll_commands.blood` and `caret_history.blood` decide where a jump lands and record places to return to. `find_widget.blood` keeps Find open. `ruler_marks.blood` and `minimap_lines.blood` prepare the scrollbar and minimap marks.
* `git_native.blood`, `graph.blood` and `branches.blood` read local snapshots and refs. `live_diff.blood` links an editable working-tree comparison to its source document. `stage_change.blood` applies a single change to the Git index. `git_jobs.blood` reads status and `blame.blood` reads line authors on worker threads, so the window does not wait for them.
* `desktop/win/shell.c` provides Windows shell integration, file change events and the mouse back and forward buttons. The toolkit supplies the native window, renderer and platform controls.
* `tools/contributions.mjs` imports theme, snippet, grammar and language data from Code OSS. Install the visual dependencies first so the importer can convert a bundled XML property list into JSON. `tools/icons.mjs` regenerates the icon lookup from a Code OSS checkout and the matching Codicons dist directory. `tools/icon.ps1` renders the Windows application icon. The portable package includes the resulting assets and [notices](../NOTICE.md).

Other platforms have not been built or tested here. Windows shell integration and the Windows-specific packaging and smoke tests need platform equivalents before claiming portability.
