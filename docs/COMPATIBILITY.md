# Using Bloodedit

## Workspaces and editors

Open a folder, a list of folders or a local `.code-workspace` file. JSON with comments is accepted for workspace files. Folder names and relative paths are supported. Add and remove folders in memory, then use **Save Workspace As** to persist the list. When reusing an existing workspace file, Bloodedit checks for a newer copy on disk. A workspace can have up to 128 roots. Tasks, Git, terminals and language tools use the project containing the active file.

Single-click a file for a preview, double-click to keep it, or pin it. Edit a preview to keep it. A split can show two views of one buffer with independent selections and scroll positions, or two different files. A comparison can open on either side of a split. There are at most two editor groups. The split collapses when there is too little space.

The Explorer supports nested new names, renaming, copying, moving, and sending items to the Windows Recycle Bin after confirmation. Drag files in from Windows Explorer. Ctrl+click and Shift+click select multiple rows. Drag the selection to an editor group to open it. Dropping on a folder asks to move it, and Ctrl+drop copies it. Move and recycle operations recheck their inputs. A batch that fails partway through can leave some files moved. A move across volumes can fail. Selecting two files makes **Compare Selected** available in their context menu.

In the Explorer, type the first letters of a name to jump to it. PageUp, PageDown, Home and End move through the list, and Ctrl+Left collapses all folders. Names sort by number, so `file2` comes before `file10`. The file you open is selected in the tree. Set `explorer.autoReveal` to `false` to stop that. Files matching `explorer.autoRevealExclude` are not revealed. By default these are the ones in `node_modules` and `bower_components`. **Reveal in Explorer** always works. A chain of folders that each hold only one folder shares one row. Use Left and Right to choose a folder in that row, or set `explorer.compactFolders` to `false`.

Ctrl+Alt+F in the Explorer finds names in every folder of the workspace, including closed ones. One mode highlights the matches and counts them on their folders. The other shows only the matches. **List: Toggle Find Mode** switches between them, and **List: Toggle Find Match Type** switches between loose and exact matching. The search stops after 512 files. Escape restores the earlier view. Shift+Alt+F on a folder opens Search for that folder only.

`files.exclude` hides paths from the Explorer, Quick Open and Search. `search.exclude` hides paths from Quick Open and Search only. Both start with the VS Code defaults, so `node_modules` shows in the Explorer and stays out of search. You can set them for the user, the workspace or one folder. Rules with a `when` condition such as `$(basename).ts` work. Patterns that start with `!` are ignored. Set `explorer.excludeGitIgnore` to `true` to hide files that Git ignores.

Explorer rows and editor tabs show the Git state and the number of problems. A dot on a folder means something inside it has changed or has a problem. Problems a language server reports for files that are not open count too. Ignored files are gray. Bloodedit reads `.gitignore` files and `.git/info/exclude` for this, but not the global `core.excludesFile`. Tabs with the same file name also show their folder. Preview tabs are italic on Windows.

Ctrl+Tab cycles recently used editors in the current group. Release Ctrl to accept, or press Escape to cancel. Ctrl+PageUp and Ctrl+PageDown follow tab order. Ctrl+1 and Ctrl+2 focus the first and second groups. Drag a tab to the side to move it, or use Ctrl+\ to split the active editor. Ctrl+Alt+B toggles the secondary sidebar. Move Outline or Timeline there by dragging the view header, or click the empty sidebar to choose a view. Drag the top border of Outline or Timeline to resize it. The Outline menu can sort symbols by position, name or type, follow the cursor and toggle line numbers. Ctrl+R lists recent files and folders. Ctrl+Enter opens the selection in another window.

These keys move around the window. In a two-part shortcut, press Ctrl+K first and then the second key.

