// Deterministic RGB, transparency, and aspect-ratio test for both renderers.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

export function palette(folder) {
  const img = new PNG({width:420, height:280});
  const chips = ['a7d6fd','6594ed','ae94f9','f0a8e7','ff8176','ffbf64','9ddaaf'];
  for (let y=0;y<img.height;y++) for (let x=0;x<img.width;x++) {
    const color = Buffer.from(chips[Math.floor(x/60)],'hex');
    const i=(y*img.width+x)*4;
    const strength = y<140 ? 1 : 1 - Math.floor((y-105)/35)*0.18;
    for (let c=0;c<3;c++) img.data[i+c]=Math.round(color[c]*strength);
    img.data[i+3] = y<245 ? 255 : (x%60 < 30 ? 0 : 128);
  }
  const file=path.join(folder,'test','palette.png');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,PNG.sync.write(img));
  return file;
}


// Simple geometric samples with known colors, alpha, bounds and gradients.
// Both reference and native builds receive the same local files.
export function mediaChecks(folder) {
  const img = palette(folder);
  const vector=path.join(folder,'test','signal.svg');
  const notes=path.join(folder,'test','swatches.md');
  fs.writeFileSync(vector,[
    '<svg width="420" height="180" viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg">',
    '  <defs>',
    '    <linearGradient id="ramp">',
    '      <stop offset="0%" stop-color="#7c5cea"/>',
    '      <stop offset="100%" stop-color="#32cdbc"/>',
    '    </linearGradient>',
    '  </defs>',
    '  <rect x="10" y="10" width="400" height="160" rx="26" fill="#141d31"/>',
    '  <circle cx="77" cy="90" r="44" fill="#ffbf64"/>',
    '  <path d="M153 115L193 54L243 124L295 57L332 93H375"',
    '        stroke="url(#ramp)" stroke-width="14" fill="none" stroke-linejoin="round"/>',
    '</svg>',
  ].join('\n')+'\n');
  fs.writeFileSync(notes,[
    '# Design assets', '', '## Signal icon', '', '![Signal](./signal.svg)', '',
    '## Palette', '', '![Palette](./palette.png)', '', 'End of samples.', '',
  ].join('\n'));
  return {img, vector, notes};
}
