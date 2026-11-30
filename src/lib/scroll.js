/**
 * Плавная прокрутка к секции.
 *
 * Своя анимация вместо `window.scrollTo({ behavior: 'smooth' })`: встроенная
 * реализация Chrome глотает повторные вызовы, если предыдущая прокрутка ещё
 * не завершилась, и переходы по меню «не доезжали» до цели. Здесь каждый новый
 * вызов отменяет предыдущий и всегда приходит ровно в точку.
 */

let running = 0;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Прокрутить окно к абсолютной координате Y. */
export function scrollToY(target, duration = 900) {
  if (typeof window === 'undefined') return;
  cancelAnimationFrame(running);

  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const to = Math.min(Math.max(0, Math.round(target)), max);
  const from = window.scrollY;
  const dist = to - from;

  if (prefersReduced() || Math.abs(dist) < 2) {
    window.scrollTo(0, to);
    return;
  }

  // Длинные перелёты не должны тянуться бесконечно, короткие — ощущаться вязкими.
  const ms = Math.min(duration, 320 + Math.abs(dist) * 0.35);
  const start = performance.now();

  const frame = (now) => {
    const t = Math.min(1, (now - start) / ms);
    window.scrollTo(0, from + dist * easeInOutCubic(t));
    if (t < 1) running = requestAnimationFrame(frame);
  };
  running = requestAnimationFrame(frame);
}

/** Прокрутить к элементу по CSS-селектору. */
export function scrollToSel(sel) {
  const el = document.querySelector(sel);
  if (!el) return;
  scrollToY(el.getBoundingClientRect().top + window.scrollY);
}
