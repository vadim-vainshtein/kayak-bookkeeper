import { useState } from 'react';
import { basicAuth } from '../api.js';

export default function Login({ onLogin }) {
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [remember, setRemember] = useState(false);

    async function submit(event) {
        event.preventDefault();
        const authorization = basicAuth(login, password);
        const response = await fetch('/api/account', { headers: { Authorization: authorization } });
        if (!response.ok) {
            setError('Неверный логин или пароль.');
            return;
        }
        onLogin(authorization, await response.json(), remember);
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
                        Запомнить на этом устройстве
                    </label>
                    <button className="primary" type="submit">
                        Войти
                    </button>
                </form>
            </section>
        </main>
    );
}
