'use client';

import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { EditIconButton } from '@/components/ui/edit-icon-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useDeleteQmsAssignmentMutation,
  useGetQmsAssignmentsQuery,
  useGetQmsDepartmentsQuery,
  useGetQmsEmployeeOptionsQuery,
  useGrantQmsAssignmentsMutation,
  useUpdateQmsAssignmentMutation,
} from '@/store/api/api';
import {
  qmsDepartmentGroups,
  qmsDepartmentLabel,
  qmsHasUnits,
  type QmsDepartmentOption,
} from '@/features/qms/qms-department-select';
import type { QmsAssignment } from '@/types/api';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function accessLabel(row: QmsAssignment, departments: QmsDepartmentOption[]): string {
  if (row.accessLevel === 'HIGH_AUTHORITY') return 'High-authority (all departments)';
  const department = departments.find((item) => item.id === row.departmentId);
  const name = department ? qmsDepartmentLabel(department) : row.departmentName;
  return name ? `Incharge · ${name}` : 'Department incharge';
}

type EmployeeAccessRow = {
  id: string;
  employeeName: string;
  employeeCode: string;
  assignments: QmsAssignment[];
};

function groupAssignments(rows: QmsAssignment[]): EmployeeAccessRow[] {
  const groups = new Map<string, EmployeeAccessRow>();
  for (const row of rows) {
    const current = groups.get(row.employeeId);
    if (current) current.assignments.push(row);
    else {
      groups.set(row.employeeId, {
        id: row.employeeId,
        employeeName: row.employeeName,
        employeeCode: row.employeeCode,
        assignments: [row],
      });
    }
  }
  return [...groups.values()].sort((left, right) => left.employeeName.localeCompare(right.employeeName));
}

