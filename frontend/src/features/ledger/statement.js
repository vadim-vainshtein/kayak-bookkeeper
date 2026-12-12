import { methodLabels } from '../../shared/labels.js';
import { chargeTitle } from './chargeTitle.js';

/**
 * Chronological statement for one person: charges increase the debt, payments reduce it.
 * Entries before `from` are folded into the opening balance; entries after `to` are left out.
 */
export function buildStatement({ charges = [], payments = [], subscriptions = [], from = '', to = '' }) {
    const entries = [
        ...charges.map((charge) => ({
            key: `c${charge.id}`, date: charge.chargedAt, order: 0, kind: 'Начисление',
            description: chargeTitle(charge, subscriptions), charged: charge.amount, paid: 0,
        })),
        ...payments.map((payment) => ({
            key: `p${payment.id}`, date: payment.paidAt, order: 1, kind: `Оплата · ${methodLabels[payment.method] || payment.method}`,
            description: payment.note || '', charged: 0, paid: payment.amount,
        })),
    ].sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order || a.key.localeCompare(b.key, 'en', { numeric: true }));
    let opening = 0;
    let running = 0;
    const rows = [];
    for (const entry of entries) {
        if (to && entry.date > to) continue;
        running += entry.charged - entry.paid;
        if (from && entry.date < from) { opening = running; continue; }
        rows.push({ ...entry, balance: running });
    }
    return {
        opening,
        rows,
        charged: rows.reduce((sum, row) => sum + row.charged, 0),
        paid: rows.reduce((sum, row) => sum + row.paid, 0),
        closing: rows.length ? rows[rows.length - 1].balance : opening,
    };
}

export function statementCsvRows(statement, personName, from, to) {
    return [
        ['Выписка по каякеру', personName],
        ['Период', `${from || 'с начала учёта'} — ${to || 'по сегодня'}`],
        [],
        ['Дата', 'Операция', 'Описание', 'Начислено, ₸', 'Оплачено, ₸', 'Долг (+) / переплата (−), ₸'],
        ['', 'Остаток на начало', '', '', '', statement.opening],
        ...statement.rows.map((row) => [row.date, row.kind, row.description, row.charged || '', row.paid || '', row.balance]),
        ['', 'Итого за период', '', statement.charged, statement.paid, ''],
        ['', 'Остаток на конец', '', '', '', statement.closing],
    ];
}