| Keys | Action |
| --- | --- |
| Alt+1 through Alt+9 | Open a tab of the current group by position |
| Alt+0 or Ctrl+9 | Open the last tab of the group |
| Ctrl+0 | Focus the side bar |
| F6 or Shift+F6 | Move between the editor, the panel and the side bar |
| Ctrl+Alt+Left or Ctrl+Alt+Right | Move the editor to the other group |
| Ctrl+K then Ctrl+Left or Ctrl+Right | Focus the left or right group |
| Ctrl+K then Ctrl+P | List the open editors |
| Ctrl+K then W | Close all editors in the group |
| Ctrl+K then Ctrl+W | Close all editors |
| Ctrl+K then F | Close the folder. Running terminals stay open |
| Ctrl+K then O | Open the active file in a new window |
| Ctrl+K then D or C | Compare the file with its saved version or with the clipboard |
| Ctrl+K then R or P | Show the file in Windows Explorer or copy its path |

F6 pauses the program instead while a debugged program is running. It skips the Output panel and other views that have nothing to focus.

Shortcuts for the window also work while you type in a text field, such as Find, Search or the commit message. For example, Ctrl+B still toggles the side bar and Ctrl+P still opens a file. Text keys such as Ctrl+A, Ctrl+C and Ctrl+Z act on the field. Dialogs keep their own keys.

Use the command palette (F1 or Ctrl+Shift+P) to find less common commands. Commands you used before come first, and the profile remembers them. The button on a recent row removes it.

Ctrl+P opens Quick Open. It lists recently used files first and puts them above other matches as you type. Keep Ctrl down and press P again to move down the list, then release Ctrl to open the file. Type `edt ` to list open editors. The matching letters are highlighted. Quick Open accepts `file:line:column`, `file@symbol`, `@` for document symbols, and `#` for project symbols. You can also type an absolute path or one that starts with `./`, including for excluded files. Network paths and `~/` are not looked up this way. Closed files from other folders are left out of the recent files. Ctrl+T combines workspace symbols from running language servers with a background scan of local declarations. Use Ctrl+Enter in Quick Open or the symbol picker to open a result in the other editor group. Click any breadcrumb or press Ctrl+Shift+. to browse siblings, then start typing to filter. The Left and Right keys traverse folders. Go to Symbol in Editor (Ctrl+Shift+O) asks a running language server for the symbols of the file. Outline, breadcrumbs and sticky headers read them from the text instead. Ctrl+G previews line and visual column numbers, including negative values counted from the end. Use `::` for a UTF-16 file offset. The offset picker can count from zero or one and includes the extra unit in each CRLF. Escape restores the original position.

Alt+Left and Alt+Right go back and forward through the places you visited. Bloodedit records a place when you change editors or move ten lines or more. Ctrl+K then Ctrl+Q returns to your last edit. The back and forward buttons of a mouse do the same as Alt+Left and Alt+Right on Windows. Set `workbench.editor.mouseBackForwardToNavigate` to `false` to turn them off.

Drag selected text to move it. Hold Ctrl when dropping to copy it. This works within the same editor and across the two editor groups. Escape cancels a drag. Set `editor.dragAndDrop` to `false` to disable text dragging.

Alt+click adds or removes a cursor. Shift+Alt+drag selects a column. Shift+Alt+I places cursors at the ends of the selected lines. Ctrl+D adds the next match. Ctrl+K then Ctrl+D skips an occurrence. Shift+Alt+Right expands the selection and Shift+Alt+Left shrinks it. Ctrl+K then Ctrl+C or Ctrl+U adds or removes line comments. Ctrl+/ toggles a line comment. For a language that only has block comments, such as HTML, it wraps the selected lines. Shift+Alt+A toggles a block comment around each selection.

Ctrl+Left and Ctrl+Right stop at the same places in a word as VS Code. Ctrl+Backspace and Ctrl+Delete use matching stops. Ctrl+U takes back the last cursor move without changing text. Drag after a double-click to select whole words, or after a triple-click to select whole lines. Four clicks select the file. To select a long range, press Ctrl+K then Ctrl+B at one end and Ctrl+K then Ctrl+K at the other. Escape clears the marked start.

