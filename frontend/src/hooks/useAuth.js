import { useEffect, useMemo, useState } from 'react';
import { createApi } from '../api.js';
import { clearStoredAuth, readStoredAuth, storeAuth } from './authStorage.js';

export default function useAuth() {
    const [stored] = useState(() => readStoredAuth());
    const [authorization, setAuthorization] = useState(stored?.authorization || null);
    const [account, setAccount] = useState(stored?.account || null);
    const expire = () => {
        clearStoredAuth();
        setAuthorization(null);
    };
    const logout = () => {
        if (authorization && typeof globalThis.fetch === 'function') {
            globalThis.fetch('/api/auth/token', { method: 'DELETE', headers: { Authorization: authorization } }).catch(() => {});
        }
        expire();
    };
    const api = useMemo(() => createApi(authorization, expire), [authorization]);
    useEffect(() => {
        // A stored token may have been revoked (restart, password change elsewhere): re-check it once.
        if (!stored?.authorization || typeof globalThis.fetch !== 'function') return;
        globalThis.fetch('/api/account', { headers: { Authorization: stored.authorization } })
            .then(async (response) => {
                if (response.status === 401) expire();
                else if (response.ok) setAccount(await response.json());
            })
            .catch(() => {});
    }, []);
    const login = ({ token, expiresAt, account: nextAccount }, remember = false) => {
        const nextAuthorization = `Bearer ${token}`;
        storeAuth({ authorization: nextAuthorization, account: nextAccount, expiresAt, remember });
        setAccount(nextAccount);
        setAuthorization(nextAuthorization);
    };
    return { authorization, account, user: account?.login, api, login, logout };
}
