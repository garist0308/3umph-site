/**
 * Путь к файлу из `public/` с учётом базового пути сборки.
 *
 * На GitHub Pages сайт живёт в подпапке (`/3umph-site/`), поэтому абсолютные
 * пути вида `/covers/01.webp` ведут в никуда. Все ссылки на статику проходят
 * через эту функцию; локально BASE_URL равен `/`, и ничего не меняется.
 *
 * @param {string} path путь от корня public, например `/covers/01.webp`
 */
export function asset(path) {
  if (!path) return path;
  if (/^(https?:)?\/\//.test(path)) return path;
  return import.meta.env.BASE_URL.replace(/\/$/, '') + (path.startsWith('/') ? path : '/' + path);
}
