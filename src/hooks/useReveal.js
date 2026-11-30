import { useEffect } from 'react';

/**
 * Появление блоков при скролле: вешает класс `in` на `.rv`.
 *
 * Наблюдатель создаётся один раз на набор зависимостей и отключается,
 * когда все элементы показаны, — чтобы не держать таймер на всё время жизни страницы.
 *
 * @param {ReadonlyArray<unknown>} deps пересоздать наблюдатель, когда в DOM появились новые `.rv`
 */
export function useReveal(deps) {
  useEffect(() => {
    const pending = () => document.querySelectorAll('.rv:not(.in)');
    if (!pending().length) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      pending().forEach((el) => el.classList.add('in'));
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -5% 0px' }
    );
    pending().forEach((el) => io.observe(el));

    // Подстраховка для случаев, когда IntersectionObserver не срабатывает:
    // мгновенный переход по якорю, восстановленная позиция скролла,
    // нулевая высота вьюпорта в скрытой вкладке.
    let timer = 0;
    const sweep = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const rest = pending();
      rest.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.95 && r.bottom > 0) el.classList.add('in');
      });
      if (!pending().length) stop();
    };
    const stop = () => {
      io.disconnect();
      window.removeEventListener('scroll', sweep);
      clearInterval(timer);
    };

    sweep();
    window.addEventListener('scroll', sweep, { passive: true });
    timer = setInterval(sweep, 700);

    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
