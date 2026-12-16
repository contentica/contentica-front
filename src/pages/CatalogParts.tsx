import { useEffect, useRef } from 'react';
import { useApiData } from '../useApiData';
import type { Direction, Material, Program, Trajectory } from '../api';
import { formats, levels, link } from './catalog';

export function Status({ loading, error, reload }: { loading: boolean; error?: string; reload: () => void }) {
  if (error) return <p role="alert">{error} <button className="text-button" onClick={reload}>Повторить</button></p>;
  return loading ? <p role="status">Загрузка…</p> : null;
}

export function Filters({ route, params, skills, count }: {
  route: string; params: URLSearchParams; skills?: string[]; count?: number;
}) {
  const directions = useApiData<Direction[]>('/directions');
  const field = skills ? 'skill' : 'format';
  function tabs(label: string, name: string, options: [string, string][]) {
    return <div className="kb-tabs" role="group" aria-label={label}>
      {[['', 'Все'], ...options].map(([value, title]) =>
        <a key={value} aria-current={(params.get(name) || '') === value ? 'true' : undefined}
          href={link(route, params, { [name]: value, ...(name === 'direction' ? { skill: '' } : {}) })}>{title}</a>)}
    </div>;
  }
  return <>
    <div className="kb-filters">
      {tabs('Направление', 'direction', (directions.data ?? []).map(d => [d.slug, d.name]))}
      {tabs('Уровень сложности', 'level', Object.entries(levels))}
      <select aria-label={skills ? 'Навык' : 'Формат материала'} value={params.get(field) || ''}
        onChange={e => { window.location.hash = link(route, params, { [field]: e.target.value }); }}>
        <option value="">{skills ? 'Все навыки' : 'Все форматы'}</option>
        {(skills ? skills.map(s => [s, s]) : Object.entries(formats)).map(([key, title]) =>
          <option value={key} key={key}>{title}</option>)}
      </select>
      {params.size ? <a className="kb-button" href={'#' + route}>Сбросить фильтры</a> :
        <button className="kb-button" onClick={() => document.querySelector('.kb-grid')?.scrollIntoView({ behavior: 'smooth' })}>
          К списку{count !== undefined && ' · ' + count}
        </button>}
    </div>
    {directions.error && <Status {...directions} />}
  </>;
}

export function Meta({ item }: { item: Material | Program }) {
  return <span className="kb-meta">
    <span data-direction={item.direction.slug}>{item.direction.name}</span>
    {'format' in item && <span>{formats[item.format]}</span>}
    <span>{levels[item.level]}</span>
  </span>;
}

export function Tags({ tags }: { tags: string[] }) {
  return <div className="kb-tags">{tags.map(tag =>
    <a key={tag} href={'#library?tag=' + encodeURIComponent(tag)}>#{tag}</a>)}</div>;
}

export function Progress({ item }: { item: Trajectory }) {
  return <div className="kb-progress">
    <div className="kb-between"><span>{item.completed_items} из {item.total_items} пройдено</span>
      <strong>{item.progress_percent}%</strong></div>
    <progress aria-label="Прогресс обучения" value={item.progress_percent} max={100} />
  </div>;
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="kb-dialog" aria-label={title} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div>
      <div className="kb-between"><h2>{title}</h2><button className="text-button" aria-label="Закрыть" onClick={close}>✕</button></div>
      {children}
    </div>
  </dialog>;
}

export function FormatIcon({ format }: { format: Material['format'] }) {
  return <svg className="kb-icon" width="32" height="32" viewBox="0 0 64 64" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {format === 'video' ? <path d="M5 10h54v42H5zM26 21l17 10-17 10z"/> :
      format === 'book' ? <path d="M3 9q18-3 29 5 10-8 29-5v43q-18-3-29 5-11-8-29-5zM32 14v43"/> :
      format === 'course' ? <path d="M2 23l30-15 30 15-30 15zM12 28v16q20 16 40 0V28M62 23v23"/> :
      <path d="M17 5h36v48H17zM17 12l-12 3 10 44 31-6M24 18h21M24 25h21M24 32h14"/>}
  </svg>;
}
