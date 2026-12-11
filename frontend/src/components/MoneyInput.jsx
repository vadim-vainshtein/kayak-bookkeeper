import { useEffect, useRef, useState } from 'react';

export const moneyDigits = (value) => String(value ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
export const groupDigits = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/**
 * Amount field in whole tenge: numeric keyboard on phones, thousands separators,
 * and no accidental changes from the mouse wheel. The form receives plain digits
 * through a hidden input with the given name; onChange gets `{ target: { value } }`
 * with plain digits as well.
 */
export default function MoneyInput({ name, value, defaultValue = '', onChange, min, required, disabled, ...rest }) {
    const controlled = value !== undefined;
    const [inner, setInner] = useState(() => moneyDigits(defaultValue));
    const digits = controlled ? moneyDigits(value) : inner;
    const visible = useRef(null);
    useEffect(() => {
        const input = visible.current;
        if (!input?.setCustomValidity) return;
        const minimum = min == null || min === '' ? null : Number(min);
        input.setCustomValidity(digits && minimum != null && Number(digits) < minimum
            ? `Сумма должна быть не меньше ${groupDigits(String(minimum))} ₸.` : '');
    }, [digits, min]);
    useEffect(() => {
        const form = visible.current?.form;
        if (controlled || !form?.addEventListener) return undefined;
        const reset = () => setInner(moneyDigits(defaultValue));
        form.addEventListener('reset', reset);
        return () => form.removeEventListener('reset', reset);
    }, [controlled, defaultValue]);
    const change = (event) => {
        const next = moneyDigits(event.target.value);
        if (!controlled) setInner(next);
        onChange?.({ target: { value: next, name } });
    };
    return <>
        <input {...rest} ref={visible} type="text" inputMode="numeric" autoComplete="off" pattern="[0-9\s ]*"
            value={groupDigits(digits)} onChange={change} required={required} disabled={disabled} />
        <input type="hidden" name={name} value={digits} disabled={disabled} />
    </>;
}
