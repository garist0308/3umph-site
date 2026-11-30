import { memo } from 'react';
import { links, press } from '../data/content.js';

export const LinksSection = memo(function LinksSection() {
  return (
    <section id="links" className="panel">
      <div className="wrap">
        <p className="eyebrow rv">Площадки</p>
        <h2 className="sec rv">Слушать и следить</h2>

        <div className="links rv">
          {links.map((l) => (
            <a className="link" key={l.n} href={l.u} target="_blank" rel="noopener noreferrer">
              <span>
                <b>{l.n}</b>
                <small>{l.m}</small>
              </span>
              <i aria-hidden="true">↗</i>
            </a>
          ))}
        </div>

        <div className="rv block-gap">
          <p className="eyebrow">Пресса</p>
          <ul className="list-reset">
            {press.map((p) => (
              <li className="show" key={p.u}>
                <time className="show-d">{p.d}</time>
                <div>
                  <p className="show-v">{p.t}</p>
                  <p className="show-m">{p.n}</p>
                </div>
                <a className="show-b" href={p.u} target="_blank" rel="noopener noreferrer">
                  Читать<span className="sr-only"> — {p.n}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
});
