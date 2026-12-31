// Use the normal TypeScript provider for the reference editor. A separate
// differential suite compares VS Code's built-in indentation fallback.
export async function folding({page,key,shot,delay}) {
  const chord=async second=>{
    await key('Control+k');
    await delay(240);
    await key('Control+'+second);
    await delay(550);
  };
  const go=async line=>{
    await key('Control+g');
    await delay(260);
    await page.keyboard.type(String(line));
    await key('Enter');
    await delay(450);
  };
  await page.mouse.move(86,600);
  await delay(1450);
  await shot('fold-gutter',true);
  await chord('0');
  await shot('fold-all',true);
  await chord('j');
  await go(14);
  await key('Control+Shift+[');
  await shot('fold-inside',true);
  await key('Control+Shift+[');
  await shot('fold-parent',true);
  await key('Control+Shift+]');
  await shot('fold-children',true);
  await chord('j');
  await go(1);
  await chord('2');
  await shot('fold-level',true);
  await chord('j');
  await go(12);
  await key('Shift+ArrowDown');
  await key('Shift+ArrowDown');
  await key('Shift+ArrowDown');
  await chord(',');
  await shot('fold-selection',true);
}
