// Copy declarative themes, snippets, icons, grammars and language associations from the Microsoft Code OSS repo.
// No extensions, activation scripts, services or package hooks are executed.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const from = path.resolve(process.argv[2] ?? path.join(os.homedir(), 'workspace', 'refs', 'vscode'), 'extensions');
const to = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../desktop/assets/extensions');
const require = createRequire(new URL('./visual/package.json',import.meta.url));
fs.copyFileSync(path.join(from,'..','ThirdPartyNotices.txt'),path.join(to,'../../../docs/licenses/vscode-third-party.txt'));
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const ids = ['theme-defaults','theme-abyss','theme-kimbie-dark','theme-monokai','theme-monokai-dimmed',
  'theme-quietlight','theme-red','theme-solarized-dark','theme-solarized-light','theme-tomorrow-night-blue',
  'bat','clojure','coffeescript','cpp','csharp','css','dart','diff','docker','dotenv','fsharp','go',
  'groovy','handlebars','hlsl','html','ini','java','javascript','json','julia','latex','less','log',
  'lua','make','markdown-basics','objective-c','perl','php','powershell','prompt-basics','pug','python','r','razor',
  'restructuredtext','ruby','rust','scss','shaderlab','shellscript','sql','swift','typescript-basics',
  'vb','xml','yaml'];
const media = path.resolve(from, '../src/vs/workbench/contrib/extensions/browser/media');
for (const asset of ['theme-icon.png', 'language-icon.svg']) {
  fs.copyFileSync(path.join(media, asset), path.join(to,'..',asset));
}
for (const id of ids) {
  const root = path.join(from, id);
  const pkg = read(path.join(root, 'package.json'));
  const {name, publisher, version, license} = pkg;
  if (publisher !== 'vscode' || license !== 'MIT') throw new Error('Review attribution for ' + id);
  const nls = read(path.join(root, 'package.nls.json'));
  const localize = x => /^%[^%]+%$/.test(x) ? nls[x.slice(1,-1)] : x;
  const contributes = {};
  if (pkg.contributes.themes) contributes.themes = pkg.contributes.themes.map(t => ({...t,label:localize(t.label)}));
  if (pkg.contributes.snippets) contributes.snippets = pkg.contributes.snippets;
  const dest = path.join(to,id);
  fs.mkdirSync(dest, {recursive:true});
  for (const kind of Object.keys(contributes)) {
    const source = path.join(root,kind);
    for(const entry of fs.readdirSync(source,{withFileTypes:true})) {
      if(!entry.isFile() || !/\.(json|code-snippets)$/.test(entry.name)) continue;
      const data = fs.readFileSync(path.join(source,entry.name),'utf8').replaceAll('\r\n','\n');
      fs.mkdirSync(path.join(dest,kind),{recursive:true});
      fs.writeFileSync(path.join(dest,kind,entry.name),data);
    }
  }
  if (pkg.contributes.grammars) {
    contributes.grammars = [];
    for (const spec of pkg.contributes.grammars) {
      const file = spec.path.replace(/^\.\//,'');
      if(!/^syntaxes\/[\w.+() -]+(?:\.tmLanguage|\.json)$/.test(file)) throw Error(file);
      const text = fs.readFileSync(path.join(root,file),'utf8').replaceAll('\r\n','\n');
      const target = file.endsWith('.json') ? file : file+'.json';
      const source = file.endsWith('.json') ? text :
        JSON.stringify(require('vscode-textmate').parseRawGrammar(text,file),null,2)+'\n';
      const raw = JSON.parse(source);
      if (raw.scopeName !== spec.scopeName) throw Error('Grammar scope mismatch in '+file);
      fs.mkdirSync(path.join(dest,'syntaxes'),{recursive:true});
      fs.writeFileSync(path.join(dest,target),source);
      contributes.grammars.push({...spec,path:'./'+target});
    }
  }
  if (pkg.contributes.languages) {
    contributes.languages = pkg.contributes.languages.map(({id,aliases,extensions,filenames,configuration})=>{
      if(configuration) {
        const fname = path.basename(configuration);
        if (!/^[\w.-]+\.json$/.test(fname) || path.dirname(configuration) !== '.') throw Error(configuration);
        fs.writeFileSync(path.join(dest,fname), fs.readFileSync(path.join(root,fname),'utf8').replaceAll('\r\n','\n'));
      }
      return {id,aliases,extensions,filenames,configuration};
    });
  }
  const manifest = { name,displayName:localize(pkg.displayName),description:localize(pkg.description),publisher,version,license,contributes };
  fs.writeFileSync(path.join(dest,'package.json'),JSON.stringify(manifest,null,2)+'\n');
}
