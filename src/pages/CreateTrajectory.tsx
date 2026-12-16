import { useState } from 'react';
import { api, errorMessage } from '../api';
import type { Direction, Material, Page, TrajectoryDetail } from '../api';
import { useApiData } from '../useApiData';
import { useMaterials } from '../useMaterials';
import './CreateTrajectory.css';

const pageSize = 12;
const levels = { beginner: 'Junior', intermediate: 'Middle', advanced: 'Senior' };
const directionStyles: Record<string, string> = { frontend: 'product', backend: 'projects', design: 'design' };
const DIFFICULTIES = ['Junior', 'Middle', 'Senior'];

export function CreateTrajectory({ token, onCreated, initialId }: { token: string; onCreated: () => void; initialId: number }) {
  const [trajectoryType, setTrajectoryType] = useState<'own' | 'public'>('own');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedDirection, setSelectedDirection] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [addedCardIds, setAddedCardIds] = useState<number[]>(initialId ? [initialId] : []);
  const initial = useApiData<Material>('/materials/' + initialId, undefined, { enabled: !!initialId });
  const [offset, setOffset] = useState(0);
  const favorites = useMaterials(token);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [savedId, setSavedId] = useState<number>();
  const directions = useApiData<Direction[]>('/directions');
  const query = new URLSearchParams({ limit: String(pageSize), offset: String(offset) });
  if (selectedDirection) query.set('direction', selectedDirection);
  const materials = useApiData<Page<Material>>('/materials?' + query);

  const toggleCard = (id: number) => {
    setAddedCardIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setSelectedDirection('');
    setSelectedDifficulty('');
    setAddedCardIds([]);
    setOffset(0);
    setSavedId(undefined);
    setNotice('');
    setError('');
  };

  async function handleCreate() {
    setError('');
    setNotice('');
    setSavedId(undefined);
    if (!title.trim()) {
      setError('Пожалуйста, введите название траектории.');
      return;
    }
    if (trajectoryType === 'public') {
      setError('Публикация траектории пока недоступна.');
      return;
    }
    setSaving(true);
    try {
      const result = await api<TrajectoryDetail>('/trajectories', {
        token, method: 'POST', json: { title: title.trim(), description, material_ids: addedCardIds },
      });
      handleReset();
      onCreated();
      setSavedId(result.id);
      setNotice('Траектория сохранена.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="create-page">
      <h1 className="create-title">Создание траектории</h1>

      {/* Переключатель Своя / Публичная */}
      <div className="type-tabs">
        <button
          type="button"
          className={`type-tab ${trajectoryType === 'own' ? 'active' : ''}`}
          onClick={() => setTrajectoryType('own')}
        >
          Своя траектория
        </button>
        <button
          type="button"
          className={`type-tab ${trajectoryType === 'public' ? 'active' : ''}`}
          onClick={() => setTrajectoryType('public')}
        >
          Публичная траектория
        </button>
      </div>

      {/* Шаг 1 */}
      <div className="form-step">
        <label className="step-label">1. Придумайте название траектории</label>
        <input
          type="text"
          className="name-input"
          placeholder="Название"
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input className="name-input" placeholder="Описание (необязательно)" aria-label="Описание"
          value={description} maxLength={2000} onChange={e => setDescription(e.target.value)}/>
      </div>

      {/* Шаг 2 */}
      <div className="form-step">
        <label className="step-label">2. Выберите направление обучения</label>
        <div className="direction-pills">
          {(directions.data ?? []).map((dir) => (
            <button
              key={dir.id}
              type="button"
              className={`direction-pill ${directionStyles[dir.slug] ?? 'design'} ${
                selectedDirection === dir.slug ? 'selected' : ''
              }`}
              onClick={() => { setSelectedDirection(selectedDirection === dir.slug ? '' : dir.slug); setOffset(0); }}
            >
              {dir.name}
            </button>
          ))}
        </div>
      </div>

      {/* Шаг 3 (только для публичной траектории) */}
      {trajectoryType === 'public' && (
        <div className="form-step">
          <label className="step-label">3. Укажите уровень сложности</label>
          <div className="level-pills">
            {DIFFICULTIES.map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`level-pill ${selectedDifficulty === lvl ? 'selected' : ''}`}
                onClick={() => setSelectedDifficulty(lvl)}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Шаг 3/4 (добавление карточек) */}
      <div className="form-step">
        <label className="step-label">
          {trajectoryType === 'public' ? '4. Добавьте карточки' : '3. Добавьте карточки'}
        </label>
        <p className="chosen-cards">Выбрано карточек · {addedCardIds.length}
          {initial.data && addedCardIds.includes(initialId) && <button className="text-button" onClick={() => toggleCard(initialId)}>
            {initial.data.title} ×</button>}</p>
        {favorites.error && <p role="alert">{favorites.error} <button type="button" onClick={favorites.retry}>Повторить</button></p>}
        {materials.loading && <p role="status">Загружаем карточки…</p>}
        {materials.error && <p role="alert">{materials.error} <button type="button" onClick={materials.reload}>Повторить</button></p>}
        {directions.error && <p role="alert">{directions.error} <button type="button" onClick={directions.reload}>Повторить</button></p>}
        {materials.data?.total === 0 && <p>По этому направлению карточек пока нет.</p>}
        <div className="materials-grid">
          {materials.data?.items.map((card) => {
            const isAdded = addedCardIds.includes(card.id);
            const isBookmarked = favorites.bookmarks?.has(card.id) ?? false;
            return (
              <div key={card.id} className="material-card">
                <div>
                  <div className="material-meta">
                    <div className="material-tags">
                      <span>{card.direction.name}</span>
                      <span>{levels[card.level]}</span>
                    </div>
                  </div>
                  <h3 className="material-title">{card.title}</h3>
                  <div className="material-source"><a href={card.url} target="_blank" rel="noreferrer">Источник</a></div>
                </div>

                <div className="material-actions">
                  <button
                    type="button"
                    className={isAdded ? 'btn-added' : 'btn-add'}
                    onClick={() => toggleCard(card.id)}
                  >
                    {isAdded ? 'Добавлено' : '+ Добавить'}
                  </button>
                  <button
                    type="button"
                    className="bookmark-btn"
                    disabled={favorites.disabled}
                    aria-label={isBookmarked ? 'Убрать из избранного' : 'В избранное'}
                    onClick={() => void favorites.toggle(card)}
                  >
                    {isBookmarked ? '🔖' : '📑'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {offset > 0 && <button type="button" onClick={() => setOffset(offset - pageSize)}>Назад</button>}
      {materials.data && offset + pageSize < materials.data.total &&
        <button type="button" onClick={() => setOffset(offset + pageSize)}>Дальше</button>}
      {/* Фиксированный футер */}
      <div className="bottom-bar">
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice} {savedId && <a href={'#trajectory/' + savedId}>Открыть</a>}</p>}
        <button type="button" className="btn-cancel" onClick={handleReset}>
          Отменить
        </button>
        <button type="button" className="btn-submit" disabled={saving} onClick={() => void handleCreate()}>
          {saving ? 'Сохраняем…' : 'Создать'}
        </button>
      </div>
    </div>
  );
}
