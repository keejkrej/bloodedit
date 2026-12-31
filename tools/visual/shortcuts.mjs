// Use a single built-in command so the layout is independent of the number
// of installed extensions. Edits go to the disposable reference profile.
export async function shortcuts({page,key,shot,delay}) {
  await key('Control+k');
  await key('Control+s');
  await delay(600);
  await page.keyboard.type('@command:editor.action.commentLine');
  await delay(600);
  const rows=page.locator('.keybindings-table-container .monaco-list-row');
  const first=rows.first();
  await first.waitFor({timeout:5000});
  console.log('Command',await first.innerText());
  if(!(await first.innerText()).includes('Comment')) throw Error('Command filter failed');
  const bounds=await first.boundingBox();
  console.log('Entry',bounds);
  const x=bounds.x+145, y=bounds.y+12;
  await page.mouse.move(98,422);
  await shot('shortcut-command',true);
  await page.mouse.click(x,y,{button:'right'});
  await shot('shortcut-menu',true);
  await key('Escape');
  await page.mouse.click(x,y);
  await key('Enter');
  await shot('shortcut-change',true);
  await key('Control+Shift+f');
  await shot('shortcut-conflict',true);
  await key('Escape');
  await delay(350);
  if (!await rows.count()) {
    await key('Control+k');
    await key('Control+s');
    await delay(430);
    await key('Control+a');
    await page.keyboard.type('@command:editor.action.commentLine');
    await delay(480);
  }
  await first.waitFor({timeout:5000});
  await page.mouse.click(x,y);
  await key('Control+k');
  await key('Control+e');
  await shot('shortcut-when',true);
  await page.locator('.keybindings-table-container .when.input-mode').first().waitFor({timeout:3500});
  await key('Control+a');
  await page.keyboard.type('editorTextFocus && editorLangId == typescript');
  await shot('shortcut-when-input',true);
  await key('Enter');
  await delay(530);
  await page.mouse.move(98,422);
  await shot('shortcut-user',true);
  await page.mouse.click(x,y);
  await key('Control+k');
  await key('Control+a');
  await delay(500);
  await key('Control+Shift+9');
  await delay(300);
  await shot('shortcut-add',true);
  await key('Enter');
  await delay(540);
  await page.mouse.move(98,422);
  await shot('shortcut-two',true);
  if (await rows.count()<2) throw Error('Expected two keybindings');
  console.log('Bindings',await rows.allInnerTexts());
}
