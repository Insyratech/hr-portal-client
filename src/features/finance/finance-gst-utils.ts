import { monthInIst } from '@/lib/ist-format';

export function downloadCsv(filename: string, csv: string, contentType = 'text/csv; charset=utf-8') {
  const blob = new Blob([csv], { type: contentType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function defaultMonthRange(): { fromDate: string; toDate: string } {
  const [year, month] = monthInIst().split('-').map(Number);
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year!, month!, 0)).getUTCDate();
  return {
    fromDate: `${year}-${mm}-01`,
    toDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}
