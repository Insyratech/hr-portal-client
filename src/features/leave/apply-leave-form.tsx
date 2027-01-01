'use client';

import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusMessage, type StatusTone } from '@/components/ui/status-message';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import {
  isLeaveStartWithinBookingWindow,
  latestBookableLeaveStartDate,
  leaveBookingWindowHint,
  leaveTooFarInAdvanceMessage,
} from '@/lib/leave-booking-window';
import {
  countLeaveQuantity,
  maxConsecutiveDaysExceededMessage,
  patternOnDate,
} from '@/lib/leave-day-count';
import { HealthEmergencyRemark } from '@/features/leave/health-emergency-remark';
import { policyRulesForDate } from '@/features/leave/leave-rule-form';
import {
  assignmentOnDate,
  leaveNoticeHint,
  leaveNoticeMet,
  leaveNoticeTooLateMessage,
  noticeHoursValue,
  skipNoticeForHalfDaySickLeave,
  type LeaveNoticeShift,
} from '@/lib/leave-notice-window';
import {
  useApplyLeaveMutation,
  useGetHolidaysQuery,
  useGetLeaveBalancesQuery,
  useGetLeaveColleaguesQuery,
  useGetLeavePoliciesQuery,
  useGetLeaveProjectsQuery,
  useGetLeaveTypesQuery,
  useGetMeQuery,
  useGetMyScheduleQuery,
  useGetSettingsQuery,
  useUpdateLeaveMutation,
} from '@/store/api/api';
import type { LeaveApplication } from '@/types/api';

function dateValue(value: string): string {
  return value.slice(0, 10);
}

function maxIsoDate(a: string, b: string): string {
  return a >= b ? a : b;
}

