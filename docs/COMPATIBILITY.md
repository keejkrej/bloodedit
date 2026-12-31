# Using Bloodedit

## Workspaces and editors

Open a folder, a list of folders or a local `.code-workspace` file. JSON with comments is accepted for workspace files. Folder names and relative paths are supported. Add and remove folders in memory, then use **Save Workspace As** to persist the list. When reusing an existing workspace file, Bloodedit checks for a newer copy on disk. A workspace can have up to 128 roots. Tasks, Git, terminals and language tools use the project containing the active file.

Single-click a file for a preview, double-click to keep it, or pin it. Edit a preview to keep it. A split can show two views of one buffer with independent selections and scroll positions, or two different files. The split collapses when there is too little space. The Explorer supports nested new names, renaming, copying, moving, and sending items to the Windows Recycle Bin after confirmation. Drag files in from Windows Explorer. Ctrl+click and Shift+click select multiple rows. Drag the selection to an editor group to open it. Dropping on a folder asks to move it, and Ctrl+drop copies it. Move and recycle operations recheck their inputs. A batch that fails partway through can leave some files moved. A move across volumes can fail. Selecting two files makes **Compare Selected** available in their context menu.

Ctrl+Tab cycles recently used editors in the current group. Release Ctrl to accept, or press Escape to cancel. Ctrl+PageUp and Ctrl+PageDown follow tab order. Ctrl+1 and Ctrl+2 focus the first and second groups. Drag a tab to the side to move it, or use Ctrl+\ to split the active editor. Ctrl+Alt+B toggles the secondary sidebar. Move Outline or Timeline there by dragging the view header, or click the empty sidebar to choose a view. Drag the top border of Outline or Timeline to resize it. The Outline menu can sort symbols by position, name or type, follow the cursor and toggle line numbers. Ctrl+R lists recent files and folders. Ctrl+Enter opens the selection in another window.

Use the command palette to find less common commands. Quick Open accepts `file:line:column`, `file@symbol`, `@` for document symbols, and `#` for project symbols. Ctrl+T combines workspace symbols from running language servers with a background scan of local declarations. Use Ctrl+Enter in the symbol picker to open a result beside the current editor. Click any breadcrumb or press Ctrl+Shift+. to browse siblings, then start typing to filter. The Left and Right keys traverse folders. A running language server can supply more accurate document symbols. Ctrl+G previews line and visual column numbers, including negative values counted from the end. Use `::` for a UTF-16 file offset. The offset picker can count from zero or one and includes the extra unit in each CRLF. Escape restores the original position.

Drag selected text to move it. Hold Ctrl when dropping to copy it. This works within the same editor and across the two editor groups. Escape cancels a drag. Set `editor.dragAndDrop` to `false` to disable text dragging.

Alt+click adds or removes a cursor. Shift+Alt+drag selects a column. Shift+Alt+I places cursors at the ends of the selected lines. Ctrl+D adds the next match. Ctrl+K then Ctrl+D skips an occurrence. Shift+Alt+Right expands the selection and Shift+Alt+Left shrinks it. Ctrl+K then Ctrl+C or Ctrl+U adds or removes line comments. Ctrl+/ toggles a line comment. For a language that only has block comments, such as HTML, it wraps the selected lines. Shift+Alt+A toggles a block comment around each selection.

Editing uses UTF-16 line and column coordinates, multi-cursor selections, undo and redo, indentation detection, bracket pairs, folding and word wrap. Find and Replace supports case, whole word, regex, selection scope, preserve case and capture substitutions. Regex behavior follows the Blood regex engine. The file loader accepts UTF-8 with or without a BOM and BOM-marked UTF-16 LE/BE. It normalizes line endings internally and saves with the selected line ending. Mixed line endings are not retained individually. A file containing just one carriage return opens with one break, even though the pinned Code OSS builder produces two in the isolated test case.

**Editor: Font Family** accepts a comma-separated fallback list of installed font names. The native editor measures each candidate and uses the first fixed-width face. Filesystem paths are ignored. **Editor: Line Height** accepts 0 for automatic sizing or 8 to 200 pixels. Values smaller than the font size are raised to match it. These settings correspond to `editor.fontFamily` and `editor.lineHeight`.

In Find, Replace, Search, include and exclude filters and terminal search, use the Up and Down arrows to recall recent entries and return to your unfinished query. Search history for those fields stays in this window. Run **Search: Clear Search History** to clear it.

