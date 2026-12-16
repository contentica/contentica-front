import { useEffect, useState, useSyncExternalStore } from 'react';
import { AllTrajectories } from './pages/AllTrajectories';
import { AuthForm } from './pages/AuthForm';
import { CreateTrajectory } from './pages/CreateTrajectory';
import { PersonalTrajectories, PersonalTrajectory } from './pages/PersonalTrajectories';

const tokenKey = 'contentica.session';

function subscribeToHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function currentHash() {
  return window.location.hash.slice(1) || 'all';
}

function App() {
  const route = useSyncExternalStore(subscribeToHash, currentHash);
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey));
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
  if (route === 'auth' || (!token && (route === 'mine' || trajectoryId))) {
    page = <AuthForm onLogin={login} />;
  } else if (token && trajectoryId) {
    page = <PersonalTrajectory key={token + trajectoryId} id={Number(trajectoryId)} token={token} />;
  } else if (token && route === 'mine') {
    page = <PersonalTrajectories key={token} token={token} />;
  } else if (route === 'create') {
    page = <CreateTrajectory token={token} />;
  } else {
    page = <AllTrajectories />;
  }

  return (
    <div>
      <div style={{ padding: '12px 40px', background: '#f3f4f6', display: 'flex', gap: '12px' }}>
        <button onClick={() => { window.location.hash = 'all'; }}>Все траектории</button>
        <button onClick={() => { window.location.hash = 'create'; }}>Создание траектории</button>
      </div>
      {page}
    </div>
  );
}

export default App;
