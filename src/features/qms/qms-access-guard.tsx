'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { PageLoading } from '@/components/ui/page-loading';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { homePathForRoles } from '@/features/auth/role-access';
import { useAppSelector } from '@/store/hooks';

export function QmsAccessGuard({
  children,
  forms = false,
}: {
  children: ReactNode;
  forms?: boolean;
}) {
  const user = useAppSelector((state) => state.auth.user);
  const roles = user?.roles ?? [];
  const { hasPortalAccess, isLoading, isError } = useQmsAccess();

  if (isLoading) {
    return <PageLoading compact message="Loading QMS access…" />;
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <PageHeader kicker="QMS" title="Unable to verify access" />
        <p className="max-w-xl text-sm text-muted">
          We could not load your QMS document access. Try again in a moment.
        </p>
        <Button asChild type="button" variant="outline" size="sm">
          <Link href={homePathForRoles(roles)}>Back</Link>
        </Button>
      </div>
    );
  }

  if (forms && user) return children;

  if (!hasPortalAccess) {
    return (
      <div className="space-y-4">
        <PageHeader kicker="QMS" title="No document access" />
        <p className="max-w-xl text-sm text-muted">
          QMS documents are available only after Super Admin grants department incharge or
          high-authority access. This is special document access, not a managerial role.
        </p>
        <Button asChild type="button" variant="outline" size="sm">
          <Link href={homePathForRoles(roles)}>Back</Link>
        </Button>
      </div>
    );
  }

  return children;
}