Scroll past a declaration to keep its header visible. `editor.stickyScroll.enabled`, `editor.stickyScroll.maxLineCount` (1–20), `editor.stickyScroll.scrollWithEditor` and `editor.stickyScroll.defaultModel` control this in JSON settings. The default `outlineModel` follows named declarations where possible. `foldingProviderModel` uses local block headers, and `indentationModel` uses indentation changes.

## Folding and indentation guides

Press Ctrl+Shift+[ inside a block to collapse it. Repeat to fold its parent. Ctrl+Shift+] opens the current block and preserves nested folds. Click a folding arrow beside a line number or Shift-click it to include nested blocks. **Go to Parent Fold**, **Go to Next Fold** and **Go to Previous Fold** are available from the command palette.

| After Ctrl+K | Action |
| --- | --- |
| Ctrl+0 or Ctrl+J | Fold all or unfold all |
| Ctrl+1 through Ctrl+7 | Fold a level, keeping the caret visible |
| Ctrl+L | Toggle the current fold |
| Ctrl+[ or Ctrl+] | Fold or unfold recursively |
| Ctrl+- or Ctrl+= | Fold or unfold all except the selection |
| Ctrl+8 or Ctrl+9 | Fold or unfold marked regions |
| Ctrl+/ | Fold block comments |
| Ctrl+, or Ctrl+. | Create a range from the selection or remove overlapping manual ranges |

Bloodedit uses indentation and markers defined by language configurations. A connected language server with `textDocument/foldingRange` support can supply line ranges and identify imports, comments and regions. Set `editor.foldingStrategy` to `indentation` to use only local ranges. Manual ranges take precedence, track edits and last for the current editor session. Use **Toggle Import Fold** with a provider that identifies imports.

`editor.folding`, `editor.showFoldingControls` (`mouseover`, `always` or `never`), `editor.foldingHighlight` and `editor.foldingMaximumRegions` (default 5,000, maximum 50,000) control the display. `editor.guides.indentation` draws indentation levels and `editor.guides.highlightActiveIndentation` highlights the current block. Guide calculations limit whitespace lookaround to 4,096 lines and indentation prefixes to 4,096 bytes per line.

## Project search

Ctrl+Shift+F opens Search. Expand the details with the ellipsis to enter include and exclude globs. Use the field buttons to search open editors, search Git changes, or toggle ignore files and exclusions. Switch between a flat file list and a folder tree. **Open in editor** creates a results tab with its own query and context-line setting. Enter in the query or F5 reruns it. Double-click a match or press Enter on a result line to visit the source. Ctrl+Enter opens it to the side. Search uses the current text of open documents.

From Search, use F4 or Shift+F4 to open the next or previous match. Ctrl+Down moves from the search fields into the results. Use the arrow keys to select a row or fold and unfold groups, Enter to open, Ctrl+Enter to open beside the current file, or Delete to dismiss a match. Dismissing a match leaves the file unchanged.

Ctrl+Shift+H opens Replace Across Files. Choose **Review Changes** or press Tab for a list of the affected files, then use Space to include or exclude individual files. Regular expressions and long replacements open directly in the detailed preview. A linked server refactoring is applied as a single set. Changed source versions invalidate the review.

Individual text files can be up to 16 MiB. The project index covers 100,000 files. Workspace search reads files in the background. Unsaved buffers take precedence when results arrive. Search reads files up to 2 MiB and returns up to 10,000 hits. Check the skipped and truncated indicators before replacing. Project replacements and language server edits are reviewed before applying, limited to 128 documents and 16 MiB of source. They change editor buffers. Save the buffers to write to disk. Ctrl+Z undoes a multi-file edit together while all affected editors remain open with that edit at the top of their histories. Ctrl+Y redoes it. If an editor closes or receives another edit, histories can separate. To undo only one file, run **Undo Across Files** and choose **Undo this File**. This also separates the histories. Grouped history is kept in memory.

## Markdown and images

Ctrl+Shift+V toggles Markdown preview and Ctrl+K then V opens it to the side. Edits update the preview. Double-click a block to return to the source line. The Markdown reader supports headings, lists, tables, links, block quotes, tasks and fenced code. Local links stay within the workspace. An explicit click on an HTTP or HTTPS link opens the browser. The preview has a 512 KiB source limit and skips raw HTML rendering. It reads up to 32 distinct relative images inside the workspace or the document’s folder, with 16 MiB of combined source and 8 megapixels visible at once. External, missing and unsupported images keep their descriptions. Open SVG changes are visible before saving.

Opening a supported image uses the native image viewer. Click to zoom in, Ctrl+click to zoom out and drag to pan. Ctrl+0 returns to fit. Copy Image places a PNG on the clipboard, while Save As preserves the original file bytes. Decoding is limited to 16 MiB of input and 16,777,216 pixels. Common formats include PNG, JPEG, GIF, WebP and BMP. Image animation is unsupported.

