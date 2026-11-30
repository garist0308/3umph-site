import { memo } from 'react';
import { artist, bio, influences, quotes, timeline } from '../data/content.js';

export const Bio = memo(function Bio() {
  return (
    <section id="bio" className="panel">
      <div className="wrap">
        <p className="eyebrow rv">Артист</p>
        <h2 className="sec rv">{artist.name}, {artist.city}</h2>

        <div className="bio">
          <div className="rv">
            {bio.map((b) => (
              <article className="bio-block" key={b.h}>
                <h3>{b.h}</h3>
                <p>{b.p}</p>
              </article>
            ))}
            <article className="bio-block">
              <h3>Влияния — со слов артиста</h3>
              <p>{influences.direct.join(' · ')}</p>
              <p style={{ marginTop: 8 }}>Игры: {influences.games.join(' · ')}</p>
              <p className="src" style={{ marginTop: 8 }}>{influences.note}</p>
            </article>
          </div>

          <div className="rv">
            <ol className="tl">
              {timeline.map((t) => (
                <li className="tl-row" key={t.d + t.t}>
                  <time className="tl-d">{t.d}</time>
                  <p className="tl-t">{t.t}</p>
                  <p className="src">{t.s}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="quotes rv">
          {quotes.map((q) => (
            <figure className="quote" key={q.t}>
              <blockquote><q>{q.t}</q></blockquote>
              <figcaption>{q.s}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
});
