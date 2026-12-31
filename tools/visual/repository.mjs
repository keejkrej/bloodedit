// A private fixture with identical branch and commit metadata for the two
// native workbenches. Never initialize or change an existing directory.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const here = path.dirname(fileURLToPath(import.meta.url));
export function repository(parent, conflict = false) {
  const folder = path.join(parent, 'notes');
  fs.mkdirSync(folder);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.toUpperCase().startsWith('GIT_')));
  Object.assign(env, {
    GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:path.join(parent,'empty.gitconfig'),
    GIT_AUTHOR_NAME:'Morgan Bell', GIT_AUTHOR_EMAIL:'morgan@example.invalid',
    GIT_COMMITTER_NAME:'Morgan Bell', GIT_COMMITTER_EMAIL:'morgan@example.invalid',
    GIT_AUTHOR_DATE:'2025-11-06T09:00:00Z', GIT_COMMITTER_DATE:'2025-11-06T09:00:00Z',
  });
  const exec = args=>spawnSync('git',args,{cwd:folder,env,windowsHide:true,encoding:'utf8'});
  if(exec(['--version']).error?.code==='ENOENT') return false;
  function git(...args) {
    const result = exec(args);
    if(result.status!==0) throw result.error || Error(result.stderr);
  }
  git('init','--initial-branch=main','--template=','-q');
  git('config','core.autocrlf','false');
  const source = path.join(here,'notes');
  fs.cpSync(source,folder,{recursive:true,filter:f=>path.basename(f)!=='.git'});
  const tracked = path.join(folder,'src','outline.ts');
  if (conflict) {
    const sourceText = fs.readFileSync(tracked,'utf8').replaceAll('\r\n', '\n');
    git('add','--','.');
    git('commit','-qm','Set up the notes project');
    git('checkout','-qb','sorting');
    fs.writeFileSync(tracked, sourceText.replace("'Inbox'", "'Unsorted'").replace('b.updated - a.updated', 'a.title.localeCompare(b.title)'));
    git('commit','-qam','Sort notes alphabetically');
    git('checkout','-q','main');
    fs.writeFileSync(tracked, sourceText.replace("'Inbox'", "'Other'").replace('b.updated - a.updated', 'a.updated - b.updated'));
    git('commit','-qam','List the oldest notes first');
    const result = exec(['merge','--no-commit','--no-ff','sorting']);
    if (result.status !== 1 || fs.readFileSync(tracked,'utf8').split('<<<<<<< HEAD').length!==3)
      throw Error('Expected two unmerged changes in the synthetic Git fixture. ' + result.stderr);
    return true;
  }
  fs.copyFileSync(path.join(here,'before','outline.ts'),tracked);
  git('add','--','.gitignore','package.json','tsconfig.json','src/types.ts');
  git('commit','-qm','Set up the notes project');
  git('add','--','src/outline.ts');
  git('commit','-qm','Group notes by tag');
  git('branch','outline');
  git('add','--','test');
  git('commit','-qm','Cover empty notebooks');
  git('add','--','README.md');
  git('commit','-qm','Document the outline API');
  fs.copyFileSync(path.join(source,'src','outline.ts'),tracked);
  fs.appendFileSync(path.join(folder,'README.md'),'\nSee the [tests](./test/outline.test.ts) for examples.\n');
  git('add','--','README.md');
  fs.writeFileSync(path.join(folder,'src','filter.ts'),'export const visible = (archived: boolean) => !archived;\n');
  return true;
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if (!repository(path.resolve(process.argv[2]),process.argv[3]==='merge')) throw Error('Git is required for the native Source Control reference');
}
