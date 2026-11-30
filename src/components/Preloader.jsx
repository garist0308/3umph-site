import { useEffect, useRef, useState } from 'react';

const WATCH = 10;          // сколько обложек ждём перед показом
const BAIL_MS = 5000;      // страховка: не держать заставку дольше этого

/**
 * Заставка: ждёт первые обложки, чтобы герой и 3D-сцена открылись уже с картинками.
 * Эффект выполняется ровно один раз — пропсы снимаются в ref, иначе любой
 * ре-рендер родителя сбрасывал бы счётчик загрузки.
 */
export function Preloader({ covers, onDone }) {
  const [pct, setPct] = useState(0);
  const [out, setOut] = useState(false);
  const once = useRef({ covers, onDone });

  useEffect(() => {
    const { covers: list, onDone: done } = once.current;
    const batch = list.slice(0, WATCH);
    let loaded = 0;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      setPct(100);
      setOut(true);
      setTimeout(done, 650);
    };
    const tick = () => {
      loaded += 1;
      setPct(Math.round((loaded / batch.length) * 100));
      if (loaded >= batch.length) setTimeout(finish, 220);
    };

    if (!batch.length) finish();
    const imgs = batch.map((src) => {
      const img = new Image();
      img.onload = tick;
      img.onerror = tick;
      img.src = src;
      return img;
    });

    const bail = setTimeout(finish, BAIL_MS);
    return () => {
      clearTimeout(bail);
      imgs.forEach((i) => { i.onload = null; i.onerror = null; });
    };
  }, []);

  return (
    <div className={'pre' + (out ? ' out' : '')} role="status" aria-live="polite">
      <div className="pre-in">
        <div className="pre-mark"><b>3</b>UMPH</div>
        <div className="pre-bar"><i style={{ width: pct + '%' }} /></div>
        <div className="pre-n">{String(pct).padStart(3, '0')} — ЗАГРУЗКА АРХИВА</div>
      </div>
    </div>
  );
}
