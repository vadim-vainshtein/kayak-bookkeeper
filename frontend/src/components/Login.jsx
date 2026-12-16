import { useState } from 'react';
import { basicAuth } from '../api.js';

export default function Login({ onLogin }) {
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [remember, setRemember] = useState(false);

    async function submit(event) {
        event.preventDefault();
        setError('');
        let response;
        try {
            response = await fetch('/api/auth/token', {
                method: 'POST',
                headers: { Authorization: basicAuth(login, password), 'Content-Type': 'application/json' },
                body: JSON.stringify({ remember }),
            });
        } catch {
            setError('Сервер недоступен. Проверьте подключение.');
            return;
        }
        if (!response.ok) {
            setError(response.status === 401 ? 'Неверный логин или пароль.' : 'Не удалось войти. Попробуйте ещё раз.');
            return;
        }
        const session = await response.json();
        setPassword('');
        onLogin(session, remember);
    }

    return (
        <main className="shell login">
            <section className="card">
                <h1>Kayak Bookkeeper</h1>
                <p className="muted">Войдите, чтобы открыть данные клуба.</p>
                {error && <p className="notice">{error}</p>}
                <form onSubmit={submit}>
                    <label>
                        Логин
                        <input
                            value={login}
                            onChange={(event) => setLogin(event.target.value)}
                            autoComplete="username"
                            required
                        />
                    </label>
                    <label>
                        Пароль
                        <input
                            type="password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <label className="checkbox">
                        <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                        Запомнить на этом устройстве на 30 дней
                    </label>
                    <button className="primary" type="submit">
                        Войти
                    </button>
                </form>
            </section>
        </main>
    );
}
