/**
 * Превращение пикселей обложки в облако точек.
 *
 * Вынесено отдельным чистым модулем: так его можно прогнать вне браузера
 * (см. scripts/preview-sampler.mjs) и глазами проверить, что облако
 * действительно повторяет картинку.
 */

/** Сетка сэмплирования. 150×150 — предел, за которым точки сливаются. */
export const GRID = 150;
/** Ниже этой яркости пиксель считается фоном и веса не получает. */
export const LUMA_FLOOR = 0.03;

const luma = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/**
 * @param {Uint8ClampedArray|Uint8Array} data RGBA-пиксели GRID×GRID
 * @param {number} count сколько точек вернуть
 * @param {() => number} rnd источник случайности (для тестов можно подменить)
 * @returns {{pos: Float32Array, col: Float32Array}} позиции и цвета точек
 */
export function sampleCover(data, count, rnd = Math.random) {
  const N = GRID * GRID;
  const lum = new Float32Array(N);
  const cdf = new Float32Array(N);

  // Вес пикселя — его яркость: светлые участки получают больше точек.
  // Равномерная выборка на тёмных обложках давала редкую пыль, а чёрные
  // точки при аддитивном блендинге вообще не видны.
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const o = i * 4;
    const l = luma(data[o], data[o + 1], data[o + 2]);
    lum[i] = l;
    if (l >= LUMA_FLOOR) acc += Math.pow(l, 0.75);
    cdf[i] = acc;
  }
  const total = acc;

  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    let px;
    if (total <= 0) {
      px = (rnd() * N) | 0;
    } else {
      // Стратифицированная выборка по CDF: равномернее, чем чистый random.
      const target = ((i + rnd()) / count) * total;
      let lo = 0;
      let hi = N - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      px = lo;
    }

    const o = px * 4;
    const x = px % GRID;
    const y = (px / GRID) | 0;

    // Гамма 0.8 с небольшим усилением: тёмные, но не чёрные пиксели остаются видимыми.
    const r = Math.min(1, Math.pow(data[o] / 255, 0.8) * 1.15);
    const g = Math.min(1, Math.pow(data[o + 1] / 255, 0.8) * 1.15);
    const b = Math.min(1, Math.pow(data[o + 2] / 255, 0.8) * 1.15);

    pos[i * 3] = (x / GRID - 0.5) * 2.5 + (rnd() - 0.5) * 1.6 / GRID;
    pos[i * 3 + 1] = (0.5 - y / GRID) * 2.5 + (rnd() - 0.5) * 1.6 / GRID;
    pos[i * 3 + 2] = (lum[px] - 0.42) * 0.85 + (rnd() - 0.5) * 0.045;
    col[i * 3] = r;
    col[i * 3 + 1] = g;
    col[i * 3 + 2] = b;
  }

  return { pos, col };
}
