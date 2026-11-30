import { memo, useMemo, useState } from 'react';
import { releases } from '../data/artist.js';
import { TYPE_RU, ruDate } from '../lib/format.js';
import { asset } from '../lib/asset.js';

const FILTERS = [
  ['ALL', 'Всё'],
  ['ALBUM', 'Альбомы'],
  ['EP', 'EP'],
  ['MULTI', 'Мульти-синглы'],
  ['SINGLE', 'Синглы'],
  ['GUEST', 'Гостевое участие']
];

// Выборки не зависят от пропсов — считаем один раз на модуль, а не на каждый клик.
const BY_FILTER = Object.fromEntries(
  FILTERS.map(([key]) => [
    key,
    key === 'ALL' ? releases
      : key === 'GUEST' ? releases.filter((r) => r.guest)
        : releases.filter((r) => r.type === key && !r.guest)
  ])
);

const Card = memo(function Card({ r }) {
  return (
    <a className="card" href={r.url} target="_blank" rel="noopener noreferrer">
      <span className="card-art">
        {r.thumb && <img src={asset(r.thumb)} alt="" width="256" height="256" loading="lazy" decoding="async" />}
        <span className={'card-type ' + r.type}>{TYPE_RU[r.type]}</span>
        {r.guest && <span className="card-guest">FEAT</span>}
        <span className="card-hov">
          {r.tracks.length ? r.tracks.slice(0, 5).map((t) => t.title).join(' · ') : 'Треклист не отдан площадкой'}
          {r.label ? <><br />℗ {r.label}</> : null}
        </span>
      </span>
      <h3>{r.title}</h3>
      <p>{ruDate(r.date)}</p>
    </a>
  );
});

export const Discography = memo(function Discography() {
  const [filter, setFilter] = useState('ALL');
  const shown = useMemo(() => BY_FILTER[filter] ?? releases, [filter]);

  return (
    <section id="disc" className="panel">
      <div className="wrap">
        <p className="eyebrow rv">Дискография · {releases.length} релизов</p>
        <h2 className="sec rv">Каталог</h2>

        <div className="filters rv" role="group" aria-label="Фильтр по типу релиза">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={filter === key ? 'on' : ''}
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
            >
              {label} <span className="filters-n">{BY_FILTER[key].length}</span>
            </button>
          ))}
        </div>

        {shown.length ? (
          <div className="disc rv">
            {shown.map((r) => <Card key={r.full} r={r} />)}
          </div>
        ) : (
          <p className="lede">В этой категории релизов нет.</p>
        )}
      </div>
    </section>
  );
});
