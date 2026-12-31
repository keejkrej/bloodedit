// Same two files and workspace settings in both desktop applications.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function setupResources(root) {
  fs.mkdirSync(path.join(root,'.vscode'),{recursive:true});
  fs.writeFileSync(path.join(root,'.vscode','settings.json'),JSON.stringify({
    'files.associations':{'*.view':'python'},
    '[typescript][javascript]':{
      'editor.detectIndentation':false,'editor.tabSize':3,'editor.renderWhitespace':'all',
    },
    '[typescript]':{
      'editor.tabSize':2,'editor.lineNumbers':'relative','editor.minimap.enabled':false,
    },
    '[python]':{'editor.detectIndentation':false,'editor.tabSize':4,'editor.insertSpaces':false},
  },null,4), {flag:'wx'});
  fs.writeFileSync(path.join(root,'test','report.view'),
    'from pathlib import Path\n\n\ndef note_names(folder: Path) -> list[str]:\n\t"""Collect note titles in sorted order."""\n\treturn sorted(file.stem for file in folder.glob("*.md"))\n', {flag:'wx'});
}

export async function resources({page,key,shot,command,delay}) {
  const prompt = page.locator('.quick-input-widget input:visible').first();
  const open = async (keys, text) => {
    for (const k of keys) await key(k);
    await prompt.waitFor({timeout:4000});
    await page.keyboard.type(text);
    await delay(460);
  };
  await open(['Control+g'],'14:15');
  await key('Enter');
  await delay(620);
  await shot('resource-typescript',true);
  await open(['Control+k','m'],'');
  await shot('language-mode',true);
  await page.keyboard.type('python');
  await delay(360);
  await shot('language-mode-filter',true);
  await key('Escape');
  await open(['Control+p'],'report.view');
  await key('Enter');
  await delay(900);
  await shot('resource-association',true);
  await open(['Control+k','m'],'');
  const configure = page.locator('.quick-input-list .monaco-list-row:visible').filter({hasText:'Configure File Association'}).first();
  if (await configure.count()) {
    await configure.click();
    await delay(390);
    await shot('resource-associate',true);
  }
  await key('Escape');
  await key('Control+1');
  await command('Preferences: Configure Language Specific Settings');
  if (await prompt.count()) {
    await shot('resource-language',true);
    await page.keyboard.type('typescript');
    await delay(350);
    await key('Enter');
    await delay(1100);
    await shot('resource-settings',true);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) setupResources(process.argv[2]);
