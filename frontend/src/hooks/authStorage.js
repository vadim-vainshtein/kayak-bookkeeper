// Only an expiring session token is kept in the browser, never the password.
// Without "remember me" it lives in sessionStorage (this tab, 12 hours);
// with it, in localStorage until the server-side expiry (30 days) or sign-out.
const KEY = 'kayak-bookkeeper-auth';

const storages = () => [globalThis.sessionStorage, globalThis.localStorage].filter(Boolean);

export function readStoredAuth(now = Date.now()) {
    for (const storage of storages()) {
        try {
            const value = JSON.parse(storage.getItem(KEY) || 'null');
            if (!value) continue;
            const valid = typeof value.authorization === 'string' && value.authorization.startsWith('Bearer ')
                && value.account && Date.parse(value.expiresAt) > now;
            // Older versions stored the Basic header itself: drop it, along with expired tokens.
            if (!valid) { storage.removeItem(KEY); continue; }
            return { ...value, remember: storage === globalThis.localStorage };
        } catch {
            storage.removeItem?.(KEY);
        }
    }
    return null;
}

export function storeAuth({ authorization, account, expiresAt, remember }) {
    clearStoredAuth();
    if (!authorization?.startsWith('Bearer ')) return;
    const storage = remember ? globalThis.localStorage : globalThis.sessionStorage;
    try {
        storage?.setItem(KEY, JSON.stringify({ authorization, account, expiresAt }));
    } catch {
        // Private browsing may forbid storage; the session then lasts until reload.
    }
}

export function clearStoredAuth() {
    for (const storage of storages()) {
        try { storage.removeItem(KEY); } catch { /* ignore */ }
    }
}
