import { homePathForRoles, isGeneralManager } from '@/features/auth/role-access';
import type { NotificationItem } from '@/types/api';

export function leaveApprovalPath(roles: string[], id: string): string {
  if (roles.includes('HR_MANAGER')) {
    return `/hr/leaves/${encodeURIComponent(id)}`;
  }
  if (roles.includes('GENERAL_MANAGER') || roles.includes('ADMIN')) {
    return `/gm/leave-status`;
  }
  if (roles.includes('SUPER_ADMIN')) {
    return `/super-admin`;
  }
  return `/leave?applicationId=${encodeURIComponent(id)}`;
}

/** Project lead review alerts use referenceId = employeeId (see work service notify). */
function isLeadPriorityReview(item: NotificationItem): boolean {
  return /submitted for approval|resubmitted for approval/i.test(item.title);
}

function leaveApprovalReminderPath(item: NotificationItem, roles: string[]): string {
  const id = item.referenceId?.trim() || null;
  const hrManager = roles.includes('HR_MANAGER');
  if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    if (/waiting at handover review/i.test(item.message)) return `/leave/handover/${encodeURIComponent(id)}`;
    if (/waiting at project lead\./i.test(item.message)) return `/leave/lead/${encodeURIComponent(id)}`;
    if (hrManager || /waiting at hr review/i.test(item.message) || /waiting at project lead missing/i.test(item.message)) {
      return `/hr/leaves/${encodeURIComponent(id)}`;
    }
    return `/leave?applicationId=${encodeURIComponent(id)}`;
  }
  if (id?.startsWith('digest:HR_MANAGER:')) return '/hr/leaves';
  if (hrManager && id?.startsWith('digest:MIXED:')) return '/hr/leaves';
  return '/leave';
}

