import { memo } from 'react';
import { releases } from '../data/artist.js';
import { facts, people, visualMotifs } from '../data/content.js';
import { ruDate } from '../lib/format.js';
import { asset } from '../lib/asset.js';

const WITH_COVER = releases.filter((r) => r.thumb);

export const Visual = memo(function Visual() {
  return (
    <section id="visual" className="panel">
      <div className="wrap">
        <p className="eyebrow rv">Визуальная система</p>
        <h2 className="sec rv">Мотивы</h2>
        <p className="lede rv" style={{ marginBottom: 30 }}>
          Повторяющиеся элементы, зафиксированные по обложкам релизов 2023–2026 годов,
          аватару и мерчу. Это основа визуального языка сайта.
        </p>

        <div className="motifs rv">
          {visualMotifs.map((m) => (
            <article className="motif" key={m.t}>
              <b>{m.t}</b><span>{m.d}</span>
            </article>
          ))}
        </div>

        <div className="mosaic rv">
          {WITH_COVER.map((r) => (
            <img
              key={r.full}
              src={asset(r.thumb)}
              alt={`${r.title} — ${ruDate(r.date)}`}
              title={`${r.title} — ${ruDate(r.date)}`}
              width="256"
              height="256"
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>

        <div className="rv block-gap">
          <p className="eyebrow">Факты</p>
          <div className="motifs">
            {facts.map((f) => (
              <article className="motif" key={f.t}>
                <b>{f.t}</b><span>{f.p}</span>
              </article>
            ))}
          </div>
        </div>

        <div className="rv block-gap">
          <p className="eyebrow">Кто рядом</p>
          <div className="bio">
            <div>
              <article className="bio-block"><h3>Артисты</h3><p>{people.artists.join(' · ')}</p></article>
              <article className="bio-block"><h3>Продюсеры</h3><p>{people.producers.join(' · ')}</p></article>
            </div>
            <div>
              <article className="bio-block"><h3>Обложки и съёмка</h3><p>{people.visual.join(' · ')}</p></article>
              <article className="bio-block"><h3>Сведение и мастеринг</h3><p>{people.sound.join(' · ')}</p></article>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
