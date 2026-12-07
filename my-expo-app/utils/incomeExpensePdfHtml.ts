// Shared A4 PDF templates for the Income & Expense module.
// Mirrors the visual structure of the fee receipt (utils/feeReceiptHtml.ts):
// A4 page, branded header with logo, pill-headed cards, breakdown table,
// notes + seal and a footer tagline.

const BUBBLE_COLORS = ['#1D7ED8', '#F59E0B', '#EC4899', '#10B981', '#8B5CF6', '#F97316'];

const escapeHtml = (val: unknown): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDateDMY = (dateString?: string): string => {
  if (!dateString) return 'N/A';
  try {
    if (dateString.includes('-') && dateString.length <= 10) {
      const [year, month, day] = dateString.split('-');
      if (year && month && day) return `${day}/${month}/${year}`;
    }
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  } catch {
    return dateString;
  }
};

const inr = (value: unknown): string =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function renderBubbleTitle(text: string): string {
  let colorIdx = 0;
  return text
    .split('')
    .map((ch) => {
      if (ch === ' ') return '&nbsp;';
      const color = BUBBLE_COLORS[colorIdx % BUBBLE_COLORS.length];
      colorIdx++;
      return `<span style="color:${color};">${ch}</span>`;
    })
    .join('');
}

function logoBlock(logoBase64?: string | null): string {
  return logoBase64
    ? `<div style="margin-bottom:4pt;"><img src="${logoBase64}" style="height:44pt; width:auto; object-fit:contain;" alt="Chithode Happykids" /></div>`
    : '';
}

function headerBlock(title: string, subtitle: string, logoBase64?: string | null): string {
  return `
  <div class="header">
    <svg class="sun-svg" viewBox="0 0 120 100" xmlns="http://www.w3.org/2000/svg">
      <g stroke="#F59E0B" stroke-width="4" stroke-linecap="round">
        <line x1="60" y1="6" x2="60" y2="16"/><line x1="60" y1="76" x2="60" y2="86"/>
        <line x1="20" y1="46" x2="30" y2="46"/><line x1="90" y1="46" x2="100" y2="46"/>
        <line x1="32" y1="18" x2="39" y2="25"/><line x1="81" y1="67" x2="88" y2="74"/>
        <line x1="88" y1="18" x2="81" y2="25"/><line x1="39" y1="67" x2="32" y2="74"/>
      </g>
      <circle cx="60" cy="46" r="24" fill="#FDE047" stroke="#F59E0B" stroke-width="2.5"/>
      <circle cx="52" cy="42" r="2.6" fill="#1F2937"/>
      <circle cx="68" cy="42" r="2.6" fill="#1F2937"/>
      <circle cx="46" cy="48" r="3.5" fill="#FCA5A5"/>
      <circle cx="74" cy="48" r="3.5" fill="#FCA5A5"/>
      <path d="M53 51 Q60 58 67 51" fill="none" stroke="#1F2937" stroke-width="2.3" stroke-linecap="round"/>
      <path d="M18 76 Q18 65 29 65 Q34 57 44 61 Q52 58 55 67 Q63 68 62 76 Z" fill="#FFFFFF" opacity="0.95"/>
    </svg>
    <svg class="rainbow-svg" viewBox="0 0 130 95" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 72 A47 47 0 0 1 112 72" fill="none" stroke="#EF4444" stroke-width="7"/>
      <path d="M25 72 A40 40 0 0 1 105 72" fill="none" stroke="#F59E0B" stroke-width="7"/>
      <path d="M32 72 A33 33 0 0 1 98 72" fill="none" stroke="#FDE047" stroke-width="7"/>
      <path d="M39 72 A26 26 0 0 1 91 72" fill="none" stroke="#22C55E" stroke-width="7"/>
      <path d="M46 72 A19 19 0 0 1 84 72" fill="none" stroke="#3B82F6" stroke-width="7"/>
      <path d="M8 77 Q10 66 20 67 Q25 58 34 64 Q42 64 43 77 Z" fill="#FFFFFF"/>
      <path d="M84 77 Q86 66 96 67 Q101 58 110 64 Q118 64 119 77 Z" fill="#FFFFFF"/>
    </svg>
    ${logoBlock(logoBase64)}
    <div class="bubble-title">${renderBubbleTitle(title)}</div>
    <div class="school-sub">${escapeHtml(subtitle)}</div>
    <div class="school-contact">+91 97877 51430 &nbsp;|&nbsp; chithodehappykids@gmail.com &nbsp;|&nbsp; Chithode, Erode</div>
  </div>`;
}

