'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ActivityTimeline } from '@/components/dashboard/activity-timeline';
import { QuickAction } from '@/components/dashboard/quick-action';
import { PageHeader } from '@/components/layout/page-header';
import { LeaveBalanceCard } from '@/components/leave/leave-balance-card';
import { LeaveJourney } from '@/components/leave/leave-journey';
import { leaveJourneySteps } from '@/features/leave/leave-journey';
import { HandoverReviewCard } from '@/features/leave/handover-review-card';
import { HandoversTakenList } from '@/features/leave/handovers-taken';
import { takenHandovers } from '@/features/leave/leave-presence';
import { Meta } from '@/components/layout/meta';
import { StatusBadge } from '@/components/dashboard/status-badge';
import {
  useGetAttendanceMeQuery,
  useGetGrievancesQuery,
  useGetLeaveApplicationsQuery,
  useGetLeaveBalancesQuery,
  useGetMeQuery,
  useGetMyPayslipsQuery,
  useGetMyWorkPermissionsQuery,
} from '@/store/api/api';
import { useMyProjects } from '@/features/work/my-projects';
import { remainingInMonth, remainingText } from '@/features/work-permissions/format';
import { DashboardMyProjectsCard } from '@/features/work/dashboard-my-projects-card';
import { DashboardWorkCard } from '@/features/work/dashboard-work-card';
import { DashboardHolidaysCard } from '@/features/schedule/dashboard-holidays-card';
import { DashboardScheduleCard } from '@/features/schedule/dashboard-schedule-card';
import { useAppSelector } from '@/store/hooks';
import { greetingForHour, greetingWithName } from '@/lib/greeting';
import { PERMISSIONS } from '@/types/permissions';
import { todayInIst } from '@/lib/ist-format';

