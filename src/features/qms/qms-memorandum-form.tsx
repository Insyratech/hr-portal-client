'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { downloadQmsForm, type IssuedQmsForm } from '@/features/qms/download-qms-form';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import { viewQmsFormTemplate } from '@/features/qms/view-qms-document';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { todayInIst } from '@/lib/ist-format';
import { useGetQmsMemorandumEmployeesQuery } from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';

const TEXTAREA_CLASS =
  'min-h-28 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted focus:border-foreground';
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

export const MEMORANDUM_30M_CODE = 'HR_MEMORANDUM_30M';
export const MEMORANDUM_INSYRA_CODE = 'HR_MEMORANDUM_INSYRA';

export function isMemorandumForm(code: string): boolean {
  return code === MEMORANDUM_30M_CODE || code === MEMORANDUM_INSYRA_CODE;
}

export function QmsMemorandumForm({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<IssuedQmsForm | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [designation, setDesignation] = useState('');
  const {
    data: employeesData,
    isLoading: employeesLoading,
    isError: employeesError,
  } = useGetQmsMemorandumEmployeesQuery();
  const employees = employeesData?.data ?? [];
  const selectedEmployee = employees.find((employee) => employee.id === selectedEmployeeId);
  const companyName =
    form.code === MEMORANDUM_INSYRA_CODE
      ? 'INSYRA Private Limited'
      : '30M Genomics Private Limited';

  function onEmployeeChange(employeeRecordId: string) {
    const employee = employees.find((item) => item.id === employeeRecordId);
    setSelectedEmployeeId(employeeRecordId);
    setEmployeeId(employee?.employeeCode ?? '');
    setDesignation(employee?.designation ?? '');
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedEmployee) {
      toast.error('Select an employee.');
      return;
    }
    const fields = new FormData(event.currentTarget);
    const body = {
      memoDate: String(fields.get('memoDate') ?? ''),
      employeeName: selectedEmployee.fullName,
      employeeId,
      designation,
      department: String(fields.get('department') ?? ''),
      concernDate: String(fields.get('concernDate') ?? ''),
      subject: String(fields.get('subject') ?? ''),
      introduction: String(fields.get('introduction') ?? ''),
      nonComplianceDetails: String(fields.get('nonComplianceDetails') ?? ''),
      correctiveAction: String(fields.get('correctiveAction') ?? ''),
      disciplinaryAction: String(fields.get('disciplinaryAction') ?? ''),
    };

    setBusy(true);
    try {
      const result = await downloadQmsForm(form.code, body);
      setIssued(result);
      toast.success(`Downloaded ${result.documentId}.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the form.'));
    } finally {
      setBusy(false);
    }
  }

  const submitHref = issued
    ? `/qms/submissions/new?code=${encodeURIComponent(issued.documentId)}&name=${encodeURIComponent(issued.documentTitle)}&departmentId=${encodeURIComponent(form.departmentId)}`
    : '/qms/submissions/new';

  return (
    <>
      <DelayedLoadingOverlay active={busy || employeesLoading} />
      <PageHeader kicker="QMS" title={form.name} />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        File ID {form.fileNumber}. The next memorandum number, {form.nextDocumentId}, is assigned
        when you download. The {companyName} logo and letterhead are filled in automatically. Sign
        the downloaded PDF, then submit the signed copy.
      </p>

      {employeesError ? (
        <p className="mb-4 text-sm text-danger">Unable to load employees.</p>
      ) : null}

      <form className="max-w-3xl space-y-6" onSubmit={onSubmit}>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="memoDate">Date</Label>
            <Input id="memoDate" name="memoDate" type="date" required defaultValue={todayInIst()} />
          </div>
          <div>
            <Label htmlFor="concernDate">Concern date</Label>
            <Input id="concernDate" name="concernDate" type="date" required />
          </div>
          <div>
            <Label htmlFor="employeeName">Employee name</Label>
            <select
              id="employeeName"
              name="employeeName"
              className={SELECT_CLASS}
              required
              value={selectedEmployeeId}
              onChange={(event) => onEmployeeChange(event.target.value)}
              disabled={employeesLoading || employeesError}
            >
              <option value="">Select employee</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.fullName} ({employee.employeeCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="employeeId">Employee ID</Label>
            <Input
              id="employeeId"
              name="employeeId"
              required
              maxLength={40}
              value={employeeId}
              readOnly
            />
          </div>
          <div>
            <Label htmlFor="designation">Designation</Label>
            <Input
              id="designation"
              name="designation"
              required
              maxLength={120}
              value={designation}
              onChange={(event) => setDesignation(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="department">Department</Label>
            <Input id="department" name="department" required maxLength={120} />
          </div>
        </div>

        <div>
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" name="subject" required maxLength={200} />
        </div>
        <div>
          <Label htmlFor="introduction">Introduction</Label>
          <textarea
            id="introduction"
            name="introduction"
            required
            maxLength={2000}
            className={TEXTAREA_CLASS}
          />
        </div>
        <div>
          <Label htmlFor="nonComplianceDetails">Details of non-compliance</Label>
          <textarea
            id="nonComplianceDetails"
            name="nonComplianceDetails"
            required
            maxLength={4000}
            className={TEXTAREA_CLASS}
          />
        </div>
        <div>
          <Label htmlFor="correctiveAction">Corrective action</Label>
          <textarea
            id="correctiveAction"
            name="correctiveAction"
            required
            maxLength={4000}
            className={TEXTAREA_CLASS}
          />
        </div>
        <div>
          <Label htmlFor="disciplinaryAction">Disciplinary action</Label>
          <select
            id="disciplinaryAction"
            name="disciplinaryAction"
            className={SELECT_CLASS}
            defaultValue=""
          >
            <option value="">Leave blank for handwritten selection</option>
            <option value="WITH_LOP">With LOP</option>
            <option value="WITHOUT_LOP">Without LOP</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={busy || employeesLoading || employeesError || !selectedEmployee}
          >
            {busy ? 'Downloading…' : 'Download document'}
          </Button>
          <QmsViewButton
            name={form.name}
            onView={(preview) => viewQmsFormTemplate(form.code, preview)}
          />
          <Button asChild type="button" variant="outline">
            <Link href={`/qms/forms?departmentId=${encodeURIComponent(form.departmentId)}`}>
              Back to forms
            </Link>
          </Button>
        </div>
      </form>

      {issued ? (
        <div className="mt-6 rounded border border-border p-4 text-sm">
          <p>Document ID: {issued.documentId}</p>
          <p>File ID: {issued.fileNumber}</p>
          <p className="mt-2 text-muted">Sign the PDF, then submit the signed copy for review.</p>
          <Button asChild type="button" size="sm" className="mt-3">
            <Link href={submitHref}>Submit signed copy</Link>
          </Button>
        </div>
      ) : null}
    </>
  );
}
