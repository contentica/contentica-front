import { useState } from 'react';
import { api, errorMessage } from '../api';
import type { Material, Page, Program, ProgramDetail, Trajectory } from '../api';
import { useMaterials } from '../useMaterials';
import { useApiData } from '../useApiData';
import { useFavoritePrograms } from '../hooks/useFavoritePrograms';
import { cardCount, link, loginLink, source } from './catalog';
import { Filters, FormatIcon, Meta, Modal, Status, Tags } from './CatalogParts';

interface Props {
  token: string | null;
  favorites: boolean;
  params: URLSearchParams;
  id?: number;
}

function ChooseTrajectory({ token, card, close }: { token: string; card: Material; close: () => void }) {
  const [offset, setOffset] = useState(0);
  const list = useApiData<Page<Trajectory>>('/trajectories?limit=8&offset=' + offset, token);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function add(id: number) {
    setBusy(true);
    try {
      await api('/trajectories/' + id + '/items/' + card.id, { method: 'PUT', token });
      window.location.assign('#trajectory/' + id);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return <Modal title="Выберите траекторию" close={close}>
    <p>{card.title}</p>
    <Status {...list}/>
    {error && <p role="alert">{error}</p>}
    {list.data?.items.map(t => <button className="kb-option" disabled={busy} key={t.id} onClick={() => void add(t.id)}>
      {t.title}<span>+</span></button>)}
    <div className="kb-row">
      {offset > 0 && <button className="text-button" onClick={() => setOffset(offset - 8)}>Назад</button>}
      {list.data && offset + 8 < list.data.total && <button className="text-button" onClick={() => setOffset(offset + 8)}>Дальше</button>}
    </div>
    <a className="kb-button" href={'#create?material=' + card.id}>+ Создать траекторию</a>
  </Modal>;
}

function ReadingList({ program, current }: { program: ProgramDetail; current: number }) {
  const index = program.items.findIndex(i => i.material.id === current);
  if (index < 0) return null;
  const href = (id: number) => '#material/' + id + '?program=' + program.id;
  const next = program.items[index + 1];
  return <aside className="kb-box kb-side">
    <h3><a href={'#program/' + program.id}>{program.title}</a></h3>
    <p>Карточка {index + 1} из {program.items.length}</p>
    {program.items.map(({ material: card }) =>
      <a key={card.id} href={href(card.id)} aria-current={card.id === current ? 'step' : undefined}
        className="kb-step"><FormatIcon format={card.format}/>{card.title}</a>)}
    {next && <a className="kb-button" href={href(next.material.id)}>Следующая карточка ›</a>}
  </aside>;
}

export function Library({ token, favorites, params, id }: Props) {
  const [adding, setAdding] = useState<Material>();
  const { bookmarks, error, toggle, disabled, retry } = useMaterials(token);
  const favPrograms = useFavoritePrograms();
  const route = favorites ? 'favorites' : 'library';
  const page = Math.max(1, Math.min(100000, parseInt(params.get('page') || '1', 10) || 1));
  const size = 12;
  const offset = (page - 1) * size;
  const query = new URLSearchParams({ limit: String(size), offset: String(offset) });
  for (const field of ['direction', 'level', 'format', 'q', 'tag']) {
    const value = params.get(field);
    if (value) query.set(field, value);
  }
  const catalog = useApiData<Page<Material>>('/materials?' + query, undefined, { enabled: !id && !favorites });
  const detail = useApiData<Material>('/materials/' + id, undefined, { enabled: !!id });
  const programId = Number(params.get('program'));
  const program = useApiData<ProgramDetail>('/programs/' + programId, undefined, { enabled: !!id && programId > 0 });
  const allPrograms = useApiData<Program[]>('/programs', undefined, { enabled: !id && favorites && favPrograms.ids.length > 0 });
  const savedPrograms = favorites
    ? (allPrograms.data ?? []).filter(p =>
        favPrograms.has(p.id) &&
        (!params.get('direction') || p.direction.slug === params.get('direction')) &&
        (!params.get('level') || p.level === params.get('level')))
    : [];

  const saved = favorites && bookmarks ? [...bookmarks.values()].filter(c =>
    (!params.get('direction') || c.direction.slug === params.get('direction')) &&
    (!params.get('level') || c.level === params.get('level')) &&
    (!params.get('format') || c.format === params.get('format'))) : undefined;
  const items = favorites ? saved?.slice(offset, offset + size) : catalog.data?.items;
  const total = favorites ? saved?.length : catalog.data?.total;
  const feedback = <>
    {error && <p role="alert">{error} <button className="text-button" onClick={retry}>Повторить</button></p>}
    {adding && token && <ChooseTrajectory card={adding} token={token} close={() => setAdding(undefined)}/>}
  </>;

  function actions(card: Material) {
    const marked = !!bookmarks?.has(card.id);
    return <div className="kb-row">
      <button className="kb-button" onClick={() => {
        if (token) setAdding(card);
        else window.location.hash = loginLink();
      }}>+ Добавить</button>
      <button className="kb-bookmark" disabled={disabled} aria-pressed={marked}
        aria-label={marked ? 'Убрать из избранного' : 'В избранное'} onClick={() => {
          if (token) void toggle(card);
          else window.location.hash = loginLink();
        }}>
        <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor"
          strokeWidth="1.7" fill={marked ? 'currentColor' : 'none'} aria-hidden="true">
          <path d="M5 21V4q0-1 1-1h12q1 0 1 1v17l-7-3.5Z"/>
        </svg>
      </button>
    </div>;
  }

  if (id) {
    const card = detail.data;
    const back = params.get('from') || '';
    return <main className="kb kb-wrap">
      <a className="kb-back" href={programId ? '#program/' + programId : /^((library|favorites)(\?|$))/.test(back) ? '#' + back : '#library'}>
        ‹ {programId ? 'К программе' : favorites ? 'Избранное' : 'Все карточки'}
      </a>
      <Status {...detail}/>{feedback}
      <div className="kb-detail">
        {card && <article className="kb-box kb-article">
          <FormatIcon format={card.format}/><Meta item={card}/>
          <h1>{card.title}</h1>
          <p>{card.description}</p>
          <p className="kb-muted">Источник · {source(card)}</p>
          <a className="kb-outline" href={card.url} target="_blank" rel="noreferrer">Перейти к материалу ↗</a>
          <Tags tags={card.tags}/>{actions(card)}
        </article>}
        {programId > 0 && <Status {...program}/>}
        {program.data && <ReadingList program={program.data} current={id}/>}
      </div>
    </main>;
  }

  return <main className="kb kb-wrap">
    <h1>{favorites ? 'Избранное' : 'Все карточки'}</h1>
    <Filters route={route} params={params} count={total}/>
    {feedback}
    {!favorites && <Status {...catalog}/>}

    {favorites && savedPrograms.length > 0 && (
      <section style={{ marginBottom: '28px' }}>
        <h2>Избранные программы ({savedPrograms.length})</h2>
        <div className="kb-grid programs">
          {savedPrograms.map(p => (
            <article key={p.id} className="kb-box kb-program">
              <div className="kb-between">
                <Meta item={p}/>
                <button
                  type="button"
                  aria-pressed={true}
                  aria-label="Убрать программу из избранного"
                  onClick={() => favPrograms.toggle(p.id)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: '4px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    color: '#ff5a5f',
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24"
                    fill="#ff5a5f" stroke="#ff5a5f" strokeWidth="1.8"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>
              </div>
              <h3><a href={'#program/' + p.id}>{p.title}</a></h3>
              <p>{p.description}</p>
              <div>Контентика</div>
              <div className="kb-row">
                <a className="kb-button" href={'#program/' + p.id}>Открыть</a>
                <small>{cardCount(p.total_items)}</small>
              </div>
            </article>
          ))}
        </div>
      </section>
    )}

    {favorites && savedPrograms.length > 0 && <h2>Избранные материалы</h2>}
    {favorites && !error && !saved && <p role="status">Загрузка…</p>}
    {total !== undefined && <div className="kb-results" role="status">
      {params.get('q') && 'Поиск по «' + params.get('q') + '» · '}
      {params.get('tag') && '#' + params.get('tag') + ' · '}{cardCount(total)}
    </div>}
    {items?.length === 0 && savedPrograms.length === 0 && <p>{favorites && !bookmarks?.size ? 'У вас пока нет сохранённых карточек и программ.' : 'Карточек по запросу нет.'}{' '}
      <a href="#library">Все карточки</a></p>}
    <div className="kb-grid">
      {items?.map(card => <article key={card.id} className="kb-box kb-card">
        <FormatIcon format={card.format}/><Meta item={card}/>
        <h3><a href={'#material/' + card.id + '?from=' + encodeURIComponent(route + '?' + params)}>{card.title}</a></h3>
        <p>Источник · {source(card)}</p>
        <Tags tags={card.tags}/>{actions(card)}
      </article>)}
    </div>
    <div className="kb-row kb-pages">
      {page > 1 && <a className="kb-outline" href={link(route, params, { page: String(page - 1) })}>‹ Назад</a>}
      {total !== undefined && total > size && <span>{page} из {Math.ceil(total / size)}</span>}
      {total && offset + size < total ? <a className="kb-button" href={link(route, params, { page: String(page + 1) })}>Дальше ›</a> : null}
    </div>
  </main>;
}
