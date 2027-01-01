# Bloodedit notices

Bloodedit is an independent editor. It is not published by Microsoft or Anomaly. Visual Studio Code, VS Code and the names of the projects below belong to their respective owners.

## Code OSS

The editor behavior and workbench are based on [Microsoft’s Code OSS source](https://github.com/microsoft/vscode/tree/ad79150669ec7bdb26575cddb46783b9c3595d87). Copyright © 2015–present Microsoft Corporation. See the [MIT license](docs/licenses/vscode.txt).

* The text model, editing commands, indentation detection, search and replacement algorithms have been adapted to Blood. The differential tests use a separate Code OSS checkout.
* The implementation also adapts the behavior of Code OSS multi-cursor selection, text drag and drop, merge conflict parsing and resolution (`extensions/merge-conflict`), the three-way merge editor (`workbench/contrib/mergeEditor`), language settings and file association precedence (`configurationModels.ts` and `languagesAssociations.ts`), TypeScript CodeLens filtering (`referencesCodeLens.ts`), inline location previews and reference navigation (`referencesModel.ts` and `goToSymbol.ts`), problem navigation (`gotoErrorWidget.ts` and `markerNavigationService.ts`), inlay hint layout, line and block comments, indentation guessing, folding (`indentRangeProvider.ts`, `foldingRanges.ts` and `foldingModel.ts`), indentation guides (`guidesTextModelPart.ts`), partial acceptance of inline suggestions, case-preserving replacement, line and offset navigation, search match previews, image zoom, and the Quick Diff widget.
* Reading and navigation follow Code OSS for link detection (`linkComputer.ts`), definition previews (`goToDefinitionAtPosition.ts`), what F12 does on a declaration (`goToCommands.ts`), scrolling to a target (`viewLines.ts`), navigation history (`textEditorPane.ts` and `historyService.ts`), cursor undo (`cursorUndo.ts`), word movement (`cursorWordOperations.ts`), scrollbar and minimap marks (`decorationsOverviewRuler.ts` and `minimap.ts`) and the default colors of tokens from language servers (`tokenClassificationRegistry.ts`).
* Workbench behavior follows Code OSS for file ranking (`fuzzyScorer.ts`), command matching (`filters.ts`), name sorting (`comparers.ts`), folder names on tabs (`labels.ts`), Explorer decorations and line authors (`decorationProvider.ts` and `blame.ts` in `extensions/git`), TypeScript settings (`fileConfigurationManager.ts` and `readUnifiedConfig` in `extensions/typescript-language-features`) and combining file change events (`EventCoalescer` in `watcher.ts`). See the [Code OSS source](https://github.com/microsoft/vscode/tree/ad79150669ec7bdb26575cddb46783b9c3595d87/src/vs) and [Microsoft license](docs/licenses/vscode.txt) for the corresponding implementations.
* The workbench uses layout metrics, command identifiers, shortcuts, colors, file icon mappings and strings derived from Code OSS. The native controls, rendering and event handling are implemented in Blood.
* The built-in language configurations, color themes and snippet files under [desktop/assets/extensions](desktop/assets/extensions) come from the corresponding MIT-licensed Code OSS extensions. The manifests contain a localized subset of the original contributions, with activation code omitted. The [theme icon](desktop/assets/theme-icon.png) and [language icon](desktop/assets/language-icon.svg) come from [the Code OSS Extensions UI](https://github.com/microsoft/vscode/tree/ad79150669ec7bdb26575cddb46783b9c3595d87/src/vs/workbench/contrib/extensions/browser/media).

The JSON TextMate grammars are sourced from the corresponding Code OSS extensions at the revision above. The original source references and version information are preserved where present. The JavaScript regular expression grammar is converted from its property list to JSON. See [Code OSS third-party notices](docs/licenses/vscode-third-party.txt) for the upstream grammar authors and license terms. The complete upstream notice file also covers components outside this distribution.

## Icon fonts

[Codicons](https://github.com/microsoft/vscode-codicons), copyright Microsoft Corporation, version 0.0.46-62, are distributed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The [license text](docs/licenses/codicons.txt) and [code license](docs/licenses/codicons-code.txt) are included. Bloodedit uses the original Codicon font, a generated glyph lookup table and a recolored, scaled rendering of the flame glyph for the Windows application icon.

[Seti UI](https://github.com/jesseweed/seti-ui/tree/2d6c5e68b4ded73c92dac291845ee44e1182d511), copyright © 2014 Jesse Weed, is used under the [MIT license](docs/licenses/seti.md). The Seti font in Code OSS was converted from WOFF to TrueType for the native font loader. The file icon lookup table is generated from the Code OSS Seti theme.

## Blood

Built with [Blood 0.0.26](https://github.com/anomalyco/blood/tree/5e39bf1df33b6f948a10ad29dc8060682bf0233d), copyright © 2026 Anomaly. See the [MIT license](docs/licenses/blood.txt), [third-party notices](docs/licenses/blood-third-party.md) and [Unicode license](docs/licenses/unicode.txt).

The optional VS Code comparison tools run separately. No Microsoft desktop or web distribution is included in Bloodedit.
