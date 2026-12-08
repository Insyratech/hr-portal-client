'use client';

import Link from 'next/link';
import { PageHeader } from '@/components/layout/page-header';
import { Icon, type IconName } from '@/components/ui/icon';
import {
  isPayslipPlaygroundViewer,
  PAYSLIP_PLAYGROUND_PATH,
} from '@/features/payroll/playground-access';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { cn } from '@/lib/utils';
import { useGetMeQuery } from '@/store/api/api';

const MORE_LINKS: readonly { href: string; label: string; icon: IconName }[] = [
  { href: '/leave', label: 'Leave', icon: 'leave' },
  { href: '/schedule', label: 'Shift & calendar', icon: 'calendar' },
  { href: '/permission', label: 'Permission', icon: 'clock' },
  { href: '/shift-change', label: 'Request for shift change', icon: 'clock' },
  { href: '/work/history', label: 'Work history', icon: 'calendar' },
  { href: '/payslips', label: 'Payslips', icon: 'file' },
  { href: '/indents', label: 'Purchase indents', icon: 'file' },
  { href: '/expense-claims', label: 'Expense claims', icon: 'file' },
  { href: '/grievance', label: 'Grievance', icon: 'shield' },
  { href: '/policies', label: 'Policies', icon: 'file' },
  { href: '/more/profile', label: 'Profile details', icon: 'user' },
  { href: '/more/password', label: 'Change password', icon: 'settings' },
];

export default function MorePage() {
  const { data: me } = useGetMeQuery();
  const { hasPortalAccess } = useQmsAccess();
  const showPlayground = isPayslipPlaygroundViewer(me?.data?.fullName);

  const links = MORE_LINKS.flatMap((item) => {
    if (item.href === '/payslips' && showPlayground) {
      return [
        item,
        {
          href: PAYSLIP_PLAYGROUND_PATH,
          label: 'Payslip playground',
          icon: 'file' as const,
        },
      ];
    }
    if (item.href === '/policies' && hasPortalAccess) {
      return [
        item,
        { href: '/qms', label: 'QMS documents', icon: 'file' as const },
      ];
    }
    return [item];
  });

  return (
    <div className="space-y-8">
      <PageHeader kicker="More" title="More" />
      <p className="max-w-md text-sm text-muted">
        Shortcuts you use less often — leave, schedule, documents, and account.
      </p>
      <ul className="grid max-w-md grid-cols-1 gap-1 sm:max-w-xl sm:grid-cols-2">
        {links.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded px-3 py-2.5 text-sm text-foreground transition-colors',
                'hover:bg-surface',
              )}
            >
              <Icon name={item.icon} className="h-4 w-4 shrink-0 text-muted" />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
