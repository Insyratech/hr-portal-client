'use client';

import type { SalarySlip } from '@/types/api';
import { amountInWordsInr } from '@/features/payroll/amount-in-words';
import {
  formatFinancialYearLong,
  formatInr,
  formatPayrollDays,
} from '@/features/payroll/format';
import {
  syncNewRegimeDeductionsFromSlip,
  syncNewRegimeEarningsFromSlip,
} from '@/features/payroll/salary-slip-new-regime-view';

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

/** Published new-regime portrait slip (promoted from playground layout). */
export function SalarySlipNewRegimeDocument({ slip }: { slip: SalarySlip }) {
  const snap = slip.regimeSnapshot;
  if (!snap) {
    return (
      <p className="rounded border border-border px-3 py-2 text-sm text-muted">
        This slip is marked new regime but has no tax snapshot. Recalculate payroll with the new
        format.
      </p>
    );
  }

  const tax = snap.tax;
  const earnings = syncNewRegimeEarningsFromSlip(slip, snap.earnings);
  const deductions = syncNewRegimeDeductionsFromSlip(slip, snap.deductions);
  const snapMonthGross = snap.earnings.reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
  const grossYtd = Math.round((Number(snap.grossYtd ?? 0) - snapMonthGross + slip.gross) * 100) / 100;
  const netInWords = amountInWordsInr(slip.net);
  const maxRows = Math.max(earnings.length, deductions.length);

  return (
    <article
      id="salary-slip-new-regime-print-root"
      className={`mx-auto w-full max-w-[210mm] ${cell} bg-white p-1.5 text-black shadow-none print:max-w-none`}
    >
      <table className="w-full table-fixed border-collapse">
        <tbody>
          <tr>
            <td className={`w-[32%] ${cell} px-1.5 py-1 align-middle`}>
              {slip.companyLogoUrl ? (
                <img
                  src={slip.companyLogoUrl}
                  alt=""
                  className="max-h-9 max-w-full object-contain object-left"
                />
              ) : (
                <div className="flex h-8 items-center justify-center text-[10px] text-neutral-500">
                  Logo
                </div>
              )}
            </td>
            <td className={`${cell} px-2 py-1 align-middle text-right`}>
              <p className="whitespace-pre-line text-[9px] leading-snug text-neutral-800">
                {slip.companyAddress}
              </p>
              <p className="mt-0.5 text-[11px] font-bold text-black">{slip.companyName}</p>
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
              Salary slip
            </td>
            <td className={`${th} text-center text-[10px] font-semibold`}>
              Month - {slip.monthLabel}
            </td>
            <td className={`${th} text-center text-[10px] font-semibold`}>
              FY : {formatFinancialYearLong(snap.financialYear)}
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
            <InfoCell label="Employee name:" value={slip.employeeName} />
            <InfoCell label="PAN:" value={slip.panMasked ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Employee ID:" value={slip.employeeCode} />
            <InfoCell label="Account number:" value={slip.bankAccountMasked ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Designation:" value={slip.designationName ?? '—'} />
            <InfoCell label="Bank name:" value={slip.bankNameMasked ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Date of joining:" value={slip.joiningDate ?? '—'} />
            <InfoCell label="IFSC:" value={slip.ifscMasked ?? '—'} />
          </tr>
          <tr>
            <InfoCell label="Department:" value={slip.departmentName ?? '—'} />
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
            <td className={td}>Calendar days: {snap.attendance.calendarDays}</td>
            <td className={td}>Working / paid days: {snap.attendance.workingDays}</td>
            <td className={td}>Non-working: {formatPayrollDays(snap.attendance.nonWorkingDays)}</td>
            <td className={td}>LOP: {formatPayrollDays(snap.attendance.lopDays)}</td>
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
            const earn = earnings[i];
            const ded = deductions[i];
            return (
              <tr key={i}>
                <td className={td}>{earn ? earn.label : ''}</td>
                {earn ? <MoneyCell value={earn.amount} /> : <td className={td} />}
                {earn ? <MoneyCell value={earn.ytd} /> : <td className={td} />}
                <td className={td}>{ded ? ded.label : ''}</td>
                {ded ? <MoneyCell value={ded.amount} /> : <td className={td} />}
                {ded ? <MoneyCell value={ded.ytd} /> : <td className={td} />}
              </tr>
            );
          })}
          <tr>
            <td className={`${td} font-semibold`}>Gross pay</td>
            <MoneyCell value={slip.gross} className="font-semibold" />
            <MoneyCell value={grossYtd} className="font-semibold" />
            <td className={`${td} font-bold`}>Net pay for the month</td>
            <td className={`${td} text-right text-[11px] font-bold tabular-nums`} colSpan={2}>
              {formatInr(slip.net)}
            </td>
          </tr>
          <tr>
            <td className={td} colSpan={6}>
              <span className="font-semibold">Net pay in words:</span> {netInWords}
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
          {snap.leave.length === 0 ? (
            <tr>
              <td className={`${td} text-neutral-600`} colSpan={5}>
                No leave allocations for this calendar year.
              </td>
            </tr>
          ) : (
            snap.leave.map((row) => (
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
              Income tax · New regime · FY {snap.financialYear}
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
              Months left (incl. this) · TDS this month ({snap.tdsSource})
            </td>
            <MoneyCell value={tax.tdsThisMonth} />
          </tr>
          <tr>
            <td className={td}>Tax remaining after this month</td>
            <MoneyCell value={tax.taxRemainingAfterThisMonth} />
          </tr>
        </tbody>
      </table>

      <p className="mt-1 text-[8px] font-semibold leading-tight text-black">
        * This is a computer generated statement and does not require signature.
      </p>
    </article>
  );
}