SVG files open in Image Preview when possible. Use the tab toolbar or **Reopen Editor With** to switch between source and preview without losing edits. The native SVG renderer supports geometry, transforms, linear gradients and inline styling. It skips scripts, external resources, animation, text, complex filters and CSS stylesheets. SVG previews are limited to 1 MiB of source and 4 megapixels. Larger SVGs can still open as text.

Hover or click a color swatch in the editor to change a hex, RGB or HSL literal. Drag the square or hue and opacity sliders. Releasing the pointer makes one undoable edit. Click the left side of the header to cycle formats or the right side to restore the original spelling. **Show or Focus Standalone Color Picker** previews a color at the caret or replaces a selection on Enter. Tab cycles controls, the arrow keys adjust them, Shift increases the step and Escape cancels the preview. Set `editor.colorDecorators` to `false` to hide inline swatches. Detection is lexical, supports comma-separated functional forms and scans up to 500 colors in text files of 512 KiB or less.

## Changes and Git

Open Source Control to refresh status, inspect staged or unstaged differences and stage or unstage paths. A local Git installation is needed for Git commands. The native Git reader also reads the index to decorate tracked files. Inline change markers compare the in-memory buffer with the index for files up to 2 MiB and 50,000 lines, with an index up to 8 MiB. Use Alt+F3 or click the marker to inspect a change. Reverting that change is an editor operation, reversible with Undo. Staging a whole path uses file contents on disk. **Stage Change** can stage one change from the open buffer, including unsaved edits, without writing the working file. It refuses to stage a stale index, mixed line endings or UTF-16 with that operation.

The right side of a working-tree, saved-file or two-file comparison edits the same document as the file tab. Save and Undo act on it. The left side, staged versions and historical snapshots are read-only. Use the middle arrow to restore a single change from the left side in the editor. Only Git working-tree comparisons offer the additional button to stage a change into the index. The aligned diff supports text up to 4 MiB per side and 200,000 combined lines.

Select a commit in **Graph** to expand its changed files, then select a file to compare snapshots. The graph follows up to 128 commits, and a merge compares against its first parent. The graph’s branch filter changes only the displayed history. The status bar branch name opens the checkout picker for local branches and tags. Creating or switching branches and detaching HEAD require confirmation. Bloodedit checks the current branch and target revision again and asks Git to preserve ignored files and overlapping working changes. Save important work before changing revisions.

Use the commit message box and Ctrl+Enter to review the staged changes. Confirming invokes a local Git commit with the repository’s normal hook and signing behavior. Inspect and trust the repository before doing so. There is no automatic commit, fetch or push. Use the terminal for other Git operations. The Timeline shows file history. Use `--diff OLD NEW` to compare two files, F7 and Shift+F7 to visit changes, and the diff toolbar for inline or side-by-side presentation.

### Merge conflicts

Open a file under **Merge Changes**. Use **Accept Current**, **Accept Incoming**, **Accept Both** or **Compare Changes** above a conflict. F1 also lists **Merge Conflict** commands for a selection, the next or previous conflict and all conflicts in a file. An inline resolution is one undoable edit. Save the file before staging it. Stage All skips unresolved paths. Inline conflict detection accepts standard and diff3 markers in text files up to 4 MiB. The settings `editor.codeLens`, `merge-conflict.codeLens.enabled` and `merge-conflict.decorators.enabled` control the links and colors.

Choose **Resolve in Merge Editor** to work on a separate draft. Bloodedit reads the common ancestor and both inputs from the local Git index. The displayed sides preserve earlier edits in the working file. Use **Merge Editor: Toggle Base** to inspect the ancestor. Accept both inputs in either order, ignore individual sides, type in the result and use Undo as usual. The remaining conflict count jumps to the next unresolved block. Bulk choices leave manually resolved blocks intact.

**Complete Merge** asks whether to save alone or save and stage that file. It checks the source editor, file on disk and Git stages again before saving. A stale draft stays open so you can save a separate copy. A successful save leaves an undo step in the original editor. Undoing that edit does not alter the Git index. Commit separately when ready. Crash recovery retains unsaved draft text as an untitled file, without the per-conflict decisions.

The three-way view needs current and incoming text versions in the Git index and supports up to 512 conflicts, 100,000 lines and 4 MiB per input. Use inline editing or Git for other cases, including delete/modify and binary conflicts.

## Local History

