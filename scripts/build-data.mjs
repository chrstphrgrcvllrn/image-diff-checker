#!/usr/bin/env node
// Usage: node scripts/build-data.mjs <libDir> <psdDir> [--out public/data.json] [--images public/images]
// Pairs files by "<W>x<H>" and "f<N>" in their names (e.g. 300x250_f1.jpg <-> 300x250_f1.png),
// computes diff / px with sharp, copies images into public/images/{lib,psd}, writes data.json.
import { readdir, mkdir, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i === -1 ? def : args.splice(i, 2)[1];
};
const out = opt('--out', 'public/data.json');
const imagesDir = opt('--images', 'public/images');
const [libDir, psdDir] = args;
if (!libDir || !psdDir) {
  console.error('Usage: node scripts/build-data.mjs <libDir> <psdDir> [--out file] [--images dir]');
  process.exit(1);
}

const IMG = /\.(jpe?g|png|webp)$/i;
const keyOf = (name) => {
  const s = name.match(/(\d+)x(\d+)/i);
  const f = name.match(/(?:^|[^a-z])f(?:rame)?[-_ ]?(\d+)/i);
  return s ? { w: +s[1], h: +s[2], f: f ? +f[1] : 1 } : null;
};
const index = async (dir) => {
  const map = new Map();
  for (const name of (await readdir(dir)).sort()) {
    if (!IMG.test(name)) continue;
    const k = keyOf(name);
    if (!k) { console.warn(`skip (no WxH in name): ${name}`); continue; }
    map.set(`${k.w}x${k.h}_f${k.f}`, { name, ...k });
  }
  return map;
};

// Decode, flatten onto white, resize to the PSD render's size, return raw RGB.
const load = async (file, width, height) => {
  const img = sharp(file).flatten({ background: '#ffffff' }).removeAlpha();
  const resized = width ? img.resize(width, height, { fit: 'fill' }) : img;
  const { data, info } = await resized.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
};

const lib = await index(libDir);
const psd = await index(psdDir);
await mkdir(path.join(imagesDir, 'lib'), { recursive: true });
await mkdir(path.join(imagesDir, 'psd'), { recursive: true });
const rel = (p) => path.relative('public', p).split(path.sep).join('/');

const items = [];
for (const [key, l] of lib) {
  const p = psd.get(key);
  if (!p) { console.warn(`no PSD for ${l.name}`); continue; }
  const b = await load(path.join(psdDir, p.name));
  const a = await load(path.join(libDir, l.name), b.width, b.height);
  let sum = 0, over = 0;
  const n = b.width * b.height;
  for (let i = 0; i < n; i++) {
    let max = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a.data[i * 3 + c] - b.data[i * 3 + c]);
      sum += d;
      if (d > max) max = d;
    }
    if (max > 40) over++;
  }
  const diff = +(sum / (n * 3)).toFixed(1);
  const px = +((over / n) * 100).toFixed(1);
  await copyFile(path.join(libDir, l.name), path.join(imagesDir, 'lib', l.name));
  await copyFile(path.join(psdDir, p.name), path.join(imagesDir, 'psd', p.name));
  items.push({
    size: `${l.w}x${l.h}`, w: l.w, h: l.h, f: l.f,
    lib: rel(path.join(imagesDir, 'lib', l.name)),
    psd: rel(path.join(imagesDir, 'psd', p.name)),
    diff, px, ok: diff < 15 && px < 10,
  });
}
for (const [key, p] of psd) if (!lib.has(key)) console.warn(`no library image for ${p.name}`);

items.sort((x, y) => x.w * x.h - y.w * y.h || x.f - y.f);
await mkdir(path.dirname(out), { recursive: true });
await writeFile(out, JSON.stringify(items, null, 2) + '\n');
console.log(`${items.length} pairs → ${out} (${items.filter((i) => !i.ok).length} mismatch)`);
