import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { clientEnv } from '@/lib/env';
import type { BmrInitialData, BmrList, BmrQcData, BmrRecord } from '@/features/qms/qms-bmr-types';
import type { AssayQcList, AssayQcLookups, AssayQcRecord } from '@/features/qms/qms-assay-qc-types';
import type {
  ExperimentPlanningList,
  ExperimentPlanningLookups,
  ExperimentPlanningPayload,
  ExperimentPlanningRecord,
} from '@/features/qms/qms-experiment-planning-types';
import type {
  BatchCoverLetterList,
  BatchCoverLetterLookups,
  BatchCoverLetterPayload,
  BatchCoverLetterRecord,
} from '@/features/qms/qms-batch-cover-letter-types';
import type {
  BatchIdGenerationList,
  BatchIdGenerationLookups,
  BatchIdGenerationPayload,
  BatchIdGenerationRecord,
} from '@/features/qms/qms-batch-id-generation-types';
import type {
  FileClosureCertificateList,
  FileClosureCertificateLookups,
  FileClosureCertificatePayload,
  FileClosureCertificateRecord,
} from '@/features/qms/qms-file-closure-certificate-types';
import type {
  TestingConsumablesList,
  TestingConsumablesLookups,
  TestingConsumablesPayload,
  TestingConsumablesRecord,
} from '@/features/qms/qms-testing-consumables-types';
import type {
  PgxExtractionList,
  PgxExtractionLookups,
  PgxExtractionPayload,
  PgxExtractionRecord,
} from '@/features/qms/qms-pgx-extraction-types';
import type {
  PgxManualExtractionList,
  PgxManualExtractionLookups,
  PgxManualExtractionPayload,
  PgxManualExtractionRecord,
} from '@/features/qms/qms-pgx-manual-extraction-types';
import type {
  DailySampleProcessingList,
  DailySampleProcessingLookups,
  DailySampleProcessingPayload,
  DailySampleProcessingRecord,
} from '@/features/qms/qms-daily-sample-processing-types';
import type {
  ChangeControlList,
  ChangeControlLookups,
  ChangeControlPayload,
  ChangeControlRecord,
} from '@/features/qms/qms-change-control-types';
import { readHrAccessToken, refreshHrSession } from '@/lib/hr-auth';
import { clearSession, setAccessToken } from '@/store/slices/auth-slice';
import { clearPermissions } from '@/store/slices/permissions-slice';
import type {
  ApiSuccess,
  AttendanceDaySummary,
  AttendanceImport,
  AttendanceImportDetail,
  AttendanceMe,
  AttendanceReviewCard,
  AttendanceReviewDay,
  AuditLog,
  BankAccount,
  BankImportBatch,
  BankMatchCandidate,
  BankReconciliation,
  BankReconciliationReport,
  BankTransaction,
  ConfirmedPayrollImport,
  CalculatePayrollInput,
  PayrollPreview,
  Company,
  CompanyLogoUpload,
  CreateHrInvoiceBody,
  HrInvoiceClient,
  HrInvoiceDetail,
  HrInvoiceSummary,
  Compensation,
  DirectoryEditRequest,
  DirectoryEditRequestForEmployee,
  DirectoryEditRequestStatus,
  Employee,
  EmployeePayroll,
  FinanceAccount,
  FinanceCustomer,
  FinanceCustomerChangeHistory,
  GstinLookupResult,
  QuoteNextNumberPreview,
  SalesQuoteDetail,
  SalesQuoteVersion,
  FinanceItem,
  FinanceNumberSeries,
  FinanceOrganization,
  FinanceSetupChecklist,
  FinanceTaxGroup,
  FinanceTaxRate,
  FinanceTdsRate,
  FinanceVendor,
  FinanceOrgGstProfile,
  FinanceOrgAddress,
  FinanceOrgOfficer,
  FinanceEmployeeOption,
  FinanceVendorRegistration,
  FinanceVendorPrintPayload,
  FinanceSignedUpload,
  FinanceVendorDocumentType,
  GstHsnSummaryRow,
  GstInwardRow,
  GstItcRow,
  GstOutwardRow,
  GstPeriodSummary,
  GstWorkbookExport,
  PurchaseIndent,
  PurchaseOrder,
  PurchaseOrderPrint,
  PurchaseReceipt,
  Rfq,
  SalesDocumentPrint,
  SalesInvoice,
  SalesOrder,
  SalesQuote,
  DeliveryNote,
  CustomerPayment,
  CustomerCreditNote,
  DirectExpense,
  EinvoiceRecord,
  ExpenseCategory,
  ExpenseClaim,
  ExpenseReimbursement,
  EwayBillRecord,
  FaqContactResult,
  FaqContactTarget,
  GeneralLedger,
  GstnSyncJob,
  IntegrationSettings,
  JournalEntry,
  OpeningBalanceSet,
  PaymentCheckoutIntent,
  PeriodLock,
  ProfitAndLossReport,
  BalanceSheetReport,
  CashFlowReport,
  FinanceDashboard,
  SalesOverview,
  PurchaseOverview,
  InventoryOverview,
  InventoryAdminOverview,
  InventoryLocation,
  InventoryCategory,
  InventoryCatalogItem,
  InventoryAuthorization,
  InventoryEmployeeOption,
  InventoryLot,
  InventoryMasterMixLot,
  InventoryMasterMixLotDetail,
  InventoryDnaSample,
  InventoryDnaSampleLookups,
  InventoryItemLotSummary,
  InventoryItemLotDetail,
  InventoryItemLotBatchDetail,
  InventoryLotDocument,
  InventoryLotDocumentPdf,
  InventoryPublicKit,
  InventoryLotExpense,
  InventoryLotPrint,
  InventoryMovement,
  InventoryPlasticMovement,
  InventoryPlasticStock,
  InventoryInstrument,
  InventoryPublicScanPayload,
  InventoryPublicIssueResult,
  InventoryPublicPlasticIssueBatchResult,
  InventoryPublicPlasticIssueResult,
  InventoryPublicTransferResult,
  InventoryLotTransferResult,
  InventoryPreLot,
  InventoryStorageArea,
  InventoryStorageKind,
  InventoryCentralQr,
  InventoryCentralQrPrint,
  InventoryLabActivity,
  InventoryLabGelChart,
  InventoryLabGelComponentKey,
  InventoryLabManualUsageResult,
  InventoryLabRecipe,
  InventoryLabUsageResult,
  InventoryPublicLabCatalogItem,
  InventoryPublicPcrStock,
  InventoryPublicAddItemLookup,
  InventoryPublicAddItemOptions,
  InventoryPublicAddItemResult,
  InventoryUserAddedItem,
  InventoryDistilledWaterOverview,
  InventoryDistilledWaterStock,
  InventoryDistilledWaterSubmitResult,
  InventoryPcrTestingType,
  InventoryStorageGuideLookup,
  InventoryLogsBundle,
  InventoryLogsExcelExport,
  InventorySopFolder,
  InventorySopFile,
  InventorySopFileContent,
  InventoryAlert,
  InventoryAlertLogEntry,
  InventoryAdminDashboard,
  InventoryAuditExport,
  InventoryReportsBundle,
  ReportCatalogItem,
  NamedAmountRow,
  AgingReport,
  InvoiceDetailRow,
  PoStatusRow,
  BankingReconSummaryRow,
  ActivityRow,
  TaxSummaryReport,
  TrialBalance,
  TdsDeductionRow,
  VendorBill,
  VendorCredit,
  VendorPayment,
  VendorQuote,
  Grievance,
  GrievanceCounts,
  GrievanceDetail,
  GrievanceHandler,
  GrievanceUploadSession,
  HealthData,
  Holiday,
  CompanyPolicy,
  HrPolicy,
  LeaveApplication,
  LeavePresenceBoardData,
  LeaveAllocation,
  LeaveBalance,
  LeaveColleague,
  LeaveProjectOption,
  LeavePolicy,
  LeaveType,
  MeData,
  MySchedule,
  NamedEntity,
  OrganizationSettings,
  PaymentDetails,
  PolicyAcknowledgementReport,
  PayrollPreErpMonth,
  PayrollRun,
  PayrollRunDetail,
  ReportsOverview,
  Role,
  SalarySlip,
  SalarySlipDetail,
  PayslipPlaygroundPreview,
  PayslipPlaygroundPreviewInput,
  PayslipPlaygroundSeed,
  Shift,
  ShiftAssignment,
  WorkWeek,
  WeeklyWorkBoard,
  WorkOverview,
  WorkBoard,
  WorkPrioritiesQueue,
  WorkPrioritiesApproved,
  WorkAnalytics,
  MonthlyWorkReportDetail,
  MonthlyWorkReportPeriods,
  MonthlyWorkReportPerson,
  WorkSettings,
  WorkPriority,
  WorkProject,
  EmployeeWorkProjects,
  MyProjectSummary,
  LeadProjectDesk,
  LeadDailyWorkBoard,
  LeadPermissionsBoard,
  ProjectStatusUpdate,
  ProjectUpdateTopic,
  ProjectPlan,
  ProjectGoal,
  ProjectGoalListItem,
  ProjectMilestone,
  ProjectMilestoneListItem,
  MilestoneHistoryEntry,
  WorkProjectMember,
  WorkProjectPastMember,
  WorkDayBoard,
  WorkHistoryMonth,
  WeeklyWorkUpdateBoard,
  WeeklyWorkUpdateUploadSession,
  JcPptEmployeeBoard,
  JcPptUploadSession,
  JcPptCsoBoard,
  JcPptGmBoard,
  JcPptConsumeResult,
  WeeklyPptConsumeResult,
  WeeklyPptAdminBoard,
  WeeklyPptGmShares,
  NotificationItem,
  WorkPermission,
  WorkPermissionMine,
  CompOffWork,
  CompOffAdjustment,
  CompOffEligibleLeave,
  ShiftChangeRequest,
  PptUploadConcern,
  QmsAssignment,
  QmsDepartment,
  QmsDocumentDetail,
  QmsDocumentLifecycleStatus,
  QmsDocumentListItem,
  QmsDocumentType,
  QmsFormIssue,
  QmsFile,
  QmsCompletedAudit,
  QmsUploadedDocument,
  QmsCompletedAuditList,
  QmsFileDocument,
  QmsViewTarget,
  QmsControlledDocument,
  QmsFormTemplate,
  QmsEmployeeOption,
  QmsMemorandumEmployee,
  QmsMyAccess,
  QmsDocumentVersion,
  QmsStorageDownloadSession,
  QmsStorageObjectSummary,
  QmsStorageUploadSession,
  QmsSubmission,
  QmsSubmissionKind,
  QmsSubmissionStatus,
} from '@/types/api';

/** Single in-flight refresh so parallel 401s (e.g. unread-count poll) share one refresh. */
let accessTokenRefresh: Promise<string | null> | null = null;