const SHARED_STYLE = `
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    font-family: 'Trebuchet MS', 'Helvetica Neue', Arial, sans-serif;
    font-size: 9pt;
    line-height: 1.3;
    color: #1F2937;
    background: #FFFFFF;
    width: 100%;
  }
  .page {
    width: 100%;
    max-width: 595.276pt;
    min-height: 841.89pt;
    padding: 16pt 20pt 34pt 20pt;
    background: linear-gradient(180deg, #CDEBFB 0%, #EAF7FE 18%, #FFFFFF 36%, #FFFFFF 100%);
    margin: 0 auto;
    position: relative;
    display: flex;
    flex-direction: column;
  }
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding-top: 8pt;
  }
  .header {
    position: relative;
    text-align: center;
    padding-top: 8pt;
    padding-bottom: 10pt;
    flex-shrink: 0;
  }
  .sun-svg { position: absolute; left: 4pt; top: -2pt; width: 78pt; height: 68pt; }
  .rainbow-svg { position: absolute; right: 4pt; top: 2pt; width: 84pt; height: 62pt; }
  .bubble-title {
    font-family: 'Fredoka', 'Nunito', sans-serif;
    font-size: 30pt;
    font-weight: 700;
    letter-spacing: 1pt;
    line-height: 1.05;
    text-shadow: 0 2pt 0 #FFFFFF, 0 3pt 6pt rgba(29,126,216,0.18);
  }
  .school-sub {
    font-size: 11pt;
    font-weight: 900;
    color: #D81B60;
    margin-top: 3pt;
    letter-spacing: 0.3pt;
  }
  .school-contact {
    font-size: 8pt;
    font-weight: 700;
    color: #4B5563;
    margin-top: 2pt;
  }
  .card-wrap {
    position: relative;
    margin-top: 18pt;
    border-radius: 14pt;
    background: rgba(255,255,255,0.96);
    padding: 16pt 14pt 11pt 14pt;
  }
  .card-dashed-blue { border: 1.4pt dashed #60A5FA; }
  .card-pink { border: 1.4pt solid #F4A9C4; }
  .card-green { border: 1.4pt solid #A3D98C; }
  .card-purple { border: 1.4pt solid #C4B5FD; }
  .card-notes { border: 1.4pt solid #FDE047; background: #FEFCE8; }
  .pill {
    position: absolute;
    top: -11pt;
    height: 21pt;
    line-height: 21pt;
    padding: 0 16pt;
    border-radius: 99pt;
    color: #FFFFFF;
    font-size: 10pt;
    font-weight: 900;
    letter-spacing: 0.3pt;
    box-shadow: 0 2pt 4pt rgba(0,0,0,0.08);
  }
  .pill-center { left: 50%; transform: translateX(-50%); white-space: nowrap; }
  .pill-left { left: 16pt; }
  .pill-blue { background: #1D7ED8; }
  .pill-pink { background: #E95D8E; }
  .pill-green { background: #58B348; }
  .pill-purple { background: #7C5AC2; }
  .pill-yellow { background: #EAB308; color: #FFFFFF; }
  .frow { width: 100%; border-collapse: collapse; margin-bottom: 7pt; }
  .frow:last-child { margin-bottom: 0; }
  .frow td { vertical-align: bottom; padding: 2pt 4pt; }
  .lbl { font-size: 8.8pt; font-weight: 800; color: #1F2937; white-space: nowrap; }
  .dotted {
    border-bottom: 1pt dotted #9CA3AF;
    padding: 0 4pt 1.5pt 4pt;
    font-size: 9pt;
    font-weight: 800;
    color: #111827;
  }
  .two-col { width: 100%; border-collapse: collapse; margin-top: 2pt; }
  .two-col > tbody > tr > td { width: 49%; vertical-align: top; }
  .two-col > tbody > tr > td.spacer { width: 2%; }
  .itable { width: 100%; border-collapse: collapse; margin-top: 2pt; }
  .itable th {
    background: #F3E8FF;
    color: #5B21B6;
    font-size: 8.2pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.6pt;
    padding: 6.5pt 8pt;
    text-align: left;
    border: 1pt solid #DDD6FE;
  }
  .itable td {
    padding: 7.5pt 8pt;
    font-size: 9pt;
    font-weight: 800;
    color: #1F2937;
    border: 1pt solid #EDE9FE;
  }
  .itable .ctr { text-align: center; }
  .itable .amt { text-align: right; }
  .itable .tot td {
    background: #FEF9C3;
    color: #854D0E;
    font-size: 10.5pt;
    font-weight: 900;
    border-top: 1.4pt solid #FACC15;
  }
  .note-line {
    border-bottom: 1pt dotted #CA8A04;
    padding: 4pt 2pt 2pt 2pt;
    font-size: 8.5pt;
    font-weight: 700;
    color: #713F12;
  }
  .seal {
    display: inline-block;
    width: 58pt;
    height: 58pt;
    border-radius: 50%;
    border: 1.8pt dashed #10B981;
    background: #ECFDF5;
    color: #047857;
    text-align: center;
    padding-top: 12pt;
  }
  .seal-t { font-size: 4.5pt; font-weight: 900; }
  .seal-m {
    font-size: 10.5pt;
    font-weight: 900;
    margin: 2pt 0;
    border-top: 1pt solid currentColor;
    border-bottom: 1pt solid currentColor;
    padding: 1pt 0;
  }
  .seal-b { font-size: 4.3pt; font-weight: 800; }
  .footer-tagline {
    position: absolute;
    left: 22pt;
    right: 22pt;
    bottom: 12pt;
    text-align: center;
    font-size: 9pt;
    font-weight: 900;
    color: #9D174D;
  }
  .star-dec { position: absolute; font-size: 10pt; }
`;