**Timeline** in Explorer combines saved versions with Git commits for a file. Pin the view to keep that file selected while switching editors, use the filter to select sources and click an entry to compare it with the current text. The right pane shares the open file, including its unsaved edits. Right-click a version to compare it with its predecessor, select it for another comparison, open a read-only copy, rename it or delete it.

**Local History: Create Entry** saves a named copy of the active text, including unsaved edits, without saving the working file. **Local History: Find Entry to Restore** works even if the original file is gone. Pick the file, select a version, then use **Local History: Restore Contents**. If an editor has unsaved changes, save or discard them first. Restoring opens an undoable edit with the saved encoding and line endings. Auto Save is suspended for this restored file until an explicit save. The parent folder must still exist.

Automatic history is off by default. Turn it on in user settings for the current profile. A workspace cannot enable it. Versions are **unencrypted** in `History` under the profile folder. Disabling automatic history keeps earlier entries. Manual entries also use this storage, the size limits and the exclusion rules. Sessions with `--no-profile` skip all local history.

```json
{
    "workbench.localHistory.enabled": true,
    "workbench.localHistory.maxFileSize": 256,
    "workbench.localHistory.maxFileEntries": 50,
    "workbench.localHistory.mergeWindow": 10,
    "workbench.localHistory.exclude": { "**/.env*": true, "**/*.private": true }
}
```

The size is in KiB. Consecutive automatic saves within the merge window in seconds share one entry. Use zero seconds to keep each distinct save. Each path is limited to 500 entries, 4 MiB per version and 32 MiB total. Named versions count toward retention. The picker lists up to 4,096 paths. Moving a file leaves its versions under the old path.

## Settings and recovery

Press Ctrl+, for user settings. Search by label, `@id:` or `@modified`. Settings and Keyboard Shortcuts can be opened as editor tabs. **Open User Settings (JSON)** opens the profile’s `settings.json`. Changes through the UI preserve unrelated keys and comments in a valid settings file. Resolve an external edit or a dirty settings tab before saving the same settings through the UI. Use **Open Workspace Settings (JSON)** to edit project settings. Supported keys include `editor.fontSize`, `editor.tabSize`, `editor.insertSpaces`, `editor.detectIndentation`, `editor.lineNumbers`, `editor.minimap.enabled`, `editor.wordWrap`, `editor.renderWhitespace`, `editor.autoClosingBrackets`, `editor.guides.indentation`, `editor.colorDecorators`, `editor.inlineSuggest.enabled`, `editor.bracketPairColorization.enabled`, `editor.stickyScroll.enabled`, `editor.formatOnSave`, `files.eol`, `files.insertFinalNewline`, `files.trimFinalNewlines`, `workbench.editor.enablePreview` and `workbench.colorTheme`. Unsupported settings are ignored.

### Language and folder settings

Press Ctrl+K then M to change the current file’s language, return to automatic detection, configure an association or open settings for the language. In Settings, combine `@lang:typescript` with `@id:editor.fontSize` to find the font size for TypeScript. Choose **User** for the current profile or **Workspace** for the project. Changing an existing workspace association updates the workspace. A new association goes in user settings.

```jsonc
{
  "files.associations": { "*.view": "python" },
  "[javascript][typescript]": {
    "editor.tabSize": 2,
    "editor.minimap.enabled": false
  },
  "[typescript]": {
    "editor.fontSize": 18,
    "files.autoSave": "afterDelay"
  }
}
```

General settings apply first. A matching language block overrides general settings, and a single language block takes precedence over combined blocks. Within a selector, workspace values override user values and folder values take precedence in a multi-root workspace. Repeating a combined selector at a different scope keeps its original order relative to other matching selectors. A `.code-workspace` file stores workspace values in `settings`. Each folder can have its own `.vscode/settings.json`. Changes to a folder settings file are picked up while the workspace is open. An invalid edit keeps the last valid settings until corrected.

Supported overrides include indentation, font family, size, line height, numbers, whitespace, minimap, wrapping, saving and editor decorations. Split editors can use different values. The longest matching file association wins. Patterns containing a slash match the path. Other patterns match the file name. Each layer reads at most 256 language blocks and 256 associations. Multi-root folder settings have an 8 MiB total limit.

### Profile storage

The profile defaults to `$HOME\.bloodedit`. Set `BLOODEDIT_HOME` to a private absolute directory to redirect it. Use `--profile "Focus"` or **Profiles: New Profile...** for a separate local profile under `profiles/Focus`. Switching profiles opens a new window. **Import Profile** and **Export Profile** handle supported settings, language overrides, user file associations and keyboard shortcuts in local `.code-profile` files. Workspace settings stay with the project. Imports create a separate profile. Scripts, tasks and executable extensions are excluded.

