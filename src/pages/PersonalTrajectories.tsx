import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import type { Material, Page, Trajectory, TrajectoryDetail } from '../api';
import { useApiData } from '../useApiData';
import { FormatIcon, Meta, Modal, Progress, Status, Tags } from './CatalogParts';
import { cardCount, source } from './catalog';
import learning from '../assets/language-learning.png';

export function PersonalTrajectories({ token }: { token: string }) {
  const [filter, setFilter] = useState('Все');
  const [items, setItems] = useState<Trajectory[]>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const result: Trajectory[] = [];
      while (!signal.aborted) {
        const page = await api<Page<Trajectory>>('/trajectories?limit=100&offset=' + result.length, { token, signal });
        result.push(...page.items);
        if (!page.items.length || result.length >= page.total) break;
      }
      if (!signal.aborted) setItems(result);
    }
    load().catch(e => { if (!signal.aborted) setError(errorMessage(e)); });
    return () => controller.abort();
  }, [token, attempt]);

  const finished = items?.filter(t => t.progress_percent === 100).length;
  const results = items?.filter(t => filter === 'Все' || (t.progress_percent === 100) === (filter === 'Завершённые'));
  return <main className="kb kb-wrap">
    <h1>Мои траектории</h1>
    <div className="kb-detail">
      <section>
        <div className="kb-between kb-toolbar">
          <div className="kb-tabs">
            {['Активные', 'Завершённые', 'Все'].map(f =>
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
          <a className="kb-button" href="#create">+ Создать траекторию</a>
        </div>
        <Status error={error} loading={!items} reload={() => { setError(''); setAttempt(n => n + 1); }}/>
        {results?.length === 0 && <p>{!items?.length ? 'Выберите готовую программу или создайте свою траекторию.' : 'В этом разделе пока нет траекторий.'} <a href="#all">Программы</a></p>}
        {results?.map(t => <article className="kb-box kb-personal" key={t.id}>
          <div className="kb-between">
            <span className="kb-muted">{t.source_program_id ? 'Программа Контентики' : 'Моя траектория'}</span>
            <a href={'#trajectory/' + t.id + '?edit=1'}>Редактировать</a>
          </div>
          <h3><a href={'#trajectory/' + t.id}>{t.title}</a></h3>
          <p>{t.description}</p>
          <div className="kb-between">
            <Progress item={t}/>
            <a className="kb-outline" href={'#trajectory/' + t.id}>
              {!t.total_items || t.progress_percent === 100 ? 'Все карточки' : t.completed_items ? 'Продолжить обучение →' : 'Начать обучение'}
            </a>
          </div>
        </article>)}
      </section>
      {items && <aside className="kb-box kb-side">
        <img src={learning} alt="" />
        <h3>Ваш прогресс</h3>
        <p>Пройдено карточек · <strong>{items.reduce((sum, t) => sum + t.completed_items, 0)}</strong></p>
        <p>Завершено траекторий · <strong>{finished}</strong></p>
      </aside>}
    </div>
  </main>;
}

function Picker({ current, add, close, busy, error }: {
  current: TrajectoryDetail; add: (id: number) => void; close: () => void; busy: boolean; error: string;
}) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const query = new URLSearchParams({ q: search.trim(), offset: String(offset), limit: '8' });
  const result = useApiData<Page<Material>>('/materials?' + query);
  return <Modal title="Добавить карточку" close={close}>
    <input type="search" aria-label="Поиск карточки" placeholder="Поиск карточки" maxLength={120} value={search}
      onChange={e => { setSearch(e.target.value); setOffset(0); }}/>
    <Status {...result}/>
    {error && <p role="alert">{error}</p>}
    {result.data?.total === 0 && <p>Нет подходящих карточек</p>}
    {result.data?.items.map(c => {
      const exists = current.items.some(item => item.material.id === c.id);
      return <button key={c.id} disabled={busy || exists} className="kb-option" onClick={() => add(c.id)}>
        {c.title}<span>{exists ? '✓' : '+'}</span>
      </button>;
    })}
    <div className="kb-row">
      {offset > 0 && <button className="text-button" onClick={() => setOffset(offset - 8)}>Назад</button>}
      {result.data && offset + 8 < result.data.total && <button className="text-button" onClick={() => setOffset(offset + 8)}>Дальше</button>}
    </div>
  </Modal>;
}

type Dialog = 'edit' | 'delete' | 'add' | number;

