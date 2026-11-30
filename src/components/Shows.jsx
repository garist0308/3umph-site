import { memo } from 'react';
import { shows } from '../data/content.js';

export const Shows = memo(function Shows() {
  return (
    <section id="shows" className="panel">
      <div className="wrap">
        <p className="eyebrow rv">Выступления</p>
        <h2 className="sec rv">Концерты</h2>

        <ul className="rv list-reset">
          {shows.map((s) => (
            <li className={'show' + (s.up ? '' : ' past')} key={s.d + s.venue}>
              <time className="show-d">{s.d}</time>
              <div>
                <p className="show-v">{s.venue}{s.city !== '—' ? ` — ${s.city}` : ''}</p>
                <p className="show-m">{s.meta}</p>
              </div>
              {s.url ? (
                <a className="show-b" href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.up ? 'Билеты' : 'Афиша'}
                  <span className="sr-only"> — {s.venue}, {s.d}</span>
                </a>
              ) : (
                <span className="show-b is-done">Прошло</span>
              )}
            </li>
          ))}
        </ul>

        <p className="src" style={{ marginTop: 18 }}>
          Источники: Qtickets, Telegram-канал t.me/triumphwtf. Список содержит только
          подтверждённые выступления.
        </p>
      </div>
    </section>
  );
});
