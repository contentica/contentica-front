import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../api';
import learning from '../assets/language-learning.png';
import './AuthForm.css';

interface AuthProps {
  onLogin: (token: string) => void;
  register?: boolean;
}

export function AuthForm({ onLogin, register = false }: AuthProps) {
  const [registering, setRegistering] = useState(register);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    const username = String(form.get('username')).trim();
    setNotice('');
    setError('');
    if (registering && !username) {
      setError('Введите имя.');
      return;
    }
    if (registering && password.length < 6) {
      setError('Пароль должен содержать не менее 6 символов.');
      return;
    }
    setBusy(true);
    let created = false;
    try {
      if (registering) {
        await api('/auth/register', { method: 'POST', json: { email, password, username } });
        created = true;
      }
      const { access_token } = await api<{ access_token: string }>('/auth/login', {
        method: 'POST',
        body: new URLSearchParams({ username: email, password }),
      });
      onLogin(access_token);
    } catch (failure) {
      if (created) {
        setRegistering(false);
        setNotice('Аккаунт создан. Попробуйте войти ещё раз.');
      }
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-art">
        <a className="wordmark" href="#all">Контентика</a>
        <div className="auth-picture" aria-hidden="true">
          <img src={learning} alt="" />
          <svg viewBox="0 0 270 250" fill="none">
            <path stroke="#9981ff" strokeWidth="1.6" strokeLinejoin="round"
              d="M228 14l-2 9-10 3 10 1 3 9 2-9 10-1-10-3zM216 15l6 4m13 0 6-4m-26 18 7-3m13 0 5 4" />
            <path fill="#c6a9f6" d="M9 215q26-10 21-5-7 4-21 7zM25 232q15-23 15-15l-10 16q-8 4-5-1M47 238q-1-21 5-15l1 14q-1 4-6 1" />
          </svg>
        </div>
      </div>
      <section className="auth-panel" aria-labelledby="auth-heading">
        <form className="auth-form" onSubmit={submit}>
          <h1 id="auth-heading">{registering ? 'Регистрация' : 'Войти в профиль'}</h1>
          <div className="auth-fields">
            {registering && (
              <input name="username" placeholder="Имя" aria-label="Имя" required maxLength={80}
                autoComplete="name" disabled={busy} />
            )}
            <input name="email" placeholder="E-mail" aria-label="E-mail" type="email" maxLength={254}
              required autoComplete="username" disabled={busy} />
            <input name="password" type="password" placeholder={registering ? 'Пароль от 6 символов' : 'Пароль'}
              aria-label="Пароль" required maxLength={256} disabled={busy}
              autoComplete={registering ? 'new-password' : 'current-password'} />
          </div>
          {!registering && (
            <button type="button" className="auth-forgot" aria-disabled="true"
              title="Восстановление пароля пока недоступно"
              onClick={() => setNotice('Восстановление пароля пока недоступно.')}>Забыли пароль?</button>
          )}
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="auth-submit" disabled={busy}>
            {busy ? 'Подождите…' : registering ? 'Зарегистрироваться' : 'Войти'}
          </button>
          <div className="auth-divider">Или</div>
          <button type="button" className="auth-google" aria-disabled="true" title="Вход через Google пока недоступен"
            onClick={() => setNotice('Вход через Google пока недоступен. Используйте почту и пароль.')}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285f4" d="M23.5 12.3q0-1.2-.22-2.3H12v4.5h6.45a5.6 5.6 0 0 1-2.4 3.64l3.88 3c2.27-2.1 3.57-5.17 3.57-8.84Z" />
              <path fill="#34a853" d="M12 24c3.24 0 5.96-1.08 7.93-2.86l-3.88-3A7.2 7.2 0 0 1 5.2 14.4l-4 3.08A12 12 0 0 0 12 24Z" />
              <path fill="#fbbc05" d="M5.2 14.4a7.5 7.5 0 0 1 0-4.8l-4-3.08a12 12 0 0 0 0 10.96Z" />
              <path fill="#ea4335" d="M12 4.7c1.76 0 3.36.6 4.6 1.8l3.47-3.44A11.55 11.55 0 0 0 12 0 12 12 0 0 0 1.2 6.52l4 3.08A7.2 7.2 0 0 1 12 4.7Z" />
            </svg>
            Продолжить с Google
          </button>
          {notice && <p role="status">{notice}</p>}
        </form>
        <p className="auth-switch">
          {registering ? 'Уже есть аккаунт? ' : 'Еще нет аккаунта? '}
          <button type="button" disabled={busy} onClick={() => {
            setRegistering(!registering);
            setError('');
            setNotice('');
          }}>{registering ? 'Войдите' : 'Зарегистрируйтесь'}</button>
        </p>
      </section>
    </main>
  );
}
