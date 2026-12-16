import Reports from './Reports.jsx';
import AttendanceReports from './AttendanceReports.jsx';
import PaymentJournal from './PaymentJournal.jsx';

const types = [['financial', 'Финансы'], ['journal', 'Поступления'], ['attendance', 'Посещения']];

export default function ReportsPage({ reportType, setReportType, financial, attendance, subscriptions, api, openPerson }) {
    return <>
        <nav className="tabs report-type-switch" aria-label="Виды отчётов">
            {types.map(([id, label]) => <button key={id} className={reportType === id ? 'active' : ''} aria-pressed={reportType === id}
                onClick={() => setReportType(id)}>{label}</button>)}
        </nav>
        {reportType === 'attendance' ? <AttendanceReports {...attendance} subscriptions={subscriptions} />
            : reportType === 'journal' ? <PaymentJournal api={api} onOpenPerson={openPerson} />
            : <Reports {...financial} subscriptions={subscriptions} />}
    </>;
}
