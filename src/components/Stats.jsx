import { memo } from 'react';
import { artist, stats } from '../data/content.js';

export const Stats = memo(function Stats() {
  return (
    <section className="panel" aria-label="Статистика площадок">
      <div className="wrap wrap-tight">
        <dl className="stats rv">
          {stats.map((s) => (
            <div className="stat" key={s.l}>
              <dt className="sr-only">{s.l}</dt>
              <dd>
                <b>{s.v}</b>
                <small>{s.l}</small>
                <em>{s.s} · {artist.checked}</em>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
});
