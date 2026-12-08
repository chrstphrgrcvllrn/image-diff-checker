// Browser-side equivalent of scripts/build-data.mjs: pair files by name, diff on a canvas.
const MAX = 800; // longest side used for diffing (speed)

export const keyOf = (name) => {
  const s = name.match(/(\d+)x(\d+)/i);
  if (!s) return null;
  const f = name.match(/(?:^|[^a-z])f(?:rame)?[-_ ]?(\d+)/i);
  return { w: +s[1], h: +s[2], f: f ? +f[1] : 1 };
};

const decode = (url) =>
  new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('decode failed'));
    img.src = url;
  });

const pixels = (img, w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
};

// Same maths as the node script: mean abs diff (0-255) and % of pixels with any channel > 40.
export async function diffUrls(urlA, urlB) {
  const [a, b] = await Promise.all([decode(urlA), decode(urlB)]);
  const k = Math.min(1, MAX / Math.max(a.naturalWidth, a.naturalHeight));
  const w = Math.max(1, Math.round(a.naturalWidth * k));
  const h = Math.max(1, Math.round(a.naturalHeight * k));
  const pa = pixels(a, w, h), pb = pixels(b, w, h);
  let sum = 0, over = 0;
  for (let i = 0; i < pa.length; i += 4) {
    let max = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(pa[i + c] - pb[i + c]);
      sum += d;
      if (d > max) max = d;
    }
    if (max > 40) over++;
  }
  const n = w * h;
  const diff = +(sum / (n * 3)).toFixed(1);
  const px = +((over / n) * 100).toFixed(1);
  return { diff, px, ok: diff < 15 && px < 10 };
}

// slots: [{ label, files: File[] }]; the first slot is the reference every other one is diffed against.
export async function buildItems(slots, onProgress) {
  const urls = [];
  const maps = slots.map((s) => {
    const m = new Map();
    for (const f of s.files) {
      const k = keyOf(f.name);
      if (!k) continue;
      const url = URL.createObjectURL(f);
      urls.push(url);
      m.set(`${k.w}x${k.h}_f${k.f}`, { ...k, url });
    }
    return m;
  });
  const [ref, ...others] = maps;
  const keys = [...ref.keys()].filter((key) => others.some((m) => m.has(key)));
  const items = [];
  let done = 0;
  for (const key of keys) {
    const a = ref.get(key);
    const panels = [[slots[0].label, a.url]];
    const results = [];
    for (let i = 0; i < others.length; i++) {
      const o = others[i].get(key);
      if (!o) continue;
      const r = await diffUrls(a.url, o.url);
      panels.push([slots[i + 1].label, o.url]);
      results.push({ label: slots[i + 1].label, ...r });
    }
    const first = results[0];
    items.push({
      size: `${a.w}x${a.h}`, w: a.w, h: a.h, f: a.f,
      lib: panels[0][1], psd: panels[1][1],
      diff: first.diff, px: first.px,
      ok: results.every((r) => r.ok),
      score: results.map((r) => `${r.label}: diff ${r.diff} · ${r.px}% px`).join('  |  '),
      panels,
    });
    onProgress?.(++done, keys.length);
  }
  items.sort((x, y) => x.w * x.h - y.w * y.h || x.f - y.f);
  return { items, urls, skipped: ref.size - keys.length };
}
