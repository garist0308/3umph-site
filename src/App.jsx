import { lazy, Suspense, useCallback, useMemo, useState } from 'react';

import { releases, scTracks } from './data/artist.js';
import { artist } from './data/content.js';
import { norm } from './lib/format.js';
import { asset } from './lib/asset.js';
import { useReveal } from './hooks/useReveal.js';
import { useScrollProgress } from './hooks/useScrollProgress.js';

import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { Preloader } from './components/Preloader.jsx';
import { Nav } from './components/Nav.jsx';
import { Hero } from './components/Hero.jsx';
import { Stand } from './components/Stand.jsx';
import { Player } from './components/Player.jsx';
import { Stats } from './components/Stats.jsx';
import { Discography } from './components/Discography.jsx';
import { Bio } from './components/Bio.jsx';
import { Visual } from './components/Visual.jsx';
import { Shows } from './components/Shows.jsx';
import { LinksSection } from './components/LinksSection.jsx';

// three.js — почти 900 КБ, грузится отдельным чанком: первый экран его не ждёт.
const Scene = lazy(() => import('./three/Scene.jsx'));

/** Релизы, попадающие на «стенд» и в 3D: только свои и только с обложкой. */
const FEATURED = releases.filter((r) => r.cover && !r.guest).slice(0, 16);
const COVERS = FEATURED.map((r) => asset(r.cover));
/** Стартуем с полноформатного альбома: он и важнее синглов, и даёт плотное облако. */
const START = Math.max(0, FEATURED.findIndex((r) => r.type === 'ALBUM'));
const TRACKS = scTracks.slice(0, 18);

/** Название трека SoundCloud → индекс релиза на стенде (или null). */
const COVER_BY_TRACK = (() => {
  const map = new Map();
  FEATURED.forEach((r, i) => {
    const add = (title) => { const k = norm(title); if (k && !map.has(k)) map.set(k, i); };
    add(r.title);
    r.tracks.forEach((t) => add(t.title));
  });
  return map;
})();

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(START);
  const scroll = useScrollProgress();

  useReveal([loaded]);

  const onLoaded = useCallback(() => setLoaded(true), []);
  const resolveCover = useCallback((title) => COVER_BY_TRACK.get(norm(title)) ?? null, []);

  // Пока трек играет, сцена показывает обложку его релиза.
  const onNowPlaying = useCallback(({ playing, coverIndex }) => {
    if (playing && coverIndex != null) setActive(coverIndex);
  }, []);

  const [playing, setPlaying] = useState(false);
  const handleNowPlaying = useCallback((s) => {
    setPlaying(s.playing);
    onNowPlaying(s);
  }, [onNowPlaying]);

  const sceneProps = useMemo(
    () => ({ covers: COVERS, index: active, playing, scrollRef: scroll.ref, active: scroll.visible }),
    [active, playing, scroll.ref, scroll.visible]
  );

  return (
    <>
      {!loaded && <Preloader covers={COVERS} onDone={onLoaded} />}

      <a className="skip" href="#music">Перейти к музыке</a>

      <ErrorBoundary>
        <Suspense fallback={null}>
          <Scene {...sceneProps} />
        </Suspense>
      </ErrorBoundary>

      <div className="vign" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <Nav />

      <main id="top">
        <Hero loaded={loaded} />
        <Stand featured={FEATURED} active={active} onSelect={setActive} />
        <Player
          tracks={TRACKS}
          featured={FEATURED}
          resolveCover={resolveCover}
          onNowPlaying={handleNowPlaying}
        />
        <Stats />
        <Discography />
        <Bio />
        <Visual />
        <Shows />
        <LinksSection />

        <footer>
          <span>3umph — {artist.city}. Неофициальный прототип сайта.</span>
          <span>
            Контент собран из открытых источников · данные проверены {artist.checked} ·{' '}
            <a href="https://t.me/info3umph" target="_blank" rel="noopener noreferrer">
              букинг @info3umph
            </a>
          </span>
        </footer>
      </main>
    </>
  );
}
