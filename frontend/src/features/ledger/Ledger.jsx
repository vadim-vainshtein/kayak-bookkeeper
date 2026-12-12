import { useLayoutEffect, useRef, useState } from 'react';
import Modal from '../../components/Modal.jsx';
import AddChargeDialog from './AddChargeDialog.jsx';
import AddPaymentDialog from './AddPaymentDialog.jsx';
import EditChargeDialogs from './EditChargeDialogs.jsx';
import EditPaymentDialog from './EditPaymentDialog.jsx';
import AllocationForm from './AllocationForm.jsx';
import LedgerDetails from './LedgerDetails.jsx';
import PersonBalanceTable from './PersonBalanceTable.jsx';
import { paymentRemaining } from './allocation.js';
import DetailPage from '../../components/DetailPage.jsx';
import PersonStatement from './PersonStatement.jsx';
import PersonPicker from './PersonPicker.jsx';

export default function Ledger(props) {
    const { personId, personBalances, subscriptions, selectPerson, readOnly = false, startPayment = false, onPaymentStarted } = props;
    const [payIntent, setPayIntent] = useState(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    useLayoutEffect(() => {
        if (startPayment && !readOnly) {
            setPickerOpen(true);
            onPaymentStarted?.();
        }
    }, [startPayment, readOnly]);
    const pay = (id) => { setPickerOpen(false); setPayIntent(id); selectPerson(id); };
    const tablePanel = useRef(null);
    const previousPerson = useRef(null);
    useLayoutEffect(() => {
        if (!personId && previousPerson.current) {
            const buttons = tablePanel.current?.querySelectorAll(`[data-balance-person="${previousPerson.current}"]`);
            Array.from(buttons || []).find((button) => button.getClientRects().length)?.focus();
        }
        previousPerson.current = personId;
    }, [personId]);
    return <>
        <div ref={tablePanel} hidden={Boolean(personId)}>
            {!readOnly && <div className="page-actions">
                <button type="button" className="primary" onClick={() => setPickerOpen(true)}>Принять оплату</button>
            </div>}
            <PersonBalanceTable personBalances={personBalances} subscriptions={subscriptions} selectPerson={selectPerson}
                onPay={readOnly ? undefined : pay} readOnly={readOnly} />
        </div>
        {!readOnly && <PersonPicker open={pickerOpen} people={personBalances} onPick={pay} onClose={() => setPickerOpen(false)} />}
        {personId && <PersonLedger key={personId} {...props} openPayment={payIntent === personId}
            onPaymentOpened={() => setPayIntent(null)} />}
    </>;
}

function PersonLedger({
    readOnly = false,
    personBalances,
    subscriptions,
    personId,
    balance,
    submitting,
    showPeople,
    addCharge,
    saveCharge,
    deleteCharge,
    addPayment,
    allocatePayment,
    savePayment,
    cancelAllocation,
    autoAllocate,
    openPayment = false,
    onPaymentOpened,
}) {
    const [chargeDialog, setChargeDialog] = useState(false);
    const [paymentDialog, setPaymentDialog] = useState(false);
    const [view, setView] = useState('operations');
    useLayoutEffect(() => {
        if (openPayment && balance && !readOnly) {
            setPaymentDialog(true);
            onPaymentOpened?.();
        }
    }, [openPayment, balance, readOnly]);
    const [allocationPayment, setAllocationPayment] = useState(null);
    const [editingCharge, setEditingCharge] = useState(null);
    const [editingPaymentId, setEditingPaymentId] = useState(null);
    const person = personBalances.find((entry) => entry.personId === personId);
    const charges = balance?.charges || [];
    const payments = balance?.payments || [];
    const editingPayment = payments.find((payment) => payment.id === editingPaymentId);
    const outstanding = charges.filter((charge) => charge.amount > charge.allocated);
    return (
        <>
            <DetailPage
                onBack={showPeople}
                backLabel="Все каякеры и балансы"
                busy={submitting}
                title={person ? `Начисления и оплаты · ${person.fullName}` : 'Начисления и оплаты'}
            >
                {!balance ? (
                    <p className="muted" role="status">
                        Загрузка баланса…
                    </p>
                ) : (
                    <div className="ledger">
                        <nav className="detail-tabs no-print" aria-label="Вид данных каякера">
                            <button type="button" aria-pressed={view === 'operations'} onClick={() => setView('operations')}>Операции</button>
                            <button type="button" aria-pressed={view === 'statement'} onClick={() => setView('statement')}>Выписка</button>
                        </nav>
                        {view === 'statement' && <PersonStatement personName={person?.fullName || ''} charges={charges}
                            payments={payments} subscriptions={subscriptions} />}
                        {view === 'operations' && <LedgerDetails
                            key={personId}
                            readOnly={readOnly}
                            balance={balance}
                            subscriptions={subscriptions}
                            charges={charges}
                            payments={payments}
                            setChargeDialog={setChargeDialog}
                            setPaymentDialog={setPaymentDialog}
                            openEdit={setEditingCharge}
                            openPaymentEdit={setEditingPaymentId}
                            setAllocationPayment={setAllocationPayment}
                            autoAllocate={readOnly ? undefined : autoAllocate}
                            submitting={submitting}
                        />}
                        {!readOnly && <><AddChargeDialog
                            open={chargeDialog}
                            subscriptions={subscriptions}
                            personId={personId}
                            addCharge={addCharge}
                            submitting={submitting}
                            onClose={() => setChargeDialog(false)}
                        />
                        <AddPaymentDialog
                            open={paymentDialog}
                            outstanding={outstanding}
                            subscriptions={subscriptions}
                            personId={personId}
                            addPayment={addPayment}
                            submitting={submitting}
                            onClose={() => setPaymentDialog(false)}
                        />
                        {allocationPayment && (
                            <Modal
                                open
                                onClose={() => setAllocationPayment(null)}
                                title="Распределить полученную оплату"
                            >
                                <AllocationForm
                                    payment={allocationPayment}
                                    outstanding={outstanding}
                                    subscriptions={subscriptions}
                                    paymentRemaining={paymentRemaining}
                                    allocate={allocatePayment}
                                    close={() => setAllocationPayment(null)}
                                    submitting={submitting}
                                />
                            </Modal>
                        )}
                        {editingCharge && (
                            <EditChargeDialogs
                                editingCharge={editingCharge}
                                personId={personId}
                                subscriptions={subscriptions}
                                saveCharge={saveCharge}
                                deleteCharge={deleteCharge}
                                submitting={submitting}
                                onClose={() => setEditingCharge(null)}
                            />
                        )}
                        {editingPayment && (
                            <EditPaymentDialog
                                key={editingPayment.id}
                                payment={editingPayment}
                                charges={charges}
                                subscriptions={subscriptions}
                                savePayment={savePayment}
                                cancelAllocation={cancelAllocation}
                                submitting={submitting}
                                onClose={() => setEditingPaymentId(null)}
                            />
                        )}</>}
                    </div>
                )}
            </DetailPage>
        </>
    );
}
