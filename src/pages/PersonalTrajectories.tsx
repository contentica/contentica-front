import { useState } from 'react';
import { api, errorMessage } from '../api';
import type { Page, Trajectory, TrajectoryDetail } from '../api';
import { useApiData } from '../useApiData';

const pageSize = 12;

export function PersonalTrajectories({ token }: { token: string }) {
  const [offset, setOffset] = useState(0);
  const { data, error, loading, reload } = useApiData<Page<Trajectory>>(
    `/trajectories?limit=${pageSize}&offset=${offset}`, token,
  );

  return (
    <main className="trajectories-page">
      <div className="personal-heading">
        <h1 className="page-title">Мои траектории</h1>
        <a className="btn-primary" href="#create">Создать траекторию</a>
      </div>
      {loading && <p role="status">Загружаем траектории…</p>}
      {error && <p role="alert">{error} <button onClick={reload}>Повторить</button></p>}
      {data?.total === 0 && <p>У вас пока нет траекторий.</p>}
      {data && (
        <div className="trajectories-grid">
          {data.items.map((item) => (
            <article key={item.id} className="trajectory-card">
              <h2 className="card-title"><a href={`#trajectory/${item.id}`}>{item.title}</a></h2>
              <p className="card-desc">{item.description}</p>
              <p>{item.completed_items} из {item.total_items} · {item.progress_percent}%</p>
            </article>
          ))}
        </div>
      )}
      <div className="app-pagination">
        {offset > 0 && <button onClick={() => setOffset(offset - pageSize)}>Назад</button>}
        {data && offset + pageSize < data.total && <button onClick={() => setOffset(offset + pageSize)}>Дальше</button>}
      </div>
    </main>
  );
}

export function PersonalTrajectory({ id, token }: { id: number; token: string }) {
  const { data, error, loading, reload } = useApiData<TrajectoryDetail>(`/trajectories/${id}`, token);
  const [updated, setUpdated] = useState<TrajectoryDetail>();
  const [mutationError, setMutationError] = useState('');
  const [busy, setBusy] = useState(false);
  const trajectory = updated ?? data;

  async function changeCompletion(materialId: number, completed: boolean) {
    setBusy(true);
    setMutationError('');
    try {
      const result = await api<TrajectoryDetail>(`/trajectories/${id}/items/${materialId}/completion`, {
        method: 'PUT', token, json: { completed },
      });
      setUpdated(result);
    } catch (failure) {
      setMutationError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="trajectories-page">
      <a href="#mine">← Мои траектории</a>
      {loading && <p role="status">Загружаем траекторию…</p>}
      {error && <p role="alert">{error} <button onClick={reload}>Повторить</button></p>}
      {mutationError && <p role="alert">{mutationError}</p>}
      {trajectory && (
        <>
          <h1 className="page-title app-detail-title">{trajectory.title}</h1>
          <p>{trajectory.description}</p>
          <p role="status">Прогресс {trajectory.progress_percent}% · {trajectory.completed_items} из {trajectory.total_items}</p>
          {trajectory.items.length === 0 && <p>В траектории пока нет карточек.</p>}
          <ol className="app-material-list">
            {trajectory.items.map(({ material, completed_at }) => (
              <li key={material.id}>
                <a href={material.url} target="_blank" rel="noreferrer">{material.title}</a>
                <label><input type="checkbox" checked={completed_at !== null} disabled={busy}
                  onChange={(event) => void changeCompletion(material.id, event.target.checked)} /> Пройдено</label>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
