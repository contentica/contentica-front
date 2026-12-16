import React, { useState } from 'react';
import './CreateTrajectory.css';

interface MaterialCard {
  id: number;
  category: 'Карьера' | 'Продукт' | 'Дизайн' | 'Проекты';
  duration: string;
  level: string;
  likes: number;
  date: string;
  title: string;
  source: string;
}

const AVAILABLE_CARDS: MaterialCard[] = [
  {
    id: 101,
    category: 'Карьера',
    duration: '12 минут',
    level: 'Junior',
    likes: 106,
    date: '20 июля',
    title: 'Как получить карьеру в IT с нуля в 2023 году',
    source: 'habr',
  },
  {
    id: 102,
    category: 'Продукт',
    duration: '40 минут',
    level: 'Middle',
    likes: 54,
    date: '15 июня',
    title: 'Как управлять большой командой?',
    source: 'vc.ru',
  },
  {
    id: 103,
    category: 'Дизайн',
    duration: '5 минут',
    level: 'Senior',
    likes: 83,
    date: '25 июня',
    title: 'Набор полезных ИИ инструментов для дизайна',
    source: 'vc.ru',
  },
  {
    id: 104,
    category: 'Карьера',
    duration: '10 минут',
    level: 'Junior',
    likes: 13,
    date: '10 июля',
    title: 'Что следует прочитать, посмотреть для того, чтобы написать парсер цен Amazon по ASIN?',
    source: 'habr',
  },
];

const DIRECTIONS: Array<{ name: 'Карьера' | 'Продукт' | 'Дизайн' | 'Проекты'; styleClass: string }> = [
  { name: 'Карьера', styleClass: 'career' },
  { name: 'Продукт', styleClass: 'product' },
  { name: 'Дизайн', styleClass: 'design' },
  { name: 'Проекты', styleClass: 'projects' },
];

const DIFFICULTIES = ['Junior', 'Middle', 'Senior'];

export const CreateTrajectory: React.FC = () => {
  const [trajectoryType, setTrajectoryType] = useState<'own' | 'public'>('own');
  const [title, setTitle] = useState('');
  const [selectedDirection, setSelectedDirection] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('');
  const [addedCardIds, setAddedCardIds] = useState<number[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);

  const toggleCard = (id: number) => {
    setAddedCardIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleBookmark = (id: number) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReset = () => {
    setTitle('');
    setSelectedDirection('');
    setSelectedDifficulty('');
    setAddedCardIds([]);
  };

  const handleCreate = () => {
    if (!title.trim()) {
      alert('Пожалуйста, введите название траектории');
      return;
    }
    const payload = {
      type: trajectoryType,
      title,
      direction: selectedDirection,
      difficulty: trajectoryType === 'public' ? selectedDifficulty : null,
      cards: addedCardIds,
    };
    console.log('Создана траектория:', payload);
    alert(`Траектория «${title}» успешно создана! Выбрано карточек: ${addedCardIds.length}`);
  };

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
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {/* Шаг 2 */}
      <div className="form-step">
        <label className="step-label">2. Выберите направление обучения</label>
        <div className="direction-pills">
          {DIRECTIONS.map((dir) => (
            <button
              key={dir.name}
              type="button"
              className={`direction-pill ${dir.styleClass} ${
                selectedDirection === dir.name ? 'selected' : ''
              }`}
              onClick={() => setSelectedDirection(dir.name)}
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
        <div className="materials-grid">
          {AVAILABLE_CARDS.map((card) => {
            const isAdded = addedCardIds.includes(card.id);
            const isBookmarked = bookmarkedIds.includes(card.id);
            return (
              <div key={card.id} className="material-card">
                <div>
                  <div className="material-meta">
                    <div className="material-tags">
                      <span>{card.category}</span>
                      <span>🕒 {card.duration}</span>
                      <span>{card.level}</span>
                    </div>
                    <span>🤍 {card.likes}</span>
                  </div>
                  <div className="material-date">{card.date}</div>
                  <h3 className="material-title">{card.title}</h3>
                  <div className="material-source">Источник: {card.source}</div>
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
                    onClick={() => toggleBookmark(card.id)}
                  >
                    {isBookmarked ? '🔖' : '📑'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Фиксированный футер */}
      <div className="bottom-bar">
        <button type="button" className="btn-cancel" onClick={handleReset}>
          Отменить
        </button>
        <button type="button" className="btn-submit" onClick={handleCreate}>
          Создать
        </button>
      </div>
    </div>
  );
};