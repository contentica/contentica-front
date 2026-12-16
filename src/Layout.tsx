import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useApiData } from './useApiData';
import type { Page, Trajectory } from './api';
import './Layout.css';

const compactSearch = window.matchMedia('(max-width: 580px), (min-width: 721px) and (max-width: 960px)');
function subscribeToWidth(callback: () => void) {
  compactSearch.addEventListener('change', callback);
  return () => compactSearch.removeEventListener('change', callback);
}

const links = [
  { id: 'mine', label: 'Мои траектории', icon: <><circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M5 7v10a3.5 3.5 0 0 0 7 0V7a3.5 3.5 0 0 1 7 0v10"/></> },
  { id: 'all', label: 'Программы', icon: <path d="M2 6h17M2 10h20M2 14h12M2 18h17"/> },
  { id: 'library', label: 'База знаний', icon: <path d="m1 9 11-6 11 6-11 6zM5 11.5V18q7 6 14 0v-6.5M23 9v9"/> },
  { id: 'favorites', label: 'Избранное', icon: <path d="M5 21V4q0-1 1-1h12q1 0 1 1v17l-7-3.5Z"/> },
];

interface Props {
  token: string | null;
  onLogout: () => void;
  active: string;
  search: string;
  children: ReactNode;
  countVersion: number;
}

function Account({ token, onLogout }: { token: string; onLogout: () => void }) {
  const { data, error, reload } = useApiData<{ username: string; email: string }>('/users/me', token);
  const name = data?.username ?? 'Профиль';
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const [open, setOpen] = useState(false);
  const account = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function close(e: PointerEvent) {
      if (e.target instanceof Node && !account.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div className="account" ref={account} onKeyDown={e => {
      if (e.key === 'Escape') {
        setOpen(false);
        account.current?.querySelector('button')?.focus();
      }
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button className="account-toggle" aria-expanded={open} aria-label={name} onClick={() => setOpen(!open)}>
        <span className="account-avatar">{initials}</span>
        <span className="account-name">{name}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      {open && <div className="account-menu">
        {error && <button onClick={reload}>Загрузить профиль заново</button>}
        {data && <p>{data.email}</p>}
        <button onClick={onLogout}>Выйти</button>
      </div>}
    </div>
  );
}

function Navigation({ active, count }: { active: string; count?: number }) {
  return (
    <nav className="site-nav" aria-label="Разделы сайта">
      {links.map(({ id, label, icon }) =>
        <a key={id} href={'#' + id} aria-current={active === id ? 'page' : undefined}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
          {label}
          {id === 'mine' && !!count && <span className="trajectory-count">{count}</span>}
        </a>
      )}
    </nav>
  );
}

export function Layout({ active, token, search, children, onLogout, countVersion }: Props) {
  const { data } = useApiData<Page<Trajectory>>('/trajectories?limit=1', token ?? undefined, {
    enabled: !!token, version: countVersion,
  });
  const drawer = useRef<HTMLDialogElement>(null);
  const compact = useSyncExternalStore(subscribeToWidth, () => compactSearch.matches);

  function find(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get('q')).trim();
    const [page, query] = window.location.hash.slice(1).split('?');
    const params = new URLSearchParams(page === 'library' ? query : '');
    params.delete('page');
    if (q) params.set('q', q);
    else params.delete('q');
    window.location.hash = params.size ? 'library?' + params : 'library';
  }

  return (
    <div className="site">
      <header className="site-header">
        <button className="nav-open" type="button" aria-label="Открыть меню" onClick={() => drawer.current?.showModal()}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M2 5h20M2 12h20M2 19h20" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <a className="wordmark" href="#all">Контентика</a>
        <form className="site-search" role="search" onSubmit={find}>
          <input key={active + search} type="search" name="q" maxLength={120} defaultValue={search}
            placeholder={compact ? 'Поиск по базе знаний' : 'Поиск по карточкам, направлениям и навыкам'} aria-label="Поиск по базе знаний" />
          <button type="submit" aria-label="Найти">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="8.5" /><path d="m17 17 5 5" />
            </svg>
          </button>
        </form>
        {token ? <Account token={token} onLogout={onLogout} /> : <a className="site-login" href="#auth">Войти</a>}
      </header>
      <aside className="site-sidebar"><Navigation active={active} count={data?.total} /></aside>
      <dialog className="site-drawer" ref={drawer} aria-label="Меню" onClick={e => {
        if (e.target === e.currentTarget || (e.target instanceof Element && e.target.closest('a'))) drawer.current?.close();
      }}>
        <button aria-label="Закрыть меню" onClick={() => drawer.current?.close()}>×</button>
        <Navigation active={active} count={data?.total} />
      </dialog>
      <div className="site-content">{children}</div>
    </div>
  );
}
