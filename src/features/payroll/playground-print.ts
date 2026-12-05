import { jsPDF } from 'jspdf';
import type { PayslipPlaygroundPreview } from '@/types/api';
import { formatFinancialYearLong, formatInr } from '@/features/payroll/format';

/** Helvetica has no ₹ glyph — use plain en-IN amounts in the vector PDF. */
function formatInrPdf(value: number): string {
  return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function esc(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(value: number): string {
  return esc(formatInr(value));
}

type PdfLogo = {
  /** Always PNG so jsPDF does not mis-handle WEBP/JPEG aspect. */
  dataUrl: string;
  pixelW: number;
  pixelH: number;
};

async function resolveLogoForPdf(url: string | null): Promise<PdfLogo | null> {
  if (!url || typeof Image === 'undefined' || typeof document === 'undefined') return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('logo load failed'));
        el.src = objectUrl;
      });
      const pixelW = Math.max(1, img.naturalWidth || img.width);
      const pixelH = Math.max(1, img.naturalHeight || img.height);
      const canvas = document.createElement('canvas');
      canvas.width = pixelW;
      canvas.height = pixelH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.clearRect(0, 0, pixelW, pixelH);
      ctx.drawImage(img, 0, 0, pixelW, pixelH);
      return {
        dataUrl: canvas.toDataURL('image/png'),
        pixelW,
        pixelH,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

/**
 * Place logo in the header cell without stretching.
 * Prefer height (taller header) then clamp width — same idea as object-fit: contain.
 */
function placeLogoInHeaderCell(
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  pixelW: number,
  pixelH: number,
  insetMm = 2.5,
): { x: number; y: number; w: number; h: number } {
  const maxW = Math.max(1, boxW - insetMm * 2);
  // Leave vertical padding so the mark is not forced to the full cell height.
  const maxH = Math.max(1, Math.min(boxH - insetMm * 2, boxH * 0.72));
  const aspect = pixelW / pixelH;
  let h = maxH;
  let w = h * aspect;
  if (w > maxW) {
    w = maxW;
    h = w / aspect;
  }
  return {
    x: boxX + insetMm,
    y: boxY + (boxH - h) / 2,
    w,
    h,
  };
}

function styles(): string {
  return `
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #fff; color: #000;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif;
      -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .no-print { margin: 8px 12px; font-size: 12px; color: #444; }
    .sheet {
      width: 190mm;
      max-width: 100%;
      margin: 0 auto;
      padding: 2mm;
      border: 1px solid #000;
      background: #fff;
    }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    td, th {
      border: 1px solid #000;
      padding: 1px 4px;
      font-size: 8.5px;
      line-height: 1.15;
      vertical-align: middle;
      color: #000;
    }
    th { background: #f5f5f5; font-weight: 700; text-align: left; }
    th.center { text-align: center; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .label { font-weight: 700; }
    .logo { display: block; max-height: 8mm; max-width: 100%; object-fit: contain; object-position: left center; }
    .company { text-align: right; }
    .company-name { margin: 1px 0 0; font-size: 10px; font-weight: 700; }
    .addr { margin: 0; white-space: pre-line; font-size: 8px; color: #222; line-height: 1.2; }
    .note { margin: 1px 0 0; font-size: 7.5px; color: #555; line-height: 1.2; }
    .note-signature { margin: 4px 0 0; font-size: 7.5px; color: #000; font-weight: 600; line-height: 1.2; text-align: left; }
    .foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 2px; }
    @page { size: A4 portrait; margin: 8mm; }
    @media print {
      .no-print { display: none !important; }
      html, body { width: 100%; }
      .sheet { width: 100%; max-width: none; margin: 0; padding: 1.5mm; border: 1px solid #000; }
    }
  `;
}

function sheetHtml(preview: PayslipPlaygroundPreview): string {
  const logo = preview.company.logoUrl
    ? `<img class="logo" src="${esc(preview.company.logoUrl)}" alt="" />`
    : '<div style="height:10mm;display:flex;align-items:center;justify-content:center;color:#666">Logo</div>';
  const maxRows = Math.max(preview.earnings.length, preview.deductions.length);
  const payRows = Array.from({ length: maxRows })
    .map((_, i) => {
      const e = preview.earnings[i];
      const d = preview.deductions[i];
      return `<tr>
        <td>${esc(e?.label ?? '')}</td>
        <td class="num">${e ? money(e.amount) : ''}</td>
        <td class="num">${e ? money(e.ytd) : ''}</td>
        <td>${esc(d?.label ?? '')}</td>
        <td class="num">${d ? money(d.amount) : ''}</td>
        <td class="num">${d ? money(d.ytd) : ''}</td>
      </tr>`;
    })
    .join('');

  const leaveRows =
    preview.leave.length === 0
      ? `<tr><td colspan="5">No leave allocations for this calendar year.</td></tr>`
      : preview.leave
          .map(
            (row) => `<tr>
              <td>${esc(row.code ? `${row.code} · ${row.name}` : row.name)}</td>
              <td class="num">${row.opening}</td>
              <td class="num">${row.accrued}</td>
              <td class="num">${row.availed}</td>
              <td class="num">${row.closing}</td>
            </tr>`,
          )
          .join('');

  const tax = preview.tax;
  const taxRows = [
    ['Projected annual gross', tax.annualGrossSalary],
    ['Standard deduction', tax.standardDeduction],
    ['Other income', tax.otherIncome],
    ['Taxable income', tax.taxableIncome],
    ['Tax on total income', tax.taxOnTotalIncome],
    ['Rebate u/s 87A', tax.rebate87A],
    ['Surcharge', tax.surcharge],
    ['Health & education cess (4%)', tax.cess],
    ['Relief u/s 89', tax.relief89],
    ['Net annual tax', tax.netAnnualTax],
    ['Tax deducted till previous month', tax.taxDeductedTillPreviousMonth],
    ['Balance tax', tax.balanceTax],
    [`TDS this month (${preview.tdsSource})`, tax.tdsThisMonth],
    ['Tax remaining after this month', tax.taxRemainingAfterThisMonth],
  ]
    .map(([label, value]) => `<tr><td>${esc(String(label))}</td><td class="num">${money(Number(value))}</td></tr>`)
    .join('');

  return `
    <div class="sheet">
      <table>
        <tr>
          <td style="width:34%;vertical-align:middle">${logo}</td>
          <td class="company">
            <p class="addr">${esc(preview.company.address)}</p>
            <p class="company-name">${esc(preview.company.name)}</p>
          </td>
        </tr>
      </table>
      <table>
        <colgroup>
          <col style="width:33.33%" /><col style="width:33.33%" /><col style="width:33.34%" />
        </colgroup>
        <tr>
          <th class="center">${esc(preview.documentTitle ?? 'Salary slip · playground')}</th>
          <th class="center">Month - ${esc(preview.monthLabel)}</th>
          <th class="center">FY : ${esc(formatFinancialYearLong(preview.financialYear))}</th>
        </tr>
      </table>
      <table>
        <tr>
          <td><span class="label">Employee name:</span> ${esc(preview.employee.fullName)}</td>
          <td><span class="label">PAN:</span> ${esc(preview.payment.pan ?? '—')}</td>
        </tr>
        <tr>
          <td><span class="label">Employee ID:</span> ${esc(preview.employee.employeeCode)}</td>
          <td><span class="label">Account number:</span> ${esc(preview.payment.bankAccountNumber ?? '—')}</td>
        </tr>
        <tr>
          <td><span class="label">Designation:</span> ${esc(preview.employee.designationName ?? '—')}</td>
          <td><span class="label">Bank name:</span> ${esc(preview.payment.bankName ?? '—')}</td>
        </tr>
        <tr>
          <td><span class="label">Date of joining:</span> ${esc(preview.employee.joiningDate ?? '—')}</td>
          <td><span class="label">IFSC:</span> ${esc(preview.payment.ifsc ?? '—')}</td>
        </tr>
        <tr>
          <td><span class="label">Department:</span> ${esc(preview.employee.departmentName ?? '—')}</td>
          <td></td>
        </tr>
      </table>
      <table>
        <tr><th colspan="4">Attendance</th></tr>
        <tr>
          <td>Calendar days: ${preview.attendance.calendarDays}</td>
          <td>Working / paid days: ${preview.attendance.workingDays}</td>
          <td>Non-working: ${preview.attendance.nonWorkingDays}</td>
          <td>LOP: ${preview.attendance.lopDays}</td>
        </tr>
      </table>
      <table>
        <colgroup>
          <col style="width:18%" /><col style="width:15%" /><col style="width:15%" />
          <col style="width:22%" /><col style="width:15%" /><col style="width:15%" />
        </colgroup>
        <tr>
          <th class="center" colspan="3">Income</th>
          <th class="center" colspan="3">Deductions</th>
        </tr>
        <tr>
          <th>Particulars</th><th class="num">Amount (₹)</th><th class="num">YTD (₹)</th>
          <th>Particulars</th><th class="num">Amount (₹)</th><th class="num">YTD (₹)</th>
        </tr>
        ${payRows}
        <tr>
          <td><span class="label">Gross pay</span></td>
          <td class="num">${money(preview.gross)}</td>
          <td class="num">${money(preview.grossYtd)}</td>
          <td><span class="label">Net pay for the month</span></td>
          <td class="num" colspan="2"><strong>${money(preview.net)}</strong></td>
        </tr>
        <tr>
          <td colspan="6"><span class="label">Net pay in words:</span> ${esc(preview.netInWords)}</td>
        </tr>
      </table>
      <table>
        <colgroup>
          <col style="width:44%" /><col style="width:14%" /><col style="width:14%" />
          <col style="width:14%" /><col style="width:14%" />
        </colgroup>
        <tr><th colspan="5">Leave particulars</th></tr>
        <tr>
          <th>Type</th><th class="num">Opening</th><th class="num">Accrued</th>
          <th class="num">Availed</th><th class="num">Closing</th>
        </tr>
        ${leaveRows}
      </table>
      <table>
        <colgroup><col style="width:72%" /><col style="width:28%" /></colgroup>
        <tr><th colspan="2">Income tax · New regime · FY ${esc(preview.financialYear)}</th></tr>
        ${taxRows}
      </table>
      ${
        preview.ephemeral !== false
          ? '<div class="foot"><p class="note" style="margin:0;text-align:right">Ephemeral preview — not a published payslip.</p></div>'
          : ''
      }
      <p class="note-signature">* This is a computer generated statement and does not require signature.</p>
    </div>
  `;
}

/** Open a print window for the playground slip. Returns false if the popup was blocked. */
export function printPayslipPlayground(preview: PayslipPlaygroundPreview): boolean {
  const win = window.open('', '_blank', 'noopener,noreferrer,width=1100,height=800');
  if (!win) return false;
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>Payslip playground · ${esc(preview.monthLabel)}</title><style>${styles()}</style></head><body><p class="no-print">Use Print → Save as PDF if needed. Turn off Headers and footers.</p>${sheetHtml(preview)}<script>window.onload=function(){window.print();}</script></body></html>`);
  win.document.close();
  win.focus();
  return true;
}

function pdfFileName(preview: PayslipPlaygroundPreview): string {
  const name = preview.employee.fullName.replace(/[^\w\-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  const month = preview.monthLabel.replace(/[^\w\-]+/g, '_').replace(/_+/g, '_');
  const prefix = preview.ephemeral === false ? 'Salary_slip' : 'Payslip_playground';
  return `${prefix}_${name || preview.employee.employeeCode}_${month || preview.period}.pdf`;
}

/**
 * Portrait A4 vector PDF for new-regime slips (playground + published).
 * Layout tweaks here do not change the on-screen HTML document.
 */
export async function downloadPayslipPlaygroundPdf(preview: PayslipPlaygroundPreview): Promise<void> {
  const logo = await resolveLogoForPdf(preview.company.logoUrl);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const pad = 2.5;
  const x0 = margin + pad;
  const contentW = pageW - (margin + pad) * 2;
  let y = margin + pad;

  const ink = '#000000';
  const headFill: [number, number, number] = [250, 250, 250];
  const cellPadX = 2;

  pdf.setDrawColor(ink);
  pdf.setTextColor(ink);
  pdf.setLineWidth(0.2);

  function setFont(bold: boolean, size: number) {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
  }

  function ensureSpace(needed: number) {
    if (y + needed <= pageH - margin - pad) return;
    pdf.setDrawColor(ink);
    pdf.rect(margin, margin, pageW - margin * 2, pageH - margin * 2);
    pdf.addPage();
    y = margin + pad;
  }

  function drawRow(
    cells: { text: string; align?: 'left' | 'right' | 'center'; bold?: boolean; fill?: boolean; span?: number }[],
    widths: number[],
    rowH: number,
  ) {
    ensureSpace(rowH);
    let x = x0;
    let col = 0;
    for (const cell of cells) {
      const span = cell.span ?? 1;
      let w = 0;
      for (let i = 0; i < span; i += 1) w += widths[col + i] ?? 0;
      if (cell.fill) {
        pdf.setFillColor(...headFill);
        pdf.rect(x, y, w, rowH, 'FD');
      } else {
        pdf.rect(x, y, w, rowH);
      }
      setFont(Boolean(cell.bold), 7.5);
      let tx = x + cellPadX;
      const align = cell.align ?? 'left';
      if (align === 'right') tx = x + w - cellPadX;
      if (align === 'center') tx = x + w / 2;
      const lines = pdf.splitTextToSize(cell.text, Math.max(4, w - cellPadX * 2)) as string[];
      pdf.text(lines[0] ?? '', tx, y + rowH / 2 + 1, { align });
      x += w;
      col += span;
    }
    y += rowH;
  }

  const half = contentW / 2;
  // Particulars get more width; amount/YTD stay compact so the page does not look stretched.
  const payWidths = [
    contentW * 0.22,
    contentW * 0.13,
    contentW * 0.13,
    contentW * 0.26,
    contentW * 0.13,
    contentW * 0.13,
  ];
  const twoCol = [contentW * 0.62, contentW * 0.38];
  const infoCol = [half, half];
  const titleCol = [contentW / 3, contentW / 3, contentW / 3];
  const fourCol = [contentW / 4, contentW / 4, contentW / 4, contentW / 4];
  const fiveCol = [contentW * 0.4, contentW * 0.15, contentW * 0.15, contentW * 0.15, contentW * 0.15];
  const rh = 5;
  const rhHead = 5.4;

  // Tall header + height-first logo placement (InsYra / 30M Genomics and any other company logo).
  const logoColW = contentW * 0.32;
  const addrColW = contentW - logoColW;
  const headerH = 28;
  ensureSpace(headerH);
  pdf.rect(x0, y, logoColW, headerH);
  if (logo) {
    try {
      const fitted = placeLogoInHeaderCell(x0, y, logoColW, headerH, logo.pixelW, logo.pixelH, 3);
      pdf.addImage(logo.dataUrl, 'PNG', fitted.x, fitted.y, fitted.w, fitted.h, undefined, 'FAST');
    } catch {
      setFont(false, 8);
      pdf.text('Logo', x0 + 3, y + headerH / 2 + 1);
    }
  } else {
    setFont(false, 8);
    pdf.text('Logo', x0 + 3, y + headerH / 2 + 1);
  }
  pdf.rect(x0 + logoColW, y, addrColW, headerH);
  setFont(false, 7.5);
  const addrLines = pdf.splitTextToSize(preview.company.address || '', addrColW - cellPadX * 2) as string[];
  const addrBlockH = Math.min(addrLines.length, 4) * 3.4;
  let ay = y + Math.max(5, (headerH - addrBlockH - 6) / 2);
  for (const line of addrLines.slice(0, 4)) {
    pdf.text(line, x0 + contentW - cellPadX, ay, { align: 'right' });
    ay += 3.4;
  }
  setFont(true, 9);
  pdf.text(preview.company.name || '', x0 + contentW - cellPadX, y + headerH - 4.5, { align: 'right' });
  y += headerH;

  drawRow(
    [
      {
        text: preview.documentTitle ?? 'Salary slip · playground',
        align: 'center',
        bold: true,
        fill: true,
      },
      {
        text: `Month - ${preview.monthLabel}`,
        align: 'center',
        bold: true,
        fill: true,
      },
      {
        text: `FY : ${formatFinancialYearLong(preview.financialYear)}`,
        align: 'center',
        bold: true,
        fill: true,
      },
    ],
    titleCol,
    rhHead,
  );

  const info = (label: string, value: string) => `${label} ${value}`;
  drawRow(
    [
      { text: info('Employee name:', preview.employee.fullName) },
      { text: info('PAN:', preview.payment.pan ?? '—') },
    ],
    infoCol,
    rh,
  );
  drawRow(
    [
      { text: info('Employee ID:', preview.employee.employeeCode) },
      { text: info('Account number:', preview.payment.bankAccountNumber ?? '—') },
    ],
    infoCol,
    rh,
  );
  drawRow(
    [
      { text: info('Designation:', preview.employee.designationName ?? '—') },
      { text: info('Bank name:', preview.payment.bankName ?? '—') },
    ],
    infoCol,
    rh,
  );
  drawRow(
    [
      { text: info('Date of joining:', preview.employee.joiningDate ?? '—') },
      { text: info('IFSC:', preview.payment.ifsc ?? '—') },
    ],
    infoCol,
    rh,
  );
  drawRow([{ text: info('Department:', preview.employee.departmentName ?? '—'), span: 2 }], infoCol, rh);

  drawRow([{ text: 'Attendance', bold: true, fill: true, span: 4 }], fourCol, rhHead);
  drawRow(
    [
      { text: `Calendar days: ${preview.attendance.calendarDays}` },
      { text: `Working / paid days: ${preview.attendance.workingDays}` },
      { text: `Non-working: ${preview.attendance.nonWorkingDays}` },
      { text: `LOP: ${preview.attendance.lopDays}` },
    ],
    fourCol,
    rh,
  );

  drawRow(
    [
      { text: 'Income', align: 'center', bold: true, fill: true, span: 3 },
      { text: 'Deductions', align: 'center', bold: true, fill: true, span: 3 },
    ],
    payWidths,
    rhHead,
  );
  drawRow(
    [
      { text: 'Particulars', bold: true, fill: true },
      { text: 'Amount', align: 'right', bold: true, fill: true },
      { text: 'YTD', align: 'right', bold: true, fill: true },
      { text: 'Particulars', bold: true, fill: true },
      { text: 'Amount', align: 'right', bold: true, fill: true },
      { text: 'YTD', align: 'right', bold: true, fill: true },
    ],
    payWidths,
    rh,
  );

  const maxRows = Math.max(preview.earnings.length, preview.deductions.length);
  for (let i = 0; i < maxRows; i += 1) {
    const e = preview.earnings[i];
    const d = preview.deductions[i];
    drawRow(
      [
        { text: e?.label ?? '' },
        { text: e ? formatInrPdf(e.amount) : '', align: 'right' },
        { text: e ? formatInrPdf(e.ytd) : '', align: 'right' },
        { text: d?.label ?? '' },
        { text: d ? formatInrPdf(d.amount) : '', align: 'right' },
        { text: d ? formatInrPdf(d.ytd) : '', align: 'right' },
      ],
      payWidths,
      rh,
    );
  }

  drawRow(
    [
      { text: 'Gross pay', bold: true },
      { text: formatInrPdf(preview.gross), align: 'right', bold: true },
      { text: formatInrPdf(preview.grossYtd), align: 'right', bold: true },
      { text: 'Net pay for the month', bold: true },
      { text: formatInrPdf(preview.net), align: 'right', bold: true, span: 2 },
    ],
    payWidths,
    rhHead,
  );
  drawRow([{ text: `Net pay in words: ${preview.netInWords}`, span: 6 }], payWidths, rhHead);

  drawRow([{ text: 'Leave particulars', bold: true, fill: true, span: 5 }], fiveCol, rhHead);
  drawRow(
    [
      { text: 'Type', bold: true, fill: true },
      { text: 'Opening', align: 'right', bold: true, fill: true },
      { text: 'Accrued', align: 'right', bold: true, fill: true },
      { text: 'Availed', align: 'right', bold: true, fill: true },
      { text: 'Closing', align: 'right', bold: true, fill: true },
    ],
    fiveCol,
    rh,
  );
  if (preview.leave.length === 0) {
    drawRow([{ text: 'No leave allocations for this calendar year.', span: 5 }], fiveCol, rh);
  } else {
    for (const row of preview.leave) {
      drawRow(
        [
          { text: row.code ? `${row.code} · ${row.name}` : row.name },
          { text: String(row.opening), align: 'right' },
          { text: String(row.accrued), align: 'right' },
          { text: String(row.availed), align: 'right' },
          { text: String(row.closing), align: 'right' },
        ],
        fiveCol,
        rh,
      );
    }
  }

  const tax = preview.tax;
  const taxLines: [string, number][] = [
    ['Projected annual gross', tax.annualGrossSalary],
    ['Standard deduction', tax.standardDeduction],
    ['Other income', tax.otherIncome],
    ['Taxable income', tax.taxableIncome],
    ['Tax on total income', tax.taxOnTotalIncome],
    ['Rebate u/s 87A', tax.rebate87A],
    ['Surcharge', tax.surcharge],
    ['Health & education cess (4%)', tax.cess],
    ['Relief u/s 89', tax.relief89],
    ['Net annual tax', tax.netAnnualTax],
    ['Tax deducted till previous month', tax.taxDeductedTillPreviousMonth],
    ['Balance tax', tax.balanceTax],
    [`TDS this month (${preview.tdsSource})`, tax.tdsThisMonth],
    ['Tax remaining after this month', tax.taxRemainingAfterThisMonth],
  ];
  drawRow(
    [{ text: `Income tax · New regime · FY ${preview.financialYear}`, bold: true, fill: true, span: 2 }],
    twoCol,
    rhHead,
  );
  for (const [label, value] of taxLines) {
    drawRow(
      [
        { text: label, bold: label === 'Taxable income' || label === 'Net annual tax' },
        {
          text: formatInrPdf(value),
          align: 'right',
          bold: label === 'Taxable income' || label === 'Net annual tax',
        },
      ],
      twoCol,
      rh,
    );
  }

  ensureSpace(10);
  if (preview.ephemeral !== false) {
    setFont(false, 7);
    pdf.setTextColor('#555555');
    pdf.text('Ephemeral preview — not a published payslip.', x0 + contentW, y + 4, { align: 'right' });
    pdf.setTextColor(ink);
    y += 5;
  }
  setFont(true, 7);
  pdf.setTextColor(ink);
  pdf.text('* This is a computer generated statement and does not require signature.', x0, y + 3);

  // Outer border on every page
  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    pdf.setPage(p);
    pdf.setDrawColor(ink);
    pdf.setLineWidth(0.25);
    pdf.rect(margin, margin, pageW - margin * 2, pageH - margin * 2);
  }

  pdf.save(pdfFileName(preview));
}
