// Word stops, word deletion and double-click drags from the upstream
// WordOperations with the default wordSeparators of Windows.
const START = 0, START_FAST = 1, END = 2;
const samples = ['', 'one two', '  foo.bar_1 += $x;\n\n  end', 'a.b.c->d::e', 'const [a, b] = call(x?.y, "z");\n\t\treturn 1;  \n',
  'x  \n   \n  y', '()[]{} -- ++', '找到 αλφα.βeta 🙂🙂 e\u0301-x', '\t \tif (!done) { }', 'http://a-b.c/d?e=f#g', '...a', 'a...', '- a -b- c',
  'non\u00a0breaking space\u3000wide', '@decorator(name="x")\ndef _f(self): pass'];

export function wordChecks(ops, classifier, Position, Selection) {
  const separators = classifier.getMapForWordSeparators('`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/?', []);
  const config = {wordSeparators: '`~!@#$%^&*()-=+[{]}\\|;:\'",.<>/?', wordSegmenterLocales: []};
  const flat = p => ({line: p.lineNumber, column: p.column});
  const checks = [], drags = [];
  for (const source of samples) {
    const lines = source.split('\n');
    const model = {
      getLineCount: () => lines.length,
      getLineContent: n => lines[n - 1],
      getLineMaxColumn: n => lines[n - 1].length + 1,
    };
    const points = [];
    lines.forEach((text, i) => {
      for (let column = 1; column <= text.length + 1; ++column) {
        if (!/[\udc00-\udfff]/.test(text[column - 1] || '')) points.push(new Position(i + 1, column));
      }
    });
    for (const at of points) {
      const ctx = {
        wordSeparators: separators, model, selection: Selection.fromPositions(at), whitespaceHeuristics: true,
        autoClosingDelete: 'never', autoClosingBrackets: 'never', autoClosingQuotes: 'never',
        autoClosingPairs: {autoClosingPairsOpenByEnd: new Map()}, autoClosedCharacters: [],
      };
      const back = ops.deleteWordLeft(ctx, START), forward = ops.deleteWordRight(ctx, END);
      checks.push({
        source, at: flat(at),
        left: flat(ops.moveWordLeft(separators, model, at, START_FAST, false)),
        several: flat(ops.moveWordLeft(separators, model, at, START_FAST, true)),
        right: flat(ops.moveWordRight(separators, model, at, END)),
        back: flat(back ? back.getStartPosition() : at),
        forward: flat(forward ? forward.getEndPosition() : at),
      });
      const first = ops.word(config, model, null, false, at);
      for (const to of points) {
        const next = ops.word(config, model, first, true, to).selection;
        drags.push({
          source, start: flat(first.selection.getStartPosition()), end: flat(first.selection.getEndPosition()), destination: flat(to),
          anchor: flat(next.getSelectionStart()), caret: flat(next.getPosition()),
        });
      }
    }
  }
  return {checks, drags};
}
