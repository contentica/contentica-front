import { renderHook, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMaterials } from './useMaterials';

const MOCK_MATERIAL = {
    id: 5,
    title: 'Паттерны проектирования',
    description: 'SOLID и архитектура',
    url: 'https://refactoring.guru',
    tags: ['architecture'],
    format: 'book' as const,
    level: 'intermediate' as const,
    direction: { id: 2, name: 'Бэкенд', slug: 'backend' },
};

describe('useMaterials (unit)', () => {
    afterEach(() => {
    vi.unstubAllGlobals();
    });

    it('не делает запросов без токена и возвращает пустой набор закладок', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useMaterials(null));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.bookmarks).toBeUndefined();
    });

    it('загружает избранные материалы по токену и переключает закладку через PUT/DELETE', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method || 'GET';

        if (url.includes('/favorites') && method === 'GET') {
        return Promise.resolve(
            new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 })
        );
        }
        if (url.endsWith('/favorites/5') && (method === 'PUT' || method === 'DELETE')) {
        return Promise.resolve(new Response(null, { status: 204 }));
        }
        return Promise.resolve(new Response(null, { status: 404 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useMaterials('user-token'));

    await waitFor(() => {
        expect(result.current.bookmarks).toBeDefined();
        expect(result.current.bookmarks?.size).toBe(0);
    });

    // Добавляем материал в избранное
    await act(async () => {
        await result.current.toggle(MOCK_MATERIAL);
    });
    expect(result.current.bookmarks?.has(5)).toBe(true);

    // Удаляем материал из избранного
    await act(async () => {
        await result.current.toggle(MOCK_MATERIAL);
    });
    expect(result.current.bookmarks?.has(5)).toBe(false);
    });
});
