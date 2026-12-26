'use client';

import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Meta } from '@/components/layout/meta';
import { PageLoading } from '@/components/ui/page-loading';
import { PasswordInput } from '@/components/ui/password-input';
import { StatusMessage, type StatusTone } from '@/components/ui/status-message';
import { performSignOut } from '@/features/auth/sign-out';
import { parseAuthHashError, readCloudResetToken, readRecoveryQuery } from '@/lib/auth-hash';
import { resetHrPassword } from '@/lib/hr-auth';
import { useAppDispatch } from '@/store/hooks';

export function ResetPasswordForm() {
  const dispatch = useAppDispatch();
  const [phase, setPhase] = useState<'loading' | 'ready' | 'invalid'>('loading');
  const [invalidReason, setInvalidReason] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: StatusTone; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const hashError = parseAuthHashError();
    if (hashError) {
      setInvalidReason(hashError);
      setPhase('invalid');
      return;
    }

    const cloudToken = readCloudResetToken();
    if (cloudToken) {
      setResetToken(cloudToken);
      setPhase('ready');
      return;
    }

    if (readRecoveryQuery() || window.location.hash.includes('type=recovery')) {
      setInvalidReason('This reset link is from the previous sign-in system. Request a new reset email.');
      setPhase('invalid');
      return;
    }

    setInvalidReason('This reset link is invalid or has expired.');
    setPhase('invalid');
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    if (!resetToken) {
      setMessage({ tone: 'danger', text: 'This reset link is invalid or has expired.' });
      return;
    }

    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get('newPassword') ?? '');
    const confirmPassword = String(form.get('confirmPassword') ?? '');

    if (newPassword.length < 8) {
      setMessage({ tone: 'danger', text: 'Password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ tone: 'danger', text: 'Password and confirmation do not match.' });
      return;
    }

    setPending(true);
    try {
      await resetHrPassword(resetToken, newPassword);
      await performSignOut(dispatch);
      window.location.assign('/login?reset=success');
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Unable to update the password.';
      setMessage({ tone: 'danger', text });
    } finally {
      setPending(false);
    }
  }

  if (phase === 'loading') {
    return <PageLoading compact message="Opening reset link…" />;
  }

  if (phase === 'invalid') {
    return (
      <div className="space-y-6">
        <div>
          <Meta className="mb-3">ERP Portal</Meta>
          <h1 className="text-3xl font-semibold tracking-tight">RESET LINK EXPIRED</h1>
        </div>
        <p className="text-sm text-muted">
          {invalidReason ?? 'This link is invalid or has expired. Request a new reset email and open the latest link.'}
        </p>
        <Button asChild type="button" className="w-full">
          <Link href="/forgot-password">Request new link</Link>
        </Button>
        <p className="text-center text-sm text-muted">
          <Link href="/login" className="hover:text-foreground">
            Back to login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="space-y-6">
      <div>
        <Meta className="mb-3">ERP Portal</Meta>
        <h1 className="text-3xl font-semibold tracking-tight">SET NEW PASSWORD</h1>
        <p className="mt-2 text-sm text-muted">Choose a new password, then sign in with it.</p>
      </div>
      <div>
        <Label htmlFor="newPassword">New password</Label>
        <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" minLength={8} required />
      </div>
      <div>
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>
      {message ? <StatusMessage tone={message.tone}>{message.text}</StatusMessage> : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Saving…' : 'Update password'}
      </Button>
      <p className="text-center text-sm text-muted">
        <Link href="/login" className="hover:text-foreground">
          Back to login
        </Link>
      </p>
    </form>
  );
}
