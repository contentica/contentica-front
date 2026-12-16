import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../api';

export function AuthForm({ onLogin }: { onLogin: (token: string) => void }) {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    setBusy(true);
    setError('');
    try {
      if (registering) {
        await api('/auth/register', {
          method: 'POST',
          json: { email, password, username: String(form.get('username')).trim() },
        });
        setRegistering(false);
      }
      const { access_token } = await api<{ access_token: string }>('/auth/login', {
        method: 'POST',
        body: new URLSearchParams({ username: email, password }),
      });
      onLogin(access_token);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="create-page auth-page">
      <h1 className="create-title">{registering ? 'Регистрация' : 'Вход'}</h1>
      <form className="auth-form" onSubmit={submit}>
        {registering && (
          <label>Имя<input name="username" className="name-input" required maxLength={80} autoComplete="nickname" /></label>
        )}
        <label>Почта<input name="email" type="email" className="name-input" required autoComplete="username" /></label>
        <label>Пароль<input name="password" type="password" className="name-input" required
          minLength={registering ? 6 : undefined} maxLength={256}
          autoComplete={registering ? 'new-password' : 'current-password'} /></label>
        {error && <p role="alert">{error}</p>}
        <button className="btn-submit" disabled={busy}>
          {busy ? 'Выполняется…' : registering ? 'Зарегистрироваться' : 'Войти'}
        </button>
        <button type="button" className="btn-cancel" disabled={busy} onClick={() => {
          setRegistering(!registering);
          setError('');
        }}>{registering ? 'У меня есть аккаунт' : 'Создать аккаунт'}</button>
      </form>
    </main>
  );
}
