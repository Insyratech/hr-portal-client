'use client';

import { useState, type FormEvent } from 'react';
import { ActionConfirmDialog } from '@/components/dashboard/action-confirm-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Meta } from '@/components/layout/meta';
import { EmptyState } from '@/components/dashboard/empty-state';
import { DataTable } from '@/components/dashboard/data-table';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EditIconButton } from '@/components/ui/edit-icon-button';
import { IconButton } from '@/components/ui/icon-button';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import {
  useCreateShiftAssignmentMutation,
  useDeleteEmployeeWorkWeekMutation,
  useDeleteShiftAssignmentMutation,
  useGetAttendanceDayQuery,
  useGetEmployeeWorkWeekQuery,
  useGetShiftAssignmentsQuery,
  useGetShiftsQuery,
  useSaveEmployeeWorkWeekMutation,
} from '@/store/api/api';
import { formatShiftOption } from '@/features/attendance/shift-label';
import { formatAssignmentStatus, sortAssignmentsCurrentFirst } from '@/features/attendance/assignment-status';
import { WORK_WEEK_OPTIONS, workWeekLabel } from '@/features/attendance/work-week-label';
import type { ShiftAssignment, WorkWeek } from '@/types/api';
import { todayInIst } from '@/lib/ist-format';

export function EmployeeAttendancePanel({
  employeeId,
  canManage,
}: {
  employeeId: string;
  canManage: boolean;
}) {
  const toast = useToast();
  const { data: dayData } = useGetAttendanceDayQuery();
  const { data: assignmentsData } = useGetShiftAssignmentsQuery();
  const { data: shiftsData } = useGetShiftsQuery();
  const { data: weeksData } = useGetEmployeeWorkWeekQuery(employeeId);
  const [assignShift, { isLoading }] = useCreateShiftAssignmentMutation();
  const [deleteShift] = useDeleteShiftAssignmentMutation();
  const [saveWeek, { isLoading: savingWeek }] = useSaveEmployeeWorkWeekMutation();
  const [deleteWeek] = useDeleteEmployeeWorkWeekMutation();
  const [weekOpen, setWeekOpen] = useState(false);
  const [shiftOpen, setShiftOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<ShiftAssignment | null>(null);
  const [editingWeek, setEditingWeek] = useState<WorkWeek | null>(null);
  const [pendingDelete, setPendingDelete] = useState<
    { kind: 'shift'; row: ShiftAssignment } | { kind: 'week'; row: WorkWeek } | null
  >(null);

  const records = (dayData?.data.records ?? []).filter((item) => item.employeeId === employeeId);
  const assignments = sortAssignmentsCurrentFirst(
    (assignmentsData?.data ?? []).filter((item) => item.employeeId === employeeId),
  );
  const shifts = (shiftsData?.data ?? []).filter((item) => item.active);
  const weeks = sortAssignmentsCurrentFirst(weeksData?.data ?? []);
  const today = todayInIst();
  const currentShift = assignments.find((row) => !row.effectiveTo) ?? assignments[0];
  const currentWeek = weeks.find((row) => !row.effectiveTo) ?? weeks[0];
  const shiftDraft = editingShift ?? currentShift;
  const weekDraft = editingWeek ?? currentWeek;

  function openNewShift() {
    setEditingShift(null);
    setShiftOpen(true);
  }

  function openEditShift(row: ShiftAssignment) {
    setEditingShift(row);
    setShiftOpen(true);
  }

  function openNewWeek() {
    setEditingWeek(null);
    setWeekOpen(true);
  }

  function openEditWeek(row: WorkWeek) {
    setEditingWeek(row);
    setWeekOpen(true);
  }

  async function onAssign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await assignShift({
        employeeId,
        shiftId: String(form.get('shiftId') ?? ''),
        effectiveFrom: String(form.get('effectiveFrom') ?? '') || undefined,
      }).unwrap();
      toast.success(editingShift ? 'Shift updated.' : 'Shift saved.');
      setShiftOpen(false);
      setEditingShift(null);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save shift.'));
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      if (pendingDelete.kind === 'shift') {
        const row = pendingDelete.row;
        await deleteShift(row.id).unwrap();
        toast.success('Shift assignment removed.');
        if (editingShift?.id === row.id) {
          setShiftOpen(false);
          setEditingShift(null);
        }
      } else {
        const row = pendingDelete.row;
        await deleteWeek({ employeeId, weekId: row.id }).unwrap();
        toast.success('Working week removed.');
        if (editingWeek?.id === row.id) {
          setWeekOpen(false);
          setEditingWeek(null);
        }
      }
      setPendingDelete(null);
    } catch (cause) {
      toast.error(
        apiErrorMessage(
          cause,
          pendingDelete.kind === 'shift' ? 'Unable to remove shift.' : 'Unable to remove working week.',
        ),
      );
    }
  }

  async function onSaveWeek(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await saveWeek({
        id: employeeId,
        body: {
          pattern: String(form.get('pattern') ?? '') as WorkWeek['pattern'],
          effectiveFrom: String(form.get('weekFrom') ?? ''),
        },
      }).unwrap();
      toast.success(editingWeek ? 'Working week updated.' : 'Working week saved.');
      setWeekOpen(false);
      setEditingWeek(null);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save working week.'));
    }
  }

  return (
    <div className="space-y-10">
      {canManage ? (
        <>
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Meta className="mb-0">Working week</Meta>
              <Button type="button" size="sm" variant="outline" onClick={openNewWeek}>
                {weeks.length ? 'Update working week' : 'Set working week'}
              </Button>
            </div>
            <p className="text-sm text-muted">
              Only one working week is Current at a time. When you save an update with a new effective date, that
              row becomes Current and the previous Current ends the day before. Use the row actions to edit or
              remove a mistaken entry. Company holidays still apply.
            </p>
            <DataTable
              columns={[
                { id: 'week', header: 'Week-offs', cell: (row) => workWeekLabel(row.pattern) },
                { id: 'from', header: 'Effective from', cell: (row) => row.effectiveFrom },
                { id: 'to', header: 'Status', cell: (row) => formatAssignmentStatus(row.effectiveTo) },
                {
                  id: 'actions',
                  header: 'Actions',
                  cell: (row) => (
                    <div className="flex gap-2">
                      <EditIconButton
                        label={`Edit working week from ${row.effectiveFrom}`}
                        onClick={() => openEditWeek(row)}
                      />
                      <IconButton
                        label={`Remove working week from ${row.effectiveFrom}`}
                        icon="trash"
                        onClick={() => setPendingDelete({ kind: 'week', row })}
                      />
                    </div>
                  ),
                },
              ]}
              rows={weeks}
              emptyTitle="Using company working days"
              emptyDescription="Use Set working week so leave and attendance follow this person, not only the company calendar."
            />
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Meta className="mb-0">Shift</Meta>
              <Button type="button" size="sm" variant="outline" onClick={openNewShift}>
                {assignments.length ? 'Update shift' : 'Assign shift'}
              </Button>
            </div>
            <p className="text-sm text-muted">
              Only one shift is current at a time. Saving a change closes the previous shift the day before the
              effective date. Use the row actions to edit or remove a mistaken assignment. Older rows stay in
              history as closed.
            </p>
            <DataTable
              columns={[
                { id: 'shift', header: 'Shift', cell: (row) => row.shiftName ?? '—' },
                { id: 'from', header: 'Effective from', cell: (row) => row.effectiveFrom },
                { id: 'to', header: 'Status', cell: (row) => formatAssignmentStatus(row.effectiveTo) },
                {
                  id: 'actions',
                  header: 'Actions',
                  cell: (row) => (
                    <div className="flex gap-2">
                      <EditIconButton
                        label={`Edit ${row.shiftName ?? 'shift'} from ${row.effectiveFrom}`}
                        onClick={() => openEditShift(row)}
                      />
                      <IconButton
                        label={`Remove ${row.shiftName ?? 'shift'} from ${row.effectiveFrom}`}
                        icon="trash"
                        onClick={() => setPendingDelete({ kind: 'shift', row })}
                      />
                    </div>
                  ),
                },
              ]}
              rows={assignments}
              emptyTitle="No shift assigned"
              emptyDescription="Use Assign shift so Excel attendance rules apply for this employee."
            />
          </section>

          <Dialog
            open={weekOpen}
            onOpenChange={(open) => {
              setWeekOpen(open);
              if (!open) setEditingWeek(null);
            }}
          >
            <DialogContent>
              <DialogTitle>
                {editingWeek ? 'Edit working week' : weeks.length ? 'Update working week' : 'Set working week'}
              </DialogTitle>
              <DialogDescription>
                {editingWeek
                  ? 'Saving with the same effective date updates that row. A new date becomes Current and closes the previous Current.'
                  : 'The week you save becomes Current. Any previous Current closes the day before this effective date.'}
              </DialogDescription>
              <form
                key={`week-${weekDraft?.id ?? 'new'}-${weekOpen}-${editingWeek?.id ?? 'create'}`}
                onSubmit={onSaveWeek}
                className="mt-4 space-y-4"
              >
                <div>
                  <Label htmlFor="pattern">Week-offs</Label>
                  <select
                    id="pattern"
                    name="pattern"
                    className="h-10 w-full border border-border bg-background px-3 text-sm"
                    required
                    defaultValue={weekDraft?.pattern ?? 'SUNDAY_OFF'}
                  >
                    {WORK_WEEK_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="weekFrom">Effective from</Label>
                  <Input
                    id="weekFrom"
                    name="weekFrom"
                    type="date"
                    required
                    defaultValue={editingWeek?.effectiveFrom ?? today}
                  />
                  <p className="mt-1 text-xs text-muted">
                    Change this date when the new week should start. That row becomes Current.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={savingWeek}>
                    {savingWeek ? 'Saving…' : 'Save working week'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={savingWeek}
                    onClick={() => {
                      setWeekOpen(false);
                      setEditingWeek(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog
            open={shiftOpen}
            onOpenChange={(open) => {
              setShiftOpen(open);
              if (!open) setEditingShift(null);
            }}
          >
            <DialogContent>
              <DialogTitle>{editingShift ? 'Edit shift' : 'Save shift'}</DialogTitle>
              <DialogDescription>
                {editingShift
                  ? 'Saving with the same effective date updates that row. A new date becomes Current and closes the previous Current.'
                  : 'Pick the shift and the date it starts. The previous current shift will close automatically.'}
              </DialogDescription>
              <form
                key={`shift-${shiftDraft?.id ?? 'new'}-${shiftOpen}-${editingShift?.id ?? 'create'}`}
                onSubmit={onAssign}
                className="mt-4 space-y-4"
              >
                <div>
                  <Label htmlFor="shiftId">Shift</Label>
                  <select
                    id="shiftId"
                    name="shiftId"
                    className="h-10 w-full border border-border bg-background px-3 text-sm"
                    required
                    defaultValue={shiftDraft?.shiftId ?? ''}
                  >
                    <option value="" disabled>
                      Select shift
                    </option>
                    {shifts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {formatShiftOption(item)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="effectiveFrom">Effective from</Label>
                  <Input
                    id="effectiveFrom"
                    name="effectiveFrom"
                    type="date"
                    defaultValue={editingShift?.effectiveFrom ?? shiftDraft?.effectiveFrom ?? today}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={isLoading || shifts.length === 0}>
                    {isLoading ? 'Saving…' : 'Save shift'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isLoading}
                    onClick={() => {
                      setShiftOpen(false);
                      setEditingShift(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </>
      ) : null}

      <section>
        <Meta className="mb-3">Attendance today</Meta>
        {records.length === 0 ? (
          <EmptyState title="No attendance today" description="Published days appear after HR confirms a month." />
        ) : (
          <ul className="space-y-3 text-sm">
            {records.map((row) => (
              <li key={row.id} className="border border-border px-4 py-3">
                {row.attendanceDate} · {row.status}
                {row.shiftName ? ` · ${row.shiftName}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ActionConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'shift' ? 'Remove shift assignment?' : 'Remove working week?'}
        description={
          pendingDelete?.kind === 'shift'
            ? 'Remove this shift assignment for the employee?'
            : 'Remove this working-week entry? This cannot be undone.'
        }
        confirmLabel="OK, remove"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
