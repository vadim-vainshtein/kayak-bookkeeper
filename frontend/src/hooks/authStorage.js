// The login is kept for the browser tab (sessionStorage) so a reload or a phone
// discarding a background tab does not sign the user out. "Remember me" keeps it
// in localStorage on a trusted device until the user signs out.
const KEY = 'kayak-bookkeeper-auth';

const storages = () => [globalThis.sessionStorage, globalThis.localStorage].filter(Boolean);

export function readStoredAuth() {
    for (const storage of storages()) {
        try {
            const value = JSON.parse(storage.getItem(KEY) || 'null');
            if (value?.authorization && value?.account) return { ...value, remember: storage === globalThis.localStorage };
        } catch {
            storage.removeItem?.(KEY);
        }
    }
    return null;
}

export function storeAuth({ authorization, account, remember }) {
    clearStoredAuth();
    const storage = remember ? globalThis.localStorage : globalThis.sessionStorage;
    try {
        storage?.setItem(KEY, JSON.stringify({ authorization, account }));
    } catch {
        // Private browsing may forbid storage; the session then lasts until reload.
    }
}

export function clearStoredAuth() {
    for (const storage of storages()) {
        try { storage.removeItem(KEY); } catch { /* ignore */ }
    }
}
