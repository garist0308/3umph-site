import { memo, useEffect, useRef } from 'react';
import { useSoundCloud } from '../hooks/useSoundCloud.jsx';
import { fmt, nf, ruDate } from '../lib/format.js';
import { asset } from '../lib/asset.js';
import { artist } from '../data/content.js';
import { scTotals } from '../data/artist.js';

const SC_PROFILE = 'https://soundcloud.com/wtf3umph';

const IconPrev = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zm12 0v14l-9-7z" /></svg>;
const IconNext = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM6 5l9 7-9 7z" /></svg>;
const IconPlay = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>;
const IconPause = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z" /></svg>;

/**
 * Плеер держит состояние воспроизведения у себя: позиция меняется несколько раз
 * в секунду, и если бы она жила в App, вместе с ней перерисовывались бы
 * дискография, мозаика и таймлайн.
 *
 * Наверх уходит только то, что нужно 3D-сцене: играет/не играет и номер обложки.
 */
export const Player = memo(function Player({ tracks, featured, resolveCover, onNowPlaying }) {
  const { status, index, playing, pos, dur, toggle, select, step, seek, iframe } = useSoundCloud(tracks);
  const barRef = useRef(null);

  const cur = tracks[index];
  const coverIndex = cur ? resolveCover(cur.title) : null;
  const art = asset(coverIndex != null ? featured[coverIndex].cover : '/img/artist.webp');
  const progress = dur ? Math.min(1, pos / dur) : 0;

  useEffect(() => {
    onNowPlaying({ playing, coverIndex });
  }, [playing, coverIndex, onNowPlaying]);

  const seekFromEvent = (clientX) => {
    const el = barRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    seek((clientX - r.left) / r.width);
  };

  const onBarKey = (e) => {
    const stepBy = e.shiftKey ? 0.1 : 0.02;
    if (e.key === 'ArrowRight') { e.preventDefault(); seek(Math.min(1, progress + stepBy)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); seek(Math.max(0, progress - stepBy)); }
    if (e.key === 'Home') { e.preventDefault(); seek(0); }
  };

  return (
    <section id="music" className="panel">
      <div className="wrap">
        <p className="eyebrow rv">Музыка · SoundCloud</p>
        <h2 className="sec rv">Слушать</h2>
        <p className="lede rv" style={{ marginBottom: 34 }}>
          {nf(scTotals.plays)} прослушиваний на {scTotals.tracks} треках. Ниже — топ каталога
          soundcloud.com/wtf3umph по числу прослушиваний. Воспроизведение идёт напрямую
          с SoundCloud: это настоящие записи артиста, а не локальные копии.
        </p>

        <div className="player rv">
          <div className={'pl-art' + (playing ? ' playing' : '')}>
            <img src={art} alt={cur ? `Обложка релиза с треком «${cur.title}»` : ''} width="600" height="600" />
            <div className="pl-now">
              <b>{cur ? cur.title : '—'}</b>
              <small>{cur ? `${ruDate(cur.date)} · ${nf(cur.plays)} прослушиваний` : ''}</small>
            </div>
          </div>

          <div>
            <div className="pl-ctl">
              <button type="button" className="pl-btn" onClick={() => step(-1)} aria-label="Предыдущий трек">
                <IconPrev />
              </button>
              <button
                type="button"
                className="pl-btn main"
                onClick={toggle}
                disabled={status !== 'ready'}
                aria-label={playing ? 'Пауза' : 'Играть'}
              >
                {playing ? <IconPause /> : <IconPlay />}
              </button>
              <button type="button" className="pl-btn" onClick={() => step(1)} aria-label="Следующий трек">
                <IconNext />
              </button>

              <div
                ref={barRef}
                className="pl-bar"
                onClick={(e) => seekFromEvent(e.clientX)}
                onKeyDown={onBarKey}
                role="slider"
                tabIndex={0}
                aria-label="Перемотка"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
                aria-valuetext={`${fmt(pos)} из ${fmt(dur)}`}
              >
                <i style={{ width: progress * 100 + '%' }} />
                <b style={{ left: progress * 100 + '%' }} />
              </div>

              <div className="pl-time">{fmt(pos)} / {fmt(dur)}</div>
            </div>

            <ol className="pl-list">
              {tracks.map((t, i) => (
                <li key={t.url}>
                  <button
                    type="button"
                    className={'pl-row' + (i === index ? ' on' : '')}
                    onClick={() => select(i)}
                    aria-current={i === index ? 'true' : undefined}
                  >
                    <span className="pl-i">{String(i + 1).padStart(2, '0')}</span>
                    <span className="pl-t">{t.title}</span>
                    <span className="pl-p">{nf(t.plays)}</span>
                  </button>
                </li>
              ))}
            </ol>

            <p className="pl-note">
              {status === 'unavailable' ? (
                <>
                  Плеер SoundCloud недоступен — нет сети или скрипт заблокирован. Треки можно
                  послушать напрямую: <a href={SC_PROFILE} target="_blank" rel="noopener noreferrer">soundcloud.com/wtf3umph</a>.
                </>
              ) : status === 'loading' ? (
                'Инициализация плеера…'
              ) : (
                <>
                  Источник воспроизведения — официальный профиль{' '}
                  <a href={SC_PROFILE} target="_blank" rel="noopener noreferrer">soundcloud.com/wtf3umph</a>.
                  Счётчики прослушиваний — SoundCloud API, {artist.checked}.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
      {iframe}
    </section>
  );
});
