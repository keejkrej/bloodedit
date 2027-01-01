// Compare the native editor with the actual Microsoft TypeScript buffer. No
// VS Code process, extension host, source patches or copied expected output.
import { buildSync } from 'esbuild';
import { foldChecks } from './folds.mjs';
import { mergeChecks } from './merge-api.mjs';
import { wordChecks } from './words.mjs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const checkout = path.resolve(process.argv[2] || path.join(os.homedir(), 'workspace', 'refs', 'vscode'));
const exe = path.resolve(process.argv[3] || path.join(root, 'out', process.platform === 'win32' ? 'parity.exe' : 'parity'));
const result = buildSync({
  stdin: {
    loader: 'ts',
    resolveDir: path.join(checkout, 'src', 'vs', 'editor', 'common'),
    contents: [
      "export { PieceTreeTextBufferBuilder } from './model/pieceTreeTextBuffer/pieceTreeTextBufferBuilder.ts';",
      "export { buildReplaceStringWithCasePreserved } from '../../base/common/search.ts';",
      "export { guessIndentation } from './model/indentationGuesser.ts';",
      "export { DefaultEndOfLine } from './model.ts';",
      "export { Range } from './core/range.ts';",
      "export { Selection } from './core/selection.ts';",
      "export { MergeConflictParser } from '../../../../extensions/merge-conflict/src/mergeConflictParser.ts';",
      "export { GuidesTextModelPart } from './model/guidesTextModelPart.ts';",
      "export { computeRanges } from '../contrib/folding/browser/indentRangeProvider.ts';",
      "export { DragAndDropCommand } from '../contrib/dnd/browser/dragAndDropCommand.ts';",
      "export { BlockCommentCommand } from '../contrib/comment/browser/blockCommentCommand.ts';",
      "export { Position } from './core/position.ts';",
      "export { WordOperations } from './cursor/cursorWordOperations.ts';",
      "export { getMapForWordSeparators } from './core/wordCharacterClassifier.ts';",
    ].join('\n'),
  },
  alias: { vscode: path.join(here,'merge-api.mjs') },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22',
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false } },
});
const { GuidesTextModelPart, computeRanges, MergeConflictParser, PieceTreeTextBufferBuilder, DefaultEndOfLine, Range, Selection, DragAndDropCommand, BlockCommentCommand, guessIndentation, buildReplaceStringWithCasePreserved,
  Position, WordOperations, getMapForWordSeparators } =
  await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));

let seed = 0x4e6f7465;
const rand = bound => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 0x100000000) * bound);
};
const pool = ['A', 'xy', '\n', '🙂', '\r\n', 'e\u0301', '\r', '👨‍👩‍👧‍👦', '\t', 'αλφα', '找', ' ', '·', 'مرحبا', '()[]', ''];
const generate = n => Array.from({length: n}, () => pool[rand(pool.length)]).join('');
const normalize = text => text.replace(/\r\n|\r/g, '\n');
const pos = p => ({line: p.lineNumber, column: p.column});
function point(buffer) {
  const line = rand(buffer.getLineCount()) + 1;
  const text = buffer.getLineContent(line);
  let column = rand(text.length + 1) + 1;
  if (column > 1 && /[\udc00-\udfff]/.test(text[column - 1] || '')) --column;
  return buffer.getOffsetAt(line, column);
}
function trace(source, crlf, count) {
  const builder = new PieceTreeTextBufferBuilder();
  for (let at = 0; at < source.length;) {
    const n = at === 0 ? 1 + rand(4) : 1 + rand(21);
    builder.acceptChunk(source.slice(at, at + n));
    at += n;
  }
  const { textBuffer: buffer, disposable } = builder.finish().create(crlf ? DefaultEndOfLine.CRLF : DefaultEndOfLine.LF);
  try {
    const normalized = buffer.getLinesContent().join('\n');
    const eol = buffer.getEOL() === '\r\n' ? 'CRLF' : 'LF';
    const guesses = [true, false].flatMap(spaces => [2,3,4,8].map(size => {
      const expected = guessIndentation(buffer, size, spaces);
      return {spaces, size, detected_spaces: expected.insertSpaces, detected_size: expected.tabSize};
    }));
    const steps = [];
    for (let i = 0; i < count; ++i) {
      const a = point(buffer), b = i % 3 ? a : point(buffer);
      const start = pos(buffer.getPositionAt(Math.min(a,b)));
      const end = pos(buffer.getPositionAt(Math.max(a,b)));
      const range = new Range(start.line, start.column, end.line, end.column);
      const removed = normalize(buffer.getValueInRange(range));
      const insert = generate(rand(9));
      buffer.applyEdits([{
        range, text: insert, identifier: null, forceMoveMarkers: false, isAutoWhitespaceEdit: false, _isTracked: false,
      }], false, false);
      const after = buffer.getLinesContent().join('\n');
      const probe = pos(buffer.getPositionAt(point(buffer)));
      const prefix = buffer.getValueInRange(new Range(1,1,probe.line,probe.column));
      const probe_byte = Buffer.byteLength(normalize(prefix));
      const units = buffer.getOffsetAt(probe.line,probe.column);
      steps.push({start, end, removed, insert, after, probe, probe_byte, units, length:buffer.getLength()});
    }
    return {source, crlf, normalized, eol, guesses, steps};
  } finally { disposable.dispose(); }
}
// The pinned builder currently duplicates a lone CR during _finish when
// there are no chunks yet. Reproduce the discrepancy and report it, but do
// not make duplicate line insertion part of the Blood editor contract.
const lone = trace('\r', true, 0);
if (lone.normalized !== '\n') {
  if (lone.normalized !== '\n\n' || lone.eol !== 'CRLF') throw new Error('Review lone-CR behavior');
  console.log('Known difference: the Code OSS builder turns a lone CR into two breaks. Bloodedit preserves one.');
}
const fixtures = ['', 'no newline', '\n', 'x\r', '\r\n', '\ufeffabc', '\ufeff\r\n🙂\nα\r',
  'a\rb\nc', 'a\r\nb\r\nc\n', '𐐷🇩🇪\n♀️', '漢字\nשלום', '\t\t    abc\n'];
