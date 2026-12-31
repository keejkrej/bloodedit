// Compare complete TextMate scope paths at every non-whitespace character.
// Both tokenizers consume the same grammar objects and source files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import tm from 'vscode-textmate';
import onig from 'vscode-oniguruma';
import { languages } from './languages.mjs';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.join(root, 'out');
const base = path.resolve(process.argv[2] || path.join(root, '..', '..', 'refs', 'vscode'), 'extensions');
const exe = path.resolve(process.argv[3] || path.join(out,process.platform==='win32'?'scopes.exe':'scopes'));
fs.mkdirSync(out,{recursive:true});
await onig.loadWASM(fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')));
const available = new Map();
for (const name of fs.readdirSync(path.join(root,'desktop','assets','extensions'))) {
  const pkg = JSON.parse(fs.readFileSync(path.join(base,name,'package.json'),'utf8'));
  for(const g of pkg.contributes.grammars||[]) {
    if(g.path.endsWith('.json')) available.set(g.scopeName,path.join(base,name,g.path));
  }
}
const read = scope => available.has(scope) ? JSON.parse(fs.readFileSync(available.get(scope),'utf8')) : null;
const scopeNames = {
  python:'source.python',json:'source.json.comments',css:'source.css',html:'text.html.derivative',
  go:'source.go',rust:'source.rust',yaml:'source.yaml',sql:'source.sql',cpp:'source.cpp',
  java:'source.java',csharp:'source.cs',shell:'source.shell',tsx:'source.tsx',ts:'source.ts',
};
const temp = fs.mkdtempSync(path.join(out,'scope-inputs-'));
const results={};
try {
  const samples = languages(temp);
  samples['language-ts']=[path.join(here,'notes','src','outline.ts')];
  for (const [language,scope] of Object.entries(scopeNames)) {
    const lines=fs.readFileSync(samples['language-'+language][0],'utf8').replaceAll('\r\n','\n').split('\n');
    const grammars=[];
    const registry = new tm.Registry({
      onigLib:Promise.resolve({
        createOnigScanner:patterns=>new onig.OnigScanner(patterns),
        createOnigString:str=>new onig.OnigString(str),
      }),
      async loadGrammar(id) {
        const input = read(id);
        if(input) grammars.push(structuredClone(input));
        return input;
      },
    });
    const grammar=await registry.loadGrammar(scope);
    assert.ok(grammar && grammars[0].scopeName===scope,scope);
    const input=JSON.stringify({lines,grammars});
    const start=performance.now();
    const {status,stdout,stderr,error}=spawnSync(exe,[],{input,encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:16000000});
    const ms=Math.round(performance.now()-start);
    if(error) throw error;
    assert.equal(status,0,language+' native tokenizer exit '+status+' '+stderr);
    const {lines:actual,limited,refused}=JSON.parse(stdout);
    const errors=[];
    let state=tm.INITIAL,total=0,passed=0;
    for(const [i,line] of lines.entries()) {
      const row = grammar.tokenizeLine(line,state);
      state = row.ruleStack;
      const native=actual[i];
      let offset=0;
      for(const token of native) {
        assert.equal(token.lo,offset,language+' line '+(i+1));
        assert.ok(token.hi>token.lo);
        offset=token.hi;
      }
      assert.equal(offset,Buffer.byteLength(line));
      let col=0;
      let previous='';
      for(const ch of line) {
        const at=Buffer.byteLength(line.slice(0,col));
        const want=row.tokens.find(t=>t.startIndex<=col && t.endIndex>col)?.scopes.join(' ');
        const got=native.find(t=>t.lo<=at && t.hi>at)?.scopes.join(' ');
        if(ch.trim()) {
          total++;
          if(want===got) {passed++;previous='';}
          else if (want+' '+got!==previous) {
            errors.push({line:i+1,column:col+1,text:line.slice(col,col+24),want,got});
            previous=want+' '+got;
          }
        }
        col+=ch.length;
      }
    }
    registry.dispose();
    const percent=(100*passed/total).toFixed(2);
    console.log(language,percent+'%',passed+'/'+total,'refused',refused,'limited',limited.length,ms+'ms');
    results[language]={passed,total,refused,limited,errors};
  }
  fs.writeFileSync(path.join(out,'scopes.json'),JSON.stringify(results,null,2));
  for (const [name,r] of Object.entries(results)) {
    assert.equal(r.limited.length,0,name+' exceeded the tokenizer budget');
    assert.equal(r.passed,r.total,name+' scope mismatch. See out/scopes.json');
  }
} finally {
  if(path.dirname(temp)===out && path.basename(temp).startsWith('scope-inputs-')) fs.rmSync(temp,{recursive:true,force:true});
}
