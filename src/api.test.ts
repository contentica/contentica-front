import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, errorMessage } from './api';

describe('API-клиент (unit)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('отправляет JSON-тело и заголовок Authorization при передаче token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 1, title: 'Тест' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const data = await api<{ id: number; title: string }>('/trajectories', {
      method: 'POST',
      token: 'jwt-123',
      json: { title: 'Тест' },
    });

    expect(data).toEqual({ id: 1, title: 'Тест' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/trajectories');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ title: 'Тест' }));

    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-123');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('генерирует событие contentica:session-expired при ответе 401 с токеном', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'Токен истёк' }), { status: 401 })
      )
    );
    const spy = vi.fn();
    window.addEventListener('contentica:session-expired', spy);

    await expect(api('/users/me', { token: 'expired-token' })).rejects.toThrow('Токен истёк');
    expect(spy).toHaveBeenCalledTimes(1);

    window.removeEventListener('contentica:session-expired', spy);
  });

  it('возвращает понятную ошибку при статусе 422 на регистрации и при недоступности сети', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 422 })));
    await expect(api('/auth/register', { method: 'POST', json: {} })).rejects.toThrow(
      'Проверьте адрес электронной почты, имя и длину пароля.'
    );

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/materials')).rejects.toThrow(
      'Сервер недоступен. Проверьте подключение и повторите.'
    );
    expect(errorMessage('unknown')).toBe('Не удалось выполнить запрос');
  });
});
