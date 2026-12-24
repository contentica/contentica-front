import { describe, expect, it } from 'vitest';
import { cardCount, link, source } from './catalog';

describe('Утилиты каталога (unit)', () => {
    it('правильно склоняет слово «карточка» для любых чисел', () => {
    expect(cardCount(1)).toBe('1 карточка');
    expect(cardCount(2)).toBe('2 карточки');
    expect(cardCount(5)).toBe('5 карточек');
    expect(cardCount(11)).toBe('11 карточек');
    expect(cardCount(21)).toBe('21 карточка');
    expect(cardCount(36)).toBe('36 карточек');
    });

    it('корректно собирает URL с параметрами фильтрации и сбрасывает страницу', () => {
    const params = new URLSearchParams('direction=frontend&page=3');
    const nextUrl = link('library', params, { level: 'Junior', page: '' });

    expect(nextUrl).toContain('#library?');
    expect(nextUrl).toContain('direction=frontend');
    expect(nextUrl).toContain('level=Junior');
    expect(nextUrl).not.toContain('page=3');
    });

    it('извлекает домен источника из ссылки материала без www', () => {
    expect(
        source({ url: 'https://react.dev' } as never)
    ).toBe('react.dev');
    });
});
