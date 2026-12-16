import { useState } from 'react';
import { AllTrajectories } from './pages/AllTrajectories';
import { CreateTrajectory } from './pages/CreateTrajectory';

function App() {
  const [page, setPage] = useState<'all' | 'create'>('all');

  return (
    <div>
      {/* Временная панель переключения для проверки */}
      <div style={{ padding: '12px 40px', background: '#f3f4f6', display: 'flex', gap: '12px' }}>
        <button onClick={() => setPage('all')}>Все траектории</button>
        <button onClick={() => setPage('create')}>Создание траектории</button>
      </div>

      {page === 'all' ? <AllTrajectories /> : <CreateTrajectory />}
    </div>
  );
}

export default App;