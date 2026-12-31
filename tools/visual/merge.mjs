// Real, divergent Git commits in an isolated reference workspace.
export async function merge({page,key,shot,command,delay,waitFor}) {
  const button = name => page.getByText(name,{exact:true}).first();
  const exists = name => button(name).isVisible();
  const click = async name => {
    await button(name).click({timeout:4000});
    await delay(550);
    await page.mouse.move(1271,789);
  };
  await delay(900);
  await shot('merge-conflicts',true);
  if(await exists('Accept Current Change')) {
    await click('Accept Current Change');
    await shot('merge-current',true);
    await key('Control+z');
    await delay(800);
    if(await exists('Compare Changes')) {
      await click('Compare Changes');
      await shot('merge-compare',true);
      await key('Control+w');
      await delay(650);
    }
  }
  await key('Control+Shift+g');
  await delay(750);
  await shot('merge-source',true);
  await key('Control+Shift+e');
  await key('Control+1');
  await delay(450);
  if(await exists('Resolve in Merge Editor')) await click('Resolve in Merge Editor');
  else await command('Git: Open Merge Editor');
  await delay(900);
  await shot('merge-editor',true);
  const items = await page.locator('.merge-editor .codelens-decoration, .merge-editor .actions-container, .merge-editor button').allTextContents();
  console.log('Merge controls',JSON.stringify(items).slice(0,600));
  if(await exists('Accept Incoming')) {
    await click('Accept Incoming');
    await shot('merge-incoming',true);
    if(await exists('Accept Current')) {
      await click('Accept Current');
      await shot('merge-both',true);
      if (await exists('1 Conflict Remaining')) await click('1 Conflict Remaining');
      else await command('Merge Editor: Go to Next Unhandled Conflict');
      await delay(350);
      await shot('merge-next',true);
      if (await exists('Accept Current')) {
        await click('Accept Current');
        await shot('merge-resolved',true);
      }
    }
  }
}
