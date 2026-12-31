// Exercise TypeScript diagnostics on the same document in both editors.
export async function diagnostics({page,key,shot,delay}) {
  await page.waitForSelector('.monaco-editor .squiggly-error');
  await page.mouse.move(90,610);
  await shot('diagnostics',true);
  await key('F8');
  await page.waitForSelector('.monaco-editor .marker-widget');
  await shot('problem-first',true);
  await key('F8');
  await shot('problem-next',true);
  await key('Shift+F8');
  await shot('problem-previous',true);
  await key('Escape');
  await delay(350);
  await page.mouse.move(597,328);
  await delay(800);
  await shot('problem-hover',true);
  await page.mouse.move(90,610);
  await key('Escape');
  await key('Control+.');
  await shot('problem-fix',true);
  await key('Escape');
  await key('Control+Shift+m');
  await shot('problem-panel',true);
}
