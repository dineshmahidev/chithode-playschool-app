import { Image } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

let cachedChkLogoBase64: string | null = null;

// A4 paper at 72 PPI. expo-print defaults to US Letter (612 x 792),
// so every print call MUST pass these to get a true A4 page.
export const A4_PRINT_OPTIONS = {
  width: 595.276,
  height: 841.89,
  margins: { top: 0, right: 0, bottom: 0, left: 0 },
} as const;

export async function getChkLogoBase64(): Promise<string | null> {
  if (cachedChkLogoBase64) return cachedChkLogoBase64;
  try {
    const resolved = Image.resolveAssetSource(require('../assets/images/chk-logo.png'));
    const uri = resolved?.uri;
    if (!uri) return null;

    let localUri = uri;
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      const dest = `${FileSystem.cacheDirectory}chk_logo_transparent.png`;
      const dl = await FileSystem.downloadAsync(uri, dest);
      if (dl.status && dl.status !== 200) {
        return null;
      }
      localUri = dl.uri;
    }

    const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: 'base64' });
    if (base64) {
      cachedChkLogoBase64 = `data:image/png;base64,${base64}`;
      return cachedChkLogoBase64;
    }
  } catch {
    // Ignore logo load error and fall back gracefully
  }
  return null;
}

export interface FeeReceiptData {
  id: string | number;
  student_name?: string;
  student_id?: string;
  type?: string;
  amount?: number;
  paid_amount?: number;
  status?: string;
  date?: string;
  paid_at?: string;
  due_date?: string;
  payment_mode?: string;
  payment_method?: string;
  payer_name?: string;
  parent_name?: string;
  father_name?: string;
  phone?: string;
  payer_phone?: string;
  father_phone?: string;
  mother_phone?: string;
  grade?: string;
  notes?: string;
}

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

