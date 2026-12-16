import React, { useState } from 'react';
import './AllTrajectories.css';

interface Trajectory {
  id: number;
  category: 'Дизайн' | 'Продукт' | 'Проекты' | 'Карьера';
  level: 'Без опыта' | 'Junior' | 'Middle' | 'Senior';
  title: string;
  description: string;
  author: string;
  likes: number;
  isLiked: boolean;
  isAdded: boolean;
  cardsCount: number;
}

const INITIAL_TRAJECTORIES: Trajectory[] = [
  {
    id: 1,
    category: 'Продукт',
    level: 'Junior',
    title: 'Основы продуктового управления',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 102,
    isLiked: false,
    isAdded: false,
    cardsCount: 26,
  },
  {
    id: 2,
    category: 'Дизайн',
    level: 'Middle',
    title: 'Дизайн интерфейсов',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 76,
    isLiked: true,
    isAdded: false,
    cardsCount: 23,
  },
  {
    id: 3,
    category: 'Карьера',
    level: 'Junior',
    title: 'Все, что нужно знать про собеседования',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 98,
    isLiked: false,
    isAdded: true,
    cardsCount: 15,
  },
  {
    id: 4,
    category: 'Карьера',
    level: 'Senior',
    title: 'Как управлять большой командой',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 54,
    isLiked: false,
    isAdded: false,
    cardsCount: 10,
  },
  {
    id: 5,
    category: 'Карьера',
    level: 'Middle',
    title: 'Наставничество в IT',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 24,
    isLiked: true,
    isAdded: false,
    cardsCount: 10,
  },
  {
    id: 6,
    category: 'Проекты',
    level: 'Junior',
    title: 'Полезное для тестировщиков',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 57,
    isLiked: false,
    isAdded: false,
    cardsCount: 23,
  },
  {
    id: 7,
    category: 'Дизайн',
    level: 'Middle',
    title: 'Дизайн мобильных приложений',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 50,
    isLiked: false,
    isAdded: false,
    cardsCount: 23,
  },
  {
    id: 8,
    category: 'Карьера',
    level: 'Junior',
    title: 'Навыки, необходимые разработчикам',
    description: 'Концепция продуктового подхода основывается на понятии продукта. В процессе прохождения вы разберетесь...',
    author: 'Роман Рыбкин',
    likes: 0,
    isLiked: false,
    isAdded: false,
    cardsCount: 23,
  },
];

const CATEGORIES = ['Все', 'Дизайн', 'Продукт', 'Проекты', 'Карьера'];
const LEVELS = ['Все', 'Без опыта', 'Junior', 'Middle', 'Senior'];

export const AllTrajectories: React.FC = () => {
  const [trajectories, setTrajectories] = useState<Trajectory[]>(INITIAL_TRAJECTORIES);
  const [selectedCategory, setSelectedCategory] = useState<string>('Все');
  const [selectedLevel, setSelectedLevel] = useState<string>('Все');
  const [selectedSkill, setSelectedSkill] = useState<string>('');

  const toggleLike = (id: number) => {
    setTrajectories((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              isLiked: !item.isLiked,
              likes: item.isLiked ? item.likes - 1 : item.likes + 1,
            }
          : item
      )
    );
  };

  const toggleAdd = (id: number) => {
    setTrajectories((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isAdded: !item.isAdded } : item
      )
    );
  };

  const getCategoryClass = (category: string) => {
    switch (category) {
      case 'Продукт': return 'product';
      case 'Дизайн': return 'design';
      case 'Карьера': return 'career';
      case 'Проекты': return 'projects';
      default: return '';
    }
  };

  const filteredTrajectories = trajectories.filter((item) => {
    const matchCategory = selectedCategory === 'Все' || item.category === selectedCategory;
    const matchLevel = selectedLevel === 'Все' || item.level === selectedLevel;
    return matchCategory && matchLevel;
  });

  return (
    <div className="trajectories-page">
      <h1 className="page-title">Все траектории</h1>

      <div className="filters-bar">
        <div className="filter-group">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`filter-tab ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="filter-group">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              className={`filter-tab ${selectedLevel === lvl ? 'active' : ''}`}
              onClick={() => setSelectedLevel(lvl)}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <select
            className="skills-select"
            value={selectedSkill}
            onChange={(e) => setSelectedSkill(e.target.value)}
          >
            <option value="">Выбрать навыки</option>
            <option value="product">Управление продуктом</option>
            <option value="ux">UX/UI дизайн</option>
            <option value="management">Управление командой</option>
          </select>

          <button className="btn-primary">
            Показать {filteredTrajectories.length} траекторий
          </button>
        </div>
      </div>

      <div className="trajectories-grid">
        {filteredTrajectories.map((item) => (
          <div key={item.id} className="trajectory-card">
            <div>
              <div className="card-header">
                <div className="card-badges">
                  <span className={`badge-category ${getCategoryClass(item.category)}`}>
                    {item.category}
                  </span>
                  <span className="badge-level">{item.level}</span>
                </div>
                <button
                  className={`like-btn ${item.isLiked ? 'liked' : ''}`}
                  onClick={() => toggleLike(item.id)}
                >
                  <span>{item.isLiked ? '❤️' : '🤍'}</span>
                  <span>{item.likes}</span>
                </button>
              </div>

              <h3 className="card-title">{item.title}</h3>
              <p className="card-desc">{item.description}</p>
            </div>

            <div>
              <div className="card-author">{item.author}</div>
              <div className="card-footer">
                <button
                  className={item.isAdded ? 'btn-added' : 'btn-add'}
                  onClick={() => toggleAdd(item.id)}
                >
                  {item.isAdded ? 'Добавлено' : '+ Добавить'}
                </button>
                <span className="cards-count">{item.cardsCount} карточек</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