| Path under the profile | Purpose |
| --- | --- |
| `settings.json` | Supported user settings in JSON with comments |
| `state.json` | Session and layout preferences, keyboard overrides, extension folders and disabled contributions, recent files, last workspace, breakpoints and up to 24 previously saved files with positions |
| `backups/unsaved-*.json` | Per-window recovery records with unsaved text, paths and original bytes |
| `keybindings.json` | User command shortcuts, including two-part chords |
| `snippets/` | Language JSON files and global `.code-snippets` files |
| `extensions/` | Local extension directories containing declarative contributions |
| `workspace-trust.json` | Trusted and restricted folder paths for this profile |
| `language-servers.json` | Language server paths, arguments, initialization options and startup exclusions |
| `debug-adapters.json` | Executables for opt-in debug adapters |

Settings for the last workspace are written by each window. The last window to write wins. Reopen that workspace to restore saved tabs. Crash recovery has separate locks for up to 64 windows. Reopen the same workspace or start without a folder to recover an abandoned session. Recovery is periodic, not a guarantee of every keystroke. A snapshot is limited to 48 MiB of combined source and original bytes. **Snapshots are unencrypted.** Save or discard recovered buffers to clear them. Disable backups in Settings or use `--no-profile` to avoid writing recovery data. Headless rendering skips profile storage.

Auto Save is off by default. External changes reload a clean editor. A modified editor keeps its contents. Compare with disk, save as another name or explicitly overwrite when prompted. Format On Save is opt-in. Server formatting requests are bounded and checked against the buffer revision. A timeout can save the unformatted file. Use **Save without Formatting** to bypass formatting.

## Extensions, themes, snippets and keybindings

Use Ctrl+K then Ctrl+T to preview a theme. Enter accepts and Escape restores the previous theme. The built-in packs supply 19 color themes and 48 sets of language declarations from Code OSS. Some include snippets. Use **Extensions: Load Extension Folder** to point at a directory with a VS Code-style `package.json`, or place the directory in the profile’s `extensions` folder. Use **Extensions: Reload Contributions** after changing files.

To install a local package, drop a `.vsix` file on Bloodedit or run **Extensions: Install from VSIX**. Review the publisher ID, version and supported contributions. Enter confirms and Escape cancels. Bloodedit copies supported JSON theme, language, grammar and snippet files into the profile’s `vsix` folder. It skips activation scripts and commands, including those in mixed packages. It does not check publisher signatures. Use packages from sources you trust.

Open a newer package with the same extension ID to update it. Use **Uninstall** on the extension page to remove a package installed this way. Both actions move the previous data to `vsix-backups` in the profile. You can delete old backups there. Packages can be up to 32 MiB with at most 12 MiB of loaded JSON and 2 MiB per file. Theme includes must stay within the package.

Ctrl+Shift+X opens the local extension list. Filter with `@builtin Monokai`, `@installed`, `@disabled`, `@id:vscode.typescript` or `@category:snippets`. Select an entry to see its details and contributions. Click a theme in Features to apply it or click an entry in Snippets to copy its template. Disable and enable contributions for this profile from the gear menu. Disabling a pack does not remove its files. The editor retains its core language modes and default light and dark colors.

Language packs supply exact filenames, extensions, display names and comment markers. An exact filename wins over a suffix, and a longer suffix wins over a shorter one. An explicit editor language choice takes precedence. Use `@category:grammars` to see installed packs that contribute syntax rules. The native TextMate reader accepts JSON grammars, handles nested scopes, external includes, captures, begin/end and begin/while rules, and applies theme selectors. Run **Developer: Inspect Editor Tokens and Scopes** to inspect the token at the caret. Arrow keys move the inspection point. Click a value to copy it. Escape closes the inspector.

Tokenization runs within a bounded window, with up to 100 lines of earlier context on jumps. Lines longer than 8,192 bytes use the simpler native lexer. Lines above 20,000 bytes use a plain text renderer with a sparse index for navigation. Some Oniguruma expressions, recursive patterns, injections and style selectors are unsupported or approximated. Markdown uses its own highlighter. Bracket colors, minimap, semantic coloring and some embedded languages can differ from VS Code. Filename patterns, first-line detection rules, activation scripts and Marketplace installation are unsupported. The description shown in Details comes from the original manifest.

Run **Snippets: Insert Snippet** to search triggers and descriptions, including recently used snippets. The eye button hides or restores one entry in completion suggestions. Hidden snippets remain available in the picker. These choices stay with the profile.

A snippet in `snippets/typescript.json` can use numbered stops, defaults and repeated placeholders. Press Ctrl+Space to select a suggestion. Use Tab or Shift+Tab between stops and Escape to leave the snippet.

