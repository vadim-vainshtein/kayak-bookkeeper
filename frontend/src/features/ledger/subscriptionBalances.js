export const UNASSIGNED = 'unassigned';
export const subscriptionKey = (id) => id == null ? UNASSIGNED : String(id);
export const subscriptionTitle = (group) => group.subscriptionId == null
    ? 'Без абонемента'
    : group.title || `Абонемент #${group.subscriptionId}`;

export function balanceFilterOptions(subscriptions, people) {
    const options = new Map(subscriptions.map(({ id, title }) => [String(id), title || `Абонемент #${id}`]));
    for (const person of people) {
        for (const group of person.subscriptionBalances || []) {
            const key = subscriptionKey(group.subscriptionId);
            if (!options.has(key)) options.set(key, subscriptionTitle(group));
        }
    }
    options.delete(UNASSIGNED);
    return [...options].map(([key, title]) => ({ key, title }))
        .sort((a, b) => a.title.localeCompare(b.title, 'ru') || a.key.localeCompare(b.key))
        .concat({ key: UNASSIGNED, title: 'Без абонемента' });
}

export function filteredPersonBalances(people, selectedKeys) {
    if (!selectedKeys.length) return people;
    return people.flatMap((person) => {
        const subscriptionBalances = (person.subscriptionBalances || [])
            .filter((group) => selectedKeys.includes(subscriptionKey(group.subscriptionId)));
        if (!subscriptionBalances.length) return [];
        const charged = subscriptionBalances.reduce((sum, group) => sum + group.charged, 0);
        const paid = subscriptionBalances.reduce((sum, group) => sum + group.allocated, 0);
        return [{ ...person, charged, paid, balance: charged - paid, subscriptionBalances }];
    });
}

const compareNames = (a, b) => a.fullName.localeCompare(b.fullName, 'ru');

/** Name search, debtors-only filter and sorting for the balances list. */
export function searchSortBalances(rows, { query = '', debtorsOnly = false, sort = 'name' } = {}) {
    const needle = query.trim().toLocaleLowerCase('ru');
    const visible = rows.filter((row) => (!needle || row.fullName.toLocaleLowerCase('ru').includes(needle))
        && (!debtorsOnly || row.balance > 0));
    if (sort === 'debt') return [...visible].sort((a, b) => b.balance - a.balance || compareNames(a, b));
    if (sort === 'credit') return [...visible].sort((a, b) => a.balance - b.balance || compareNames(a, b));
    return visible;
}

export function balanceTotals(rows) {
    return rows.reduce((totals, row) => ({
        charged: totals.charged + row.charged,
        paid: totals.paid + row.paid,
        unallocated: totals.unallocated + (row.unallocated || 0),
        debt: totals.debt + Math.max(0, row.balance),
        credit: totals.credit + Math.max(0, -row.balance),
    }), { charged: 0, paid: 0, unallocated: 0, debt: 0, credit: 0 });
}
