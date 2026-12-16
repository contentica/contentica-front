import { useState } from 'react';
import { api, errorMessage } from '../api';
import type { Program, ProgramDetail, TrajectoryDetail } from '../api';
import { useApiData } from '../useApiData';
import { cardCount, loginLink } from './catalog';
import { Filters, FormatIcon, Meta, Status, Tags } from './CatalogParts';

interface Props {
  token: string | null;
  params: URLSearchParams;
  id?: number;
  onCreated: () => void;
}

export function AllTrajectories({ token, params, id, onCreated }: Props) {
  const direction = params.get('direction');
  const programs = useApiData<Program[]>('/programs' + (direction ? '?direction=' + encodeURIComponent(direction) : ''),
    undefined, { enabled: !id });
  const detail = useApiData<ProgramDetail>('/programs/' + id, undefined, { enabled: !!id });
  const imports = useApiData<Record<number, number>>('/trajectories/programs', token ?? undefined, { enabled: !!token });
  const [busy, setBusy] = useState<number>();
  const [error, setError] = useState('');

  async function enroll(programId: number) {
    if (!token || busy) return;
    setBusy(programId);
    setError('');
    try {
      const result = await api<TrajectoryDetail>('/trajectories/programs/' + programId, { token, method: 'PUT' });
      onCreated();
      window.location.assign('#trajectory/' + result.id);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(undefined);
    }
  }

  function action(program: Program) {
    const existing = imports.data?.[program.id];
    if (existing) return <a className="kb-button saved" href={'#trajectory/' + existing}>{id ? 'Перейти к обучению' : 'Добавлено ✓'}</a>;
    if (!token) return <a className="kb-button" href={loginLink()}>+ Добавить</a>;
    return <button className="kb-button" disabled={!!busy || imports.loading} onClick={() => void enroll(program.id)}>
      {busy === program.id ? 'Добавляем…' : id ? 'Добавить в обучение' : '+ Добавить'}
    </button>;
  }

  const program = detail.data;
  const feedback = <>{error && <p role="alert">{error}</p>}{imports.error && <Status {...imports} />}</>;
  if (id) return <main className="kb">
    <Status {...detail}/>
    {program && <>
      <div className="kb-banner">
        <div className="kb-wrap">
          <a href="#all">Программы</a> / {program.direction.name}
          <Meta item={program}/>
          <h1>{program.title}</h1>
          <p>{program.description}</p>
          <span>Автор · Контентика</span>
        </div>
      </div>
      <div className="kb-wrap kb-detail">
        <div>
          <h2>Все материалы направления</h2>
          <details open className="kb-box kb-module">
            <summary>{program.direction.name} · {cardCount(program.items.length)}</summary>
            {program.items.map(({ material: card }) =>
              <a key={card.id} className="kb-step" href={'#material/' + card.id + '?program=' + id}>
                <FormatIcon format={card.format}/><div>{card.title}<Meta item={card}/></div><span>›</span>
              </a>)}
          </details>
        </div>
        <aside className="kb-box kb-side">
          <h3>Программа обучения</h3>
          <Meta item={program}/><Tags tags={program.tags}/>
          {feedback}{action(program)}
        </aside>
      </div>
    </>}
  </main>;

  const skills = [...new Set(programs.data?.flatMap(p => p.tags))].sort();
  const results = programs.data?.filter(p => (!params.get('level') || p.level === params.get('level')) &&
    (!params.get('skill') || p.tags.includes(params.get('skill')!)));
  return <main className="kb kb-wrap">
    <h1>Все траектории</h1>
    <Filters route="all" params={params} skills={skills} count={results?.length}/>
    <Status {...programs}/>{feedback}
    {results?.length === 0 && <p>Программ с такими параметрами пока нет. <a href="#all">Сбросить фильтры</a></p>}
    <div className="kb-grid programs">
      {results?.map(p => <article key={p.id} className="kb-box kb-program">
        <Meta item={p}/>
        <h3><a href={'#program/' + p.id}>{p.title}</a></h3>
        <p>{p.description}</p>
        <div>Контентика</div>
        <div className="kb-row">{action(p)}<small>{cardCount(p.total_items)}</small></div>
      </article>)}
    </div>
  </main>;
}
