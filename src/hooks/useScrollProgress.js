import { useEffect, useRef, useState } from 'react';

/**
 * Позиция скролла в «экранах» (0 = верх страницы, 1 = второй экран).
 *
 * Значение пишется в ref — 3D-сцена читает его в своём кадре, поэтому
 * прокрутка не вызывает ре-рендер React. Отдельно отдаётся булев `visible`:
 * по нему сцена останавливает рендер, когда уезжает из вида.
 *
 * @param {number} hideAfter за сколько экранов сцена считается невидимой
 */
export function useScrollProgress(hideAfter = 2.2) {
  const ref = useRef(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let raf = 0;
    let lastVisible = true;

    const measure = () => {
      raf = 0;
      const vh = window.innerHeight || document.documentElement.clientHeight || 1;
      const v = window.scrollY / vh;
      ref.current = v;
      const next = v < hideAfter;
      if (next !== lastVisible) {
        lastVisible = next;
        setVisible(next);
      }
    };
    // Скролл летит десятками событий в секунду — считаем не чаще кадра.
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [hideAfter]);

  return { ref, visible };
}