Editing uses UTF-16 line and column coordinates, multi-cursor selections, undo and redo, indentation detection, bracket pairs, folding and word wrap. Find and Replace supports case, whole word, regex, selection scope, preserve case and capture substitutions. The find box lists the first 10,000 matches and then shows `10000+`. F3 and Replace still reach the later ones, but selecting all matches stops at 10,000. Regex behavior follows the Blood regex engine. The file loader accepts UTF-8 with or without a BOM and BOM-marked UTF-16 LE/BE. It normalizes line endings internally and saves with the selected line ending. Mixed line endings are not retained individually. A file containing just one carriage return opens with one break, even though the pinned Code OSS builder produces two in the isolated test case.

**Editor: Font Family** accepts a comma-separated fallback list of installed font names. The native editor measures each candidate and uses the first fixed-width face. Filesystem paths are ignored. **Editor: Line Height** accepts 0 for automatic sizing or 8 to 200 pixels. Values smaller than the font size are raised to match it. These settings correspond to `editor.fontFamily` and `editor.lineHeight`.

The Find box stays open while you use the editor or change tabs. It searches the active editor. Escape closes it. Ctrl+F starts with the selection or the word at the cursor. Find in Selection (Alt+L) uses whole lines when the selection covers more than one line.

| Keys | Action |
| --- | --- |
| Ctrl+F or Ctrl+H | Open Find or Replace |
| F3 or Shift+F3 | Go to the next or previous match |
| Ctrl+F3 or Ctrl+Shift+F3 | Find the next or previous use of the selection or word |
| Alt+Enter | Select all matches |
| Alt+C, Alt+W, Alt+R | Match case, match whole words, use a regular expression |
| Enter in the Replace field or Ctrl+Shift+1 | Replace one match |
| Ctrl+Alt+Enter | Replace all matches |
| Ctrl+F2 | Edit every use of the word or selection at once |

In Find, Replace, Search, include and exclude filters and terminal search, use the Up and Down arrows to recall recent entries and return to your unfinished query. Search history for those fields stays in this window. Run **Search: Clear Search History** to clear it.

Scroll past a declaration to keep its header visible. `editor.stickyScroll.enabled`, `editor.stickyScroll.maxLineCount` (1–20), `editor.stickyScroll.scrollWithEditor` and `editor.stickyScroll.defaultModel` control this in JSON settings. The default `outlineModel` follows named declarations where possible. `foldingProviderModel` uses local block headers, and `indentationModel` uses indentation changes.

### Scrolling

Ctrl+Up and Ctrl+Down scroll by one line without moving the cursor. Alt+PageUp and Alt+PageDown scroll by a page. Hold Alt while turning the wheel to scroll faster. `editor.fastScrollSensitivity` sets how much faster, and the default is 5. Ctrl with the wheel changes the text size only when `editor.mouseWheelZoom` is `true`. Set `editor.scrollBeyondLastLine` to `false` to stop at the end of the file. Click the minimap to center the line under the pointer, or drag its slider.

## Reading aids

Hold Ctrl over a name to underline it and see its definition. Ctrl+click goes there. Ctrl+Alt+click opens it in the other editor group. If `editor.multiCursorModifier` is `ctrlCmd`, Ctrl adds cursors, so use Alt for definitions. Hover and Ctrl+click also work in the editor group that does not have the focus.

Web addresses in code are links. Use Ctrl+click or **Open Link**. A plain click opens a link inside a hover. Bloodedit opens only `http` and `https` pages, files in the workspace and files in or below the folder of the current document. It does not run links that contain commands. Set `editor.links` to `false` to turn off links in code.

