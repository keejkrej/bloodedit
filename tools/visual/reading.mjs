// These are ordinary navigation gestures in the TypeScript sample. Start
// with a ready provider, matching the native capture after granting trust.
export async function reading({page,key,shot,delay,semanticReady}) {
  await semanticReady();
  await page.mouse.click(563,249);
  await page.mouse.move(90,610);
  await key('Control+k');
  await key('Control+i');
  await page.waitForSelector('.monaco-editor .monaco-hover', {timeout: 10000});
  await shot('reading-hover', true);
  await key('Escape');
  await key('Control+t');
  await delay(350);
  await page.keyboard.type('outline');
  await delay(550);
  await shot('reading-symbols',true);
  await key('Escape');
  await delay(290);
  // "items" has a different binding in the later map callback.
  await page.mouse.click(552,361);
  await page.mouse.move(90,610);
  await page.waitForSelector('.monaco-editor .wordHighlightStrong', {timeout: 10000});
  await shot('reading-highlights',true);
  await key('F7');
  await delay(460);
  await shot('reading-next',true);
  await key('Shift+F7');
  await delay(300);
  await page.mouse.click(577,327);
  await page.mouse.move(90,610);
  await key('F12');
  await page.waitForFunction(()=>document.querySelector('.tab.active')?.textContent?.includes('types.ts'));
  await shot('reading-definition',true);
  await page.mouse.click(528,99);
  await page.mouse.move(90,610);
  await delay(260);
  await key('Shift+F12');
  await page.waitForSelector('.peekview-widget');
  await shot('reading-references',true);
}
