import { useEffect, useState, useSyncExternalStore } from 'react';
import { AllTrajectories } from './pages/AllTrajectories';
import { AuthForm } from './pages/AuthForm';
import { CreateTrajectory } from './pages/CreateTrajectory';
import { PersonalTrajectories, PersonalTrajectory } from './pages/PersonalTrajectories';
import { Library } from './pages/Library';
import { Layout } from './Layout';
import './pages/AllTrajectories.css';

const tokenKey = 'contentica.session';

function subscribeToHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function currentHash() {
  return window.location.hash.slice(1);
}

function App() {
  const hash = useSyncExternalStore(subscribeToHash, currentHash);
  const [countVersion, setCountVersion] = useState(0);
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey));
  const [route, params] = hash.split('?');
  const filters = new URLSearchParams(params);
  const search = filters.get('q') ?? '';
  const materialId = Number(route.match(/^material\/([1-9]\d*)$/)?.[1]);
  const programId = Number(route.match(/^program\/([1-9]\d*)$/)?.[1]);
  const refreshCount = () => setCountVersion(n => n + 1);
  const trajectoryId = route.match(/^trajectory\/(\d+)$/)?.[1];
  const authRoute = !route || route === 'auth' || route === 'register';
  const personal = route === 'mine' || route === 'favorites' || route === 'create' || trajectoryId;

  function logout() {
    sessionStorage.removeItem(tokenKey);
    setToken(null);
    window.location.hash = 'auth';
  }

  useEffect(() => {
    function expire(event: Event) {
      if (event instanceof CustomEvent && event.detail === token) logout();
    }
    window.addEventListener('contentica:session-expired', expire);
    return () => window.removeEventListener('contentica:session-expired', expire);
  }, [token]);

  useEffect(() => { window.scrollTo(0, 0); }, [hash]);

  function login(accessToken: string) {
    sessionStorage.setItem(tokenKey, accessToken);
    setToken(accessToken);
    const next = filters.get('next');
    if (authRoute) window.location.replace(next && /^(library|material\/\d+|program\/\d+|all)(\?|$)/.test(next) ? '#' + next : '#mine');
  }

  if (!token && (authRoute || personal)) {
    return <AuthForm key={route} register={route === 'register'} onLogin={login} />;
  }

  let page;
  let active = 'all';
  if (token && trajectoryId) {
    active = 'mine';
    page = <PersonalTrajectory key={hash} id={Number(trajectoryId)} token={token}
      edit={filters.has('edit')} onDeleted={refreshCount}/>;
  } else if (token && (route === 'mine' || authRoute)) {
    active = 'mine';
    page = <PersonalTrajectories token={token} />;
  } else if (token && route === 'create') {
    active = 'mine';
    page = <CreateTrajectory key={hash} token={token} onCreated={refreshCount} initialId={Number(filters.get('material'))}/>;
  } else if (materialId || route === 'library' || (token && route === 'favorites')) {
    const favorites = route === 'favorites' || !!filters.get('from')?.startsWith('favorites?');
    active = favorites ? 'favorites' : filters.has('program') ? 'all' : 'library';
    page = <Library key={hash} token={token} favorites={favorites} params={filters} id={materialId || undefined}/>;
  } else {
    page = <AllTrajectories key={hash} token={token} params={filters} id={programId || undefined} onCreated={refreshCount}/>;
  }

  return (
    <Layout key={token} active={active} search={search} token={token} onLogout={logout} countVersion={countVersion}>
      {page}
    </Layout>
  );
}

export default App;