The brackets around the cursor are highlighted. This works in files up to about 5 MB. In files over 256 KB the brackets are found in steps, shortly after you stop typing. Set `editor.guides.bracketPairs` to `true` or `"active"` to draw a line between matching brackets. Select text on one line to see other places with the same text. Dots show the spaces inside a selection. Change this with `editor.renderWhitespace`, which accepts `none`, `boundary`, `selection`, `trailing` and `all`. Comparisons, previews and very long lines show spaces only with `all`.

Unused code is faded and deprecated code is struck through when the language server reports it. Hints like these appear in the hover but not in Problems.

The vertical scrollbar marks problems, Find matches, uses of the current symbol, matching brackets and Git changes. The minimap marks problems, selections, Find matches and Git changes. It uses the same text colors as the editor, but draws a colored bar for each word instead of tiny letters.

| Setting | Default | Purpose |
| --- | --- | --- |
| `editor.matchBrackets` | `always` | Highlight matching brackets: `always`, `near` or `never` |
| `editor.guides.bracketPairs` | `false` | Vertical lines between brackets |
| `editor.guides.bracketPairsHorizontal` | `active` | Horizontal ends of those lines |
| `editor.guides.highlightActiveBracketPair` | `true` | Highlight the line for the current pair |
| `editor.selectionHighlight` | `true` | Highlight text equal to the selection |
| `editor.selectionHighlightMultiline` | `false` | Also do this for selections over several lines |
| `editor.selectionHighlightMaxLength` | `200` | Longest selection to look for |
| `editor.selectedTextMatchMode` | `findOptions` | How to treat case: `findOptions`, `caseSensitive` or `caseInsensitive` |
| `editor.showUnused`, `editor.showDeprecated` | `true` | Fade unused code and strike through deprecated code |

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

Individual text files can be up to 16 MiB. The project index covers 100,000 files. On Windows it follows files that change outside Bloodedit. On other systems, whole drives and network shares, it is read again when you open Quick Open or search. Workspace search reads files in the background. Unsaved buffers take precedence when results arrive. Search reads files up to 2 MiB and returns up to 10,000 hits. Check the skipped and truncated indicators before replacing. Project replacements and language server edits are reviewed before applying, limited to 128 documents and 16 MiB of source. They change editor buffers. Save the buffers to write to disk. Ctrl+Z undoes a multi-file edit together while all affected editors remain open with that edit at the top of their histories. Ctrl+Y redoes it. If an editor closes or receives another edit, histories can separate. To undo only one file, run **Undo Across Files** and choose **Undo this File**. This also separates the histories. Grouped history is kept in memory.

## Markdown and images

Ctrl+Shift+V toggles Markdown preview and Ctrl+K then V opens it to the side. Edits update the preview. Double-click a block to return to the source line. The Markdown reader supports headings, lists, tables, links, block quotes, tasks and fenced code. Local links stay within the workspace. An explicit click on an HTTP or HTTPS link opens the browser. The preview has a 512 KiB source limit and skips raw HTML rendering. It reads up to 32 distinct relative images inside the workspace or the document’s folder, with 16 MiB of combined source and 8 megapixels visible at once. External, missing and unsupported images keep their descriptions. Open SVG changes are visible before saving.

Opening a supported image uses the native image viewer. Click to zoom in, Ctrl+click to zoom out and drag to pan. Ctrl+0 returns to fit. Copy Image places a PNG on the clipboard, while Save As preserves the original file bytes. Decoding is limited to 16 MiB of input and 16,777,216 pixels. Common formats include PNG, JPEG, GIF, WebP and BMP. Image animation is unsupported.

SVG files open in Image Preview when possible. Use the tab toolbar or **Reopen Editor With** to switch between source and preview without losing edits. The native SVG renderer supports geometry, transforms, linear gradients and inline styling. It skips scripts, external resources, animation, text, complex filters and CSS stylesheets. SVG previews are limited to 1 MiB of source and 4 megapixels. Larger SVGs can still open as text.

