/** Форматирование и нормализация. Чистые функции, без побочных эффектов. */

/** Типы релизов → подписи в интерфейсе. */
export const TYPE_RU = {
  ALBUM: 'Альбом',
  EP: 'EP',
  MULTI: 'Мульти-сингл',
  SINGLE: 'Сингл'
};

/**
 * Приводит название трека к виду, по которому можно сопоставить
 * релиз SoundCloud с релизом на площадках: снимает скобки, «w/», «prod.» и пунктуацию.
 */
export function norm(s = '') {
  return s
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]|「.*?」/g, ' ')
    .replace(/\bw\/.*$/, ' ')
    .replace(/prod\..*$/, ' ')
    .replace(/[#@.,!?—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Миллисекунды → «М:СС». */
export function fmt(ms) {
  if (!ms || !Number.isFinite(ms)) return '0:00';
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// Intl.NumberFormat заметно дороже, чем кажется: в сетке и плейлисте
// одни и те же числа форматируются на каждом рендере — кэшируем.
const numFormatter = new Intl.NumberFormat('ru-RU');
const numCache = new Map();

/** Число → «1 964 844». */
export function nf(n) {
  if (n == null) return '—';
  let v = numCache.get(n);
  if (v === undefined) {
    v = numFormatter.format(n);
    if (numCache.size < 512) numCache.set(n, v);
  }
  return v;
}

/** ISO-дата «2026-05-01» → «01.05.2026». */
export function ruDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

/** Склонение: 1 трек / 2 трека / 5 треков. */
export function plural(n, one, few, many) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

