import { useState } from 'react';
import type { Direction, Program, ProgramDetail } from '../api';
import { useApiData } from '../useApiData';
import './AllTrajectories.css';

export function AllTrajectories() {
  const [direction, setDirection] = useState('');
  const directions = useApiData<Direction[]>('/directions');
  const programs = useApiData<Program[]>(direction ? '/programs?direction=' + encodeURIComponent(direction) : '/programs');

  return (
    <main className="trajectories-page">
      <h1 className="page-title">Готовые программы</h1>
      <div className="filters-bar">
        <div className="filter-group">
          {[{ id: 0, slug: '', name: 'Все' }, ...(directions.data ?? [])].map((item) => (
            <button type="button" key={item.id} aria-pressed={direction === item.slug}
              className={'filter-tab' + (direction === item.slug ? ' active' : '')}
              onClick={() => setDirection(item.slug)}>{item.name}</button>
          ))}
        </div>
      </div>
      {directions.error && <p role="alert">{directions.error} <button onClick={directions.reload}>Повторить</button></p>}
      {programs.loading && <p role="status">Загружаем программы…</p>}
      {programs.error && <p role="alert">{programs.error} <button onClick={programs.reload}>Повторить</button></p>}
      {programs.data?.length === 0 && <p>По этому направлению пока нет программ.</p>}
      <div className="trajectories-grid">
        {programs.data?.map((program) => (
          <article className="trajectory-card" key={program.id}>
            <span className="badge-category design">{program.direction.name}</span>
            <h2 className="card-title"><a href={'#program/' + program.id}>{program.title}</a></h2>
            <p className="card-desc">{program.description}</p>
          </article>
        ))}
      </div>
    </main>
  );
}

export function ProgramPage({ id }: { id: number }) {
  const { data, loading, error, reload } = useApiData<ProgramDetail>('/programs/' + id);
  return (
    <main className="trajectories-page">
      <a href="#programs">← Готовые программы</a>
      {loading && <p role="status">Загружаем программу…</p>}
      {error && <p role="alert">{error} <button onClick={reload}>Повторить</button></p>}
      {data && (
        <>
          <h1 className="page-title app-detail-title">{data.title}</h1>
          <p>{data.description}</p>
          <ol className="app-material-list">
            {data.items.map(({ material }) => (
              <li key={material.id}><a href={material.url} target="_blank" rel="noreferrer">{material.title}</a></li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