const escapeHtml = (val: unknown): string => {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

const BUBBLE_COLORS = ['#1D7ED8', '#F59E0B', '#EC4899', '#10B981', '#8B5CF6', '#F97316'];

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

export function buildFeeReceiptHtml(
  fee: FeeReceiptData,
  options?: { forPreview?: boolean; logoBase64?: string | null }
): string {
  const dateSource = fee.paid_at || fee.date || new Date().toISOString();
  const parsedYear = (() => {
    const d = new Date(dateSource);
    return isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  })();
  const numericTail = String(fee.id ?? '0')
    .replace(/[^0-9]/g, '')
    .slice(-4)
    .padStart(4, '0');
  const invoiceNo = `CH-${parsedYear}${numericTail}`;

  const paidDate = formatDateDMY(fee.paid_at || fee.date);
  const dueDate = fee.due_date ? formatDateDMY(fee.due_date) : paidDate;
  const amountNum = Number(
    fee.paid_amount && Number(fee.paid_amount) > 0 ? fee.paid_amount : (fee.amount ?? 0)
  );
  const amountStr = amountNum.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const rawMode = String(fee.payment_mode || fee.payment_method || 'Cash');
  const payMode = escapeHtml(rawMode.toLowerCase().includes('upi') ? 'UPI' : 'Cash');
  const feeStatus = String(fee.status || 'paid').toUpperCase();
  const isPaid = feeStatus === 'PAID';
  const isOverdue = (() => {
    if (isPaid || !fee.due_date) return false;
    const due = new Date(fee.due_date);
    if (isNaN(due.getTime())) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today;
  })();
  const dueLabel = isPaid ? 'PAID' : isOverdue ? 'OVERDUE' : 'DUE';
  const studentName = escapeHtml(fee.student_name || 'Student');
  const studentIdVal = escapeHtml(fee.student_id || 'N/A');
  const gradeVal = escapeHtml(fee.grade || 'Playschool / Pre-KG');
  const payerName = escapeHtml(fee.payer_name || fee.parent_name || fee.father_name || 'Parent / Self');
  const contactPhone = escapeHtml(
    fee.father_phone || fee.mother_phone || fee.payer_phone || fee.phone || '+91 97877 51430'
  );
  const feeType = escapeHtml(fee.type || 'Monthly Fee');
  const notesText = fee.notes
    ? escapeHtml(fee.notes)
    : isPaid
    ? 'Fees once paid are non-refundable & non-transferable. Authentic computer-generated receipt.'
    : isOverdue
    ? 'This fee is overdue. Please settle the amount at the earliest to avoid service interruption.'
    : 'Please pay this fee on or before the due date. Authentic computer-generated receipt.';

  const viewportMeta = options?.forPreview
    ? '<meta name="viewport" content="width=device-width, initial-scale=0.52, maximum-scale=2.0, user-scalable=yes" />'
    : '<meta name="viewport" content="width=device-width, initial-scale=1.0" />';

  const bubbleBrand = renderBubbleTitle('FEE RECEIPT');
  const logoHtml = options?.logoBase64
    ? `<div style="margin-bottom:4pt;"><img src="${options.logoBase64}" style="height:44pt; max-width:220pt; width:auto; object-fit:contain;" alt="Chithode Happykids" /></div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
${viewportMeta}
<title>Fee Receipt - ${invoiceNo}</title>
<style>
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

  /* Distribute the cards over the full A4 height so the receipt never
     looks half-empty at the bottom. */
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding-top: 8pt;
  }
  .content > .card-wrap,
  .content .two-col {
    margin-top: 0;
  }

  /* Header with Sun & Rainbow matching reference image */
  .header {
    position: relative;
    text-align: center;
    padding-top: 8pt;
    padding-bottom: 10pt;
    flex-shrink: 0;
  }
  .sun-svg {
    position: absolute;
    left: 4pt;
    top: -2pt;
    width: 78pt;
    height: 68pt;
  }
  .rainbow-svg {
    position: absolute;
    right: 4pt;
    top: 2pt;
    width: 84pt;
    height: 62pt;
  }
  .bubble-title {
    font-family: 'Fredoka', 'Nunito', sans-serif;
    font-size: 32pt;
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

  /* Pill-headed Cards matching reference image */
  .card-wrap {
    position: relative;
    margin-top: 18pt;
    border-radius: 14pt;
    background: rgba(255,255,255,0.96);
    padding: 16pt 14pt 11pt 14pt;
  }
  .card-dashed-blue {
    border: 1.4pt dashed #60A5FA;
  }
  .card-pink {
    border: 1.4pt solid #F4A9C4;
  }
  .card-green {
    border: 1.4pt solid #A3D98C;
  }
  .card-orange {
    border: 1.4pt solid #FBBF6A;
  }
  .card-purple {
    border: 1.4pt solid #C4B5FD;
  }
  .card-notes {
    border: 1.4pt solid #FDE047;
    background: #FEFCE8;
  }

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
  .pill-center {
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .pill-left {
    left: 16pt;
  }
  .pill-blue { background: #1D7ED8; }
  .pill-pink { background: #E95D8E; }
  .pill-green { background: #58B348; }
  .pill-orange { background: #F59E0B; }
  .pill-purple { background: #7C5AC2; }
  .pill-yellow { background: #EAB308; color: #FFFFFF; }

  /* Dotted form rows */
  .frow {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 7pt;
  }
  .frow:last-child { margin-bottom: 0; }
  .frow td { vertical-align: bottom; padding: 2pt 4pt; }
  .lbl {
    font-size: 8.8pt;
    font-weight: 800;
    color: #1F2937;
    white-space: nowrap;
  }
  .dotted {
    border-bottom: 1pt dotted #9CA3AF;
    padding: 0 4pt 1.5pt 4pt;
    font-size: 9pt;
    font-weight: 800;
    color: #111827;
  }
  .radio-dot {
    display: inline-block;
    width: 9pt; height: 9pt;
    border-radius: 50%;
    border: 1.2pt solid #1D7ED8;
    vertical-align: middle;
    margin: 0 4pt 0 2pt;
    text-align: center;
    line-height: 7pt;
    font-size: 7pt;
  }
  .radio-dot.checked {
    background: #1D7ED8;
    color: #FFFFFF;
  }
  .chk-box {
    display: inline-block;
    width: 9pt; height: 9pt;
    border: 1.1pt solid #6B7280;
    border-radius: 2pt;
    vertical-align: middle;
    margin: 0 5pt 0 2pt;
    text-align: center;
    line-height: 8pt;
    font-size: 7pt;
    font-weight: 900;
    color: #1D7ED8;
  }

  /* Two-column layout */
  .two-col {
    width: 100%;
    border-collapse: collapse;
    margin-top: 2pt;
  }
  .two-col > tbody > tr > td {
    width: 49%;
    vertical-align: top;
  }
  .two-col > tbody > tr > td.spacer {
    width: 2%;
  }

  /* Breakdown Table inside Purple Card */
  .itable {
    width: 100%;
    border-collapse: collapse;
    margin-top: 2pt;
  }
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

  /* Notes lines & Seal */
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
    border: 1.8pt dashed ${isPaid ? '#10B981' : isOverdue ? '#EF4444' : '#F59E0B'};
    background: ${isPaid ? '#ECFDF5' : isOverdue ? '#FEF2F2' : '#FFFBEB'};
    color: ${isPaid ? '#047857' : isOverdue ? '#B91C1C' : '#B45309'};
    text-align: center;
    padding-top: 12pt;
  }
  .seal-t { font-size: 4.5pt; font-weight: 900; }
  .seal-m { font-size: 10.5pt; font-weight: 900; margin: 2pt 0; border-top: 1pt solid currentColor; border-bottom: 1pt solid currentColor; padding: 1pt 0; }
  .seal-b { font-size: 4.3pt; font-weight: 800; }

  /* Bottom Tagline matching reference image */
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
  .star-dec {
    position: absolute;
    font-size: 10pt;
  }
</style>
</head>
<body>
<div class="page">
  <!-- Tiny stars -->
  <span class="star-dec" style="left:110pt; top:74pt; color:#3B82F6;">★</span>
  <span class="star-dec" style="right:105pt; top:74pt; color:#F59E0B;">★</span>
  <span class="star-dec" style="right:10pt; top:250pt; color:#FACC15;">★</span>

  <!-- Top Header matching All About Me -->
  <div class="header">
    <!-- Smiling Sun SVG -->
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

    <!-- Rainbow SVG -->
    <svg class="rainbow-svg" viewBox="0 0 130 95" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 72 A47 47 0 0 1 112 72" fill="none" stroke="#EF4444" stroke-width="7"/>
      <path d="M25 72 A40 40 0 0 1 105 72" fill="none" stroke="#F59E0B" stroke-width="7"/>
      <path d="M32 72 A33 33 0 0 1 98 72" fill="none" stroke="#FDE047" stroke-width="7"/>
      <path d="M39 72 A26 26 0 0 1 91 72" fill="none" stroke="#22C55E" stroke-width="7"/>
      <path d="M46 72 A19 19 0 0 1 84 72" fill="none" stroke="#3B82F6" stroke-width="7"/>
      <path d="M8 77 Q10 66 20 67 Q25 58 34 64 Q42 64 43 77 Z" fill="#FFFFFF"/>
      <path d="M84 77 Q86 66 96 67 Q101 58 110 64 Q118 64 119 77 Z" fill="#FFFFFF"/>
    </svg>

    ${logoHtml}
    <div class="bubble-title">${bubbleBrand}</div>
    <div class="school-sub">Chithode Happykids · Child Fee &amp; Receipt Card</div>
    <div class="school-contact">+91 97877 51430 &nbsp;|&nbsp; chithodehappykids@gmail.com &nbsp;|&nbsp; Chithode, Erode</div>
  </div>

  <div class="content">
  <!-- Top Dashed Blue Card: Child & Receipt Information -->
  <div class="card-wrap card-dashed-blue">
    <div class="pill pill-blue pill-center">Child &amp; Receipt Information</div>
    <table class="frow">
      <tr>
        <td style="width:45%;"><span class="lbl">Child's Name :</span> <span class="dotted" style="display:inline-block; min-width:130pt;">${studentName}</span></td>
        <td style="width:28%;"><span class="lbl">Student ID :</span> <span class="dotted" style="display:inline-block; min-width:75pt;">${studentIdVal}</span></td>
        <td style="width:27%;"><span class="lbl">Receipt No :</span> <span class="dotted" style="display:inline-block; min-width:70pt; color:#1D7ED8;">${invoiceNo}</span></td>
      </tr>
    </table>
    <table class="frow">
      <tr>
        <td style="width:46%;"><span class="lbl">Program / Grade :</span> <span class="dotted" style="display:inline-block; min-width:130pt;">${gradeVal}</span></td>
        <td style="width:27%;"><span class="lbl">Paid Date :</span> <span class="dotted" style="display:inline-block; min-width:75pt;">${paidDate}</span></td>
        <td style="width:27%;"><span class="lbl">Status :</span>
          <span class="radio-dot ${isPaid ? 'checked' : ''}">${isPaid ? '✓' : ''}</span><span style="font-size:8.5pt; font-weight:800; color:#15803D;">Paid</span>
          <span class="radio-dot ${!isPaid ? 'checked' : ''}">${!isPaid ? '✓' : ''}</span><span style="font-size:8.5pt; font-weight:800; color:#B91C1C;">Due</span>
        </td>
      </tr>
    </table>
    <table class="frow">
      <tr>
        <td style="width:58%;"><span class="lbl">Payment Mode :</span>
          Cash <span class="chk-box">${payMode.toLowerCase() === 'cash' ? '✓' : ''}</span>
          UPI <span class="chk-box">${payMode.toLowerCase() === 'upi' ? '✓' : ''}</span>
          <span class="dotted" style="display:inline-block; min-width:70pt;">${payMode}</span>
        </td>
        <td style="width:42%;"><span class="lbl">Academic Year :</span> <span class="dotted" style="display:inline-block; min-width:105pt;">2026 – 2027</span></td>
      </tr>
    </table>
  </div>

  <!-- Two Side-by-Side Cards: Payer Info (Pink) & Campus Info (Green) -->
  <table class="two-col">
    <tr>
      <td>
        <div class="card-wrap card-pink">
          <div class="pill pill-pink pill-center">Parent / Payer Info ♥</div>
          <table class="frow"><tr><td><span class="lbl">Payer Name :</span> <span class="dotted" style="display:inline-block; min-width:130pt;">${payerName}</span></td></tr></table>
          <table class="frow"><tr><td><span class="lbl">Phone Number :</span> <span class="dotted" style="display:inline-block; min-width:120pt;">${contactPhone}</span></td></tr></table>
          <table class="frow"><tr><td><span class="lbl">Due Date :</span> <span class="dotted" style="display:inline-block; min-width:140pt;">${dueDate}</span></td></tr></table>
        </div>
      </td>
      <td class="spacer"></td>
      <td>
        <div class="card-wrap card-green">
          <div class="pill pill-green pill-center">School Campus ★</div>
          <table class="frow"><tr><td><span class="lbl">School :</span> <span class="dotted" style="display:inline-block; min-width:155pt;">Chithode Happykids</span></td></tr></table>
          <table class="frow"><tr><td><span class="lbl">Address :</span> <span class="dotted" style="display:inline-block; min-width:148pt;">37/2 Vinayaga Residency, Chithode</span></td></tr></table>
          <table class="frow"><tr><td><span class="lbl">Office Hours :</span> <span class="dotted" style="display:inline-block; min-width:125pt;">Mon–Sat · 8 AM – 5 PM</span></td></tr></table>
        </div>
      </td>
    </tr>
  </table>

  <!-- Fee Breakdown Card (Purple Pill Header) -->
  <div class="card-wrap card-purple">
    <div class="pill pill-purple pill-left">Fee Payment Breakdown</div>
    <table class="itable">
      <tr>
        <th style="width:48%;">Fee Particular</th>
        <th class="ctr" style="width:12%;">Qty</th>
        <th class="ctr" style="width:18%;">Mode</th>
        <th class="amt" style="width:22%;">Amount</th>
      </tr>
      <tr>
        <td>${feeType}</td>
        <td class="ctr">1</td>
        <td class="ctr">${payMode}</td>
        <td class="amt">Rs. ${amountStr}</td>
      </tr>
      <tr class="tot">
        <td colspan="3" style="text-align:right;">${isPaid ? 'TOTAL AMOUNT PAID' : isOverdue ? 'TOTAL OVERDUE AMOUNT' : 'TOTAL AMOUNT DUE'}</td>
        <td class="amt">Rs. ${amountStr}</td>
      </tr>
    </table>
  </div>

  <!-- Notes & Signatory Card (Yellow Pill Header matching bottom Notes box) -->
  <div class="card-wrap card-notes">
    <div class="pill pill-yellow pill-center">Notes &amp; Verification ✎</div>
    <table style="width:100%; border-collapse:collapse;">
      <tr>
        <td style="vertical-align:top; padding-right:12pt;">
          <div class="note-line">${notesText}</div>
          <div class="note-line" style="margin-top:6pt;">Authorised Signatory : Chithode Happykids Admin &nbsp;&nbsp;|&nbsp;&nbsp; Date : ${paidDate}</div>
        </td>
        <td style="width:68pt; text-align:right; vertical-align:middle;">
          <div class="seal">
            <div class="seal-t">CHITHODE HAPPYKIDS</div>
            <div class="seal-m">${dueLabel}</div>
            <div class="seal-b">${isPaid ? 'VERIFIED' : isOverdue ? 'PLEASE PAY' : 'PENDING'}</div>
          </div>
        </td>
      </tr>
    </table>
  </div>
  </div>

  <!-- Bottom Tagline matching reference image -->
  <div class="footer-tagline">
    <span style="color:#F472B6;">♥</span> Together we care, nurture, and help your child grow into a happy and confident little star <span style="color:#F472B6;">♥</span>
  </div>
</div>
</body>
</html>`;
}
