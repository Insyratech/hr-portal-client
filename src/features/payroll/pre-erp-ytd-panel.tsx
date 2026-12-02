'use client';

import { DataTable } from '@/components/dashboard/data-table';
import { Meta } from '@/components/layout/meta';
import { formatInr } from '@/features/payroll/format';
import { useGetPayrollPreErpMonthsQuery } from '@/store/api/api';

const FY = '2026-27';

export function PreErpYtdPanel() {
  const { data, isLoading } = useGetPayrollPreErpMonthsQuery({ financialYear: FY });
  const rows = [...(data?.data ?? [])].sort((a, b) =>
    a.employeeCode === b.employeeCode
      ? a.period.localeCompare(b.period)
      : a.employeeCode.localeCompare(b.employeeCode),
  );

  return (
    <section className="mb-10">
      <Meta className="mb-3">Pre-ERP YTD history ({FY})</Meta>
      <p className="mb-4 text-sm text-muted">
        Apr–Aug components stored for GM review and Nov+ new-regime YTD. Published Sep/Oct slips stay
        unchanged; November calculate merges this history with ERP months through the slip month.
      </p>
      <DataTable
        columns={[
          {
            id: 'emp',
            header: 'Employee',
            cell: (row) => (
              <span>
                {row.employeeName ?? '—'}{' '}
                <span className="text-muted">({row.employeeCode})</span>
              </span>
            ),
          },
          { id: 'period', header: 'Period', cell: (row) => row.period },
          {
            id: 'employer',
            header: 'Employer',
            cell: (row) => (row.employer === 'insyra' ? 'insYra' : '30M'),
          },
          {
            id: 'ytd',
            header: 'In YTD',
            cell: (row) => (row.includeInYtd ? 'Yes' : 'No'),
          },
          { id: 'gross', header: 'Gross', cell: (row) => formatInr(row.gross) },
          { id: 'basic', header: 'Basic', cell: (row) => formatInr(row.basic) },
          { id: 'other', header: 'Other', cell: (row) => formatInr(row.other) },
          { id: 'welfare', header: 'Welfare', cell: (row) => formatInr(row.employeeWelfare) },
          { id: 'lop', header: 'LOP ₹', cell: (row) => formatInr(row.lopAmount) },
          {
            id: 'note',
            header: 'Source',
            cell: (row) => (
              <span className="line-clamp-2 max-w-[14rem] text-xs text-muted" title={row.sourceNote ?? ''}>
                {row.sourceNote ?? '—'}
              </span>
            ),
          },
        ]}
        rows={rows}
        loading={isLoading}
        emptyTitle="No pre-ERP months loaded"
        emptyDescription="Run the one-off SQL seed (2026-12-02-payroll-pre-erp-months.sql) after migration 106."
      />
    </section>
  );
}