Hover or click a color swatch in the editor to change a hex, RGB or HSL literal. Drag the square or hue and opacity sliders. Releasing the pointer makes one undoable edit. Click the left side of the header to cycle formats or the right side to restore the original spelling. **Show or Focus Standalone Color Picker** previews a color at the caret or replaces a selection on Enter. Tab cycles controls, the arrow keys adjust them, Shift increases the step and Escape cancels the preview. Set `editor.colorDecorators` to `false` to hide inline swatches. Detection is lexical, supports comma-separated functional forms and scans up to 500 colors in text files of 512 KiB or less.

## Changes and Git

Git status loads when you open a folder. It is read again in the background, at most every five seconds and less often in a large repository. Open Source Control to inspect staged or unstaged differences and stage or unstage paths. A local Git installation is needed for Git commands. The native Git reader also reads the index to decorate tracked files. Inline change markers compare the in-memory buffer with the index for files up to 2 MiB and 50,000 lines, with an index up to 8 MiB. Use Alt+F3 or click the marker to inspect a change. Reverting that change is an editor operation, reversible with Undo. Staging a whole path uses file contents on disk. **Stage Change** can stage one change from the open buffer, including unsaved edits, without writing the working file. It refuses to stage a stale index, mixed line endings or UTF-16 with that operation.

A changed file has an **Open Changes** button in its editor title. It opens the comparison with the index. The status bar shows the branch name. A `*` means changed files, a `+` means staged files and a `!` means conflicts.

The status bar also shows who last changed the current line and when. This needs Git on PATH and a trusted workspace. It appears after you move the cursor in a file. Click it to open the commit. Turn it off with `git.blame.statusBarItem.enabled` or **Git: Toggle Git Blame Status Bar Item**.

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