export function QmsAccessPage() {
  const toast = useToast();
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.QMS_ASSIGNMENTS_MANAGE);

  const { data, isLoading, isError } = useGetQmsAssignmentsQuery(undefined, { skip: !canManage });
  const { data: departmentsData } = useGetQmsDepartmentsQuery(undefined, { skip: !canManage });
  const { data: employeesData } = useGetQmsEmployeeOptionsQuery(undefined, { skip: !canManage });
  const [grant, { isLoading: granting }] = useGrantQmsAssignmentsMutation();
  const [update, { isLoading: updating }] = useUpdateQmsAssignmentMutation();
  const [remove, { isLoading: removing }] = useDeleteQmsAssignmentMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<QmsAssignment | null>(null);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [highAuthority, setHighAuthority] = useState(false);

  const departments = departmentsData?.data ?? [];
  const rows = useMemo(() => groupAssignments(data?.data ?? []), [data?.data]);

  const availableEmployees = useMemo(() => employeesData?.data ?? [], [employeesData?.data]);

  function resetCreateForm() {
    setSelectedDepartments([]);
    setHighAuthority(false);
  }

  function toggleDepartment(id: string) {
    setSelectedDepartments((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const employeeId = String(form.get('employeeId') ?? '');
    if (!employeeId) {
      toast.error('Select an employee.');
      return;
    }
    if (!highAuthority && selectedDepartments.length === 0) {
      toast.error('Grant high-authority and/or at least one department.');
      return;
    }
    try {
      await grant({
        employeeId,
        highAuthority,
        departmentIds: selectedDepartments,
        notes: String(form.get('notes') ?? '').trim(),
      }).unwrap();
      setCreateOpen(false);
      resetCreateForm();
      toast.success('QMS access granted.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to grant QMS access.'));
    }
  }

  async function onEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    try {
      await update({
        id: editing.id,
        body: {
          notes: String(form.get('notes') ?? '').trim(),
          isActive: form.get('isActive') === 'on',
        },
      }).unwrap();
      setEditing(null);
      toast.success('Assignment updated.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to update assignment.'));
    }
  }

  async function onDelete(id: string) {
    try {
      await remove(id).unwrap();
      toast.success('Assignment removed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to remove assignment.'));
    }
  }

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="QMS" title="Document access" />
        <p className="text-sm text-muted">You need QMS assignments manage permission.</p>
      </>
    );
  }

  return (
    <>
      <DelayedLoadingOverlay active={granting || updating || removing} />
      <PageHeader
        kicker="QMS"
        title="Document access"
        actions={
          <Button
            type="button"
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
          >
            Grant access
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Grant special QMS document access — not a managerial hat. Department incharges can work
        within assigned departments; high-authority users get full controlled-document CRUD across
        all departments through the portal.
      </p>
      {isError ? <p className="mb-4 text-sm">Unable to load QMS assignments.</p> : null}

      <DataTable
        columns={[
          {
            id: 'employee',
            header: 'Employee',
            cell: (row) => (
              <span>
                {row.employeeName}{' '}
                <span className="text-muted">({row.employeeCode})</span>
              </span>
            ),
          },
          {
            id: 'access',
            header: 'Access',
            cell: (row) => (
              <ul className="list-disc space-y-2 pl-4">
                {row.assignments.map((assignment) => (
                  <li key={assignment.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{accessLabel(assignment, departments)}</span>
                      <span className="text-xs text-muted">
                        {assignment.isActive ? 'Active' : 'Inactive'}
                        {assignment.notes ? ` · ${assignment.notes}` : ''}
                      </span>
                      <EditIconButton
                        label={`Edit ${accessLabel(assignment, departments)}`}
                        onClick={() => setEditing(assignment)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onDelete(assignment.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
        rows={rows}
        loading={isLoading}
        emptyTitle="No QMS access grants yet"
        emptyDescription="Pick employees for department incharge and/or high-authority access."
      />

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateForm();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogTitle>Grant QMS access</DialogTitle>
          <DialogDescription>
            Choose high-authority (all departments) and/or one or more department incharge grants.
          </DialogDescription>
          <form className="mt-4 space-y-4" onSubmit={onCreate}>
            <div>
              <Label htmlFor="employeeId">Employee</Label>
              <select id="employeeId" name="employeeId" className={SELECT_CLASS} required defaultValue="">
                <option value="" disabled>
                  Select employee
                </option>
                {availableEmployees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} ({employee.employeeCode})
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Access</legend>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={highAuthority}
                  onChange={(event) => setHighAuthority(event.target.checked)}
                />
                High-authority (CRUD all departments)
              </label>
              <div className="space-y-2 rounded border border-border p-3">
                <p className="text-sm font-medium">Department incharge</p>
                <div className="max-h-72 space-y-4 overflow-y-auto">
                  {qmsDepartmentGroups(departments).map((group) => (
                    <fieldset key={group.code} className="space-y-2">
                      {qmsHasUnits(group.code) ? (
                        <legend className="mb-2 text-sm font-medium">{group.name}</legend>
                      ) : null}
                      <div className={qmsHasUnits(group.code) ? 'space-y-2 pl-3' : 'space-y-2'}>
                        {group.departments.map((department) => (
                          <label key={department.id} className="flex items-start gap-2 text-sm">
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={selectedDepartments.includes(department.id)}
                              onChange={() => toggleDepartment(department.id)}
                            />
                            <span>
                              {department.name}
                              <span className="block text-xs text-muted">{department.gcsFolderPrefix}/</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              </div>
            </fieldset>
            <div>
              <Label htmlFor="notes">Notes</Label>
              <Input id="notes" name="notes" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={granting}>
                {granting ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogTitle>Edit assignment</DialogTitle>
          <DialogDescription>
            {editing ? (
              <>
                {editing.employeeName} ({editing.employeeCode}) — {accessLabel(editing, departments)}
              </>
            ) : null}
          </DialogDescription>
          {editing ? (
            <form className="mt-4 space-y-4" onSubmit={onEdit}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isActive" defaultChecked={editing.isActive} />
                Active
              </label>
              <div>
                <Label htmlFor="edit-notes">Notes</Label>
                <Input id="edit-notes" name="notes" defaultValue={editing.notes} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updating}>
                  {updating ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
