import { useEffect, useRef, useState } from 'react';
import { formatDate, money } from '../../shared/format.js';
import { methodLabels } from '../../shared/labels.js';
import { datedFileName, downloadCsv, toCsv } from '../../shared/csv.js';
import { filterJournal, journalCsvRows, journalQuery, periodPresets } from './journalModel.js';

export default function PaymentJournal({ api, onOpenPerson }) {
    const presets = periodPresets();
    const [filters, setFilters] = useState({ from: presets.month.from, to: presets.month.to, method: '' });
    const [applied, setApplied] = useState(null);
    const [journal, setJournal] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const request = useRef(0);
    const load = async (next) => {
        const version = ++request.current;
        setLoading(true);
        setError('');
        try {
            const data = await api(journalQuery(next));
            if (version !== request.current) return;
            setJournal(data);
            setApplied(next);
        } catch (requestError) {
            if (version === request.current) setError(requestError.message);
        } finally {
            if (version === request.current) setLoading(false);
        }
    };
    useEffect(() => { load(filters); }, []);
    const submit = (event) => { event.preventDefault(); load(filters); };
    const usePreset = (preset) => {
        const next = { ...filters, from: preset.from, to: preset.to };
        setFilters(next);
        load(next);
    };
    const payments = journal ? filterJournal(journal.payments, query) : [];
    const methodLabel = applied?.method ? methodLabels[applied.method] : 'Все';
    const exportCsv = () => downloadCsv(toCsv(journalCsvRows(journal, payments, methodLabel, query)), datedFileName('payments'));
    const summary = journal?.summary;
    return <div className="reports">
        <section className="card">
            <div className="line">
                <div>
                    <h2>Журнал оплат</h2>
                    <p className="muted">Все поступления от каякеров за период: касса по способам оплаты и сравнение с начислениями.</p>
                </div>
                <button type="button" onClick={exportCsv} disabled={loading || !journal}>Скачать CSV</button>
            </div>
            <div className="button-group period-presets" role="group" aria-label="Быстрый выбор периода">
                {Object.entries(presets).map(([key, preset]) => <button type="button" key={key} disabled={loading}
                    aria-pressed={applied?.from === preset.from && applied?.to === preset.to}
                    onClick={() => usePreset(preset)}>{preset.label}</button>)}
            </div>
            <form className="journal-filters" onSubmit={submit}>
                <label>С даты<input type="date" value={filters.from} max={filters.to || undefined}
                    onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></label>
                <label>По дату<input type="date" value={filters.to} min={filters.from || undefined}
                    onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></label>
                <label>Способ оплаты<select value={filters.method} onChange={(event) => setFilters({ ...filters, method: event.target.value })}>
                    <option value="">Все</option>
                    {Object.entries(methodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                <button className="primary" disabled={loading}>Показать</button>
            </form>
            {applied && <p className="muted report-applied-filters">Показано: {applied.from ? formatDate(applied.from) : 'с начала'} — {applied.to ? formatDate(applied.to) : 'сегодня'} · Способ: {methodLabel}</p>}
        </section>
        {error && <p className="notice" role="alert">{error}</p>}
        {loading && <p className="muted" role="status">Журнал загружается…</p>}
        {summary && <section className="report-summary" aria-label="Итоги за период">
            <article><span>Получено</span><strong className="credit">{money(summary.received)}</strong><small>Платежей: {summary.count}</small></article>
            <article><span>Наличные</span><strong>{money(summary.cash)}</strong></article>
            <article><span>Перевод</span><strong>{money(summary.transfer)}</strong></article>
            <article><span>Другое</span><strong>{money(summary.other)}</strong></article>
            <article><span>Не распределено</span><strong>{money(summary.unallocated)}</strong></article>
            <article><span>Начислено за период</span><strong>{money(summary.charged)}</strong></article>
        </section>}
        {journal && <section className="card">
            <div className="line">
                <h2>Платежи</h2>
                <label className="journal-search">Поиск<input type="search" value={query} placeholder="Каякер или заметка"
                    onChange={(event) => setQuery(event.target.value)} /></label>
            </div>
            <div className="balance-table-wrap">
                <table className="balance-table report-table stack-table journal-table">
                    <thead>
                        <tr>
                            <th scope="col">Каякер</th>
                            <th scope="col">Дата</th>
                            <th scope="col">Способ</th>
                            <th scope="col">Сумма</th>
                            <th scope="col">Не распределено</th>
                        </tr>
                    </thead>
                    <tbody>
                        {payments.map((payment) => <tr key={payment.id}>
                            <td>
                                {onOpenPerson ? <button type="button" className="person-balance-button" onClick={() => onOpenPerson(payment.personId)}>
                                    {payment.personName}{payment.note && <small>{payment.note}</small>}
                                </button> : <strong>{payment.personName}</strong>}
                            </td>
                            <td data-label="Дата">{formatDate(payment.paidAt)}</td>
                            <td data-label="Способ">{methodLabels[payment.method]}</td>
                            <td data-label="Сумма">{money(payment.amount)}</td>
                            <td data-label="Не распределено" className={payment.unallocated > 0 ? 'credit' : ''}>{payment.unallocated ? money(payment.unallocated) : '—'}</td>
                        </tr>)}
                        {!payments.length && <tr><td colSpan={5} className="muted">За выбранный период оплат нет.</td></tr>}
                    </tbody>
                </table>
            </div>
        </section>}
    </div>;
}
