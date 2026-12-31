// The disposable workbench contains one launch configuration which runs
// our checked-in sample, using the same node that drives the capture.
export async function debuggerViews({page, key, shot, delay}) {
  await key('Control+p');
  await delay(400);
  await page.keyboard.type('totals.js');
  const file = page.locator('.quick-input-list .monaco-list-row:visible').filter({ hasText: 'totals.js' }).first();
  await file.click({timeout:8000});
  await page.locator('.part.editor .tab.active .label-name:visible').filter({hasText:'totals.js'}).first().waitFor({timeout:6000});
  await key('Control+Home');
  for (let i=0;i<4;i++) await key('ArrowDown');
  await key('F9');
  await key('Control+Shift+d');
  await page.mouse.move(70,600);
  await delay(900);
  await shot('debug-ready', true);
  await key('F5');
  try {
    await page.locator('.debug-toolbar:visible .codicon-debug-continue:visible').first().waitFor({ timeout: 20000 });
    await page.locator('.part.sidebar .monaco-list-row:visible').filter({hasText:/factor/}).first().waitFor({timeout:14000});
    await page.mouse.move(560,435);
    await delay(750);
    await shot('debug-paused',true);
    await key('Control+Shift+y');
    await delay(700);
    await page.keyboard.type('sum * factor');
    await key('Enter');
    await delay(650);
    await shot('debug-eval',true);
    const toggle=page.locator('.part.sidebar .monaco-list-row:visible').filter({hasText:/values/}).first().locator('.monaco-tl-twistie');
    await toggle.click({timeout:6000});
    await page.mouse.move(560,435);
    await delay(500);
    await shot('debug-expanded',true);
    await key('F10');
    await delay(1000);
    await shot('debug-step',true);
    await key('F5');
    await delay(2100);
    await shot('debug-exit',true);
  } catch (error) {
    await shot('debug-failure', true);
    throw error;
  }
}
