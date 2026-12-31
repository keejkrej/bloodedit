// Started by reference-windows.ps1 with a fresh, isolated VS Code instance.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { languages } from './languages.mjs';
import { mediaChecks, palette } from './media.mjs';

const run = path.resolve(process.argv[2]);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'out', 'visual');
const portFile = path.join(run, 'user-data', 'DevToolsActivePort');
fs.mkdirSync(out, {recursive:true});

async function waitFor(get, label) {
  const end = Date.now() + 30000;
  while (Date.now() < end) {
    const value = await get();
    if (value) return value;
    await delay(120);
  }
  throw Error('Timed out waiting for ' + label);
}
const port = await waitFor(() => {
  if (!fs.existsSync(portFile)) return;
  const n = parseInt(fs.readFileSync(portFile, 'utf8'), 10);
  if (n>0 && n<=65535) return n;
}, 'the temporary VS Code window');
const browser = await chromium.connectOverCDP('http://127.0.0.1:' + port, {timeout:30000});
try {
  const page = await waitFor(() => browser.contexts().flatMap(c=>c.pages())
    .find(p => p.url().includes('workbench.html')), 'the workbench renderer');
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setDeviceMetricsOverride', {
    width:1280, height:800, deviceScaleFactor:1, mobile:false,
  });
  await session.send('Emulation.setFocusEmulationEnabled', {enabled:true});
  await page.waitForSelector('.monaco-workbench');
  await page.waitForSelector('.view-lines .view-line');
  const key = name => page.keyboard.press(name);
  async function shot(view, measure = false) {
    await delay(420);
    const base = path.join(out, 'windows-' + view);
    const {data} = await session.send('Page.captureScreenshot', {format:'png', fromSurface:true});
    fs.writeFileSync(base + '.png', Buffer.from(data, 'base64'));
    console.log('Captured Windows ' + view);
    if (!measure) return;
    const boxes = await page.evaluate(() => {
      const result = {};
      for (const selector of ['.part.titlebar', '.part.sidebar', '.part.editor', '.part.statusbar', '.part.auxiliarybar', '.notifications-center', '.action-widget',
        '.monaco-editor','.monaco-editor .view-line', '.monaco-editor .minimap',
        '.monaco-list-row','.menubar','.command-center','.window-controls-container','.part.panel']) {
        const node = [...document.querySelectorAll(selector)].find(e => e.getBoundingClientRect().width);
        if (!node) continue;
        const {x,y,width,height} = node.getBoundingClientRect();
        result[selector] = {x,y,width,height,background:getComputedStyle(node).backgroundColor};
      }
      return result;
    });
    const details = await page.evaluate(() => {
      const css = n => {
        const {x,y,width,height} = n.getBoundingClientRect();
        const {color,backgroundColor,fontSize,fontWeight,fontFamily} = getComputedStyle(n);
        return {name:n.className, label:n.textContent.slice(0,30), x,y,width,height,color,backgroundColor,fontSize,fontWeight,fontFamily};
      };
      return {
        title:[...document.querySelectorAll('.part.titlebar .menubar-menu-button, .part.titlebar .action-item, .part.titlebar .command-center-center')].map(css),
        text:[...document.querySelectorAll('.view-line > span > span')].map(css),
        status:[...document.querySelectorAll('.part.statusbar .statusbar-item')].map(css),
        menu:[...document.querySelectorAll('.monaco-menu .action-item, .monaco-menu .action-label')].map(css),
        debug:[...document.querySelectorAll('.debug-toolbar, .debug-toolbar .action-item, .part.sidebar .pane-header, .part.sidebar .monaco-tl-contents, .part.panel .repl, .part.panel .repl-input-wrapper')].slice(0,60).map(css),
        dialog:[...document.querySelectorAll('.monaco-dialog-box, .monaco-dialog-box *')].map(css),
        markers:[...document.querySelectorAll('.peekview-widget, .peekview-widget *, .marker-widget, .marker-widget *, .monaco-hover, .monaco-hover *, .squiggly-error')].slice(0,100).map(css),
        folds:[...document.querySelectorAll('.cldr .codicon-folding-expanded,.cldr .codicon-folding-collapsed,.codicon-folding-expanded,.codicon-folding-collapsed,.folded-background')].map(css),
        lenses:[...document.querySelectorAll('.codelens-decoration,.codelens-decoration *')].map(css),
        inspect:[...document.querySelectorAll('.token-inspect-widget,.token-inspect-widget *')].map(css),
        explorer:[...document.querySelectorAll('.part.sidebar .label-name, .part.sidebar .monaco-list-row')].slice(0,36).map(css),
      };
    });
    fs.writeFileSync(base + '.json',JSON.stringify({boxes,...details},null,2));
  }
  async function size(width=1280,height=800) {
    await session.send('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:false});
    await delay(250);
  }
  async function command(name) {
    await key('F1');
    await delay(350);
    await page.keyboard.type(name);
    await delay(400);
    await key('Enter');
    await delay(500);
  }
  // The lexical pass appears long before the TypeScript service on a cold
  // desktop. Wait for separately classified uses of a declared constant.
  const semanticReady = () => waitFor(() => page.evaluate(() => {
    const uses = [...document.querySelectorAll('.view-line > span > span')]
      .filter(node => node.textContent === 'groups');
    return uses.length >= 3 && new Set(uses.map(n => getComputedStyle(n).color)).size === 1;
  }), 'TypeScript semantic tokens for the notes project');
  await semanticReady();
  await key('Escape');
  await key('Control+1');
  if (process.argv[3] === 'reading') {
    const {reading} = await import('./reading.mjs');
    await reading({page,key,shot,delay,semanticReady});
  } else if (process.argv[3] === 'diagnostics') {
    const {diagnostics} = await import('./diagnostics.mjs');
    await diagnostics({page,key,shot,delay});
  } else if (process.argv[3] === 'folding') {
    const {folding} = await import('./folding.mjs');
    await folding({page,key,shot,delay});
  } else if (process.argv[3] === 'lenses') {
    await waitFor(async () => page.evaluate(() => [...document.querySelectorAll('.codelens-decoration')].some(element=>element.textContent.includes('1 reference'))), 'TypeScript reference counts');
    await delay(800);
    await shot('code-lens', true);
    const link = page.locator('.codelens-decoration a').filter({hasText:/1 reference/}).first();
    await link.hover();
    await delay(280);
    await shot('code-lens-hover',true);
    await link.click();
    await delay(850);
    await shot('code-lens-peek', true);
  } else if (process.argv[3] === 'resources') {
    const { resources } = await import('./resources.mjs');
    await resources({page,key,shot,command,delay});
  } else if (process.argv[3] === 'merge') {
    const {merge} = await import('./merge.mjs');
    await merge({page,key,shot,command,delay,waitFor});
  } else if (process.argv[3] === 'shortcuts') {
    const { shortcuts } = await import('./shortcuts.mjs');
    await shortcuts({page, key, shot, command, delay, waitFor});
  } else if (process.argv[3] === 'timeline') {
    const { timeline } = await import('./timeline.mjs');
    await timeline({page, key, shot, command, delay, waitFor});
  } else if (process.argv[3] === 'editing' || process.argv[3] === 'hints') {
    const { editing } = await import('./editing.mjs');
    await editing({ page, key, shot, command, delay, waitFor }, process.argv[3] === 'hints');
  } else if (process.argv[3] === 'debugger') {
    const { debuggerViews } = await import('./debug.mjs');
    await debuggerViews({page, key, shot, delay});
  } else if (process.argv[3] === 'editors') {
    const { editors } = await import('./editors.mjs');
    await editors({page, key, shot, command, delay});
  } else if (process.argv[3] === 'languages') {
    const fixtures = languages(path.join(run,'notes'));
    await key('Control+w');
    await delay(1200);
    for(const [view,[file]] of Object.entries(fixtures)) {
      const name = path.basename(file);
      await key('Control+p');
      await delay(350);
      await page.keyboard.type(name);
      await delay(540);
      await key('Enter');
      await page.mouse.move(70,602);
      await waitFor(() => page.evaluate(file => [...document.querySelectorAll('.part.editor .tab.active .label-name')]
        .some(node=>node.textContent === file) && document.querySelectorAll('.part.editor .view-line').length > 8, name),name);
      await delay(name.endsWith('tsx') ? 1600 : 500);
      await shot(view,true);
      if (view === 'language-python') {
        await key('Control+g');
        await delay(240);
        await page.keyboard.type('9:9');
        await key('Enter');
        await delay(350);
        await command('Developer: Inspect Editor Tokens and Scopes');
        await waitFor(()=>page.locator('.token-inspect-widget').count(),'scope inspector');
        await shot('inspect-scopes',true);
        await key('Escape');
        await delay(250);
      }
      await key('Control+w');
      await delay(290);
    }
  } else if (process.argv[3] === 'inline') {
    await key('Control+End');
    await page.keyboard.insertText('const gr');
    await delay(550);
    await key('Escape');
    await command('Trigger Inline Suggestion');
    const ghost = page.locator('.view-lines .ghost-text-decoration, .view-lines .ghost-text');
    await ghost.first().waitFor({state:'visible', timeout:7000}).catch(async error => {
      await shot('inline-unexpected', true);
      throw error;
    });
    await shot('inline', true);
    await key('Control+ArrowRight');
    await shot('inline-word', true);
    await key('Tab');
    await shot('inline-accepted', true);
  } else if (process.argv[3] === 'media') {
    mediaChecks(path.join(run,'notes'));
    await key('Control+w');
    await delay(1200);
    async function openFixture(name) {
      await key('Control+p');
      await delay(350);
      await page.keyboard.type(name);
      await delay(640);
      await key('Enter');
      await page.mouse.move(70,602);
      await delay(1300);
    }
    await openFixture('signal.svg');
    await shot('svg-default',true);
    const isText=await page.locator('.part.editor .view-lines .view-line').count() > 0;
    await shot(isText?'svg-source':'svg',true);
    await command(isText?'Image Preview: Reopen as Image Preview':'Image Preview: Reopen as Source Text');
    await delay(1050);
    await shot(isText?'svg':'svg-source',true);
    if(isText) await command('Image Preview: Reopen as Source Text');
    const swatch=page.locator('.part.editor .colorpicker-color-decoration').first();
    await swatch.waitFor({timeout:5000});
    await swatch.hover();
    await delay(1100);
    if (!await page.locator('.colorpicker-body').count()) await swatch.click();
    await delay(400);
    await shot('color-picker',true);
    await key('Escape');
    await key('Control+w');
    await openFixture('swatches.md');
    await key('Control+Shift+v');
    await delay(1050);
    await shot('markdown-images',true);
    await page.mouse.move(800,490);
    await page.mouse.wheel(0,510);
    await delay(650);
    await shot('markdown-images-scroll',true);
  } else if (process.argv[3] === 'contributions') {
    await key('Control+Shift+x');
    await delay(700);
    const filter = async (term, view) => {
      await page.mouse.click(100, 84);
      await delay(180);
      await key('Control+a');
      await page.keyboard.insertText(term);
      await delay(950);
      await shot(view,true);
    };
    await shot('extensions-local', true);
    await filter('@builtin','extensions-builtin');
    await filter('@builtin theme','extensions-themes');
    await filter('@builtin Monokai','extensions-monokai');
    async function openExtension(name, id) {
      const ext = page.locator('.part.sidebar .monaco-list-row').filter({hasText:name}).first();
      if (!await ext.count()) throw Error('Missing built-in extension '+name);
      {
        await ext.click();
        await page.mouse.move(830,607);
        await delay(950);
        await shot('extension-'+id, true);
        const features = page.locator('.extension-editor .action-label').filter({hasText:/Features/i}).first();
        if (await features.count()) {
          await features.click();
          await page.mouse.move(840,600);
          await shot('extension-'+id+'-features',true);
        }
      }
    }
    await openExtension('Monokai Theme','monokai');
    await filter('@builtin TypeScript','extensions-typescript');
    await openExtension('TypeScript Language Basics','typescript');
  } else if (process.argv[3] === 'navigation') {
    async function go(line,col) {
      await key('Control+1');
      await key('Control+g');
      await delay(240);
      await page.keyboard.type(line+':'+col);
      await key('Enter');
      await delay(470);
    }
    await go(10,13);
    await key('F2');
    await delay(680);
    await shot('rename',true);
    await key('Escape');
    await go(10,13);
    await key('Control+k');
    await key('Control+i');
    await delay(760);
    await shot('hover',true);
    await key('Escape');
    await go(5,5);
    await key('Control+Space');
    await delay(850);
    await shot('suggest',true);
    await key('Escape');
    await go(14,26);
    await key('Control+Space');
    await delay(850);
    await shot('suggest-members',true);
    await key('Escape');
    await go(1,1);
    await key('Control+f');
    await key('Control+a');
    await page.keyboard.type('note');
    await delay(500);
    await shot('find',true);
    await key('Enter');
    await delay(400);
    await shot('find-next',true);
    await key('Escape');
    await go(1,1);
    await key('Control+h');
    await key('Control+a');
    await page.keyboard.type('import');
    await delay(500);
    await shot('replace',true);
    await key('Escape');
    await go(1,1);
    await key('Control+Shift+f');
    await key('Control+a');
    await page.keyboard.type('note');
    await delay(1300);
    await key('F4');
    await delay(850);
    await shot('search-first',true);
    await key('F4');
    await delay(900);
    await shot('search-next',true);
    await key('Control+Shift+f');
    await key('Control+ArrowDown');
    await delay(550);
    await shot('search-focus',true);
    await key('Control+Shift+e');
    await key('Control+1');
    await page.locator('.tab').filter({ hasText: 'outline.ts' }).first().click();
    await go(10,13);
    await key('F2');
    await delay(500);
    await page.keyboard.type('buckets');
    await key('Control+Enter');
    await delay(1450);
    await shot('rename-preview',true);
  } else if (fs.existsSync(path.join(run,'notes','.git'))) {
    await page.mouse.click(23,152);
    await delay(900);
    await waitFor(() => page.evaluate(() => [...document.querySelectorAll('.part.sidebar .monaco-list-row')].find(e=>e.textContent.includes('outline.ts'))?.textContent), 'Changes view');
    await delay(1200);
    await page.mouse.move(600,680);
    await shot('source',true);
    await page.mouse.click(326,51);
    await shot('source-menu',true);
    await key('Escape');
    await page.mouse.click(134,479);
    await delay(970);
    await shot('source-history',true);
    await page.mouse.click(134,479);
    await page.mouse.move(670,681);
    await delay(300);
    const change = page.locator('.part.sidebar .monaco-list-row').filter({hasText:'outline.ts'}).first();
    await change.click({timeout:4000});
    await page.mouse.move(600,680);
    await delay(1600);
    await shot('source-diff',true);
    await key('Control+w');
    await key('Control+Shift+e');
    await key('Control+1');
    await key('Control+Home');
    await delay(800);
    await page.mouse.click(401,235);
    await delay(700);
    await shot('change',true);
    await key('Escape');
    await page.locator('.part.statusbar .statusbar-item').filter({hasText:'main'}).first().click({timeout:4000});
    await delay(500);
    await shot('branches',true);
  } else {
  await shot('dark', true);
  const widths = {};
  for (const w of [540,640,740,800,875,940,1024,1136,1200,1280,1366,1440,1600,1920]) {
    await size(w,w===740 ? 540:800);
    widths[w]=await page.evaluate(() => {
      const nodes = [...document.querySelectorAll('.part.titlebar .menubar-menu-button, .part.titlebar .command-center, .part.titlebar .command-center-center,.part.titlebar .menubar-more-button')];
      return nodes.map(n=>[n.textContent, n.className,n.getBoundingClientRect().x,n.getBoundingClientRect().width]).filter(a=>a[3]);
    });
    if(w===740) await shot('narrow',true);
  }
  fs.writeFileSync(path.join(out,'windows-widths.json'),JSON.stringify(widths,null,2));
  await size();
  await page.mouse.click(51,17);
  await shot('menu',true);
  await key('Escape');
  for (const [view,x,y] of [['selection-menu',146,17],['manage',25,747],['accounts',25,703]]) {
    await page.mouse.click(x,y);
    await shot(view,true);
    await key('Escape');
  }
  await page.mouse.move(580,450);
  await key('Control+1');
  await key('Control+Home');
  for (let i=0;i<5;i++) await key('Shift+ArrowDown');
  await key('Shift+Alt+i');
  await shot('multicursor',true);
  await key('Escape');
  await key('Control+Home');
  await key('Control+1');
  await key('Control+k');
  await key('Control+Shift+n');
  await shot('notifications',true);
  await key('Escape');
  await key('Control+1');
  await key('Control+Alt+b');
  await shot('secondary',true);
  if(await page.locator('.part.auxiliarybar').first().isVisible()) await key('Control+Alt+b');
  await key('Control+1');
  await key('Control+Period');
  await delay(350);
  await shot('quick-fix',true);
  await key('Escape');
  await key('Control+1');
  await key('Control+Backslash');
  await shot('split',true);
  if(await page.locator('.part.editor .editor-group-container').count()>1) await key('Control+w');
  await key('Control+1');
  await key('F1');
  await shot('commands');
  await key('Escape');
  for (const [view,hotkey] of [['files','Control+p'],['symbols','Control+Shift+o'],['replace','Control+h']]) {
    await key('Control+1');
    await key(hotkey);
    if(view==='replace') {
      await key('Control+a');
      await page.keyboard.type('import');
    }
    await delay(360);
    await shot(view);
    await key('Escape');
  }
  await key('Control+Shift+f');
  await page.keyboard.type('note');
  await delay(1400);
  await shot('search', true);
  await page.mouse.click(305,52);
  await page.mouse.move(755,630);
  await shot('search-tree', true);
  await page.mouse.click(305,52);
  await page.mouse.click(227,124);
  await page.mouse.move(766,670);
  await delay(500);
  await shot('search-editor', true);
  if(await page.locator('.search-editor').first().isVisible()) await key('Control+w');
  await page.mouse.click(327,107);
  await page.mouse.move(763,690);
  await shot('search-details',true);
  await page.mouse.click(327,107);
  await page.mouse.move(761,668);
  await key('Control+Shift+h');
  await delay(400);
  await shot('replace-files');
  await key('Control+Shift+e');
  await key('Control+1');
  await key('Control+Backquote');
  await delay(1300);
  await shot('terminal',true);
  await key('Control+j');
  await key('Control+Shift+m');
  await shot('problems',true);
  await key('Control+j');
  await key('Control+1');
  await key('Control+k');
  await key('Control+t');
  await delay(250);
  await shot('themes');
  await key('Escape');
  await key('Control+k');
  await key('Control+s');
  await delay(600);
  await shot('keybindings');
  await page.keyboard.type('@keybinding:ctrl+s');
  await delay(500);
  await shot('keybindings-search',true);
  await key('Control+a');
  await key('Backspace');
  await page.mouse.click(1080,110);
  await page.mouse.move(780,732);
  await delay(500);
  await shot('keybindings-tab',true);
  await key('Control+w');
  await key('Control+,');
  await delay(500);
  await shot('settings');
  await page.mouse.click(1080,110);
  await page.mouse.move(780,732);
  await delay(500);
  await shot('settings-tab',true);
  await key('Control+w');
  await key('Control+1');
  await key('Control+k');
  await key('Control+t');
  await delay(400);
  await page.keyboard.type('Light 2026');
  await delay(500);
  await key('Enter');
  await delay(1000);
  await semanticReady();
  await shot('light',true);
  await key('Control+1');
  await key('Control+k');
  await key('Control+t');
  await delay(400);
  await page.keyboard.type('Dark 2026');
  await delay(450);
  await key('Enter');
  await delay(600);
  await key('Control+p');
  await delay(300);
  await page.keyboard.type('README.md');
  await delay(450);
  await key('Enter');
  await delay(1200);
  await key('Control+Home');
  await shot('markdown-source',true);
  await page.keyboard.down('Control');
  await key('Tab');
  await shot('switcher',true);
  await key('Escape');
  await page.keyboard.up('Control');
  await key('Control+1');
  await key('Control+k');
  await key('v');
  await delay(1700);
  await shot('markdown-side',true);
  await key('Control+w');
  await delay(420);
  await key('Control+1');
  await key('Control+Shift+v');
  await delay(1500);
  await shot('markdown',true);
  await key('Control+w');
  await delay(400);
  await key('Control+1');
  await key('Control+Home');
  await key('Control+g');
  await shot('goto',true);
  await page.keyboard.type('15:23');
  await delay(400);
  await shot('goto-line',true);
  await key('Escape');
  await key('Control+g');
  await page.keyboard.type(':-116');
  await delay(400);
  await shot('goto-offset',true);
  await key('Escape');
  await key('Control+g');
  await page.keyboard.type('15:24');
  await key('Enter');
  await delay(350);
  await key('Shift+F12');
  await delay(1400);
  await shot('peek-references',true);
  await key('Escape');
  await key('Control+1');
  await key('Control+g');
  await page.keyboard.type('5:13');
  await key('Enter');
  await delay(350);
  await key('Alt+F12');
  await delay(1400);
  await shot('peek-definition',true);
  await key('Escape');
  await key('Control+1');
  await key('Control+Home');
  await key('Control+1');
  await page.mouse.click(108,127,{button:'right'});
  await shot('explorer-menu',true);
  await key('Escape');
  await key('Control+1');
  await page.mouse.click(507,99,{button:'right'});
  await shot('editor-menu',true);
  await key('Escape');
  await key('Control+1');
  await page.mouse.click(398,51,{button:'right'});
  await shot('tab-menu',true);
  await key('Escape');
  await page.keyboard.down('Control');
  await page.mouse.click(108,150);
  await page.keyboard.up('Control');
  await page.mouse.move(819,675);
  await shot('explorer-multiple',true);
  await page.mouse.click(108,150,{button:'right'});
  await shot('explorer-multiple-menu',true);
  const refs = page.locator('.monaco-menu .action-label').filter({hasText:'Find File References'}).last();
  if (await refs.isVisible()) {
    await refs.click();
    await page.mouse.move(820,638);
    await delay(1400);
    await shot('file-references',true);
    await key('Control+Shift+e');
  } else { await key('Escape'); }
  await page.mouse.click(108,127);
  await page.mouse.move(795,694);
  await key('Control+1');
  await key('Control+k');
  await key('Control+w');
  await delay(440);
  await shot('empty',true);
  await command('Help: Welcome');
  await delay(650);
  await shot('welcome',true);
  await key('Control+w');
  palette(path.join(run,'notes'));
  await delay(1200);
  await key('Control+p');
  await delay(300);
  await page.keyboard.type('palette.png');
  await delay(650);
  await key('Enter');
  await delay(2000);
  await shot('image',true);
  await page.mouse.click(815,420);
  await delay(400);
  await shot('image-zoom',true);
  }
} finally {
  await browser.close();
}
