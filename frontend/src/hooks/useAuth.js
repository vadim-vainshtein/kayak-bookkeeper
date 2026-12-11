import { useEffect, useMemo, useState } from 'react';
import { createApi } from '../api.js';
import { clearStoredAuth, readStoredAuth, storeAuth } from './authStorage.js';

export default function useAuth() {
    const [stored] = useState(readStoredAuth);
    const [authorization, setAuthorizationState] = useState(stored?.authorization || null);
    const [account, setAccount] = useState(stored?.account || null);
    const [remember, setRemember] = useState(Boolean(stored?.remember));
    const logout = () => {
        clearStoredAuth();
        setAuthorizationState(null);
    };
    const api = useMemo(() => createApi(authorization, logout), [authorization]);
    useEffect(() => {
        // A stored login may be stale (password changed elsewhere): re-check it once.
        if (!stored?.authorization || typeof globalThis.fetch !== 'function') return;
        globalThis.fetch('/api/account', { headers: { Authorization: stored.authorization } })
            .then(async (response) => {
                if (response.status === 401) logout();
                else if (response.ok) setAccount(await response.json());
            })
            .catch(() => {});
    }, []);
    const login = (nextAuthorization, nextAccount, nextRemember = false) => {
        storeAuth({ authorization: nextAuthorization, account: nextAccount, remember: nextRemember });
        setRemember(nextRemember);
        setAccount(nextAccount);
        setAuthorizationState(nextAuthorization);
    };
    const setAuthorization = (nextAuthorization) => {
        if (nextAuthorization) storeAuth({ authorization: nextAuthorization, account, remember });
        else clearStoredAuth();
        setAuthorizationState(nextAuthorization);
    };
    return { authorization, account, user: account?.login, api, login, logout, setAuthorization };
}
