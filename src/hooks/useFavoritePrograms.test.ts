import { renderHook, act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFavoritePrograms } from './useFavoritePrograms';

describe('useFavoritePrograms (unit)', () => {
    it('изначально возвращает пустой список избранных программ', () => {
    const { result } = renderHook(() => useFavoritePrograms());
    expect(result.current.ids).toEqual([]);
    expect(result.current.has(1)).toBe(false);
    });

    it('добавляет и удаляет программу по ID и сохраняет в localStorage', () => {
    const { result } = renderHook(() => useFavoritePrograms());

    act(() => {
        result.current.toggle(10);
    });

    expect(result.current.ids).toEqual([10]);
    expect(result.current.has(10)).toBe(true);
    expect(JSON.parse(localStorage.getItem('contentica:favorite-programs') || '[]')).toEqual([10]);

    act(() => {
        result.current.toggle(10);
    });

    expect(result.current.ids).toEqual([]);
    expect(result.current.has(10)).toBe(false);
    });

    it('синхронизирует состояние между двумя экземплярами хука', () => {
    const hookA = renderHook(() => useFavoritePrograms());
    const hookB = renderHook(() => useFavoritePrograms());

    act(() => {
        hookA.result.current.toggle(42);
    });

    expect(hookB.result.current.has(42)).toBe(true);
    expect(hookB.result.current.ids).toEqual([42]);
    });
});
