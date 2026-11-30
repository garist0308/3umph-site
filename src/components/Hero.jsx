import { memo } from 'react';
import { artist, hero } from '../data/content.js';
import { scrollToSel } from '../lib/scroll.js';

export const Hero = memo(function Hero({ loaded }) {
  return (
    <section className="hero">
      <div className="hero-grid">
        <div>
          <p className="hero-kicker"><i aria-hidden="true" />{hero.kicker}</p>
          <h1 className="hero-h1">
            {hero.lines.map((line, i) => (
              <span key={line}>
                <i
                  style={{
                    transform: loaded ? 'none' : 'translateY(100%)',
                    opacity: loaded ? 1 : 0,
                    transitionDelay: `${0.15 + i * 0.09}s`
                  }}
                >
                  {line}
                </i>
              </span>
            ))}
          </h1>
          <p className="hero-sub">{hero.sub}</p>
        </div>

        <div className="hero-blurb">
          <p>{hero.blurb}</p>
          <p className="src">
            {artist.alias} · читается «{artist.reads}» · {artist.city}. Данные проверены {artist.checked}.
          </p>
        </div>
      </div>

      <button type="button" className="scroller" onClick={() => scrollToSel('#stand')}>
        ПРОКРУТКА
      </button>
    </section>
  );
});
