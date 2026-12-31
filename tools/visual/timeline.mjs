// Local file history in a throwaway VS Code profile and project.
export async function timeline({page,key,shot,command,delay}) {
  await key('Control+End');
  for(const entry of ['// Version one', '// Version two']) {
    await page.keyboard.type(entry);
    await key('Enter');
    await key('Control+s');
    await delay(1150);
  }
  await command('Local History: Create Entry');
  await page.keyboard.type('Before cleanup');
  await key('Enter');
  await delay(750);
  await key('Control+Home');
  await page.locator('.part.sidebar .pane-header').filter({ hasText: /Timeline/i }).click();
  await delay(900);
  await shot('timeline',true);
  const rows=page.locator('.part.sidebar .monaco-list-row').filter({hasText:/File Saved|Before cleanup/i});
  if(await rows.count()<2) throw Error('Expected at least two local history entries');
  await rows.last().click({button:'right'});
  await shot('timeline-menu',true);
  await key('Escape');
  await rows.last().click();
  await delay(750);
  await shot('timeline-compare',true);
  await key('Control+w');
  await command('Local History: Find Entry to Restore');
  await shot('history-files',true);
  await key('Enter');
  await delay(600);
  await shot('history-entries',true);
}
