import { test, expect } from '@playwright/test';

const MOCK_USER = { id: 1, email: 'gui@example.com', username: 'GUI Tester' };
const MOCK_DIRECTIONS = [{ id: 1, name: 'Фронтенд', slug: 'frontend' }];
const MOCK_PROGRAMS = [
  {
    id: 101,
    title: 'Frontend-разработчик на React',
    description: 'Практический курс',
    level: 'beginner',
    total_items: 10,
    tags: ['react'],
    direction: MOCK_DIRECTIONS[0],
  },
];
const MOCK_MATERIALS = {
  total: 1,
  items: [
    {
      id: 501,
      title: 'Основы TypeScript',
      description: 'Типизация в JS',
      url: 'https://typescriptlang.org',
      tags: ['ts'],
      format: 'article',
      level: 'beginner',
      direction: MOCK_DIRECTIONS[0],
    },
  ],
};
const MOCK_TRAJECTORY = {
  id: 55,
  title: 'Мой план по React',
  description: 'Изучаю фронтенд',
  source_program_id: null,
  total_items: 1,
  completed_items: 0,
  progress_percent: 0,
  items: [
    {
      position: 1,
      completed_at: null,
      material: MOCK_MATERIALS.items[0],
    },
  ],
};

test.describe('GUI, UI/UX и регрессионные тесты в браузере', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.endsWith('/auth/register') && method === 'POST') {
        return route.fulfill({ status: 201, json: MOCK_USER });
      }
      if (url.endsWith('/auth/login') && method === 'POST') {
        return route.fulfill({ json: { access_token: 'fake-jwt', token_type: 'bearer' } });
      }
      if (url.includes('/users/me')) return route.fulfill({ json: MOCK_USER });
      if (url.includes('/directions')) return route.fulfill({ json: MOCK_DIRECTIONS });
      if (url.includes('/trajectories/programs')) return route.fulfill({ json: {} });
      if (url.includes('/programs')) return route.fulfill({ json: MOCK_PROGRAMS });
      if (url.includes('/materials')) return route.fulfill({ json: MOCK_MATERIALS });

      if (url.endsWith('/trajectories') && method === 'POST') {
        return route.fulfill({ status: 201, json: MOCK_TRAJECTORY });
      }
      if (url.includes('/trajectories/55')) {
        return route.fulfill({ json: MOCK_TRAJECTORY });
      }
      if (url.includes('/trajectories')) {
        return route.fulfill({ json: { total: 1, items: [MOCK_TRAJECTORY] } });
      }

      return route.fulfill({ json: { items: [], total: 0 } });
    });
  });

  test('GUI: корректная отрисовка интерфейса без горизонтального скролла и ошибок консоли', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/#library');
    await expect(page.getByRole('heading', { name: 'Все карточки' })).toBeVisible();
    await expect(page.getByText('Основы TypeScript')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });

  test('Регрессия: вход и добавление программы в избранное сохраняется после перезагрузки', async ({ page }) => {
    await page.goto('/#auth');
    await page.getByLabel('E-mail').fill('gui@example.com');
    await page.getByLabel('Пароль').fill('123456');
    await page.getByRole('button', { name: 'Войти' }).click();
    await expect(page).not.toHaveURL(/#auth/);

    await page.goto('/#all');
    await expect(page.getByText('Frontend-разработчик на React')).toBeVisible();

    const heartBtn = page.getByRole('button', { name: 'В избранное' }).first();
    await heartBtn.click();
    await expect(page.getByRole('button', { name: /избранно/i }).first()).toHaveAttribute('aria-pressed', 'true');

    await page.goto('/#favorites');
    await expect(page.getByText('Избранные программы (1)')).toBeVisible();

    await page.reload();
    await expect(page.getByText('Избранные программы (1)')).toBeVisible();
    await expect(page.getByText('Frontend-разработчик на React')).toBeVisible();
  });

  test('E2E: регистрация, создание траектории и просмотр личного кабинета', async ({ page }) => {
    // 1. Окно регистрации (#register)
    await page.goto('/#register');
    await expect(page.getByRole('heading', { name: 'Регистрация' })).toBeVisible();
    await page.getByLabel('Имя').fill('GUI Tester');
    await page.getByLabel('E-mail').fill('gui@example.com');
    await page.getByLabel('Пароль').fill('123456');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).not.toHaveURL(/#register/);

    // 2. Окно конструктора траектории (#create)
    await page.goto('/#create');
    await expect(page.getByRole('heading', { name: 'Создание траектории' })).toBeVisible();
    await page.getByPlaceholder('Название').fill('Мой план по React');
    await page.getByRole('button', { name: '+ Добавить' }).first().click();
    await page.getByRole('button', { name: 'Создать' }).click();
    await expect(page.getByText('Траектория сохранена.')).toBeVisible();

    // 3. Окно личных траекторий (#mine) и детальная страница (#trajectory/55)
    await page.goto('/#mine');
    await expect(page.getByRole('heading', { name: 'Мои траектории' })).toBeVisible();
    await expect(page.getByText('Мой план по React')).toBeVisible();

    await page.getByRole('link', { name: 'Начать обучение' }).click();
    await expect(page.getByRole('heading', { name: 'Мой план по React' })).toBeVisible();
    await expect(page.getByText('Основы TypeScript')).toBeVisible();
  });
});
