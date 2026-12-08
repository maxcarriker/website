// Shrinks big photos in assets/images and removes hidden photo data (like location).
// Run with: node scripts/shrink-images.mjs   (the site's GitHub build also runs it)
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const DIR = 'assets/images';
const MAX = 1600; // longest side, in pixels

for (const name of await readdir(DIR)) {
  if (!/\.(jpe?g|png)$/i.test(name)) continue;
  const path = join(DIR, name);
  const input = await readFile(path);
  const meta = await sharp(input).metadata();
  const tooBig = Math.max(meta.width, meta.height) > MAX;
  if (!tooBig && !meta.exif) continue; // already small and clean

  let img = sharp(input).rotate() // keep it the right way up
    .resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
  img = /png$/i.test(name) ? img.png() : img.jpeg({ quality: 80, mozjpeg: true });
  const output = await img.toBuffer(); // metadata is left out by default
  await writeFile(path, output);
  console.log(`${name}: ${(input.length / 1e6).toFixed(1)} MB -> ${(output.length / 1e6).toFixed(2)} MB`);
}
