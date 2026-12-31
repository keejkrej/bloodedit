// Optional reference capture. The application never imports this tool.
// The browser sees only the synthetic notes fixture and local test server.
import { open } from '@vscode/test-web';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.join(root, 'out', 'visual');
const host = 'localhost';
const commit = 'c8a9e84ff2ee7145a054e64601e1e08d43ac3951';
const data = path.resolve(process.env.BLOODEDIT_WEB_CACHE ?? path.join(root, '.ref', 'web'));
fs.mkdirSync(out, { recursive: true });
const available = net.createServer();
await new Promise((resolve, reject) => available.once('error', reject).listen(0, host, resolve));
const { port } = available.address();
await new Promise(resolve => available.close(resolve));
const server = await open({ host, port, commit, testRunnerDataDir: data, browserType: 'none',
  folderPath: path.join(here, 'notes') });
let browser;
try {
  browser = await chromium.launch({channel: process.env.BLOODEDIT_BROWSER ?? 'msedge', headless: true});
  const page = await browser.newPage({viewport: {width: 1280, height: 800}, colorScheme: 'dark'});
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const local = url.hostname === host || url.hostname.endsWith('.localhost') || ['blob:', 'data:'].includes(url.protocol);
    return local ? route.continue() : route.abort();
  });
  const click = key => page.keyboard.press(key);
  async function theme(name) {
    await click('Escape');
    await click('Control+K');
    await click('Control+T');
    await page.locator('.quick-input-widget input').first().waitFor({state: 'visible'});
    await page.keyboard.type(name === 'Dark' || name === 'Light' ? name + ' 2026' : name);
    await page.waitForTimeout(380);
    await click('Enter');
    await page.waitForTimeout(650);
  }
  async function shot(view, measure = false) {
    const base = path.join(out, 'reference-' + view);
    await page.screenshot({path: base + '.png'});
    if (!measure) return;
    const boxes = await page.evaluate(() => {
      const result = {};
      for (const selector of ['.part.titlebar', '.part.sidebar', '.part.editor', '.part.statusbar',
        '.monaco-editor', '.monaco-editor .view-line', '.monaco-editor .minimap', '.monaco-list-row']) {
        const node = [...document.querySelectorAll(selector)].find(e => e.getBoundingClientRect().width);
        if (!node) continue;
        const {x,y,width,height} = node.getBoundingClientRect();
        result[selector] = {x,y,width,height, background: getComputedStyle(node).backgroundColor};
      }
      return result;
    });
    fs.writeFileSync(base + '.json', JSON.stringify({commit, boxes}, null, 2));
  }
  await page.goto('http://' + host + ':' + port);
  await page.waitForSelector('.monaco-workbench');
  await page.getByText('src',{exact:true}).first().waitFor({state:'visible', timeout:40000});
  await theme('Dark');
  await page.getByText('src',{exact:true}).first().click();
  await page.getByText('outline.ts',{exact:true}).first().dblclick();
  await page.waitForSelector('.view-lines .view-line');
  await page.waitForTimeout(1700);
  await shot('dark', true);
  await click('F1');
  await page.waitForTimeout(350);
  await shot('commands');
  await click('Escape');
  for (const [view,key] of [['files','Control+p'],['symbols','Control+Shift+o']]) {
    await click(key);
    await page.waitForTimeout(500);
    await shot(view);
    await click('Escape');
  }
  await click('Control+k');
  await click('Control+t');
  await page.waitForTimeout(500);
  await shot('themes');
  await click('Escape');
  await page.waitForTimeout(320);
  await click('Control+h');
  await page.waitForTimeout(350);
  await shot('replace');
  await click('Escape');
  await click('Control+Shift+f');
  await page.keyboard.type('note');
  await page.waitForTimeout(900);
  await shot('search');
  await click('Escape');
  await click('Control+Shift+e');
  await click('Control+1');
  await page.waitForTimeout(350);
  await click('Control+Shift+m');
  await page.waitForTimeout(500);
  await shot('problems');
  await click('Control+j');
  await click('Control+1');
  await page.waitForTimeout(350);
  await theme('Monokai');
  await shot('monokai', true);
  await theme('Light');
  await shot('light', true);
  await theme('Dark');
  await click('Control+\\');
  await page.waitForTimeout(600);
  await shot('split');
  await click('Control+w');
  await page.waitForTimeout(500);
  await click('Control+,');
  await page.waitForTimeout(1000);
  await shot('settings');
  await click('Escape');
  await page.waitForTimeout(300);
  await click('Control+k');
  await click('Control+s');
  await page.waitForTimeout(900);
  await shot('keybindings');
  console.log('Captured VS Code Insiders Web ' + commit + ' in ' + out);
} finally {
  await browser?.close();
  server.dispose();
}
