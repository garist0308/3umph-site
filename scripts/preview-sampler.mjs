/**
 * Проверка сэмплера обложек вне браузера.
 *
 * Берёт настоящие обложки, прогоняет через тот же `sampleCover`, что и сцена,
 * и «распыляет» полученные точки обратно в PNG с аддитивным блендингом —
 * как это делает шейдер. Если на выходе узнаётся обложка, значит облако
 * в 3D тоже соберётся правильно.
 *
 * Запуск: npm run check:sampler [имя.webp ...]
 * Результат: .preview/sampler/<имя>.png
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, dirname, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { sampleCover, GRID } from '../src/three/sampleCover.js';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, '.preview/sampler');
const SIZE = 420;            // размер картинки-проверки
const COUNT = 11000;         // столько же точек, сколько на десктопе
const DEFAULTS = ['26.webp', '32.webp', '02.webp', '17.webp'];

const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULTS;
await mkdir(OUT, { recursive: true });

for (const file of files) {
  const src = join(ROOT, 'public/covers', file);
  const { data } = await sharp(src)
    .resize(GRID, GRID, { fit: 'cover' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { pos, col } = sampleCover(data, COUNT);

  // Аддитивное наложение точек в буфер, как во фрагментном шейдере.
  const buf = new Float32Array(SIZE * SIZE * 3);
  let drawn = 0;
  for (let i = 0; i < COUNT; i++) {
    const nx = pos[i * 3] / 2.5 + 0.5;
    const ny = 0.5 - pos[i * 3 + 1] / 2.5;
    const x = Math.round(nx * (SIZE - 1));
    const y = Math.round(ny * (SIZE - 1));
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
    // В шейдере точка — диск с мягким краем, а не один пиксель:
    // накладываем ядро 3×3, иначе превью выглядит темнее реального рендера.
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const px2 = x + dx;
        const py2 = y + dy;
        if (px2 < 0 || py2 < 0 || px2 >= SIZE || py2 >= SIZE) continue;
        const w = dx === 0 && dy === 0 ? 0.5 : 0.18;
        const o = (py2 * SIZE + px2) * 3;
        buf[o] += col[i * 3] * w;
        buf[o + 1] += col[i * 3 + 1] * w;
        buf[o + 2] += col[i * 3 + 2] * w;
      }
    }
    drawn++;
  }

  const out = Buffer.alloc(SIZE * SIZE * 3);
  let lit = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = Math.min(255, Math.round(buf[i] * 255));
    out[i] = v;
    if (v > 12) lit++;
  }

  const name = parse(file).name + '.png';
  await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 3 } })
    .png()
    .toFile(join(OUT, name));

  const coverage = ((lit / (SIZE * SIZE * 3)) * 100).toFixed(1);
  console.log(`${file}: точек нарисовано ${drawn}/${COUNT}, заполнение кадра ${coverage}% → ${name}`);
}

await writeFile(join(OUT, '.gitignore'), '*\n');
