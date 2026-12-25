import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Meta, Progress, Tags } from './CatalogParts';

describe('Компоненты CatalogParts (unit)', () => {
    it('Progress корректно отображает количество пройденных шагов и процент', () => {
    render(
        <Progress
        item={{
            id: 1,
            title: 'React',
            description: '',
            source_program_id: null,
            total_items: 10,
            completed_items: 4,
            progress_percent: 40,
        }}
        />
    );

    expect(screen.getByText('4 из 10 пройдено')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('value', '40');
    });

    it('Tags рендерит кликабельные ссылки для каждого тега', () => {
    render(<Tags tags={['react', 'typescript']} />);

    const reactLink = screen.getByRole('link', { name: '#react' });
    const tsLink = screen.getByRole('link', { name: '#typescript' });

    expect(reactLink).toHaveAttribute('href', '#library?tag=react');
    expect(tsLink).toHaveAttribute('href', '#library?tag=typescript');
    });

    it('Meta отображает направление и переводит уровень сложности на русский/грейд', () => {
    render(
        <Meta
            item={{
            id: 1,
            title: 'Основы React',
            description: 'Базовый курс',
            total_items: 10,
            tags: ['react'],
            level: 'beginner',
            direction: { id: 1, name: 'Фронтенд', slug: 'frontend' },
        }}
        />
    );

    expect(screen.getByText('Фронтенд')).toBeInTheDocument();
    expect(screen.getByText('Junior')).toBeInTheDocument();
    });
});
