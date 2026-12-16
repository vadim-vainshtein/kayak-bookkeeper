import { useEffect, useId, useRef, useState } from 'react';

export const groupDigits = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/**
 * Parses an amount in whole tenge. Spaces are thousand separators; a dot or comma is a
 * decimal separator and is accepted only with zero tiyn ("1 500,00"). Anything that would
 * change the meaning of the number ("1500.50", "-200", "1.500") is rejected, never guessed.
 */
export function parseMoney(text) {
    const value = String(text ?? '').trim();
    if (!value) return { digits: '', error: '' };
    if (/^[-−–]/.test(value)) return { digits: '', error: 'Сумма не может быть отрицательной.' };
    const compact = value.replace(/[\s  ]/g, '').replace(/(₸|тг\.?|kzt)$/i, '');
    const match = compact.match(/^(\d+)(?:[.,](\d*))?$/);
    if (!match) return { digits: '', error: 'Введите сумму цифрами, например 15 000.' };
    if (match[2] && /[1-9]/.test(match[2]))
        return { digits: '', error: 'Сумма указывается в целых тенге, без тиынов.' };
    return { digits: match[1].replace(/^0+(?=\d)/, ''), error: '' };
}

/** Kept for callers that need plain digits from a value already known to be valid. */
export const moneyDigits = (value) => parseMoney(value).digits;

const display = (digits) => (digits ? groupDigits(digits) : '');

/**
 * Amount field in whole tenge: numeric keyboard on phones, thousands separators,
 * no accidental changes from the mouse wheel, and a visible error instead of a silently
 * altered number. The form receives plain digits through a hidden input with the given
 * name; onChange gets `{ target: { value } }` with plain digits, or '' while the text is invalid.
 */
export default function MoneyInput({ name, value, defaultValue = '', onChange, min, required, disabled, ...rest }) {
    const controlled = value !== undefined;
    const initial = controlled ? String(value ?? '') : String(defaultValue ?? '');
    const [text, setText] = useState(() => display(parseMoney(initial).digits));
    const parsed = parseMoney(text);
    const visible = useRef(null);
    const errorId = `money-error-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const minimum = min == null || min === '' ? null : Number(min);
    const minError = parsed.digits && minimum != null && Number(parsed.digits) < minimum
        ? `Сумма должна быть не меньше ${groupDigits(String(minimum))} ₸.` : '';
    const error = parsed.error || minError;
    useEffect(() => {
        // Follow values set from outside ("Подставить всю сумму", dialog reset) without
        // overwriting what the user is typing.
        if (!controlled) return;
        const external = moneyDigits(value);
        if (external === parsed.digits && !(parsed.error && external)) return;
        if (!external && parsed.error) return;
        setText(display(external));
    }, [controlled, value]);
    useEffect(() => {
        visible.current?.setCustomValidity?.(error);
    }, [error]);
    useEffect(() => {
        const form = visible.current?.form;
        if (controlled || !form?.addEventListener) return undefined;
        const reset = () => setText(display(moneyDigits(defaultValue)));
        form.addEventListener('reset', reset);
        return () => form.removeEventListener('reset', reset);
    }, [controlled, defaultValue]);
    const change = (event) => {
        const raw = event.target.value;
        const next = parseMoney(raw);
        // Regroup thousands live only while the text is plain digits, so a typed comma stays visible.
        setText(/^[\d\s ]*$/.test(raw) ? display(next.digits) : raw);
        onChange?.({ target: { value: next.error ? '' : next.digits, name } });
    };
    const blur = () => { if (!parsed.error) setText(display(parsed.digits)); };
    // Format errors are shown here; a too-small amount is reported by the form's own validation.
    const shown = parsed.error;
    const describedBy = [rest['aria-describedby'], shown ? errorId : null].filter(Boolean).join(' ') || undefined;
    return <>
        <input {...rest} ref={visible} type="text" inputMode="numeric" autoComplete="off"
            value={text} onChange={change} onBlur={blur} required={required} disabled={disabled}
            aria-invalid={rest['aria-invalid'] || Boolean(shown)} aria-describedby={describedBy} />
        {shown && <small id={errorId} className="validation-message" role="alert">{shown}</small>}
        <input type="hidden" name={name} value={parsed.error ? '' : parsed.digits} disabled={disabled} />
    </>;
}