export interface TransactionPdfData {
  id?: string | number;
  date?: string;
  name?: string;
  category?: string;
  amount?: number;
  type?: string;
  notes?: string;
}

export interface FinanceReportData {
  transactions: TransactionPdfData[];
  totalIncome: number;
  totalExpense: number;
  net: number;
  fromDate?: string;
  toDate?: string;
}

export function buildTransactionPdfHtml(
  tx: TransactionPdfData,
  logoBase64?: string | null
): string {
  const isIncome = (tx.type || 'income') === 'income';
  const typeLabel = isIncome ? 'INCOME' : 'EXPENSE';
  const amountStr = inr(tx.amount);
  const dateStr = formatDateDMY(tx.date);
  const refNo = `TX-${String(tx.id ?? '0').replace(/[^0-9]/g, '').slice(-4).padStart(4, '0')}`;
  const name = escapeHtml(tx.name || 'Transaction');
  const category = escapeHtml(tx.category || 'General');
  const notes = escapeHtml(
    tx.notes || 'This is an authentic computer-generated transaction record issued by Chithode Happykids.'
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${typeLabel} Receipt - ${refNo}</title>
<style>
  ${SHARED_STYLE}
</style>
</head>
<body>
<div class="page">
  <span class="star-dec" style="left:110pt; top:74pt; color:#3B82F6;">★</span>
  <span class="star-dec" style="right:105pt; top:74pt; color:#F59E0B;">★</span>
  <span class="star-dec" style="right:10pt; top:250pt; color:#FACC15;">★</span>

  ${headerBlock('PAYMENT RECEIPT', 'Chithode Happykids · Income & Expense Record', logoBase64)}

  <div class="content">
    <div class="card-wrap card-dashed-blue">
      <div class="pill pill-blue pill-center">Transaction Details</div>
      <table class="frow">
        <tr>
          <td style="width:34%;"><span class="lbl">Date :</span> <span class="dotted" style="display:inline-block; min-width:95pt;">${dateStr}</span></td>
          <td style="width:33%;"><span class="lbl">Reference :</span> <span class="dotted" style="display:inline-block; min-width:90pt; color:#1D7ED8;">${refNo}</span></td>
          <td style="width:33%;"><span class="lbl">Type :</span> <span class="dotted" style="display:inline-block; min-width:80pt;">${typeLabel}</span></td>
        </tr>
      </table>
      <table class="frow">
        <tr>
          <td style="width:50%;"><span class="lbl">Description :</span> <span class="dotted" style="display:inline-block; min-width:170pt;">${name}</span></td>
          <td style="width:50%;"><span class="lbl">Category :</span> <span class="dotted" style="display:inline-block; min-width:160pt;">${category}</span></td>
        </tr>
      </table>
    </div>

    <table class="two-col">
      <tr>
        <td>
          <div class="card-wrap card-green">
            <div class="pill pill-green pill-center">School Campus ★</div>
            <table class="frow"><tr><td><span class="lbl">School :</span> <span class="dotted" style="display:inline-block; min-width:155pt;">Chithode Happykids</span></td></tr></table>
            <table class="frow"><tr><td><span class="lbl">Address :</span> <span class="dotted" style="display:inline-block; min-width:148pt;">37/2 Vinayaga Residency, Chithode</span></td></tr></table>
            <table class="frow"><tr><td><span class="lbl">Office Hours :</span> <span class="dotted" style="display:inline-block; min-width:125pt;">Mon–Sat · 8 AM – 5 PM</span></td></tr></table>
          </div>
        </td>
        <td class="spacer"></td>
        <td>
          <div class="card-wrap card-pink">
            <div class="pill pill-pink pill-center">Recorded By ♥</div>
            <table class="frow"><tr><td><span class="lbl">Source :</span> <span class="dotted" style="display:inline-block; min-width:130pt;">School Admin</span></td></tr></table>
            <table class="frow"><tr><td><span class="lbl">Entry :</span> <span class="dotted" style="display:inline-block; min-width:120pt;">${typeLabel}</span></td></tr></table>
            <table class="frow"><tr><td><span class="lbl">Date :</span> <span class="dotted" style="display:inline-block; min-width:140pt;">${dateStr}</span></td></tr></table>
          </div>
        </td>
      </tr>
    </table>

    <div class="card-wrap card-purple">
      <div class="pill pill-purple pill-left">Payment Breakdown</div>
      <table class="itable">
        <tr>
          <th style="width:56%;">Particular</th>
          <th class="ctr" style="width:18%;">Type</th>
          <th class="amt" style="width:26%;">Amount</th>
        </tr>
        <tr>
          <td>${name}<br/><span style="font-size:7.5pt; font-weight:700; color:#6B7280;">${category}</span></td>
          <td class="ctr">${typeLabel}</td>
          <td class="amt">Rs. ${amountStr}</td>
        </tr>
        <tr class="tot">
          <td colspan="2" style="text-align:right;">TOTAL ${typeLabel}</td>
          <td class="amt">Rs. ${amountStr}</td>
        </tr>
      </table>
    </div>

    <div class="card-wrap card-notes">
      <div class="pill pill-yellow pill-center">Notes &amp; Verification ✎</div>
      <table style="width:100%; border-collapse:collapse;">
        <tr>
          <td style="vertical-align:top; padding-right:12pt;">
            <div class="note-line">${notes}</div>
            <div class="note-line" style="margin-top:6pt;">Authorised Signatory : Chithode Happykids Admin &nbsp;&nbsp;|&nbsp;&nbsp; Date : ${dateStr}</div>
          </td>
          <td style="width:68pt; text-align:right; vertical-align:middle;">
            <div class="seal">
              <div class="seal-t">CHITHODE HAPPYKIDS</div>
              <div class="seal-m">${isIncome ? 'RECEIVED' : 'PAID'}</div>
              <div class="seal-b">VERIFIED</div>
            </div>
          </td>
        </tr>
      </table>
    </div>
  </div>

  <div class="footer-tagline">
    <span style="color:#F472B6;">♥</span> Together we care, nurture, and help your child grow into a happy and confident little star <span style="color:#F472B6;">♥</span>
  </div>
</div>
</body>
</html>`;
}

export function buildFinanceReportPdfHtml(
  data: FinanceReportData,
  logoBase64?: string | null
): string {
  const generated = formatDateDMY(new Date().toISOString().split('T')[0]);
  const period =
    data.fromDate || data.toDate
      ? `${data.fromDate ? formatDateDMY(data.fromDate) : 'Start'} – ${data.toDate ? formatDateDMY(data.toDate) : 'Today'}`
      : 'All Records';

  const rows = data.transactions
    .map((t) => {
      const isIncome = (t.type || 'income') === 'income';
      return `<tr style="page-break-inside: avoid;">
        <td style="padding:6pt 8pt; border-bottom:1pt solid #EDE9FE; font-weight:800;">${formatDateDMY(t.date)}</td>
        <td style="padding:6pt 8pt; border-bottom:1pt solid #EDE9FE; font-weight:800;">${escapeHtml(t.name || '-')}<br/><span style="font-size:7.5pt; font-weight:700; color:#6B7280;">${escapeHtml((t.category || 'General').toUpperCase())}</span></td>
        <td style="padding:6pt 8pt; border-bottom:1pt solid #EDE9FE; text-align:center; font-weight:900; color:${isIncome ? '#10B981' : '#EF4444'};">${isIncome ? 'INCOME' : 'EXPENSE'}</td>
        <td style="padding:6pt 8pt; border-bottom:1pt solid #EDE9FE; text-align:right; font-weight:900; color:${isIncome ? '#047857' : '#B91C1C'};">Rs. ${inr(t.amount)}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Financial Audit Report</title>
<style>
  ${SHARED_STYLE}
  .report-page {
    width: 100%;
    max-width: 595.276pt;
    padding: 22pt 24pt 30pt 24pt;
    background: linear-gradient(180deg, #CDEBFB 0%, #EAF7FE 14%, #FFFFFF 30%, #FFFFFF 100%);
    margin: 0 auto;
    position: relative;
  }
  .report-meta {
    width: 100%;
    border-collapse: collapse;
    margin-top: 10pt;
  }
  .report-meta td {
    text-align: center;
    font-size: 8pt;
    font-weight: 800;
    color: #4B5563;
    border-top: 1pt solid #E5E7EB;
    border-bottom: 1pt solid #E5E7EB;
    padding: 6pt 4pt;
  }
  .summary { width: 100%; border-collapse: separate; border-spacing: 8pt 0; margin-top: 16pt; }
  .summary td { width: 33.33%; vertical-align: top; }
  .sum-card { border-radius: 12pt; padding: 12pt 10pt; text-align: center; }
  .sum-lbl { font-size: 7.5pt; font-weight: 900; text-transform: uppercase; letter-spacing: 1pt; }
  .sum-val { font-size: 16pt; font-weight: 900; margin-top: 5pt; }
  .report-table { width: 100%; border-collapse: collapse; margin-top: 14pt; }
  .report-table thead th {
    background: #F3E8FF;
    color: #5B21B6;
    font-size: 8pt;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
    padding: 8pt;
    text-align: left;
    border: 1pt solid #DDD6FE;
  }
  .report-table thead th.ctr { text-align: center; }
  .report-table thead th.amt { text-align: right; }
  .report-table tbody tr:nth-child(even) td { background: #FCFBFF; }
  .empty { text-align: center; padding: 18pt; font-weight: 800; color: #9CA3AF; }
</style>
</head>
<body>
<div class="report-page">
  ${headerBlock('FINANCIAL REPORT', 'Chithode Happykids · Income & Expense Audit', logoBase64)}

  <table class="report-meta">
    <tr>
      <td style="width:33%;">PERIOD: ${period}</td>
      <td style="width:34%;">GENERATED: ${generated}</td>
      <td style="width:33%;">RECORDS: ${data.transactions.length}</td>
    </tr>
  </table>

  <table class="summary">
    <tr>
      <td>
        <div class="sum-card" style="background:#F0FDF4; border:1.2pt solid #BBF7D0;">
          <div class="sum-lbl" style="color:#166534;">Total Income</div>
          <div class="sum-val" style="color:#14532D;">Rs. ${inr(data.totalIncome)}</div>
        </div>
      </td>
      <td>
        <div class="sum-card" style="background:#FEF2F2; border:1.2pt solid #FECACA;">
          <div class="sum-lbl" style="color:#991B1B;">Total Expense</div>
          <div class="sum-val" style="color:#7F1D1D;">Rs. ${inr(data.totalExpense)}</div>
        </div>
      </td>
      <td>
        <div class="sum-card" style="background:#FEFCE8; border:1.2pt solid #FDE047;">
          <div class="sum-lbl" style="color:#854D0E;">Net Balance</div>
          <div class="sum-val" style="color:#713F12;">Rs. ${inr(data.net)}</div>
        </div>
      </td>
    </tr>
  </table>

  <table class="report-table">
    <thead>
      <tr>
        <th style="width:18%;">Date</th>
        <th style="width:48%;">Description</th>
        <th class="ctr" style="width:16%;">Type</th>
        <th class="amt" style="width:18%;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rows || '<tr><td colspan="4" class="empty">No transactions in this period</td></tr>'}
    </tbody>
  </table>

  <div class="card-wrap card-notes" style="margin-top:20pt;">
    <div class="pill pill-yellow pill-center">Verification ✎</div>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="vertical-align:top; padding-right:12pt;">
          <div class="note-line">This is an authentic computer-generated financial audit report issued by Chithode Happykids.</div>
          <div class="note-line" style="margin-top:6pt;">Authorised Signatory : Chithode Happykids Admin &nbsp;&nbsp;|&nbsp;&nbsp; Date : ${generated}</div>
        </td>
        <td style="width:68pt; text-align:right; vertical-align:middle;">
          <div class="seal">
            <div class="seal-t">CHITHODE HAPPYKIDS</div>
            <div class="seal-m">AUDITED</div>
            <div class="seal-b">VERIFIED</div>
          </div>
        </td>
      </tr>
    </table>
  </div>

  <div style="margin-top:16pt; text-align:center; font-size:8pt; font-weight:900; color:#9D174D;">
    <span style="color:#F472B6;">♥</span> Together we care, nurture, and help your child grow into a happy and confident little star <span style="color:#F472B6;">♥</span>
  </div>
</div>
</body>
</html>`;
}
