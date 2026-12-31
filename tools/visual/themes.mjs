// Check the actual shipped theme manifests against native rendered pixels.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.join(root, 'out', 'visual', 'themes');
const fixture = path.join(here, 'notes');
const file = path.join(fixture, 'src', 'outline.ts');
const exe = path.resolve(process.argv[2] ?? path.join(root, 'out', process.platform === 'win32' ? 'bloodedit.exe' : 'bloodedit'));
const dir = path.join(root, 'desktop', 'assets', 'extensions');
const themes = fs.readdirSync(dir).flatMap(name => {
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, name, 'package.json'), 'utf8'));
  return pkg.contributes.themes ?? [];
});
assert.equal(themes.length, 19);
fs.mkdirSync(out, {recursive:true});
const cards=[];
function luminance(pixels,offset) {
  const linear = i => {
    const n = pixels[offset+i]/255;
    return n <= 0.04045 ? n / 12.92 : ((n+0.055)/1.055)**2.4;
  };
  return 0.2126*linear(0) + 0.7152*linear(1) + 0.0722*linear(2);
}
for (const [i,theme] of themes.entries()) {
  const name = theme.label;
  const target = path.join(out, String(i) + '.png');
  const run = spawnSync(exe, [fixture,file,'--no-profile','--theme',name,'--headless-render',target,'--frames','2'],
    {windowsHide:true,encoding:'utf8',timeout:45000});
  if (run.error) throw run.error;
  assert.equal(run.status,0,name + '\n' + run.stderr + run.stdout);
  const png = PNG.sync.read(fs.readFileSync(target));
  const scale = png.width / 1280;
  assert.ok([1,2].includes(scale) && png.height===800*scale);
  const offset = (x,y) => (y*png.width+x)*4;
  const pos = offset(810*scale,625*scale);
  const bg = luminance(png.data,pos);
  const rgb = png.data.subarray(pos,pos+3).toString('hex');
  let ink=0;
  for (let y=114*scale;y<526*scale;y++) for(let x=421*scale;x<986*scale;x++) {
    const light = luminance(png.data,offset(x,y));
    if ((Math.max(bg,light)+.05)/(Math.min(bg,light)+.05)>3) ink++;
  }
  assert.ok(ink > 3100*scale*scale, name + ' lacks visible editor text');
  const safe = name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  cards.push('<a href="'+i+'.png"><img loading="lazy" src="'+i+'.png" alt="">'+safe+'<span>#'+rgb+'</span></a>');
}
fs.writeFileSync(path.join(out,'index.html'),'<!DOCTYPE html><html lang="en"><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Bloodedit · Color themes</title>'+
  '<style>body{margin:2.5vw;background:#121314;color:#ededed;font:14px/1.6 "Segoe UI",sans-serif}'+
  'h1{font-size:20px;font-weight:600}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(520px,100%),1fr));gap:26px}'+
  'a{color:inherit;text-decoration:none}a:hover{color:#48a0c7}span{float:right;color:#999}'+
  'img{width:100%;aspect-ratio:1.6;display:block;margin-bottom:6px;border-radius:6px;outline:1px solid #444}</style>'+
  '<h1>Bloodedit · Color themes</h1><p>Open any theme at full resolution. Use Ctrl+K Ctrl+T to switch themes in Bloodedit.</p>'+
  '<main>'+cards.join('')+'</main></html>');
console.log('Verified '+themes.length+' color themes in '+out);
