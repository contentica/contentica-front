import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateTrajectory } from './CreateTrajectory';

const MOCK_DIRECTIONS = [
    { id: 1, name: 'Фронтенд', slug: 'frontend' },
    { id: 2, name: 'Бэкенд', slug: 'backend' },
];

const MOCK_MATERIALS = {
    total: 2,
    items: [
    {
        id: 10,
        title: 'Основы React Hooks',
        description: 'useState и useEffect на практике',
        url: 'https://react.dev',
        tags: ['react'],
        format: 'article',
        level: 'beginner',
        direction: { id: 1, name: 'Фронтенд', slug: 'frontend' },
    },
    {
        id: 20,
        title: 'PostgreSQL для разработчиков',
        description: 'Индексы и транзакции',
        url: 'https://postgresql.org',
        tags: ['sql'],
        format: 'course',
        level: 'intermediate',
        direction: { id: 2, name: 'Бэкенд', slug: 'backend' },
    },
    ],
};

describe('Интеграционные тесты: Создание собственной траектории', () => {
    beforeEach(() => {
    vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || 'GET';
        const json = (data: unknown, status = 200) =>
            Promise.resolve(
            new Response(JSON.stringify(data), {
                status,
                headers: { 'Content-Type': 'application/json' },
            })
            );

        if (url.includes('/directions')) return json(MOCK_DIRECTIONS);
        if (url.includes('/materials?')) return json(MOCK_MATERIALS);
        if (url.endsWith('/trajectories') && method === 'POST') {
            return json({ id: 77, title: 'Мой план обучения' }, 201);
        }

        return json({ items: [], total: 0 });
        })
    );
    });

    afterEach(() => {
    vi.unstubAllGlobals();
    });

    it('не даёт создать траекторию без названия и показывает подсказку', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();

    render(<CreateTrajectory token="valid-token" onCreated={onCreated} initialId={0} />);

    await user.click(screen.getByRole('button', { name: 'Создать' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
        'Пожалуйста, введите название траектории.'
    );
    expect(onCreated).not.toHaveBeenCalled();
    });

    it('создаёт новую траекторию с выбранными карточками и отправляет POST /trajectories', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();

    render(<CreateTrajectory token="valid-token" onCreated={onCreated} initialId={0} />);

    // Ждём загрузки карточек
    expect(await screen.findByText('Основы React Hooks')).toBeInTheDocument();

    // Вводим название и описание
    await user.type(screen.getByPlaceholderText('Название'), 'Мой план обучения');
    await user.type(screen.getByLabelText('Описание'), 'Изучаю фронтенд и базы данных');

    // Выбираем обе карточки
    const addButtons = screen.getAllByRole('button', { name: '+ Добавить' });
    await user.click(addButtons[0]);
    await user.click(addButtons[1]);

    expect(screen.getByText('Выбрано карточек · 2')).toBeInTheDocument();

    // Нажимаем «Создать»
    await user.click(screen.getByRole('button', { name: 'Создать' }));

    await waitFor(() => {
        expect(onCreated).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('status')).toHaveTextContent('Траектория сохранена.');
    });

    const openLink = screen.getByRole('link', { name: 'Открыть' });
    expect(openLink).toHaveAttribute('href', '#trajectory/77');
    });
});
