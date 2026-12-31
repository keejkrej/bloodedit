// Only loaded by the temporary VS Code reference window. Derive proposed
// text exclusively from previously written lines in this fixture.
const vscode = require('vscode');

exports.activate = context => {
  context.subscriptions.push(vscode.languages.registerInlineCompletionItemProvider('typescript', {
    provideInlineCompletionItems(document, pos) {
      const prefix = document.lineAt(pos.line).text.slice(0, pos.character);
      if (!prefix.trim() || pos.character !== document.lineAt(pos.line).text.length) return [];
      const lines = new Set();
      for (let i = pos.line - 1; i >= 0; i--) {
        const candidate = document.lineAt(i).text.trimStart();
        if (candidate.startsWith(prefix) && candidate !== prefix) lines.add(candidate);
      }
      return [...lines].map(text => new vscode.InlineCompletionItem(text, new vscode.Range(pos.line, 0, pos.line, pos.character)));
    },
  }));
};
