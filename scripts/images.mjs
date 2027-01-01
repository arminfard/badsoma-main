// Turns the originals in art/ into the images the site ships. Run `npm run images` after
// changing anything in art/, then commit the results.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const out = (name) => new URL(`../src/assets/${name}`, import.meta.url).pathname;
const pub = (name) => new URL(`../public/${name}`, import.meta.url).pathname;
const art = (name) => new URL(`../art/${name}`, import.meta.url).pathname;

const BAYER8 = (() => {
  let m = [[0]];
  while (m.length < 8) {
    const n = m.length;
    m = Array.from({ length: n * 2 }, (_, y) =>
      Array.from({ length: n * 2 }, (_, x) => 4 * m[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]),
    );
  }
  return m;
})();

const png = (pixels, width, height, channels) =>
  sharp(pixels, { raw: { width, height, channels } }).png({ palette: true, colours: 4, compressionLevel: 9 });

/** Atkinson dithering, the look of early Macintosh scans. */
async function oneBit(input, width, { gamma = 1, gain = 1 }) {
  const { data, info } = await sharp(input)
    .resize({ width, kernel: 'lanczos3' })
    .sharpen({ sigma: 0.8 })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { height } = info;
  const grey = Float32Array.from(data, (v) => Math.min(1, gain * (v / 255) ** gamma));
  const bits = Buffer.alloc(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const on = grey[i] > 0.5;
      bits[i] = on ? 255 : 0;
      const error = (grey[i] - (on ? 1 : 0)) / 8;
      for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) {
        if (x + dx >= 0 && x + dx < width && y + dy < height) grey[(y + dy) * width + x + dx] += error;
      }
    }
  }
  return png(bits, width, height, 1);
}

// --- Press photo. The original has solid black bars above and below; trim them.
const press = await sharp(art('press.png')).extract({ left: 0, top: 157, width: 2360, height: 1327 }).png().toBuffer();
const colour = (width) => sharp(press).resize({ width });
const jobs = [
  colour(1120).avif({ quality: 60 }).toFile(out('press-1120.avif')),
  colour(2240).avif({ quality: 50 }).toFile(out('press-2240.avif')),
  colour(1120).jpeg({ quality: 82, mozjpeg: true }).toFile(out('press-1120.jpg')),
  oneBit(press, 560, { gamma: 0.62, gain: 1.25 }).then((i) => i.toFile(out('press-1bit.png'))),
  oneBit(art('coffee-pot.jpg'), 558, { gamma: 0.7, gain: 1.35 }).then((i) => i.toFile(out('coffee-pot-1bit.png'))),
];

// --- Wordmark, traced from the EP cover. In wordmark.txt: # letter, + shadow, . nothing.
// A one-pixel black outline keeps the dither behind it from eating into the letters.
const traced = (await readFile(art('wordmark.txt'), 'utf8')).trim().split('\n');
const [W, H] = [traced[0].length + 2, traced.length + 2];
const near = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy]));
const grid = Array.from({ length: H }, (_, y) =>
  Array.from({ length: W }, (_, x) => {
    const at = (dx, dy) => traced[y - 1 + dy]?.[x - 1 + dx] ?? '.';
    if (at(0, 0) !== '.') return at(0, 0);
    return near.some(([dx, dy]) => at(dx, dy) === '#') ? '+' : '.';
  }).join(''),
);
const INK = { '#': [255, 255, 255, 255], '+': [0, 0, 0, 255], '.': [0, 0, 0, 0] };
const wordmark = Buffer.from(grid.flatMap((row) => [...row].flatMap((c) => INK[c])));
jobs.push(png(wordmark, W, H, 4).toFile(out('wordmark.png')));

// --- The field behind it: an ordered-dither gradient, 8 cells wide so it tiles sideways.
const field = (width, height) =>
  Buffer.from(
    Array.from({ length: width * height }, (_, i) => {
      const [x, y] = [i % width, Math.floor(i / width)];
      const density = 0.34 * (1 - y / (height - 1)) ** 0.9;
      return (BAYER8[y % 8][x % 8] + 0.5) / 64 < density ? 255 : 0;
    }),
  );
jobs.push(png(field(8, 64), 8, 64, 1).toFile(out('field.png')));

// --- Link preview: the same hero at 1200x630.
const scale = 8;
const upscale = (image, w, h) => image.resize(w * scale, h * scale, { kernel: 'nearest' }).png().toBuffer();
jobs.push(
  Promise.all([upscale(png(field(150, 79), 150, 79, 1), 150, 79), upscale(png(wordmark, W, H, 4), W, H)]).then(
    ([back, front]) =>
      sharp(back)
        .composite([{ input: front, left: Math.round((1200 - W * scale) / 2), top: 120 }])
        .extract({ left: 0, top: 0, width: 1200, height: 630 })
        .png({ palette: true, colours: 4 })
        .toFile(pub('og.png')),
  ),
);

// --- Favicon: the wordmark's "b" on black.
const b = { left: 0, top: 0, width: 17, height: H };
jobs.push(
  png(wordmark, W, H, 4)
    .toBuffer()
    .then((buffer) => sharp(buffer).extract(b).toBuffer())
    .then((glyph) =>
      sharp({ create: { width: 46, height: 46, channels: 3, background: '#000' } })
        .composite([{ input: glyph, left: 14, top: Math.round((46 - H) / 2) }])
        .png()
        .toBuffer(),
    )
    .then((icon) => sharp(icon).resize(184, 184, { kernel: 'nearest' }).png({ palette: true }).toFile(pub('favicon.png'))),
);

// --- Dissolve: the same dither pattern as a CSS mask, filling in over a few hard steps.
const STEPS = 8;
const frames = Array.from({ length: STEPS }, (_, step) => {
  let d = '';
  BAYER8.forEach((row, y) => row.forEach((v, x) => v < (64 * step) / STEPS && (d += `M${x} ${y}h1v1h-1z`)));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'><path d='${d}'/></svg>`;
  return `  ${((100 * step) / STEPS).toFixed(1)}% { mask-image: url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/'/g, '%27')}"); }`;
});
jobs.push(
  writeFile(
    new URL('../src/dissolve.css', import.meta.url),
    `/* Generated by scripts/images.mjs. */\n@keyframes dissolve {\n${frames.join('\n')}\n  100% { mask-image: none; }\n}\n`,
  ),
);

await Promise.all(jobs);
console.log(`wordmark ${W}x${H}`);
