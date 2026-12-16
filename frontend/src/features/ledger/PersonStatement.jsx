import { useState } from 'react';
import { balanceClass, balanceShort, formatDate, money } from '../../shared/format.js';
import { datedFileName, downloadCsv, toCsv } from '../../shared/csv.js';
import { buildStatement, statementCsvRows } from './statement.js';

export default function PersonStatement({ personName, charges, payments, subscriptions }) {
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const statement = buildStatement({ charges, payments, subscriptions, from, to });
    const exportCsv = () => downloadCsv(toCsv(statementCsvRows(statement, personName, from, to)), datedFileName('statement'));
    return <section className="card person-statement">
        <div className="line">
            <h2>Выписка: {personName}</h2>
            <div className="button-group no-print">
                <button type="button" onClick={exportCsv}>Скачать CSV</button>
                <button type="button" onClick={() => globalThis.window?.print()}>Печать</button>
            </div>
        </div>
        <div className="form-columns statement-period no-print">
            <label>С даты<input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} /></label>
            <label>По дату<input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></label>
        </div>
        <p className="muted print-only">Период: {from ? formatDate(from) : 'с начала учёта'} — {to ? formatDate(to) : 'по сегодня'}</p>
        <div className="balance-table-wrap">
            <table className="balance-table stack-table statement-table">
                <thead>
                    <tr>
                        <th scope="col">Дата</th>
                        <th scope="col">Операция</th>
                        <th scope="col">Начислено</th>
                        <th scope="col">Оплачено</th>
                        <th scope="col">Остаток</th>
                    </tr>
                </thead>
                <tbody>
                    <tr className="statement-opening">
                        <td>Остаток на начало</td>
                        <td data-label="" />
                        <td data-label="" />
                        <td data-label="" />
                        <td data-label="Остаток" className={balanceClass(statement.opening)}>{balanceShort(statement.opening)}</td>
                    </tr>
                    {statement.rows.map((row) => <tr key={row.key}>
                        <td>{formatDate(row.date)}</td>
                        <td data-label="Операция">{row.kind}{row.description && <small>{row.description}</small>}</td>
                        <td data-label="Начислено">{row.charged ? money(row.charged) : ''}</td>
                        <td data-label="Оплачено">{row.paid ? money(row.paid) : ''}</td>
                        <td data-label="Остаток" className={balanceClass(row.balance)}>{balanceShort(row.balance)}</td>
                    </tr>)}
                    {!statement.rows.length && <tr><td colSpan={5} className="muted">За выбранный период операций нет.</td></tr>}
                </tbody>
                <tfoot>
                    <tr className="balance-total-row">
                        <th scope="row">Итого за период</th>
                        <td data-label="" />
                        <td data-label="Начислено">{money(statement.charged)}</td>
                        <td data-label="Оплачено">{money(statement.paid)}</td>
                        <td data-label="На конец" className={balanceClass(statement.closing)}>{balanceShort(statement.closing)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    </section>;
}
