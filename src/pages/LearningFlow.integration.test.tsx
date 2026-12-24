import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllTrajectories } from './AllTrajectories';
import { Library } from './Library';
import { PersonalTrajectories, PersonalTrajectory } from './PersonalTrajectories';

const MOCK_DIRECTIONS = [
    { id: 1, name: 'Фронтенд', slug: 'frontend' },
    { id: 2, name: 'Бэкенд', slug: 'backend' },
];

const MOCK_MATERIALS_PAGE = {
    total: 2,
    items: [
    {
        id: 101,
        title: 'Введение в TypeScript',
        description: 'Типы, интерфейсы и дженерики',
        format: 'article',
        level: 'Junior',
        url: 'https://typescriptlang.org',
        tags: ['typescript'],
        direction: { id: 1, name: 'Фронтенд', slug: 'frontend' },
    },
    {
        id: 102,
        title: 'Архитектура REST API',
        description: 'Принципы проектирования HTTP-сервисов',
        format: 'video',
        level: 'Middle',
        url: 'https://tiangolo.com',
        tags: ['api'],
        direction: { id: 2, name: 'Бэкенд', slug: 'backend' },
    },
    ],
};

const MOCK_PROGRAMS = [
    {
    id: 10,
    title: 'Старт во Frontend',
    description: 'Пошаговая программа по React',
    level: 'Junior',
    total_items: 2,
    tags: ['react'],
    direction: { id: 1, name: 'Фронтенд', slug: 'frontend' },
    },
];

const MOCK_TRAJECTORY_DETAIL = {
    id: 55,
    title: 'Старт во Frontend',
    description: 'Пошаговая программа по React',
    source_program_id: 10,
    total_items: 2,
    completed_items: 0,
    progress_percent: 0,
    items: [
    {
        completed_at: null,
        material: MOCK_MATERIALS_PAGE.items[0],
    },
    {
        completed_at: null,
        material: MOCK_MATERIALS_PAGE.items[1],
    },
    ],
};

describe('Интеграционные тесты: База знаний и Траектории обучения', () => {
    beforeEach(() => {
    vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || 'GET';
        const json = (data: unknown) =>
            Promise.resolve(
            new Response(JSON.stringify(data), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            })
            );

        if (url.includes('/directions')) return json(MOCK_DIRECTIONS);
        if (url.includes('/materials?')) return json(MOCK_MATERIALS_PAGE);
        if (url.includes('/favorites')) return json([]);

        if (url.includes('/trajectories/programs/10') && method === 'PUT') {
            return json(MOCK_TRAJECTORY_DETAIL);
        }
        if (url.includes('/trajectories/programs')) return json({});
        if (url.includes('/programs')) return json(MOCK_PROGRAMS);

        if (url.includes('/trajectories/55/items/101/completion') && method === 'PUT') {
            return json({
            ...MOCK_TRAJECTORY_DETAIL,
            completed_items: 1,
            progress_percent: 50,
            items: [
                {
                completed_at: '2026-12-25T00:00:00Z',
                material: MOCK_MATERIALS_PAGE.items[0],
                },
                MOCK_TRAJECTORY_DETAIL.items[1],
            ],
            });
        }

        if (url.includes('/trajectories/55')) return json(MOCK_TRAJECTORY_DETAIL);
        if (url.includes('/trajectories?')) {
            return json({ total: 1, items: [MOCK_TRAJECTORY_DETAIL] });
        }

        return json({ items: [], total: 0 });
        })
    );
    });

    afterEach(() => {
    vi.unstubAllGlobals();
    });

    it('загружает и отображает карточки материалов в Базе знаний', async () => {
    render(
        <Library
        token={null}
        favorites={false}
        params={new URLSearchParams()}
        />
    );

    expect(await screen.findByText('Введение в TypeScript')).toBeInTheDocument();
    expect(screen.getByText('Архитектура REST API')).toBeInTheDocument();
    expect(screen.getByText(/2 карточки/)).toBeInTheDocument();
    });

    it('позволяет записаться на программу и вызывает PUT /trajectories/programs/{id}', async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();

    render(
        <AllTrajectories
        token="valid-token"
        params={new URLSearchParams()}
        onCreated={onCreated}
        />
    );

    const enrollBtn = await screen.findByRole('button', { name: '+ Добавить' });
    await user.click(enrollBtn);

    await waitFor(() => {
        expect(onCreated).toHaveBeenCalledTimes(1);
    });
    });

    it('отображает список траекторий пользователя и позволяет отметить пройденный шаг', async () => {
    const user = userEvent.setup();

    const { unmount } = render(<PersonalTrajectories token="valid-token" />);
    expect(await screen.findByText('Старт во Frontend')).toBeInTheDocument();
    expect(screen.getByText('Начать обучение')).toBeInTheDocument();
    unmount();

    render(
        <PersonalTrajectory
        id={55}
        token="valid-token"
        edit={false}
        onDeleted={vi.fn()}
        />
    );

    const checkbox = await screen.findByRole('checkbox', { name: 'Пройдено · Введение в TypeScript' });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);

    await waitFor(() => {
        expect(checkbox).toBeChecked();
        expect(screen.getByText(/50%/)).toBeInTheDocument();
    });
  });
});
