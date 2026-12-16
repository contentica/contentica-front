import { useState } from 'react';
import { api, errorMessage } from '../api';
import type { Direction, Material, Page, TrajectoryDetail } from '../api';
import { useApiData } from '../useApiData';
import './CreateTrajectory.css';

const levelNames = { beginner: 'Начальный', intermediate: 'Средний', advanced: 'Продвинутый' };
const pageSize = 12;

export function CreateTrajectory({ token, onCreated }: {
  token: string;
  onCreated: (id: number) => void;
}) {
  const [title, setTitle] = useState('');
  const [direction, setDirection] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const directions = useApiData<Direction[]>('/directions');
  const query = new URLSearchParams({ limit: String(pageSize), offset: String(offset) });
  if (direction) query.set('direction', direction);
  const materials = useApiData<Page<Material>>('/materials?' + query);

  function toggleCard(id: number) {
    setSelected((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]);
  }

  async function create() {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await api<TrajectoryDetail>('/trajectories', {
        token, method: 'POST', json: { title: title.trim(), material_ids: selected },
      });
      onCreated(result.id);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="create-page">
      <h1 className="create-title">Создание личной траектории</h1>
      <form onSubmit={(event) => { event.preventDefault(); void create(); }}>
        <div className="form-step">
          <label htmlFor="trajectory-title" className="step-label">Название траектории</label>
          <input id="trajectory-title" className="name-input" required maxLength={120}
            value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="form-step">
          <span className="step-label">Направление материалов</span>
          {directions.error && <p role="alert">{directions.error} <button type="button" onClick={directions.reload}>Повторить</button></p>}
          <div className="direction-pills">
            {[{ id: 0, slug: '', name: 'Все' }, ...(directions.data ?? [])].map((item) => (
              <button key={item.id} type="button" aria-pressed={direction === item.slug}
                className={'direction-pill design' + (direction === item.slug ? ' selected' : '')}
                onClick={() => { setDirection(item.slug); setOffset(0); }}>{item.name}</button>
            ))}
          </div>
        </div>
        <div className="form-step">
          <span className="step-label">Добавьте карточки</span>
          <p role="status">Выбрано карточек: {selected.length}</p>
          {materials.loading && <p>Загружаем карточки…</p>}
          {materials.error && <p role="alert">{materials.error} <button type="button" onClick={materials.reload}>Повторить</button></p>}
          {materials.data?.total === 0 && <p>По этому направлению карточек пока нет.</p>}
          <div className="materials-grid">
            {materials.data?.items.map((material) => {
              const included = selected.includes(material.id);
              return (
                <article key={material.id} className="material-card">
                  <div className="material-meta"><div className="material-tags">
                    <span>{material.direction.name}</span><span>{levelNames[material.level]}</span>
                  </div></div>
                  <h2 className="material-title">{material.title}</h2>
                  <p>{material.description}</p>
                  <div className="material-actions">
                    <button type="button" className={included ? 'btn-added' : 'btn-add'} aria-pressed={included}
                      onClick={() => toggleCard(material.id)}>{included ? 'Добавлено' : '+ Добавить'}</button>
                    <a href={material.url} target="_blank" rel="noreferrer">Источник</a>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="app-pagination">
            {offset > 0 && <button type="button" onClick={() => setOffset(offset - pageSize)}>Назад</button>}
            {materials.data && offset + pageSize < materials.data.total &&
              <button type="button" onClick={() => setOffset(offset + pageSize)}>Дальше</button>}
          </div>
        </div>
        <div className="bottom-bar">
          {error && <p role="alert">{error}</p>}
          <a className="btn-cancel" href="#mine">Отменить</a>
          <button className="btn-submit" disabled={!title.trim() || submitting}>
            {submitting ? 'Сохраняем…' : 'Создать'}
          </button>
        </div>
      </form>
    </main>
  );
}
