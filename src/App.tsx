import { useEffect, useState, useSyncExternalStore } from 'react';
import { AllTrajectories, ProgramPage } from './pages/AllTrajectories';
import { AuthForm } from './pages/AuthForm';
import { CreateTrajectory } from './pages/CreateTrajectory';
import { PersonalTrajectories, PersonalTrajectory } from './pages/PersonalTrajectories';
import { useApiData } from './useApiData';
import type { User } from './api';

const tokenKey = 'contentica.session';

function subscribeToHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function currentHash() {
  return window.location.hash.slice(1) || 'programs';
}

function Account({ token, onLogout }: { token: string; onLogout: () => void }) {
  const { data } = useApiData<User>('/users/me', token);
  return <div className="app-account">{data && <span>{data.username}</span>}<button onClick={onLogout}>Выйти</button></div>;
}

function App() {
  const route = useSyncExternalStore(subscribeToHash, currentHash);
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey));
  const programId = route.match(/^program\/(\d+)$/)?.[1];
  const trajectoryId = route.match(/^trajectory\/(\d+)$/)?.[1];

  function logout() {
    sessionStorage.removeItem(tokenKey);
    setToken(null);
  }

  useEffect(() => {
    window.addEventListener('contentica:session-expired', logout);
    return () => window.removeEventListener('contentica:session-expired', logout);
  }, []);

  function login(accessToken: string) {
    sessionStorage.setItem(tokenKey, accessToken);
    setToken(accessToken);
    if (route === 'auth') window.location.hash = 'mine';
  }

  let page;
  if (route === 'auth' || (!token && (route === 'mine' || route === 'create' || trajectoryId))) {
    page = <AuthForm onLogin={login} />;
  } else if (token && trajectoryId) {
    page = <PersonalTrajectory key={token + trajectoryId} id={Number(trajectoryId)} token={token} />;
  } else if (token && route === 'mine') {
    page = <PersonalTrajectories key={token} token={token} />;
  } else if (token && route === 'create') {
    page = <CreateTrajectory token={token} onCreated={(id) => { window.location.hash = 'trajectory/' + id; }} />;
  } else if (programId) {
    page = <ProgramPage id={Number(programId)} />;
  } else {
    page = <AllTrajectories />;
  }

  return (
    <>
      <header className="app-header">
        <nav className="app-nav" aria-label="Основное меню">
          <a href="#programs" aria-current={route === 'programs' || programId ? 'page' : undefined}>Программы</a>
          <a href="#mine" aria-current={route === 'mine' || trajectoryId ? 'page' : undefined}>Мои траектории</a>
          <a href="#create" aria-current={route === 'create' ? 'page' : undefined}>Создать траекторию</a>
        </nav>
        {token ? <Account token={token} onLogout={logout} /> : <a href="#auth">Войти</a>}
      </header>
      {page}
    </>
  );
}

export default App;
