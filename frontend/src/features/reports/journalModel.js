import { methodLabels } from '../../shared/labels.js';

const iso = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function periodPresets(now = new Date()) {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
        today: { label: 'Сегодня', from: iso(now), to: iso(now) },
        month: { label: 'Этот месяц', from: iso(monthStart), to: iso(now) },
        previous: { label: 'Прошлый месяц', from: iso(previousStart), to: iso(previousEnd) },
        year: { label: 'С начала года', from: `${now.getFullYear()}-01-01`, to: iso(now) },
    };
}

export function journalQuery({ from, to, method }) {
    const parameters = new URLSearchParams();
    if (from) parameters.set('from', from);
    if (to) parameters.set('to', to);
    if (method) parameters.set('method', method);
    const query = parameters.toString();
    return `/api/payments${query ? `?${query}` : ''}`;
}

export function filterJournal(payments, query) {
    const needle = query.trim().toLocaleLowerCase('ru');
    if (!needle) return payments;
    return payments.filter((payment) => `${payment.personName} ${payment.note || ''}`.toLocaleLowerCase('ru').includes(needle));
}

const sum = (payments, pick) => payments.reduce((total, payment) => total + pick(payment), 0);

export function journalCsvRows(journal, payments, methodLabel, query = '') {
    // With a search the totals must match the exported rows, not the whole period.
    const summary = query.trim() ? {
        received: sum(payments, (payment) => payment.amount),
        cash: sum(payments, (payment) => (payment.method === 'CASH' ? payment.amount : 0)),
        transfer: sum(payments, (payment) => (payment.method === 'TRANSFER' ? payment.amount : 0)),
        other: sum(payments, (payment) => (payment.method === 'OTHER' ? payment.amount : 0)),
        unallocated: sum(payments, (payment) => payment.unallocated),
        charged: journal.summary.charged,
    } : journal.summary;
    return [
        ['Журнал оплат'],
        ['Период', `${journal.from || 'с начала учёта'} — ${journal.to || 'без ограничения'}`],
        ['Способ оплаты', methodLabel],
        ...(query.trim() ? [['Поиск', query.trim()]] : []),
        [],
        ['Сводка', 'Сумма, ₸'],
        ['Получено всего', summary.received],
        ['Наличные', summary.cash],
        ['Перевод', summary.transfer],
        ['Другое', summary.other],
        ['Не распределено', summary.unallocated],
        ['Начислено за период (все способы оплаты)', summary.charged],
        [],
        ['Дата', 'Каякер', 'Способ', 'Сумма, ₸', 'Распределено, ₸', 'Не распределено, ₸', 'Заметка'],
        ...payments.map((payment) => [payment.paidAt, payment.personName, methodLabels[payment.method] || payment.method,
            payment.amount, payment.allocated, payment.unallocated, payment.note || '']),
    ];
}
