// Feed the checked-out Code OSS indentation provider the minimal text model
// it consumes. Include unbalanced marker regions and tabs after spaces.
export function foldChecks(computeRanges, GuidesTextModelPart) {
  let seed = 0x032457ff;
  const rand = limit => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 6) % limit;
  };
  const markers = {start:/^\s*\/\/\s*#?region\b/,end:/^\s*\/\/\s*#?endregion\b/};
  const pool = ['','  ','\t','','\t ',' \t','    ','      ','        ','\t\t'];
  const tokens = ['','','line','return α','🌏','() => {','next','}', 'x', '//#region one', '// endregion', '//#endregion', '// region'];
  const fixtures = [
    ['top','  x','','','end'],
    ['top','  a','  child','    inner','  b',''],
    ['// region', 'hello', '  a', '// endregion'],
    ['// region','// region','   hello', '// endregion','', '// endregion'],
    ['top', '    // region', '   ', '// endregion', '   next'],
    ['    ','// region', 'x','  x','', '\t','  ', ''],
  ];
  for (let i=0; i<128; i++) fixtures.push(Array.from({length:rand(90)+1},()=>pool[rand(pool.length)]+tokens[rand(tokens.length)]));
  const tests=[];
  for(const lines of fixtures) for(const offside of [false,true]) for(const marked of [false,true]) for(const limit of [5,5000]) {
    const tabSize=[2,3,4,8][rand(4)];
    const model = { getLineCount:()=>lines.length, getLineContent:n=>lines[n-1],getOptions:()=>({tabSize, indentSize:tabSize}),getLanguageId:()=>'sample' };
    const result = computeRanges(model,offside,marked ? markers : undefined,{limit,update(){}});
    const ranges = Array.from({length:result.length},(_,i)=>({first:result.getStartLineNumber(i),last:result.getEndLineNumber(i)}));
    const part = new GuidesTextModelPart(model,{getLanguageConfiguration:()=>({foldingRules:{offSide:offside}})});
    const levels = part.getLinesIndentGuides(1,lines.length);
    const line=1+rand(lines.length), first=1+rand(line), last=line+rand(lines.length-line+1);
    const {startLineNumber:a,endLineNumber:b,indent} = part.getActiveIndentGuide(line,first,last);
    part.dispose();
    tests.push({levels,line,first,last,a,b,indent,source:lines.join('\n'),tabSize,offside,limit,opening:marked?markers.start.source:'',closing:marked?markers.end.source:'',ranges});
  }
  return tests;
}