export function pathForNotification(item: NotificationItem, roles: string[]): string {
  const id = item.referenceId;
  const superAdmin = roles.includes('SUPER_ADMIN');
  const hrManager = roles.includes('HR_MANAGER');
  const gm = roles.includes('GENERAL_MANAGER') || roles.includes('ADMIN');
  const cso = roles.includes('CSO');
  const finance = roles.includes('FINANCE_MANAGER');
  const inventory = roles.includes('INVENTORY_MANAGER');

  if (item.referenceType === 'leave_approval_reminder') {
    return leaveApprovalReminderPath(item, roles);
  }

  if (item.referenceType === 'leave_application' && id) {
    const handoverRequest = /handover requested/i.test(item.title) || /asked you to take handover/i.test(item.message);
    if (handoverRequest) {
      return `/leave/handover/${encodeURIComponent(id)}`;
    }
    const leadRequest =
      /project lead approval/i.test(item.title) || /project-lead approval/i.test(item.message);
    if (leadRequest) {
      return '/work/team-permissions';
    }
    return leaveApprovalPath(roles, id);
  }

  if (item.referenceType === 'holiday') {
    if (isGeneralManager(roles)) return '/gm/holidays';
    if (hrManager) return '/hr/holidays';
    if (superAdmin) return '/super-admin/holidays';
    return '/leave/holidays';
  }
  if (item.referenceType === 'leave_allocation') {
    return '/leave';
  }
  if (item.referenceType === 'hr_policy') {
    return superAdmin ? '/super-admin/hr-policies' : '/policies';
  }
  if (item.referenceType === 'attendance_import' || item.referenceType === 'attendance_record') {
    if (gm) {
      if (id && /^\d{4}-\d{2}$/.test(id)) {
        return `/gm/attendance?period=${encodeURIComponent(id)}`;
      }
      return '/gm/attendance';
    }
    if (id && /^\d{4}-\d{2}$/.test(id)) {
      return `/attendance?period=${encodeURIComponent(id)}`;
    }
    return '/attendance';
  }
  if (item.referenceType === 'employee') {
    return superAdmin ? '/super-admin/profile' : homePathForRoles(roles);
  }

  if (item.referenceType === 'salary_slip' && id) {
    return `/payslips/${encodeURIComponent(id)}`;
  }

  if (item.referenceType === 'payroll_run') {
    if (gm) return '/gm/payroll';
    if (hrManager) return '/hr/salary-slips';
    if (finance) return '/finance';
    return '/payslips';
  }

  if (item.referenceType === 'work_permission') {
    if (hrManager) return '/hr/permissions';
    if (gm) return '/gm/permissions';
    return id ? `/permission?permissionId=${encodeURIComponent(id)}` : '/permission';
  }

  if (item.referenceType === 'comp_off_work_request' || item.referenceType === 'comp_off_adjustment') {
    const leadRequest =
      /project lead approval/i.test(item.title) || /project-lead approval/i.test(item.message);
    if (leadRequest) return '/work/team-permissions';
    if (hrManager) return '/hr/comp-off';
    return '/leave';
  }

  if (item.referenceType === 'shift_change_request') {
    const leadRequest =
      /project lead approval/i.test(item.title) || /project-lead approval/i.test(item.message);
    if (leadRequest) {
      return '/work/team-permissions';
    }
    if (hrManager) {
      return id ? `/hr/shift-changes?id=${encodeURIComponent(id)}` : '/hr/shift-changes';
    }
    if (gm) return '/gm/shift-changes';
    if (cso) return '/cso/shift-changes';
    return '/shift-change';
  }

  if (
    item.referenceType === 'daily_work_day' ||
    item.referenceType === 'weekly_plan' ||
    item.referenceType === 'weekly_priority' ||
    item.referenceType === 'weekly_work_update' ||
    item.referenceType === 'weekly_ppt_desk' ||
    item.referenceType === 'weekly_ppt_share' ||
    item.referenceType === 'work_retention' ||
    item.referenceType === 'jc_ppt'
  ) {
    if (superAdmin && item.referenceType === 'work_retention') return '/super-admin/settings';
    if (item.referenceType === 'weekly_ppt_share') {
      return id ? `/gm/weekly-updates?shareId=${encodeURIComponent(id)}` : '/gm/weekly-updates';
    }
    if (item.referenceType === 'weekly_ppt_desk') {
      return id && /^\d{4}-\d{2}-\d{2}$/.test(id)
        ? `/cso/work/weekly-updates?weekStart=${encodeURIComponent(id)}`
        : '/cso/work/weekly-updates';
    }
    if (item.referenceType === 'weekly_work_update') {
      return '/work/weekly-update';
    }
    if (item.referenceType === 'jc_ppt') {
      if (gm) return '/gm/jc';
      if (cso) return '/cso/work/jc';
      return '/work/jc';
    }
    if (item.referenceType === 'weekly_priority' || item.referenceType === 'weekly_plan') {
      if (isLeadPriorityReview(item) && id) {
        return `/work/priorities/review?employeeId=${encodeURIComponent(id)}`;
      }
      if (cso && isLeadPriorityReview(item)) {
        return id
          ? `/cso/work/priorities?employeeId=${encodeURIComponent(id)}`
          : '/cso/work/priorities';
      }
      // Employee-facing (approve / resubmit / own Monday reminders) — including CSO as employee.
      return '/work/priorities';
    }
    // daily_work_day and other personal work reminders
    return '/work';
  }

  if (item.referenceType === 'project' && id) {
    if (/you are the project lead/i.test(item.title)) {
      return `/work/projects/${encodeURIComponent(id)}`;
    }
    if (/status update/i.test(item.title)) {
      const qs = `updatesProjectId=${encodeURIComponent(id)}`;
      if (cso) return `/cso/work/projects?${qs}`;
      if (superAdmin) return `/super-admin/work/projects?${qs}`;
    }
  }

  if (item.referenceType === 'grievance' && id) {
    if (hrManager) return `/hr/grievances?id=${encodeURIComponent(id)}`;
    return '/grievance';
  }

  if (item.referenceType === 'directory_edit_request') {
    if (superAdmin) return '/super-admin/edit-requests';
    if (hrManager) return '/hr/employees';
  }

  if (item.referenceType === 'inventory_lot' && id) {
    return `/inventory/lots/${encodeURIComponent(id)}`;
  }
  if (item.referenceType === 'inventory_plastic_stock' && id) {
    return `/inventory/plastic/${encodeURIComponent(id)}`;
  }
  if (item.referenceType === 'inventory_alert') {
    return '/inventory/alerts';
  }

  if (superAdmin) return '/super-admin';
  if (hrManager) return '/hr';
  if (gm) return '/gm';
  if (cso) return '/cso/work';
  if (finance) return '/finance';
  if (inventory) return '/inventory';
  return '/dashboard';
}
