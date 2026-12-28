'use client';

import type { DataTableColumn } from '@/components/dashboard/data-table';
import { Label } from '@/components/ui/label';

const SELECT_CLASS =
  'h-10 w-full rounded border border-border bg-background px-3 text-sm disabled:opacity-50';

const DEPARTMENT_ORDER = ['M', 'QAQC', 'RD', 'PROD', 'TEST'];

export type QmsDepartmentOption = {
  id: string;
  code: string;
  name: string;
  parentCode?: string | null;
  parentName?: string | null;
};

export type QmsDepartmentSelection = {
  parentCode: string;
  departmentId: string;
};

export function qmsDepartmentGroups<T extends QmsDepartmentOption>(departments: T[]) {
  const groups = new Map<string, { code: string; name: string; departments: T[] }>();
  for (const department of departments) {
    const code = department.parentCode || department.code;
    const name = department.parentName || department.name;
    const group = groups.get(code);
    if (group) group.departments.push(department);
    else groups.set(code, { code, name, departments: [department] });
  }
  return [...groups.values()].sort((a, b) => {
    const left = DEPARTMENT_ORDER.indexOf(a.code);
    const right = DEPARTMENT_ORDER.indexOf(b.code);
    return (left < 0 ? DEPARTMENT_ORDER.length : left) - (right < 0 ? DEPARTMENT_ORDER.length : right);
  });
}

export function qmsHasSubdepartments(parentCode: string) {
  return parentCode === 'M' || parentCode === 'QAQC' || parentCode === 'TEST';
}

export function qmsDepartmentSelection(
  departments: QmsDepartmentOption[],
  departmentId: string,
  parentCode = '',
): QmsDepartmentSelection {
  const selected = departments.find((department) => department.id === departmentId);
  if (selected) {
    return { parentCode: selected.parentCode || selected.code, departmentId: selected.id };
  }
  return { parentCode, departmentId: '' };
}

export function qmsDepartmentLabel(department: QmsDepartmentOption): string {
  return department.parentName && department.parentName !== department.name
    ? `${department.parentName} / ${department.name}`
    : department.name;
}

export function QmsDepartmentSelect({
  id,
  departments,
  value,
  onChange,
  disabled = false,
  required = false,
}: {
  id: string;
  departments: QmsDepartmentOption[];
  value: QmsDepartmentSelection;
  onChange: (value: QmsDepartmentSelection) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const groups = qmsDepartmentGroups(departments);
  const group = groups.find((item) => item.code === value.parentCode);
  const hasSubdepartments = Boolean(group && qmsHasSubdepartments(group.code));

  return (
    <>
      <div className="min-w-0">
        <Label htmlFor={id}>Department</Label>
        <select
          id={id}
          className={SELECT_CLASS}
          value={value.parentCode}
          required={required}
          disabled={disabled}
          onChange={(event) => {
            const next = groups.find((item) => item.code === event.target.value);
            if (!next) {
              onChange({ parentCode: '', departmentId: '' });
            } else if (qmsHasSubdepartments(next.code)) {
              onChange({ parentCode: next.code, departmentId: '' });
            } else {
              onChange({ parentCode: next.code, departmentId: next.departments[0]?.id ?? '' });
            }
          }}
        >
          <option value="" disabled={required}>
            Select department
          </option>
          {groups.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      {hasSubdepartments && group ? (
        <div className="min-w-0">
          <Label htmlFor={`${id}-subdepartment`}>Subdepartment</Label>
          <select
            id={`${id}-subdepartment`}
            className={SELECT_CLASS}
            value={value.departmentId}
            required={required}
            disabled={disabled}
            onChange={(event) =>
              onChange({ parentCode: value.parentCode, departmentId: event.target.value })
            }
          >
            <option value="" disabled={required}>
              Select subdepartment
            </option>
            {group.departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </>
  );
}

export function qmsDepartmentColumns<T extends { departmentId: string }>(
  departments: QmsDepartmentOption[],
  fallback: (row: T) => string | null | undefined,
  selected?: QmsDepartmentOption | null,
): DataTableColumn<T>[] {
  const columns: DataTableColumn<T>[] = [
    {
      id: 'department',
      header: 'Department',
      cell: (row) => {
        const department = departments.find((item) => item.id === row.departmentId);
        return (
          <span className="block min-w-24">
            {department ? department.parentName || department.name : fallback(row) || '—'}
          </span>
        );
      },
    },
  ];
  if (!selected || qmsHasSubdepartments(selected.parentCode || selected.code)) {
    columns.push({
      id: 'subdepartment',
      header: 'Subdepartment',
      cell: (row) => {
        const department = departments.find((item) => item.id === row.departmentId);
        return (
          <span className="block min-w-24 max-w-48">
            {department && qmsHasSubdepartments(department.parentCode || department.code)
              ? department.name
              : '—'}
          </span>
        );
      },
    });
  }
  return columns;
}

export function QmsDepartmentPrompt({ selection }: { selection: QmsDepartmentSelection }) {
  return (
    <p className="mb-8 text-sm text-muted">
      {selection.parentCode
        ? 'Select a subdepartment to see its documents.'
        : 'Select a department to see its documents.'}
    </p>
  );
}

export function QmsDepartmentDetails({
  departmentId,
  departmentName,
  departments,
}: {
  departmentId: string;
  departmentName: string;
  departments: QmsDepartmentOption[];
}) {
  const department = departments.find((item) => item.id === departmentId);
  return (
    <>
      <div className="min-w-0">
        <dt className="text-muted">Department</dt>
        <dd className="mt-1 break-words font-medium">
          {department ? department.parentName || department.name : departmentName}
        </dd>
      </div>
      {department && qmsHasSubdepartments(department.parentCode || department.code) ? (
        <div className="min-w-0">
          <dt className="text-muted">Subdepartment</dt>
          <dd className="mt-1 break-words font-medium">{department.name}</dd>
        </div>
      ) : null}
    </>
  );
}