async function refreshBrowserAccessToken(): Promise<string | null> {
  if (!accessTokenRefresh) {
    accessTokenRefresh = (async () => {
      try {
        const session = await refreshHrSession();
        return session?.accessToken ?? null;
      } catch {
        return null;
      } finally {
        accessTokenRefresh = null;
      }
    })();
  }
  return accessTokenRefresh;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: clientEnv.apiUrl,
  prepareHeaders: (headers, { getState }) => {
    const token =
      (getState() as { auth: { accessToken: string | null } }).auth.accessToken ??
      readHrAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status !== 401) {
    return result;
  }

  const auth = (api.getState() as { auth: { accessToken: string | null; user: unknown } }).auth;
  if (!auth.accessToken && !auth.user && !readHrAccessToken()) {
    return result;
  }

  const nextToken = await refreshBrowserAccessToken();
  if (!nextToken) {
    api.dispatch(clearPermissions());
    api.dispatch(clearSession());
    return result;
  }

  api.dispatch(setAccessToken(nextToken));
  result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401) {
    api.dispatch(clearPermissions());
    api.dispatch(clearSession());
  }
  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Me',
    'Employees',
    'Companies',
    'Payroll',
    'PayrollRuns',
    'Departments',
    'Designations',
    'Roles',
    'Settings',
    'Audit',
    'LeaveTypes',
    'LeavePolicies',
    'LeaveBalances',
    'LeaveAllocations',
    'LeaveApplications',
    'Holidays',
    'Attendance',
    'AttendanceImports',
    'Shifts',
    'WorkWeeks',
    'MySchedule',
    'Grievances',
    'Policies',
    'Notifications',
    'Reports',
    'WorkPermissions',
    'CompOffWork',
    'ShiftChanges',
    'Work',
    'DirectoryEditRequests',
    'FinanceSetup',
    'FinanceOrganization',
    'FinanceAccounts',
    'FinanceTax',
    'FinanceCustomers',
    'FinanceVendors',
    'FinanceOrgGstProfiles',
    'FinanceOrgAddresses',
    'FinanceOrgOfficers',
    'FinanceVendorRegistration',
    'FinanceItems',
    'FinanceSeries',
    'FinanceIndents',
    'FinanceRfqs',
    'FinanceQuotes',
    'FinancePurchaseOrders',
    'FinanceReceipts',
    'FinanceBills',
    'FinancePayments',
    'FinanceCredits',
    'FinanceSalesQuotes',
    'FinanceSalesOrders',
    'FinanceDeliveryNotes',
    'FinanceInvoices',
    'FinanceCustomerPayments',
    'FinanceCreditNotes',
    'FinanceExpenseCategories',
    'FinanceExpenses',
    'FinanceExpenseClaims',
    'FinanceReimbursements',
    'FinanceJournals',
    'FinanceLedger',
    'FinanceTrialBalance',
    'FinancePeriodLocks',
    'FinanceOpeningBalances',
    'FinanceBankAccounts',
    'FinanceBankTransactions',
    'FinanceBankReconciliations',
    'FinanceGst',
    'FinanceIntegrations',
    'FinanceReports',
    'InventoryOverview',
    'InventoryLocations',
    'InventoryCategories',
    'InventoryCatalog',
    'InventoryAuthorizations',
    'InventoryLots',
    'InventoryMasterMix',
    'InventoryPreLots',
    'InventoryUserAdded',
    'InventoryDistilledWater',
    'InventoryPlastic',
    'InventoryInstruments',
    'InventoryCentralQrs',
    'InventoryStorage',
    'InventoryLab',
    'InventorySops',
    'InventoryAlerts',
    'HrInvoices',
    'QmsAssignments',
    'QmsDepartments',
    'QmsDocumentTypes',
    'QmsDocuments',
    'QmsForms',
    'QmsMyAccess',
    'QmsStorageObjects',
    'QmsSubmissions',
    'QmsVersions',
  ],
  endpoints: (builder) => ({
    getHealth: builder.query<ApiSuccess<HealthData>, void>({
      query: () => '/health',
    }),
    getMe: builder.query<ApiSuccess<MeData>, void>({
      query: () => '/api/v1/me',
      providesTags: ['Me'],
    }),
    requestPasswordReset: builder.mutation<ApiSuccess<{ sent: true }>, { email: string }>({
      query: (body) => ({
        url: '/api/v1/auth/forgot-password',
        method: 'POST',
        body,
      }),
    }),
    getEmployees: builder.query<
      ApiSuccess<Employee[]>,
      { q?: string; status?: 'active' | 'inactive' } | void
    >({
      query: (arg) => ({
        url: '/api/v1/employees',
        params:
          arg && typeof arg === 'object'
            ? {
                ...(arg.q ? { q: arg.q } : {}),
                ...(arg.status ? { status: arg.status } : {}),
              }
            : undefined,
      }),
      providesTags: ['Employees'],
    }),
    getEmployee: builder.query<ApiSuccess<Employee>, string>({
      query: (id) => `/api/v1/employees/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Employees', id }],
    }),
    createEmployee: builder.mutation<
      ApiSuccess<Employee>,
      {
        employeeCode: string;
        fullName: string;
        email: string;
        phone?: string;
        departmentId?: string;
        designationId?: string;
        joiningDate: string;
        employmentType: Employee['employmentType'];
        gender?: Employee['gender'];
        password: string;
        emailVerificationToken: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/employees', method: 'POST', body }),
      invalidatesTags: ['Employees', 'Designations', 'Notifications'],
    }),
    sendWorkEmailOtp: builder.mutation<ApiSuccess<{ sent: true }>, { email: string }>({
      query: (body) => ({ url: '/api/v1/employees/email-otp', method: 'POST', body }),
    }),
    verifyWorkEmailOtp: builder.mutation<
      ApiSuccess<{ email: string; emailVerificationToken: string }>,
      { email: string; code: string }
    >({
      query: (body) => ({ url: '/api/v1/employees/email-otp/verify', method: 'POST', body }),
    }),
    updateEmployee: builder.mutation<
      ApiSuccess<Employee>,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/employees/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Employees', 'Designations', 'Notifications'],
    }),
    updateEmployeeRoles: builder.mutation<ApiSuccess<Employee>, { id: string; roleIds: string[] }>({
      query: ({ id, roleIds }) => ({
        url: `/api/v1/employees/${id}/roles`,
        method: 'PATCH',
        body: { roleIds },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Employees', id },
        'Employees',
        'Notifications',
      ],
    }),
    updateEmployeeCompany: builder.mutation<
      ApiSuccess<Employee>,
      { id: string; companyId: string }
    >({
      query: ({ id, companyId }) => ({
        url: `/api/v1/employees/${id}/company`,
        method: 'PATCH',
        body: { companyId },
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Employees', id },
        'Employees',
        'Notifications',
      ],
    }),
    deactivateEmployee: builder.mutation<ApiSuccess<Employee>, string>({
      query: (id) => ({ url: `/api/v1/employees/${id}/deactivate`, method: 'POST' }),
      invalidatesTags: ['Employees', 'Notifications'],
    }),
    activateEmployee: builder.mutation<ApiSuccess<Employee>, string>({
      query: (id) => ({ url: `/api/v1/employees/${id}/activate`, method: 'POST' }),
      invalidatesTags: ['Employees', 'Notifications'],
    }),
    deleteEmployee: builder.mutation<ApiSuccess<{ deleted: boolean }>, string>({
      query: (id) => ({ url: `/api/v1/employees/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Employees', 'Notifications'],
    }),
    getEmployeeAudit: builder.query<ApiSuccess<AuditLog[]>, string>({
      query: (id) => `/api/v1/employees/${id}/audit`,
      providesTags: ['Audit'],
    }),
    getEmployeePayroll: builder.query<ApiSuccess<EmployeePayroll>, string>({
      query: (id) => `/api/v1/employees/${id}/payroll`,
      providesTags: (_result, _error, id) => [{ type: 'Payroll', id }],
    }),
    saveEmployeeCompensation: builder.mutation<
      ApiSuccess<Compensation>,
      { id: string; body: Record<string, number | string> }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/employees/${id}/compensation`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Payroll', id }],
    }),
    saveEmployeePayment: builder.mutation<
      ApiSuccess<PaymentDetails>,
      {
        id: string;
        body: { pan?: string; bankAccountNumber?: string; bankName?: string; ifsc?: string };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/employees/${id}/payment`, method: 'PUT', body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Payroll', id },
        'DirectoryEditRequests',
      ],
    }),
    getDirectoryEditRequests: builder.query<
      ApiSuccess<DirectoryEditRequest[]>,
      { status?: DirectoryEditRequestStatus } | void
    >({
      query: (arg) => ({
        url: '/api/v1/directory-edit-requests',
        params: arg && 'status' in arg && arg.status ? { status: arg.status } : undefined,
      }),
      providesTags: ['DirectoryEditRequests'],
    }),
    getDirectoryEditRequestForEmployee: builder.query<
      ApiSuccess<DirectoryEditRequestForEmployee>,
      string
    >({
      query: (employeeId) => `/api/v1/directory-edit-requests/for-employee/${employeeId}`,
      providesTags: (_result, _error, employeeId) => [
        'DirectoryEditRequests',
        { type: 'DirectoryEditRequests', id: employeeId },
      ],
    }),
    createDirectoryEditRequest: builder.mutation<
      ApiSuccess<DirectoryEditRequest>,
      { targetEmployeeId: string; reason: string; fieldHints?: string | null }
    >({
      query: (body) => ({ url: '/api/v1/directory-edit-requests', method: 'POST', body }),
      invalidatesTags: ['DirectoryEditRequests', 'Notifications'],
    }),
    approveDirectoryEditRequest: builder.mutation<
      ApiSuccess<DirectoryEditRequest>,
      { id: string; body?: { note?: string | null; unlockHours?: number } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/directory-edit-requests/${id}/approve`,
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: ['DirectoryEditRequests', 'Notifications', 'Employees'],
    }),
    rejectDirectoryEditRequest: builder.mutation<
      ApiSuccess<DirectoryEditRequest>,
      { id: string; body?: { note?: string | null } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/directory-edit-requests/${id}/reject`,
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: ['DirectoryEditRequests', 'Notifications'],
    }),
    cancelDirectoryEditRequest: builder.mutation<ApiSuccess<DirectoryEditRequest>, string>({
      query: (id) => ({ url: `/api/v1/directory-edit-requests/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['DirectoryEditRequests', 'Notifications'],
    }),
    fulfillDirectoryEditRequest: builder.mutation<ApiSuccess<DirectoryEditRequest>, string>({
      query: (id) => ({ url: `/api/v1/directory-edit-requests/${id}/fulfill`, method: 'POST' }),
      invalidatesTags: ['DirectoryEditRequests', 'Employees', 'Notifications'],
    }),
    getEmployeeWorkWeek: builder.query<ApiSuccess<WorkWeek[]>, string>({
      query: (id) => `/api/v1/employees/${id}/work-week`,
      providesTags: (_result, _error, id) => [{ type: 'WorkWeeks', id }],
    }),
    saveEmployeeWorkWeek: builder.mutation<
      ApiSuccess<WorkWeek>,
      { id: string; body: { pattern: WorkWeek['pattern']; effectiveFrom: string } }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/employees/${id}/work-week`, method: 'PUT', body }),
      invalidatesTags: (_result, _error, { id }) => [{ type: 'WorkWeeks', id }, 'MySchedule'],
    }),
    deleteEmployeeWorkWeek: builder.mutation<
      ApiSuccess<{ id: string }>,
      { employeeId: string; weekId: string }
    >({
      query: ({ employeeId, weekId }) => ({
        url: `/api/v1/employees/${employeeId}/work-week/${weekId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: 'WorkWeeks', id: employeeId },
        'MySchedule',
      ],
    }),
    getCompanies: builder.query<ApiSuccess<Company[]>, void>({
      query: () => '/api/v1/companies',
      providesTags: ['Companies'],
    }),
    createCompany: builder.mutation<ApiSuccess<Company>, { name: string; address: string }>({
      query: (body) => ({ url: '/api/v1/companies', method: 'POST', body }),
      invalidatesTags: ['Companies'],
    }),
    updateCompany: builder.mutation<
      ApiSuccess<Company>,
      { id: string; body: { name?: string; address?: string; status?: 'active' | 'inactive' } }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/companies/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Companies', 'Employees'],
    }),
    createCompanyLogo: builder.mutation<
      ApiSuccess<CompanyLogoUpload>,
      { id: string; fileName: string; contentType: string; sizeBytes: number }
    >({
      query: ({ id, ...body }) => ({ url: `/api/v1/companies/${id}/logo`, method: 'POST', body }),
    }),

    getFinanceSetup: builder.query<ApiSuccess<FinanceSetupChecklist>, void>({
      query: () => '/api/v1/finance/setup',
      providesTags: ['FinanceSetup'],
    }),
    getFinanceOrganization: builder.query<ApiSuccess<FinanceOrganization>, void>({
      query: () => '/api/v1/finance/organization',
      providesTags: ['FinanceOrganization'],
    }),
    updateFinanceOrganization: builder.mutation<
      ApiSuccess<FinanceOrganization>,
      Partial<FinanceOrganization> & { markSetupComplete?: boolean }
    >({
      query: (body) => ({ url: '/api/v1/finance/organization', method: 'PATCH', body }),
      invalidatesTags: ['FinanceOrganization', 'FinanceSetup'],
    }),
    getFinanceAccounts: builder.query<ApiSuccess<FinanceAccount[]>, void>({
      query: () => '/api/v1/finance/accounts',
      providesTags: ['FinanceAccounts'],
    }),
    createFinanceAccount: builder.mutation<
      ApiSuccess<FinanceAccount>,
      { code: string; name: string; accountType: FinanceAccount['accountType']; sortOrder?: number }
    >({
      query: (body) => ({ url: '/api/v1/finance/accounts', method: 'POST', body }),
      invalidatesTags: ['FinanceAccounts', 'FinanceSetup'],
    }),
    updateFinanceAccount: builder.mutation<
      ApiSuccess<FinanceAccount>,
      { id: string; body: { name?: string; isActive?: boolean; sortOrder?: number } }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/accounts/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceAccounts'],
    }),
    getFinanceTaxRates: builder.query<ApiSuccess<FinanceTaxRate[]>, void>({
      query: () => '/api/v1/finance/tax-rates',
      providesTags: ['FinanceTax'],
    }),
    getFinanceTaxGroups: builder.query<ApiSuccess<FinanceTaxGroup[]>, void>({
      query: () => '/api/v1/finance/tax-groups',
      providesTags: ['FinanceTax'],
    }),
    getFinanceTdsRates: builder.query<ApiSuccess<FinanceTdsRate[]>, void>({
      query: () => '/api/v1/finance/tds-rates',
      providesTags: ['FinanceTax'],
    }),
    getFinanceCustomers: builder.query<ApiSuccess<FinanceCustomer[]>, void>({
      query: () => '/api/v1/finance/customers',
      providesTags: ['FinanceCustomers'],
    }),
    createFinanceCustomer: builder.mutation<
      ApiSuccess<FinanceCustomer>,
      {
        displayName: string;
        companyName?: string;
        email?: string | null;
        phone?: string | null;
        gstin?: string | null;
        pan?: string | null;
        stateCode?: string | null;
        stateName?: string | null;
        billingAddress?: string;
        shippingAddress?: string;
        billingLine1?: string;
        billingLine2?: string;
        billingCity?: string;
        billingPostalCode?: string;
        billingCountry?: string;
        shippingLine1?: string;
        shippingLine2?: string;
        shippingCity?: string;
        shippingStateCode?: string | null;
        shippingStateName?: string | null;
        shippingPostalCode?: string;
        shippingCountry?: string;
        shipToContactName?: string;
        shipToCompanyName?: string;
        paymentTermsDays?: number;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/customers', method: 'POST', body }),
      invalidatesTags: ['FinanceCustomers', 'FinanceSetup'],
    }),
    updateFinanceCustomer: builder.mutation<
      ApiSuccess<FinanceCustomer>,
      { id: string; body: Partial<FinanceCustomer> }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/customers/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceCustomers'],
    }),
    getFinanceCustomerHistory: builder.query<ApiSuccess<FinanceCustomerChangeHistory[]>, string>({
      query: (id) => `/api/v1/finance/customers/${id}/history`,
    }),
    lookupFinanceGstin: builder.mutation<ApiSuccess<GstinLookupResult>, { gstin: string }>({
      query: (body) => ({ url: '/api/v1/finance/gstin-lookup', method: 'POST', body }),
    }),
    getFinanceVendors: builder.query<ApiSuccess<FinanceVendor[]>, void>({
      query: () => '/api/v1/finance/vendors',
      providesTags: ['FinanceVendors'],
    }),
    createFinanceVendor: builder.mutation<
      ApiSuccess<FinanceVendor>,
      {
        displayName: string;
        companyName?: string;
        email?: string | null;
        phone?: string | null;
        gstin?: string | null;
        pan?: string | null;
        stateCode?: string | null;
        stateName?: string | null;
        billingAddress?: string;
        paymentTermsDays?: number;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/vendors', method: 'POST', body }),
      invalidatesTags: ['FinanceVendors', 'FinanceSetup'],
    }),
    updateFinanceVendor: builder.mutation<
      ApiSuccess<FinanceVendor>,
      { id: string; body: Partial<FinanceVendor> }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/vendors/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceVendors'],
    }),
    deleteFinanceVendor: builder.mutation<
      ApiSuccess<{ id: string; mode: 'deleted' | 'deactivated' }>,
      string
    >({
      query: (id) => ({ url: `/api/v1/finance/vendors/${id}`, method: 'DELETE' }),
      invalidatesTags: ['FinanceVendors', 'FinanceSetup', 'FinanceVendorRegistration'],
    }),
    getFinanceOrgGstProfiles: builder.query<ApiSuccess<FinanceOrgGstProfile[]>, void>({
      query: () => '/api/v1/finance/org/gst-profiles',
      providesTags: ['FinanceOrgGstProfiles'],
    }),
    createFinanceOrgGstProfile: builder.mutation<
      ApiSuccess<FinanceOrgGstProfile>,
      Partial<FinanceOrgGstProfile> & { gstin: string; fiscalYearStartMonth?: number }
    >({
      query: (body) => ({ url: '/api/v1/finance/org/gst-profiles', method: 'POST', body }),
      invalidatesTags: ['FinanceOrgGstProfiles', 'FinanceOrganization', 'FinanceOrgOfficers'],
    }),
    updateFinanceOrgGstProfile: builder.mutation<
      ApiSuccess<FinanceOrgGstProfile>,
      { id: string; body: Partial<FinanceOrgGstProfile> & { fiscalYearStartMonth?: number } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/org/gst-profiles/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceOrgGstProfiles', 'FinanceOrganization'],
    }),
    createFinanceOrgGstProfileLogo: builder.mutation<
      ApiSuccess<FinanceSignedUpload>,
      { id: string; fileName: string; contentType: string; sizeBytes: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/finance/org/gst-profiles/${id}/logo-upload`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceOrgGstProfiles'],
    }),
    getFinanceOrgAddresses: builder.query<ApiSuccess<FinanceOrgAddress[]>, void>({
      query: () => '/api/v1/finance/org/addresses',
      providesTags: ['FinanceOrgAddresses'],
    }),
    createFinanceOrgAddress: builder.mutation<
      ApiSuccess<FinanceOrgAddress>,
      Partial<FinanceOrgAddress> & { line1: string }
    >({
      query: (body) => ({ url: '/api/v1/finance/org/addresses', method: 'POST', body }),
      invalidatesTags: ['FinanceOrgAddresses'],
    }),
    updateFinanceOrgAddress: builder.mutation<
      ApiSuccess<FinanceOrgAddress>,
      { id: string; body: Partial<FinanceOrgAddress> }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/org/addresses/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceOrgAddresses'],
    }),
    getFinanceOrgEmployeeOptions: builder.query<ApiSuccess<FinanceEmployeeOption[]>, void>({
      query: () => '/api/v1/finance/org/employee-options',
      providesTags: ['Employees'],
    }),
    getFinanceOrgOfficers: builder.query<
      ApiSuccess<FinanceOrgOfficer[]>,
      { orgGstProfileId?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/finance/org/officers',
        params:
          arg && typeof arg === 'object' && arg.orgGstProfileId
            ? { orgGstProfileId: arg.orgGstProfileId }
            : undefined,
      }),
      providesTags: ['FinanceOrgOfficers'],
    }),
    createFinanceOrgOfficer: builder.mutation<
      ApiSuccess<FinanceOrgOfficer>,
      Partial<FinanceOrgOfficer> & { fullName: string; orgGstProfileId?: string | null }
    >({
      query: (body) => ({ url: '/api/v1/finance/org/officers', method: 'POST', body }),
      invalidatesTags: ['FinanceOrgOfficers'],
    }),
    updateFinanceOrgOfficer: builder.mutation<
      ApiSuccess<FinanceOrgOfficer>,
      { id: string; body: Partial<FinanceOrgOfficer> }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/org/officers/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceOrgOfficers'],
    }),
    getFinanceVendorRegistration: builder.query<ApiSuccess<FinanceVendorRegistration>, string>({
      query: (id) => `/api/v1/finance/vendors/${id}/registration`,
      providesTags: (_r, _e, id) => [{ type: 'FinanceVendorRegistration', id }],
    }),
    createFinanceVendorRegistration: builder.mutation<
      ApiSuccess<FinanceVendorRegistration>,
      Record<string, unknown>
    >({
      query: (body) => ({ url: '/api/v1/finance/vendors/registration', method: 'POST', body }),
      invalidatesTags: ['FinanceVendors', 'FinanceSetup', 'FinanceVendorRegistration'],
    }),
    updateFinanceVendorRegistration: builder.mutation<
      ApiSuccess<FinanceVendorRegistration>,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/vendors/${id}/registration`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, arg) => [
        'FinanceVendors',
        { type: 'FinanceVendorRegistration', id: arg.id },
      ],
    }),
    createFinanceVendorDocumentUpload: builder.mutation<
      ApiSuccess<FinanceSignedUpload & { documentType: FinanceVendorDocumentType }>,
      {
        id: string;
        documentType: FinanceVendorDocumentType;
        fileName: string;
        contentType: string;
        sizeBytes: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/finance/vendors/${id}/documents/upload`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, arg) => [{ type: 'FinanceVendorRegistration', id: arg.id }],
    }),
    getFinanceVendorPrint: builder.query<ApiSuccess<FinanceVendorPrintPayload>, string>({
      query: (id) => `/api/v1/finance/vendors/${id}/print`,
    }),
    getFinanceItems: builder.query<ApiSuccess<FinanceItem[]>, void>({
      query: () => '/api/v1/finance/items',
      providesTags: ['FinanceItems'],
    }),
    createFinanceItem: builder.mutation<
      ApiSuccess<FinanceItem>,
      {
        code: string;
        name: string;
        itemType: 'goods' | 'service';
        hsnSac?: string | null;
        unit?: string;
        saleRate?: number;
        purchaseRate?: number;
        incomeAccountId?: string | null;
        expenseAccountId?: string | null;
        taxGroupId?: string | null;
        description?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/items', method: 'POST', body }),
      invalidatesTags: ['FinanceItems', 'FinanceSetup'],
    }),
    updateFinanceItem: builder.mutation<
      ApiSuccess<FinanceItem>,
      { id: string; body: Partial<FinanceItem> }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/items/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceItems'],
    }),
    getFinanceNumberSeries: builder.query<ApiSuccess<FinanceNumberSeries[]>, void>({
      query: () => '/api/v1/finance/number-series',
      providesTags: ['FinanceSeries'],
    }),
    updateFinanceNumberSeries: builder.mutation<
      ApiSuccess<FinanceNumberSeries>,
      {
        id: string;
        body: Partial<
          Pick<FinanceNumberSeries, 'prefix' | 'padLength' | 'nextNumber' | 'resetYearly'>
        >;
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/number-series/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceSeries'],
    }),

    getFinanceIndents: builder.query<ApiSuccess<PurchaseIndent[]>, void>({
      query: () => '/api/v1/finance/indents',
      providesTags: ['FinanceIndents'],
    }),
    getFinanceIndent: builder.query<ApiSuccess<PurchaseIndent>, string>({
      query: (id) => `/api/v1/finance/indents/${id}`,
      providesTags: ['FinanceIndents'],
    }),
    createFinanceIndent: builder.mutation<
      ApiSuccess<PurchaseIndent>,
      {
        departmentId?: string | null;
        requiredDate?: string | null;
        priority?: PurchaseIndent['priority'];
        purpose: string;
        justification?: string;
        lines: {
          itemId?: string | null;
          description: string;
          quantity: number;
          unit?: string;
          estimatedRate: number;
        }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/indents', method: 'POST', body }),
      invalidatesTags: ['FinanceIndents'],
    }),
    updateFinanceIndent: builder.mutation<
      ApiSuccess<PurchaseIndent>,
      {
        id: string;
        body: {
          departmentId?: string | null;
          requiredDate?: string | null;
          priority?: PurchaseIndent['priority'];
          purpose?: string;
          justification?: string;
          lines?: {
            itemId?: string | null;
            description: string;
            quantity: number;
            unit?: string;
            estimatedRate: number;
          }[];
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/indents/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceIndents'],
    }),
    submitFinanceIndent: builder.mutation<ApiSuccess<PurchaseIndent>, string>({
      query: (id) => ({ url: `/api/v1/finance/indents/${id}/submit`, method: 'POST' }),
      invalidatesTags: ['FinanceIndents'],
    }),
    decideFinanceIndent: builder.mutation<
      ApiSuccess<PurchaseIndent>,
      { id: string; body: { decision: 'approve' | 'reject'; comment?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/indents/${id}/decide`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceIndents'],
    }),

    getFinanceRfqs: builder.query<ApiSuccess<Rfq[]>, void>({
      query: () => '/api/v1/finance/rfqs',
      providesTags: ['FinanceRfqs'],
    }),
    getFinanceRfq: builder.query<ApiSuccess<Rfq>, string>({
      query: (id) => `/api/v1/finance/rfqs/${id}`,
      providesTags: ['FinanceRfqs'],
    }),
    createFinanceRfqFromIndent: builder.mutation<
      ApiSuccess<Rfq>,
      { indentId: string; vendorIds: string[]; title?: string; notes?: string }
    >({
      query: (body) => ({ url: '/api/v1/finance/rfqs/from-indent', method: 'POST', body }),
      invalidatesTags: ['FinanceRfqs', 'FinanceIndents'],
    }),
    closeFinanceRfq: builder.mutation<ApiSuccess<Rfq>, string>({
      query: (id) => ({ url: `/api/v1/finance/rfqs/${id}/close`, method: 'POST' }),
      invalidatesTags: ['FinanceRfqs', 'FinanceQuotes'],
    }),

    getFinanceRfqQuotes: builder.query<ApiSuccess<VendorQuote[]>, string>({
      query: (rfqId) => `/api/v1/finance/rfqs/${rfqId}/quotes`,
      providesTags: ['FinanceQuotes'],
    }),
    createFinanceVendorQuote: builder.mutation<
      ApiSuccess<VendorQuote>,
      {
        rfqId: string;
        body: {
          vendorId: string;
          quoteDate?: string;
          deliveryDays?: number;
          shippingAmount?: number;
          notes?: string;
          lines: {
            rfqLineId?: string | null;
            description: string;
            quantity: number;
            unit?: string;
            rate: number;
            taxPercent: number;
          }[];
        };
      }
    >({
      query: ({ rfqId, body }) => ({
        url: `/api/v1/finance/rfqs/${rfqId}/quotes`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceQuotes', 'FinanceRfqs'],
    }),
    selectFinanceVendorQuote: builder.mutation<ApiSuccess<VendorQuote>, string>({
      query: (id) => ({ url: `/api/v1/finance/vendor-quotes/${id}/select`, method: 'POST' }),
      invalidatesTags: ['FinanceQuotes', 'FinanceRfqs'],
    }),

    getFinancePurchaseOrders: builder.query<ApiSuccess<PurchaseOrder[]>, void>({
      query: () => '/api/v1/finance/purchase-orders',
      providesTags: ['FinancePurchaseOrders'],
    }),
    getFinancePurchaseOrder: builder.query<ApiSuccess<PurchaseOrder>, string>({
      query: (id) => `/api/v1/finance/purchase-orders/${id}`,
      providesTags: ['FinancePurchaseOrders'],
    }),
    getFinancePurchaseOrderPrint: builder.query<ApiSuccess<PurchaseOrderPrint>, string>({
      query: (id) => `/api/v1/finance/purchase-orders/${id}/print`,
    }),
    createFinancePurchaseOrder: builder.mutation<
      ApiSuccess<PurchaseOrder>,
      {
        vendorId: string;
        indentId?: string | null;
        rfqId?: string | null;
        vendorQuoteId?: string | null;
        orderDate?: string;
        expectedDelivery?: string | null;
        billingAddress?: string;
        deliveryAddress?: string;
        paymentTermsDays?: number;
        notes?: string;
        lines: {
          itemId?: string | null;
          description: string;
          quantity: number;
          unit?: string;
          rate: number;
          taxPercent: number;
        }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/purchase-orders', method: 'POST', body }),
      invalidatesTags: ['FinancePurchaseOrders', 'FinanceIndents'],
    }),
    createFinancePurchaseOrderFromQuote: builder.mutation<
      ApiSuccess<PurchaseOrder>,
      {
        quoteId: string;
        orderDate?: string;
        expectedDelivery?: string | null;
        billingAddress?: string;
        deliveryAddress?: string;
        paymentTermsDays?: number;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: '/api/v1/finance/purchase-orders/from-quote',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinancePurchaseOrders', 'FinanceQuotes', 'FinanceRfqs', 'FinanceIndents'],
    }),
    approveFinancePurchaseOrder: builder.mutation<ApiSuccess<PurchaseOrder>, string>({
      query: (id) => ({ url: `/api/v1/finance/purchase-orders/${id}/approve`, method: 'POST' }),
      invalidatesTags: ['FinancePurchaseOrders'],
    }),
    issueFinancePurchaseOrder: builder.mutation<ApiSuccess<PurchaseOrder>, string>({
      query: (id) => ({ url: `/api/v1/finance/purchase-orders/${id}/issue`, method: 'POST' }),
      invalidatesTags: ['FinancePurchaseOrders'],
    }),

    getFinanceReceipts: builder.query<ApiSuccess<PurchaseReceipt[]>, void>({
      query: () => '/api/v1/finance/receipts',
      providesTags: ['FinanceReceipts'],
    }),
    getFinanceReceipt: builder.query<ApiSuccess<PurchaseReceipt>, string>({
      query: (id) => `/api/v1/finance/receipts/${id}`,
      providesTags: ['FinanceReceipts'],
    }),
    createFinanceReceipt: builder.mutation<
      ApiSuccess<PurchaseReceipt>,
      {
        purchaseOrderId: string;
        receiptDate?: string;
        notes?: string;
        lines: { purchaseOrderLineId: string; quantityReceived: number; description?: string }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/receipts', method: 'POST', body }),
      invalidatesTags: ['FinanceReceipts', 'FinancePurchaseOrders'],
    }),
    postFinanceReceipt: builder.mutation<ApiSuccess<PurchaseReceipt>, string>({
      query: (id) => ({ url: `/api/v1/finance/receipts/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceReceipts', 'FinancePurchaseOrders'],
    }),

    getFinanceBills: builder.query<ApiSuccess<VendorBill[]>, void>({
      query: () => '/api/v1/finance/bills',
      providesTags: ['FinanceBills'],
    }),
    getFinanceBill: builder.query<ApiSuccess<VendorBill>, string>({
      query: (id) => `/api/v1/finance/bills/${id}`,
      providesTags: ['FinanceBills'],
    }),
    createFinanceBill: builder.mutation<
      ApiSuccess<VendorBill>,
      {
        purchaseOrderId: string;
        receiptId?: string | null;
        billDate?: string;
        dueDate?: string | null;
        vendorInvoiceNumber?: string | null;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/bills/from-purchase-order', method: 'POST', body }),
      invalidatesTags: ['FinanceBills', 'FinancePurchaseOrders'],
    }),
    postFinanceBill: builder.mutation<ApiSuccess<VendorBill>, string>({
      query: (id) => ({ url: `/api/v1/finance/bills/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceBills', 'FinancePurchaseOrders'],
    }),

    getFinancePayments: builder.query<ApiSuccess<VendorPayment[]>, void>({
      query: () => '/api/v1/finance/payments',
      providesTags: ['FinancePayments'],
    }),
    getFinancePayment: builder.query<ApiSuccess<VendorPayment>, string>({
      query: (id) => `/api/v1/finance/payments/${id}`,
      providesTags: ['FinancePayments'],
    }),
    createFinancePayment: builder.mutation<
      ApiSuccess<VendorPayment>,
      {
        vendorId: string;
        paymentDate?: string;
        amount: number;
        bankAccountId?: string | null;
        method?: string;
        reference?: string;
        notes?: string;
        allocations: { billId: string; amount: number }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/payments', method: 'POST', body }),
      invalidatesTags: ['FinancePayments', 'FinanceBills'],
    }),
    postFinancePayment: builder.mutation<ApiSuccess<VendorPayment>, string>({
      query: (id) => ({ url: `/api/v1/finance/payments/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinancePayments', 'FinanceBills'],
    }),

    getFinanceVendorCredits: builder.query<ApiSuccess<VendorCredit[]>, void>({
      query: () => '/api/v1/finance/vendor-credits',
      providesTags: ['FinanceCredits'],
    }),
    getFinanceVendorCredit: builder.query<ApiSuccess<VendorCredit>, string>({
      query: (id) => `/api/v1/finance/vendor-credits/${id}`,
      providesTags: ['FinanceCredits'],
    }),
    createFinanceVendorCredit: builder.mutation<
      ApiSuccess<VendorCredit>,
      {
        vendorId: string;
        billId?: string | null;
        creditDate?: string;
        reason?: string;
        lines: { description: string; quantity: number; rate: number; taxPercent: number }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/vendor-credits', method: 'POST', body }),
      invalidatesTags: ['FinanceCredits', 'FinanceBills'],
    }),
    postFinanceVendorCredit: builder.mutation<ApiSuccess<VendorCredit>, string>({
      query: (id) => ({ url: `/api/v1/finance/vendor-credits/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceCredits', 'FinanceBills'],
    }),

    getFinanceSalesQuotes: builder.query<ApiSuccess<SalesQuote[]>, void>({
      query: () => '/api/v1/finance/quotes',
      providesTags: ['FinanceSalesQuotes'],
    }),
    getFinanceQuoteNextNumber: builder.query<ApiSuccess<QuoteNextNumberPreview>, void>({
      query: () => '/api/v1/finance/quotes/next-number',
    }),
    getFinanceSalesQuote: builder.query<ApiSuccess<SalesQuoteDetail>, string>({
      query: (id) => `/api/v1/finance/quotes/${id}`,
      providesTags: ['FinanceSalesQuotes'],
    }),
    getFinanceSalesQuoteVersions: builder.query<ApiSuccess<SalesQuoteVersion[]>, string>({
      query: (id) => `/api/v1/finance/quotes/${id}/versions`,
      providesTags: ['FinanceSalesQuotes'],
    }),
    getFinanceSalesQuotePrint: builder.query<ApiSuccess<SalesDocumentPrint>, string>({
      query: (id) => `/api/v1/finance/quotes/${id}/print`,
    }),
    createFinanceSalesQuote: builder.mutation<
      ApiSuccess<SalesQuote>,
      {
        customerId: string;
        quoteDate?: string;
        expiryDate?: string | null;
        notes?: string;
        terms?: string;
        subject?: string;
        referenceText?: string;
        placeOfSupply?: string;
        orgGstProfileId?: string | null;
        billingAddressSnapshot?: string;
        shippingAddressSnapshot?: string;
        customerGstinSnapshot?: string | null;
        shipToName?: string;
        lines: {
          itemId?: string | null;
          description: string;
          quantity: number;
          unit?: string;
          rate: number;
          taxPercent: number;
          catalogNo?: string;
          hsnSac?: string;
        }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/quotes', method: 'POST', body }),
      invalidatesTags: ['FinanceSalesQuotes'],
    }),
    updateFinanceSalesQuote: builder.mutation<
      ApiSuccess<SalesQuote>,
      {
        id: string;
        body: {
          customerId?: string;
          quoteDate?: string;
          expiryDate?: string | null;
          notes?: string;
          terms?: string;
          subject?: string;
          referenceText?: string;
          placeOfSupply?: string;
          orgGstProfileId?: string | null;
          billingAddressSnapshot?: string;
          shippingAddressSnapshot?: string;
          customerGstinSnapshot?: string | null;
          shipToName?: string;
          changeNote?: string;
          lines?: {
            itemId?: string | null;
            description: string;
            quantity: number;
            unit?: string;
            rate: number;
            taxPercent: number;
            catalogNo?: string;
            hsnSac?: string;
          }[];
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/quotes/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceSalesQuotes'],
    }),
    emailFinanceSalesQuote: builder.mutation<
      ApiSuccess<{ sent: boolean; outcome: string; quote: SalesQuote }>,
      {
        id: string;
        body: { to: string; subject?: string; message?: string; saveEmailToCustomer?: boolean };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/quotes/${id}/email`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceSalesQuotes', 'FinanceCustomers'],
    }),
    sendFinanceSalesQuote: builder.mutation<ApiSuccess<SalesQuote>, string>({
      query: (id) => ({ url: `/api/v1/finance/quotes/${id}/send`, method: 'POST' }),
      invalidatesTags: ['FinanceSalesQuotes'],
    }),
    decideFinanceSalesQuote: builder.mutation<
      ApiSuccess<SalesQuote>,
      { id: string; decision: 'accept' | 'decline' }
    >({
      query: ({ id, decision }) => ({
        url: `/api/v1/finance/quotes/${id}/decide`,
        method: 'POST',
        body: { decision },
      }),
      invalidatesTags: ['FinanceSalesQuotes'],
    }),
    expireFinanceSalesQuote: builder.mutation<ApiSuccess<SalesQuote>, string>({
      query: (id) => ({ url: `/api/v1/finance/quotes/${id}/expire`, method: 'POST' }),
      invalidatesTags: ['FinanceSalesQuotes'],
    }),
    convertFinanceSalesQuoteToOrder: builder.mutation<ApiSuccess<SalesOrder>, string>({
      query: (id) => ({ url: `/api/v1/finance/quotes/${id}/convert-to-order`, method: 'POST' }),
      invalidatesTags: ['FinanceSalesQuotes', 'FinanceSalesOrders'],
    }),
    convertFinanceSalesQuoteToInvoice: builder.mutation<ApiSuccess<SalesInvoice>, string>({
      query: (id) => ({ url: `/api/v1/finance/quotes/${id}/convert-to-invoice`, method: 'POST' }),
      invalidatesTags: ['FinanceSalesQuotes', 'FinanceInvoices'],
    }),

    getFinanceSalesOrders: builder.query<ApiSuccess<SalesOrder[]>, void>({
      query: () => '/api/v1/finance/sales-orders',
      providesTags: ['FinanceSalesOrders'],
    }),
    getFinanceSalesOrder: builder.query<ApiSuccess<SalesOrder>, string>({
      query: (id) => `/api/v1/finance/sales-orders/${id}`,
      providesTags: ['FinanceSalesOrders'],
    }),
    createFinanceSalesOrder: builder.mutation<
      ApiSuccess<SalesOrder>,
      {
        customerId: string;
        quoteId?: string | null;
        orderDate?: string;
        expectedDelivery?: string | null;
        billingAddress?: string;
        shippingAddress?: string;
        notes?: string;
        lines: {
          itemId?: string | null;
          description: string;
          quantity: number;
          unit?: string;
          rate: number;
          taxPercent: number;
        }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/sales-orders', method: 'POST', body }),
      invalidatesTags: ['FinanceSalesOrders'],
    }),
    createFinanceSalesOrderFromQuote: builder.mutation<
      ApiSuccess<SalesOrder>,
      {
        quoteId: string;
        orderDate?: string;
        expectedDelivery?: string | null;
        billingAddress?: string;
        shippingAddress?: string;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/sales-orders/from-quote', method: 'POST', body }),
      invalidatesTags: ['FinanceSalesOrders', 'FinanceSalesQuotes'],
    }),
    confirmFinanceSalesOrder: builder.mutation<ApiSuccess<SalesOrder>, string>({
      query: (id) => ({ url: `/api/v1/finance/sales-orders/${id}/confirm`, method: 'POST' }),
      invalidatesTags: ['FinanceSalesOrders'],
    }),

    getFinanceDeliveryNotes: builder.query<ApiSuccess<DeliveryNote[]>, void>({
      query: () => '/api/v1/finance/delivery-notes',
      providesTags: ['FinanceDeliveryNotes'],
    }),
    getFinanceDeliveryNote: builder.query<ApiSuccess<DeliveryNote>, string>({
      query: (id) => `/api/v1/finance/delivery-notes/${id}`,
      providesTags: ['FinanceDeliveryNotes'],
    }),
    getFinanceDeliveryNotePrint: builder.query<ApiSuccess<SalesDocumentPrint>, string>({
      query: (id) => `/api/v1/finance/delivery-notes/${id}/print`,
    }),
    createFinanceDeliveryNoteFromSalesOrder: builder.mutation<
      ApiSuccess<DeliveryNote>,
      {
        salesOrderId: string;
        deliveryDate?: string;
        notes?: string;
        lines: { salesOrderLineId: string; quantityDelivered: number }[];
      }
    >({
      query: (body) => ({
        url: '/api/v1/finance/delivery-notes/from-sales-order',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceDeliveryNotes', 'FinanceSalesOrders'],
    }),
    postFinanceDeliveryNote: builder.mutation<ApiSuccess<DeliveryNote>, string>({
      query: (id) => ({ url: `/api/v1/finance/delivery-notes/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceDeliveryNotes', 'FinanceSalesOrders'],
    }),

    getFinanceInvoices: builder.query<ApiSuccess<SalesInvoice[]>, void>({
      query: () => '/api/v1/finance/invoices',
      providesTags: ['FinanceInvoices'],
    }),
    getFinanceInvoice: builder.query<ApiSuccess<SalesInvoice>, string>({
      query: (id) => `/api/v1/finance/invoices/${id}`,
      providesTags: ['FinanceInvoices'],
    }),
    getFinanceInvoicePrint: builder.query<ApiSuccess<SalesDocumentPrint>, string>({
      query: (id) => `/api/v1/finance/invoices/${id}/print`,
    }),
    createFinanceInvoiceFromSalesOrder: builder.mutation<
      ApiSuccess<SalesInvoice>,
      {
        salesOrderId: string;
        deliveryNoteId?: string | null;
        invoiceDate?: string;
        dueDate?: string | null;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/invoices/from-sales-order', method: 'POST', body }),
      invalidatesTags: ['FinanceInvoices', 'FinanceSalesOrders'],
    }),
    createFinanceInvoiceFromQuote: builder.mutation<
      ApiSuccess<SalesInvoice>,
      {
        quoteId: string;
        invoiceDate?: string;
        dueDate?: string | null;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/invoices/from-quote', method: 'POST', body }),
      invalidatesTags: ['FinanceInvoices', 'FinanceSalesQuotes'],
    }),
    sendFinanceInvoice: builder.mutation<ApiSuccess<SalesInvoice>, string>({
      query: (id) => ({ url: `/api/v1/finance/invoices/${id}/send`, method: 'POST' }),
      invalidatesTags: ['FinanceInvoices'],
    }),
    postFinanceInvoice: builder.mutation<ApiSuccess<SalesInvoice>, string>({
      query: (id) => ({ url: `/api/v1/finance/invoices/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceInvoices', 'FinanceSalesOrders'],
    }),

    getFinanceCustomerPayments: builder.query<ApiSuccess<CustomerPayment[]>, void>({
      query: () => '/api/v1/finance/customer-payments',
      providesTags: ['FinanceCustomerPayments'],
    }),
    getFinanceCustomerPayment: builder.query<ApiSuccess<CustomerPayment>, string>({
      query: (id) => `/api/v1/finance/customer-payments/${id}`,
      providesTags: ['FinanceCustomerPayments'],
    }),
    createFinanceCustomerPayment: builder.mutation<
      ApiSuccess<CustomerPayment>,
      {
        customerId: string;
        paymentDate?: string;
        amount: number;
        bankAccountId: string;
        method?: string;
        reference?: string;
        notes?: string;
        allocations: { invoiceId: string; amount: number }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/customer-payments', method: 'POST', body }),
      invalidatesTags: ['FinanceCustomerPayments', 'FinanceInvoices'],
    }),
    postFinanceCustomerPayment: builder.mutation<ApiSuccess<CustomerPayment>, string>({
      query: (id) => ({ url: `/api/v1/finance/customer-payments/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceCustomerPayments', 'FinanceInvoices'],
    }),

    getFinanceCreditNotes: builder.query<ApiSuccess<CustomerCreditNote[]>, void>({
      query: () => '/api/v1/finance/credit-notes',
      providesTags: ['FinanceCreditNotes'],
    }),
    getFinanceCreditNote: builder.query<ApiSuccess<CustomerCreditNote>, string>({
      query: (id) => `/api/v1/finance/credit-notes/${id}`,
      providesTags: ['FinanceCreditNotes'],
    }),
    createFinanceCreditNote: builder.mutation<
      ApiSuccess<CustomerCreditNote>,
      {
        customerId: string;
        invoiceId?: string | null;
        creditDate?: string;
        reason?: string;
        lines: { description: string; quantity: number; rate: number; taxPercent: number }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/credit-notes', method: 'POST', body }),
      invalidatesTags: ['FinanceCreditNotes', 'FinanceInvoices'],
    }),
    postFinanceCreditNote: builder.mutation<ApiSuccess<CustomerCreditNote>, string>({
      query: (id) => ({ url: `/api/v1/finance/credit-notes/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceCreditNotes', 'FinanceInvoices'],
    }),

    getFinanceExpenseCategories: builder.query<ApiSuccess<ExpenseCategory[]>, void>({
      query: () => '/api/v1/finance/expense-categories',
      providesTags: ['FinanceExpenseCategories'],
    }),

    getFinanceExpenses: builder.query<ApiSuccess<DirectExpense[]>, void>({
      query: () => '/api/v1/finance/expenses',
      providesTags: ['FinanceExpenses'],
    }),
    getFinanceExpense: builder.query<ApiSuccess<DirectExpense>, string>({
      query: (id) => `/api/v1/finance/expenses/${id}`,
      providesTags: ['FinanceExpenses'],
    }),
    createFinanceExpense: builder.mutation<
      ApiSuccess<DirectExpense>,
      {
        expenseDate?: string;
        categoryId?: string | null;
        vendorId?: string | null;
        expenseAccountId?: string | null;
        description: string;
        amount: number;
        taxPercent?: number;
        paidThrough: 'cash' | 'bank' | 'accounts_payable';
        bankAccountId?: string | null;
        vendorInvoiceNumber?: string;
        receiptUrl?: string;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/expenses', method: 'POST', body }),
      invalidatesTags: ['FinanceExpenses'],
    }),
    updateFinanceExpense: builder.mutation<
      ApiSuccess<DirectExpense>,
      {
        id: string;
        body: {
          expenseDate?: string;
          categoryId?: string | null;
          vendorId?: string | null;
          expenseAccountId?: string | null;
          description?: string;
          amount?: number;
          taxPercent?: number;
          paidThrough?: 'cash' | 'bank' | 'accounts_payable';
          bankAccountId?: string | null;
          vendorInvoiceNumber?: string;
          receiptUrl?: string;
          notes?: string;
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/expenses/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceExpenses'],
    }),
    postFinanceExpense: builder.mutation<ApiSuccess<DirectExpense>, string>({
      query: (id) => ({ url: `/api/v1/finance/expenses/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceExpenses'],
    }),

    getFinanceExpenseClaims: builder.query<ApiSuccess<ExpenseClaim[]>, void>({
      query: () => '/api/v1/finance/expense-claims',
      providesTags: ['FinanceExpenseClaims'],
    }),
    getFinanceExpenseClaim: builder.query<ApiSuccess<ExpenseClaim>, string>({
      query: (id) => `/api/v1/finance/expense-claims/${id}`,
      providesTags: ['FinanceExpenseClaims'],
    }),
    createFinanceExpenseClaim: builder.mutation<
      ApiSuccess<ExpenseClaim>,
      {
        categoryId?: string | null;
        claimDate?: string;
        description: string;
        amount: number;
        taxPercent?: number;
        vendorName?: string;
        billNumber?: string;
        receiptUrl?: string;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/expense-claims', method: 'POST', body }),
      invalidatesTags: ['FinanceExpenseClaims'],
    }),
    updateFinanceExpenseClaim: builder.mutation<
      ApiSuccess<ExpenseClaim>,
      {
        id: string;
        body: {
          categoryId?: string | null;
          claimDate?: string;
          description?: string;
          amount?: number;
          taxPercent?: number;
          vendorName?: string;
          billNumber?: string;
          receiptUrl?: string;
          notes?: string;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/expense-claims/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceExpenseClaims'],
    }),
    submitFinanceExpenseClaim: builder.mutation<ApiSuccess<ExpenseClaim>, string>({
      query: (id) => ({ url: `/api/v1/finance/expense-claims/${id}/submit`, method: 'POST' }),
      invalidatesTags: ['FinanceExpenseClaims'],
    }),
    decideFinanceExpenseClaim: builder.mutation<
      ApiSuccess<ExpenseClaim>,
      { id: string; body: { decision: 'approve' | 'reject'; comment?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/expense-claims/${id}/decide`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceExpenseClaims'],
    }),
    cancelFinanceExpenseClaim: builder.mutation<ApiSuccess<ExpenseClaim>, string>({
      query: (id) => ({ url: `/api/v1/finance/expense-claims/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['FinanceExpenseClaims'],
    }),

    getFinanceExpenseReimbursements: builder.query<ApiSuccess<ExpenseReimbursement[]>, void>({
      query: () => '/api/v1/finance/expense-reimbursements',
      providesTags: ['FinanceReimbursements'],
    }),
    getFinanceExpenseReimbursement: builder.query<ApiSuccess<ExpenseReimbursement>, string>({
      query: (id) => `/api/v1/finance/expense-reimbursements/${id}`,
      providesTags: ['FinanceReimbursements'],
    }),
    createFinanceExpenseReimbursement: builder.mutation<
      ApiSuccess<ExpenseReimbursement>,
      {
        employeeId: string;
        paymentDate?: string;
        amount: number;
        bankAccountId: string;
        method?: string;
        reference?: string;
        notes?: string;
        allocations: { claimId: string; amount: number }[];
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/expense-reimbursements', method: 'POST', body }),
      invalidatesTags: ['FinanceReimbursements', 'FinanceExpenseClaims'],
    }),
    postFinanceExpenseReimbursement: builder.mutation<ApiSuccess<ExpenseReimbursement>, string>({
      query: (id) => ({ url: `/api/v1/finance/expense-reimbursements/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceReimbursements', 'FinanceExpenseClaims'],
    }),

    getFinanceJournals: builder.query<
      ApiSuccess<JournalEntry[]>,
      { fromDate?: string; toDate?: string; status?: 'draft' | 'posted' | 'reversed' } | void
    >({
      query: (arg) => ({
        url: '/api/v1/finance/journals',
        params: arg
          ? {
              ...(arg.fromDate ? { fromDate: arg.fromDate } : {}),
              ...(arg.toDate ? { toDate: arg.toDate } : {}),
              ...(arg.status ? { status: arg.status } : {}),
            }
          : undefined,
      }),
      providesTags: ['FinanceJournals'],
    }),
    getFinanceJournal: builder.query<ApiSuccess<JournalEntry>, string>({
      query: (id) => `/api/v1/finance/journals/${id}`,
      providesTags: ['FinanceJournals'],
    }),
    createFinanceJournal: builder.mutation<
      ApiSuccess<JournalEntry>,
      {
        entryDate: string;
        memo?: string;
        lines: Array<{ accountId: string; description?: string; debit: number; credit: number }>;
        post?: boolean;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/journals', method: 'POST', body }),
      invalidatesTags: ['FinanceJournals', 'FinanceLedger', 'FinanceTrialBalance'],
    }),
    updateFinanceJournal: builder.mutation<
      ApiSuccess<JournalEntry>,
      {
        id: string;
        body: {
          entryDate?: string;
          memo?: string;
          lines?: Array<{ accountId: string; description?: string; debit: number; credit: number }>;
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/finance/journals/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['FinanceJournals', 'FinanceLedger', 'FinanceTrialBalance'],
    }),
    postFinanceJournal: builder.mutation<ApiSuccess<JournalEntry>, string>({
      query: (id) => ({ url: `/api/v1/finance/journals/${id}/post`, method: 'POST' }),
      invalidatesTags: ['FinanceJournals', 'FinanceLedger', 'FinanceTrialBalance'],
    }),
    reverseFinanceJournal: builder.mutation<ApiSuccess<JournalEntry>, string>({
      query: (id) => ({ url: `/api/v1/finance/journals/${id}/reverse`, method: 'POST' }),
      invalidatesTags: ['FinanceJournals', 'FinanceLedger', 'FinanceTrialBalance'],
    }),

    getFinanceLedger: builder.query<
      ApiSuccess<GeneralLedger>,
      { accountId: string; fromDate?: string; toDate?: string }
    >({
      query: ({ accountId, fromDate, toDate }) => ({
        url: '/api/v1/finance/ledger',
        params: {
          accountId,
          ...(fromDate ? { fromDate } : {}),
          ...(toDate ? { toDate } : {}),
        },
      }),
      providesTags: ['FinanceLedger'],
    }),
    getFinanceTrialBalance: builder.query<ApiSuccess<TrialBalance>, { asOfDate: string }>({
      query: ({ asOfDate }) => ({
        url: '/api/v1/finance/trial-balance',
        params: { asOfDate },
      }),
      providesTags: ['FinanceTrialBalance'],
    }),

    getFinancePeriodLocks: builder.query<ApiSuccess<PeriodLock[]>, void>({
      query: () => '/api/v1/finance/period-locks',
      providesTags: ['FinancePeriodLocks'],
    }),
    lockFinancePeriod: builder.mutation<
      ApiSuccess<PeriodLock>,
      { periodYear: number; periodMonth: number; notes?: string }
    >({
      query: (body) => ({ url: '/api/v1/finance/period-locks', method: 'POST', body }),
      invalidatesTags: ['FinancePeriodLocks'],
    }),
    unlockFinancePeriod: builder.mutation<
      ApiSuccess<{ unlocked: true }>,
      { periodYear: number; periodMonth: number }
    >({
      query: ({ periodYear, periodMonth }) => ({
        url: `/api/v1/finance/period-locks/${periodYear}/${periodMonth}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['FinancePeriodLocks'],
    }),

    getFinanceOpeningBalances: builder.query<ApiSuccess<OpeningBalanceSet[]>, void>({
      query: () => '/api/v1/finance/opening-balances',
      providesTags: ['FinanceOpeningBalances'],
    }),
    getFinanceOpeningBalance: builder.query<ApiSuccess<OpeningBalanceSet>, string>({
      query: (id) => `/api/v1/finance/opening-balances/${id}`,
      providesTags: ['FinanceOpeningBalances'],
    }),
    createFinanceOpeningBalance: builder.mutation<
      ApiSuccess<OpeningBalanceSet>,
      {
        asOfDate: string;
        memo?: string;
        lines: Array<{ accountId: string; debit: number; credit: number }>;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/opening-balances', method: 'POST', body }),
      invalidatesTags: ['FinanceOpeningBalances'],
    }),
    updateFinanceOpeningBalance: builder.mutation<
      ApiSuccess<OpeningBalanceSet>,
      {
        id: string;
        body: {
          asOfDate?: string;
          memo?: string;
          lines?: Array<{ accountId: string; debit: number; credit: number }>;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/opening-balances/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceOpeningBalances'],
    }),
    postFinanceOpeningBalance: builder.mutation<ApiSuccess<OpeningBalanceSet>, string>({
      query: (id) => ({ url: `/api/v1/finance/opening-balances/${id}/post`, method: 'POST' }),
      invalidatesTags: [
        'FinanceOpeningBalances',
        'FinanceJournals',
        'FinanceLedger',
        'FinanceTrialBalance',
      ],
    }),

    getFinanceBankAccounts: builder.query<ApiSuccess<BankAccount[]>, void>({
      query: () => '/api/v1/finance/bank-accounts',
      providesTags: ['FinanceBankAccounts'],
    }),
    getFinanceBankAccount: builder.query<ApiSuccess<BankAccount>, string>({
      query: (id) => `/api/v1/finance/bank-accounts/${id}`,
      providesTags: ['FinanceBankAccounts'],
    }),
    createFinanceBankAccount: builder.mutation<
      ApiSuccess<BankAccount>,
      {
        glAccountId: string;
        displayName: string;
        accountKind: 'bank' | 'cash';
        bankName?: string;
        accountNumberMasked?: string;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/bank-accounts', method: 'POST', body }),
      invalidatesTags: ['FinanceBankAccounts'],
    }),
    updateFinanceBankAccount: builder.mutation<
      ApiSuccess<BankAccount>,
      {
        id: string;
        body: {
          displayName?: string;
          accountKind?: 'bank' | 'cash';
          bankName?: string;
          accountNumberMasked?: string;
          notes?: string;
          isActive?: boolean;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/bank-accounts/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceBankAccounts'],
    }),

    getFinanceBankTransactions: builder.query<
      ApiSuccess<BankTransaction[]>,
      {
        bankAccountId?: string;
        status?: 'unmatched' | 'matched' | 'categorized' | 'excluded';
        fromDate?: string;
        toDate?: string;
      } | void
    >({
      query: (arg) => ({
        url: '/api/v1/finance/bank-transactions',
        params:
          arg && typeof arg === 'object'
            ? {
                ...(arg.bankAccountId ? { bankAccountId: arg.bankAccountId } : {}),
                ...(arg.status ? { status: arg.status } : {}),
                ...(arg.fromDate ? { fromDate: arg.fromDate } : {}),
                ...(arg.toDate ? { toDate: arg.toDate } : {}),
              }
            : undefined,
      }),
      providesTags: ['FinanceBankTransactions'],
    }),
    getFinanceBankTransaction: builder.query<ApiSuccess<BankTransaction>, string>({
      query: (id) => `/api/v1/finance/bank-transactions/${id}`,
      providesTags: ['FinanceBankTransactions'],
    }),
    createFinanceBankTransaction: builder.mutation<
      ApiSuccess<BankTransaction>,
      {
        bankAccountId: string;
        transactionDate: string;
        description?: string;
        reference?: string;
        transactionType: 'credit' | 'debit';
        amount: number;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/bank-transactions', method: 'POST', body }),
      invalidatesTags: ['FinanceBankTransactions', 'FinanceBankReconciliations'],
    }),
    matchFinanceBankTransaction: builder.mutation<
      ApiSuccess<BankTransaction>,
      {
        id: string;
        body: {
          matchType:
            | 'customer_payment'
            | 'vendor_payment'
            | 'expense'
            | 'expense_reimbursement'
            | 'transfer';
          matchId?: string;
          transferBankAccountId?: string;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/bank-transactions/${id}/match`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceBankTransactions', 'FinanceBankReconciliations'],
    }),
    unmatchFinanceBankTransaction: builder.mutation<ApiSuccess<BankTransaction>, string>({
      query: (id) => ({ url: `/api/v1/finance/bank-transactions/${id}/unmatch`, method: 'POST' }),
      invalidatesTags: ['FinanceBankTransactions', 'FinanceBankReconciliations'],
    }),
    categorizeFinanceBankTransaction: builder.mutation<
      ApiSuccess<BankTransaction>,
      { id: string; body: { categoryAccountId: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/bank-transactions/${id}/categorize`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'FinanceBankTransactions',
        'FinanceBankReconciliations',
        'FinanceJournals',
        'FinanceLedger',
      ],
    }),
    excludeFinanceBankTransaction: builder.mutation<ApiSuccess<BankTransaction>, string>({
      query: (id) => ({ url: `/api/v1/finance/bank-transactions/${id}/exclude`, method: 'POST' }),
      invalidatesTags: ['FinanceBankTransactions', 'FinanceBankReconciliations'],
    }),
    unexcludeFinanceBankTransaction: builder.mutation<ApiSuccess<BankTransaction>, string>({
      query: (id) => ({ url: `/api/v1/finance/bank-transactions/${id}/unexclude`, method: 'POST' }),
      invalidatesTags: ['FinanceBankTransactions', 'FinanceBankReconciliations'],
    }),
    getFinanceBankMatchCandidates: builder.query<
      ApiSuccess<BankMatchCandidate[]>,
      { id: string; bankAccountId?: string }
    >({
      query: ({ id, bankAccountId }) => ({
        url: `/api/v1/finance/bank-transactions/${id}/match-candidates`,
        params: bankAccountId ? { bankAccountId } : undefined,
      }),
    }),
    importFinanceBankStatement: builder.mutation<
      ApiSuccess<{ batch: BankImportBatch; createdCount: number }>,
      { bankAccountId: string; filename?: string; csvText: string }
    >({
      query: (body) => ({ url: '/api/v1/finance/bank-imports', method: 'POST', body }),
      invalidatesTags: ['FinanceBankTransactions', 'FinanceBankReconciliations'],
    }),
    getFinanceBankReconciliationReport: builder.query<
      ApiSuccess<BankReconciliationReport>,
      { bankAccountId: string; asOfDate: string; statementEndingBalance: number }
    >({
      query: ({ bankAccountId, asOfDate, statementEndingBalance }) => ({
        url: '/api/v1/finance/bank-reconciliation',
        params: { bankAccountId, asOfDate, statementEndingBalance },
      }),
      providesTags: ['FinanceBankReconciliations'],
    }),
    getFinanceBankReconciliations: builder.query<ApiSuccess<BankReconciliation[]>, void>({
      query: () => '/api/v1/finance/bank-reconciliations',
      providesTags: ['FinanceBankReconciliations'],
    }),
    saveFinanceBankReconciliation: builder.mutation<
      ApiSuccess<BankReconciliation>,
      {
        bankAccountId: string;
        statementDate: string;
        statementEndingBalance: number;
        notes?: string;
        complete?: boolean;
      }
    >({
      query: (body) => ({ url: '/api/v1/finance/bank-reconciliations', method: 'POST', body }),
      invalidatesTags: ['FinanceBankReconciliations'],
    }),

    getFinanceGstSummary: builder.query<
      ApiSuccess<GstPeriodSummary>,
      { fromDate: string; toDate: string }
    >({
      query: ({ fromDate, toDate }) => ({
        url: '/api/v1/finance/gst/summary',
        params: { fromDate, toDate },
      }),
      providesTags: ['FinanceGst'],
    }),
    getFinanceGstOutward: builder.query<
      ApiSuccess<GstOutwardRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: ({ fromDate, toDate }) => ({
        url: '/api/v1/finance/gst/outward',
        params: { fromDate, toDate },
      }),
      providesTags: ['FinanceGst'],
    }),
    getFinanceGstInward: builder.query<
      ApiSuccess<GstInwardRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: ({ fromDate, toDate }) => ({
        url: '/api/v1/finance/gst/inward',
        params: { fromDate, toDate },
      }),
      providesTags: ['FinanceGst'],
    }),
    getFinanceGstItc: builder.query<ApiSuccess<GstItcRow[]>, { fromDate: string; toDate: string }>({
      query: ({ fromDate, toDate }) => ({
        url: '/api/v1/finance/gst/itc',
        params: { fromDate, toDate },
      }),
      providesTags: ['FinanceGst'],
    }),
    getFinanceGstHsn: builder.query<
      ApiSuccess<GstHsnSummaryRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: ({ fromDate, toDate }) => ({
        url: '/api/v1/finance/gst/hsn',
        params: { fromDate, toDate },
      }),
      providesTags: ['FinanceGst'],
    }),
    getFinanceGstTds: builder.query<
      ApiSuccess<TdsDeductionRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: ({ fromDate, toDate }) => ({
        url: '/api/v1/finance/gst/tds',
        params: { fromDate, toDate },
      }),
      providesTags: ['FinanceGst'],
    }),
    exportFinanceGstr1: builder.query<
      ApiSuccess<GstWorkbookExport>,
      { periodYear: number; periodMonth: number }
    >({
      query: ({ periodYear, periodMonth }) => ({
        url: '/api/v1/finance/gst/export/gstr1',
        params: { periodYear, periodMonth },
      }),
    }),
    exportFinanceGstr2b: builder.query<
      ApiSuccess<GstWorkbookExport>,
      { periodYear: number; periodMonth: number }
    >({
      query: ({ periodYear, periodMonth }) => ({
        url: '/api/v1/finance/gst/export/gstr2b',
        params: { periodYear, periodMonth },
      }),
    }),
    applyFinanceBillTds: builder.mutation<
      ApiSuccess<TdsDeductionRow>,
      { id: string; body: { tdsSection: string; tdsPercent: number } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/gst/bills/${id}/tds`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceGst', 'FinanceBills'],
    }),
    setFinanceBillItc: builder.mutation<
      ApiSuccess<GstItcRow>,
      {
        id: string;
        body: { itcEligibility: 'eligible' | 'ineligible' | 'claimed' | 'reversed' };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/finance/gst/bills/${id}/itc`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceGst', 'FinanceBills'],
    }),

    getFinanceIntegrationSettings: builder.query<ApiSuccess<IntegrationSettings>, void>({
      query: () => '/api/v1/finance/integrations/settings',
      providesTags: ['FinanceIntegrations'],
    }),
    updateFinanceIntegrationSettings: builder.mutation<
      ApiSuccess<IntegrationSettings>,
      {
        gspMode?: 'sandbox' | 'live';
        paymentGatewayEnabled?: boolean;
        paymentGatewayProvider?: 'none' | 'razorpay' | 'stripe';
        bankFeedEnabled?: boolean;
        bankFeedProvider?: 'none' | 'account_aggregator' | 'manual_api';
        notes?: string;
      }
    >({
      query: (body) => ({
        url: '/api/v1/finance/integrations/settings',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),
    getFinanceEinvoices: builder.query<ApiSuccess<EinvoiceRecord[]>, void>({
      query: () => '/api/v1/finance/integrations/einvoices',
      providesTags: ['FinanceIntegrations'],
    }),
    getFinanceEinvoiceByInvoice: builder.query<ApiSuccess<EinvoiceRecord | null>, string>({
      query: (invoiceId) => `/api/v1/finance/integrations/einvoices/by-invoice/${invoiceId}`,
      providesTags: ['FinanceIntegrations'],
    }),
    generateFinanceEinvoice: builder.mutation<ApiSuccess<EinvoiceRecord>, string>({
      query: (invoiceId) => ({
        url: `/api/v1/finance/integrations/einvoices/${invoiceId}/generate`,
        method: 'POST',
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),
    cancelFinanceEinvoice: builder.mutation<
      ApiSuccess<EinvoiceRecord>,
      { id: string; reason?: string }
    >({
      query: ({ id, reason }) => ({
        url: `/api/v1/finance/integrations/einvoices/${id}/cancel`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),
    getFinanceEwayBills: builder.query<ApiSuccess<EwayBillRecord[]>, void>({
      query: () => '/api/v1/finance/integrations/eway-bills',
      providesTags: ['FinanceIntegrations'],
    }),
    generateFinanceEwayBill: builder.mutation<
      ApiSuccess<EwayBillRecord>,
      {
        sourceType: 'invoice' | 'delivery_note';
        sourceId: string;
        transporterId?: string;
        transporterName?: string;
        vehicleNumber?: string;
        transportMode?: 'road' | 'rail' | 'air' | 'ship';
        distanceKm?: number;
        fromPlace?: string;
        toPlace?: string;
      }
    >({
      query: (body) => ({
        url: '/api/v1/finance/integrations/eway-bills',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),
    getFinanceGstnJobs: builder.query<ApiSuccess<GstnSyncJob[]>, void>({
      query: () => '/api/v1/finance/integrations/gstn-jobs',
      providesTags: ['FinanceIntegrations'],
    }),
    pushFinanceGstr1: builder.mutation<
      ApiSuccess<GstnSyncJob>,
      { periodYear: number; periodMonth: number }
    >({
      query: (body) => ({
        url: '/api/v1/finance/integrations/gstn/gstr1-push',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),
    pullFinanceGstr2b: builder.mutation<
      ApiSuccess<GstnSyncJob>,
      { periodYear: number; periodMonth: number }
    >({
      query: (body) => ({
        url: '/api/v1/finance/integrations/gstn/gstr2b-pull',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),
    getFinancePaymentCheckouts: builder.query<ApiSuccess<PaymentCheckoutIntent[]>, void>({
      query: () => '/api/v1/finance/integrations/payment-checkouts',
      providesTags: ['FinanceIntegrations'],
    }),
    createFinancePaymentCheckout: builder.mutation<
      ApiSuccess<PaymentCheckoutIntent>,
      { invoiceId: string }
    >({
      query: (body) => ({
        url: '/api/v1/finance/integrations/payment-checkouts',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinanceIntegrations'],
    }),

    getFinanceDashboard: builder.query<
      ApiSuccess<FinanceDashboard>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/dashboard', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceSalesOverview: builder.query<
      ApiSuccess<SalesOverview>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/dashboard/sales', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinancePurchaseOverview: builder.query<
      ApiSuccess<PurchaseOverview>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/dashboard/purchases', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceReportCatalog: builder.query<ApiSuccess<ReportCatalogItem[]>, void>({
      query: () => '/api/v1/finance/reports/catalog',
      providesTags: ['FinanceReports'],
    }),
    getFinanceProfitLoss: builder.query<
      ApiSuccess<ProfitAndLossReport>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/profit-loss', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceBalanceSheet: builder.query<ApiSuccess<BalanceSheetReport>, { asOfDate: string }>({
      query: (params) => ({ url: '/api/v1/finance/reports/balance-sheet', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceCashFlowReport: builder.query<
      ApiSuccess<CashFlowReport>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/cash-flow', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceSalesByCustomer: builder.query<
      ApiSuccess<NamedAmountRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/sales-by-customer', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceSalesByItem: builder.query<
      ApiSuccess<NamedAmountRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/sales-by-item', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceInvoiceDetailsReport: builder.query<
      ApiSuccess<InvoiceDetailRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/invoice-details', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceArAging: builder.query<ApiSuccess<AgingReport>, { asOfDate: string }>({
      query: (params) => ({ url: '/api/v1/finance/reports/ar-aging', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceCustomerBalances: builder.query<ApiSuccess<NamedAmountRow[]>, { asOfDate: string }>({
      query: (params) => ({ url: '/api/v1/finance/reports/customer-balances', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceApAging: builder.query<ApiSuccess<AgingReport>, { asOfDate: string }>({
      query: (params) => ({ url: '/api/v1/finance/reports/ap-aging', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceVendorBalances: builder.query<ApiSuccess<NamedAmountRow[]>, { asOfDate: string }>({
      query: (params) => ({ url: '/api/v1/finance/reports/vendor-balances', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinancePoStatus: builder.query<ApiSuccess<PoStatusRow[]>, void>({
      query: () => '/api/v1/finance/reports/po-status',
      providesTags: ['FinanceReports'],
    }),
    getFinancePurchasesByVendor: builder.query<
      ApiSuccess<NamedAmountRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/purchases-by-vendor', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinancePurchasesByItem: builder.query<
      ApiSuccess<NamedAmountRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/purchases-by-item', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceTaxSummary: builder.query<
      ApiSuccess<TaxSummaryReport>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/tax-summary', params }),
      providesTags: ['FinanceReports'],
    }),
    getFinanceBankingReconSummary: builder.query<ApiSuccess<BankingReconSummaryRow[]>, void>({
      query: () => '/api/v1/finance/reports/banking-reconciliation',
      providesTags: ['FinanceReports'],
    }),
    getFinanceActivityReport: builder.query<
      ApiSuccess<ActivityRow[]>,
      { fromDate: string; toDate: string }
    >({
      query: (params) => ({ url: '/api/v1/finance/reports/activity', params }),
      providesTags: ['FinanceReports'],
    }),

    getDepartments: builder.query<ApiSuccess<NamedEntity[]>, void>({
      query: () => '/api/v1/departments',
      providesTags: ['Departments'],
    }),
    createDepartment: builder.mutation<ApiSuccess<NamedEntity>, { name: string; code: string }>({
      query: (body) => ({ url: '/api/v1/departments', method: 'POST', body }),
      invalidatesTags: ['Departments'],
    }),
    getDesignations: builder.query<ApiSuccess<NamedEntity[]>, void>({
      query: () => '/api/v1/designations',
      providesTags: ['Designations'],
    }),
    createDesignation: builder.mutation<ApiSuccess<NamedEntity>, { name: string; code: string }>({
      query: (body) => ({ url: '/api/v1/designations', method: 'POST', body }),
      invalidatesTags: ['Designations'],
    }),
    getRoles: builder.query<ApiSuccess<Role[]>, void>({
      query: () => '/api/v1/roles',
      providesTags: ['Roles'],
    }),
    getSettings: builder.query<ApiSuccess<OrganizationSettings>, void>({
      query: () => '/api/v1/organization/settings',
      providesTags: ['Settings'],
    }),
    updateSettings: builder.mutation<ApiSuccess<OrganizationSettings>, { workingDays: string[] }>({
      query: (body) => ({ url: '/api/v1/organization/settings', method: 'PATCH', body }),
      invalidatesTags: ['Settings'],
    }),
    getAuditLogs: builder.query<ApiSuccess<AuditLog[]>, void>({
      query: () => '/api/v1/audit-logs',
      providesTags: ['Audit'],
    }),
    getLeaveTypes: builder.query<ApiSuccess<LeaveType[]>, void>({
      query: () => '/api/v1/leave-types',
      providesTags: ['LeaveTypes'],
    }),
    createLeaveType: builder.mutation<
      ApiSuccess<LeaveType>,
      {
        name: string;
        code: string;
        description?: string;
        requiresApproval?: boolean;
        requiresPlApproval?: boolean;
        requiresHrApproval?: boolean;
        requiresHandover?: boolean;
        requiresAttachment?: boolean;
        allowHalfDay?: boolean;
        allowMultipleDays?: boolean;
        paid?: boolean;
        rules?: Record<string, unknown>;
      }
    >({
      query: (body) => ({ url: '/api/v1/leave-types', method: 'POST', body }),
      invalidatesTags: ['LeaveTypes', 'LeavePolicies'],
    }),
    getLeavePolicies: builder.query<ApiSuccess<LeavePolicy[]>, void>({
      query: () => '/api/v1/leave-policies',
      providesTags: ['LeavePolicies'],
    }),
    createLeavePolicy: builder.mutation<
      ApiSuccess<LeavePolicy>,
      { name: string; leaveTypeId: string; rules: Record<string, unknown> }
    >({
      query: (body) => ({ url: '/api/v1/leave-policies', method: 'POST', body }),
      invalidatesTags: ['LeavePolicies'],
    }),
    publishLeavePolicy: builder.mutation<ApiSuccess<LeavePolicy>, string>({
      query: (id) => ({ url: `/api/v1/leave-policies/${id}/publish`, method: 'POST' }),
      invalidatesTags: ['LeavePolicies'],
    }),
    addLeavePolicyVersion: builder.mutation<
      ApiSuccess<LeavePolicy>,
      { id: string; rules: Record<string, unknown> }
    >({
      query: ({ id, rules }) => ({
        url: `/api/v1/leave-policies/${id}/versions`,
        method: 'POST',
        body: { rules },
      }),
      invalidatesTags: ['LeavePolicies'],
    }),
    getLeaveBalances: builder.query<ApiSuccess<LeaveBalance[]>, void>({
      query: () => '/api/v1/leaves/balance',
      providesTags: ['LeaveBalances'],
    }),
    getLeaveAllocations: builder.query<
      ApiSuccess<LeaveAllocation[]>,
      { employeeId?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/leave-allocations',
        params:
          arg && 'employeeId' in arg && arg.employeeId ? { employeeId: arg.employeeId } : undefined,
      }),
      providesTags: ['LeaveAllocations'],
    }),
    createLeaveAllocation: builder.mutation<
      ApiSuccess<LeaveAllocation>,
      { employeeId: string; leaveTypeId: string; allocated: number; period?: string }
    >({
      query: (body) => ({ url: '/api/v1/leave-allocations', method: 'POST', body }),
      invalidatesTags: ['LeaveAllocations', 'LeaveBalances', 'Notifications'],
    }),
    setLeaveAllocation: builder.mutation<
      ApiSuccess<LeaveAllocation>,
      { id: string; allocated: number }
    >({
      query: ({ id, allocated }) => ({
        url: `/api/v1/leave-allocations/${id}`,
        method: 'PATCH',
        body: { allocated },
      }),
      invalidatesTags: ['LeaveAllocations', 'LeaveBalances', 'Notifications'],
    }),
    deleteLeaveAllocation: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/leave-allocations/${id}`, method: 'DELETE' }),
      invalidatesTags: ['LeaveAllocations', 'LeaveBalances', 'Notifications'],
    }),
    getLeaveApplications: builder.query<ApiSuccess<LeaveApplication[]>, { status?: string } | void>(
      {
        query: (arg) => ({
          url: '/api/v1/leaves/applications',
          params: arg && 'status' in arg && arg.status ? { status: arg.status } : undefined,
        }),
        providesTags: ['LeaveApplications'],
      },
    ),
    getLeavePresence: builder.query<ApiSuccess<LeavePresenceBoardData>, { asOf?: string } | void>({
      query: (arg) => ({
        url: '/api/v1/leaves/presence',
        params: arg && 'asOf' in arg && arg.asOf ? { asOf: arg.asOf } : undefined,
      }),
      providesTags: ['LeaveApplications'],
    }),
    getLeaveApplication: builder.query<ApiSuccess<LeaveApplication>, string>({
      query: (id) => `/api/v1/leaves/applications/${id}`,
      providesTags: ['LeaveApplications'],
    }),
    applyLeave: builder.mutation<
      ApiSuccess<LeaveApplication>,
      {
        leaveTypeId: string;
        startDate: string;
        endDate: string;
        duration: 'full' | 'half';
        halfDaySlot?: 'first' | 'second';
        reason?: string;
        handover?: string;
        handoverEmployeeId?: string;
        attachmentUrl?: string;
        projectId?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/leaves/applications', method: 'POST', body }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications'],
    }),
    updateLeave: builder.mutation<
      ApiSuccess<LeaveApplication>,
      {
        id: string;
        body: {
          leaveTypeId: string;
          startDate: string;
          endDate: string;
          duration: 'full' | 'half';
          halfDaySlot?: 'first' | 'second';
          reason?: string;
          handover?: string;
          handoverEmployeeId?: string;
          attachmentUrl?: string;
          projectId?: string;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/leaves/applications/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications'],
    }),
    cancelLeave: builder.mutation<ApiSuccess<LeaveApplication>, string>({
      query: (id) => ({ url: `/api/v1/leaves/applications/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications'],
    }),
    approveLeave: builder.mutation<ApiSuccess<LeaveApplication>, { id: string; comment?: string }>({
      query: ({ id, comment }) => ({
        url: `/api/v1/leaves/${id}/approve`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications'],
    }),
    rejectLeave: builder.mutation<ApiSuccess<LeaveApplication>, { id: string; comment?: string }>({
      query: ({ id, comment }) => ({
        url: `/api/v1/leaves/${id}/reject`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications'],
    }),
    requestLeaveChanges: builder.mutation<
      ApiSuccess<LeaveApplication>,
      { id: string; comment: string }
    >({
      query: ({ id, comment }) => ({
        url: `/api/v1/leaves/${id}/request-changes`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['LeaveApplications', 'Notifications'],
    }),
    acceptLeaveHandover: builder.mutation<ApiSuccess<LeaveApplication>, string>({
      query: (id) => ({ url: `/api/v1/leaves/${id}/handover-accept`, method: 'POST' }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications'],
    }),
    acceptLeaveProjectLead: builder.mutation<ApiSuccess<LeaveApplication>, string>({
      query: (id) => ({ url: `/api/v1/leaves/${id}/project-lead-accept`, method: 'POST' }),
      invalidatesTags: ['LeaveApplications', 'LeaveBalances', 'Notifications', 'Work'],
    }),
    getLeaveProjects: builder.query<ApiSuccess<LeaveProjectOption[]>, void>({
      query: () => '/api/v1/leave-projects',
    }),
    getLeaveColleagues: builder.query<
      ApiSuccess<LeaveColleague[]>,
      { startDate?: string; endDate?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/leave-colleagues',
        params:
          arg && (arg.startDate || arg.endDate)
            ? { startDate: arg.startDate, endDate: arg.endDate ?? arg.startDate }
            : undefined,
      }),
    }),
    getHolidays: builder.query<ApiSuccess<Holiday[]>, void>({
      query: () => '/api/v1/holidays',
      providesTags: ['Holidays'],
    }),
    createHoliday: builder.mutation<
      ApiSuccess<Holiday>,
      { name: string; date: string; type?: string; region?: string; optional?: boolean }
    >({
      query: (body) => ({ url: '/api/v1/holidays', method: 'POST', body }),
      invalidatesTags: ['Holidays', 'Notifications'],
    }),
    updateHoliday: builder.mutation<
      ApiSuccess<Holiday>,
      {
        id: string;
        body: { name?: string; date?: string; type?: string; region?: string; optional?: boolean };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/holidays/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Holidays', 'Notifications'],
    }),
    getMyWorkPermissions: builder.query<ApiSuccess<WorkPermissionMine>, void>({
      query: () => '/api/v1/work-permissions/me',
      providesTags: ['WorkPermissions'],
    }),
    getWorkPermissions: builder.query<
      ApiSuccess<WorkPermission[]>,
      { status?: WorkPermission['status'] } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work-permissions',
        params: arg?.status ? { status: arg.status } : undefined,
      }),
      providesTags: ['WorkPermissions'],
    }),
    applyWorkPermission: builder.mutation<
      ApiSuccess<WorkPermission>,
      { permissionDate: string; minutes: 60; slot: 'START' | 'END'; reason?: string }
    >({
      query: (body) => ({ url: '/api/v1/work-permissions', method: 'POST', body }),
      invalidatesTags: ['WorkPermissions', 'Notifications'],
    }),
    approveWorkPermission: builder.mutation<ApiSuccess<WorkPermission>, string>({
      query: (id) => ({ url: `/api/v1/work-permissions/${id}/approve`, method: 'POST' }),
      invalidatesTags: ['WorkPermissions', 'Notifications'],
    }),
    rejectWorkPermission: builder.mutation<ApiSuccess<WorkPermission>, string>({
      query: (id) => ({ url: `/api/v1/work-permissions/${id}/reject`, method: 'POST' }),
      invalidatesTags: ['WorkPermissions', 'Notifications'],
    }),
    cancelWorkPermission: builder.mutation<ApiSuccess<WorkPermission>, string>({
      query: (id) => ({ url: `/api/v1/work-permissions/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['WorkPermissions', 'Notifications'],
    }),
    getMyCompOffWork: builder.query<ApiSuccess<CompOffWork[]>, void>({
      query: () => '/api/v1/comp-off-work/me',
      providesTags: ['CompOffWork'],
    }),
    getCompOffProjects: builder.query<ApiSuccess<LeaveProjectOption[]>, void>({
      query: () => '/api/v1/comp-off-work/projects',
      providesTags: ['CompOffWork'],
    }),
    getCompOffEligibleLeaves: builder.query<ApiSuccess<CompOffEligibleLeave[]>, { month: string }>({
      query: ({ month }) => ({
        url: '/api/v1/comp-off-work/eligible-leaves',
        params: { month },
      }),
      providesTags: ['CompOffWork', 'LeaveApplications'],
    }),
    getCompOffWorkQueue: builder.query<
      ApiSuccess<CompOffWork[]>,
      { status?: CompOffWork['status'] } | void
    >({
      query: (arg) => ({
        url: '/api/v1/comp-off-work',
        params: arg?.status ? { status: arg.status } : undefined,
      }),
      providesTags: ['CompOffWork'],
    }),
    applyCompOffWork: builder.mutation<
      ApiSuccess<CompOffWork>,
      { workDate: string; reason?: string; projectId?: string }
    >({
      query: (body) => ({ url: '/api/v1/comp-off-work', method: 'POST', body }),
      invalidatesTags: ['CompOffWork', 'LeaveBalances', 'Notifications'],
    }),
    acceptCompOffProjectLead: builder.mutation<ApiSuccess<CompOffWork>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/${id}/project-lead-accept`, method: 'POST' }),
      invalidatesTags: ['CompOffWork', 'Notifications', 'Work'],
    }),
    approveCompOffWork: builder.mutation<ApiSuccess<CompOffWork>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/${id}/approve`, method: 'POST' }),
      invalidatesTags: [
        'CompOffWork',
        'LeaveBalances',
        'LeaveApplications',
        'AttendanceImports',
        'Notifications',
      ],
    }),
    confirmCompOffWork: builder.mutation<ApiSuccess<CompOffWork>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/${id}/confirm-work`, method: 'POST' }),
      invalidatesTags: ['CompOffWork', 'LeaveBalances', 'AttendanceImports', 'Notifications'],
    }),
    rejectCompOffWork: builder.mutation<ApiSuccess<CompOffWork>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/${id}/reject`, method: 'POST' }),
      invalidatesTags: ['CompOffWork', 'Notifications'],
    }),
    cancelCompOffWork: builder.mutation<ApiSuccess<CompOffWork>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['CompOffWork', 'Notifications'],
    }),
    getMyCompOffAdjustments: builder.query<ApiSuccess<CompOffAdjustment[]>, void>({
      query: () => '/api/v1/comp-off-work/adjustments/me',
      providesTags: ['CompOffWork'],
    }),
    getCompOffAdjustmentQueue: builder.query<
      ApiSuccess<CompOffAdjustment[]>,
      { status?: CompOffAdjustment['status'] } | void
    >({
      query: (arg) => ({
        url: '/api/v1/comp-off-work/adjustments',
        params: arg?.status ? { status: arg.status } : undefined,
      }),
      providesTags: ['CompOffWork'],
    }),
    applyCompOffAdjustment: builder.mutation<
      ApiSuccess<CompOffAdjustment>,
      { leaveApplicationId: string; leaveDate: string; reason?: string }
    >({
      query: (body) => ({ url: '/api/v1/comp-off-work/adjustments', method: 'POST', body }),
      invalidatesTags: ['CompOffWork', 'LeaveBalances', 'LeaveApplications', 'Notifications'],
    }),
    approveCompOffAdjustment: builder.mutation<ApiSuccess<CompOffAdjustment>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/adjustments/${id}/approve`, method: 'POST' }),
      invalidatesTags: [
        'CompOffWork',
        'LeaveBalances',
        'LeaveApplications',
        'AttendanceImports',
        'Notifications',
      ],
    }),
    rejectCompOffAdjustment: builder.mutation<ApiSuccess<CompOffAdjustment>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/adjustments/${id}/reject`, method: 'POST' }),
      invalidatesTags: ['CompOffWork', 'Notifications'],
    }),
    cancelCompOffAdjustment: builder.mutation<ApiSuccess<CompOffAdjustment>, string>({
      query: (id) => ({ url: `/api/v1/comp-off-work/adjustments/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['CompOffWork', 'Notifications'],
    }),
    getMyShiftChanges: builder.query<ApiSuccess<ShiftChangeRequest[]>, void>({
      query: () => '/api/v1/shift-changes/me',
      providesTags: ['ShiftChanges'],
    }),
    getShiftChangeLeadInbox: builder.query<ApiSuccess<ShiftChangeRequest[]>, void>({
      query: () => '/api/v1/shift-changes/lead-inbox',
      providesTags: ['ShiftChanges'],
    }),
    getShiftChanges: builder.query<
      ApiSuccess<ShiftChangeRequest[]>,
      { status?: ShiftChangeRequest['status'] } | void
    >({
      query: (arg) => ({
        url: '/api/v1/shift-changes',
        params: arg?.status ? { status: arg.status } : undefined,
      }),
      providesTags: ['ShiftChanges'],
    }),
    getShiftChangeProjects: builder.query<ApiSuccess<LeaveProjectOption[]>, void>({
      query: () => '/api/v1/shift-changes/projects',
      providesTags: ['ShiftChanges'],
    }),
    applyShiftChange: builder.mutation<
      ApiSuccess<ShiftChangeRequest>,
      {
        startDate: string;
        endDate: string;
        requestedShiftId: string;
        reason: string;
        projectId?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/shift-changes', method: 'POST', body }),
      invalidatesTags: ['ShiftChanges', 'Notifications'],
    }),
    acceptShiftChangeProjectLead: builder.mutation<ApiSuccess<ShiftChangeRequest>, string>({
      query: (id) => ({ url: `/api/v1/shift-changes/${id}/project-lead-accept`, method: 'POST' }),
      invalidatesTags: ['ShiftChanges', 'Notifications', 'Work'],
    }),
    approveShiftChange: builder.mutation<
      ApiSuccess<ShiftChangeRequest>,
      { id: string; comment?: string }
    >({
      query: ({ id, comment }) => ({
        url: `/api/v1/shift-changes/${id}/approve`,
        method: 'POST',
        body: comment ? { comment } : {},
      }),
      invalidatesTags: ['ShiftChanges', 'Notifications'],
    }),
    rejectShiftChange: builder.mutation<
      ApiSuccess<ShiftChangeRequest>,
      { id: string; comment?: string }
    >({
      query: ({ id, comment }) => ({
        url: `/api/v1/shift-changes/${id}/reject`,
        method: 'POST',
        body: comment ? { comment } : {},
      }),
      invalidatesTags: ['ShiftChanges', 'Notifications'],
    }),
    cancelShiftChange: builder.mutation<ApiSuccess<ShiftChangeRequest>, string>({
      query: (id) => ({ url: `/api/v1/shift-changes/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['ShiftChanges', 'Notifications'],
    }),
    updateLeaveType: builder.mutation<
      ApiSuccess<LeaveType>,
      {
        id: string;
        body: {
          name?: string;
          description?: string;
          active?: boolean;
          requiresApproval?: boolean;
          requiresPlApproval?: boolean;
          requiresHrApproval?: boolean;
          requiresHandover?: boolean;
          requiresAttachment?: boolean;
          allowHalfDay?: boolean;
          allowMultipleDays?: boolean;
          paid?: boolean;
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/leave-types/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['LeaveTypes', 'LeavePolicies'],
    }),
    getAttendanceMe: builder.query<ApiSuccess<AttendanceMe>, { period?: string } | void>({
      query: (arg) => ({
        url: '/api/v1/attendance/me',
        params: arg && 'period' in arg && arg.period ? { period: arg.period } : undefined,
      }),
      providesTags: ['Attendance'],
    }),
    getMySchedule: builder.query<ApiSuccess<MySchedule>, void>({
      query: () => '/api/v1/me/schedule',
      providesTags: ['MySchedule'],
    }),
    getWorkDay: builder.query<ApiSuccess<WorkDayBoard>, string>({
      query: (date) => `/api/v1/work/days/${date}`,
      providesTags: ['Work'],
    }),
    submitWorkDay: builder.mutation<
      ApiSuccess<WorkDayBoard>,
      {
        date: string;
        body: {
          planned: { priorityId: string; description: string }[];
          unplanned?: { description: string }[];
          blocker?: { category: string; description: string } | null;
          tomorrow?: string;
        };
      }
    >({
      query: ({ date, body }) => ({ url: `/api/v1/work/days/${date}`, method: 'PUT', body }),
      invalidatesTags: ['Work'],
    }),
    getWorkHistory: builder.query<
      ApiSuccess<WorkHistoryMonth>,
      { month?: string; employeeId?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/history',
        params: arg
          ? {
              ...(arg.month ? { month: arg.month } : {}),
              ...(arg.employeeId ? { employeeId: arg.employeeId } : {}),
            }
          : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkOverview: builder.query<ApiSuccess<WorkOverview>, { employeeId?: string } | void>({
      query: (arg) => ({
        url: '/api/v1/work/overview',
        params: arg && arg.employeeId ? { employeeId: arg.employeeId } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkBoard: builder.query<
      ApiSuccess<WorkBoard>,
      {
        date?: string;
        from?: string;
        to?: string;
        departmentId?: string;
        employeeId?: string;
        type?: string;
        category?: string;
        projectId?: string;
      } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/board',
        params: arg || undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkPrioritiesQueue: builder.query<
      ApiSuccess<WorkPrioritiesQueue>,
      { date?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/priorities/queue',
        params: arg && arg.date ? { date: arg.date } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkPrioritiesApproved: builder.query<
      ApiSuccess<WorkPrioritiesApproved>,
      { date?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/priorities/approved',
        params: arg && arg.date ? { date: arg.date } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkLeadPrioritiesQueue: builder.query<
      ApiSuccess<WorkPrioritiesQueue>,
      { date?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/priorities/lead-queue',
        params: arg && arg.date ? { date: arg.date } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkLeadPrioritiesApproved: builder.query<
      ApiSuccess<WorkPrioritiesApproved>,
      { date?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/priorities/lead-approved',
        params: arg && arg.date ? { date: arg.date } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkAnalytics: builder.query<
      ApiSuccess<WorkAnalytics>,
      {
        from?: string;
        to?: string;
        months?: number;
        departmentId?: string;
        employeeId?: string;
      } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/analytics',
        params: arg || undefined,
      }),
      providesTags: ['Work'],
    }),
    getMonthlyWorkReportPeople: builder.query<
      ApiSuccess<{ employees: MonthlyWorkReportPerson[] }>,
      void
    >({
      query: () => '/api/v1/work/monthly-report/people',
      providesTags: ['Work'],
    }),
    getMonthlyWorkReportPeriods: builder.query<
      ApiSuccess<MonthlyWorkReportPeriods>,
      { months?: number } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/monthly-report/months',
        params: arg?.months ? { months: arg.months } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getMonthlyWorkReport: builder.query<
      ApiSuccess<MonthlyWorkReportDetail>,
      { employeeId: string; month: string }
    >({
      query: ({ employeeId, month }) => ({
        url: '/api/v1/work/monthly-report',
        params: { employeeId, month },
      }),
      providesTags: ['Work'],
    }),
    getWorkSettings: builder.query<ApiSuccess<WorkSettings>, void>({
      query: () => '/api/v1/work/settings',
      providesTags: ['Work'],
    }),
    updateWorkSettings: builder.mutation<
      ApiSuccess<WorkSettings>,
      {
        reminderHour?: number;
        secondReminderHour?: number | null;
        thirdReminderHour?: number | null;
        retentionDays?: 90 | 180 | 365;
        archiveBeforeDelete?: boolean;
        notifyBeforePurge?: boolean;
        purgeNotifyDaysBefore?: number;
        legalHold?: boolean;
      }
    >({
      query: (body) => ({ url: '/api/v1/work/settings', method: 'PATCH', body }),
      invalidatesTags: ['Work', 'Settings'],
    }),
    createWorkFeedback: builder.mutation<
      ApiSuccess<WeeklyWorkBoard>,
      { employeeId: string; type: string; comment: string }
    >({
      query: (body) => ({ url: '/api/v1/work/feedback', method: 'POST', body }),
      invalidatesTags: ['Work'],
    }),
    getWorkWeek: builder.query<
      ApiSuccess<WeeklyWorkBoard>,
      { employeeId?: string; date?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/week',
        params:
          arg && (arg.employeeId || arg.date)
            ? {
                ...(arg.employeeId ? { employeeId: arg.employeeId } : {}),
                ...(arg.date ? { date: arg.date } : {}),
              }
            : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWorkProjects: builder.query<ApiSuccess<WorkProject[]>, void>({
      query: () => '/api/v1/work/projects',
      providesTags: ['Work'],
    }),
    getMyProjects: builder.query<ApiSuccess<MyProjectSummary[]>, void>({
      query: () => '/api/v1/work/my-projects',
      providesTags: ['Work'],
    }),
    getLeadProjectDesk: builder.query<
      ApiSuccess<LeadProjectDesk>,
      { projectId: string; date?: string }
    >({
      query: ({ projectId, date }) => ({
        url: `/api/v1/work/lead/projects/${projectId}`,
        params: date ? { date } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getLeadDailyWork: builder.query<
      ApiSuccess<LeadDailyWorkBoard>,
      { date?: string; from?: string; to?: string; projectId?: string }
    >({
      query: (params) => ({
        url: '/api/v1/work/lead/daily-work',
        params: {
          ...(params.date ? { date: params.date } : {}),
          ...(params.from ? { from: params.from } : {}),
          ...(params.to ? { to: params.to } : {}),
          ...(params.projectId ? { projectId: params.projectId } : {}),
        },
      }),
      providesTags: ['Work'],
    }),
    getLeadPermissions: builder.query<ApiSuccess<LeadPermissionsBoard>, void>({
      query: () => '/api/v1/work/lead/permissions',
      providesTags: ['Work', 'LeaveApplications', 'ShiftChanges', 'CompOffWork'],
    }),
    getProjectStatusUpdates: builder.query<ApiSuccess<ProjectStatusUpdate[]>, string>({
      query: (projectId) => `/api/v1/work/projects/${projectId}/updates`,
      providesTags: ['Work'],
    }),
    createProjectStatusUpdate: builder.mutation<
      ApiSuccess<ProjectStatusUpdate>,
      { projectId: string; body: string; topic?: ProjectUpdateTopic }
    >({
      query: ({ projectId, body, topic }) => ({
        url: `/api/v1/work/projects/${projectId}/updates`,
        method: 'POST',
        body: topic ? { body, topic } : { body },
      }),
      invalidatesTags: ['Work'],
    }),
    getProjectMembers: builder.query<
      ApiSuccess<{
        projectId: string;
        members: WorkProjectMember[];
        pastMembers: WorkProjectPastMember[];
      }>,
      string
    >({
      query: (id) => `/api/v1/work/projects/${id}/members`,
      providesTags: ['Work'],
    }),
    setProjectMembers: builder.mutation<
      ApiSuccess<{
        projectId: string;
        memberCount: number;
        members: WorkProjectMember[];
        pastMembers: WorkProjectPastMember[];
        leadEmployeeId: string;
        leadName: string | null;
      }>,
      { projectId: string; employeeIds: string[]; leadEmployeeId: string }
    >({
      query: ({ projectId, employeeIds, leadEmployeeId }) => ({
        url: `/api/v1/work/projects/${projectId}/members`,
        method: 'PUT',
        body: { employeeIds, leadEmployeeId },
      }),
      invalidatesTags: ['Work'],
    }),
    setWorkProjectStatus: builder.mutation<
      ApiSuccess<WorkProject>,
      { projectId: string; status: 'active' | 'inactive' }
    >({
      query: ({ projectId, status }) => ({
        url: `/api/v1/work/projects/${projectId}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Work'],
    }),
    getEmployeeWorkProjects: builder.query<ApiSuccess<EmployeeWorkProjects>, string>({
      query: (employeeId) => `/api/v1/work/employees/${employeeId}/projects`,
      providesTags: ['Work'],
    }),
    setEmployeeWorkProjects: builder.mutation<
      ApiSuccess<EmployeeWorkProjects>,
      { employeeId: string; projectIds: string[] }
    >({
      query: ({ employeeId, projectIds }) => ({
        url: `/api/v1/work/employees/${employeeId}/projects`,
        method: 'PUT',
        body: { projectIds },
      }),
      invalidatesTags: ['Work'],
    }),
    getProjectPlan: builder.query<ApiSuccess<ProjectPlan>, string>({
      query: (projectId) => `/api/v1/work/projects/${projectId}/plan`,
      providesTags: ['Work'],
    }),
    getProjectGoals: builder.query<
      ApiSuccess<{ projectId: string; goals: ProjectGoalListItem[] }>,
      string
    >({
      query: (projectId) => `/api/v1/work/projects/${projectId}/goals`,
      providesTags: ['Work'],
    }),
    getProjectMilestones: builder.query<
      ApiSuccess<{ projectId: string; milestones: ProjectMilestoneListItem[] }>,
      string
    >({
      query: (projectId) => `/api/v1/work/projects/${projectId}/milestones`,
      providesTags: ['Work'],
    }),
    createProjectGoal: builder.mutation<
      ApiSuccess<ProjectGoal>,
      {
        projectId: string;
        name: string;
        description?: string;
        isPrimary?: boolean;
        sequence?: number;
      }
    >({
      query: ({ projectId, ...body }) => ({
        url: `/api/v1/work/projects/${projectId}/goals`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Work'],
    }),
    updateProjectGoal: builder.mutation<
      ApiSuccess<ProjectGoal>,
      {
        goalId: string;
        body: { name?: string; description?: string; isPrimary?: boolean; sequence?: number };
      }
    >({
      query: ({ goalId, body }) => ({
        url: `/api/v1/work/goals/${goalId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Work'],
    }),
    deleteProjectGoal: builder.mutation<ApiSuccess<{ goalId: string }>, string>({
      query: (goalId) => ({ url: `/api/v1/work/goals/${goalId}`, method: 'DELETE' }),
      invalidatesTags: ['Work'],
    }),
    createProjectMilestone: builder.mutation<
      ApiSuccess<ProjectMilestone>,
      {
        goalId: string;
        name: string;
        description?: string;
        startDate?: string | null;
        targetDate?: string | null;
        status?: ProjectMilestone['status'];
        sequence?: number;
      }
    >({
      query: ({ goalId, ...body }) => ({
        url: `/api/v1/work/goals/${goalId}/milestones`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Work'],
    }),
    updateProjectMilestone: builder.mutation<
      ApiSuccess<ProjectMilestone>,
      {
        milestoneId: string;
        body: {
          name?: string;
          description?: string;
          startDate?: string | null;
          targetDate?: string | null;
          status?: ProjectMilestone['status'];
          sequence?: number;
          changeReason: string;
        };
      }
    >({
      query: ({ milestoneId, body }) => ({
        url: `/api/v1/work/milestones/${milestoneId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Work'],
    }),
    activateProjectMilestone: builder.mutation<
      ApiSuccess<ProjectMilestone>,
      { milestoneId: string; changeReason?: string }
    >({
      query: ({ milestoneId, changeReason }) => ({
        url: `/api/v1/work/milestones/${milestoneId}/activate`,
        method: 'POST',
        body: changeReason ? { changeReason } : {},
      }),
      invalidatesTags: ['Work'],
    }),
    completeProjectMilestone: builder.mutation<
      ApiSuccess<ProjectMilestone>,
      { milestoneId: string; changeReason?: string }
    >({
      query: ({ milestoneId, changeReason }) => ({
        url: `/api/v1/work/milestones/${milestoneId}/complete`,
        method: 'POST',
        body: changeReason ? { changeReason } : {},
      }),
      invalidatesTags: ['Work'],
    }),
    cancelProjectMilestone: builder.mutation<
      ApiSuccess<ProjectMilestone>,
      { milestoneId: string; changeReason?: string }
    >({
      query: ({ milestoneId, changeReason }) => ({
        url: `/api/v1/work/milestones/${milestoneId}/cancel`,
        method: 'POST',
        body: changeReason ? { changeReason } : {},
      }),
      invalidatesTags: ['Work'],
    }),
    deleteProjectMilestone: builder.mutation<ApiSuccess<{ milestoneId: string }>, string>({
      query: (milestoneId) => ({ url: `/api/v1/work/milestones/${milestoneId}`, method: 'DELETE' }),
      invalidatesTags: ['Work'],
    }),
    getMilestoneHistory: builder.query<
      ApiSuccess<{ milestoneId: string; items: MilestoneHistoryEntry[] }>,
      string
    >({
      query: (milestoneId) => `/api/v1/work/milestones/${milestoneId}/history`,
      providesTags: ['Work'],
    }),
    createWorkPriority: builder.mutation<
      ApiSuccess<{ priority: WorkPriority; overCap: boolean; warning: string | null }>,
      {
        employeeId?: string;
        type: WorkPriority['type'];
        projectId?: string | null;
        milestoneId?: string | null;
        regularSubtype?: WorkPriority['regularSubtype'];
        regularSubtypeLabel?: string | null;
        title: string;
        description?: string;
        expectedOutcome?: string;
        successCriteria?: string;
        level: WorkPriority['level'];
      }
    >({
      query: (body) => ({ url: '/api/v1/work/priorities', method: 'POST', body }),
      invalidatesTags: ['Work'],
    }),
    updateWorkPriority: builder.mutation<
      ApiSuccess<WorkPriority>,
      {
        id: string;
        body: {
          title?: string;
          description?: string;
          expectedOutcome?: string;
          successCriteria?: string;
          level?: WorkPriority['level'];
          regularSubtype?: WorkPriority['regularSubtype'];
          regularSubtypeLabel?: string | null;
          status?: WorkPriority['status'];
          incompleteReason?: string | null;
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/work/priorities/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Work'],
    }),
    carryForwardWorkPriority: builder.mutation<
      ApiSuccess<{
        original: WorkPriority;
        next: WorkPriority;
        nextWeek: { start: string; end: string };
      }>,
      { id: string; incompleteReason?: string | null }
    >({
      query: ({ id, incompleteReason }) => ({
        url: `/api/v1/work/priorities/${id}/carry-forward`,
        method: 'POST',
        body: { incompleteReason: incompleteReason ?? null },
      }),
      invalidatesTags: ['Work'],
    }),
    submitWorkPriority: builder.mutation<ApiSuccess<WorkPriority>, string>({
      query: (id) => ({ url: `/api/v1/work/priorities/${id}/submit`, method: 'POST' }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    submitAllWorkPriorities: builder.mutation<
      ApiSuccess<{ submitted: WorkPriority[]; week: WeeklyWorkBoard }>,
      void
    >({
      query: () => ({ url: '/api/v1/work/priorities/submit-all', method: 'POST' }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    approveWorkPriority: builder.mutation<ApiSuccess<WorkPriority>, string>({
      query: (id) => ({ url: `/api/v1/work/priorities/${id}/approve`, method: 'POST' }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    approveAllWorkPriorities: builder.mutation<
      ApiSuccess<{ approved: WorkPriority[]; week: WeeklyWorkBoard }>,
      { employeeId: string; date?: string }
    >({
      query: (body) => ({ url: '/api/v1/work/priorities/approve-all', method: 'POST', body }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    requestWorkPriorityResubmit: builder.mutation<
      ApiSuccess<WorkPriority>,
      { id: string; comment: string }
    >({
      query: ({ id, comment }) => ({
        url: `/api/v1/work/priorities/${id}/request-resubmit`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    getWeeklyWorkUpdateBoard: builder.query<ApiSuccess<WeeklyWorkUpdateBoard>, void>({
      query: () => '/api/v1/work/weekly-updates',
      providesTags: ['Work'],
    }),
    getWeeklyPptAdminBoard: builder.query<
      ApiSuccess<WeeklyPptAdminBoard>,
      { weekStart?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/weekly-updates/admin',
        params:
          arg && 'weekStart' in arg && arg.weekStart ? { weekStart: arg.weekStart } : undefined,
      }),
      providesTags: ['Work'],
    }),
    getWeeklyPptGmShares: builder.query<ApiSuccess<WeeklyPptGmShares>, void>({
      query: () => '/api/v1/work/weekly-updates/shares',
      providesTags: ['Work'],
    }),
    shareWeeklyPptToGm: builder.mutation<
      ApiSuccess<{
        share: {
          id: string;
          weekStart: string;
          weekEnd: string;
          sharedAt: string;
          fileCount: number;
        };
        recipients: number;
        added: number;
      }>,
      { weekStart?: string } | void
    >({
      query: (body) => ({
        url: '/api/v1/work/weekly-updates/share-to-gm',
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    createWeeklyWorkUpdateUpload: builder.mutation<
      ApiSuccess<WeeklyWorkUpdateUploadSession>,
      { fileName: string; contentType: string; sizeBytes: number }
    >({
      query: (body) => ({ url: '/api/v1/work/weekly-updates/upload', method: 'POST', body }),
      invalidatesTags: ['Work'],
    }),
    getWeeklyWorkUpdateDownload: builder.query<
      ApiSuccess<{ url: string; fileName: string }>,
      { id: string; shareId?: string } | string
    >({
      query: (arg) => {
        const id = typeof arg === 'string' ? arg : arg.id;
        const shareId = typeof arg === 'string' ? undefined : arg.shareId;
        return {
          url: `/api/v1/work/weekly-updates/${id}/download`,
          params: shareId ? { shareId } : undefined,
        };
      },
    }),
    getMyPptConcerns: builder.query<ApiSuccess<PptUploadConcern[]>, void>({
      query: () => '/api/v1/work/ppt-concerns/mine',
      providesTags: ['Work'],
    }),
    getPptConcernsDesk: builder.query<
      ApiSuccess<PptUploadConcern[]>,
      { status?: 'pending' | 'approved' | 'rejected' } | void
    >({
      query: (arg) => ({
        url: '/api/v1/work/ppt-concerns',
        params: arg?.status ? { status: arg.status } : undefined,
      }),
      providesTags: ['Work'],
    }),
    createPptConcern: builder.mutation<
      ApiSuccess<{
        concern: PptUploadConcern;
        screenshotUpload: {
          uploadUrl: string;
          token: string;
          path: string;
          bucket: string;
        } | null;
      }>,
      {
        kind: 'weekly' | 'jc';
        weekStart?: string;
        reason: string;
        screenshotFileName?: string;
        screenshotContentType?: string;
        screenshotSizeBytes?: number;
      }
    >({
      query: (body) => ({ url: '/api/v1/work/ppt-concerns', method: 'POST', body }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    reviewPptConcern: builder.mutation<
      ApiSuccess<PptUploadConcern>,
      { id: string; status: 'approved' | 'rejected'; reviewNote?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/work/ppt-concerns/${id}/review`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    getJcPptBoard: builder.query<ApiSuccess<JcPptEmployeeBoard>, void>({
      query: () => '/api/v1/work/jc',
      providesTags: ['Work'],
    }),
    createJcPptUpload: builder.mutation<
      ApiSuccess<JcPptUploadSession>,
      {
        fileName: string;
        contentType: string;
        sizeBytes: number;
        paperTitle: string;
        doiUrl: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/work/jc/upload', method: 'POST', body }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    getJcPptDownload: builder.query<ApiSuccess<{ url: string; fileName: string }>, string>({
      query: (id) => `/api/v1/work/jc/${id}/download`,
    }),
    getJcPptCsoBoard: builder.query<ApiSuccess<JcPptCsoBoard>, void>({
      query: () => '/api/v1/work/jc/admin',
      providesTags: ['Work'],
    }),
    getJcPptGmBoard: builder.query<ApiSuccess<JcPptGmBoard>, void>({
      query: () => '/api/v1/work/jc/gm',
      providesTags: ['Work'],
    }),
    gmDownloadJcPpt: builder.mutation<ApiSuccess<JcPptConsumeResult>, string>({
      query: (id) => ({ url: `/api/v1/work/jc/${id}/gm-download`, method: 'POST' }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmEmailJcPpt: builder.mutation<
      ApiSuccess<JcPptConsumeResult>,
      { id: string; recipientEmail: string }
    >({
      query: ({ id, recipientEmail }) => ({
        url: `/api/v1/work/jc/${id}/gm-email`,
        method: 'POST',
        body: { recipientEmail },
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmDeleteJcPpt: builder.mutation<ApiSuccess<JcPptConsumeResult>, string>({
      query: (id) => ({ url: `/api/v1/work/jc/${id}/gm-delete`, method: 'POST' }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmDeleteAllJcPpts: builder.mutation<ApiSuccess<{ removed: number }>, void>({
      query: () => ({ url: '/api/v1/work/jc/gm-delete-all', method: 'POST' }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmDownloadWeeklyPpt: builder.mutation<
      ApiSuccess<WeeklyPptConsumeResult>,
      { id: string; shareId: string }
    >({
      query: ({ id, shareId }) => ({
        url: `/api/v1/work/weekly-updates/${id}/gm-download`,
        method: 'POST',
        body: { shareId },
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmEmailWeeklyPpt: builder.mutation<
      ApiSuccess<WeeklyPptConsumeResult>,
      { id: string; shareId: string; recipientEmail: string }
    >({
      query: ({ id, shareId, recipientEmail }) => ({
        url: `/api/v1/work/weekly-updates/${id}/gm-email`,
        method: 'POST',
        body: { shareId, recipientEmail },
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmDeleteWeeklyPpt: builder.mutation<
      ApiSuccess<WeeklyPptConsumeResult>,
      { id: string; shareId: string }
    >({
      query: ({ id, shareId }) => ({
        url: `/api/v1/work/weekly-updates/${id}/gm-delete`,
        method: 'POST',
        body: { shareId },
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    gmDeleteAllWeeklyPptsInShare: builder.mutation<ApiSuccess<{ removed: number }>, string>({
      query: (shareId) => ({
        url: `/api/v1/work/weekly-updates/shares/${shareId}/gm-delete-all`,
        method: 'POST',
      }),
      invalidatesTags: ['Work', 'Notifications'],
    }),
    createWorkProject: builder.mutation<
      ApiSuccess<WorkProject>,
      { name: string; code: string; leadEmployeeId: string; employeeIds?: string[] }
    >({
      query: (body) => ({ url: '/api/v1/work/projects', method: 'POST', body }),
      invalidatesTags: ['Work'],
    }),
    getAttendanceDay: builder.query<ApiSuccess<AttendanceDaySummary>, { date?: string } | void>({
      query: (arg) => ({
        url: '/api/v1/attendance',
        params: arg && 'date' in arg && arg.date ? { date: arg.date } : undefined,
      }),
      providesTags: ['Attendance'],
    }),
    getAttendanceImports: builder.query<
      ApiSuccess<AttendanceImport[]>,
      { publishedOnly?: boolean } | void
    >({
      query: (arg) => ({
        url: '/api/v1/attendance/imports',
        params: arg?.publishedOnly ? { published: 'true' } : undefined,
      }),
      providesTags: ['AttendanceImports'],
    }),
    getAttendanceImport: builder.query<
      ApiSuccess<AttendanceImportDetail>,
      { id: string; publishedOnly?: boolean }
    >({
      query: ({ id, publishedOnly }) => ({
        url: `/api/v1/attendance/imports/${id}`,
        params: publishedOnly ? { published: 'true' } : undefined,
      }),
      providesTags: (_r, _e, { id }) => [{ type: 'AttendanceImports', id }],
    }),
    getAttendanceImportCard: builder.query<
      ApiSuccess<{ import: AttendanceImport; card: AttendanceReviewCard }>,
      { id: string; employeeId: string; publishedOnly?: boolean }
    >({
      query: ({ id, employeeId, publishedOnly }) => ({
        url: `/api/v1/attendance/imports/${id}/employees/${employeeId}`,
        params: publishedOnly ? { published: 'true' } : undefined,
      }),
      providesTags: (_r, _e, arg) => [{ type: 'AttendanceImports', id: arg.id }],
    }),
    uploadAttendanceImport: builder.mutation<
      ApiSuccess<AttendanceImportDetail>,
      { period: string; fileName: string; contentBase64: string }
    >({
      query: (body) => ({ url: '/api/v1/attendance/imports', method: 'POST', body }),
      invalidatesTags: ['AttendanceImports', 'Attendance'],
    }),
    decideAttendanceReview: builder.mutation<
      ApiSuccess<AttendanceReviewDay>,
      { id: string; action: 'FULL_LOP' | 'HALF_LOP' | 'NO_LOP' | 'EXCLUDE'; reason?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/attendance/reviews/${id}/decide`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AttendanceImports'],
    }),
    confirmAttendanceImport: builder.mutation<
      ApiSuccess<AttendanceImportDetail>,
      { id: string; salarySlipEmployeeIds: string[] }
    >({
      query: ({ id, salarySlipEmployeeIds }) => ({
        url: `/api/v1/attendance/imports/${id}/confirm`,
        method: 'POST',
        body: { salarySlipEmployeeIds },
      }),
      invalidatesTags: ['AttendanceImports', 'Attendance'],
    }),
    rejectAttendanceImport: builder.mutation<ApiSuccess<AttendanceImport>, string>({
      query: (id) => ({ url: `/api/v1/attendance/imports/${id}/reject`, method: 'POST' }),
      invalidatesTags: ['AttendanceImports', 'Attendance'],
    }),
    deleteAttendanceImport: builder.mutation<ApiSuccess<{ deleted: boolean }>, string>({
      query: (id) => ({ url: `/api/v1/attendance/imports/${id}`, method: 'DELETE' }),
      invalidatesTags: ['AttendanceImports', 'Attendance'],
    }),
    getPayrollRuns: builder.query<ApiSuccess<PayrollRun[]>, void>({
      query: () => '/api/v1/payroll/runs',
      providesTags: ['PayrollRuns'],
    }),
    getPayrollImports: builder.query<ApiSuccess<ConfirmedPayrollImport[]>, void>({
      query: () => '/api/v1/payroll/imports',
      providesTags: ['PayrollRuns'],
    }),
    getPayrollPreErpMonths: builder.query<
      ApiSuccess<PayrollPreErpMonth[]>,
      { financialYear?: string } | void
    >({
      query: (args) => {
        const fy = args && 'financialYear' in args ? args.financialYear : undefined;
        const qs = fy ? `?financialYear=${encodeURIComponent(fy)}` : '';
        return `/api/v1/payroll/pre-erp-months${qs}`;
      },
      providesTags: ['PayrollRuns'],
    }),
    getPayrollRun: builder.query<ApiSuccess<PayrollRunDetail>, string>({
      query: (id) => `/api/v1/payroll/runs/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'PayrollRuns', id }],
    }),
    getPayrollPreview: builder.query<ApiSuccess<PayrollPreview>, string>({
      query: (importId) => `/api/v1/payroll/preview?importId=${encodeURIComponent(importId)}`,
    }),
    calculatePayroll: builder.mutation<ApiSuccess<PayrollRunDetail>, CalculatePayrollInput>({
      query: (body) => ({ url: '/api/v1/payroll/calculate', method: 'POST', body }),
      invalidatesTags: ['PayrollRuns'],
    }),
    publishPayroll: builder.mutation<
      ApiSuccess<PayrollRunDetail>,
      { id: string; slipIds?: string[] }
    >({
      query: ({ id, slipIds }) => ({
        url: `/api/v1/payroll/runs/${id}/publish`,
        method: 'POST',
        body: slipIds?.length ? { slipIds } : {},
      }),
      invalidatesTags: ['PayrollRuns', 'Notifications'],
    }),
    getMyPayslips: builder.query<ApiSuccess<SalarySlip[]>, void>({
      query: () => '/api/v1/payroll/slips/me',
      providesTags: ['PayrollRuns'],
    }),
    getPayslip: builder.query<ApiSuccess<SalarySlipDetail>, string>({
      query: (id) => `/api/v1/payroll/slips/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'PayrollRuns', id }],
    }),
    getPayslipPlaygroundSeed: builder.query<ApiSuccess<PayslipPlaygroundSeed>, void>({
      query: () => '/api/v1/payroll/playground/seed',
    }),
    previewPayslipPlayground: builder.mutation<
      ApiSuccess<PayslipPlaygroundPreview>,
      PayslipPlaygroundPreviewInput
    >({
      query: (body) => ({ url: '/api/v1/payroll/playground/preview', method: 'POST', body }),
    }),
    getShifts: builder.query<ApiSuccess<Shift[]>, void>({
      query: () => '/api/v1/shifts',
      providesTags: ['Shifts'],
    }),
    createShift: builder.mutation<
      ApiSuccess<Shift>,
      {
        name: string;
        startTime: string;
        endTime: string;
        minimumDurationMinutes: number;
        gracePeriodMinutes?: number;
        flexible?: boolean;
      }
    >({
      query: (body) => ({ url: '/api/v1/shifts', method: 'POST', body }),
      invalidatesTags: ['Shifts'],
    }),
    updateShift: builder.mutation<
      ApiSuccess<Shift>,
      {
        id: string;
        body: {
          name?: string;
          startTime?: string;
          endTime?: string;
          minimumDurationMinutes?: number;
          gracePeriodMinutes?: number;
          flexible?: boolean;
          active?: boolean;
        };
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/shifts/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Shifts'],
    }),
    getShiftAssignments: builder.query<ApiSuccess<ShiftAssignment[]>, void>({
      query: () => '/api/v1/shift-assignments',
      providesTags: ['Shifts'],
    }),
    createShiftAssignment: builder.mutation<
      ApiSuccess<ShiftAssignment>,
      { employeeId: string; shiftId: string; effectiveFrom?: string }
    >({
      query: (body) => ({ url: '/api/v1/shift-assignments', method: 'POST', body }),
      invalidatesTags: ['Shifts', 'Notifications', 'MySchedule'],
    }),
    deleteShiftAssignment: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/shift-assignments/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Shifts', 'Notifications', 'MySchedule'],
    }),
    getGrievances: builder.query<
      ApiSuccess<Grievance[]>,
      { status?: string; scope?: 'mine' | 'assigned' | 'queue' } | void
    >({
      query: (arg) => ({
        url: '/api/v1/grievances',
        params:
          arg && typeof arg === 'object'
            ? {
                ...(arg.status ? { status: arg.status } : {}),
                ...(arg.scope ? { scope: arg.scope } : {}),
              }
            : undefined,
      }),
      providesTags: ['Grievances'],
    }),
    getGrievanceCounts: builder.query<
      ApiSuccess<GrievanceCounts>,
      { scope?: 'mine' | 'assigned' | 'queue' } | void
    >({
      query: (arg) => ({
        url: '/api/v1/grievance-counts',
        params: arg && arg.scope ? { scope: arg.scope } : undefined,
      }),
      providesTags: ['Grievances'],
    }),
    getGrievanceHandlers: builder.query<ApiSuccess<GrievanceHandler[]>, void>({
      query: () => '/api/v1/grievance-handlers',
    }),
    getGrievance: builder.query<ApiSuccess<GrievanceDetail>, string>({
      query: (id) => `/api/v1/grievances/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Grievances', id }],
    }),
    createGrievance: builder.mutation<
      ApiSuccess<Grievance>,
      { category: string; subject: string; description: string }
    >({
      query: (body) => ({ url: '/api/v1/grievances', method: 'POST', body }),
      invalidatesTags: ['Grievances', 'Notifications'],
    }),
    addGrievanceComment: builder.mutation<
      ApiSuccess<GrievanceDetail>,
      { id: string; body: string; visibility?: 'EMPLOYEE' | 'INTERNAL' }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/grievances/${id}/comments`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Grievances', 'Notifications'],
    }),
    assignGrievance: builder.mutation<
      ApiSuccess<GrievanceDetail>,
      { id: string; assigneeId: string }
    >({
      query: ({ id, assigneeId }) => ({
        url: `/api/v1/grievances/${id}/assign`,
        method: 'POST',
        body: { assigneeId },
      }),
      invalidatesTags: ['Grievances', 'Notifications'],
    }),
    changeGrievanceStatus: builder.mutation<
      ApiSuccess<GrievanceDetail>,
      { id: string; status: string }
    >({
      query: ({ id, status }) => ({
        url: `/api/v1/grievances/${id}/status`,
        method: 'POST',
        body: { status },
      }),
      invalidatesTags: ['Grievances', 'Notifications'],
    }),
    resolveGrievance: builder.mutation<
      ApiSuccess<GrievanceDetail>,
      { id: string; resolution: string }
    >({
      query: ({ id, resolution }) => ({
        url: `/api/v1/grievances/${id}/resolve`,
        method: 'POST',
        body: { resolution },
      }),
      invalidatesTags: ['Grievances', 'Notifications'],
    }),
    createGrievanceAttachment: builder.mutation<
      ApiSuccess<GrievanceUploadSession>,
      { id: string; fileName: string; contentType: string; sizeBytes: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/grievances/${id}/attachments`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Grievances', 'Notifications'],
    }),
    getGrievanceAttachmentUrl: builder.query<
      ApiSuccess<{ url: string }>,
      { id: string; attachmentId: string }
    >({
      query: ({ id, attachmentId }) => `/api/v1/grievances/${id}/attachments/${attachmentId}/url`,
    }),
    getPolicies: builder.query<ApiSuccess<HrPolicy[]>, void>({
      query: () => '/api/v1/policies',
      providesTags: ['Policies'],
    }),
    getCompanyPolicies: builder.query<ApiSuccess<CompanyPolicy[]>, void>({
      query: () => '/api/v1/policies/company',
      providesTags: ['Policies'],
    }),
    getPolicy: builder.query<ApiSuccess<HrPolicy>, string>({
      query: (id) => `/api/v1/policies/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Policies', id }],
    }),
    createPolicy: builder.mutation<
      ApiSuccess<HrPolicy>,
      {
        title: string;
        content: string;
        versionLabel?: string;
        effectiveDate?: string;
        acknowledgementRequired?: boolean;
      }
    >({
      query: (body) => ({ url: '/api/v1/policies', method: 'POST', body }),
      invalidatesTags: ['Policies'],
    }),
    publishPolicy: builder.mutation<
      ApiSuccess<HrPolicy>,
      {
        id: string;
        content?: string;
        versionLabel?: string;
        effectiveDate?: string;
        acknowledgementRequired?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({ url: `/api/v1/policies/${id}/publish`, method: 'POST', body }),
      invalidatesTags: ['Policies'],
    }),
    acknowledgePolicy: builder.mutation<ApiSuccess<HrPolicy>, string>({
      query: (id) => ({ url: `/api/v1/policies/${id}/acknowledge`, method: 'POST' }),
      invalidatesTags: ['Policies'],
    }),
    getPolicyAcknowledgements: builder.query<
      ApiSuccess<PolicyAcknowledgementReport>,
      { id: string; version?: string }
    >({
      query: ({ id, version }) => ({
        url: `/api/v1/policies/${id}/acknowledgements`,
        params: version ? { version } : undefined,
      }),
      providesTags: ['Policies'],
    }),
    getNotifications: builder.query<ApiSuccess<NotificationItem[]>, { unread?: boolean } | void>({
      query: (arg) => ({
        url: '/api/v1/notifications',
        params: arg && 'unread' in arg && arg.unread ? { unread: 'true' } : undefined,
      }),
      providesTags: ['Notifications'],
    }),
    getNotificationUnreadCount: builder.query<ApiSuccess<{ count: number }>, void>({
      query: () => '/api/v1/notifications/unread-count',
      providesTags: ['Notifications'],
    }),
    markNotificationRead: builder.mutation<ApiSuccess<NotificationItem>, string>({
      query: (id) => ({ url: `/api/v1/notifications/${id}/read`, method: 'POST' }),
      invalidatesTags: ['Notifications'],
    }),
    markAllNotificationsRead: builder.mutation<ApiSuccess<{ updated: number }>, void>({
      query: () => ({ url: '/api/v1/notifications/read-all', method: 'POST' }),
      invalidatesTags: ['Notifications'],
    }),
    subscribeWebPush: builder.mutation<
      ApiSuccess<{ subscribed: boolean }>,
      { endpoint: string; keys: { p256dh: string; auth: string } }
    >({
      query: (body) => ({ url: '/api/v1/web-push/subscribe', method: 'POST', body }),
    }),
    unsubscribeWebPush: builder.mutation<ApiSuccess<{ revoked: boolean }>, { endpoint: string }>({
      query: (body) => ({ url: '/api/v1/web-push/subscribe', method: 'DELETE', body }),
    }),
    getFaqContactTargets: builder.query<ApiSuccess<FaqContactTarget[]>, void>({
      query: () => '/api/v1/faq/contact-targets',
    }),
    sendFaqContact: builder.mutation<
      ApiSuccess<FaqContactResult>,
      { roleCode: string; subject: string; message: string }
    >({
      query: (body) => ({ url: '/api/v1/faq/contact', method: 'POST', body }),
    }),
    getReportsOverview: builder.query<
      ApiSuccess<ReportsOverview>,
      { from?: string; to?: string; period?: string; companyId?: string } | void
    >({
      query: (arg) => ({
        url: '/api/v1/reports/overview',
        params: arg ?? undefined,
      }),
      providesTags: ['Reports'],
    }),
    getInventoryOverview: builder.query<ApiSuccess<InventoryOverview>, void>({
      query: () => '/api/v1/inventory/overview',
      providesTags: ['InventoryOverview'],
    }),
    getInventoryAdminOverview: builder.query<ApiSuccess<InventoryAdminOverview>, void>({
      query: () => '/api/v1/inventory/admin-overview',
      providesTags: ['InventoryOverview'],
    }),
    getInventoryLocations: builder.query<ApiSuccess<InventoryLocation[]>, void>({
      query: () => '/api/v1/inventory/locations',
      providesTags: ['InventoryLocations'],
    }),
    createInventoryLocation: builder.mutation<
      ApiSuccess<InventoryLocation>,
      {
        code: string;
        name: string;
        description?: string;
        locationType?: InventoryLocation['locationType'];
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/locations', method: 'POST', body }),
      invalidatesTags: ['InventoryLocations', 'InventoryOverview'],
    }),
    updateInventoryLocation: builder.mutation<
      ApiSuccess<InventoryLocation>,
      {
        id: string;
        body: Partial<{
          code: string;
          name: string;
          description: string;
          locationType: InventoryLocation['locationType'];
          status: InventoryLocation['status'];
        }>;
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/locations/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventoryLocations', 'InventoryOverview'],
    }),
    getInventoryCategories: builder.query<ApiSuccess<InventoryCategory[]>, void>({
      query: () => '/api/v1/inventory/categories',
      providesTags: ['InventoryCategories'],
    }),
    createInventoryCategory: builder.mutation<
      ApiSuccess<InventoryCategory>,
      {
        name: string;
        deductionMode: 'measured' | 'box';
        defaultAlertMode?: InventoryCategory['defaultAlertMode'];
        defaultReorderQty?: number | null;
        defaultVelocityDays?: number;
        defaultExpiryLeadDays?: number;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/categories', method: 'POST', body }),
      invalidatesTags: ['InventoryCategories', 'InventoryOverview'],
    }),
    updateInventoryCategory: builder.mutation<
      ApiSuccess<InventoryCategory>,
      {
        id: string;
        body: Partial<{
          name: string;
          defaultAlertMode: InventoryCategory['defaultAlertMode'];
          defaultReorderQty: number | null;
          defaultVelocityDays: number;
          defaultExpiryLeadDays: number;
        }>;
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/categories/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventoryCategories', 'InventoryLots', 'InventoryOverview'],
    }),
    getInventoryCatalog: builder.query<ApiSuccess<InventoryCatalogItem[]>, void>({
      query: () => '/api/v1/inventory/catalog',
      providesTags: ['InventoryCatalog'],
    }),
    createInventoryCatalogItem: builder.mutation<
      ApiSuccess<InventoryCatalogItem>,
      {
        categoryId: string;
        name: string;
        brandName?: string;
        catalogNumber?: string;
        casNumber?: string;
        unit: string;
        defaultQtyChips?: number[];
        alertMode?: InventoryCatalogItem['alertMode'];
        reorderQty?: number | null;
        velocityDays?: number | null;
        expiryLeadDays?: number | null;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/catalog', method: 'POST', body }),
      invalidatesTags: ['InventoryCatalog', 'InventoryLots', 'InventoryOverview'],
    }),
    updateInventoryCatalogItem: builder.mutation<
      ApiSuccess<InventoryCatalogItem>,
      {
        id: string;
        body: Partial<{
          categoryId: string;
          name: string;
          brandName: string;
          catalogNumber: string;
          casNumber: string;
          unit: string;
          defaultQtyChips: number[];
          alertMode: InventoryCatalogItem['alertMode'];
          reorderQty: number | null;
          velocityDays: number | null;
          expiryLeadDays: number | null;
          notes: string;
          status: InventoryCatalogItem['status'];
        }>;
      }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/inventory/catalog/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_result, _error, { body }) => [
        'InventoryCatalog',
        'InventoryLots',
        'InventoryOverview',
        ...(body.categoryId !== undefined
          ? ([
              'InventoryPreLots',
              'InventoryPlastic',
              'InventoryCentralQrs',
              'InventoryStorage',
              'InventoryLab',
              'InventoryAlerts',
            ] as const)
          : []),
      ],
    }),
    getInventoryEmployeeOptions: builder.query<ApiSuccess<InventoryEmployeeOption[]>, void>({
      query: () => '/api/v1/inventory/employee-options',
    }),
    getInventoryAuthorizations: builder.query<ApiSuccess<InventoryAuthorization[]>, void>({
      query: () => '/api/v1/inventory/authorizations',
      providesTags: ['InventoryAuthorizations'],
    }),
    upsertInventoryAuthorization: builder.mutation<
      ApiSuccess<InventoryAuthorization>,
      {
        employeeId: string;
        canUsage: boolean;
        canReceipt: boolean;
        canPrep: boolean;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/authorizations', method: 'POST', body }),
      invalidatesTags: ['InventoryAuthorizations', 'InventoryOverview'],
    }),
    deleteInventoryAuthorization: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/inventory/authorizations/${id}`, method: 'DELETE' }),
      invalidatesTags: ['InventoryAuthorizations', 'InventoryOverview'],
    }),
    getInventoryLots: builder.query<ApiSuccess<InventoryLot[]>, void>({
      query: () => ({ url: '/api/v1/inventory/lots', cache: 'no-store' }),
      providesTags: ['InventoryLots'],
    }),
    getInventoryDnaSampleLookups: builder.query<ApiSuccess<InventoryDnaSampleLookups>, void>({
      query: () => ({ url: '/api/v1/inventory/dna-samples/lookups', cache: 'no-store' }),
      providesTags: ['InventoryLots'],
    }),
    getInventoryDnaSamples: builder.query<ApiSuccess<InventoryDnaSample[]>, void>({
      query: () => ({ url: '/api/v1/inventory/dna-samples', cache: 'no-store' }),
      providesTags: ['InventoryLots'],
    }),
    createInventoryDnaSample: builder.mutation<
      ApiSuccess<InventoryDnaSample>,
      {
        sampleId: string;
        batch: string;
        concentration?: string;
        a260a280?: string;
        a260a230?: string;
        volumeUl?: string;
        locationId?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/dna-samples', method: 'POST', body }),
      invalidatesTags: ['InventoryLots', 'InventoryOverview', 'InventoryStorage'],
    }),
    getInventoryItemLots: builder.query<ApiSuccess<InventoryItemLotSummary[]>, void>({
      query: () => ({ url: '/api/v1/inventory/item-lots', cache: 'no-store' }),
      providesTags: ['InventoryLots'],
    }),
    getInventoryItemLot: builder.query<ApiSuccess<InventoryItemLotDetail>, string>({
      query: (catalogItemId) =>
        `/api/v1/inventory/item-lots/${encodeURIComponent(catalogItemId)}`,
      providesTags: (_result, _error, catalogItemId) => [
        { type: 'InventoryLots', id: `item-${catalogItemId}` },
      ],
    }),
    getInventoryItemLotBatch: builder.query<
      ApiSuccess<InventoryItemLotBatchDetail>,
      { catalogItemId: string; lot: string }
    >({
      query: ({ catalogItemId, lot }) =>
        `/api/v1/inventory/item-lots/${encodeURIComponent(catalogItemId)}/batch?lot=${encodeURIComponent(lot)}`,
      providesTags: (_result, _error, { catalogItemId, lot }) => [
        { type: 'InventoryLots', id: `item-${catalogItemId}-${lot}` },
      ],
    }),
    getInventoryMasterMixLots: builder.query<ApiSuccess<InventoryMasterMixLot[]>, void>({
      query: () => ({ url: '/api/v1/inventory/master-mix', cache: 'no-store' }),
      providesTags: ['InventoryMasterMix'],
    }),
    getInventoryMasterMixLot: builder.query<ApiSuccess<InventoryMasterMixLotDetail>, string>({
      query: (id) => `/api/v1/inventory/master-mix/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'InventoryMasterMix', id }],
    }),
    getInventoryMasterMixEmployeeOptions: builder.query<
      ApiSuccess<InventoryEmployeeOption[]>,
      void
    >({
      query: () => '/api/v1/inventory/master-mix/employee-options',
    }),
    allotInventoryMasterMixVial: builder.mutation<
      ApiSuccess<InventoryMasterMixLotDetail>,
      { id: string; vialId: string; employeeId: string }
    >({
      query: ({ id, vialId, employeeId }) => ({
        url: `/api/v1/inventory/master-mix/${encodeURIComponent(id)}/allot`,
        method: 'POST',
        body: { vialId, employeeId },
      }),
      invalidatesTags: [
        'InventoryMasterMix',
        'InventoryLots',
        'InventoryStorage',
        'InventoryOverview',
      ],
    }),
    getInventoryPreLots: builder.query<ApiSuccess<InventoryPreLot[]>, void>({
      query: () => '/api/v1/inventory/pre-lots',
      providesTags: ['InventoryPreLots'],
    }),
    getInventoryUserAdded: builder.query<ApiSuccess<InventoryUserAddedItem[]>, void>({
      query: () => '/api/v1/inventory/user-added',
      providesTags: ['InventoryUserAdded'],
    }),
    getInventoryDistilledWater: builder.query<ApiSuccess<InventoryDistilledWaterOverview>, void>({
      query: () => '/api/v1/inventory/distilled-water',
      providesTags: ['InventoryDistilledWater'],
    }),
    promoteInventoryPreLot: builder.mutation<
      ApiSuccess<{ lot: InventoryLot; preLotId: string }>,
      {
        id: string;
        body: {
          catalogItemId: string;
          locationId: string;
          qty: number;
          unit?: string;
          notes?: string;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/pre-lots/${id}/promote`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'InventoryPreLots',
        'InventoryLots',
        'InventoryOverview',
        'InventoryStorage',
        'InventoryCentralQrs',
      ],
    }),
    getInventoryLot: builder.query<ApiSuccess<InventoryLot>, string>({
      query: (id) => `/api/v1/inventory/lots/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'InventoryLots', id }],
    }),
    receiveInventoryLot: builder.mutation<
      ApiSuccess<InventoryLot>,
      {
        catalogItemId: string;
        locationId: string;
        centralQrId: string;
        supplierName?: string;
        supplierType?: InventoryLot['supplierType'];
        purchaseDate: string;
        qty: number;
        quantity?: number;
        unit?: string;
        totalCost?: number;
        expiryDate?: string | null;
        openedOn?: string | null;
        qtyChips?: number[];
        notes?: string;
        manufacturerLot?: string;
        internalCode?: string;
        batchNumber?: string;
        manufacturedOn?: string | null;
        packedOn?: string | null;
        molecularFormula?: string;
        molecularWeight?: string;
        purity?: string;
        physicalState?: string;
        packingBox?: string;
        storageCondition?: string;
        storageLocation?: string;
        storageGuideline?: string;
        sdsUrl?: string;
        coaUrl?: string;
        tdsUrl?: string;
        kitComponents?: Array<{
          name: string;
          mkuId?: string;
          refId?: string;
          catalogueId?: string;
          lotNumber?: string;
          batchNumber?: string;
        }>;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/lots', method: 'POST', body }),
      invalidatesTags: [
        'InventoryLots',
        'InventoryMasterMix',
        'InventoryOverview',
        'InventoryCentralQrs',
        'InventoryStorage',
      ],
    }),
    recordInventoryKitReactions: builder.mutation<
      ApiSuccess<InventoryLot>,
      { id: string; reactions: number }
    >({
      query: ({ id, reactions }) => ({
        url: `/api/v1/inventory/lots/${id}/kit-reactions`,
        method: 'POST',
        body: { reactions },
      }),
      invalidatesTags: ['InventoryLots', 'InventoryOverview', 'InventoryStorage'],
    }),
    uploadInventoryLotDocument: builder.mutation<
      ApiSuccess<InventoryLotDocument[]>,
      {
        lotIds: string[];
        kind: 'sds' | 'coa' | 'tds';
        fileName: string;
        contentBase64: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/lots/documents', method: 'POST', body }),
      invalidatesTags: ['InventoryLots'],
    }),
    getInventoryLotDocumentPdf: builder.query<
      ApiSuccess<InventoryLotDocumentPdf>,
      { id: string; kind: 'sds' | 'coa' | 'tds' }
    >({
      query: ({ id, kind }) => `/api/v1/inventory/lots/${id}/documents/${kind}/pdf`,
    }),
    getInventoryLotPrint: builder.query<ApiSuccess<InventoryLotPrint>, string>({
      query: (id) => `/api/v1/inventory/lots/${id}/print`,
    }),
    getInventoryLotMovements: builder.query<ApiSuccess<InventoryMovement[]>, string>({
      query: (id) => `/api/v1/inventory/lots/${id}/movements`,
      providesTags: (_r, _e, id) => [{ type: 'InventoryLots', id: `${id}-movements` }],
    }),
    updateInventoryLotIdentity: builder.mutation<
      ApiSuccess<InventoryLot>,
      { id: string; body: { manufacturerLot?: string; internalCode?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/lots/${encodeURIComponent(id)}/identity`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InventoryLots', 'InventoryStorage'],
    }),
    adjustInventoryLot: builder.mutation<
      ApiSuccess<InventoryLot>,
      { id: string; body: { remainingQty: number; notes: string; unit?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/lots/${id}/adjust`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InventoryLots', 'InventoryOverview', 'InventoryStorage'],
    }),
    transferInventoryLotInsideLab: builder.mutation<
      ApiSuccess<InventoryLotTransferResult>,
      { id: string; body?: { notes?: string; employeeId?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/lots/${id}/transfer-inside-lab`,
        method: 'POST',
        body: body ?? {},
      }),
      invalidatesTags: [
        'InventoryLots',
        'InventoryOverview',
        'InventoryStorage',
        'InventoryCentralQrs',
      ],
    }),
    getInventoryStorageArea: builder.query<ApiSuccess<InventoryStorageArea>, InventoryStorageKind>({
      query: (kind) => `/api/v1/inventory/storage/${encodeURIComponent(kind)}`,
      providesTags: (_r, _e, kind) => [{ type: 'InventoryStorage', id: kind }, 'InventoryStorage'],
    }),
    getInventoryLotExpense: builder.query<ApiSuccess<InventoryLotExpense>, string>({
      query: (id) => `/api/v1/inventory/lots/${id}/expense`,
      providesTags: (_r, _e, id) => [{ type: 'InventoryLots', id: `${id}-expense` }],
    }),
    getInventoryCentralQrs: builder.query<ApiSuccess<InventoryCentralQr[]>, void>({
      query: () => '/api/v1/inventory/central-qrs',
      providesTags: ['InventoryCentralQrs'],
    }),
    getInventoryCentralQrPrint: builder.query<ApiSuccess<InventoryCentralQrPrint>, string>({
      query: (id) => `/api/v1/inventory/central-qrs/${id}/print`,
    }),
    getInventoryLabActivities: builder.query<ApiSuccess<InventoryLabActivity[]>, void>({
      query: () => '/api/v1/inventory/lab/activities',
      providesTags: ['InventoryLab'],
    }),
    createInventoryLabActivity: builder.mutation<
      ApiSuccess<InventoryLabActivity>,
      {
        name: string;
        description?: string;
        sortOrder?: number;
        usageMode?: 'method' | 'pcr' | 'recipe' | 'gel';
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/lab/activities', method: 'POST', body }),
      invalidatesTags: ['InventoryLab'],
    }),
    updateInventoryLabActivity: builder.mutation<
      ApiSuccess<InventoryLabActivity>,
      {
        id: string;
        body: {
          name?: string;
          description?: string;
          sortOrder?: number;
          status?: 'active' | 'inactive';
          usageMode?: 'method' | 'pcr' | 'recipe' | 'gel';
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/lab/activities/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventoryLab'],
    }),
    deleteInventoryLabActivity: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/inventory/lab/activities/${id}`, method: 'DELETE' }),
      invalidatesTags: ['InventoryLab'],
    }),
    getInventoryLabGelChart: builder.query<ApiSuccess<InventoryLabGelChart>, string>({
      query: (activityId) =>
        `/api/v1/inventory/lab/activities/${encodeURIComponent(activityId)}/gel`,
      providesTags: (_r, _e, activityId) => [{ type: 'InventoryLab', id: `gel-${activityId}` }],
    }),
    updateInventoryLabGelComponents: builder.mutation<
      ApiSuccess<InventoryLabGelChart>,
      {
        activityId: string;
        components: Array<{
          componentKey: InventoryLabGelComponentKey;
          name?: string;
          catalogItemId?: string | null;
        }>;
      }
    >({
      query: ({ activityId, components }) => ({
        url: `/api/v1/inventory/lab/activities/${encodeURIComponent(activityId)}/gel/components`,
        method: 'PUT',
        body: { components },
      }),
      invalidatesTags: (_r, _e, arg) => [
        'InventoryLab',
        { type: 'InventoryLab', id: `gel-${arg.activityId}` },
      ],
    }),
    getInventoryLabRecipes: builder.query<
      ApiSuccess<InventoryLabRecipe[]>,
      { activityId?: string } | void
    >({
      query: (args) => {
        const activityId = args && 'activityId' in args ? args.activityId : undefined;
        const qs = activityId ? `?activityId=${encodeURIComponent(activityId)}` : '';
        return `/api/v1/inventory/lab/recipes${qs}`;
      },
      providesTags: ['InventoryLab'],
    }),
    getInventoryLabRecipe: builder.query<ApiSuccess<InventoryLabRecipe>, string>({
      query: (id) => `/api/v1/inventory/lab/recipes/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'InventoryLab', id }],
    }),
    createInventoryLabRecipe: builder.mutation<
      ApiSuccess<InventoryLabRecipe>,
      {
        activityId: string;
        name: string;
        finalVolumeValue?: number | null;
        finalVolumeUnit?: string;
        notes?: string;
        sortOrder?: number;
        createsOutputLot?: boolean;
        outputCatalogItemId?: string | null;
        sopFileId?: string | null;
        components?: Array<{
          name: string;
          quantityValue?: number | null;
          quantityUnit?: string;
          notes?: string;
          sortOrder?: number;
          catalogItemId?: string | null;
        }>;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/lab/recipes', method: 'POST', body }),
      invalidatesTags: ['InventoryLab'],
    }),
    updateInventoryLabRecipe: builder.mutation<
      ApiSuccess<InventoryLabRecipe>,
      {
        id: string;
        body: {
          name?: string;
          finalVolumeValue?: number | null;
          finalVolumeUnit?: string;
          notes?: string;
          sortOrder?: number;
          status?: 'active' | 'inactive';
          createsOutputLot?: boolean;
          outputCatalogItemId?: string | null;
          sopFileId?: string | null;
          components?: Array<{
            id?: string;
            name: string;
            quantityValue?: number | null;
            quantityUnit?: string;
            notes?: string;
            sortOrder?: number;
            catalogItemId?: string | null;
          }>;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/lab/recipes/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventoryLab'],
    }),
    deleteInventoryLabRecipe: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/inventory/lab/recipes/${id}`, method: 'DELETE' }),
      invalidatesTags: ['InventoryLab'],
    }),
    getInventorySopFolders: builder.query<
      ApiSuccess<InventorySopFolder[]>,
      { parentId?: string | null } | void
    >({
      query: (arg) => {
        const parentId = arg && 'parentId' in arg ? arg.parentId : undefined;
        if (parentId) {
          return `/api/v1/inventory/sops/folders?parentId=${encodeURIComponent(parentId)}`;
        }
        return '/api/v1/inventory/sops/folders';
      },
      providesTags: ['InventorySops'],
    }),
    createInventorySopFolder: builder.mutation<
      ApiSuccess<InventorySopFolder>,
      { name: string; parentId?: string | null; sortOrder?: number }
    >({
      query: (body) => ({ url: '/api/v1/inventory/sops/folders', method: 'POST', body }),
      invalidatesTags: ['InventorySops'],
    }),
    updateInventorySopFolder: builder.mutation<
      ApiSuccess<InventorySopFolder>,
      {
        id: string;
        body: {
          name?: string;
          sortOrder?: number;
          status?: 'active' | 'inactive';
          parentId?: string | null;
        };
      }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/sops/folders/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventorySops'],
    }),
    deleteInventorySopFolder: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/inventory/sops/folders/${id}`, method: 'DELETE' }),
      invalidatesTags: ['InventorySops'],
    }),
    getInventorySopFiles: builder.query<ApiSuccess<InventorySopFile[]>, string | void>({
      query: (folderId) =>
        folderId
          ? `/api/v1/inventory/sops/files?folderId=${encodeURIComponent(folderId)}`
          : '/api/v1/inventory/sops/files',
      providesTags: ['InventorySops'],
    }),
    uploadInventorySopFile: builder.mutation<
      ApiSuccess<InventorySopFile>,
      { folderId: string; title?: string; fileName: string; contentBase64: string }
    >({
      query: ({ folderId, ...body }) => ({
        url: `/api/v1/inventory/sops/folders/${folderId}/files`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InventorySops'],
    }),
    updateInventorySopFile: builder.mutation<
      ApiSuccess<InventorySopFile>,
      { id: string; body: { title?: string; folderId?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/sops/files/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventorySops', 'InventoryLab'],
    }),
    deleteInventorySopFile: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/inventory/sops/files/${id}`, method: 'DELETE' }),
      invalidatesTags: ['InventorySops', 'InventoryLab'],
    }),
    getInventorySopPdf: builder.query<ApiSuccess<InventorySopFileContent>, string>({
      query: (id) => `/api/v1/inventory/sops/files/${id}/pdf`,
    }),
    getInventoryPublicRecipeSop: builder.query<
      ApiSuccess<InventorySopFileContent>,
      { token: string; recipeId: string }
    >({
      query: ({ token, recipeId }) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/lab-recipes/${encodeURIComponent(recipeId)}/sop`,
    }),
    getInventoryPublicLabRecipes: builder.query<ApiSuccess<InventoryLabRecipe[]>, string>({
      query: (activityId) =>
        `/api/v1/inventory/public/lab/activities/${encodeURIComponent(activityId)}/recipes`,
    }),
    getInventoryPublicLabGelChart: builder.query<ApiSuccess<InventoryLabGelChart>, string>({
      query: (activityId) =>
        `/api/v1/inventory/public/lab/activities/${encodeURIComponent(activityId)}/gel`,
    }),
    getInventoryPublicPcrTestingTypes: builder.query<ApiSuccess<InventoryPcrTestingType[]>, string>(
      {
        query: (activityId) =>
          `/api/v1/inventory/public/lab/activities/${encodeURIComponent(activityId)}/pcr-tests`,
      },
    ),
    submitInventoryPublicLabUsage: builder.mutation<
      ApiSuccess<InventoryLabUsageResult>,
      {
        token: string;
        body: {
          employeeId: string;
          activityId: string;
          recipeId?: string | null;
          notes?: string;
          outputQty?: number | null;
          quantityMultiplier?: number | null;
          gelPercent?: number | null;
          gelVolumeMl?: number | null;
          masterMixVolumePerReaction?: number | null;
          masterMixUnit?: string | null;
          pcrTestingTypeId?: string | null;
          masterMixCatalogItemId?: string | null;
          masterMixLotId?: string | null;
          nfwUsed?: boolean | null;
          nfwKind?: 'nfw' | 'depc' | null;
          nfwLotId?: string | null;
          nfwVolumePerReaction?: number | null;
          nfwUnit?: string | null;
          primerUsed?: boolean | null;
          primerAssay?: 'singleplex' | 'multiplex' | null;
          primerTargetCount?: number | null;
          primers?: Array<{
            lotId: string;
            volumePerReaction: number;
            unit?: string | null;
            target?: string | null;
          }> | null;
          dnaSource?: 'inventory' | 'manual' | null;
          dnaLotId?: string | null;
          dnaSampleName?: string | null;
          dnaVolumePerReaction?: number | null;
          dnaUnit?: string | null;
          usingKit?: boolean | null;
          kitLotId?: string | null;
          kitReactions?: number | null;
          mixtureComponents?: Array<{
            name: string;
            quantityValue?: number | null;
            quantityUnit?: string;
          }>;
          components?: Array<{
            name: string;
            quantityValue?: number | null;
            quantityUnit?: string;
            notes?: string;
            catalogItemId?: string | null;
            lotId?: string | null;
          }>;
        };
      }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/lab-usage`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'InventoryLots',
        'InventoryOverview',
        'InventoryStorage',
        'InventoryLab',
        'InventoryDistilledWater',
      ],
    }),
    getInventoryPublicKits: builder.query<
      ApiSuccess<InventoryPublicKit[]>,
      { token: string; activityId: string }
    >({
      query: ({ token, activityId }) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/kits?activityId=${encodeURIComponent(activityId)}`,
    }),
    getInventoryPublicPcrStock: builder.query<
      ApiSuccess<InventoryPublicPcrStock>,
      { token: string; employeeId: string }
    >({
      query: ({ token, employeeId }) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/pcr-stock?employeeId=${encodeURIComponent(employeeId)}`,
    }),
    getInventoryPublicLabCatalog: builder.query<
      ApiSuccess<InventoryPublicLabCatalogItem[]>,
      string
    >({
      query: (token) => `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/lab-catalog`,
    }),
    getInventoryPublicDistilledWaterStock: builder.query<
      ApiSuccess<InventoryDistilledWaterStock>,
      string
    >({
      query: (token) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/distilled-water-stock`,
      providesTags: ['InventoryDistilledWater'],
    }),
    getInventoryPublicAddItemOptions: builder.query<
      ApiSuccess<InventoryPublicAddItemOptions>,
      string
    >({
      query: (token) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/add-item/options`,
    }),
    lookupInventoryPublicAddItem: builder.query<
      ApiSuccess<InventoryPublicAddItemLookup>,
      { token: string; catalogNumber?: string; name?: string }
    >({
      query: ({ token, catalogNumber, name }) => {
        const params = new URLSearchParams();
        if (catalogNumber?.trim()) params.set('catalogNumber', catalogNumber.trim());
        if (name?.trim()) params.set('name', name.trim());
        return `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/add-item/lookup?${params.toString()}`;
      },
    }),
    createInventoryPublicAddItem: builder.mutation<
      ApiSuccess<InventoryPublicAddItemResult>,
      {
        token: string;
        body: {
          employeeId: string;
          role: string;
          catalogItemId?: string;
          catalogNumber?: string;
          name?: string;
          casNumber?: string;
          categoryId?: string;
          lotNumber?: string;
          labId?: string;
          remainingQty: number;
          unit?: string;
          locationId: string;
          sizeLabel?: string;
          activityName?: string;
          usageMode?: string;
        };
      }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/add-item`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'InventoryUserAdded',
        'InventoryLots',
        'InventoryCatalog',
        'InventoryPlastic',
        'InventoryOverview',
        'InventoryStorage',
        'InventoryLab',
      ],
    }),
    getInventoryStorageGuideCatalog: builder.query<
      ApiSuccess<InventoryPublicLabCatalogItem[]>,
      string
    >({
      query: (token) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/storage-guide/catalog`,
    }),
    getInventoryStorageGuideLocations: builder.query<
      ApiSuccess<InventoryStorageGuideLookup>,
      { token: string; catalogItemId: string }
    >({
      query: ({ token, catalogItemId }) =>
        `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/storage-guide/locations?catalogItemId=${encodeURIComponent(catalogItemId)}`,
    }),
    submitInventoryPublicLabManualUsage: builder.mutation<
      ApiSuccess<InventoryLabManualUsageResult>,
      {
        token: string;
        body: {
          employeeId: string;
          protocolName: string;
          notes?: string;
          components: Array<{
            catalogItemId: string;
            quantityValue: number;
            quantityUnit: 'mg' | 'g' | 'ul' | 'ml' | 'l';
            lotId?: string | null;
          }>;
        };
      }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/lab-manual-usage`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'InventoryLots',
        'InventoryOverview',
        'InventoryStorage',
        'InventoryLab',
        'InventoryDistilledWater',
      ],
    }),
    getInventoryPlasticStock: builder.query<ApiSuccess<InventoryPlasticStock[]>, void>({
      query: () => '/api/v1/inventory/plastic-stock',
      providesTags: ['InventoryPlastic'],
    }),
    getInventoryInstruments: builder.query<ApiSuccess<InventoryInstrument[]>, void>({
      query: () => '/api/v1/inventory/instruments',
      providesTags: ['InventoryInstruments'],
    }),
    createInventoryInstrument: builder.mutation<
      ApiSuccess<InventoryInstrument>,
      {
        description: string;
        make?: string;
        idNo: string;
        calibrationDue?: string;
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/instruments', method: 'POST', body }),
      invalidatesTags: ['InventoryInstruments'],
    }),
    updateInventoryInstrument: builder.mutation<
      ApiSuccess<InventoryInstrument>,
      {
        id: string;
        description?: string;
        make?: string;
        idNo?: string;
        calibrationDue?: string;
        notes?: string;
        status?: 'active' | 'inactive';
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/inventory/instruments/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['InventoryInstruments'],
    }),
    getInventoryPlasticStockItem: builder.query<ApiSuccess<InventoryPlasticStock>, string>({
      query: (id) => `/api/v1/inventory/plastic-stock/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'InventoryPlastic', id }],
    }),
    receiveInventoryPlasticStock: builder.mutation<
      ApiSuccess<InventoryPlasticStock>,
      {
        catalogItemId: string;
        locationId: string;
        centralQrId: string;
        manufacturer?: string;
        sizeLabel: string;
        attributes?: Record<string, string>;
        boxes: number;
        totalCost?: number;
        supplierName?: string;
        supplierType?: InventoryPlasticStock['supplierType'];
        purchaseDate: string;
        qtyChips?: number[];
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/inventory/plastic-stock', method: 'POST', body }),
      invalidatesTags: [
        'InventoryPlastic',
        'InventoryOverview',
        'InventoryCentralQrs',
        'InventoryStorage',
      ],
    }),
    getInventoryPlasticMovements: builder.query<ApiSuccess<InventoryPlasticMovement[]>, string>({
      query: (id) => `/api/v1/inventory/plastic-stock/${id}/movements`,
      providesTags: (_r, _e, id) => [{ type: 'InventoryPlastic', id: `${id}-movements` }],
    }),
    adjustInventoryPlasticStock: builder.mutation<
      ApiSuccess<InventoryPlasticStock>,
      { id: string; body: { boxesOnHand: number; notes: string } }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/inventory/plastic-stock/${id}/adjust`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InventoryPlastic', 'InventoryOverview', 'InventoryStorage'],
    }),
    getInventoryPublicScan: builder.query<ApiSuccess<InventoryPublicScanPayload>, string>({
      query: (token) => `/api/v1/inventory/public/scan/${encodeURIComponent(token)}`,
    }),
    submitInventoryPublicDistilledWater: builder.mutation<
      ApiSuccess<InventoryDistilledWaterSubmitResult>,
      {
        token: string;
        body: {
          employeeId: string;
          labCode: string;
          amount: number;
          unit: 'mL' | 'L';
          ph: number;
          tds: number;
          preparedAt: string;
        };
      }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/distilled-water`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'InventoryDistilledWater',
        'InventoryLots',
        'InventoryOverview',
        'InventoryStorage',
      ],
    }),
    issueInventoryPublicScan: builder.mutation<
      ApiSuccess<InventoryPublicIssueResult>,
      { token: string; body: { employeeId: string; qty: number; lotId?: string; notes?: string } }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/issue`,
        method: 'POST',
        body,
      }),
    }),
    transferInventoryPublicInsideLab: builder.mutation<
      ApiSuccess<InventoryPublicTransferResult>,
      { token: string; body: { employeeId: string; lotId: string; notes?: string } }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/transfer-inside-lab`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        'InventoryLots',
        'InventoryOverview',
        'InventoryStorage',
        'InventoryCentralQrs',
      ],
    }),
    issueInventoryPublicPlastic: builder.mutation<
      ApiSuccess<InventoryPublicPlasticIssueResult>,
      {
        token: string;
        body: { employeeId: string; plasticStockId: string; boxes: number; notes?: string };
      }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/plastic-issue`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InventoryPlastic', 'InventoryOverview', 'InventoryStorage'],
    }),
    issueInventoryPublicPlasticBatch: builder.mutation<
      ApiSuccess<InventoryPublicPlasticIssueBatchResult>,
      {
        token: string;
        body: { employeeId: string; lines: { plasticStockId: string; boxes: number }[] };
      }
    >({
      query: ({ token, body }) => ({
        url: `/api/v1/inventory/public/scan/${encodeURIComponent(token)}/plastic-issue-batch`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['InventoryPlastic', 'InventoryOverview', 'InventoryStorage'],
    }),
    getInventoryAlerts: builder.query<ApiSuccess<InventoryAlert[]>, void>({
      query: () => '/api/v1/inventory/alerts',
      providesTags: ['InventoryAlerts'],
    }),
    getInventoryAlertLog: builder.query<ApiSuccess<InventoryAlertLogEntry[]>, number | void>({
      query: (days) =>
        days
          ? `/api/v1/inventory/alerts/log?days=${encodeURIComponent(String(days))}`
          : '/api/v1/inventory/alerts/log',
      providesTags: ['InventoryAlerts'],
    }),
    getInventoryReports: builder.query<
      ApiSuccess<InventoryReportsBundle>,
      { period?: string; from?: string; to?: string } | void
    >({
      query: (args) => {
        const params = new URLSearchParams();
        if (args?.from && args?.to) {
          params.set('from', args.from);
          params.set('to', args.to);
        } else if (args?.period) {
          params.set('period', args.period);
        } else {
          params.set('period', 'month');
        }
        const qs = params.toString();
        return `/api/v1/inventory/reports${qs ? `?${qs}` : ''}`;
      },
    }),
    getInventoryLogs: builder.query<
      ApiSuccess<InventoryLogsBundle>,
      { period?: string; from?: string; to?: string } | void
    >({
      query: (args) => {
        const params = new URLSearchParams();
        if (args?.from && args?.to) {
          params.set('from', args.from);
          params.set('to', args.to);
        } else if (args?.period) {
          params.set('period', args.period);
        } else {
          params.set('period', 'month');
        }
        const qs = params.toString();
        return `/api/v1/inventory/logs${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['InventoryLab', 'InventoryLots', 'InventoryPlastic', 'InventoryOverview'],
    }),
    exportInventoryLogsExcel: builder.query<
      ApiSuccess<InventoryLogsExcelExport>,
      { period?: string; from?: string; to?: string }
    >({
      query: (args) => {
        const params = new URLSearchParams();
        if (args.from && args.to) {
          params.set('from', args.from);
          params.set('to', args.to);
        } else if (args.period) {
          params.set('period', args.period);
        }
        const qs = params.toString();
        return `/api/v1/inventory/logs/export${qs ? `?${qs}` : ''}`;
      },
    }),
    getInventoryAdminDashboard: builder.query<
      ApiSuccess<InventoryAdminDashboard>,
      { period?: string; from?: string; to?: string } | void
    >({
      query: (args) => {
        const params = new URLSearchParams();
        if (args?.from && args?.to) {
          params.set('from', args.from);
          params.set('to', args.to);
        } else if (args?.period) {
          params.set('period', args.period);
        } else {
          params.set('period', 'month');
        }
        const qs = params.toString();
        return `/api/v1/inventory/admin-dashboard${qs ? `?${qs}` : ''}`;
      },
    }),
    exportInventoryAudit: builder.query<
      ApiSuccess<InventoryAuditExport>,
      { from: string; to: string }
    >({
      query: ({ from, to }) => {
        const params = new URLSearchParams({ from, to });
        return `/api/v1/inventory/audit-export?${params.toString()}`;
      },
    }),
    getHrInvoiceClients: builder.query<ApiSuccess<HrInvoiceClient[]>, void>({
      query: () => '/api/v1/hr/invoice-clients',
      providesTags: ['HrInvoices'],
    }),
    getHrInvoices: builder.query<ApiSuccess<HrInvoiceSummary[]>, void>({
      query: () => '/api/v1/hr/invoices',
      providesTags: ['HrInvoices'],
    }),
    getHrInvoice: builder.query<ApiSuccess<HrInvoiceDetail>, string>({
      query: (id) => `/api/v1/hr/invoices/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'HrInvoices', id }],
    }),
    createHrInvoice: builder.mutation<ApiSuccess<HrInvoiceDetail>, CreateHrInvoiceBody>({
      query: (body) => ({ url: '/api/v1/hr/invoices', method: 'POST', body }),
      invalidatesTags: ['HrInvoices'],
    }),
    sendHrInvoice: builder.mutation<
      ApiSuccess<{ sent: true; to: string }>,
      { id: string; to: string }
    >({
      query: ({ id, to }) => ({
        url: `/api/v1/hr/invoices/${id}/send`,
        method: 'POST',
        body: { to },
      }),
    }),
    getQmsMyAccess: builder.query<ApiSuccess<QmsMyAccess>, void>({
      query: () => '/api/v1/qms/me/access',
      providesTags: ['QmsMyAccess'],
    }),
    getQmsPortalDepartments: builder.query<ApiSuccess<QmsMyAccess['departments']>, void>({
      query: () => '/api/v1/qms/portal/departments',
      providesTags: ['QmsDepartments'],
    }),
    getQmsPortalDocumentTypes: builder.query<ApiSuccess<QmsDocumentType[]>, void>({
      query: () => '/api/v1/qms/portal/document-types',
      providesTags: ['QmsDocumentTypes'],
    }),
    getQmsDocuments: builder.query<
      ApiSuccess<QmsDocumentListItem[]>,
      {
        departmentId?: string;
        documentTypeId?: string;
        status?: QmsDocumentLifecycleStatus;
        q?: string;
      } | void
    >({
      query: (params) => {
        const search = new URLSearchParams();
        if (params?.departmentId) search.set('departmentId', params.departmentId);
        if (params?.documentTypeId) search.set('documentTypeId', params.documentTypeId);
        if (params?.status) search.set('status', params.status);
        if (params?.q) search.set('q', params.q);
        const qs = search.toString();
        return qs ? `/api/v1/qms/documents?${qs}` : '/api/v1/qms/documents';
      },
      providesTags: ['QmsDocuments'],
    }),
    getQmsDocument: builder.query<ApiSuccess<QmsDocumentDetail>, string>({
      query: (id) => `/api/v1/qms/documents/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'QmsDocuments', id }],
    }),
    getQmsDepartments: builder.query<ApiSuccess<QmsDepartment[]>, void>({
      query: () => '/api/v1/qms/departments',
      providesTags: ['QmsDepartments'],
    }),
    getQmsDocumentTypes: builder.query<ApiSuccess<QmsDocumentType[]>, void>({
      query: () => '/api/v1/qms/document-types',
      providesTags: ['QmsDocumentTypes'],
    }),
    getQmsEmployeeOptions: builder.query<ApiSuccess<QmsEmployeeOption[]>, void>({
      query: () => '/api/v1/qms/employee-options',
    }),
    getQmsAssignments: builder.query<ApiSuccess<QmsAssignment[]>, void>({
      query: () => '/api/v1/qms/assignments',
      providesTags: ['QmsAssignments'],
    }),
    grantQmsAssignments: builder.mutation<
      ApiSuccess<QmsAssignment[]>,
      {
        employeeId: string;
        highAuthority?: boolean;
        departmentIds?: string[];
        notes?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/qms/assignments', method: 'POST', body }),
      invalidatesTags: ['QmsAssignments', 'QmsMyAccess'],
    }),
    updateQmsAssignment: builder.mutation<
      ApiSuccess<QmsAssignment>,
      { id: string; body: { notes?: string; isActive?: boolean } }
    >({
      query: ({ id, body }) => ({ url: `/api/v1/qms/assignments/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['QmsAssignments', 'QmsMyAccess'],
    }),
    deleteQmsAssignment: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({ url: `/api/v1/qms/assignments/${id}`, method: 'DELETE' }),
      invalidatesTags: ['QmsAssignments', 'QmsMyAccess'],
    }),
    createQmsStorageUploadUrl: builder.mutation<
      ApiSuccess<QmsStorageUploadSession>,
      {
        departmentId: string;
        fileName: string;
        contentType: string;
        sizeBytes: number;
      }
    >({
      query: (body) => ({ url: '/api/v1/qms/storage/upload-url', method: 'POST', body }),
      invalidatesTags: ['QmsStorageObjects'],
    }),
    completeQmsStorageUpload: builder.mutation<
      ApiSuccess<QmsStorageObjectSummary>,
      { id: string; sha256?: string }
    >({
      query: ({ id, sha256 }) => ({
        url: `/api/v1/qms/storage/objects/${id}/complete`,
        method: 'POST',
        body: sha256 ? { sha256 } : {},
      }),
      invalidatesTags: ['QmsStorageObjects'],
    }),
    getQmsStorageDownloadUrl: builder.query<ApiSuccess<QmsStorageDownloadSession>, string>({
      query: (id) => `/api/v1/qms/storage/objects/${id}/download-url`,
    }),
    createQmsDocument: builder.mutation<
      ApiSuccess<{ id: string; documentCode: string }>,
      {
        documentCode: string;
        documentName: string;
        departmentId: string;
        documentTypeId: string;
        confidentialityLevel?: string;
        ownerEmployeeId?: string | null;
      }
    >({
      query: (body) => ({ url: '/api/v1/qms/documents', method: 'POST', body }),
      invalidatesTags: ['QmsDocuments'],
    }),
    archiveQmsDocument: builder.mutation<
      ApiSuccess<{ id: string; lifecycleStatus: string }>,
      { id: string; mode?: 'OBSOLETE' | 'ARCHIVED' }
    >({
      query: ({ id, mode }) => ({
        url: `/api/v1/qms/documents/${id}/archive`,
        method: 'POST',
        body: { mode },
      }),
      invalidatesTags: ['QmsDocuments', 'QmsVersions'],
    }),
    getQmsDocumentVersions: builder.query<ApiSuccess<QmsDocumentVersion[]>, string>({
      query: (documentId) => `/api/v1/qms/documents/${documentId}/versions`,
      providesTags: ['QmsVersions'],
    }),
    getQmsVersionDownloadUrl: builder.query<ApiSuccess<QmsStorageDownloadSession>, string>({
      query: (id) => `/api/v1/qms/versions/${id}/download-url`,
    }),
    getQmsSubmissions: builder.query<
      ApiSuccess<QmsSubmission[]>,
      { departmentId?: string; documentId?: string; status?: QmsSubmissionStatus } | void
    >({
      query: (params) => {
        const search = new URLSearchParams();
        if (params?.departmentId) search.set('departmentId', params.departmentId);
        if (params?.documentId) search.set('documentId', params.documentId);
        if (params?.status) search.set('status', params.status);
        const qs = search.toString();
        return qs ? `/api/v1/qms/submissions?${qs}` : '/api/v1/qms/submissions';
      },
      providesTags: ['QmsSubmissions'],
    }),
    getQmsSubmission: builder.query<ApiSuccess<QmsSubmission>, string>({
      query: (id) => `/api/v1/qms/submissions/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'QmsSubmissions', id }],
    }),
    getQmsSubmissionDownloadUrl: builder.query<ApiSuccess<QmsStorageDownloadSession>, string>({
      query: (id) => `/api/v1/qms/submissions/${id}/download-url`,
    }),
    createQmsSubmission: builder.mutation<
      ApiSuccess<QmsSubmission>,
      {
        submissionKind: QmsSubmissionKind;
        departmentId: string;
        documentId?: string;
        documentTypeId?: string;
        proposedDocumentCode?: string;
        proposedDocumentName?: string;
        changeReason?: string;
      }
    >({
      query: (body) => ({ url: '/api/v1/qms/submissions', method: 'POST', body }),
      invalidatesTags: ['QmsSubmissions'],
    }),
    createQmsSubmissionUploadUrl: builder.mutation<
      ApiSuccess<QmsStorageUploadSession & { submissionId: string }>,
      { id: string; fileName: string; contentType: string; sizeBytes: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/qms/submissions/${id}/upload-url`,
        method: 'POST',
        body,
      }),
    }),
    completeQmsSubmissionUpload: builder.mutation<
      ApiSuccess<QmsSubmission>,
      { id: string; objectId: string }
    >({
      query: ({ id, objectId }) => ({
        url: `/api/v1/qms/submissions/${id}/complete`,
        method: 'POST',
        body: { objectId },
      }),
      invalidatesTags: ['QmsSubmissions'],
    }),
    submitQmsSubmission: builder.mutation<ApiSuccess<QmsSubmission>, string>({
      query: (id) => ({ url: `/api/v1/qms/submissions/${id}/submit`, method: 'POST' }),
      invalidatesTags: ['QmsSubmissions', 'QmsForms'],
    }),
    rejectQmsSubmission: builder.mutation<
      ApiSuccess<QmsSubmission>,
      { id: string; comment: string }
    >({
      query: ({ id, comment }) => ({
        url: `/api/v1/qms/submissions/${id}/reject`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['QmsSubmissions', 'QmsForms'],
    }),
    approveQmsSubmission: builder.mutation<
      ApiSuccess<QmsSubmission>,
      { id: string; comment?: string }
    >({
      query: ({ id, comment }) => ({
        url: `/api/v1/qms/submissions/${id}/approve`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['QmsSubmissions', 'QmsDocuments', 'QmsVersions', 'QmsForms'],
    }),
    getQmsForms: builder.query<ApiSuccess<QmsFormTemplate[]>, void>({
      query: () => '/api/v1/qms/forms',
      providesTags: ['QmsForms'],
    }),
    getQmsControlledDocuments: builder.query<ApiSuccess<QmsControlledDocument[]>, string>({
      query: (departmentId) =>
        `/api/v1/qms/controlled-documents?departmentId=${encodeURIComponent(departmentId)}`,
      providesTags: ['QmsForms', 'QmsDocuments'],
    }),
    getQmsControlledDocument: builder.query<ApiSuccess<QmsControlledDocument>, string>({
      query: (code) => `/api/v1/qms/controlled-documents/${encodeURIComponent(code)}`,
      providesTags: ['QmsForms', 'QmsDocuments'],
    }),
    getQmsForm: builder.query<ApiSuccess<QmsFormTemplate>, string>({
      query: (code) => `/api/v1/qms/forms/${code}`,
      providesTags: ['QmsForms', 'QmsDocuments', 'QmsVersions'],
    }),
    getQmsMemorandumEmployees: builder.query<ApiSuccess<QmsMemorandumEmployee[]>, void>({
      query: () => '/api/v1/qms/forms/memorandum-employees',
    }),
    getQmsBmrList: builder.query<ApiSuccess<BmrList>, string>({
      query: (code) => ({
        url: `/api/v1/qms/bmr?code=${encodeURIComponent(code)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    getQmsBmr: builder.query<ApiSuccess<BmrRecord>, string>({
      query: (id) => ({ url: `/api/v1/qms/bmr/${encodeURIComponent(id)}`, cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    startQmsBmr: builder.mutation<ApiSuccess<BmrRecord>, BmrInitialData & { templateCode: string }>({
      query: (body) => ({ url: '/api/v1/qms/bmr', method: 'POST', body }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsBmr: builder.mutation<ApiSuccess<BmrRecord>, { id: string; qc: BmrQcData }>({
      query: ({ id, qc }) => ({
        url: `/api/v1/qms/bmr/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body: qc,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsAssayQcList: builder.query<ApiSuccess<AssayQcList>, void>({
      query: () => ({ url: '/api/v1/qms/assay-qc', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsAssayQcLookups: builder.query<ApiSuccess<AssayQcLookups>, void>({
      query: () => ({ url: '/api/v1/qms/assay-qc/lookups', cache: 'no-store' }),
    }),
    getQmsAssayQc: builder.query<ApiSuccess<AssayQcRecord>, string>({
      query: (id) => ({ url: `/api/v1/qms/assay-qc/${encodeURIComponent(id)}`, cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    startQmsAssayQc: builder.mutation<ApiSuccess<AssayQcRecord>, void>({
      query: () => ({ url: '/api/v1/qms/assay-qc', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsAssayQc: builder.mutation<
      ApiSuccess<AssayQcRecord>,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/assay-qc/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    createQmsAssayQcImageUpload: builder.mutation<
      ApiSuccess<{
        objectId: string;
        uploadUrl: string;
        requiredHeaders: Record<string, string>;
        expiresAt: string;
      }>,
      { id: string; fileName: string; contentType: string; sizeBytes: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/qms/assay-qc/${encodeURIComponent(id)}/images/upload-url`,
        method: 'POST',
        body,
      }),
    }),
    completeQmsAssayQcImage: builder.mutation<
      ApiSuccess<AssayQcRecord>,
      { id: string; objectId: string }
    >({
      query: ({ id, objectId }) => ({
        url: `/api/v1/qms/assay-qc/${encodeURIComponent(id)}/images/${encodeURIComponent(objectId)}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['QmsForms'],
    }),
    deleteQmsAssayQcImage: builder.mutation<
      ApiSuccess<AssayQcRecord>,
      { id: string; imageId: string }
    >({
      query: ({ id, imageId }) => ({
        url: `/api/v1/qms/assay-qc/${encodeURIComponent(id)}/images/${encodeURIComponent(imageId)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsAssayQc: builder.mutation<ApiSuccess<AssayQcRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/assay-qc/${encodeURIComponent(id)}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsExperimentPlanningList: builder.query<ApiSuccess<ExperimentPlanningList>, void>({
      query: () => ({ url: '/api/v1/qms/experiment-planning', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsExperimentPlanningLookups: builder.query<ApiSuccess<ExperimentPlanningLookups>, void>({
      query: () => ({ url: '/api/v1/qms/experiment-planning/lookups', cache: 'no-store' }),
    }),
    getQmsExperimentPlanning: builder.query<ApiSuccess<ExperimentPlanningRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/experiment-planning/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsExperimentPlanning: builder.mutation<ApiSuccess<ExperimentPlanningRecord>, void>({
      query: () => ({ url: '/api/v1/qms/experiment-planning', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsExperimentPlanning: builder.mutation<
      ApiSuccess<ExperimentPlanningRecord>,
      { id: string; body: ExperimentPlanningPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/experiment-planning/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsExperimentPlanning: builder.mutation<
      ApiSuccess<ExperimentPlanningRecord>,
      { id: string; body: ExperimentPlanningPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/experiment-planning/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsBatchCoverLetterList: builder.query<ApiSuccess<BatchCoverLetterList>, void>({
      query: () => ({ url: '/api/v1/qms/batch-cover-letter', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsBatchCoverLetterLookups: builder.query<ApiSuccess<BatchCoverLetterLookups>, void>({
      query: () => ({ url: '/api/v1/qms/batch-cover-letter/lookups', cache: 'no-store' }),
    }),
    getQmsBatchCoverLetter: builder.query<ApiSuccess<BatchCoverLetterRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/batch-cover-letter/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsBatchCoverLetter: builder.mutation<ApiSuccess<BatchCoverLetterRecord>, void>({
      query: () => ({ url: '/api/v1/qms/batch-cover-letter', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsBatchCoverLetter: builder.mutation<
      ApiSuccess<BatchCoverLetterRecord>,
      { id: string; body: BatchCoverLetterPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/batch-cover-letter/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsBatchCoverLetter: builder.mutation<
      ApiSuccess<BatchCoverLetterRecord>,
      { id: string; body: BatchCoverLetterPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/batch-cover-letter/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsBatchIdGenerationList: builder.query<ApiSuccess<BatchIdGenerationList>, void>({
      query: () => ({ url: '/api/v1/qms/batch-id-generation', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsBatchIdGenerationLookups: builder.query<ApiSuccess<BatchIdGenerationLookups>, void>({
      query: () => ({ url: '/api/v1/qms/batch-id-generation/lookups', cache: 'no-store' }),
    }),
    getQmsBatchIdGeneration: builder.query<ApiSuccess<BatchIdGenerationRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/batch-id-generation/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsBatchIdGeneration: builder.mutation<ApiSuccess<BatchIdGenerationRecord>, void>({
      query: () => ({ url: '/api/v1/qms/batch-id-generation', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsBatchIdGeneration: builder.mutation<
      ApiSuccess<BatchIdGenerationRecord>,
      { id: string; body: BatchIdGenerationPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/batch-id-generation/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsBatchIdGeneration: builder.mutation<
      ApiSuccess<BatchIdGenerationRecord>,
      { id: string; body: BatchIdGenerationPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/batch-id-generation/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsFileClosureCertificateList: builder.query<ApiSuccess<FileClosureCertificateList>, void>({
      query: () => ({ url: '/api/v1/qms/file-closure-certificate', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsFileClosureCertificateLookups: builder.query<
      ApiSuccess<FileClosureCertificateLookups>,
      void
    >({
      query: () => ({ url: '/api/v1/qms/file-closure-certificate/lookups', cache: 'no-store' }),
    }),
    getQmsFileClosureCertificate: builder.query<ApiSuccess<FileClosureCertificateRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/file-closure-certificate/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsFileClosureCertificate: builder.mutation<
      ApiSuccess<FileClosureCertificateRecord>,
      void
    >({
      query: () => ({ url: '/api/v1/qms/file-closure-certificate', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsFileClosureCertificate: builder.mutation<
      ApiSuccess<FileClosureCertificateRecord>,
      { id: string; body: FileClosureCertificatePayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/file-closure-certificate/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsFileClosureCertificate: builder.mutation<
      ApiSuccess<FileClosureCertificateRecord>,
      { id: string; body: FileClosureCertificatePayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/file-closure-certificate/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsTestingConsumablesList: builder.query<ApiSuccess<TestingConsumablesList>, void>({
      query: () => ({ url: '/api/v1/qms/testing-consumables', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsTestingConsumablesLookups: builder.query<ApiSuccess<TestingConsumablesLookups>, void>({
      query: () => ({ url: '/api/v1/qms/testing-consumables/lookups', cache: 'no-store' }),
    }),
    getQmsTestingConsumables: builder.query<ApiSuccess<TestingConsumablesRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/testing-consumables/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsTestingConsumables: builder.mutation<ApiSuccess<TestingConsumablesRecord>, void>({
      query: () => ({ url: '/api/v1/qms/testing-consumables', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsTestingConsumables: builder.mutation<
      ApiSuccess<TestingConsumablesRecord>,
      { id: string; body: TestingConsumablesPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/testing-consumables/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsTestingConsumables: builder.mutation<
      ApiSuccess<TestingConsumablesRecord>,
      { id: string; body: TestingConsumablesPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/testing-consumables/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsPgxExtractionList: builder.query<ApiSuccess<PgxExtractionList>, void>({
      query: () => ({ url: '/api/v1/qms/pgx-extraction', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsPgxExtractionLookups: builder.query<ApiSuccess<PgxExtractionLookups>, void>({
      query: () => ({ url: '/api/v1/qms/pgx-extraction/lookups', cache: 'no-store' }),
    }),
    getQmsPgxExtraction: builder.query<ApiSuccess<PgxExtractionRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/pgx-extraction/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsPgxExtraction: builder.mutation<ApiSuccess<PgxExtractionRecord>, void>({
      query: () => ({ url: '/api/v1/qms/pgx-extraction', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsPgxExtraction: builder.mutation<
      ApiSuccess<PgxExtractionRecord>,
      { id: string; body: PgxExtractionPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/pgx-extraction/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsPgxExtraction: builder.mutation<
      ApiSuccess<PgxExtractionRecord>,
      { id: string; body: PgxExtractionPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/pgx-extraction/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsPgxManualExtractionList: builder.query<ApiSuccess<PgxManualExtractionList>, void>({
      query: () => ({ url: '/api/v1/qms/pgx-manual-extraction', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsPgxManualExtractionLookups: builder.query<ApiSuccess<PgxManualExtractionLookups>, void>({
      query: () => ({ url: '/api/v1/qms/pgx-manual-extraction/lookups', cache: 'no-store' }),
    }),
    getQmsPgxManualExtraction: builder.query<ApiSuccess<PgxManualExtractionRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsPgxManualExtraction: builder.mutation<ApiSuccess<PgxManualExtractionRecord>, void>({
      query: () => ({ url: '/api/v1/qms/pgx-manual-extraction', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsPgxManualExtraction: builder.mutation<
      ApiSuccess<PgxManualExtractionRecord>,
      { id: string; body: PgxManualExtractionPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    createQmsPgxManualGelImageUpload: builder.mutation<
      ApiSuccess<{
        objectId: string;
        uploadUrl: string;
        requiredHeaders: Record<string, string>;
        expiresAt: string;
      }>,
      { id: string; fileName: string; contentType: string; sizeBytes: number }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}/gel-image/upload-url`,
        method: 'POST',
        body,
      }),
    }),
    completeQmsPgxManualGelImage: builder.mutation<
      ApiSuccess<PgxManualExtractionRecord>,
      { id: string; objectId: string }
    >({
      query: ({ id, objectId }) => ({
        url: `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}/gel-image/${encodeURIComponent(objectId)}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['QmsForms'],
    }),
    deleteQmsPgxManualGelImage: builder.mutation<ApiSuccess<PgxManualExtractionRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}/gel-image`,
        method: 'DELETE',
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsPgxManualExtraction: builder.mutation<
      ApiSuccess<PgxManualExtractionRecord>,
      { id: string; body: PgxManualExtractionPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsDailySampleProcessingList: builder.query<ApiSuccess<DailySampleProcessingList>, void>({
      query: () => ({ url: '/api/v1/qms/daily-sample-processing', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsDailySampleProcessingLookups: builder.query<ApiSuccess<DailySampleProcessingLookups>, void>({
      query: () => ({ url: '/api/v1/qms/daily-sample-processing/lookups', cache: 'no-store' }),
    }),
    getQmsDailySampleProcessing: builder.query<ApiSuccess<DailySampleProcessingRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/daily-sample-processing/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsDailySampleProcessing: builder.mutation<ApiSuccess<DailySampleProcessingRecord>, void>({
      query: () => ({ url: '/api/v1/qms/daily-sample-processing', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsDailySampleProcessing: builder.mutation<
      ApiSuccess<DailySampleProcessingRecord>,
      { id: string; body: DailySampleProcessingPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/daily-sample-processing/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsDailySampleProcessing: builder.mutation<
      ApiSuccess<DailySampleProcessingRecord>,
      { id: string; body: DailySampleProcessingPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/daily-sample-processing/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsChangeControlList: builder.query<ApiSuccess<ChangeControlList>, void>({
      query: () => ({ url: '/api/v1/qms/change-control', cache: 'no-store' }),
      providesTags: ['QmsForms'],
    }),
    getQmsChangeControlLookups: builder.query<ApiSuccess<ChangeControlLookups>, void>({
      query: () => ({ url: '/api/v1/qms/change-control/lookups', cache: 'no-store' }),
    }),
    getQmsChangeControl: builder.query<ApiSuccess<ChangeControlRecord>, string>({
      query: (id) => ({
        url: `/api/v1/qms/change-control/${encodeURIComponent(id)}`,
        cache: 'no-store',
      }),
      providesTags: ['QmsForms'],
    }),
    startQmsChangeControl: builder.mutation<ApiSuccess<ChangeControlRecord>, void>({
      query: () => ({ url: '/api/v1/qms/change-control', method: 'POST' }),
      invalidatesTags: ['QmsForms'],
    }),
    saveQmsChangeControl: builder.mutation<
      ApiSuccess<ChangeControlRecord>,
      { id: string; body: ChangeControlPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/change-control/${encodeURIComponent(id)}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    completeQmsChangeControl: builder.mutation<
      ApiSuccess<ChangeControlRecord>,
      { id: string; body: ChangeControlPayload }
    >({
      query: ({ id, body }) => ({
        url: `/api/v1/qms/change-control/${encodeURIComponent(id)}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['QmsForms'],
    }),
    getQmsFormRegister: builder.query<ApiSuccess<QmsFormIssue[]>, void>({
      query: () => '/api/v1/qms/forms/register',
      providesTags: ['QmsForms'],
    }),
    getQmsFiles: builder.query<ApiSuccess<QmsFile[]>, string>({
      query: (departmentId) => `/api/v1/qms/files?departmentId=${encodeURIComponent(departmentId)}`,
      providesTags: ['QmsForms', 'QmsDocuments'],
    }),
    getQmsFilePreview: builder.query<
      ApiSuccess<{ fileNumber: string; fileName: string; isNew: boolean } | null>,
      { departmentId: string; documentTypeId: string; documentName: string; documentCode: string }
    >({
      query: (input) => ({
        url: '/api/v1/qms/files/preview',
        params: input,
      }),
      providesTags: ['QmsForms', 'QmsDocuments'],
    }),
    getQmsFileDocuments: builder.query<ApiSuccess<QmsFileDocument[]>, string>({
      query: (id) => `/api/v1/qms/files/${encodeURIComponent(id)}/documents`,
      providesTags: ['QmsForms', 'QmsDocuments'],
    }),
    getQmsFileView: builder.query<ApiSuccess<QmsViewTarget>, string>({
      query: (id) => `/api/v1/qms/files/${encodeURIComponent(id)}/view`,
    }),
    getQmsCompletedAudits: builder.query<
      ApiSuccess<QmsCompletedAuditList>,
      { departmentId: string; all?: boolean }
    >({
      query: ({ departmentId, all }) =>
        `/api/v1/qms/completed-audits?departmentId=${encodeURIComponent(departmentId)}${all ? '&all=true' : ''}`,
      providesTags: ['QmsForms', 'QmsSubmissions'],
    }),
    createQmsCompletedAuditUpload: builder.mutation<
      ApiSuccess<{ id: string; uploadUrl: string; requiredHeaders: Record<string, string> }>,
      {
        departmentId: string;
        formIssueId?: string;
        title?: string;
        fileName: string;
        contentType: string;
        sizeBytes: number;
      }
    >({
      query: (body) => ({
        url: '/api/v1/qms/completed-audits/upload-url',
        method: 'POST',
        body,
      }),
    }),
    completeQmsCompletedAudit: builder.mutation<ApiSuccess<QmsCompletedAudit>, string>({
      query: (id) => ({
        url: `/api/v1/qms/completed-audits/${encodeURIComponent(id)}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['QmsForms', 'QmsSubmissions', 'QmsDocuments'],
    }),
    getQmsCompletedAuditDownload: builder.mutation<ApiSuccess<{ downloadUrl: string }>, string>({
      query: (id) => `/api/v1/qms/completed-audits/${encodeURIComponent(id)}/download-url`,
    }),
    getQmsUploadedDocuments: builder.query<ApiSuccess<QmsUploadedDocument[]>, string>({
      query: (departmentId) =>
        `/api/v1/qms/uploaded-documents?departmentId=${encodeURIComponent(departmentId)}`,
      providesTags: ['QmsForms', 'QmsSubmissions', 'QmsDocuments', 'QmsVersions'],
    }),
    getQmsUploadedDocumentDownload: builder.mutation<ApiSuccess<{ downloadUrl: string }>, string>({
      query: (id) => `/api/v1/qms/uploaded-documents/${encodeURIComponent(id)}/download-url`,
    }),
    renameQmsFile: builder.mutation<ApiSuccess<QmsFile>, { id: string; fileName: string }>({
      query: ({ id, fileName }) => ({
        url: `/api/v1/qms/files/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { fileName },
      }),
      invalidatesTags: ['QmsForms'],
    }),
  }),
});

export const {
  useGetHealthQuery,
  useGetMeQuery,
  useRequestPasswordResetMutation,
  useGetEmployeesQuery,
  useGetEmployeeQuery,
  useCreateEmployeeMutation,
  useSendWorkEmailOtpMutation,
  useVerifyWorkEmailOtpMutation,
  useUpdateEmployeeMutation,
  useUpdateEmployeeRolesMutation,
  useUpdateEmployeeCompanyMutation,
  useDeactivateEmployeeMutation,
  useActivateEmployeeMutation,
  useDeleteEmployeeMutation,
  useGetEmployeeAuditQuery,
  useGetEmployeePayrollQuery,
  useSaveEmployeeCompensationMutation,
  useSaveEmployeePaymentMutation,
  useGetDirectoryEditRequestsQuery,
  useGetDirectoryEditRequestForEmployeeQuery,
  useCreateDirectoryEditRequestMutation,
  useApproveDirectoryEditRequestMutation,
  useRejectDirectoryEditRequestMutation,
  useCancelDirectoryEditRequestMutation,
  useFulfillDirectoryEditRequestMutation,
  useGetCompaniesQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useCreateCompanyLogoMutation,
  useGetFinanceSetupQuery,
  useGetFinanceOrganizationQuery,
  useUpdateFinanceOrganizationMutation,
  useGetFinanceAccountsQuery,
  useCreateFinanceAccountMutation,
  useUpdateFinanceAccountMutation,
  useGetFinanceTaxRatesQuery,
  useGetFinanceTaxGroupsQuery,
  useGetFinanceTdsRatesQuery,
  useGetFinanceCustomersQuery,
  useCreateFinanceCustomerMutation,
  useUpdateFinanceCustomerMutation,
  useGetFinanceCustomerHistoryQuery,
  useLookupFinanceGstinMutation,
  useGetFinanceVendorsQuery,
  useCreateFinanceVendorMutation,
  useUpdateFinanceVendorMutation,
  useDeleteFinanceVendorMutation,
  useGetFinanceOrgGstProfilesQuery,
  useCreateFinanceOrgGstProfileMutation,
  useUpdateFinanceOrgGstProfileMutation,
  useCreateFinanceOrgGstProfileLogoMutation,
  useGetFinanceOrgAddressesQuery,
  useCreateFinanceOrgAddressMutation,
  useUpdateFinanceOrgAddressMutation,
  useGetFinanceOrgEmployeeOptionsQuery,
  useGetFinanceOrgOfficersQuery,
  useCreateFinanceOrgOfficerMutation,
  useUpdateFinanceOrgOfficerMutation,
  useGetFinanceVendorRegistrationQuery,
  useCreateFinanceVendorRegistrationMutation,
  useUpdateFinanceVendorRegistrationMutation,
  useCreateFinanceVendorDocumentUploadMutation,
  useLazyGetFinanceVendorPrintQuery,
  useGetFinanceItemsQuery,
  useCreateFinanceItemMutation,
  useUpdateFinanceItemMutation,
  useGetFinanceNumberSeriesQuery,
  useUpdateFinanceNumberSeriesMutation,
  useGetFinanceIndentsQuery,
  useGetFinanceIndentQuery,
  useCreateFinanceIndentMutation,
  useUpdateFinanceIndentMutation,
  useSubmitFinanceIndentMutation,
  useDecideFinanceIndentMutation,
  useGetFinanceRfqsQuery,
  useGetFinanceRfqQuery,
  useCreateFinanceRfqFromIndentMutation,
  useCloseFinanceRfqMutation,
  useGetFinanceRfqQuotesQuery,
  useCreateFinanceVendorQuoteMutation,
  useSelectFinanceVendorQuoteMutation,
  useGetFinancePurchaseOrdersQuery,
  useGetFinancePurchaseOrderQuery,
  useGetFinancePurchaseOrderPrintQuery,
  useLazyGetFinancePurchaseOrderPrintQuery,
  useCreateFinancePurchaseOrderMutation,
  useCreateFinancePurchaseOrderFromQuoteMutation,
  useApproveFinancePurchaseOrderMutation,
  useIssueFinancePurchaseOrderMutation,
  useGetFinanceReceiptsQuery,
  useGetFinanceReceiptQuery,
  useCreateFinanceReceiptMutation,
  usePostFinanceReceiptMutation,
  useGetFinanceBillsQuery,
  useGetFinanceBillQuery,
  useCreateFinanceBillMutation,
  usePostFinanceBillMutation,
  useGetFinancePaymentsQuery,
  useGetFinancePaymentQuery,
  useCreateFinancePaymentMutation,
  usePostFinancePaymentMutation,
  useGetFinanceVendorCreditsQuery,
  useGetFinanceVendorCreditQuery,
  useCreateFinanceVendorCreditMutation,
  usePostFinanceVendorCreditMutation,
  useGetFinanceSalesQuotesQuery,
  useGetFinanceQuoteNextNumberQuery,
  useLazyGetFinanceQuoteNextNumberQuery,
  useGetFinanceSalesQuoteQuery,
  useGetFinanceSalesQuoteVersionsQuery,
  useGetFinanceSalesQuotePrintQuery,
  useLazyGetFinanceSalesQuotePrintQuery,
  useCreateFinanceSalesQuoteMutation,
  useUpdateFinanceSalesQuoteMutation,
  useEmailFinanceSalesQuoteMutation,
  useSendFinanceSalesQuoteMutation,
  useDecideFinanceSalesQuoteMutation,
  useExpireFinanceSalesQuoteMutation,
  useConvertFinanceSalesQuoteToOrderMutation,
  useConvertFinanceSalesQuoteToInvoiceMutation,
  useGetFinanceSalesOrdersQuery,
  useGetFinanceSalesOrderQuery,
  useCreateFinanceSalesOrderMutation,
  useCreateFinanceSalesOrderFromQuoteMutation,
  useConfirmFinanceSalesOrderMutation,
  useGetFinanceDeliveryNotesQuery,
  useGetFinanceDeliveryNoteQuery,
  useGetFinanceDeliveryNotePrintQuery,
  useLazyGetFinanceDeliveryNotePrintQuery,
  useCreateFinanceDeliveryNoteFromSalesOrderMutation,
  usePostFinanceDeliveryNoteMutation,
  useGetFinanceInvoicesQuery,
  useGetFinanceInvoiceQuery,
  useGetFinanceInvoicePrintQuery,
  useLazyGetFinanceInvoicePrintQuery,
  useCreateFinanceInvoiceFromSalesOrderMutation,
  useCreateFinanceInvoiceFromQuoteMutation,
  useSendFinanceInvoiceMutation,
  usePostFinanceInvoiceMutation,
  useGetFinanceCustomerPaymentsQuery,
  useGetFinanceCustomerPaymentQuery,
  useCreateFinanceCustomerPaymentMutation,
  usePostFinanceCustomerPaymentMutation,
  useGetFinanceCreditNotesQuery,
  useGetFinanceCreditNoteQuery,
  useCreateFinanceCreditNoteMutation,
  usePostFinanceCreditNoteMutation,
  useGetFinanceExpenseCategoriesQuery,
  useGetFinanceExpensesQuery,
  useGetFinanceExpenseQuery,
  useCreateFinanceExpenseMutation,
  useUpdateFinanceExpenseMutation,
  usePostFinanceExpenseMutation,
  useGetFinanceExpenseClaimsQuery,
  useGetFinanceExpenseClaimQuery,
  useCreateFinanceExpenseClaimMutation,
  useUpdateFinanceExpenseClaimMutation,
  useSubmitFinanceExpenseClaimMutation,
  useDecideFinanceExpenseClaimMutation,
  useCancelFinanceExpenseClaimMutation,
  useGetFinanceExpenseReimbursementsQuery,
  useGetFinanceExpenseReimbursementQuery,
  useCreateFinanceExpenseReimbursementMutation,
  usePostFinanceExpenseReimbursementMutation,
  useGetFinanceJournalsQuery,
  useGetFinanceJournalQuery,
  useCreateFinanceJournalMutation,
  useUpdateFinanceJournalMutation,
  usePostFinanceJournalMutation,
  useReverseFinanceJournalMutation,
  useGetFinanceLedgerQuery,
  useGetFinanceTrialBalanceQuery,
  useGetFinancePeriodLocksQuery,
  useLockFinancePeriodMutation,
  useUnlockFinancePeriodMutation,
  useGetFinanceOpeningBalancesQuery,
  useGetFinanceOpeningBalanceQuery,
  useCreateFinanceOpeningBalanceMutation,
  useUpdateFinanceOpeningBalanceMutation,
  usePostFinanceOpeningBalanceMutation,
  useGetFinanceBankAccountsQuery,
  useGetFinanceBankAccountQuery,
  useCreateFinanceBankAccountMutation,
  useUpdateFinanceBankAccountMutation,
  useGetFinanceBankTransactionsQuery,
  useGetFinanceBankTransactionQuery,
  useCreateFinanceBankTransactionMutation,
  useMatchFinanceBankTransactionMutation,
  useUnmatchFinanceBankTransactionMutation,
  useCategorizeFinanceBankTransactionMutation,
  useExcludeFinanceBankTransactionMutation,
  useUnexcludeFinanceBankTransactionMutation,
  useGetFinanceBankMatchCandidatesQuery,
  useImportFinanceBankStatementMutation,
  useGetFinanceBankReconciliationReportQuery,
  useGetFinanceBankReconciliationsQuery,
  useSaveFinanceBankReconciliationMutation,
  useGetFinanceGstSummaryQuery,
  useGetFinanceGstOutwardQuery,
  useGetFinanceGstInwardQuery,
  useGetFinanceGstItcQuery,
  useGetFinanceGstHsnQuery,
  useGetFinanceGstTdsQuery,
  useLazyExportFinanceGstr1Query,
  useLazyExportFinanceGstr2bQuery,
  useApplyFinanceBillTdsMutation,
  useSetFinanceBillItcMutation,
  useGetFinanceIntegrationSettingsQuery,
  useUpdateFinanceIntegrationSettingsMutation,
  useGetFinanceEinvoicesQuery,
  useGetFinanceEinvoiceByInvoiceQuery,
  useGenerateFinanceEinvoiceMutation,
  useCancelFinanceEinvoiceMutation,
  useGetFinanceEwayBillsQuery,
  useGenerateFinanceEwayBillMutation,
  useGetFinanceGstnJobsQuery,
  usePushFinanceGstr1Mutation,
  usePullFinanceGstr2bMutation,
  useGetFinancePaymentCheckoutsQuery,
  useCreateFinancePaymentCheckoutMutation,
  useGetFinanceDashboardQuery,
  useGetFinanceSalesOverviewQuery,
  useGetFinancePurchaseOverviewQuery,
  useGetFinanceReportCatalogQuery,
  useGetFinanceProfitLossQuery,
  useGetFinanceBalanceSheetQuery,
  useGetFinanceCashFlowReportQuery,
  useGetFinanceSalesByCustomerQuery,
  useGetFinanceSalesByItemQuery,
  useGetFinanceInvoiceDetailsReportQuery,
  useGetFinanceArAgingQuery,
  useGetFinanceCustomerBalancesQuery,
  useGetFinanceApAgingQuery,
  useGetFinanceVendorBalancesQuery,
  useGetFinancePoStatusQuery,
  useGetFinancePurchasesByVendorQuery,
  useGetFinancePurchasesByItemQuery,
  useGetFinanceTaxSummaryQuery,
  useGetFinanceBankingReconSummaryQuery,
  useGetFinanceActivityReportQuery,
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useGetDesignationsQuery,
  useCreateDesignationMutation,
  useGetRolesQuery,
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  useGetAuditLogsQuery,
  useLazyGetEmployeesQuery,
  useGetLeaveTypesQuery,
  useCreateLeaveTypeMutation,
  useUpdateLeaveTypeMutation,
  useGetLeavePoliciesQuery,
  useCreateLeavePolicyMutation,
  usePublishLeavePolicyMutation,
  useAddLeavePolicyVersionMutation,
  useGetLeaveBalancesQuery,
  useGetLeaveAllocationsQuery,
  useCreateLeaveAllocationMutation,
  useSetLeaveAllocationMutation,
  useDeleteLeaveAllocationMutation,
  useGetLeaveApplicationsQuery,
  useGetLeavePresenceQuery,
  useGetLeaveApplicationQuery,
  useApplyLeaveMutation,
  useUpdateLeaveMutation,
  useCancelLeaveMutation,
  useApproveLeaveMutation,
  useRejectLeaveMutation,
  useRequestLeaveChangesMutation,
  useAcceptLeaveHandoverMutation,
  useAcceptLeaveProjectLeadMutation,
  useGetLeaveProjectsQuery,
  useGetLeaveColleaguesQuery,
  useGetHolidaysQuery,
  useCreateHolidayMutation,
  useUpdateHolidayMutation,
  useGetMyWorkPermissionsQuery,
  useGetWorkPermissionsQuery,
  useApplyWorkPermissionMutation,
  useApproveWorkPermissionMutation,
  useRejectWorkPermissionMutation,
  useCancelWorkPermissionMutation,
  useGetMyCompOffWorkQuery,
  useGetCompOffProjectsQuery,
  useGetCompOffEligibleLeavesQuery,
  useGetCompOffWorkQueueQuery,
  useApplyCompOffWorkMutation,
  useAcceptCompOffProjectLeadMutation,
  useApproveCompOffWorkMutation,
  useConfirmCompOffWorkMutation,
  useRejectCompOffWorkMutation,
  useCancelCompOffWorkMutation,
  useGetMyCompOffAdjustmentsQuery,
  useGetCompOffAdjustmentQueueQuery,
  useApplyCompOffAdjustmentMutation,
  useApproveCompOffAdjustmentMutation,
  useRejectCompOffAdjustmentMutation,
  useCancelCompOffAdjustmentMutation,
  useGetMyShiftChangesQuery,
  useGetShiftChangeLeadInboxQuery,
  useGetShiftChangesQuery,
  useGetShiftChangeProjectsQuery,
  useApplyShiftChangeMutation,
  useAcceptShiftChangeProjectLeadMutation,
  useApproveShiftChangeMutation,
  useRejectShiftChangeMutation,
  useCancelShiftChangeMutation,
  useGetAttendanceMeQuery,
  useGetMyScheduleQuery,
  useGetWorkDayQuery,
  useSubmitWorkDayMutation,
  useGetWorkHistoryQuery,
  useGetWorkOverviewQuery,
  useGetWorkBoardQuery,
  useGetWorkPrioritiesQueueQuery,
  useGetWorkPrioritiesApprovedQuery,
  useGetWorkLeadPrioritiesQueueQuery,
  useGetWorkLeadPrioritiesApprovedQuery,
  useGetWorkAnalyticsQuery,
  useGetMonthlyWorkReportPeopleQuery,
  useGetMonthlyWorkReportPeriodsQuery,
  useGetMonthlyWorkReportQuery,
  useGetWorkSettingsQuery,
  useUpdateWorkSettingsMutation,
  useCreateWorkFeedbackMutation,
  useGetWorkWeekQuery,
  useGetWorkProjectsQuery,
  useGetMyProjectsQuery,
  useGetLeadProjectDeskQuery,
  useGetLeadDailyWorkQuery,
  useGetLeadPermissionsQuery,
  useGetProjectStatusUpdatesQuery,
  useCreateProjectStatusUpdateMutation,
  useGetProjectMembersQuery,
  useSetProjectMembersMutation,
  useSetWorkProjectStatusMutation,
  useGetEmployeeWorkProjectsQuery,
  useSetEmployeeWorkProjectsMutation,
  useGetProjectPlanQuery,
  useGetProjectGoalsQuery,
  useGetProjectMilestonesQuery,
  useCreateProjectGoalMutation,
  useUpdateProjectGoalMutation,
  useDeleteProjectGoalMutation,
  useCreateProjectMilestoneMutation,
  useUpdateProjectMilestoneMutation,
  useActivateProjectMilestoneMutation,
  useCompleteProjectMilestoneMutation,
  useCancelProjectMilestoneMutation,
  useDeleteProjectMilestoneMutation,
  useGetMilestoneHistoryQuery,
  useCreateWorkPriorityMutation,
  useUpdateWorkPriorityMutation,
  useCarryForwardWorkPriorityMutation,
  useSubmitWorkPriorityMutation,
  useSubmitAllWorkPrioritiesMutation,
  useApproveWorkPriorityMutation,
  useApproveAllWorkPrioritiesMutation,
  useRequestWorkPriorityResubmitMutation,
  useGetWeeklyWorkUpdateBoardQuery,
  useGetWeeklyPptAdminBoardQuery,
  useGetWeeklyPptGmSharesQuery,
  useShareWeeklyPptToGmMutation,
  useCreateWeeklyWorkUpdateUploadMutation,
  useLazyGetWeeklyWorkUpdateDownloadQuery,
  useGetMyPptConcernsQuery,
  useGetPptConcernsDeskQuery,
  useCreatePptConcernMutation,
  useReviewPptConcernMutation,
  useGetJcPptBoardQuery,
  useCreateJcPptUploadMutation,
  useLazyGetJcPptDownloadQuery,
  useGetJcPptCsoBoardQuery,
  useGetJcPptGmBoardQuery,
  useGmDownloadJcPptMutation,
  useGmEmailJcPptMutation,
  useGmDeleteJcPptMutation,
  useGmDeleteAllJcPptsMutation,
  useGmDownloadWeeklyPptMutation,
  useGmEmailWeeklyPptMutation,
  useGmDeleteWeeklyPptMutation,
  useGmDeleteAllWeeklyPptsInShareMutation,
  useCreateWorkProjectMutation,
  useGetAttendanceDayQuery,
  useGetAttendanceImportsQuery,
  useGetAttendanceImportQuery,
  useGetAttendanceImportCardQuery,
  useUploadAttendanceImportMutation,
  useDecideAttendanceReviewMutation,
  useConfirmAttendanceImportMutation,
  useRejectAttendanceImportMutation,
  useDeleteAttendanceImportMutation,
  useGetPayrollRunsQuery,
  useGetPayrollImportsQuery,
  useGetPayrollPreErpMonthsQuery,
  useGetPayrollRunQuery,
  useGetPayrollPreviewQuery,
  useCalculatePayrollMutation,
  usePublishPayrollMutation,
  useGetMyPayslipsQuery,
  useGetPayslipPlaygroundSeedQuery,
  usePreviewPayslipPlaygroundMutation,
  useGetPayslipQuery,
  useGetShiftsQuery,
  useCreateShiftMutation,
  useUpdateShiftMutation,
  useGetShiftAssignmentsQuery,
  useCreateShiftAssignmentMutation,
  useDeleteShiftAssignmentMutation,
  useGetEmployeeWorkWeekQuery,
  useSaveEmployeeWorkWeekMutation,
  useDeleteEmployeeWorkWeekMutation,
  useGetGrievancesQuery,
  useGetGrievanceCountsQuery,
  useGetGrievanceHandlersQuery,
  useGetGrievanceQuery,
  useCreateGrievanceMutation,
  useAddGrievanceCommentMutation,
  useAssignGrievanceMutation,
  useChangeGrievanceStatusMutation,
  useResolveGrievanceMutation,
  useCreateGrievanceAttachmentMutation,
  useLazyGetGrievanceAttachmentUrlQuery,
  useGetPoliciesQuery,
  useGetCompanyPoliciesQuery,
  useGetPolicyQuery,
  useCreatePolicyMutation,
  usePublishPolicyMutation,
  useAcknowledgePolicyMutation,
  useGetPolicyAcknowledgementsQuery,
  useGetNotificationsQuery,
  useGetNotificationUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useSubscribeWebPushMutation,
  useUnsubscribeWebPushMutation,
  useGetFaqContactTargetsQuery,
  useSendFaqContactMutation,
  useGetReportsOverviewQuery,
  useGetInventoryOverviewQuery,
  useGetInventoryAdminOverviewQuery,
  useGetInventoryLocationsQuery,
  useCreateInventoryLocationMutation,
  useUpdateInventoryLocationMutation,
  useGetInventoryCategoriesQuery,
  useCreateInventoryCategoryMutation,
  useUpdateInventoryCategoryMutation,
  useGetInventoryCatalogQuery,
  useCreateInventoryCatalogItemMutation,
  useUpdateInventoryCatalogItemMutation,
  useGetInventoryEmployeeOptionsQuery,
  useGetInventoryAuthorizationsQuery,
  useUpsertInventoryAuthorizationMutation,
  useDeleteInventoryAuthorizationMutation,
  useGetInventoryLotsQuery,
  useGetInventoryDnaSampleLookupsQuery,
  useGetInventoryDnaSamplesQuery,
  useCreateInventoryDnaSampleMutation,
  useGetInventoryItemLotsQuery,
  useGetInventoryItemLotQuery,
  useGetInventoryItemLotBatchQuery,
  useGetInventoryMasterMixLotsQuery,
  useGetInventoryMasterMixLotQuery,
  useGetInventoryMasterMixEmployeeOptionsQuery,
  useAllotInventoryMasterMixVialMutation,
  useGetInventoryPreLotsQuery,
  useGetInventoryUserAddedQuery,
  useGetInventoryDistilledWaterQuery,
  usePromoteInventoryPreLotMutation,
  useGetInventoryLotQuery,
  useReceiveInventoryLotMutation,
  useRecordInventoryKitReactionsMutation,
  useUploadInventoryLotDocumentMutation,
  useLazyGetInventoryLotDocumentPdfQuery,
  useLazyGetInventoryLotPrintQuery,
  useGetInventoryLotMovementsQuery,
  useUpdateInventoryLotIdentityMutation,
  useAdjustInventoryLotMutation,
  useTransferInventoryLotInsideLabMutation,
  useGetInventoryStorageAreaQuery,
  useGetInventoryLotExpenseQuery,
  useGetInventoryCentralQrsQuery,
  useLazyGetInventoryCentralQrPrintQuery,
  useGetInventoryLabActivitiesQuery,
  useCreateInventoryLabActivityMutation,
  useUpdateInventoryLabActivityMutation,
  useDeleteInventoryLabActivityMutation,
  useGetInventoryLabGelChartQuery,
  useUpdateInventoryLabGelComponentsMutation,
  useGetInventoryLabRecipesQuery,
  useGetInventoryLabRecipeQuery,
  useCreateInventoryLabRecipeMutation,
  useUpdateInventoryLabRecipeMutation,
  useDeleteInventoryLabRecipeMutation,
  useGetInventorySopFoldersQuery,
  useCreateInventorySopFolderMutation,
  useUpdateInventorySopFolderMutation,
  useDeleteInventorySopFolderMutation,
  useGetInventorySopFilesQuery,
  useUploadInventorySopFileMutation,
  useUpdateInventorySopFileMutation,
  useDeleteInventorySopFileMutation,
  useLazyGetInventorySopPdfQuery,
  useLazyGetInventoryPublicRecipeSopQuery,
  useGetInventoryPublicLabRecipesQuery,
  useGetInventoryPublicLabGelChartQuery,
  useGetInventoryPublicPcrTestingTypesQuery,
  useGetInventoryPublicKitsQuery,
  useGetInventoryPublicPcrStockQuery,
  useSubmitInventoryPublicLabUsageMutation,
  useGetInventoryPublicLabCatalogQuery,
  useGetInventoryPublicDistilledWaterStockQuery,
  useGetInventoryPublicAddItemOptionsQuery,
  useLazyLookupInventoryPublicAddItemQuery,
  useCreateInventoryPublicAddItemMutation,
  useGetInventoryStorageGuideCatalogQuery,
  useGetInventoryStorageGuideLocationsQuery,
  useSubmitInventoryPublicLabManualUsageMutation,
  useGetInventoryPlasticStockQuery,
  useGetInventoryInstrumentsQuery,
  useCreateInventoryInstrumentMutation,
  useUpdateInventoryInstrumentMutation,
  useGetInventoryPlasticStockItemQuery,
  useReceiveInventoryPlasticStockMutation,
  useGetInventoryPlasticMovementsQuery,
  useAdjustInventoryPlasticStockMutation,
  useGetInventoryPublicScanQuery,
  useSubmitInventoryPublicDistilledWaterMutation,
  useIssueInventoryPublicScanMutation,
  useTransferInventoryPublicInsideLabMutation,
  useIssueInventoryPublicPlasticMutation,
  useIssueInventoryPublicPlasticBatchMutation,
  useGetInventoryAlertsQuery,
  useGetInventoryAlertLogQuery,
  useGetInventoryReportsQuery,
  useGetInventoryLogsQuery,
  useLazyExportInventoryLogsExcelQuery,
  useGetInventoryAdminDashboardQuery,
  useLazyExportInventoryAuditQuery,
  useGetHrInvoiceClientsQuery,
  useGetHrInvoicesQuery,
  useGetHrInvoiceQuery,
  useLazyGetHrInvoiceQuery,
  useCreateHrInvoiceMutation,
  useSendHrInvoiceMutation,
  useGetQmsMyAccessQuery,
  useGetQmsPortalDepartmentsQuery,
  useGetQmsPortalDocumentTypesQuery,
  useGetQmsDocumentsQuery,
  useGetQmsDocumentQuery,
  useGetQmsDepartmentsQuery,
  useGetQmsDocumentTypesQuery,
  useGetQmsEmployeeOptionsQuery,
  useGetQmsAssignmentsQuery,
  useGrantQmsAssignmentsMutation,
  useUpdateQmsAssignmentMutation,
  useDeleteQmsAssignmentMutation,
  useCreateQmsStorageUploadUrlMutation,
  useCompleteQmsStorageUploadMutation,
  useLazyGetQmsStorageDownloadUrlQuery,
  useCreateQmsDocumentMutation,
  useArchiveQmsDocumentMutation,
  useGetQmsDocumentVersionsQuery,
  useLazyGetQmsVersionDownloadUrlQuery,
  useGetQmsSubmissionsQuery,
  useGetQmsSubmissionQuery,
  useLazyGetQmsSubmissionDownloadUrlQuery,
  useCreateQmsSubmissionMutation,
  useCreateQmsSubmissionUploadUrlMutation,
  useCompleteQmsSubmissionUploadMutation,
  useSubmitQmsSubmissionMutation,
  useRejectQmsSubmissionMutation,
  useApproveQmsSubmissionMutation,
  useGetQmsFormsQuery,
  useGetQmsFormQuery,
  useGetQmsControlledDocumentsQuery,
  useGetQmsControlledDocumentQuery,
  useGetQmsMemorandumEmployeesQuery,
  useGetQmsFormRegisterQuery,
  useGetQmsBmrListQuery,
  useGetQmsBmrQuery,
  useStartQmsBmrMutation,
  useCompleteQmsBmrMutation,
  useGetQmsAssayQcListQuery,
  useGetQmsAssayQcLookupsQuery,
  useGetQmsAssayQcQuery,
  useStartQmsAssayQcMutation,
  useSaveQmsAssayQcMutation,
  useCreateQmsAssayQcImageUploadMutation,
  useCompleteQmsAssayQcImageMutation,
  useDeleteQmsAssayQcImageMutation,
  useCompleteQmsAssayQcMutation,
  useGetQmsExperimentPlanningListQuery,
  useGetQmsExperimentPlanningLookupsQuery,
  useGetQmsExperimentPlanningQuery,
  useStartQmsExperimentPlanningMutation,
  useSaveQmsExperimentPlanningMutation,
  useCompleteQmsExperimentPlanningMutation,
  useGetQmsBatchCoverLetterListQuery,
  useGetQmsBatchCoverLetterLookupsQuery,
  useGetQmsBatchCoverLetterQuery,
  useStartQmsBatchCoverLetterMutation,
  useSaveQmsBatchCoverLetterMutation,
  useCompleteQmsBatchCoverLetterMutation,
  useGetQmsBatchIdGenerationListQuery,
  useGetQmsBatchIdGenerationLookupsQuery,
  useGetQmsBatchIdGenerationQuery,
  useStartQmsBatchIdGenerationMutation,
  useSaveQmsBatchIdGenerationMutation,
  useCompleteQmsBatchIdGenerationMutation,
  useGetQmsFileClosureCertificateListQuery,
  useGetQmsFileClosureCertificateLookupsQuery,
  useGetQmsFileClosureCertificateQuery,
  useStartQmsFileClosureCertificateMutation,
  useSaveQmsFileClosureCertificateMutation,
  useCompleteQmsFileClosureCertificateMutation,
  useGetQmsTestingConsumablesListQuery,
  useGetQmsTestingConsumablesLookupsQuery,
  useGetQmsTestingConsumablesQuery,
  useStartQmsTestingConsumablesMutation,
  useSaveQmsTestingConsumablesMutation,
  useCompleteQmsTestingConsumablesMutation,
  useGetQmsPgxExtractionListQuery,
  useGetQmsPgxExtractionLookupsQuery,
  useGetQmsPgxExtractionQuery,
  useStartQmsPgxExtractionMutation,
  useSaveQmsPgxExtractionMutation,
  useCompleteQmsPgxExtractionMutation,
  useGetQmsPgxManualExtractionListQuery,
  useGetQmsPgxManualExtractionLookupsQuery,
  useGetQmsPgxManualExtractionQuery,
  useStartQmsPgxManualExtractionMutation,
  useSaveQmsPgxManualExtractionMutation,
  useCreateQmsPgxManualGelImageUploadMutation,
  useCompleteQmsPgxManualGelImageMutation,
  useDeleteQmsPgxManualGelImageMutation,
  useCompleteQmsPgxManualExtractionMutation,
  useGetQmsDailySampleProcessingListQuery,
  useGetQmsDailySampleProcessingLookupsQuery,
  useGetQmsDailySampleProcessingQuery,
  useStartQmsDailySampleProcessingMutation,
  useSaveQmsDailySampleProcessingMutation,
  useCompleteQmsDailySampleProcessingMutation,
  useGetQmsChangeControlListQuery,
  useGetQmsChangeControlLookupsQuery,
  useGetQmsChangeControlQuery,
  useStartQmsChangeControlMutation,
  useSaveQmsChangeControlMutation,
  useCompleteQmsChangeControlMutation,
  useGetQmsFilesQuery,
  useGetQmsFilePreviewQuery,
  useGetQmsFileDocumentsQuery,
  useLazyGetQmsFileViewQuery,
  useRenameQmsFileMutation,
  useGetQmsCompletedAuditsQuery,
  useGetQmsUploadedDocumentsQuery,
  useGetQmsUploadedDocumentDownloadMutation,
  useCreateQmsCompletedAuditUploadMutation,
  useCompleteQmsCompletedAuditMutation,
  useGetQmsCompletedAuditDownloadMutation,
} = api;
