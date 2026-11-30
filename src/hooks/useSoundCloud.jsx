import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Воспроизведение реальных треков 3umph через официальный SoundCloud Widget API.
 *
 * Локальных аудиофайлов в проекте нет: играют настоящие записи с
 * soundcloud.com/wtf3umph по их permalink'ам. Если виджет недоступен
 * (нет сети, скрипт заблокирован, ошибка API) — статус становится
 * `unavailable`, и интерфейс деградирует до ссылок на площадку.
 *
 * @param {Array<{title:string,url:string,dur:number}>} tracks плейлист
 */

const READY_TIMEOUT_MS = 6000;
const READY_POLL_MS = 150;
/** Позиция обновляется не чаще этого — иначе плеер перерисовывается ~10 раз в секунду. */
const POS_STEP_MS = 250;

export function useSoundCloud(tracks) {
  const frameEl = useRef(null);
  const widget = useRef(null);
  const wantPlay = useRef(false);
  const lastPos = useRef(0);

  const [status, setStatus] = useState('loading'); // loading | ready | unavailable
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(tracks[0]?.dur ?? 0);

  // Плейлист задан на уровне модуля и по ссылке не меняется,
  // поэтому длину достаточно знать как число.
  const count = tracks.length;

  // --- инициализация виджета -------------------------------------------------
  useEffect(() => {
    let alive = true;
    let poll = 0;
    let waited = 0;

    const boot = () => {
      if (!alive) return;
      const SC = window.SC;
      if (!SC?.Widget || !frameEl.current) {
        waited += READY_POLL_MS;
        if (waited >= READY_TIMEOUT_MS) { setStatus('unavailable'); return; }
        poll = setTimeout(boot, READY_POLL_MS);
        return;
      }
      try {
        const w = SC.Widget(frameEl.current);
        const E = SC.Widget.Events;
        widget.current = w;

        w.bind(E.READY, () => {
          if (!alive) return;
          setStatus('ready');
          w.getDuration((d) => d && setDur(d));
        });
        w.bind(E.PLAY, () => alive && setPlaying(true));
        w.bind(E.PAUSE, () => alive && setPlaying(false));
        w.bind(E.FINISH, () => {
          if (!alive) return;
          wantPlay.current = true;
          setIndex((i) => (i + 1) % (count || 1));
        });
        w.bind(E.PLAY_PROGRESS, (e) => {
          if (!alive) return;
          const p = e.currentPosition || 0;
          if (Math.abs(p - lastPos.current) < POS_STEP_MS) return;
          lastPos.current = p;
          setPos(p);
        });
        w.bind(E.ERROR, () => alive && setStatus('unavailable'));
      } catch {
        setStatus('unavailable');
      }
    };

    boot();
    return () => {
      alive = false;
      clearTimeout(poll);
      try { widget.current?.unbind?.(window.SC?.Widget?.Events?.PLAY_PROGRESS); } catch { /* виджет уже снят */ }
      widget.current = null;
    };
  }, [count]);

  // --- загрузка выбранного трека ---------------------------------------------
  useEffect(() => {
    const w = widget.current;
    const tr = tracks[index];
    if (!w || !tr || status !== 'ready') return;

    lastPos.current = 0;
    setPos(0);
    setDur(tr.dur || 0);
    try {
      w.load(tr.url, {
        auto_play: wantPlay.current,
        show_artwork: false,
        visual: false,
        callback: () => {
          w.getDuration((d) => d && setDur(d));
          if (wantPlay.current) w.play();
        }
      });
    } catch {
      // Синхронизация с внешним виджетом: если его API упал, об этом
      // можно узнать только здесь — показываем деградированный интерфейс.
      // eslint-disable-next-line react/set-state-in-effect
      setStatus('unavailable');
    }
  }, [index, status, tracks]);

  // --- управление -------------------------------------------------------------
  const toggle = useCallback(() => {
    const w = widget.current;
    if (!w || status !== 'ready') return;
    wantPlay.current = !playing;
    if (playing) w.pause(); else w.play();
  }, [playing, status]);

  const select = useCallback((i) => {
    wantPlay.current = true;
    setIndex((prev) => {
      if (prev === i) { widget.current?.play(); return prev; }
      return i;
    });
  }, []);

  const step = useCallback((delta) => {
    wantPlay.current = wantPlay.current || playing;
    setIndex((i) => (i + delta + count) % (count || 1));
  }, [playing, count]);

  const seek = useCallback((ratio) => {
    const w = widget.current;
    if (!w || !dur) return;
    const ms = Math.max(0, Math.min(dur, ratio * dur));
    lastPos.current = ms;
    w.seekTo(ms);
    setPos(ms);
  }, [dur]);

  const first = tracks[0];
  const iframe = (
    <iframe
      id="sc-frame"
      ref={frameEl}
      title="Проигрыватель SoundCloud"
      tabIndex={-1}
      aria-hidden="true"
      allow="autoplay; encrypted-media"
      src={
        'https://w.soundcloud.com/player/?url=' +
        encodeURIComponent(first ? first.url : 'https://soundcloud.com/wtf3umph') +
        '&show_artwork=false&visual=false&buying=false&sharing=false&download=false&show_comments=false'
      }
    />
  );

  return { status, index, playing, pos, dur, toggle, select, step, seek, iframe };
}
