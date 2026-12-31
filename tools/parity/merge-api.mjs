// The text-only part of the VS Code extension API used by mergeConflictParser.
export class Position {
  constructor(line,character) { Object.assign(this,{line,character}); }
  isEqual(other) { return this.line === other.line && this.character === other.character; }
}

export class Range {
  constructor(start,end) { Object.assign(this,{start,end}); }
}

export function textDocument(source) {
  const values = source.split('\n');
  const offsets = [];
  let pos = 0;
  const lines = values.map((value,i) => {
    offsets.push(pos);
    const start = new Position(i,0);
    const end = new Position(i,value.length);
    const next = i+1 === values.length ? end : new Position(i+1,0);
    pos += value.length+1;
    return {
      text: value, isEmptyOrWhitespace: !value.trim(),
      range: new Range(start,end), rangeIncludingLineBreak: new Range(start,next),
    };
  });
  const offsetAt = point => offsets[point.line]+point.character;
  return {lineCount:lines.length, lineAt:i=>lines[i], offsetAt,
    getText:range=>source.slice(offsetAt(range.start),offsetAt(range.end))};
}

export function mergeChecks(parser) {
  const checks=[];
  function exercise(source) {
    for(let choice=0; choice<3; choice++) {
      const doc=textDocument(source);
      const conflicts=parser.scanDocument(doc,{});
      const changes=[];
      for(const entry of conflicts) entry.applyEdit(choice,doc,{
        replace(range,value) { changes.push({range,value}); },
      });
      let result=source;
      for(const change of changes.reverse()) {
        result=result.slice(0,doc.offsetAt(change.range.start))+change.value+result.slice(doc.offsetAt(change.range.end));
      }
      checks.push({source,choice,count:conflicts.length,expected:result});
    }
  }
  const contents=['','\n','\n\n','  \n','one\n','空白 α😀\n','x\ny\n','é\n|\n'];
  for(const a of contents) for(const b of contents)
    for(const ancestor of ['','||||||| old\nbase\n','||||||| a\none\n||||||| b\ntwo\n'])
      for(const end of ['','\n','\nlast\n','\n<<<<<<< left\nsecond\n=======\nright\n>>>>>>> other\n'])
        exercise('prefix\n<<<<<<< HEAD\n'+a+ancestor+'=======\n'+b+'>>>>>>> incoming'+end);
  for(const item of [
    'no changes','<<<<<<<\n=======\n>>>>>>>',
    '<<<<<<< a\n>>>>>>> b\n<<<<<<< c\n=======\n>>>>>>> d',
    '<<<<<<< a\n======= \n>>>>>>> b',
    '<<<<<<< a\n=======\n<<<<<<< b\n=======\n>>>>>>> b\n>>>>>>> a',
    '  <<<<<<< a\n=======\n>>>>>>> b',
    '<<<<<<< a\n=======\n>>>>>>> b\n<<<<<<< c\n=======\n',
    '<<<<<<< a\n=======\n>>>>>>> b\n<<<<<<< c\n<<<<<<< d\n=======\n>>>>>>> e',
  ]) exercise(item);
  return checks;
}
