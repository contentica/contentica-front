import { useEffect, useState, useSyncExternalStore } from 'react';
import { AllTrajectories } from './pages/AllTrajectories';
import { AuthForm } from './pages/AuthForm';
import { CreateTrajectory } from './pages/CreateTrajectory';
import { PersonalTrajectories, PersonalTrajectory } from './pages/PersonalTrajectories';
import { Library } from './pages/Library';
import { Layout } from './Layout';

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
  const search = new URLSearchParams(params).get('q') ?? '';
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
    if (authRoute) window.location.replace('#mine');
  }

  if (!token && (authRoute || personal)) {
    return <AuthForm key={route} register={route === 'register'} onLogin={login} />;
  }

  let page;
  let active = 'all';
  if (token && trajectoryId) {
    active = 'mine';
    page = <PersonalTrajectory key={trajectoryId} id={Number(trajectoryId)} token={token} />;
  } else if (token && (route === 'mine' || authRoute)) {
    active = 'mine';
    page = <PersonalTrajectories token={token} />;
  } else if (token && route === 'create') {
    active = 'mine';
    page = <CreateTrajectory token={token} onCreated={() => setCountVersion(n => n + 1)} />;
  } else if (route === 'library' || (token && route === 'favorites')) {
    active = route;
    page = <Library key={hash} token={token} favorites={route === 'favorites'} search={search} />;
  } else {
    page = <AllTrajectories />;
  }

  return (
    <Layout key={token} active={active} search={search} token={token} onLogout={logout} countVersion={countVersion}>
      {page}
    </Layout>
  );
}

export default App;