const traces = Array.from({length: 48}, (_, i) =>
  trace(fixtures[i] ?? generate(50 + rand(200)), i % 2 === 1, 120));
// Compare eight default styles for each trace. Include the alignment and
// two-vs-four-space cases from the indentation guesser as well as mixed files.
for (const sample of ['const a = 1,\n      b = 2;', 'const🙂 a = 1,\n         b = 2;', 'a\n    b\n        c\n    d\n  e\nf',
        'x' + '\n'.repeat(10000) + '  last', '    ' + 'x'.repeat(65537) + '\n      b']) {
  traces.push(trace(sample, false, 0));
}
for (let i=0; i<250; i++) {
  const size=2+rand(7), lines=[];
  for (let j=0; j<80; j++) {
    const prefix = ['\t'.repeat(rand(5)), ' \t ', '\t   ', ' '.repeat(rand(12)), ' '.repeat(size*rand(5))];
    const text = ['const a = 1,', '🙂🦊 β = 2,', 'return value', '', '}', 'foo()', '漢字'];
    lines.push(prefix[rand(3) ? 4 : rand(5)] + text[rand(text.length)]);
  }
  traces.push(trace(lines.join(i%2 ? '\n':'\r\n'), i%2 === 0, 0));
}
const parts = ['','name','Name','NAME','myVar','MyVar','-','_','nAME','_opt','opt_','name_opt','First-NAME','CSS_STYLE',
  'CSS-Style','fooBarBaz','🙂name','Δelta','δΈΛΤΑ','Été','naïve','ŁÓDŹ','漢字','123','123Ab','Name-test_opt','x-Y_z','x-Y-Z','ab_cd_ef'];
