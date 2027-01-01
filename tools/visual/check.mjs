// Render actual Blood workbench windows and compare like-for-like pixel regions.
// Run reference.mjs first to enable the optional VS Code browser comparison.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { languages } from './languages.mjs';
import { mediaChecks, palette } from './media.mjs';
import { repository } from './repository.mjs';
import { setupResources } from './resources.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.join(root, 'out', 'visual');
const fixture = path.join(here, 'notes');
const file = path.join(fixture, 'src', 'outline.ts');
const exe = path.resolve(process.argv[2] ?? path.join(root, 'out', process.platform === 'win32' ? 'bloodedit.exe' : 'bloodedit'));
fs.mkdirSync(out, { recursive: true });

// Use a throwaway repository so the change decoration compares a real
// worktree with its index. None of the developer's Git settings are needed.
const temp = fs.mkdtempSync(path.join(out, 'fixture-'));
function cleanFixture() {
  if (!fs.existsSync(temp)) return;
  if(path.dirname(fs.realpathSync(temp))!==fs.realpathSync(out)||!path.basename(temp).startsWith('fixture-')||fs.lstatSync(temp).isSymbolicLink()) throw Error('Unexpected fixture path');
  fs.rmSync(temp,{recursive:true});
}
process.once('exit', cleanFixture);
const repo = path.join(temp,'notes');
const tracked = path.join(repo,'src','outline.ts');
const typeTest = path.join(temp,'typography');
const typeFile = path.join(typeTest,'font.txt');
fs.mkdirSync(path.join(typeTest,'.vscode'),{recursive:true});
fs.writeFileSync(typeFile, '00000000000000000000\niiiiiiiiiiiiiiiiiiii\nWWWWWWWWWWWWWWWWWWWW\n01234567890123456789');
fs.writeFileSync(path.join(typeTest,'.vscode','settings.json'),JSON.stringify({
  'editor.fontFamily':"Arial, 'Courier New', monospace", 'editor.lineHeight':28,
}));
const hasGit = repository(temp);
const mergeParent = path.join(temp,'merge');
const mergeRepo = path.join(mergeParent,'notes');
const mergeSource = path.join(mergeRepo,'src','outline.ts');
const mergeViews = ['merge-conflicts','merge-current','merge-compare','merge-source','merge-editor','merge-incoming','merge-both','merge-next','merge-resolved'];
if(hasGit) {
  fs.mkdirSync(mergeParent);
  repository(mergeParent,true);
}
// Recorded input exercises the native VT renderer without running a user profile.
const transcript = path.join(temp,'cmd.ansi');
const listing = path.join(temp,'files.ansi');
const win = process.platform==='win32';
const version = win ? spawnSync('cmd.exe',['/D','/Q','/C','ver'],{windowsHide:true,encoding:'utf8'}).stdout.trim() : process.platform;
fs.writeFileSync(transcript,version+'\r\n\r\n'+fixture+'>');
fs.writeFileSync(listing,'\x1b[36mnotes\x1b[0m $ ls\r\n'+fs.readdirSync(fixture).join('\r\n')+'\r\n');
const photos=path.join(temp,'media','notes');
fs.cpSync(fixture, photos, {recursive:true});
const {img:photo,vector,notes:assets}=mediaChecks(photos);
const code=path.join(temp,'languages','notes');
fs.cpSync(fixture,code,{recursive:true});
const resources = path.join(temp,'resources','notes');
fs.cpSync(fixture,resources,{recursive:true});
setupResources(resources);
const typed = path.join(resources,'src','outline.ts');
const viewFile = path.join(resources,'test','report.view');
const resourceViews = {
  'resource-typescript':['-g',typed+':14:15'],
  'language-mode':['-g',typed+':14:15','--view','language-mode'],
  'language-mode-filter':['-g',typed+':14:15','--view','language-mode','--query','python'],
  'resource-association':[typed,viewFile],
  'resource-associate':[typed,viewFile,'--view','resource-associate'],
  'resource-language':[typed,viewFile,'--view','resource-language'],
  'resource-settings':[typed,viewFile,'--view','settings','--query','@lang:typescript '],
};
const scenarios = {
  ...resourceViews,
  ...languages(code),
  'inspect-scopes':['-g',path.join(code,'test','report.py')+':9:9','--view','inspect-scopes'],
  image: [photo],
  svg: [vector],
  'svg-source': [vector,'--view','svg-source'],
  'color-picker': [vector,'--view','color-picker'],
  'svg-zoom': [vector,'--view','image','--query','500'],
  'markdown-images': [assets,'--view','markdown'],
  'markdown-images-scroll': [assets,'--view','markdown','--query','510'],
  'image-zoom': [photo, '--view', 'image', '--query', '150'],
  'image-crop': [photo, '--view', 'image', '--query', '500'],
  dark: [file], light: [file,'--light'], commands: [file,'--view','commands'],
  workspace: [path.join(here, 'notes.code-workspace'),file],
  ...(win ? {'editor-font':['-g',typeFile+':4:21']} : {}),
  ...(hasGit ? {change:[tracked,'--view','change'],source:[tracked,'--view','source'],
    'source-menu':[tracked,'--view','source-menu'], 'source-history':[tracked,'--view','source-history'],
    'source-diff':[tracked,'--view','source-diff'], branches:[tracked,'--view','branches']} : {}),
  terminal: [file,'--view','terminal','--terminal-log',transcript],
  'terminal-split': [file,'--terminal-log',transcript,'--terminal-log',listing],
  'terminal-find': [file,'--terminal-log',listing,'--view','terminal','--query','src'],
  'quick-fix': [file,'--view','quick-fix'],
  notifications: [file,'--view','notifications'],
  'explorer-menu': [file,'--view','explorer-menu'],
  'editor-menu': [file,'--view','editor-menu'],
  'tab-menu': [file,'--view','tab-menu'],
  menu: [file,'--view','menu'],
  'selection-menu': [file,'--view','selection-menu'],
  'markdown-source': [file,path.join(fixture,'README.md'),'--view','markdown-source'],
  'markdown-side': [file,path.join(fixture,'README.md'),'--view','markdown-side'],
  markdown: [file,path.join(fixture,'README.md'),'--view','markdown'],
  switcher: [file,path.join(fixture,'README.md'),'--view','switcher'],
  goto: [file,'--view','goto'],
  'peek-definition': ['-g',file+':5:13','--view','peek-definition'],
  'peek-references': ['-g',file+':15:24','--view','peek-references'],
  'goto-line': [file,'--view','goto','--query','15:23'],
  'goto-offset': [file,'--view','goto','--query',':-116'],
  empty: ['--view','empty'],
  recent: [file,path.join(fixture,'README.md'),'--view','recent'],
  walkthrough: ['--view','walkthrough'],
  multicursor: [file,'--view','multicursor'],
  manage: [file,'--view','manage'], accounts: [file,'--view','accounts'], profiles: [file,'--view','profiles'],
  replace: [file,'--view','replace','--query','import'],
  find: [file,'--view','find','--query','note'],
  'find-next': [file,'--view','find-next','--query','note'],
  'find-editor': [file,'--view','find-editor','--query','note'],
  search: [file,'--view','search','--query','note'],
  'search-first': [file,'--view','search-first','--query','note'],
  'search-next': [file,'--view','search-next','--query','note'],
  'search-tree': [file,'--view','search-tree','--query','note'],
  'explorer-multiple': [file,'--view','explorer-multiple'],
  'file-references': [file,'--view','file-references','--query','src/types.ts'],
  'explorer-multiple-menu': [file,'--view','explorer-multiple-menu'],
  'search-editor': [file,'--view','search-editor','--query','note'],
  'search-details': [file,'--view','search-details','--query','note'],
  'replace-files': [file,'--view','replace-files','--query','note'],
  hover: ['-g',file+':10:13','--view','hover'],
  inline: ['-g',file+':24:1','--view','inline','--query','const gr'],
  'inline-word': ['-g',file+':24:1','--view','inline-word','--query','const gr'],
  'inline-accepted': ['-g',file+':24:1','--view','inline-accepted','--query','const gr'],
  suggest: ['-g',file+':5:5','--view','suggest'],
  'suggest-members': ['-g',file+':14:26','--view','suggest'],
  rename: ['-g',file+':10:13','--view','rename'],
  'rename-preview': ['-g',file+':10:13',path.join(fixture,'package.json'),path.join(fixture,'README.md'),'--view','rename-preview','--query','buckets'],
  outline: [file,'--view','outline'], split: [file,'--view','split'],
  'secondary-outline': [file,'--view','secondary','--query','outline'],
  secondary: [file,'--view','secondary'],
  groups: [path.join(fixture,'README.md'),path.join(fixture,'src','types.ts'),file,'--view','groups'],
  editors: [path.join(fixture,'README.md'),path.join(fixture,'src','types.ts'),file,'--view','secondary','--query','editors'],
  breadcrumbs: [file,'--view','breadcrumbs'],
  sticky: ['-g',file+':13:9','--view','sticky'],
  settings: [file,'--view','settings'], problems: [file,'--view','problems'],
  files: [file,'--view','files'], symbols: [file,'--view','symbols'], themes: [file,'--view','themes'],
  'all-symbols': [file,'--view','all-symbols'],
  snippets: [file,'--view','snippets'], extensions: [file,'--view','extensions'],
  'extensions-local': [file,'--view','extensions'],
  'extensions-builtin': [file,'--view','extensions','--query','@builtin'],
  'extensions-themes': [file,'--view','extensions','--query','@builtin theme'],
  'extensions-monokai': [file,'--view','extensions','--query','@builtin Monokai'],
  'extension-monokai': [file,'--view','extension','--query','@builtin Monokai'],
  'extension-monokai-features': [file,'--view','extension-features','--query','@builtin Monokai'],
  'extensions-typescript': [file,'--view','extensions','--query','@builtin TypeScript'],
  'extension-typescript': [file,'--view','extension','--query','@builtin TypeScript'],
  'extension-typescript-features': [file,'--view','extension-features','--query','@builtin TypeScript'],
  'extension-snippets': [file,'--view','extension-snippets','--query','@builtin TypeScript'],
  keybindings: [file,'--view','keybindings'],
  'keybindings-tab': [file,'--view','keybindings-tab'],
  'settings-tab': [file,'--view','settings-tab'],
  'keybindings-search': [file,'--view','keybindings','--query','@keybinding:ctrl+s'],
  monokai: [file,'--theme','Monokai'],
  diff: ['--diff',path.join(here, 'before', 'outline.ts'),file],
  'new-file': [file,'--view','new-file','--query','components/Label.tsx'],
  'rename-file': [file,'--view','rename-file'],
  diagnostics: [path.join(here,'problems','invalid.json'),path.join(here,'problems','incomplete.ts'),'--view','problems'],
  pinned: [file, path.join(fixture,'README.md'), path.join(fixture,'src','types.ts'),'--view','pinned'],
  debug: [file,'--view','debug'], welcome: [], narrow: [file,'--size','740x540'],
};
const zones = {
  explorer: [48,35,300,733],
  editor: [352,35,924,733],
  'code rows': [421,90,575,437],
  'line numbers': [353,90,68,437],
  minimap: [1157,90,104,677],
};
const image = file => PNG.sync.read(fs.readFileSync(file));
function logicalPixels(png, w, h) {
  const scale = png.width / w;
  assert.ok([1, 2].includes(scale) && png.height === h*scale, 'incorrect native image size ' + png.width + '×' + png.height);
  if (scale === 1) return png;
  const dst = new PNG({width:w,height:h});
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const off = (y*2*png.width+x*2)*4, row=png.width*4;
    for (let c=0;c<4;c++) {
      const i=off+c;
      dst.data[(y*w+x)*4+c]=Math.round((png.data[i]+png.data[i+4]+png.data[i+row]+png.data[i+row+4])/4);
    }
  }
  return dst;
}
function error(a,b,[left,top,w,h]) {
  let total=0;
  for(let y=top; y<top+h; y++) for(let x=left; x<left+w; x++) {
    const i=(y*a.width+x)*4;
    for(let c=0;c<3;c++) total+=Math.abs(a.data[i+c]-b.data[i+c]);
  }
  return +(total/(w*h*3)).toFixed(2);
}
function rgb(img,x,y) {
  const i = (y*img.width+x)*4;
  return img.data.subarray(i,i+3).toString('hex');
}
function sample(img, light) {
  const bg = light ? 'ffffff' : '121314';
  const chrome = light ? 'fafafd' : '191a1b';
  const line = light ? 'fafafa' : '242526';
  for (const [x,y,want] of [[152,600,chrome],[21,540,chrome],[348,350,chrome],[357,350,bg],
    [830,600,bg],[832,89,bg],[832,90,line],[832,108,line],[832,109,bg],[832,775,chrome]]) {
    assert.equal(rgb(img,x,y),want,'surface color at ' + x + ',' + y);
  }
  let ink=0;
  for(let y=90;y<500;y++) for(let x=421;x<900;x++) {
    const c=rgb(img,x,y);
    if(c!==bg && c!==line) ink++;
  }
  assert.ok(ink>7000,'missing editor text or decorations');
}
// Check individual foreground colors against the actual Windows DOM. For each
// multi-character token, look for a fully covered glyph pixel in its box.
// This detects palette drift that a low average background error can hide.
// Compare the brightening of actual glyphs as the user accepts them.
// Restrict the samples to either side of the caret and ignore the gutter.
function inlineContrast(png) {
  const scale=png.width/1280;
  function level(left,right) {
    let count=0, energy=0;
    for(let y=529*scale;y<545*scale;y++) for(let x=left*scale;x<right*scale;x++) {
      const i=4*(y*png.width+x);
      const ink=Math.max(png.data[i],png.data[i+1],png.data[i+2])-38;
      if(ink>20) { count++; energy+=ink*ink; }
    }
    return {count,energy};
  }
  return {word:level(486,512),rest:level(540,730)};
}
let inlinePreview;
function tokenColors(bitmap, name) {
  const metadata=path.join(out,'windows-'+name+'.json');
  if(!fs.existsSync(metadata)) return;
  const scale=bitmap.width/1280;
  let sampled=0;
  const mismatches=[];
  for(const t of JSON.parse(fs.readFileSync(metadata,'utf8')).text){
    if(t.label.trim().length<2 || t.label.trim()!==t.label || t.y<92) continue;
    const rgb=t.color.match(/\d+/g).map(Number);
    let distance=Infinity;
    for(let y=Math.floor(t.y*scale);y<(t.y+t.height)*scale;y++) {
      for(let x=Math.ceil(t.x*scale)+1;x<Math.floor((t.x+t.width)*scale)-1;x++) {
        const pos=(bitmap.width*y+x)*4;
        const delta=Math.abs(bitmap.data[pos]-rgb[0])+Math.abs(bitmap.data[pos+1]-rgb[1])+Math.abs(bitmap.data[pos+2]-rgb[2]);
        distance=Math.min(distance,delta);
      }
    }
    sampled++;
    if(distance>26) mismatches.push({label:t.label,line:1+Math.round((t.y-91)/19),distance});
  }
  console.log(name+' foreground colors: '+(sampled-mismatches.length)+'/'+sampled+' matched');
  assert.ok(sampled>(/^(markdown-|language-)/.test(name)?24:40) && mismatches.length<=sampled*0.08, 'Unexpected code colors: '+JSON.stringify(mismatches));
  return {sampled,mismatches};
}
const thumbnails=path.join(out,'thumbs');
fs.mkdirSync(thumbnails,{recursive:true});
function thumbnail(name,png) {
  const scale=png.width>=1200?3:2;
  const small=new PNG({width:Math.floor(png.width/scale),height:Math.floor(png.height/scale)});
  for(let y=0;y<small.height;y++)for(let x=0;x<small.width;x++){
    let red=0,green=0,blue=0;
    for(let i=0;i<scale;i++)for(let j=0;j<scale;j++){
      const n=4*((y*scale+i)*png.width+x*scale+j);
      red+=png.data[n];green+=png.data[n+1];blue+=png.data[n+2];
    }
    const at=4*(y*small.width+x), pixels=scale*scale;
    small.data[at]=Math.round(red/pixels);
    small.data[at+1]=Math.round(green/pixels);
    small.data[at+2]=Math.round(blue/pixels);
    small.data[at+3]=255;
  }
  fs.writeFileSync(path.join(thumbnails,name+'.png'),PNG.sync.write(small));
}
const references = {
  windows: {label:'Windows desktop', views:[], metrics:{}, colors:{}},
  reference: {label:'Web', views:[], metrics:{}},
};
// Debug sessions must run in a real window with explicit launch approval.
// check.mjs only consumes captures from the dedicated disposable fixture.
if (process.env.BLOODEDIT_LIVE_DEBUG === '1') {
  for (const phase of ['ready','confirm','paused','eval','expanded','step','exit']) {
    scenarios['debug-'+phase]=null;
  }
}
if (process.env.BLOODEDIT_LIVE_VSIX === '1') {
  scenarios['vsix-confirm'] = null;
  scenarios['vsix-installed'] = null;
}
if (process.env.BLOODEDIT_LIVE_EDITING === '1') {
  for (const name of ['selection-drag','selection-moving','selection-moved','workspace-replace-confirm','workspace-undo-choice','workspace-replace-undo']) {
    scenarios[name]=null;
  }
}
if (process.env.BLOODEDIT_LIVE_HINTS === '1') scenarios['inlay-hints']=null;
if (process.env.BLOODEDIT_LIVE_READING === '1') {
  for (const name of ["reading-trust","reading-restricted","reading-startup","reading-status","reading-hover","reading-symbols","reading-highlights","reading-next","reading-definition","reading-references"]) scenarios[name]=null;
}
if (process.env.BLOODEDIT_LIVE_DIAGNOSTICS === '1') {
  for (const name of ["diagnostics","problem-first","problem-next","problem-previous","problem-hover","problem-fix","problem-panel"]) scenarios[name]=null;
}
if (process.env.BLOODEDIT_LIVE_FOLDING === '1') {
  for (const name of ['fold-gutter','fold-all','fold-inside','fold-parent','fold-children','fold-level','fold-selection']) scenarios[name]=null;
}
if (process.env.BLOODEDIT_LIVE_LENSES === '1') {
  for (const name of ['code-lens','code-lens-hover','code-lens-peek']) scenarios[name]=null;
}
if (process.env.BLOODEDIT_LIVE_RESOURCES === '1') {
  for (const name of ['resource-filter','resource-font-setting','resource-font','resource-reassigned']) scenarios[name]=null;
}
if (process.env.BLOODEDIT_LIVE_MERGE === '1') {
  for (const name of ['merge-confirm','merge-complete']) scenarios[name]=null;
}
if (process.env.BLOODEDIT_LIVE_SHORTCUTS === '1') {
  for (const suffix of ['command','menu','change','conflict','when','when-input','user','add','two']) scenarios['shortcut-'+suffix]=null;
}
if (process.env.BLOODEDIT_LIVE_HISTORY === '1') {
  for (const name of ['timeline','timeline-menu','timeline-compare','history-files','history-entries','history-restore']) scenarios[name]=null;
}
if(hasGit) for(const name of mergeViews) {
  scenarios[name]=[mergeSource,'--view',name==='merge-source'?'source':name];
}
let pause;
for(const [name,args] of Object.entries(scenarios)) {
  const target = path.join(out, 'native-' + name + '.png');
  const folder = Object.hasOwn(resourceViews,name) ? resources : name.startsWith('merge-') ? mergeRepo : name.startsWith('language-') || name === 'inspect-scopes' ? code : name==='editor-font' ? typeTest : /^(image|svg|color-picker|markdown-images)/.test(name) ? photos : name==='change' || name==='branches' || name.startsWith('source') ? repo : fixture;
  if (args === null) {
    const capture = path.join(root,'out','window-'+name+'.png');
    assert.ok(fs.statSync(capture).mtimeMs >= fs.statSync(exe).mtimeMs,'Re-run smoke.ps1 -CaptureDebug, -CaptureEditing, -CaptureHints, -CaptureTimeline, -CaptureShortcuts, -CaptureMerge, -CaptureResources, -CaptureLenses, -CaptureReading, -CaptureDiagnostics, -CaptureFolding or -CaptureVsix on the current executable.');
    fs.copyFileSync(capture,target);
  } else {
    const run = spawnSync(exe, [folder,...args,'--no-profile','--headless-render',target,'--frames','3'], {windowsHide:true,encoding:'utf8',timeout:45000});
    if (run.error) throw run.error;
    assert.equal(run.status,0,name + '\n' + run.stderr + run.stdout);
  }
  const rendered = image(target);
  if (name.startsWith('language-') && !name.startsWith('language-mode') || ['dark','light','markdown-source','markdown-side','svg-source','inlay-hints','code-lens'].includes(name)) references.windows.colors[name]=tokenColors(rendered,name);
  const png = logicalPixels(rendered, ...(name==='narrow' ? [740,540] : [1280,800]));
  if (name==='dark'||name==='light') sample(png, name==='light');
  if (name==='resource-typescript') {
    assert.equal(rgb(png,1224,323),'121314','no minimap in the TypeScript override');
    assert.equal(rgb(png,1224,338),'242526','TypeScript line height and current line');
  }
  if (name==='language-mode'||name==='resource-associate') {
    assert.equal(rgb(png,870,55),'297aa0','active language picker action');
    assert.equal(rgb(png,822,111),'202122','language list');
  }
  if (name==='resource-settings'||name==='resource-font-setting') {
    assert.equal(rgb(png,163,181),'2c2d2e','active language settings scope');
    assert.equal(rgb(png,509,292),'191a1b','font size entry');
  }
  if (name==='resource-font') {
    assert.equal(rgb(png,1224,113),'242526','updated TypeScript font without minimap');
    assert.equal(rgb(png,710,580),'121314','editor body');
  }
  if (name==='merge-conflicts') {
    assert.equal(rgb(png,986,353),'296e61','current change header');
    assert.equal(rgb(png,986,429),'295d8a','incoming change header');
  }
  if (name==='merge-editor') {
    assert.equal(rgb(png,479,216),'ffa600','active input conflict');
    assert.equal(rgb(png,460,235),'2d3421','changed input line');
    assert.equal(rgb(png,460,347),'2a2b2c','merge divider');
    assert.equal(rgb(png,460,473),'ffa600','active result conflict');
    assert.equal(rgb(png,1171,720),'297aa0','complete merge');
  }
  if (name==='merge-next') {
    assert.equal(rgb(png,479,262),'ffa600','next input conflict with surrounding lines');
    assert.equal(rgb(png,480,549),'ffa600','next result range');
    assert.equal(rgb(png,420,405),'2d3421','previous resolution still visible');
  }
  if (name==='merge-resolved') {
    assert.equal(rgb(png,480,549),'8c8c8c','resolved range');
    assert.equal(rgb(png,460,570),'2d3421','resolved result line');
  }
  if (name==='merge-confirm') {
    assert.equal(rgb(png,558,440),'297aa0','save and stage');
    assert.equal(rgb(png,803,443),'333536','cancel merge');
  }
  if (name==='merge-complete') {
    assert.equal(rgb(png,986,353),'121314','ordinary text after merge');
    assert.equal(rgb(png,1165,719),'121314','merge action dismissed');
  }
  if (args === null) {
    if (name==='shortcut-command') assert.equal(rgb(png,613,186),'191a1b','shortcut table header');
    if (name==='shortcut-menu') assert.equal(rgb(png,609,435),'202122','shortcut context menu');
    if (name==='shortcut-user') assert.equal(rgb(png,381,225),'313233','shortcut row selected');
    if (name==='shortcut-two') assert.equal(rgb(png,355,244),'191a1b','secondary shortcut row');
    if (name==='shortcut-when' || name==='shortcut-when-input') {
      assert.equal(rgb(png,932,214),'191a1b','in-place condition editor');
    }
    if (['shortcut-change','shortcut-conflict','shortcut-add'].includes(name)) {
      assert.equal(rgb(png,505,427),'191a1b','key recorder input');
      assert.equal(rgb(png,489,481),'202122','key recorder surface');
    }
    if (name==='timeline') assert.equal(rgb(png,100,619),'2a2b2c','expanded Timeline header');
    if (name==='timeline-menu') assert.equal(rgb(png,430,646),'202122','snapshot context menu');
    if (name==='timeline-compare') {
      assert.equal(rgb(png,300,701),'313233','oldest snapshot selected');
      assert.notEqual(rgb(png,1021,426),'121314','revealed the second saved line');
      assert.equal(rgb(png,1021,510),'121314','diff change is centered');
    }
    if (name==='history-files' || name==='history-entries') assert.equal(rgb(png,853,54),'297aa0','local history picker');
    if (name==='history-restore') assert.equal(rgb(png,694,438),'297aa0','restore in the editor');
    if (name==='reading-trust') {
      assert.equal(rgb(png,402,312),'202122','trust dialog');
      assert.equal(rgb(png,864,475),'297aa0','restricted by default');
    }
    if (name==='reading-restricted') assert.equal(rgb(png,80,794),'297aa0','Restricted Mode badge');
    if (name==='reading-status') assert.equal(rgb(png,1047,543),'202122','language status menu');
    if (name==='reading-hover') {
      assert.equal(rgb(png,603,190),'202122','type signature');
      assert.equal(rgb(png,606,230),'202122','documentation below the signature');
    }
    if (name==='reading-symbols') {
      assert.equal(rgb(png,853,55),'297aa0','source symbol');
      assert.notEqual(rgb(png,860,87),'202122','matching a filename must not select its other symbols');
    }
    if (name==='reading-highlights' || name==='reading-next') {
      const moved = name==='reading-next';
      assert.equal(rgb(png,532,356),moved?'1d3d4b':'264654','write to loop-local items');
      assert.equal(rgb(png,643,377),moved?'243942':'182d35','read from loop-local items');
      assert.equal(rgb(png,725,434),'121314','callback parameter is a different items binding');
      assert.equal(rgb(png,542,470),'121314','unrelated read is left alone');
    }
    if (name==='reading-definition') assert.equal(rgb(png,855,138),'242526','F12 selected the declaration');
    if (name==='reading-references') {
      assert.equal(rgb(png,360,129),'242526','reference header');
      assert.equal(rgb(png,760,220),'191a1b','inline reference source');
      assert.equal(rgb(png,1130,152),'507d9c','grouped result count');
    }
    if (name==='problem-first' || name==='problem-previous') {
      for (const y of [343,367]) assert.equal(rgb(png,380,y),'d55953','first problem header');
      assert.notEqual(rgb(png,380,345),'121314','problem heading tint');
    }
    if (name==='problem-next') {
      assert.equal(rgb(png,380,362),'d55953','F8 advanced the problem widget');
      assert.notEqual(rgb(png,380,343),'d55953','previous problem closed');
    }
    if (name==='problem-panel') assert.equal(rgb(png,400,600),'191a1b','problems panel is open');
    if (name==='fold-all') {
      for (const y of [134,214]) assert.equal(rgb(png,935,y),'1d292f','closed top-level fold');
    }
    if (name==='fold-inside' || name==='fold-selection') assert.equal(rgb(png,935,309),'2a363d','active folded header');
    if (name==='fold-parent') assert.equal(rgb(png,935,248),'2a363d','closed parent');
    if (name==='fold-children') {
      assert.equal(rgb(png,935,248),'242526','reopened parent');
      assert.equal(rgb(png,935,309),'1d292f','child remains closed');
    }
    if (name==='fold-level') {
      for (const y of [309,367]) assert.equal(rgb(png,935,y),'1d292f','closed second level');
    }
    if (name.startsWith('code-lens')) {
      let ink=0, focus=0;
      for(let y=128;y<144;y++) for(let x=421;x<480;x++) {
        if (rgb(png,x,y)!=='121314') ink++;
        if (rgb(png,x,y)==='3a94bc') focus++;
      }
      assert.ok(ink>120,'reference count above the TypeScript interface');
      if (name==='code-lens-hover') assert.ok(focus>35,'clickable CodeLens hover');
      if (name==='code-lens' && references.windows.colors[name]) {
        assert.equal(references.windows.colors[name].mismatches.length,0,'CodeLens positions or token colors changed');
      }
      if (name==='code-lens-peek') {
        assert.equal(rgb(png,700,178),'242526','CodeLens location title bar');
        assert.equal(rgb(png,1112,207),'1d2b31','resolved reference selected');
      }
    }
    if (name==='inlay-hints') {
      assert.equal(rgb(png,558,339),'151e22','inlay hint background');
      assert.equal(rgb(png,744,339),'151e22','parameter hint background');
      const colors=references.windows.colors[name];
      if(colors) assert.equal(colors.mismatches.length,0,'inlay labels differ from the Windows reference');
    }
    if (name==='selection-drag' || name==='selection-moving') assert.equal(rgb(png,522,261),'245b73','selection during drag');
    if (name==='selection-moved') {
      assert.equal(rgb(png,435,280),'245b73','selection after drag');
      assert.equal(rgb(png,522,261),'121314','drag did not remove the source');
    }
    if (name==='workspace-undo-choice') assert.equal(rgb(png,501,455),'297aa0','undo choice');
    if (name==='workspace-replace-confirm') assert.equal(rgb(png,740,420),'297aa0','compact replace prompt');
    if (name==='workspace-replace-undo') {
      let badge = 0;
      for (let x=305;x<334;x++) for (let y=392;y<414;y++) if (rgb(png,x,y)==='297aa0') badge++;
      assert.ok(badge>180,'nested matches after undo');
    }
    if (name==='vsix-confirm') assert.equal(rgb(png,696,470),'297aa0','VSIX confirmation button');
    if (name==='vsix-installed') assert.equal(rgb(png,257,153),'363738','Selected VSIX result');
    if (name==='debug-paused') pause=png;
    if (['debug-paused','debug-eval','debug-expanded','debug-step'].includes(name)) {
      assert.equal(rgb(png,850,780),'3994bc',name+' debug status');
      assert.equal(rgb(png,965,name==='debug-step'?193:175),'4f501e',name+' stopped line');
    }
    if (name==='debug-eval') assert.ok(error(png,pause,[386,565,92,37])>4,'missing evaluation result');
    if (name==='debug-expanded') assert.ok(error(png,pause,[88,232,140,50])>3,'variable children did not open');
    if (name==='debug-exit') {
      assert.equal(rgb(png,850,780),'191a1b');
      assert.ok(error(png,pause,[387,604,95,21])>4,'program did not resume and print its output');
    }
  }
  // Probe unobstructed pixels in interactive states, including F4 focus,
  // completion selection, hover, the F2 field and Refactor Preview.
  const markers = {
    debug: [[88,88,'4c799c'],[1010,517,'191a1b'],[872,742,'2a2b2c']],
    'inspect-scopes': [[490,285,'202122'],[870,300,'202122'],[500,550,'202122'],[700,558,'2a2b2c']],
    svg: [[682,428,'ffbf64'],[625,409,'141d31']],
    'svg-source': [[705,155,'7c5cea'],[722,175,'32cdbc'],[898,231,'141d31'],[727,250,'ffbf64']],
    'color-picker': [[743,176,'7c5cea'],[990,176,'7c5cea'],[948,315,'202122']],
    'markdown-images': [[482,313,'ffbf64'],[410,500,'a7d6fd'],[410,600,'a7d6fd']],
    'markdown-images-scroll': [[410,89,'121314'],[410,121,'89afcf'],[410,250,'121314']],
    'extension-monokai': [[441,160,'769cd2'],[512,150,'414042'],[210,231,'363738']],
    'extension-typescript-features': [[400,289,'2c2d2e'],[623,361,'121314']],
    'search-first': [[231,174,'2c2d2e']],
    'search-next': [[231,219,'2c2d2e']],
    'suggest': [[690,193,'414243'],[705,355,'202122'],[730,408,'202122']],
    'suggest-members': [[718,365,'414243'],[957,420,'202122']],
    'hover': [[755,235,'202122'],[767,253,'202122']],
    'rename': [[680,298,'191a1b'],[603,317,'202122']],
    'rename-preview': [[479,570,'693331'],[413,675,'191a1b'],[417,747,'297aa0']],
  };
  for (const [x,y,color] of markers[name] ?? []) assert.equal(rgb(png,x,y),color, name+' at '+x+','+y);
  if (name.startsWith('inline')) {
    const ink=inlineContrast(rendered);
    if (name==='inline') {
      assert.ok(ink.rest.count>250 && ink.word.count>50,'Missing inline text');
      inlinePreview=ink;
    } else {
      assert.ok(ink.word.energy>inlinePreview.word.energy*1.25, 'First word should be accepted');
      const ratio=ink.rest.energy/inlinePreview.rest.energy;
      if(name==='inline-word') assert.ok(Math.abs(1-ratio)<0.05, 'Partial acceptance changed the remaining suggestion');
      else assert.ok(ratio>1.3, 'Entire completion should be accepted');
    }
  }
  if (name==='color-picker') {
    // Interpolation varies slightly between GPU backends.
    for (const [x,y,expected] of [[998,275,[0,240,255]],[906,210,[82,37,236]],[843,287,[58,44,105]]]) {
      const actual=rgb(png,x,y).match(/../g).map(c=>parseInt(c,16));
      assert.ok(actual.every((n,i)=>Math.abs(n-expected[i])<=8),'Picker spectrum at '+x+','+y+': '+actual);
    }
  }
  if (name==='editor-font') {
    // At 14 px Courier New advances by 8.4 px. The caret after 20
    // characters must be at 593: the margin is five digits wide, so it is 4 px
    // wider than with Consolas.
    const caret = [592,593,594].map(x=>Number.parseInt(rgb(png,x,177).slice(0,2),16));
    assert(Math.max(...caret)>135,'custom editor font advance or 28px line height');
    assert.equal(rgb(png,720,181),'242526');
    assert.equal(rgb(png,720,169),'121314');
  }
  if (name==='image'||name==='image-zoom') {
    const [left,top,step]=name==='image' ? [604,289,60] : [499,219,90];
    const chips=['a7d6fd','6594ed','ae94f9','f0a8e7','ff8176','ffbf64','9ddaaf'];
    chips.forEach((value,i)=>assert.equal(rgb(png,left+step*i+10,top+40),value,name+' RGB sample '+i));
    assert.equal(rgb(png,left-1,top+40),'121314');
    assert.equal(rgb(png,left+10,top-1),'121314');
    assert.equal(rgb(png,353,450),'2d6d8a');
    if(name==='image') {
      assert.equal(rgb(png,606,541),'141414');
      assert.equal(rgb(png,614,541),'121314');
    }
  }
  if (name==='image-crop') {
    assert.equal(rgb(png,805,320),'f0a8e7');
    assert.equal(rgb(png,340,320),'191a1b');
    assert.equal(rgb(png,820,773),'191a1b');
  }
  thumbnail(name,png);
  for (const [platform,reference] of Object.entries(references)) {
    const ref = path.join(out, platform + '-' + name + '.png');
    if (!fs.existsSync(ref)) continue;
    reference.views.push(name);
    if (name==='dark'||name==='light') {
      const other = logicalPixels(image(ref),1280,800);
      const regions = platform==='windows' ? {...zones, 'title bar':[35,0,1107,35], 'status bar':[4,772,1272,28]} : zones;
      reference.metrics[name] = Object.fromEntries(Object.entries(regions).map(([k,box])=>[k,error(png,other,box)]));
    }
  }
}
cleanFixture();
process.removeListener('exit', cleanFixture);
const sources = Object.fromEntries(Object.entries(references).filter(([,v])=>v.views.length));
fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify({zones,sources},null,2));
console.log('Rendered ' + Object.keys(scenarios).length + ' native views. Geometry and theme checks passed.');
const gallery=Object.keys(scenarios).map(id=>({id,compare:Object.values(sources).some(s=>s.views.includes(id))}));
fs.writeFileSync(path.join(out,'gallery.html'),fs.readFileSync(path.join(here,'gallery.html'),'utf8').replace('/*GALLERY*/[]',JSON.stringify(gallery)));
console.log('Native gallery ' + path.join(out,'gallery.html'));
if (Object.keys(sources).length) {
  const html=fs.readFileSync(path.join(here,'viewer.html'),'utf8').replace('/*SOURCES*/{}',()=>JSON.stringify(sources));
  fs.writeFileSync(path.join(out,'index.html'),html);
  console.log('Open ' + path.join(out,'index.html'));
  for (const {label,metrics} of Object.values(sources)) {
    console.log(label);
    console.table(metrics);
    for(const [name,stats] of Object.entries(metrics)){
      assert.ok(stats.explorer<14 && stats.editor<11 && stats['code rows']<24, name + ' reference regions diverge. Inspect the visual report.');
    }
  }
}
