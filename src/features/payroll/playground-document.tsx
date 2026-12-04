'use client';

import type { PayslipPlaygroundPreview } from '@/types/api';
import {
  formatFinancialYearLong,
  formatInr,
  formatPayrollDays,
  sanitizePayrollDaysInLabel,
} from '@/features/payroll/format';

/** Compact A4-oriented slip: tight cells, fixed column ratios, no stretched gaps. */
const cell = 'border border-black';
const head = 'border border-black bg-neutral-50';
const td = `${cell} px-1.5 py-px text-[10px] leading-tight text-black`;
const th = `${head} px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-black`;

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <td className={`${td} align-top`}>
      <span className="font-semibold">{label}</span> {value}
    </td>
  );
}

function MoneyCell({ value, className = '' }: { value: number; className?: string }) {
  return (
    <td className={`${td} text-right tabular-nums ${className}`}>{formatInr(value)}</td>
  );
}

/** Excel-style new-regime playground slip. Ephemeral — not a published salary slip. */
export function PayslipPlaygroundDocument({ preview }: { preview: PayslipPlaygroundPreview }) {
  const tax = preview.tax;
  const maxRows = Math.max(preview.earnings.length, preview.deductions.length);

  return (
    <article
      id="payslip-playground-print-root"
      className={`mx-auto w-full max-w-[210mm] ${cell} bg-white p-1.5 text-black shadow-none print:max-w-none`}
    >
      <table className="w-full table-fixed border-collapse">
        <tbody>
          <tr>
            <td className={`w-[32%] ${cell} px-1.5 py-1 align-middle`}>
              {preview.company.logoUrl ? (
                <img
                  src={preview.company.logoUrl}
                  alt=""
                  className="max-h-9 max-w-full object-contain object-left"
                />
              ) : (
                <div className="flex h-8 items-center justify-center text-[10px] text-neutral-500">Logo</div>
              )}
            </td>
            <td className={`${cell} px-2 py-1 align-middle text-right`}>
              <p className="whitespace-pre-line text-[9px] leading-snug text-neutral-800">
                {preview.company.address}
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-black">{preview.company.name}</p>
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-1/3" />
          <col className="w-1/3" />
          <col className="w-1/3" />
        </colgroup>
        <tbody>
          <tr>
            <td className={`${th} text-center text-[10px] font-bold uppercase tracking-wide`}>
              {preview.documentTitle ?? 'Salary slip · playground'}
            </td>
            <td className={`${th} text-center text-[10px] font-semibold`}>
              Month - {preview.monthLabel}
            </td>
            <td className={`${th} text-center text-[10px] font-semibold`}>
              FY : {formatFinancialYearLong(preview.financialYear)}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-1/2" />
          <col className="w-1/2" />
        </colgroup>
        <tbody>
          <tr>
            <InfoCell label="Employee name:" value={preview.employee.fullName} />
            <InfoCell label="PAN:" value={preview.payment.pan ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Employee ID:" value={preview.employee.employeeCode} />
            <InfoCell label="Account number:" value={preview.payment.bankAccountNumber ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Designation:" value={preview.employee.designationName ?? '—'} />
            <InfoCell label="Bank name:" value={preview.payment.bankName ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Date of joining:" value={preview.employee.joiningDate ?? '—'} />
            <InfoCell label="IFSC:" value={preview.payment.ifsc ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Department:" value={preview.employee.departmentName ?? '—'} />
            <td className={td} />
          </tr>
        </tbody>
      </table>

      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            <th colSpan={4} className={`${th} text-left font-bold uppercase tracking-wide`}>
              Attendance
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={td}>Calendar days: {preview.attendance.calendarDays}</td>
            <td className={td}>Working / paid days: {preview.attendance.workingDays}</td>
            <td className={td}>Non-working: {formatPayrollDays(preview.attendance.nonWorkingDays)}</td>
            <td className={td}>LOP: {formatPayrollDays(preview.attendance.lopDays)}</td>
          </tr>
        </tbody>
      </table>

      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-[18%]" />
          <col className="w-[15%]" />
          <col className="w-[15%]" />
          <col className="w-[22%]" />
          <col className="w-[15%]" />
          <col className="w-[15%]" />
        </colgroup>
        <thead>
          <tr>
            <th className={`${th} text-center font-bold`} colSpan={3}>
              Income
            </th>
            <th className={`${th} text-center font-bold`} colSpan={3}>
              Deductions
            </th>
          </tr>
          <tr>
            <th className={`${th} text-left`}>Particulars</th>
            <th className={`${th} text-right`}>Amount (₹)</th>
            <th className={`${th} text-right`}>YTD (₹)</th>
            <th className={`${th} text-left`}>Particulars</th>
            <th className={`${th} text-right`}>Amount (₹)</th>
            <th className={`${th} text-right`}>YTD (₹)</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: maxRows }).map((_, i) => {
            const earn = preview.earnings[i];
            const ded = preview.deductions[i];
            return (
              <tr key={i}>
                <td className={td}>
                  {earn ? sanitizePayrollDaysInLabel(earn.label) : ''}
                </td>
                {earn ? <MoneyCell value={earn.amount} /> : <td className={td} />}
                {earn ? <MoneyCell value={earn.ytd} /> : <td className={td} />}
                <td className={td}>
                  {ded ? sanitizePayrollDaysInLabel(ded.label) : ''}
                </td>
                {ded ? <MoneyCell value={ded.amount} /> : <td className={td} />}
                {ded ? <MoneyCell value={ded.ytd} /> : <td className={td} />}
              </tr>
            );
          })}
          <tr>
            <td className={`${td} font-semibold`}>Gross pay</td>
            <MoneyCell value={preview.gross} className="font-semibold" />
            <MoneyCell value={preview.grossYtd} className="font-semibold" />
            <td className={`${td} font-bold`}>Net pay for the month</td>
            <td className={`${td} text-right text-[11px] font-bold tabular-nums`} colSpan={2}>
              {formatInr(preview.net)}
            </td>
          </tr>
          <tr>
            <td className={td} colSpan={6}>
              <span className="font-semibold">Net pay in words:</span> {preview.netInWords}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-[44%]" />
          <col className="w-[14%]" />
          <col className="w-[14%]" />
          <col className="w-[14%]" />
          <col className="w-[14%]" />
        </colgroup>
        <thead>
          <tr>
            <th colSpan={5} className={`${th} text-left font-bold uppercase tracking-wide`}>
              Leave particulars
            </th>
          </tr>
          <tr>
            <th className={`${th} text-left`}>Type</th>
            <th className={`${th} text-right`}>Opening</th>
            <th className={`${th} text-right`}>Accrued</th>
            <th className={`${th} text-right`}>Availed</th>
            <th className={`${th} text-right`}>Closing</th>
          </tr>
        </thead>
        <tbody>
          {preview.leave.length === 0 ? (
            <tr>
              <td className={`${td} text-neutral-600`} colSpan={5}>
                No leave allocations for this calendar year.
              </td>
            </tr>
          ) : (
            preview.leave.map((row) => (
              <tr key={`${row.code}-${row.name}`}>
                <td className={td}>{row.code ? `${row.code} · ${row.name}` : row.name}</td>
                <td className={`${td} text-right tabular-nums`}>{row.opening}</td>
                <td className={`${td} text-right tabular-nums`}>{row.accrued}</td>
                <td className={`${td} text-right tabular-nums`}>{row.availed}</td>
                <td className={`${td} text-right tabular-nums`}>{row.closing}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-[72%]" />
          <col className="w-[28%]" />
        </colgroup>
        <thead>
          <tr>
            <th colSpan={2} className={`${th} text-left font-bold uppercase tracking-wide`}>
              Income tax · New regime · FY {preview.financialYear}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={td}>Projected annual gross</td>
            <MoneyCell value={tax.annualGrossSalary} />
          </tr>
          <tr>
            <td className={td}>Standard deduction</td>
            <MoneyCell value={tax.standardDeduction} />
          </tr>
          <tr>
            <td className={td}>Other income</td>
            <MoneyCell value={tax.otherIncome} />
          </tr>
          <tr>
            <td className={`${td} font-semibold`}>Taxable income</td>
            <MoneyCell value={tax.taxableIncome} className="font-semibold" />
          </tr>
          <tr>
            <td className={td}>Tax on total income</td>
            <MoneyCell value={tax.taxOnTotalIncome} />
          </tr>
          <tr>
            <td className={td}>Rebate u/s 87A</td>
            <MoneyCell value={tax.rebate87A} />
          </tr>
          <tr>
            <td className={td}>
              Surcharge{tax.surchargeRate > 0 ? ` (${Math.round(tax.surchargeRate * 100)}%)` : ''}
            </td>
            <MoneyCell value={tax.surcharge} />
          </tr>
          <tr>
            <td className={td}>Health & education cess (4%)</td>
            <MoneyCell value={tax.cess} />
          </tr>
          <tr>
            <td className={td}>Relief u/s 89</td>
            <MoneyCell value={tax.relief89} />
          </tr>
          <tr>
            <td className={`${td} font-semibold`}>Net annual tax</td>
            <MoneyCell value={tax.netAnnualTax} className="font-semibold" />
          </tr>
          <tr>
            <td className={td}>Tax deducted till previous month</td>
            <MoneyCell value={tax.taxDeductedTillPreviousMonth} />
          </tr>
          <tr>
            <td className={td}>Balance tax</td>
            <MoneyCell value={tax.balanceTax} />
          </tr>
          <tr>
            <td className={td}>
              Months left (incl. this) · TDS this month ({preview.tdsSource})
            </td>
            <MoneyCell value={tax.tdsThisMonth} />
          </tr>
          <tr>
            <td className={td}>Tax remaining after this month</td>
            <MoneyCell value={tax.taxRemainingAfterThisMonth} />
          </tr>
        </tbody>
      </table>

      {preview.ephemeral !== false ? (
        <p className="mt-0.5 text-right text-[8px] leading-tight text-neutral-600">
          Ephemeral preview — not a published payslip.
        </p>
      ) : null}
      <p className="mt-1 text-[8px] font-semibold leading-tight text-black">
        * This is a computer generated statement and does not require signature.
      </p>
    </article>
  );
}
