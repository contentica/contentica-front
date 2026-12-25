import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllTrajectories } from './AllTrajectories';
import { Library } from './Library';

const MOCK_DIRECTIONS = [
    { id: 1, name: 'Фронтенд', slug: 'frontend' },
    { id: 2, name: 'Бэкенд', slug: 'backend' },
];

const MOCK_PROGRAMS = [
    {
    id: 1,
    title: 'Frontend-разработчик на React',
    description: 'Базовый курс по компонентам и хукам',
    level: 'Junior',
    total_items: 12,
    tags: ['react', 'typescript'],
    direction: { id: 1, name: 'Фронтенд', slug: 'frontend' },
    },
    {
    id: 2,
    title: 'Backend на Python и FastAPI',
    description: 'Проектирование REST API и PostgreSQL',
    level: 'Middle',
    total_items: 15,
    tags: ['python', 'fastapi'],
    direction: { id: 2, name: 'Бэкенд', slug: 'backend' },
    },
];

describe('Интеграционные тесты: Избранные программы', () => {
    beforeEach(() => {
    vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        const json = (data: unknown) =>
            Promise.resolve(
            new Response(JSON.stringify(data), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            })
            );

        if (url.includes('/directions')) return json(MOCK_DIRECTIONS);
        if (url.includes('/trajectories/programs')) return json({});
        if (url.includes('/programs')) return json(MOCK_PROGRAMS);
        if (url.includes('/favorites')) return json([]);

        return json({ items: [], total: 0 });
        })
    );
    });

    afterEach(() => {
    vi.unstubAllGlobals();
    });

    it('перенаправляет гостя на авторизацию при попытке добавить программу в избранное', async () => {
    const user = userEvent.setup();
    render(
        <AllTrajectories
        token={null}
        params={new URLSearchParams()}
        onCreated={vi.fn()}
        />
    );

    const heartButtons = await screen.findAllByRole('button', { name: 'В избранное' });
    await user.click(heartButtons[0]);

    expect(window.location.hash).toContain('#auth');
    expect(localStorage.getItem('contentica:favorite-programs')).toBeNull();
    });

    it('добавляет программу в избранное на витрине и отображает её на странице Избранное', async () => {
    const user = userEvent.setup();
    const token = 'test-jwt-token';

    const { unmount } = render(
    <AllTrajectories
        token={token}
        params={new URLSearchParams()}
        onCreated={vi.fn()}
        />
    );

    expect(await screen.findByText('Frontend-разработчик на React')).toBeInTheDocument();
    const heartButtons = screen.getAllByRole('button', { name: 'В избранное' });
    await user.click(heartButtons[0]);

    expect(heartButtons[0]).toHaveAttribute('aria-pressed', 'true');
    unmount();

    render(
        <Library
        token={token}
        favorites={true}
        params={new URLSearchParams()}
        />
    );

    expect(await screen.findByText('Избранные программы (1)')).toBeInTheDocument();
    expect(screen.getByText('Frontend-разработчик на React')).toBeInTheDocument();
    expect(screen.queryByText('Backend на Python и FastAPI')).not.toBeInTheDocument();

    const removeButton = screen.getByRole('button', { name: 'Убрать программу из избранного' });
    await user.click(removeButton);

    await waitFor(() => {
        expect(screen.queryByText('Избранные программы (1)')).not.toBeInTheDocument();
    });
    });
});
