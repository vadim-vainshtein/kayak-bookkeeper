import { useEffect, useRef, useState } from 'react';

const decode = (part) => {
    try { return decodeURIComponent(part); } catch { return ''; }
};

export const parseRoute = (hash = '') => {
    const [tab, param] = hash.replace(/^#\/?/, '').split('/').map(decode);
    return { tab: tab || 'overview', param: param || null };
};

export const routeHash = (tab, param) => `#/${encodeURIComponent(tab)}${param != null && param !== '' ? `/${encodeURIComponent(param)}` : ''}`;

/**
 * Keeps the current screen in the address bar so reload, the Back button and links work.
 * `canNavigate` lets a screen with unsaved work veto browser Back/Forward.
 */
export default function useHashRoute(canNavigate = () => true) {
    const location = globalThis.location;
    const [hash, setHash] = useState(() => location?.hash || '');
    const current = useRef(hash);
    current.current = hash;
    const guard = useRef(canNavigate);
    guard.current = canNavigate;
    useEffect(() => {
        const window = globalThis.window;
        if (!window?.addEventListener || !location) return undefined;
        const change = () => {
            if (location.hash === current.current) return;
            if (!guard.current()) {
                globalThis.history?.replaceState?.(null, '', current.current || '#/');
                return;
            }
            setHash(location.hash);
        };
        window.addEventListener('hashchange', change);
        return () => window.removeEventListener('hashchange', change);
    }, []);
    const go = (tab, param, { replace = false } = {}) => {
        const next = routeHash(tab, param);
        if (next === current.current) return;
        current.current = next;
        if (location) {
            if (replace) globalThis.history?.replaceState?.(null, '', next);
            else location.hash = next;
        }
        setHash(next);
    };
    return { ...parseRoute(hash), go };
}
