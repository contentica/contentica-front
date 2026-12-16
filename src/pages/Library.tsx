import { useState } from 'react';
import { useMaterials } from '../useMaterials';

interface Props {
  token: string | null;
  favorites: boolean;
  search: string;
}

export function Library({ token, favorites, search }: Props) {
  const [limit, setLimit] = useState(12);
  const { catalog, bookmarks, error, toggle, disabled, retry } = useMaterials(token, !favorites);
  const cards = favorites ? bookmarks && [...bookmarks.values()] : catalog;
  const query = search.trim().toLowerCase();
  const results = cards?.filter(card =>
    [card.title, card.description, card.direction.name, ...card.tags].some(field => field.toLowerCase().includes(query))
  );

  return (
    <main className="trajectories-page">
      <h1 className="page-title">{favorites ? 'Избранное' : 'База знаний'}</h1>
      {error && <p role="alert">{error} <button onClick={retry}>Повторить</button></p>}
      {!cards && !error && <p role="status">Загружаем карточки…</p>}
      {results?.length === 0 && <p role="status">
        {favorites ? 'Вы пока не добавили карточки в избранное.' : 'Карточек по запросу не найдено.'}{' '}
        <a href="#library">Все карточки</a>
      </p>}
      <div className="trajectories-grid">
        {results?.slice(0, limit).map(card => {
          const saved = bookmarks?.has(card.id);
          return (
            <article key={card.id} className="material-card library-card">
              <div className="material-meta">
                <span>{card.direction.name}</span>
                <button className="bookmark-btn" disabled={disabled}
                  aria-label={saved ? 'Убрать из избранного' : 'В избранное'} aria-pressed={!!saved}
                  onClick={() => {
                    if (token) void toggle(card);
                    else window.location.hash = 'auth';
                  }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor"
                    strokeWidth="1.7" fill={saved ? 'currentColor' : 'none'} aria-hidden="true">
                    <path d="M5 21V4q0-1 1-1h12q1 0 1 1v17l-7-3.5Z"/>
                  </svg>
                </button>
              </div>
              <h2 className="material-title"><a href={card.url} target="_blank" rel="noreferrer">{card.title}</a></h2>
              <p className="card-desc">{card.description}</p>
            </article>
          );
        })}
      </div>
      {results && results.length > limit && <div className="app-pagination">
        <button className="btn-primary" onClick={() => setLimit(limit + 12)}>Показать ещё</button>
      </div>}
    </main>
  );
}
