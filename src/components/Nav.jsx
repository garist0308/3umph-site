import { memo, useCallback, useEffect, useState } from 'react';
import { scrollToSel } from '../lib/scroll.js';

const NAV = [
  ['#stand', 'Релизы'],
  ['#music', 'Музыка'],
  ['#disc', 'Дискография'],
  ['#bio', 'Биография'],
  ['#visual', 'Визуал'],
  ['#shows', 'Концерты'],
  ['#links', 'Ссылки']
];

export const Nav = memo(function Nav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('locked', open);
    return () => document.body.classList.remove('locked');
  }, [open]);

  // Мобильное меню закрывается по Esc — иначе с клавиатуры из него не выйти.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = useCallback((e, href) => {
    e.preventDefault();
    setOpen(false);
    document.body.classList.remove('locked');
    scrollToSel(href);
  }, []);

  return (
    <>
      <nav className="nav" aria-label="Основная навигация">
        <a className="nav-mark" href="#top" onClick={(e) => go(e, '#top')}>3UMPH</a>
        <div className="nav-links">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} onClick={(e) => go(e, href)}>{label}</a>
          ))}
        </div>
        <button
          type="button"
          className={'nav-burger' + (open ? ' on' : '')}
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={open}
          aria-controls="nav-sheet"
        >
          <span /><span />
        </button>
      </nav>

      {open && (
        <div className="sheet" id="nav-sheet">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} onClick={(e) => go(e, href)}>{label}</a>
          ))}
        </div>
      )}
    </>
  );
});
