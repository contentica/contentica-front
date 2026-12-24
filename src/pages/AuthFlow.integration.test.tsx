import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthForm } from './AuthForm';

describe('Интеграционные тесты: Регистрация и Вход', () => {
    afterEach(() => {
    vi.unstubAllGlobals();
    });

    it('показывает ошибку валидации, если при регистрации пароль короче 6 символов', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();

    render(<AuthForm onLogin={onLogin} register={true} />);

    await user.type(screen.getByLabelText('Имя'), 'Виктория');
    await user.type(screen.getByLabelText('E-mail'), 'vica@example.com');
    await user.type(screen.getByLabelText('Пароль'), '12345');
    await user.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
        'Пароль должен содержать не менее 6 символов.'
    );
    expect(onLogin).not.toHaveBeenCalled();
    });

    it('регистрирует нового пользователя, выполняет автоматический вход и передаёт токен', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();

    const fetchMock = vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/register')) {
        return Promise.resolve(
            new Response(JSON.stringify({ id: 1, email: 'vica@example.com' }), { status: 201 })
        );
        }
        if (url.endsWith('/auth/login')) {
        return Promise.resolve(
            new Response(JSON.stringify({ access_token: 'new-jwt-token', token_type: 'bearer' }), {
            status: 200,
            })
        );
        }
        return Promise.resolve(new Response(null, { status: 404 }));
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<AuthForm onLogin={onLogin} register={true} />);

    await user.type(screen.getByLabelText('Имя'), 'Виктория');
    await user.type(screen.getByLabelText('E-mail'), 'vica@example.com');
    await user.type(screen.getByLabelText('Пароль'), '123456');
    await user.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    await waitFor(() => {
        expect(onLogin).toHaveBeenCalledWith('new-jwt-token');
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('выводит сообщение об ошибке сервера при неверном пароле на странице входа', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();

    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'Неверный email или пароль' }), { status: 401 })
        )
    );

    render(<AuthForm onLogin={onLogin} register={false} />);

    await user.type(screen.getByLabelText('E-mail'), 'vica@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Войти' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Неверный email или пароль');
    expect(onLogin).not.toHaveBeenCalled();
    });
});