export function ApplyLeaveForm({
  editing,
  onCancelEdit,
  onApplied,
  variant = 'page',
}: {
  editing?: LeaveApplication | null;
  onCancelEdit?: () => void;
  onApplied?: () => void;
  variant?: 'page' | 'dialog';
}) {
  const { data: types } = useGetLeaveTypesQuery();
  const { data: balances } = useGetLeaveBalancesQuery();
  const { data: policies } = useGetLeavePoliciesQuery();
  const { data: leaveProjects } = useGetLeaveProjectsQuery();
  const { data: me } = useGetMeQuery();
  const { data: scheduleData } = useGetMyScheduleQuery();
  const { data: settingsData } = useGetSettingsQuery();
  const { data: holidaysData } = useGetHolidaysQuery();
  const meEmployeeId = me?.data.employeeId;
  const [applyLeave, { isLoading: applying }] = useApplyLeaveMutation();
  const [updateLeave, { isLoading: saving }] = useUpdateLeaveMutation();
  const [leaveTypeId, setLeaveTypeId] = useState(editing?.leaveTypeId ?? '');
  const [duration, setDuration] = useState<'full' | 'half'>(editing?.duration ?? 'full');
  const [halfDaySlot, setHalfDaySlot] = useState<'first' | 'second'>(editing?.halfDaySlot ?? 'first');
  const [startDate, setStartDate] = useState(editing ? dateValue(editing.startDate) : '');
  const [endDate, setEndDate] = useState(editing ? dateValue(editing.endDate) : '');
  const [handoverEmployeeId, setHandoverEmployeeId] = useState(editing?.handoverEmployeeId ?? '');
  const [projectId, setProjectId] = useState(editing?.projectId ?? '');
  const [message, setMessage] = useState<{ tone: StatusTone; text: string } | null>(null);
  const toast = useToast();
  const isLoading = applying || saving;
  const latestBookableStart = latestBookableLeaveStartDate();
  const maxStartDate = editing ? maxIsoDate(latestBookableStart, dateValue(editing.startDate)) : latestBookableStart;
  const bookingHint = leaveBookingWindowHint();
  const rangeEnd = duration === 'half' ? startDate : endDate || startDate;
  const { data: colleagues } = useGetLeaveColleaguesQuery(startDate ? { startDate, endDate: rangeEnd } : undefined);

  useEffect(() => {
    if (!editing) return;
    setLeaveTypeId(editing.leaveTypeId);
    setDuration(editing.duration);
    setHalfDaySlot(editing.halfDaySlot === 'second' ? 'second' : 'first');
    setStartDate(dateValue(editing.startDate));
    setEndDate(dateValue(editing.endDate));
    setHandoverEmployeeId(editing.handoverEmployeeId ?? '');
    setProjectId(editing.projectId ?? '');
  }, [editing]);

  useEffect(() => {
    const selected = (colleagues?.data ?? []).find((item) => item.id === handoverEmployeeId);
    if (selected && !selected.available) {
      setHandoverEmployeeId('');
    }
  }, [colleagues, handoverEmployeeId]);

  const allocatedTypeIds = new Set((balances?.data ?? []).map((item) => item.leaveTypeId));
  const activeTypes = (types?.data ?? []).filter(
    (item) =>
      item.active &&
      (allocatedTypeIds.has(item.id) ||
        item.id === editing?.leaveTypeId ||
        item.code === 'COMP'),
  );

  useEffect(() => {
    if (!leaveTypeId && activeTypes[0]) {
      setLeaveTypeId(activeTypes[0].id);
    }
  }, [activeTypes, leaveTypeId]);

  const selectedType = activeTypes.find((item) => item.id === leaveTypeId) ?? activeTypes[0];
  const selectedPolicy = useMemo(
    () => (policies?.data ?? []).find((item) => item.leaveTypeId === selectedType?.id),
    [policies?.data, selectedType?.id],
  );
  const rules = policyRulesForDate(selectedPolicy, startDate || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const newPolicy = Boolean(startDate && startDate >= '2027-01-01');
  const noticeShift: LeaveNoticeShift | null = useMemo(() => {
    const history = scheduleData?.data.shift.history ?? [];
    const row = startDate
      ? assignmentOnDate(history, startDate)
      : scheduleData?.data.shift.current ?? null;
    if (!row) return null;
    return { name: row.shiftName, startTime: row.startTime, endTime: row.endTime, minimumDurationMinutes: row.minimumDurationMinutes, flexible: row.flexible };
  }, [scheduleData?.data.shift, startDate]);
  const skipHalfDaySlNotice = skipNoticeForHalfDaySickLeave({
    leaveTypeCode: selectedType?.code,
    duration,
  });
  const noticeHint = rules
    ? leaveNoticeHint({
        noticePeriod: rules.noticePeriod,
        startDate: startDate || undefined,
        shift: noticeShift,
        leaveTypeCode: selectedType?.code,
        duration,
      })
    : null;
  const startUnchangedForEdit = Boolean(editing && startDate && startDate === dateValue(editing.startDate));
  const noticeTooLate = Boolean(
    rules &&
      rules.noticePeriod.value > 0 &&
      startDate &&
      !startUnchangedForEdit &&
      !skipHalfDaySlNotice &&
      !leaveNoticeMet({
        startDate,
        noticeHours: noticeHoursValue(rules.noticePeriod),
        shift: noticeShift,
      }),
  );
  const noticeTooLateText =
    noticeTooLate && rules && startDate
      ? leaveNoticeTooLateMessage({
          noticePeriod: rules.noticePeriod,
          startDate,
          shift: noticeShift,
        })
      : null;
  const maxConsecutiveDays = rules?.maximumConsecutiveDays ?? null;
  const workingDays = settingsData?.data.workingDays ?? ['MON', 'TUE', 'WED', 'THU', 'FRI'];
  const holidayDates = useMemo(
    () =>
      (holidaysData?.data ?? [])
        .filter((row) => !row.optional)
        .map((row) => row.date.slice(0, 10)),
    [holidaysData?.data],
  );
  const workWeekHistory = scheduleData?.data.workWeek.history ?? [];
  const rangeEndForQuantity = duration === 'half' ? startDate : endDate || startDate;
  const estimatedQuantity =
    startDate && rangeEndForQuantity
      ? countLeaveQuantity({
          startDate,
          endDate: rangeEndForQuantity,
          duration,
          workingDays,
          holidayDates,
          weekPatternForDate: (isoDate) => patternOnDate(workWeekHistory, isoDate),
          sandwich: newPolicy && Boolean(rules?.sandwich),
        })
      : 0;
  const ruleLine = rules
    ? [
        rules.noticePeriod.value > 0
          ? `${rules.noticePeriod.value}${rules.noticePeriod.unit === 'hours' ? 'h' : 'd'} notice before shift start`
          : null,
        maxConsecutiveDays != null ? `Max ${maxConsecutiveDays} working day(s) per request` : null,
        (selectedType?.requiresHandover || rules.requiresHandover) && 'Handover required',
        (selectedType?.requiresPlApproval || rules.requiresPlApproval) && 'PL approval',
        (selectedType?.requiresHrApproval || rules.requiresHrApproval) && 'HR approval',
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Select a leave type';
  const maxDaysHint =
    selectedType?.code === 'CL' && maxConsecutiveDays != null
      ? `Casual Leave: at most ${maxConsecutiveDays} working day(s) in one request. For longer absences, use CL for up to ${maxConsecutiveDays} day(s) and another leave type (e.g. unpaid) for the rest.`
      : maxConsecutiveDays != null
        ? `At most ${maxConsecutiveDays} working day(s) in one request for this leave type.`
        : null;

  const needsHandover = Boolean(selectedType?.requiresHandover || rules?.requiresHandover);
  const needsAttachment = Boolean(
    selectedType?.requiresAttachment ||
      rules?.requiresAttachment ||
      (rules?.attachmentAfterDays != null && estimatedQuantity >= rules.attachmentAfterDays),
  );
  const needsPlApproval = Boolean(selectedType?.requiresPlApproval || rules?.requiresPlApproval);
  const needsHrApproval = Boolean(selectedType?.requiresHrApproval || rules?.requiresHrApproval);
  const projectOptions = leaveProjects?.data ?? [];
  const projectsLoaded = leaveProjects !== undefined;
  const needsProject = needsPlApproval && projectsLoaded && projectOptions.length > 0;

  useEffect(() => {
    if (!projectsLoaded) return;
    if (!needsProject) {
      setProjectId((current) => (current ? '' : current));
      return;
    }
    setProjectId((current) => {
      if (current && projectOptions.some((item) => item.id === current)) return current;
      if (projectOptions.length === 1) return projectOptions[0].id;
      return '';
    });
  }, [needsProject, projectsLoaded, leaveProjects?.data]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const start = String(form.get('startDate') ?? startDate);
    const end = duration === 'half' ? start : String(form.get('endDate') ?? (endDate || start));
    const body = {
      leaveTypeId: selectedType?.id ?? '',
      startDate: start,
      endDate: end,
      duration,
      halfDaySlot: duration === 'half' && (start >= '2027-01-01') ? halfDaySlot : undefined,
      reason: String(form.get('reason') ?? '') || undefined,
      handoverEmployeeId: needsHandover ? handoverEmployeeId || undefined : undefined,
      handover: needsHandover
        ? (colleagues?.data ?? []).find((item) => item.id === handoverEmployeeId)?.fullName
        : undefined,
      attachmentUrl: String(form.get('attachmentUrl') ?? '') || undefined,
      projectId: needsProject ? projectId || undefined : undefined,
    };
    if (!selectedType?.id) {
      toast.warning('Select a leave type first.');
      return;
    }
    const startUnchanged = Boolean(editing && start === dateValue(editing.startDate));
    if (!startUnchanged && !isLeaveStartWithinBookingWindow(start)) {
      const text = leaveTooFarInAdvanceMessage();
      toast.warning(text);
      setMessage({ tone: 'warning', text });
      return;
    }
    if (
      !startUnchanged &&
      rules &&
      rules.noticePeriod.value > 0 &&
      !skipNoticeForHalfDaySickLeave({ leaveTypeCode: selectedType?.code, duration }) &&
      !leaveNoticeMet({
        startDate: start,
        noticeHours: noticeHoursValue(rules.noticePeriod),
        shift: noticeShift,
      })
    ) {
      const text = leaveNoticeTooLateMessage({
        noticePeriod: rules.noticePeriod,
        startDate: start,
        shift: noticeShift,
      });
      toast.warning(text);
      setMessage({ tone: 'warning', text });
      return;
    }
    if (duration === 'full' && end < start) {
      toast.warning('End date cannot be before start date.');
      return;
    }
    if (maxConsecutiveDays != null) {
      const quantity = countLeaveQuantity({
        startDate: start,
        endDate: end,
        duration,
        workingDays,
        holidayDates,
        weekPatternForDate: (isoDate) => patternOnDate(workWeekHistory, isoDate),
        sandwich: newPolicy && Boolean(rules?.sandwich),
      });
      if (quantity > maxConsecutiveDays) {
        const text = maxConsecutiveDaysExceededMessage(maxConsecutiveDays, selectedType.code);
        toast.warning(text);
        setMessage({ tone: 'warning', text });
        return;
      }
    }
    if (needsProject && !projectId) {
      toast.warning('Select which project this leave relates to.');
      return;
    }
    if (needsHandover) {
      const colleague = (colleagues?.data ?? []).find((item) => item.id === handoverEmployeeId);
      if (!colleague) {
        toast.warning('Select a same-shift colleague to take handover.');
        return;
      }
      if (!colleague.available) {
        toast.warning(
          colleague.unavailableReason ??
            'That colleague cannot take handover then. Choose someone on the same shift who is at work and covering fewer than 2 handovers.',
        );
        return;
      }
    }
    try {
      if (editing) {
        await updateLeave({ id: editing.id, body }).unwrap();
        toast.success('Leave request updated.');
        onCancelEdit?.();
        onApplied?.();
      } else {
        await applyLeave(body).unwrap();
        toast.success('Leave request submitted.');
        formEl.reset();
        onApplied?.();
      }
    } catch (error) {
      const text = apiErrorMessage(error, editing ? 'Unable to update leave.' : 'Unable to apply for leave.');
      toast.error(text);
      setMessage({ tone: 'danger', text });
    }
  }

  return (
    <form
      key={editing?.id ?? 'new'}
      onSubmit={onSubmit}
      className={
        variant === 'dialog' ? 'space-y-6' : 'max-w-md space-y-6 border border-border bg-background p-6 shadow-card'
      }
    >
      <p className="text-xs uppercase tracking-[0.2em] text-meta">{editing ? 'Edit leave' : ruleLine}</p>
      <p className="text-sm text-muted">{bookingHint}</p>
      <HealthEmergencyRemark />
      {maxDaysHint ? <p className="text-sm text-muted">{maxDaysHint}</p> : null}
      {noticeHint ? <p className="text-sm text-muted">{noticeHint}</p> : null}
      {noticeTooLateText ? <StatusMessage tone="danger">{noticeTooLateText}</StatusMessage> : null}
      {maxConsecutiveDays != null && estimatedQuantity > maxConsecutiveDays ? (
        <StatusMessage tone="warning">
          {maxConsecutiveDaysExceededMessage(maxConsecutiveDays, selectedType?.code)}
        </StatusMessage>
      ) : null}
      {activeTypes.length === 0 ? (
        <StatusMessage tone="warning">No leave types are allocated to you. Ask HR to add an entitlement first.</StatusMessage>
      ) : null}
      <div>
        <Label htmlFor="leaveType">Leave type</Label>
        <select
          id="leaveType"
          name="leaveType"
          className="h-10 w-full rounded border border-border bg-background px-3 text-sm shadow-card outline-none"
          value={selectedType?.id ?? ''}
          onChange={(event) => setLeaveTypeId(event.target.value)}
          disabled={activeTypes.length === 0}
        >
          {activeTypes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        {selectedType?.description ? (
          <p className="mt-2 text-sm text-muted">{selectedType.description}</p>
        ) : null}
        {selectedType?.code === 'COMP' ? (
          <p className="mt-2 text-sm text-muted">
            Available COMP:{' '}
            {(balances?.data ?? []).find((item) => item.leaveTypeId === selectedType.id)?.available ?? 0} day(s).
            Earn more by working an approved holiday or week-off.
          </p>
        ) : null}
      </div>
      <div>
        <Label htmlFor="startDate">Start date</Label>
        <Input
          id="startDate"
          name="startDate"
          type="date"
          required
          max={maxStartDate}
          value={startDate}
          readOnly={editing?.status === 'APPROVED'}
          onChange={(event) => setStartDate(event.target.value)}
        />
      </div>
      {duration === 'full' ? (
        <div>
          <Label htmlFor="endDate">End date</Label>
          <Input
            id="endDate"
            name="endDate"
            type="date"
            required
            min={startDate || undefined}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </div>
      ) : null}
      <div>
        <Label htmlFor="duration">Duration</Label>
        <select
          id="duration"
          name="duration"
          className="h-10 w-full rounded border border-border bg-background px-3 text-sm shadow-card outline-none"
          value={duration}
          onChange={(event) => setDuration(event.target.value as 'full' | 'half')}
        >
          <option value="full">Full day</option>
          {(newPolicy ? Boolean(rules?.allowHalfDay) : Boolean(selectedType?.allowHalfDay && rules?.allowHalfDay !== false) || !selectedType) ? (
            <option value="half">Half day</option>
          ) : null}
        </select>
      </div>
      {duration === 'half' && newPolicy ? (
        <div>
          <Label htmlFor="halfDaySlot">Half of shift</Label>
          <select
            id="halfDaySlot"
            name="halfDaySlot"
            className="h-10 w-full rounded border border-border bg-background px-3 text-sm shadow-card outline-none"
            value={halfDaySlot}
            onChange={(event) => setHalfDaySlot(event.target.value as 'first' | 'second')}
          >
            <option value="first">First half</option>
            <option value="second">Second half</option>
          </select>
        </div>
      ) : null}
      {newPolicy ? (
        <p className="text-sm text-muted">
          From 2027, a Sunday or holiday between leave days in this request counts as leave. Only 2 people can be on approved leave on the same day.
        </p>
      ) : null}
      <div>
        <Label htmlFor="reason">Reason</Label>
        <Input id="reason" name="reason" defaultValue={editing?.reason ?? ''} />
      </div>
      {needsProject ? (
        <div>
          <Label htmlFor="projectId">Project</Label>
          <select
            id="projectId"
            name="projectId"
            className="h-10 w-full rounded border border-border bg-background px-3 text-sm shadow-card outline-none"
            required
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="" disabled>
              Select project for this leave
            </option>
            {projectOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.code}) · lead {item.leadName}
              </option>
            ))}
          </select>
          <p className="mt-2 text-sm text-muted">
            {needsHrApproval
              ? 'Your project lead reviews this leave before HR. Pick the project the leave relates to.'
              : 'Your project lead reviews and approves this leave. Pick the project the leave relates to.'}
          </p>
          {projectId &&
          projectOptions.find((item) => item.id === projectId)?.leadEmployeeId &&
          meEmployeeId &&
          projectOptions.find((item) => item.id === projectId)?.leadEmployeeId === meEmployeeId ? (
            <p className="mt-2 text-sm text-muted">
              {needsHrApproval
                ? 'You lead this project — the project-lead step is skipped automatically. Handover (if required) and HR still apply.'
                : 'You lead this project — the project-lead step is skipped automatically. Handover (if required) still applies.'}
            </p>
          ) : null}
        </div>
      ) : null}
      {needsHandover ? (
        <div>
          <Label htmlFor="handoverEmployeeId">Handover colleague (same shift)</Label>
          <select
            id="handoverEmployeeId"
            name="handoverEmployeeId"
            className="h-10 w-full rounded border border-border bg-background px-3 text-sm shadow-card outline-none"
            required
            value={handoverEmployeeId}
            onChange={(event) => setHandoverEmployeeId(event.target.value)}
          >
            <option value="" disabled>
              {startDate ? 'Select same-shift colleague at work' : 'Pick leave dates first'}
            </option>
            {(colleagues?.data ?? []).map((item) => (
              <option key={item.id} value={item.id} disabled={!item.available}>
                {item.available
                  ? item.fullName
                  : `${item.fullName} · ${item.unavailableReason ?? item.leaveDates ?? 'unavailable'}`}
              </option>
            ))}
          </select>
          {startDate ? (
            <p className="mt-2 text-sm text-muted">
              Only colleagues on your shift for these dates appear. People on leave, or already covering 2 handovers,
              cannot be selected (one person may cover up to 2).
            </p>
          ) : null}
          {startDate && (colleagues?.data?.length ?? 0) === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No same-shift colleagues found for these dates. Ask HR to assign shifts, or pick different dates.
            </p>
          ) : null}
          {needsProject &&
          projectId &&
          handoverEmployeeId &&
          projectOptions.find((item) => item.id === projectId)?.leadEmployeeId === handoverEmployeeId ? (
            <p className="mt-2 text-sm text-muted">
              This colleague is also the project lead — accepting handover completes both steps.
            </p>
          ) : null}
        </div>
      ) : null}
      {needsAttachment ? (
        <div>
          <Label htmlFor="attachmentUrl">Attachment URL</Label>
          <Input id="attachmentUrl" name="attachmentUrl" required defaultValue={editing?.attachmentUrl ?? ''} />
        </div>
      ) : null}
      {message ? <StatusMessage tone={message.tone}>{message.text}</StatusMessage> : null}
      <div className="flex gap-3">
        <Button type="submit" className="flex-1" disabled={isLoading || !selectedType}>
          {isLoading ? 'Saving' : editing ? 'Save changes' : 'Apply leave'}
        </Button>
        {editing ? (
          <Button type="button" variant="outline" onClick={onCancelEdit}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
