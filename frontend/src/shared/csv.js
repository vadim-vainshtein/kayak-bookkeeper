// Excel with a Russian locale expects semicolons; commas would put a whole row into one column.
export const CSV_SEPARATOR = ';';

export const csvCell = (value) => {
    let text = String(value ?? '');
    // Quoting alone does not stop spreadsheet formula evaluation of user text.
    if (typeof value === 'string' && (/^[\s﻿]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
};

export const toCsv = (rows) => '﻿' + rows.map((row) => row.map(csvCell).join(CSV_SEPARATOR)).join('\n');

export const fileStamp = (date = new Date()) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const datedFileName = (base, date = new Date()) => `${base}-${fileStamp(date)}.csv`;

export function downloadCsv(content, fileName) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}
