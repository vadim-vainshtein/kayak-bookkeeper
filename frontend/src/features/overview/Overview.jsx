import { useEffect, useState } from 'react';
import { activeRate, money } from '../../shared/format.js';
import { balanceTotals } from '../ledger/subscriptionBalances.js';

export default function Overview({ people, personBalances = [], subscriptions, rates, go, api, readOnly = false }) {
    const drafts = subscriptions.filter((subscription) => subscription.status === 'DRAFT').length;
    const totals = balanceTotals(personBalances);
    const debtors = personBalances.filter((entry) => entry.balance > 0).length;
    const [cash, setCash] = useState(null);
    useEffect(() => {
        if (!api) return undefined;
        let current = true;
        api('/api/reports/financial')
            .then((report) => { if (current && typeof report?.summary?.cashBalance === 'number') setCash(report.summary.cashBalance); })
            .catch(() => {});
        return () => { current = false; };
    }, [api]);
    return (
        <div className="overview">
            <section className="overview-money" aria-label="Деньги клуба">
                <article className="card">
                    <h3>Долги каякеров</h3>
                    <div className="metric debt">{money(totals.debt)}</div>
                    <p className="muted">{debtors ? `должников: ${debtors}` : 'долгов нет'}</p>
                    <button onClick={() => go('ledger')}>К балансам</button>
                </article>
                <article className="card">
                    <h3>Не распределено</h3>
                    <div className="metric">{money(totals.unallocated)}</div>
                    <p className="muted">оплаты без привязки к начислениям</p>
                    <button onClick={() => go('reports', 'journal')}>Журнал оплат</button>
                </article>
                <article className="card">
                    <h3>Касса сейчас</h3>
                    <div className={`metric ${cash != null && cash < 0 ? 'debt' : ''}`}>{cash == null ? '—' : money(cash)}</div>
                    <p className="muted">поступления минус аренда бассейна</p>
                    <button onClick={() => go('reports', 'financial')}>Финансовый отчёт</button>
                </article>
                {!readOnly && <article className="card overview-pay">
                    <h3>Пришла оплата?</h3>
                    <p className="muted">Выберите каякера, и оплата сама закроет старые долги.</p>
                    <button className="primary" onClick={() => go('ledger', 'pay')}>Принять оплату</button>
                </article>}
            </section>
            <div className="grid">
                <section className="card">
                    <h3>Каякеры</h3>
                    <div className="metric">{people.filter((person) => person.active).length}</div>
                    <p className="muted">активных</p>
                    <button onClick={() => go('people')}>К каякерам</button>
                </section>
                <section className="card">
                    <h3>Абонементы</h3>
                    <div className="metric">{subscriptions.length}</div>
                    <p className="muted">{drafts ? `${drafts} ждут расчёта` : 'все обработаны'}</p>
                    <button onClick={() => go('subscriptions')}>К абонементам</button>
                </section>
                <section className="card">
                    <h3>Тарифы</h3>
                    <div className="metric">{rates.filter(activeRate).length}</div>
                    <p className="muted">действуют сегодня</p>
                    <button onClick={() => go('rates')}>К тарифам</button>
                </section>
                {!readOnly && <section className="card wide">
                    <h2>Что сделать дальше</h2>
                    <p className="muted">
                        {people.length === 0
                            ? 'Добавьте каякеров, затем создайте абонемент.'
                            : !rates.some(activeRate)
                              ? 'Настройте действующие тарифы, чтобы рассчитать абонемент.'
                              : drafts
                                ? 'Проверьте расписание и участников черновика, затем рассчитайте его.'
                                : 'Создайте следующий абонемент или проверьте журнал оплат.'}
                    </p>
                </section>}
                {readOnly && <section className="card wide">
                    <h2>Данные клуба</h2>
                    <p className="muted">Вам доступны все данные клуба, включая начисления, оплаты и финансовую отчётность.</p>
                    <button onClick={() => go('reports')}>К финансовым отчётам</button>
                </section>}
            </div>
        </div>
    );
}
