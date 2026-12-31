// Compare the live private desktop to --headless-render. The window inherits
// the desktop's DPI, while native captures use two samples per logical pixel.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import assert from 'node:assert/strict';

function read(path) {
  return PNG.sync.read(readFileSync(new URL('../../out/' + path + '.png', import.meta.url)));
}
function averageError(a,b,[left,top,width,height]) {
  const scaleA = a.width / 1280, scaleB = b.width / 1280;
  let diff = 0;
  for (let y=top; y<top+height; y++) {
    for (let x=left; x<left+width; x++) {
      const i = 4*(Math.floor(y*scaleA)*a.width + Math.floor(x*scaleA));
      const j = 4*(Math.floor(y*scaleB)*b.width + Math.floor(x*scaleB));
      for (let c=0; c<3; c++) diff += Math.abs(a.data[i+c] - b.data[j+c]);
    }
  }
  return diff / (3*width*height);
}
const views = [
  ['editor', 'dark', [353,90,764,465]],
  ['commands', 'commands', [340,6,600,350]],
  ['find', 'find', [725,90,417,34]],
  ['search', 'search', [48,35,300,620]],
];
const window = read('window-editor');
for(const [scene,reference,region] of views) {
  const live = read('window-'+scene);
  const native = read('visual/native-'+reference);
  assert(Math.abs(live.width/live.height - 1.6)<0.002, 'Unexpected live viewport');
  const error = averageError(live,native,region);
  const delta = averageError(live,window,region);
  console.log(scene, 'mean RGB error', error.toFixed(3), 'change from startup', delta.toFixed(3));
  assert(error < (live.width===native.width ? 4 : 16), 'Check live window pixels for '+scene);
  if (scene!=='editor') assert(delta>3, 'Shortcut did not open '+scene);
}
