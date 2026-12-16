// Offline export for the website. Source sheets stay intact for the portable
// editions. Run after replacing one of the original WebP files.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { mkdir, stat } from 'node:fs/promises';

const directory = fileURLToPath(
  new URL('../public/art/arcade/atlas/', import.meta.url),
);
const variants = directory + 'web/';
await mkdir(variants, { recursive: true });

async function save(image, name, originalSize) {
  const { width, height, size } = await image
    .webp({ quality: 85, effort: 6, smartSubsample: true })
    .toFile(variants + name + '.webp');
  if (size >= originalSize) throw Error('Oversized thumbnail: ' + name);
  console.log(name, width, height, size);
}

// Retain the grid proportions used by CSS background-position. The largest
// card symbols in play have more pixels than the small menu icons.
for (const [name, width] of Object.entries({
  astrolabe: 640,
  nightingale: 768,
  teahouse: 768,
  damask: 672,
  quay: 704,
  silkroad: 768,
  crew: 480,
  day: 560,
  night: 560,
  liner: 1064,
  equinox: 944,
  opera: 864,
})) {
  const source = directory + name + '.webp';
  await save(
    sharp(source).resize({ width, withoutEnlargement: true }),
    name,
    (await stat(source)).size,
  );
}

// Each session visits one season/harbor at a time. Keep the native pixels
// of each square scene, including all four corners, for the board and picker.
for (const name of ['seasons', 'regatta']) {
  const source = directory + name + '.webp';
  const { width, height } = await sharp(source).metadata();
  if (width !== height * 2 || width % 4)
    throw Error('Expected 4 × 2 squares: ' + name);
  const side = width / 4;
  for (let i = 0; i < 8; i++) {
    const scene = sharp(source).extract({
      left: (i % 4) * side,
      top: Math.floor(i / 4) * side,
      width: side,
      height: side,
    });
    await save(scene, name + '-' + i, (await stat(source)).size);
  }
}