Press Ctrl+, for user settings. Search by label, `@id:` or `@modified`. Settings and Keyboard Shortcuts can be opened as editor tabs. **Open User Settings (JSON)** opens the profile’s `settings.json`. Changes through the UI preserve unrelated keys and comments in a valid settings file. Resolve an external edit or a dirty settings tab before saving the same settings through the UI. Use **Open Workspace Settings (JSON)** to edit project settings. Supported keys include `editor.fontSize`, `editor.tabSize`, `editor.insertSpaces`, `editor.detectIndentation`, `editor.lineNumbers`, `editor.minimap.enabled`, `editor.wordWrap`, `editor.renderWhitespace`, `editor.autoClosingBrackets`, `editor.guides.indentation`, `editor.colorDecorators`, `editor.inlineSuggest.enabled`, `editor.bracketPairColorization.enabled`, `editor.stickyScroll.enabled`, `editor.formatOnSave`, `files.exclude`, `search.exclude`, `files.eol`, `files.insertFinalNewline`, `files.trimFinalNewlines`, `workbench.editor.enablePreview` and `workbench.colorTheme`. The [reading aids](#reading-aids) and [scrolling](#scrolling) sections list more keys. Some keys have no row in the Settings editor, including those for scrolling, the Explorer and excluded files. Add them to `settings.json`. Unsupported settings are ignored, except for those passed to [language servers](#language-server-settings).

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

Use Ctrl+K then Ctrl+T to preview a theme. Enter accepts and Escape restores the previous theme. A theme also colors the status bar, activity bar, count badges, scrollbar marks and minimap. Its rules for colors from a language server (`semanticHighlighting` and `semanticTokenColors`) are applied. The built-in packs supply 19 color themes and 48 sets of language declarations from Code OSS. Some include snippets. Use **Extensions: Load Extension Folder** to point at a directory with a VS Code-style `package.json`, or place the directory in the profile’s `extensions` folder. Use **Extensions: Reload Contributions** after changing files.

To install a local package, drop a `.vsix` file on Bloodedit or run **Extensions: Install from VSIX**. Review the publisher ID, version and supported contributions. Enter confirms and Escape cancels. Bloodedit copies supported JSON theme, language, grammar and snippet files into the profile’s `vsix` folder. It skips activation scripts and commands, including those in mixed packages. It does not check publisher signatures. Use packages from sources you trust.

Open a newer package with the same extension ID to update it. Use **Uninstall** on the extension page to remove a package installed this way. Both actions move the previous data to `vsix-backups` in the profile. You can delete old backups there. Packages can be up to 32 MiB with at most 12 MiB of loaded JSON and 2 MiB per file. Theme includes must stay within the package.

Ctrl+Shift+X opens the local extension list. Filter with `@builtin Monokai`, `@installed`, `@disabled`, `@id:vscode.typescript` or `@category:snippets`. Select an entry to see its details and contributions. Click a theme in Features to apply it or click an entry in Snippets to copy its template. Disable and enable contributions for this profile from the gear menu. Disabling a pack does not remove its files. The editor retains its core language modes and default light and dark colors.

Language packs supply exact filenames, extensions, display names and comment markers. An exact filename wins over a suffix, and a longer suffix wins over a shorter one. An explicit editor language choice takes precedence. Use `@category:grammars` to see installed packs that contribute syntax rules. The native TextMate reader accepts JSON grammars, handles nested scopes, external includes, captures, begin/end and begin/while rules, and applies theme selectors. Run **Developer: Inspect Editor Tokens and Scopes** to inspect the token at the caret. Arrow keys move the inspection point. Click a value to copy it. Escape closes the inspector.

Tokenization runs within a bounded window, with up to 100 lines of earlier context on jumps. Lines longer than 8,192 bytes use the simpler native lexer. Lines above 20,000 bytes use a plain text renderer with a sparse index for navigation. Some Oniguruma expressions, recursive patterns, injections and style selectors are unsupported or approximated. Markdown uses its own highlighter. Bracket colors and some embedded languages can differ from VS Code. Names that only a VS Code extension defines, such as `lifetime` from rust-analyzer, keep their syntax color. Filename patterns, first-line detection rules, activation scripts and Marketplace installation are unsupported. The description shown in Details comes from the original manifest.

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

A language server that crashes is started again and receives the open files. After five crashes in three minutes it stays stopped until you choose **Start for Current File**. To see what a server printed, choose **Show Output** in its status menu or pick its name in the Output panel (Ctrl+Shift+U). Each language has one list, and the list remains after a crash.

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

The client supports diagnostics, document and workspace symbols, completion, hover, signature help, definition, declaration, implementation, type definition, references, call hierarchy, document links, formatting, rename and supported code actions when the server offers them. Optional `initializationOptions` are passed to the server at startup. The TypeScript example asks the project server to handle completions immediately, so auto-imports are available even during project loading.

### Language server settings

Language servers read `settings.json`. Changes apply without a restart. A folder in Restricted Mode contributes no settings.

| Language | Keys |
| --- | --- |
| TypeScript and JavaScript | `typescript.*`, `javascript.*` and `js/ts.*` for inlay hints, import and quote preferences, suggestions, formatting and hover length |
| Python | `python.*` and `pyright.*` |
| Rust | `rust-analyzer.*`, including `${workspaceFolder}`, `${userHome}` and `${env:NAME}` |

These values take precedence over `initializationOptions` in `language-servers.json`. Settings that only the VS Code extension itself reads have no effect. A workspace cannot set the TypeScript npm path or plugin paths.

Bloodedit finds a Python environment named `.venv` or `venv` in the folder, and then tries the `VIRTUAL_ENV` variable. Set `python.defaultInterpreterPath` or `python.pythonPath` to choose another interpreter. There is no command to pick an interpreter from a list.

On Windows, language servers also learn about files that change in closed folders, for example after `git checkout`. Use `files.watcherExclude` to leave out folders with generated files. Up to 16 folders are watched.

### Completion and hints

Ctrl+Space opens suggestions. The client requests details and documentation for the highlighted item. Accepting a suggestion can add imports or other related edits in the same file. Undo removes them along with the insertion, and snippet placeholders track the new positions. The client drops late responses after a caret or document change and ignores commands attached to items.

CodeLens shows labels above declarations when the running language server supports `textDocument/codeLens`. Click a reference or implementation count to open the inline location list. Bloodedit resolves visible rows on demand, handles refreshes, and rejects late replies. It displays other labels without forwarding server commands. The local `editor.action.showReferences` action can also open locations outside the workspace, such as library files.

`editor.codeLens` is on by default. Reference and implementation counts in `typescript-language-server` are opt-in. Choose **JS/TS** settings, or add the following options to `settings.json`.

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

Some servers need preferences before they send hints. For TypeScript, add these keys to `settings.json`. Use `javascript.inlayHints` for JavaScript.

```json
{
  "typescript.inlayHints.parameterNames.enabled": "all",
  "typescript.inlayHints.parameterTypes.enabled": true,
  "typescript.inlayHints.variableTypes.enabled": true,
  "typescript.inlayHints.functionLikeReturnTypes.enabled": true
}
```

The matching `preferences` in `initializationOptions` still work, for example `includeInlayParameterNameHints`.

Ctrl+. opens Quick Fix. Ctrl+Shift+R opens Refactor. Shift+Alt+O requests Organize Imports. Workspace edits are previewed before application. Arbitrary command-only fixes and unsolicited server requests to edit the workspace are declined.

### Definitions, references and calls

| Keys | Action |
| --- | --- |
| F12 | Go to the definition |
| Alt+F12 | Peek the definition: show it inside the current editor |
| Ctrl+K then F12, or Ctrl+Alt+click | Open the definition in the other editor group |
| Ctrl+F12 or Ctrl+Shift+F12 | Go to or peek implementations |
| Shift+F12 | Peek the references |
| Shift+Alt+F12 | List all references in the side bar |
| Shift+Alt+H | Peek the callers of a function |
| Shift+F10 | Open the editor menu, including **Peek** |

F12 on a declaration shows its references. Set `editor.gotoLocation.alternativeDefinitionCommand` to an empty string to stop this, or to another navigation command such as `editor.action.peekDefinition`. Similar settings exist for type definitions, declarations, implementations and references.

Files you reach this way can be outside the workspace, such as `lib.d.ts`, Python type stubs or the Rust standard library. Hover, F12, references and symbols keep working there. Rename, Format, Organize Imports and server quick fixes are off in those files. Opening such a file does not start a server for its folder or trust it.

The **References** view lists results by file. F4 and Shift+F4 step through them. You can dismiss a row or a file. The title buttons refresh, clear or collapse the list. Up to 50 earlier searches of this window can be run again after you clear the list, or with **References: Show History**. **References: Find All Implementations** needs a server that supports it.

The call hierarchy shows who calls a function. It needs a server that supports it. Press Shift+Alt+H again inside the peek to switch to the functions it calls. **Calls: Show Call Hierarchy** shows the same tree in the side bar. Press Enter or double-click to go to a call. Refresh the tree after you edit one of its files.

If the server can narrow a declaration and a single use down to just the use, Bloodedit jumps there. Run **Peek References** from F1 to see the full list. When the Blood server lacks a references provider, Bloodedit searches `*.blood` files for case-sensitive whole-word text matches. These can include comments and unrelated identifiers. For other languages without a server, Find All References looks only in the current file. The search respects ignored paths and uses current open buffers. Press Escape to cancel.

Place the cursor on a name and pause to see its uses in the active file. F7 and Shift+F7 cycle through them, wrapping at either end. Inside a diff these keys still step through changes. Language servers that support `textDocument/documentHighlight` can distinguish separate symbols with the same spelling. Where available, the TypeScript server’s `documentHighlights` request also distinguishes writes from reads. Without a provider, the editor highlights matching words. Set `editor.occurrencesHighlight` to `"off"` to disable this. Both `"singleFile"` and `"multiFile"` currently highlight the active file.

Hover over a name or press Ctrl+K then Ctrl+I for documentation. The popup wraps long code samples and Markdown. Scroll inside the popup or use Page Up and Page Down on a keyboard-opened hover. Adjust the text size with the plus and minus buttons. The copy button appears when you move onto the hover. Click a web or file link in the documentation to open it. Links that run commands and embedded images are inactive.

Ctrl+T combines workspace symbols from running providers and a local index. F8 and Shift+F8 step through problems across files, including files that are not open when the server reports them. Alt+F8 and Shift+Alt+F8 stay in the current file. The inline message shows the source, diagnostic code and related locations when available. Ctrl+Shift+M opens Problems. The list holds up to 5,000 problems from 500 files that are not open. The source setup turns off checks on save for Rust, so problems from `cargo check` appear only after you set `rust-analyzer.checkOnSave` to `true`.

In the References view, use Enter to open a result, or Ctrl+Enter to open it to the side. **Find File References** in Explorer looks for JavaScript and TypeScript importers using the configured TypeScript server or a lexical fallback. The fallback handles common relative imports, and can miss aliases, package exports and computed paths.

Without a server, the editor offers lexical highlighting, word completion, snippets, bracket diagnostics and JSON formatting. For small JavaScript and TypeScript files, it recognizes simple typed bindings, object literals, constructors and `for…of` loops over typed arrays. Member suggestions, hover and F12 can follow relative named imports to local object types and interfaces. It consults unsaved tabs first. Complex expressions, inherited types and project-wide type inference require a server. Use Ctrl+Space to trigger suggestions and press it again to toggle details.

F2 starts a rename. Without a language server this replaces matching identifiers in the current document and may include unrelated names. Enter applies the local rename. Ctrl+Enter opens **Refactor Preview** first. With a language server the editor always previews supported rename edits. Select an entry to compare it, use Space or its checkbox to include or omit it, and choose Apply or Discard. Linked code actions have locked checkboxes so edits stay together. Applied changes follow the same grouped undo rules as project replacements.

## Terminal, tasks and debugging

Use the terminal profile menu for available shells. Ctrl+\ splits a terminal when the terminal has focus. Ctrl+PageUp and Ctrl+PageDown switch sessions, Ctrl+F searches scrollback. A terminal owns a real pseudoterminal and shell process. Closing a running session ends that process.

While the terminal has the focus, shortcuts such as Ctrl+P, Ctrl+Shift+P, Ctrl+J, F6 and those that start with Ctrl+K still control the window. Other keys go to the shell. You cannot change this list with `terminal.integrated.commandsToSkipShell`.

Use `--terminal-log FILE` to read a VT transcript without starting a shell.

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

## Known gaps

These parts of VS Code are missing or work differently. Extension limits are described [above](#extensions-themes-snippets-and-keybindings).

* Outline, breadcrumbs and sticky headers find symbols in the text. They do not ask the language server, so they can miss or misplace some.
* Continued lines of wrapped text start at the left edge. There is no setting to indent them.
* **Zoom In** and **Zoom Out** change the size of the editor text. There is no zoom for the whole window.
* There are at most two editor groups, side by side.
* Scrolling moves by whole lines.
* The preview in a peek is for reading. Double-click it to edit the file in the editor.
* There is no type hierarchy.
* There is no **Go to Source Definition** for TypeScript and JavaScript.
* Links in the terminal are not clickable.
* Hovers, links and Ctrl+click do not work inside a side-by-side comparison. If you can edit the right side, its editor menu has **Go to Definition** and similar commands. They open the file first.
* Go to Symbol in Workspace lists only files in the workspace.
* Ctrl+D does nothing when the selected text is longer than 4,096 bytes.
* In high contrast themes, some borders are dimmer than in VS Code, and selected text in Dark High Contrast is white on white.
