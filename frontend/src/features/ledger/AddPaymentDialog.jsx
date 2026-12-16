import { useLayoutEffect, useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { money, today } from '../../shared/format.js';
import { methodLabels } from '../../shared/labels.js';
import { suggestedAllocation, validAllocation } from './allocation.js';
import { chargeTitle } from './chargeTitle.js';
import MoneyInput from '../../components/MoneyInput.jsx';

export const AUTO = 'auto';

export default function AddPaymentDialog({ open, outstanding, subscriptions, personId, addPayment, submitting, onClose }) {
    const [allocationError, setAllocationError] = useState('');
    const [newPaymentAmount, setNewPaymentAmount] = useState('');
    const [newPaymentChargeId, setNewPaymentChargeId] = useState('');
    const [newPaymentAllocationAmount, setNewPaymentAllocationAmount] = useState('');
    useLayoutEffect(() => {
        setAllocationError('');
        if (open) {
            setNewPaymentAmount('');
            setNewPaymentChargeId(outstanding.length ? AUTO : '');
            setNewPaymentAllocationAmount('');
        }
    }, [open]);
    const auto = newPaymentChargeId === AUTO;
    const outstandingTotal = outstanding.reduce((sum, charge) => sum + charge.amount - charge.allocated, 0);
    const suggestNewPaymentAllocation = (amount, chargeId) => {
        setNewPaymentAllocationAmount(
            suggestedAllocation(
                amount,
                outstanding.find((item) => item.id === Number(chargeId)),
            ),
        );
    };
    async function paymentSubmit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const charge = outstanding.find((item) => item.id === Number(form.get('chargeId')));
        if (
            form.get('chargeId') && form.get('chargeId') !== AUTO &&
            !validAllocation(form.get('allocationAmount'), form.get('amount'), charge)
        ) {
            setAllocationError('Сумма распределения не должна превышать сумму оплаты и остаток начисления.');
            return;
        }
        if (await addPayment(event, personId)) onClose();
    }
    return (
        <Modal open={open} onClose={onClose} title="Зарегистрировать оплату">
            <form onSubmit={paymentSubmit}>
                <p className="muted">Оплата и распределение сохраняются одной операцией.</p>
                <label>
                    Сумма, ₸ <span className="required">*</span>
                    <MoneyInput
                        name="amount"
                        min="1"
                        value={newPaymentAmount}
                        onChange={(event) => {
                            const amount = event.target.value;
                            setNewPaymentAmount(amount);
                            suggestNewPaymentAllocation(amount, newPaymentChargeId);
                            setAllocationError('');
                        }}
                        required
                    />
                </label>
                {outstandingTotal > 0 && <div className="payment-debt-hint">
                    <span className="muted">Неоплаченные начисления: {money(outstandingTotal)}</span>
                    <button type="button" onClick={() => {
                        const amount = String(outstandingTotal);
                        setNewPaymentAmount(amount);
                        suggestNewPaymentAllocation(amount, newPaymentChargeId);
                        setAllocationError('');
                    }}>Подставить всю сумму</button>
                </div>}
                <label>
                    Дата оплаты <span className="required">*</span>
                    <input name="paidAt" type="date" defaultValue={today()} required />
                </label>
                <label>
                    Способ оплаты
                    <select name="method" defaultValue="CASH">
                        {Object.entries(methodLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <label>
                    Заметка
                    <input name="note" maxLength="1000" />
                </label>
                <label>
                    Распределить на начисление
                    <select
                        name="chargeId"
                        value={newPaymentChargeId}
                        onChange={(event) => {
                            const chargeId = event.target.value;
                            setNewPaymentChargeId(chargeId);
                            suggestNewPaymentAllocation(newPaymentAmount, chargeId);
                            setAllocationError('');
                        }}
                    >
                        {outstanding.length > 0 && <option value={AUTO}>Автоматически: сначала старые долги</option>}
                        <option value="">Не распределять</option>
                        {outstanding.map((charge) => (
                            <option key={charge.id} value={charge.id}>
                                {chargeTitle(charge, subscriptions)} · осталось {money(charge.amount - charge.allocated)}
                            </option>
                        ))}
                    </select>
                </label>
                {auto && <p className="field-help">Оплата закроет неоплаченные начисления по порядку дат, начиная с самого старого. Остаток останется нераспределённым.</p>}
                {!auto && <label>
                    Сумма распределения, ₸
                    <MoneyInput
                        name="allocationAmount"
                        min="1"
                        value={newPaymentAllocationAmount}
                        aria-invalid={Boolean(allocationError)}
                        aria-describedby={allocationError ? 'payment-allocation-error' : undefined}
                        onChange={(event) => {
                            setNewPaymentAllocationAmount(event.target.value);
                            setAllocationError('');
                        }}
                    />
                    {allocationError && (
                        <small id="payment-allocation-error" className="validation-message" role="alert">
                            {allocationError}
                        </small>
                    )}
                </label>}
                <div className="dialog-actions">
                    <button className="primary" disabled={submitting}>
                        Зарегистрировать
                    </button>
                </div>
            </form>
        </Modal>
    );
}
