/* oxlint-disable nextjs/no-html-link-for-pages -- A film opens in its own gallery. */
/* oxlint-disable nextjs/no-img-element -- Reuse the public, pre-encoded chapter stills. */
import { ArrowUpRight, Play } from 'lucide-react';
import { screenings, timecode } from '@/lib/studio/films';

export function Screening() {
  const film = screenings[0];
  if (!film) return null;
  const first = film.chapters[0];
  return (
    <section className="folio-screening" aria-labelledby="folio-cinema">
      <div className="folio-section">
        <h2 id="folio-cinema">影像</h2>
        <a href="/videos">
          全部影像 <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </div>
      <a
        className="folio-film"
        data-film={film.id}
        href={'/videos?film=' + film.id}
      >
        <div className="film-negative">
          <img
            src={film.previewArt ?? film.art}
            width={1120}
            height={630}
            alt=""
            loading="lazy"
            fetchPriority="low"
          />
        </div>
        <div className="film-sleeve">
          <div className="film-credit">
            {film.category}
            <span aria-hidden="true"> / </span>
            <span>{timecode(film.duration)}</span>
          </div>
          <h3>{film.title}</h3>
          <p>{film.description}</p>
          <span className="film-open">
            <Play size={14} fill="currentColor" aria-hidden="true" /> 观看作品
          </span>
        </div>
        {first && film.chapters.length > 2 && (
          <div className="film-stills" aria-hidden="true">
            {[first, film.chapters[film.chapters.length - 1]].map((c) => (
              <img
                key={c.at}
                src={c.still ?? c.image}
                alt=""
                loading="lazy"
                fetchPriority="low"
                width={540}
                height={304}
              />
            ))}
          </div>
        )}
      </a>
    </section>
  );
}