const cases = parts.flatMap(source => parts.map(replacement => ({
  source, replacement, expected: buildReplaceStringWithCasePreserved([source], replacement),
})));
// Drive the actual command, then apply its tracked operations to the same
// upstream buffer. Check the post-edit selection, including empty comments.
function blockCase(source, open, close, from, to) {
  const builder = new PieceTreeTextBufferBuilder();
  builder.acceptChunk(source);
  const { textBuffer: buffer, disposable } = builder.finish().create(DefaultEndOfLine.LF);
  try {
    const start = pos(buffer.getPositionAt(from)), end = pos(buffer.getPositionAt(to));
    const selection = new Selection(start.line, start.column, end.line, end.column);
    const command = new BlockCommentCommand(selection, true, {getLanguageConfiguration: () => ({
      comments:{blockCommentStartToken:open, blockCommentEndToken:close},
    })});
    const operations = [];
    command.getEditOperations({
      getLanguageIdAtPosition: () => 'test',
      getLineContent: line => buffer.getLineContent(line),
      tokenization: { tokenizeIfCheap() {} },
    }, {
      addTrackedEditOperation(range,text) {
        operations.push({range,text,forceMoveMarkers:false,identifier:null,isAutoWhitespaceEdit:false,_isTracked:true});
      },
    });
    const output = buffer.applyEdits(operations, false, true);
    const after = command.computeCursorState(buffer, {getInverseEditOperations: () => output.reverseEdits});
    return {source, open, close, start, end, expected: buffer.getLinesContent().join('\n'),
      anchor: pos(after.getSelectionStart()), caret: pos(after.getPosition())};
  } finally { disposable.dispose(); }
}
const blocks = [];
for (const [open,close] of [['/*','*/'],['<!--','-->'],['--[[',']]'],['<#','#>'],['"""','"""']]) {
  for (const body of ['', 'a', 'Hi', '🙂', '\tλ', 'e\u0301, 你好', 'abc\ndef', '\n  🌈\n', 'a + b\n  x\n  y']) {
    for (const mode of [0,1,2]) {
      const prefix = '  k = ', suffix = ' + 2';
      const left = [ '', open+' ', open ][mode], right = [ '', ' '+close, close ][mode];
      const text = prefix + left + body + right + suffix;
      const lo = prefix.length + left.length, hi = lo + body.length;
      for(const [a,b] of [[lo,hi],[hi,lo],[lo,lo],[hi,hi],[prefix.length,hi+right.length],[0,text.length]]) {
        blocks.push(blockCase(text, open, close, a, b));
      }
    }
  }
}
const revision = spawnSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], {encoding: 'utf8', windowsHide:true});
// Compare both text and selection against the real drag command. Only
// dispatch targets accepted by the controller, including copy on a boundary.
function dragCase(source, a, b, target, copy) {
  const builder = new PieceTreeTextBufferBuilder();
  builder.acceptChunk(source);
  const { textBuffer: buffer, disposable } = builder.finish().create(DefaultEndOfLine.LF);
  try {
    const start = pos(buffer.getPositionAt(a)), end = pos(buffer.getPositionAt(b));
    const selection = new Selection(start.line, start.column, end.line, end.column);
    const destination = buffer.getPositionAt(target);
    const command = new DragAndDropCommand(selection, destination, copy);
    const operations = [];
    command.getEditOperations({getValueInRange: range => buffer.getValueInRange(range,1)}, {
      addEditOperation(range,text) {
        operations.push({range,text,forceMoveMarkers:false,identifier:null,isAutoWhitespaceEdit:false,_isTracked:false});
      },
    });
    buffer.applyEdits(operations, false, true);
    const after = command.computeCursorState(buffer, {});
    return {source, start, end, destination:pos(destination), copy, expected: buffer.getLinesContent().join('\n'),
      anchor: pos(after.getSelectionStart()), caret: pos(after.getPosition())};
  } finally { disposable.dispose(); }
}
const drags = [];
for(const text of ['ABcd', 'a\nb\nc', '1α🙂\nxy', 'A\n\nB\te', 'a\r\nb\r\ncd', '\n汉字\nν\n', '🙂🧪\n123\n']) {
  const source = normalize(text);
  const boundaries = [0];
  for (const point of source) boundaries.push(boundaries.at(-1) + point.length);
  for(const a of boundaries) for(const b of boundaries) {
    if (a === b) continue;
    for(const to of boundaries) for(const copy of [false,true]) {
      const lo = Math.min(a,b), hi = Math.max(a,b);
      if (to < lo || to > hi || (copy && (to === lo || to === hi))) {
        drags.push(dragCase(source, a, b, to, copy));
      }
    }
  }
}
const words = wordChecks(WordOperations, {getMapForWordSeparators}, Position, Selection);
console.log('Code OSS', revision.stdout.trim());
const checked = spawnSync(exe, [], {
  input: JSON.stringify({traces,cases,blocks,drags,words:words.checks,word_drags:words.drags,folds:foldChecks(computeRanges,GuidesTextModelPart),merges:mergeChecks(MergeConflictParser)}), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true,
});
if (checked.error) throw checked.error;
process.stdout.write(checked.stdout);
process.stderr.write(checked.stderr);
if (checked.status !== 0) {
  const match = /Trace (\d+)(?:, edit (\d+))?/.exec(checked.stderr);
  if (match) {
    const {steps, ...initial} = traces[+match[1]];
    const k = +match[2];
    console.error(Number.isNaN(k) ? initial : {before: steps[k-1]?.after ?? initial.normalized, ...steps[k]});
  }
  process.exitCode = 1;
}
