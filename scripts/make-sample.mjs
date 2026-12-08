#!/usr/bin/env node
// Generates synthetic sample ads in sample/{lib,psd}, then runs build-data on them
// and decorates one entry with a 3-panel view.
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const sizes = [[300, 250], [728, 90], [160, 600]];
const BG = '#6b6b6b'; // every banner uses the same grey

// variant: 'same' | 'noise' (tiny shift) | 'moved' (title moved) | 'broken' (big wrong block)
const svg = (w, h, f, variant) => {
  const x = variant === 'moved' ? w * 0.62 : w * 0.5 + (variant === 'noise' ? 1 : 0);
  const y = variant === 'moved' ? h * 0.75 : h * 0.5;
  const fs = Math.min(h * 0.3, w * 0.17);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${BG}"/>
  <text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="${fs}" fill="#fff">Image ${f}</text>
  ${variant === 'broken' ? `<rect x="${w * 0.4}" width="${w * 0.6}" height="${h}" fill="#1a1a1a"/>` : ''}
</svg>`;
};

const variants = { '300x250_f1': 'same', '300x250_f2': 'noise', '300x250_f3': 'moved',
  '728x90_f1': 'same', '728x90_f2': 'broken', '160x600_f1': 'noise' };

await mkdir('sample/lib', { recursive: true });
await mkdir('sample/psd', { recursive: true });
for (const [w, h] of sizes) {
  for (let f = 1; f <= 3; f++) {
    const key = `${w}x${h}_f${f}`;
    if (!variants[key]) continue;
    await sharp(Buffer.from(svg(w, h, f, 'same'))).png().toFile(`sample/psd/${key}.png`);
    await sharp(Buffer.from(svg(w, h, f, variants[key]))).jpeg({ quality: 82 }).toFile(`sample/lib/${key}.jpg`);
  }
}
execFileSync('node', ['scripts/build-data.mjs', 'sample/lib', 'sample/psd'], { stdio: 'inherit' });

// Demo extra: a 3-panel entry (A vs B vs C).
const data = JSON.parse(await readFile('public/data.json', 'utf8'));
const find = (s, f) => data.find((d) => d.size === s && d.f === f);
const b = find('300x250', 1);
await copyFile('sample/lib/300x250_f2.jpg', 'public/images/lib/300x250_f2_alt.jpg');
b.panels = [['Library', b.lib], ['F4 export', 'images/lib/300x250_f2_alt.jpg'], ['Board 4', b.psd]];
await writeFile('public/data.json', JSON.stringify(data, null, 2) + '\n');