export function PersonalTrajectory({ id, token, edit, onDeleted }: {
  id: number; token: string; edit: boolean; onDeleted: () => void;
}) {
  const path = '/trajectories/' + id;
  const request = useApiData<TrajectoryDetail>(path, token);
  const [updated, setUpdated] = useState<TrajectoryDetail>();
  const [dialog, setDialog] = useState<Dialog | null>(edit ? 'edit' : null);
  const [activeId, setActiveId] = useState<number>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const t = updated ?? request.data;

  function close() {
    if (busy) return;
    setError('');
    setDialog(null);
  }

  async function change(suffix: string, json?: unknown, method = 'PUT') {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const next = await api<TrajectoryDetail>(path + suffix, { method, token, json });
      if (method === 'DELETE' && !suffix) {
        onDeleted();
        window.location.replace('#mine');
        return;
      }
      setUpdated(next);
      setDialog(null);
      if (method === 'DELETE') setActiveId(undefined);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (!t) return <main className="kb kb-wrap"><a href="#mine">‹ Мои траектории</a><Status {...request}/></main>;
  const move = (from: number, to: number) => {
    const ids = t.items.map(i => i.material.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    void change('/items/order', { material_ids: ids });
  };
  const index = t.items.findIndex(i => i.material.id === activeId);
  const selected = t.items[index];
  const alert = error && <p role="alert">{error}</p>;
  const rows = t.items.map(({ material, completed_at }, i) =>
    <div className="kb-step" key={material.id} aria-current={i === index ? 'step' : undefined}>
      <input type="checkbox" disabled={busy} checked={!!completed_at} aria-label={'Пройдено · ' + material.title}
        onChange={e => void change('/items/' + material.id + '/completion', { completed: e.target.checked })}/>
      <button className="kb-step-name" onClick={() => { setActiveId(material.id); window.scrollTo(0, 0); }}>
        {material.title}<Meta item={material}/>
      </button>
      {!selected && <div className="kb-tools">
        <button aria-label={'Вверх · ' + material.title} disabled={busy || !i} onClick={() => move(i, i - 1)}>↑</button>
        <button aria-label={'Вниз · ' + material.title} disabled={busy || i === t.items.length - 1} onClick={() => move(i, i + 1)}>↓</button>
        <button aria-label={'Удалить · ' + material.title} disabled={busy} onClick={() => setDialog(material.id)}>×</button>
      </div>}
    </div>);

  return <main className="kb kb-wrap">
    <a className="kb-back" href="#mine">‹ Мои траектории</a>
    {dialog === null && alert}
    <div className="kb-detail">
      {selected ? <article className="kb-box kb-article">
        <FormatIcon format={selected.material.format}/><Meta item={selected.material}/>
        <h1>{selected.material.title}</h1>
        <p>{selected.material.description}</p>
        <p>Источник · {source(selected.material)}</p>
        <a className="kb-outline" href={selected.material.url} target="_blank" rel="noreferrer">Перейти к материалу ↗</a>
        <Tags tags={selected.material.tags}/>
        <div className="kb-row">
          <button className="kb-outline" onClick={() => setActiveId(undefined)}>‹ Все карточки</button>
          <button className="kb-button" disabled={busy} onClick={() => void change('/items/' + activeId + '/completion',
            { completed: !selected.completed_at })}>{selected.completed_at ? 'Снять отметку' : 'Отметить пройденным'}</button>
          {t.items[index + 1] && <button className="text-button" onClick={() => setActiveId(t.items[index + 1].material.id)}>Следующая карточка ›</button>}
        </div>
      </article> : <section>
        <h1>{t.title}</h1>
        <p>{t.description}</p>
        <div className="kb-between kb-toolbar">
          <h3>{cardCount(t.total_items)}</h3>
          <button className="kb-button" disabled={busy} onClick={() => setDialog('add')}>+ Добавить карточку</button>
        </div>
        {rows.length ? <div className="kb-box kb-module">{rows}</div> : <p>Добавьте первый материал в траекторию.</p>}
      </section>}
      <aside className="kb-box kb-side">
        <h3>{selected ? t.title : 'Прогресс прохождения'}</h3>
        <Progress item={t}/>
        {selected ? <div>{rows}</div> : <>
          <button className="kb-outline" disabled={busy} onClick={() => setDialog('edit')}>Редактировать</button>
          <button className="text-button danger" disabled={busy} onClick={() => setDialog('delete')}>Удалить траекторию</button>
        </>}
      </aside>
    </div>
    {dialog === 'edit' && <Modal title="Редактировать траекторию" close={close}>
      <form onSubmit={e => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const title = String(form.get('title')).trim();
        if (!title) return setError('Введите название');
        void change('', { title, description: form.get('description') });
      }}>
        <label>Название<input required maxLength={120} name="title" defaultValue={t.title}/></label>
        <label>Описание<textarea rows={4} maxLength={2000} name="description" defaultValue={t.description}/></label>
        {alert}<button className="kb-button" disabled={busy}>Сохранить</button>
      </form>
    </Modal>}
    {dialog === 'add' && <Picker current={t} close={close} busy={busy} error={error}
      add={materialId => void change('/items/' + materialId)}/>}
    {(dialog === 'delete' || typeof dialog === 'number') && <Modal close={close}
      title={dialog === 'delete' ? 'Удалить траекторию?' : 'Убрать карточку?'}>
      <p>{dialog === 'delete' ? 'Весь прогресс по траектории «' + t.title + '» будет удалён.'
        : 'Карточка и её прогресс будут удалены только из этой траектории.'}</p>
      {alert}
      <div className="kb-row">
        <button className="kb-outline" disabled={busy} onClick={close}>Отмена</button>
        <button className="kb-button" disabled={busy} onClick={() => void change(
          dialog === 'delete' ? '' : '/items/' + dialog, undefined, 'DELETE')}>Удалить</button>
      </div>
    </Modal>}
  </main>;
}