```json
{
  "Log a value": {
    "prefix": "logv",
    "body": "console.log('${1:value}', $1);$0"
  }
}
```

Ctrl+K then Ctrl+S opens the shortcut editor. Use the Up and Down arrows to recall filters and Tab to move between the filter box and command rows. Up to 30 shortcut filters are saved with the profile. Use **Preferences: Clear Keyboard Shortcuts Search History** to remove them. Try `@command:editor.action.commentLine` to find Toggle Line Comment. Alt+K records keystrokes to search for matches. Alt+P sorts by precedence.

With a row focused, Enter records a replacement, Ctrl+K then Ctrl+A adds an alternate and Ctrl+K then Ctrl+E edits the **When** condition. The recorder lists conflicts even when another command is outside the current filter. Use Delete to remove a binding. Right-click or Shift+F10 opens the menu, including **Reset Keybinding** and **Show Same Keybindings**. Ctrl+C copies the row as JSON.

The shortcut editor saves overrides in `state.json` and leaves hand-written `keybindings.json` intact. Reset removes the selected override. The last matching user rule wins, including for two-key shortcuts. The JSON reader supports registered command IDs, negative command IDs for removal, and a subset of VS Code context expressions. It evaluates `!`, `&&`, `||`, parentheses, comparisons and regular expression matches against editor, resource, focus, platform, debug, workspace and selected configuration keys. Unsupported conditions are ignored. Command arguments and arbitrary extension context keys are unsupported.

For example, use the following array in **Open Keyboard Shortcuts (JSON)**.

```json
[
  { "key": "ctrl+alt+u", "command": "editor.action.commentLine", "when": "editorTextFocus && !editorReadonly" }
]
```

There is no JavaScript extension host, Marketplace, account sign-in, Settings Sync, remote workspace service or bundled AI assistant.

## Language tools

The first time you open a folder, Bloodedit asks whether you trust its authors. Choose **No** or press Escape to read code in Restricted Mode. **No** saves the decision. Escape dismisses the prompt for this window. To change it, click **Restricted Mode** in the status bar or run **Workspaces: Manage Workspace Trust**. Trust applies to the exact folder in this profile. A workspace with several roots stays restricted until all are trusted.

In Restricted Mode, Bloodedit blocks new language servers, terminals, tasks, debugging and external Git operations for the folder. The built-in reader, file search, syntax highlighting and local symbols remain available. This is a limited safeguard. It does not sandbox the app or stop existing terminal and debug processes. Workspace appearance preferences still apply. The standalone `--no-profile` flag skips stored decisions and automatic startup. Use a normal profile for reviewing unfamiliar projects.

Opening a supported document in a trusted folder automatically starts its configured stdio provider. Click the brackets in the status bar for status and controls. **Disable Automatic Startup for This Folder** adds the folder to `disabledFolders` in `language-servers.json`. **Stop** pauses that server for this window. **Start for Current File** starts it again. A standalone file opened without its folder requires manual startup, using its parent as the server root. Use manual startup only with a trusted directory.

