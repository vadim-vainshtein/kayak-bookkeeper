import test from 'node:test';
import assert from 'node:assert/strict';
import { buildStatement, statementCsvRows } from '../src/features/ledger/statement.js';
import { journalQuery, filterJournal, periodPresets, journalCsvRows } from '../src/features/reports/journalModel.js';
import { parseRoute, routeHash } from '../src/hooks/useHashRoute.js';
import { readStoredAuth, storeAuth, clearStoredAuth } from '../src/hooks/authStorage.js';
import { moneyDigits, groupDigits } from '../src/components/MoneyInput.jsx';
import { toCsv } from '../src/shared/csv.js';
import { createLedgerActions } from '../src/features/ledger/ledgerActions.js';

const charges = [
    { id: 1, type: 'MANUAL', description: 'Ноябрь', amount: 1000, allocated: 0, chargedAt: '2026-11-01' },
    { id: 2, type: 'MANUAL', description: 'Декабрь', amount: 1000, allocated: 0, chargedAt: '2026-12-01' },
];
const payments = [{ id: 5, amount: 1500, method: 'CASH', paidAt: '2026-11-20', note: 'Касса', allocations: [] }];

test('statement keeps a running balance and folds earlier entries into the opening balance', () => {
    const all = buildStatement({ charges, payments });
    assert.deepEqual(all.rows.map((row) => row.balance), [1000, -500, 500]);
    assert.equal(all.closing, 500);
    const december = buildStatement({ charges, payments, from: '2026-12-01' });
    assert.equal(december.opening, -500);
    assert.deepEqual(december.rows.map((row) => row.key), ['c2']);
    assert.equal(december.closing, 500);
    const november = buildStatement({ charges, payments, to: '2026-11-30' });
    assert.equal(november.closing, -500);
    assert.equal(november.charged, 1000);
    assert.equal(november.paid, 1500);
    assert.deepEqual(statementCsvRows(november, 'Алия', '', '2026-11-30').at(-1), ['', 'Остаток на конец', '', '', '', -500]);
});

test('journal query, search and CSV use plain dates and Russian Excel separators', () => {
    assert.equal(journalQuery({ from: '2026-12-01', to: '2026-12-31', method: 'CASH' }), '/api/payments?from=2026-12-01&to=2026-12-31&method=CASH');
    assert.equal(journalQuery({}), '/api/payments');
    const rows = [{ personName: 'Алия', note: 'Kaspi' }, { personName: 'Борис', note: null }];
    assert.deepEqual(filterJournal(rows, ' kaspi '), [rows[0]]);
    const presets = periodPresets(new Date(2026, 0, 15));
    assert.deepEqual([presets.previous.from, presets.previous.to], ['2025-12-01', '2025-12-31']);
    assert.deepEqual([presets.month.from, presets.month.to], ['2026-01-01', '2026-01-15']);
    const csv = toCsv(journalCsvRows({ from: '2026-12-01', to: null, summary: { received: 10, cash: 10, transfer: 0, other: 0, unallocated: 0, charged: 5 } },
        [{ paidAt: '2026-12-02', personName: '=HACK', method: 'CASH', amount: 10, allocated: 10, unallocated: 0, note: '' }], 'Все'));
    assert.ok(csv.startsWith('﻿"Журнал оплат"'));
    assert.ok(csv.includes(`"2026-12-02";"'=HACK";"Наличные";"10";"10";"0";""`));
});

test('routes round-trip through the address hash', () => {
    assert.deepEqual(parseRoute(''), { tab: 'overview', param: null });
    assert.deepEqual(parseRoute('#/ledger/12'), { tab: 'ledger', param: '12' });
    assert.equal(routeHash('reports', 'journal'), '#/reports/journal');
    assert.equal(routeHash('ledger', null), '#/ledger');
});

test('login is kept per tab unless remembered, and sign-out clears both stores', (t) => {
    const store = () => { const data = new Map(); return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) }; };
    const saved = ['sessionStorage', 'localStorage'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name] of saved) Object.defineProperty(globalThis, name, { value: store(), configurable: true, writable: true });
    t.after(() => { for (const [name, descriptor] of saved) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor); else delete globalThis[name];
    } });
    const account = { id: 1, login: 'admin', role: 'ADMIN' };
    storeAuth({ authorization: 'Basic a', account, remember: false });
    assert.deepEqual(readStoredAuth(), { authorization: 'Basic a', account, remember: false });
    assert.equal(globalThis.localStorage.getItem('kayak-bookkeeper-auth'), null);
    storeAuth({ authorization: 'Basic b', account, remember: true });
    assert.equal(globalThis.sessionStorage.getItem('kayak-bookkeeper-auth'), null);
    assert.equal(readStoredAuth().remember, true);
    clearStoredAuth();
    assert.equal(readStoredAuth(), null);
});

test('amount input keeps digits only and groups thousands', () => {
    assert.equal(moneyDigits('15 000 ₸'), '15000');
    assert.equal(moneyDigits('007'), '7');
    assert.equal(groupDigits('1234567'), '1 234 567');
});

test('new payment with automatic allocation sends autoAllocate instead of a charge', async () => {
    const calls = [];
    const api = async (path, request) => { calls.push([path, JSON.parse(request.body)]); };
    const { addPayment } = createLedgerActions({
        api, run: async (action) => { await action(); return true; }, submit: async (_form, action) => { await action(); return true; },
        loadBalance: async () => {}, refreshBalances: async () => {}, personId: 3,
    });
    const values = { amount: '500', paidAt: '2026-12-01', method: 'CASH', note: '', chargeId: 'auto' };
    const previous = globalThis.FormData;
    globalThis.FormData = class { get(name) { return values[name] ?? null; } };
    try { await addPayment({ preventDefault() {}, currentTarget: {} }, 3); } finally { globalThis.FormData = previous; }
    assert.deepEqual(calls[0], ['/api/payments/with-allocation', {
        personId: 3, amount: 500, paidAt: '2026-12-01', method: 'CASH', note: null, chargeId: null, allocationAmount: null, autoAllocate: true,
    }]);
});
