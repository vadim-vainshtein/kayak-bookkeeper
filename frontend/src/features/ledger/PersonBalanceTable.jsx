import { Fragment, useId, useState } from 'react';
import { balanceClass, balanceLabel, balanceShort, money } from '../../shared/format.js';
import { balanceFilterOptions, balanceTotals, filteredPersonBalances, searchSortBalances, subscriptionKey, subscriptionTitle } from './subscriptionBalances.js';

const BalanceCell = ({ value }) => (
    <td className={balanceClass(value)} aria-label={balanceLabel(value)}>{balanceShort(value)}</td>
);

export default function PersonBalanceTable({ personBalances, subscriptions = [], selectPerson, onPay, readOnly = false }) {
    const [expanded, setExpanded] = useState([]);
    const [selectedKeys, setSelectedKeys] = useState([]);
    const [search, setSearch] = useState('');
    const [nameQuery, setNameQuery] = useState('');
    const [debtorsOnly, setDebtorsOnly] = useState(false);
    const [sort, setSort] = useState('name');
    const canPay = Boolean(onPay) && !readOnly;
    const tableId = useId();
    const filtered = selectedKeys.length > 0;
    const options = balanceFilterOptions(subscriptions, personBalances);
    const matches = options.filter((option) => option.title.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru')));
    const rows = searchSortBalances(filteredPersonBalances(personBalances, selectedKeys), { query: nameQuery, debtorsOnly, sort });
    const totals = balanceTotals(rows);
    const toggleSelection = (key) => setSelectedKeys((keys) => keys.includes(key) ? keys.filter((value) => value !== key) : [...keys, key]);
    const toggleExpanded = (id) => setExpanded((ids) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]);
    const selectedLabel = !filtered ? 'Все абонементы' : selectedKeys.length === 1
        ? options.find((option) => option.key === selectedKeys[0])?.title || 'Выбранный абонемент'
        : `Выбрано: ${selectedKeys.length}`;
    return (
        <section className="card">
            <div className="line">
                <h2>Каякеры и балансы</h2>
                <span className="muted" aria-live="polite">{rows.length}</span>
            </div>
            <div className="balance-toolbar">
                <label>
                    Поиск каякера
                    <input type="search" value={nameQuery} placeholder="Имя" onChange={(event) => setNameQuery(event.target.value)} />
                </label>
                <label>
                    Сортировка
                    <select value={sort} onChange={(event) => setSort(event.target.value)}>
                        <option value="name">По имени</option>
                        <option value="debt">Сначала крупные долги</option>
                        <option value="credit">Сначала переплаты</option>
                    </select>
                </label>
                <label className="checkbox">
                    <input type="checkbox" checked={debtorsOnly} onChange={(event) => setDebtorsOnly(event.target.checked)} />
                    Только должники
                </label>
            </div>
            <details className="balance-subscription-picker report-subscription-picker">
                <summary>Абонементы: <strong>{selectedLabel}</strong></summary>
                <div className="balance-filter-content">
                    <label>
                        Поиск абонемента
                        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
                    </label>
                    <button type="button" disabled={!filtered} onClick={() => { setSelectedKeys([]); setSearch(''); }}>Все абонементы</button>
                    <div className="balance-filter-options">
                        {matches.map((option) => (
                            <label className="checkbox" key={option.key}>
                                <input type="checkbox" checked={selectedKeys.includes(option.key)} onChange={() => toggleSelection(option.key)} />
                                {option.title}
                            </label>
                        ))}
                        {!matches.length && <p className="muted">Абонементы не найдены.</p>}
                    </div>
                </div>
            </details>
            <p className="muted balance-table-help" id={`${tableId}-help`}>
                «Получено» — все оплаты каякера; в строках абонементов — только распределённые на них суммы.
                {filtered && ' Показаны итоги по выбранным абонементам; нераспределённые оплаты в них не входят.'}
            </p>
            <div className="balance-table-wrap desktop-balances">
                <table className="balance-table" aria-describedby={`${tableId}-help`}>
                    <thead>
                        <tr>
                            <th scope="col">Каякер</th>
                            <th scope="col">Начислено</th>
                            <th scope="col">{filtered ? 'Распределено' : 'Получено'}</th>
                            <th scope="col">Не распределено</th>
                            <th scope="col">Долг / переплата</th>
                            {canPay && <th scope="col"><span className="visually-hidden">Действия</span></th>}
                        </tr>
                    </thead>
                    {rows.map((entry) => {
                        const groups = entry.subscriptionBalances || [];
                        const open = expanded.includes(entry.personId);
                        const hasFree = !filtered && entry.unallocated > 0;
                        const canExpand = groups.length > 0 || hasFree;
                        const detailId = `${tableId}-person-${entry.personId}`;
                        return (
                            <Fragment key={entry.personId}>
                                <tbody>
                                    <tr className="balance-person-row">
                                        <td>
                                            <div className="balance-person-heading">
                                                <button type="button" className="balance-expand" disabled={!canExpand}
                                                    aria-label={`${open ? 'Свернуть' : 'Развернуть'} баланс: ${entry.fullName}`}
                                                    aria-expanded={canExpand && open} aria-controls={canExpand ? detailId : undefined}
                                                    onClick={() => toggleExpanded(entry.personId)}>
                                                    <span aria-hidden="true">{open && canExpand ? '▾' : '▸'}</span>
                                                </button>
                                                <button type="button" data-balance-person={entry.personId} className="person-balance-button" onClick={() => selectPerson(entry.personId)}>
                                                    {entry.fullName}
                                                    <small>{entry.active ? 'активен' : 'неактивен'}</small>
                                                    {filtered && <small>По выбранным абонементам</small>}
                                                </button>
                                            </div>
                                            {filtered && entry.unallocated > 0 && <small className="balance-free-context muted">На счёте не распределено: {money(entry.unallocated)}</small>}
                                        </td>
                                        <td>{money(entry.charged)}</td>
                                        <td>{money(entry.paid)}</td>
                                        <td>{filtered ? '—' : money(entry.unallocated)}</td>
                                        <BalanceCell value={entry.balance} />
                                        {canPay && <td><button type="button" className="balance-pay" onClick={() => onPay(entry.personId)}
                                            aria-label={`Принять оплату: ${entry.fullName}`}>Принять оплату</button></td>}
                                    </tr>
                                </tbody>
                                {canExpand && <tbody id={detailId} hidden={!open} className="balance-breakdown">
                                    {groups.map((group) => (
                                        <tr className="balance-subscription-row" key={subscriptionKey(group.subscriptionId)}>
                                            <td>{subscriptionTitle(group)}</td>
                                            <td>{money(group.charged)}</td>
                                            <td>{money(group.allocated)}</td>
                                            <td>—</td>
                                            <BalanceCell value={group.balance} />
                                            {canPay && <td />}
                                        </tr>
                                    ))}
                                    {hasFree && <tr className="balance-unallocated-row">
                                        <td>Нераспределённые оплаты</td>
                                        <td>—</td>
                                        <td>{money(entry.unallocated)}</td>
                                        <td>{money(entry.unallocated)}</td>
                                        <BalanceCell value={-entry.unallocated} />
                                        {canPay && <td />}
                                    </tr>}
                                </tbody>}
                            </Fragment>
                        );
                    })}
                    {!rows.length && <tbody><tr><td colSpan={canPay ? 6 : 5} className="muted">{filtered ? 'Нет начислений по выбранным абонементам.' : 'Каякеров пока нет.'}</td></tr></tbody>}
                    {rows.length > 1 && <tfoot>
                        <tr className="balance-total-row">
                            <th scope="row">Итого · {rows.length}</th>
                            <td>{money(totals.charged)}</td>
                            <td>{money(totals.paid)}</td>
                            <td>{filtered ? '—' : money(totals.unallocated)}</td>
                            <td className="debt" aria-label={`Долги: ${money(totals.debt)}`}>Долг {money(totals.debt)}{totals.credit > 0 && <small className="credit">Переплата {money(totals.credit)}</small>}</td>
                            {canPay && <td />}
                        </tr>
                    </tfoot>}
                </table>
            </div>
            <div className="mobile-balances" aria-describedby={`${tableId}-help`}>
                {rows.length > 1 && <p className="mobile-balance-total">Итого долгов: <strong className="debt">{money(totals.debt)}</strong>
                    {totals.credit > 0 && <> · переплат: <strong className="credit">{money(totals.credit)}</strong></>}</p>}
                {rows.map((entry) => {
                    const groups = entry.subscriptionBalances || [];
                    const open = expanded.includes(entry.personId);
                    const hasFree = !filtered && entry.unallocated > 0;
                    const canExpand = groups.length > 0 || hasFree;
                    const detailId = `${tableId}-mobile-person-${entry.personId}`;
                    return <article className="mobile-balance-card" key={entry.personId}>
                        <div className="mobile-balance-heading">
                            <button type="button" data-balance-person={entry.personId} className="mobile-person-button" onClick={() => selectPerson(entry.personId)}>
                                {entry.fullName}<small>{entry.active ? 'Активен' : 'Неактивен'}</small>
                            </button>
                            <span className={`mobile-balance-value ${balanceClass(entry.balance)}`}>{balanceLabel(entry.balance)}</span>
                        </div>
                        {filtered && <p className="muted">По выбранным абонементам</p>}
                        <dl className="mobile-balance-totals">
                            <div><dt>Начислено</dt><dd>{money(entry.charged)}</dd></div>
                            <div><dt>{filtered ? 'Распределено' : 'Получено'}</dt><dd>{money(entry.paid)}</dd></div>
                        </dl>
                        <p className="mobile-free-context">Не распределено: {money(entry.unallocated)}{filtered && ' · справочно, вне итогов выбранных групп'}</p>
                        {canPay && <button type="button" className="mobile-balance-pay primary" onClick={() => onPay(entry.personId)}
                            aria-label={`Принять оплату: ${entry.fullName}`}>Принять оплату</button>}
                        {canExpand && <>
                            <button type="button" className="mobile-balance-expand" aria-expanded={open} aria-controls={detailId}
                                onClick={() => toggleExpanded(entry.personId)}>{open ? 'Свернуть детализацию' : 'По абонементам'}<span aria-hidden="true">{open ? '−' : '+'}</span></button>
                            <div id={detailId} hidden={!open} className="mobile-balance-breakdown">
                                {groups.map((group) => <section key={subscriptionKey(group.subscriptionId)}>
                                    <h3>{subscriptionTitle(group)}</h3>
                                    <dl className="mobile-balance-totals">
                                        <div><dt>Начислено</dt><dd>{money(group.charged)}</dd></div>
                                        <div><dt>Распределено</dt><dd>{money(group.allocated)}</dd></div>
                                    </dl>
                                    <p className={balanceClass(group.balance)}>{balanceLabel(group.balance)}</p>
                                </section>)}
                                {hasFree && <section><h3>Нераспределённые оплаты</h3><p className="credit">{money(entry.unallocated)}</p></section>}
                            </div>
                        </>}
                    </article>;
                })}
                {!rows.length && <p className="empty-state muted">{filtered ? 'Нет начислений по выбранным абонементам.' : 'Каякеров пока нет.'}</p>}
            </div>
        </section>
    );
}