The Windows source setup in the [README](../README.md#read-code) installs the Blood SDK server, TypeScript Language Server with TypeScript and Pyright under `%LOCALAPPDATA%\Bloodedit\language-servers`. It uses rust-analyzer from your Rust toolchain and preserves existing definitions. The Rust defaults disable build scripts, procedural macros and checks on save. Macro expansion and some generated declarations may be missing. The first Rust index can take a while. Updating your Node or Rust toolchain may require adjusting an absolute program path in the profile.

For manual setup, put a trusted executable and argument list in `language-servers.json`. Use absolute paths to your installations. This example uses the dev dependencies from the source checkout. Replace `C:/src/bloodedit` and the Node path before use.

```json
{
  "typescript": {
    "command": "C:/Program Files/nodejs/node.exe",
    "args": ["C:/src/bloodedit/tools/visual/node_modules/typescript-language-server/lib/cli.mjs", "--stdio"],
    "initializationOptions": { "tsserver": { "useSyntaxServer": "never" } }
  },
  "blood": {
    "command": "C:/src/bloodedit/.ref/sdk/bin/blood.exe",
    "args": ["lsp", "--stdio"]
  }
}
```

Run **Trigger Inline Suggestion** at the end of a line to complete a matching line or word from the current file. Use Alt+] and Alt+[ to cycle proposals. Accept with Tab, accept a word with Ctrl+Right, or dismiss with Escape. Multi-line proposals also support **Accept Next Line Of Inline Suggestion**. Hover the proposed text for controls. A running server advertising `inlineCompletionProvider` can offer plain-text completions after typing. Set `editor.inlineSuggest.enabled` to `false` to disable automatic inline requests. The client accepts insertions at the end of the line where the proposed text preserves the typed prefix. It skips inline snippet objects and ignores commands attached to suggestions.

Automatic startup requires an absolute program path. With no override, manual startup for Blood uses `blood lsp --stdio` from PATH. The workbench keeps the active language server and up to three other servers warm for fast switching. JavaScript, JSX, TypeScript and TSX share a session in the same root. The client sends open document contents, including unsaved edits, for supported files up to 2 MiB. Only use servers and projects you trust.

The client supports diagnostics, document and workspace symbols, completion, hover, signature help, definition, declaration, implementation, type definition, references, formatting, rename and supported code actions when advertised. Optional `initializationOptions` are passed to the server at startup. The TypeScript example asks the project server to handle completions immediately, so auto-imports are available even during project loading.

Ctrl+Space opens suggestions. The client requests details and documentation for the highlighted item. Accepting a suggestion can add imports or other related edits in the same file. Undo removes them along with the insertion, and snippet placeholders track the new positions. The client drops late responses after a caret or document change and ignores commands attached to items.

CodeLens shows labels above declarations when the running language server supports `textDocument/codeLens`. Click a reference or implementation count to open the inline location list. Bloodedit resolves visible rows on demand, handles refreshes, and rejects late replies. It displays other labels without forwarding server commands. The local `editor.action.showReferences` action is restricted to the server root and files already open in the editor.

`editor.codeLens` is on by default. Reference and implementation counts in `typescript-language-server` are opt-in. Choose **JS/TS** settings, or add the following options to `settings.json` and start the server.

```json
{
  "js/ts.referencesCodeLens.enabled": true,
  "js/ts.referencesCodeLens.showOnAllFunctions": true,
  "js/ts.implementationsCodeLens.enabled": true
}
```

The TypeScript server receives these three switches for the active JavaScript or TypeScript editor. They apply across that server session, including another visible group. Individual editors can still disable all CodeLens rows.

Servers that implement full semantic tokens can refine the visible editor's syntax colors after typing pauses. Set `editor.semanticHighlighting.enabled` to `false` to keep syntax colors alone. Range-only and delta-only providers are unsupported.

Bloodedit also requests inlay hints for the visible parts of both editors. Set `editor.inlayHints.enabled` to `"off"` to hide them or `"on"` to show them. The default limit of 43 UTF-16 units applies to the combined hint labels on a line. Set `editor.inlayHints.maximumLength` to `0` to remove that display limit. Hover to read a supplied tooltip. Double-click a hint that offers an edit to insert it. Otherwise the label stays out of the source, selection and clipboard. Bloodedit ignores commands embedded in labels.

Some servers need preferences before they send hints. For `typescript-language-server`, add these preferences to the TypeScript entry’s `initializationOptions` and restart the server.

```json
{
  "tsserver": { "useSyntaxServer": "never" },
  "preferences": {
    "includeInlayParameterNameHints": "all",
    "includeInlayVariableTypeHints": true,
    "includeInlayFunctionParameterTypeHints": true,
    "includeInlayFunctionLikeReturnTypeHints": true
  }
}
```

Ctrl+. opens Quick Fix. Shift+Alt+O requests Organize Imports. Workspace edits are previewed before application. Arbitrary command-only fixes and unsolicited server requests to edit the workspace are declined.

F12 navigates to a definition. Alt+F12 peeks a definition. Shift+F12 opens references. If the server can narrow a declaration and a single use down to just the use, Bloodedit jumps there. Run **Peek References** from F1 to see the full list. When the Blood server lacks a references provider, Bloodedit searches `*.blood` files for case-sensitive whole-word **Text Matches**. These can include comments and unrelated identifiers. The search respects ignored paths and uses current open buffers. Press Escape to cancel.

Place the cursor on a name and pause to see its uses in the active file. F7 and Shift+F7 cycle through them, wrapping at either end. Inside a diff these keys still step through changes. Language servers that support `textDocument/documentHighlight` can distinguish separate symbols with the same spelling. Where available, the TypeScript server’s `documentHighlights` request also distinguishes writes from reads. Without a provider, the editor highlights matching words. Set `editor.occurrencesHighlight` to `"off"` to disable this. Both `"singleFile"` and `"multiFile"` currently highlight the active file.

Hover over a name or press Ctrl+K then Ctrl+I for documentation. The popup wraps long code samples and Markdown. Scroll inside the popup or use Page Up and Page Down on a keyboard-opened hover. Adjust the text size with the plus and minus buttons. The copy button appears when you move onto the hover. Documentation links and embedded images are inert.

Ctrl+T combines workspace symbols from running providers and a local index. F8 and Shift+F8 step through problems across open files. Alt+F8 and Shift+Alt+F8 stay in the current file. The inline message shows the source, diagnostic code and related locations when available. Ctrl+Shift+M opens Problems.

In the references view, use F4 or Shift+F4 to step, Enter to open, or Ctrl+Enter to open to the side. **Find File References** in Explorer looks for JavaScript and TypeScript importers using the configured TypeScript server or a lexical fallback. The fallback handles common relative imports, and can miss aliases, package exports and computed paths.

Without a server, the editor offers lexical highlighting, word completion, snippets, bracket diagnostics and JSON formatting. For small JavaScript and TypeScript files, it recognizes simple typed bindings, object literals, constructors and `for…of` loops over typed arrays. Member suggestions, hover and F12 can follow relative named imports to local object types and interfaces. It consults unsaved tabs first. Complex expressions, inherited types and project-wide type inference require a server. Use Ctrl+Space to trigger suggestions and press it again to toggle details.

F2 starts a rename. Without a language server this replaces matching identifiers in the current document and may include unrelated names. Enter applies the local rename. Ctrl+Enter opens **Refactor Preview** first. With a language server the editor always previews supported rename edits. Select an entry to compare it, use Space or its checkbox to include or omit it, and choose Apply or Discard. Linked code actions have locked checkboxes so edits stay together. Applied changes follow the same grouped undo rules as project replacements.

## Terminal, tasks and debugging

Use the terminal profile menu for available shells. Ctrl+\ splits a terminal when the terminal has focus. Ctrl+PageUp and Ctrl+PageDown switch sessions, Ctrl+F searches scrollback. A terminal owns a real pseudoterminal and shell process. Closing a running session ends that process. Use `--terminal-log FILE` to read a VT transcript without starting a shell.

Ctrl+F5 runs the active file when a runner is available. The task picker supports process tasks in `.vscode/tasks.json` and selected package scripts and build tools. Review the program, arguments and working directory before starting a task or debugger. Shells, tasks, Git hooks, servers and adapters run with your account’s permissions. Bloodedit does not implement the VS Code Workspace Trust sandbox.

For JavaScript, install Node.js on PATH. The built-in debugger launches the program you confirm using `node --inspect-brk=127.0.0.1:0 -- FILE`. It connects only to the loopback socket announced by that child. It supports saved JavaScript files, TypeScript that your Node runtime can run directly, and `node` and `pwa-node` launch configurations. It does not transpile code or map generated JavaScript back to original source. A profile-specified adapter for the language or launch type takes precedence.

Use the gear in Run and Debug to open `.vscode/launch.json`. A missing file opens as an unsaved draft. The launcher understands `program`, `args`, `cwd` and `stopOnEntry` and substitutes common file and workspace variables. Check the runtime, file and arguments shown in the launch confirmation. The built-in Node launch always uses the Node executable on PATH. Additional properties such as `runtimeExecutable`, `env` and `preLaunchTask` do not change this command.

For Python, install `debugpy` into the interpreter used for debugging. The default on Windows is `python -I -m debugpy.adapter`. Override it in `debug-adapters.json` if necessary. The current-file choice uses the language ID. A launch configuration uses its `type` as the lookup key.

```json
{
  "python": {
    "command": "C:/dev/venv/Scripts/python.exe",
    "args": ["-I", "-m", "debugpy.adapter"],
    "type": "debugpy"
  }
}
```

F5 starts or continues. F9 toggles a line breakpoint. The Breakpoints view lets you disable individual entries. Use F6 to pause, F10 to step over, F11 to step in while paused, Shift+F11 to step out and Shift+F5 to stop. Ctrl+Shift+F5 stops the session and requests confirmation to restart. Expand Variables, change the selected stack frame or open a loaded script. Node and debugpy expose exception controls. With Node, selecting caught exceptions pauses on all exceptions.

Ctrl+Shift+Y focuses the Debug Console. Evaluate expressions while paused, or choose **Debug: Add Watch Expression** to refresh an expression on each pause. Evaluation can run code in your program. Watches stay in memory for the session and an explicitly restarted launch. The console filter accepts comma-separated terms and `!exclude`. Ctrl+F in the console finds text in visible messages. Enter and Shift+Enter move through matches.

The built-in Node inspector and the stdio DAP client each handle a single launch session. Attach sessions, compounds, remote debugging and adapter-specific configuration require further work.
