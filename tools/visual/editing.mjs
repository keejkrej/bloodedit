// Exercise selection dragging and multi-file undo in the disposable workspace.
export async function editing({page,key,shot,delay,waitFor}, hints) {
  async function go(target) {
    await key('Control+g');
    await delay(240);
    await page.keyboard.type(target);
    await key('Enter');
    await delay(400);
  }
  async function open(name) {
    await key('Control+p');
    await delay(250);
    await page.keyboard.type(name);
    await delay(450);
    await key('Enter');
    await delay(900);
  }
  if(hints) {
    await delay(1450);
    await shot('inlay-hints',true);
    return;
  }
  await go('10:11');
  for(let i=0;i<6;i++) await key('Shift+ArrowRight');
  await page.mouse.move(519,270);
  await shot('selection-drag',true);
  await page.mouse.down();
  await page.mouse.move(421,289,{steps:10});
  await delay(250);
  await shot('selection-moving',true);
  await page.mouse.up();
  await page.mouse.move(945,588);
  await shot('selection-moved',true);
  await key('Control+z');
  await delay(450);
  await open('types.ts');
  await go('1:15');
  await key('F2');
  await delay(620);
  await page.keyboard.type('Memo');
  await key('Enter');
  await delay(1550);
  await shot('workspace-edited',true);
  await key('Control+z');
  await delay(800);
  await shot('workspace-undo',true);
  const editorShows = word => waitFor(() => page.evaluate(text =>
    [...document.querySelectorAll('.view-line')].some(n => n.innerText.includes(text)),word), word);
  await editorShows('Note');
  await key('Control+y');
  await editorShows('Memo');
  await shot('workspace-redo',true);
  await key('Control+z');
  await editorShows('Note');
  await key('Control+Shift+h');
  await delay(350);
  await key('Control+a');
  await page.keyboard.type('Note');
  await key('Enter');
  await delay(820);
  await key('Tab');
  await page.keyboard.type('Card');
  await delay(1000);
  await page.locator('.search-widget [aria-label^="Replace All"]').first().click({timeout:4000});
  await delay(620);
  await shot('workspace-replace-confirm',true);
  await key('Enter');
  await delay(1200);
  await key('Control+1');
  await editorShows('Card');
  await key('Control+z');
  await delay(850);
  await shot('workspace-replace-undo',true);
}
