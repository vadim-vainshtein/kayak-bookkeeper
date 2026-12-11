import { chargeLabels, statusLabels } from '../../shared/labels.js';
import { datedFileName, downloadCsv, toCsv } from '../../shared/csv.js';

function personTotals(payments) {
    const people = new Map();
    for (const payment of payments) {
        const person = people.get(payment.personId) || { personName: payment.personName, allocated: 0 };
        person.allocated += payment.allocated;
        people.set(payment.personId, person);
    }
    return [...people.values()];
}


export function financialReportCsv(report, subscriptionLabel, statusLabel = 'Все') {
    const rows = [
        ['Финансовый отчёт по абонементам'],
        ['Абонементы', subscriptionLabel],
        ['Статус абонементов', statusLabel],
        [],
        ['Сводка', 'Сумма, ₸'],
        ['Начислено', report.summary.charged],
        ['Распределено оплат', report.summary.allocatedPayments],
        ['Долг каякеров', report.summary.outstanding],
        ['Аренда бассейна', report.summary.poolRentalCost],
        ['Прибыль клуба', report.summary.clubProfit],
        ['Касса сейчас', report.summary.cashBalance],
        [],
        ['Абонементы'],
        [
            'Название',
            'Статус',
            'Участников',
            'Начислено, ₸',
            'Распределено оплат, ₸',
            'Долг, ₸',
            'Аренда бассейна, ₸',
            'Прибыль, ₸',
            'Касса сейчас, ₸',
        ],
        ...report.subscriptions.map((item) => [
            item.title || 'Без названия',
            statusLabels[item.status],
            item.memberCount,
            item.charged,
            item.allocatedPayments,
            item.outstanding,
            item.poolRentalCost,
            item.clubProfit,
            item.cashBalance,
        ]),
        [],
        ['Разбивка оплат по абонементам'],
        [
            'Абонемент',
            'Каякер',
            'Распределено, ₸',
        ],
        ...report.subscriptions.flatMap((subscription) =>
            personTotals(subscription.payments).map((payment) => [
                subscription.title || 'Без названия',
                payment.personName,
                payment.allocated,
            ]),
        ),
        [],
        ['Начисления без абонемента'],
        ['Дата', 'Каякер', 'Тип', 'Описание', 'Начислено, ₸', 'Распределено, ₸', 'Долг, ₸'],
        ...report.unassignedCharges.map((item) => [
            item.chargedAt || '',
            item.personName,
            chargeLabels[item.type],
            item.description || '',
            item.amount,
            item.allocated,
            item.outstanding,
        ]),
    ];

    return toCsv(rows);
}

export function downloadFinancialReport(report, subscriptionLabel, statusLabel = 'Все') {
    downloadCsv(financialReportCsv(report, subscriptionLabel, statusLabel), datedFileName('financial-report'));
}
