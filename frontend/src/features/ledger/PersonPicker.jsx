import { useLayoutEffect, useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { balanceClass, balanceShort } from '../../shared/format.js';

/** Searchable list of people for starting a payment from anywhere in Finances. */
export default function PersonPicker({ open, people, onPick, onClose }) {
    const [query, setQuery] = useState('');
    useLayoutEffect(() => { if (open) setQuery(''); }, [open]);
    const needle = query.trim().toLocaleLowerCase('ru');
    const matches = people
        .filter((person) => !needle || person.fullName.toLocaleLowerCase('ru').includes(needle))
        .sort((a, b) => Number(b.active) - Number(a.active) || a.fullName.localeCompare(b.fullName, 'ru'));
    return <Modal open={open} onClose={onClose} title="Принять оплату">
        <label>
            Каякер
            <input type="search" value={query} autoFocus placeholder="Начните вводить имя"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter' && matches.length === 1) { event.preventDefault(); onPick(matches[0].personId); } }} />
        </label>
        <ul className="list person-picker-list">
            {matches.map((person) => <li key={person.personId}>
                <button type="button" className="person" onClick={() => onPick(person.personId)}>
                    <span className="line">
                        <strong>{person.fullName}</strong>
                        <span className={balanceClass(person.balance)}>{balanceShort(person.balance)}</span>
                    </span>
                    {!person.active && <small className="muted">неактивен</small>}
                </button>
            </li>)}
        </ul>
        {!matches.length && <p className="muted">Никого не найдено.</p>}
    </Modal>;
}
