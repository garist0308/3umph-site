/**
 * Пайплайн изображений.
 *
 * Вход  : assets-src/** (оригиналы 600×600 JPEG, скачанные из публичных API площадок)
 * Выход : public/covers/<id>.webp     — 600px, для 3D-сэмплера и арта плеера
 *         public/covers/<id>-sm.webp  — 256px, для сетки дискографии, мозаики и чипсов
 *         public/img/<name>.webp      — портреты
 *
 * Запуск: npm run images
 */
import { readdir, mkdir, stat } from 'node:fs/promises';
import { join, parse, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC_COVERS = join(ROOT, 'assets-src/covers');
const SRC_IMG = join(ROOT, 'assets-src/img');
const OUT_COVERS = join(ROOT, 'public/covers');
const OUT_IMG = join(ROOT, 'public/img');

const VARIANTS = [
  { suffix: '', size: 600, quality: 78 },
  { suffix: '-sm', size: 256, quality: 70 }
];

async function bytes(p) {
  try { return (await stat(p)).size; } catch { return 0; }
}

async function convert(srcDir, outDir, variants) {
  await mkdir(outDir, { recursive: true });
  const files = (await readdir(srcDir)).filter((f) => /\.(jpe?g|png)$/i.test(f));
  let inB = 0, outB = 0;

  for (const file of files) {
    const src = join(srcDir, file);
    inB += await bytes(src);
    for (const v of variants) {
      const out = join(outDir, `${parse(file).name}${v.suffix}.webp`);
      await sharp(src)
        .resize(v.size, v.size, { fit: 'cover' })
        .webp({ quality: v.quality, effort: 6 })
        .toFile(out);
      outB += await bytes(out);
    }
  }
  return { count: files.length, inB, outB };
}

const mb = (n) => (n / 1024 / 1024).toFixed(2) + ' MB';

const covers = await convert(SRC_COVERS, OUT_COVERS, VARIANTS);
const imgs = await convert(SRC_IMG, OUT_IMG, [{ suffix: '', size: 640, quality: 78 }]);

const inB = covers.inB + imgs.inB;
const outB = covers.outB + imgs.outB;
console.log(`covers: ${covers.count}, портреты: ${imgs.count}`);
console.log(`исходники ${mb(inB)} → webp ${mb(outB)}  (-${Math.round((1 - outB / inB) * 100)}%)`);