export default function EmployeeDashboardPage() {
  const name = useAppSelector((state) => state.auth.user?.name);
  const canApplyPermission = useAppSelector((state) =>
    state.permissions.permissions.includes(PERMISSIONS.WORK_PERMISSION_APPLY),
  );
  const canApplyShiftChange = useAppSelector((state) =>
    state.permissions.permissions.includes(PERMISSIONS.SHIFT_CHANGE_APPLY),
  );
  // Resolved after mount so the greeting follows the viewer's clock, not the server's.
  const [greeting, setGreeting] = useState<string | null>(null);
  useEffect(() => {
    const apply = () => setGreeting(greetingForHour(new Date().getHours()));
    apply();
    const timer = setInterval(apply, 60_000);
    return () => clearInterval(timer);
  }, []);
  const title = greetingWithName(greeting ?? 'Welcome', name);
  const { data: balanceData } = useGetLeaveBalancesQuery();
  const { data: attendanceData } = useGetAttendanceMeQuery();
  const { data: me } = useGetMeQuery();
  const { data: applicationsData } = useGetLeaveApplicationsQuery();
  const { data: assignedGrievances } = useGetGrievancesQuery({ scope: 'assigned' });
  const { data: permissionData } = useGetMyWorkPermissionsQuery(undefined, { skip: !canApplyPermission });
  const { data: payslipData } = useGetMyPayslipsQuery();
  const { hasProjects, isProjectLead } = useMyProjects();
  const latestSlip = payslipData?.data[0];

  const balances = (balanceData?.data ?? []).map((item) => ({
    code: item.code,
    available: item.available,
    allocated: item.allocated,
    earned: item.earned ?? 0,
    period: item.period,
  }));

  const myLeaves = (applicationsData?.data ?? []).filter(
    (row) => row.employeeId === me?.data.employeeId && (row.status === 'PENDING' || row.status === 'APPROVED'),
  );
  const handoverInbox = (applicationsData?.data ?? []).filter(
    (row) =>
      row.handoverEmployeeId === me?.data.employeeId &&
      !row.handoverAccepted &&
      row.status === 'PENDING',
  );
  const covering = takenHandovers(applicationsData?.data ?? [], me?.data.employeeId);
  const assignedCases = assignedGrievances?.data ?? [];
  const attendance = attendanceData?.data;

  const permissionRemaining = remainingText(
    remainingInMonth(permissionData?.data.items ?? [], todayInIst(), permissionData?.data.quotaMinutes),
    todayInIst(),
  );

  return (
    <>
      <PageHeader kicker="Dashboard" title={title} kickerTone="orange" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-8">
        <DashboardWorkCard />
        <DashboardMyProjectsCard />

        <section className="border border-border bg-background p-5 shadow-card">
          <Meta>This month</Meta>
          <p className="mt-2 text-sm">
            {attendance?.published
              ? `${attendance.monthLabel} attendance is available.`
              : (attendance?.message ?? 'This month is not published yet.')}
          </p>
          {canApplyPermission ? (
            <p className="mt-2 text-sm">
              <Link href="/permission" className="text-muted hover:text-foreground">
                {permissionRemaining}
              </Link>
            </p>
          ) : null}
          <p className="mt-2 text-sm">
            {latestSlip ? `${latestSlip.monthLabel} salary slip is ready.` : 'No salary slip yet.'}
          </p>
          <p className="mt-3 flex flex-wrap gap-4">
            <Link href="/work" className="text-sm text-muted hover:text-foreground">
              Today / my week
            </Link>
            <Link href="/attendance" className="text-sm text-muted hover:text-foreground">
              Attendance
            </Link>
            {latestSlip ? (
              <Link href={`/payslips/${latestSlip.id}`} className="text-sm text-muted hover:text-foreground">
                Open slip
              </Link>
            ) : (
              <Link href="/payslips" className="text-sm text-muted hover:text-foreground">
                Salary slips
              </Link>
            )}
          </p>
        </section>

        <LeaveBalanceCard items={balances} actionHref="/leave" actionLabel="Open leave" />

        <DashboardScheduleCard />

        <DashboardHolidaysCard />

        {assignedCases.length > 0 ? (
          <section className="space-y-4 lg:col-span-2">
            <div className="flex items-baseline justify-between gap-3">
              <Meta>Assigned grievances</Meta>
              <Link href={`/grievance?id=${assignedCases[0].id}`} className="text-sm text-muted hover:text-foreground">
                Open workspace
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {assignedCases.map((row) => (
                <Link
                  key={row.id}
                  href={`/grievance?id=${row.id}`}
                  className="block border border-border bg-background p-5 shadow-card hover:bg-surface"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">{row.subject}</p>
                    <StatusBadge
                      status={row.status === 'RESOLVED' || row.status === 'CLOSED' ? 'approved' : 'pending'}
                      label={row.status}
                    />
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    {row.employeeName ?? 'Employee'} · {row.category}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {handoverInbox.length > 0 ? (
          <section className="space-y-4 lg:col-span-2">
            <div className="flex items-baseline justify-between gap-3">
              <Meta>Handover requests</Meta>
              <Link href={`/leave/handover/${handoverInbox[0].id}`} className="text-sm text-muted hover:text-foreground">
                Review and accept
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {handoverInbox.map((row) => (
                <HandoverReviewCard key={row.id} application={row} />
              ))}
            </div>
          </section>
        ) : null}

        <div className="lg:col-span-2">
          <HandoversTakenList items={covering} />
        </div>

        {myLeaves.length > 0 ? (
          <section className="space-y-4 lg:col-span-2">
            <Meta>Leave status</Meta>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {myLeaves.map((row) => (
                <div key={row.id} className="border border-border bg-background p-5 shadow-card">
                  <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">
                      {row.leaveTypeName ?? row.leaveTypeCode} · {row.startDate} – {row.endDate}
                    </p>
                    <StatusBadge
                      status={row.status === 'APPROVED' ? 'approved' : 'pending'}
                      label={row.status}
                    />
                  </div>
                  <LeaveJourney steps={leaveJourneySteps(row)} />
                  {row.reviewerComment ? (
                    <p className="mt-4 text-sm">
                      <span className="text-muted">Requested changes: </span>
                      {row.reviewerComment}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className="lg:col-span-2">
          <Meta className="mb-4">Quick actions</Meta>
          <div className="flex flex-wrap gap-3">
            <QuickAction href="/work" label="My week" />
            {hasProjects ? (
              <QuickAction href="/work/projects" label={isProjectLead ? 'Project desk' : 'My projects'} />
            ) : null}
            {isProjectLead ? <QuickAction href="/work/priorities/review" label="Team priorities" /> : null}
            <QuickAction href="/leave?apply=1" label="Apply leave" />
            {canApplyPermission ? <QuickAction href="/permission?apply=1" label="Request permission" /> : null}
            {canApplyShiftChange ? (
              <QuickAction href="/shift-change" label="Request for shift change" />
            ) : null}
            <QuickAction href="/attendance" label="Attendance" />
            <QuickAction href="/schedule" label="Shift & calendar" />
            <QuickAction href="/payslips" label="Payslips" />
            <QuickAction href="/grievance" label="Grievance" />
            <QuickAction href="/policies" label="Policies" />
          </div>
        </section>

        <div className="lg:col-span-2">
          <ActivityTimeline items={[]} />
        </div>
      </div>
    </>
  );
}
