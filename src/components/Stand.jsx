import { memo } from 'react';
import { TYPE_RU, plural, ruDate } from '../lib/format.js';
import { asset } from '../lib/asset.js';

const MAX_CHIPS = 7;

/**
 * «Стенд релизов»: выбранный релиз задаёт форму 3D-облака,
 * поэтому список обложек — основной орган управления сценой.
 */
export const Stand = memo(function Stand({ featured, active, onSelect }) {
  const cur = featured[active] ?? featured[0];
  if (!cur) return null;

  return (
    <section id="stand" className="stand">
      <div className="stand-head">
        <div className="stand-meta">
          <p className="eyebrow" style={{ marginBottom: 10 }}>Стенд релизов</p>
          <span className="stand-tag">{TYPE_RU[cur.type]} · {cur.year}</span>
          <h2 className="stand-title">{cur.title}</h2>
          <p className="stand-sub">
            {ruDate(cur.date)} · {cur.n} {plural(cur.n, 'трек', 'трека', 'треков')}
            {cur.label ? ` · ${cur.label}` : ''}
          </p>
          <ul className="stand-tracks">
            {cur.tracks.slice(0, MAX_CHIPS).map((t) => <li key={t.n}>{t.title}</li>)}
            {cur.tracks.length > MAX_CHIPS && <li>+{cur.tracks.length - MAX_CHIPS}</li>}
          </ul>
        </div>

        <p className="lede stand-note">
          Облако точек — это сама обложка выбранного релиза: каждая частица взята из
          реального пикселя, глубина задана яркостью. Выберите релиз — изображение пересоберётся.
        </p>
      </div>

      <div className="rail" role="tablist" aria-label="Релизы">
        {featured.map((r, i) => (
          <button
            key={r.full}
            type="button"
            role="tab"
            className={'chip' + (i === active ? ' on' : '')}
            onClick={() => onSelect(i)}
            aria-selected={i === active}
            aria-label={`${r.title}, ${r.year}`}
          >
            <img src={asset(r.thumb)} alt="" width="256" height="256" loading="lazy" decoding="async" />
            <b>{r.year}</b>
          </button>
        ))}
      </div>
    </section>
  );
});
