// Optional browser check for the local HTML reports, never a dependency of Bloodedit.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const folder=fileURLToPath(new URL('../../out/visual/',import.meta.url));
const browser=await chromium.launch(process.env.BLOODEDIT_BROWSER
  ? {executablePath:process.env.BLOODEDIT_BROWSER,headless:true}
  : {channel:process.platform==='win32'?'msedge':'chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1366,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url())});
  await page.route(/^https?:/,request=>request.abort());
  await page.goto(pathToFileURL(path.join(folder,'gallery.html')).href);
  const count=await page.locator('.card').count();
  assert.ok(count>=45);
  await page.locator('main img').evaluateAll(async images=>{
    for(const image of images)image.loading='eager';
    await Promise.all(images.map(i=>i.decode()));
  });
  await page.screenshot({path:path.join(folder,'gallery.png')});
  await page.keyboard.press('/');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'search');
  await page.keyboard.type('terminal');
  assert.equal(await page.locator('.card').count(),3);
  await page.locator('.card').first().click();
  await page.locator('#preview').evaluate(image=>image.decode());
  assert.equal(await page.locator('#caption').textContent(),'Terminal');
  await page.keyboard.press('ArrowRight');
  await page.locator('#preview').evaluate(image=>image.decode());
  assert.equal(await page.locator('#caption').textContent(),'Split terminal');
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({state:'hidden'});
  await page.locator('#search').fill('');
  await page.getByRole('button',{name:'Editing',exact:true}).click();
  assert.equal(await page.locator('section').count(),1);
  await page.getByRole('button',{name:'All',exact:true}).click();
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1366,height:900});
  if(await page.locator('#compareAll').isVisible()){
    await page.locator('.card').first().click();
    await page.locator('#compare').click();
    assert.ok(page.url().endsWith('index.html#dark'));
    const refs=await page.locator('#platform option').evaluateAll(items=>items.map(i=>i.value));
    for(const id of refs){
      await page.locator('#platform').selectOption(id);
      for(const name of ['light','commands','replace','search','dark']){
        await page.getByRole('button',{name,exact:true}).click();
        await page.locator('main img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
        assert.ok(await page.locator('main img').evaluateAll(images=>images.every(i=>i.naturalWidth>=1280)));
      }
    }
    await page.locator('#side').click();
    assert.equal(await page.locator('body.side').count(),1);
    console.log('Checked comparison modes for '+refs.length+' reference builds.');
  }
  assert.deepEqual(errors,[]);
  console.log('Checked '+count+' thumbnails, filtering, preview navigation, deep links, and mobile layout.');
} finally { await browser.close(); }
