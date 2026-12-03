# HR Portal — Web (Client)

Next.js app for the **30M Genomics HR / ERP portal**. Screens live here. Decisions live in the API.

Pair with the API: [`../Backend/README.md`](../Backend/README.md).

---

## Table of contents

1. [Architecture](#1-architecture)
2. [How a screen loads](#2-how-a-screen-loads)
3. [Portals & routes](#3-portals--routes)
4. [End-to-end flows](#4-end-to-end-flows)
5. [Repository layout](#5-repository-layout)
6. [Local setup](#6-local-setup)
7. [Environment variables](#7-environment-variables)
8. [Verify](#8-verify)
9. [Boundaries](#9-boundaries)

---

## 1. Architecture

```
Browser
   │
   ├── Supabase Auth (anon key)     password, session, reset
   │
   └── Next.js 15  (:3000)
            │
            │  Redux Toolkit Query
            │  Authorization: Bearer <access token>
            ▼
       Fastify API  (:3001)          see ../Backend/README.md
            │
            ▼
       Supabase Postgres + Storage
```

| Concern | Where it lives |
|---|---|
| Password / session | Supabase Auth (browser, anon key only) |
| Business rules, balances, LOP, payroll math | Backend API |
| UI, forms, navigation | This app |
| Service-role key | **Never** in this app |

`NEXT_PUBLIC_SUPABASE_ANON_KEY` is the only Supabase secret in the browser, and it can only sign in.

---

## 2. How a screen loads

```
Route group  (hr) (gm) (cso) (finance) (inventory) (employee) (super-admin) (scan)
        │
        ▼
layout.tsx  →  role shell (sidebar + top bar)
        │
        ├── isPathAllowed(roles, pathname)?
        │         └── no → home of the highest hat
        ▼
page.tsx  →  feature component in src/features/<segment>
        │
        ▼
useXxxQuery / mutation in src/store/api/api.ts
        │
        ▼
GET/POST /api/v1/...     { success, data, meta }
        │
        ▼
table, form, queue, or empty state
```

`SessionBootstrap` restores the Supabase session, stores the access token, and loads `GET /api/v1/me` (roles and permissions). A password sign-in is asked again after **7 days** (`src/lib/session-policy.ts`).

### Login destination

Highest hat wins, unless `?next=` is a safe in-app path:

| Role | Home |
|---|---|
| `SUPER_ADMIN` | `/super-admin` |
| `HR_MANAGER` | `/hr` |
| `GENERAL_MANAGER` | `/gm` |
| `CSO` | `/cso/work` |
| `FINANCE_MANAGER` | `/finance` |
| `INVENTORY_MANAGER` | `/inventory` |
| `EMPLOYEE` | `/dashboard` |

A person can hold more than one managerial hat. The sidebar then shows one **Responsibility** block per hat, plus the personal Employee section. Super Admin does **not** get employee self-service. `/admin/*` bookmarks redirect to the General Manager desk.

| Concern | File |
|---|---|
| Navigation lists | `src/constants/nav.ts` |
| Role gates | `src/features/auth/role-access.ts` |

---

## 3. Portals & routes

```
                         ┌──────────────┐
                         │    Login     │
                         └──────┬───────┘
        ┌──────────┬────────┬───┴───┬──────────┬───────────┬────────────┐
        ▼          ▼        ▼       ▼          ▼           ▼            ▼
   Super Admin    HR       GM      CSO      Finance    Inventory    Employee
   accounts     staffing  clock   projects   books       stock       my work
```

### 3.1 Employee — my work

Bottom nav: Dashboard, Work, Permission, Attendance, More.

| Route | Purpose |
|---|---|
| `/dashboard` | Today’s leave balance, shortcuts |
| `/work` | Daily note (needs this week’s priorities **APPROVED**) |
| `/work/priorities` | Goals for the org week → project lead |
| `/work/weekly-update` | Weekly PPT (Tue–Mon week, opens Sat 14:00 IST) |
| `/work/jc` | Journal Club PPT → General Manager |
| `/work/trends` | Own history charts |
| `/work/history` | Past days |
| `/permission` | 1 hour, start or end of shift, twice a month |
| `/attendance` | Confirmed month from the biometric import (read-only) |
| `/schedule` | Own shift |
| `/leave` | Apply, balances, cancel |
| `/leave/holidays` | Holiday list |
| `/shift-change` | Ask for another shift |
| `/payslips` | Published slips only |
| `/grievance` | Own cases |
| `/policies` | Read and acknowledge |
| `/indents` | Purchase indent |
| `/expense-claims` | Claim → Finance |
| `/more/profile` | Profile |
| `/more/password` | Change password |

**Project lead extras** (only when they lead an active project):

| Route | Purpose |
|---|---|
| `/work/projects` | Members, project notes, status |
| `/work/priorities/review` | Team priorities |
| `/work/team-permissions` | Leave, shift change, and comp-off waiting on them |

Members who are not the lead get a read-only `/work/projects`.

HR, GM, CSO, Finance, and Inventory also see **My dashboard** and **My work**, except Super Admin. CSO still completes priorities, the daily note, and the PPTs. The other managerial hats skip that personal loop.

---

### 3.2 HR — staffing and people decisions

| Route | Purpose |
|---|---|
| `/hr` | Overview |
| `/hr/employees` | Company, shift, leave, pay, bank |
| `/hr/companies` | Companies |
| `/hr/departments` | Departments |
| `/hr/designations` | Designations |
| `/hr/leaves` | Leave queue (after handover and project lead, when those steps exist) |
| `/hr/comp-off` | Compensatory work queue |
| `/hr/leave-types` | Which steps each type requires |
| `/hr/holidays` | Holidays |
| `/hr/settings` | Working days |
| `/hr/shifts` | Shift catalog and assignments |
| `/hr/permissions` | 1-hour permission queue |
| `/hr/shift-changes` | Shift-change queue |
| `/hr/grievances` | Grievances |
| `/hr/salary-slips` | Published slips (read) |
| `/hr/work` | Team week (read) |
| `/hr/monthly-report` | Monthly report |

---

### 3.3 General Manager — clock, pay, and weekly files

| Route | Purpose |
|---|---|
| `/gm` | Overview |
| `/gm/employees` | Directory read |
| `/gm/attendance` | Upload biometric workbook, review flags, confirm the month |
| `/gm/payroll` | Calculate → review lines → publish |
| `/gm/reports` | Reports |
| `/gm/permissions` | Permission status |
| `/gm/shift-changes` | Shift-change status |
| `/gm/leave-status` | Who’s out |
| `/gm/holidays` | Holidays |
| `/gm/weekly-updates` | Weekly PPT inbox (files arrive here directly) |
| `/gm/jc` | Journal Club inbox |
| `/gm/monthly-report` | Monthly report |

---

### 3.4 CSO — projects and the work desk

| Route | Purpose |
|---|---|
| `/cso/work` | Team week |
| `/cso/work/priorities` | Team priorities |
| `/cso/work/weekly-updates` | PPT status (the file itself is in the GM inbox) |
| `/cso/work/jc` | Team Journal Club status |
| `/cso/work/projects` | Create projects, set the lead |
| `/cso/work/employees` | Employees |
| `/cso/work/insights` | Insights |
| `/cso/work/monthly-report` | Monthly report |
| `/cso/shift-changes` | Shift changes |

---

### 3.5 Finance — books

| Area | Routes |
|---|---|
| Sales | `/finance/quotes` → sales-orders → delivery-notes → invoices → payments-received → credit-notes; customers on `/finance/customers` |
| Purchases | `/finance/indents` → rfqs → purchase-orders → receipts → bills → payments → vendor-credits; vendors on `/finance/vendors` |
| Expenses | `/finance/expenses`, expense-claims, reimbursements |
| Bank | `/finance/banking` → transactions → import → reconciliation |
| GST | `/finance/gst/outward`, inward, hsn, workbooks, tds; `/finance/integrations` (e-invoice / e-way; sandbox until live keys) |
| Books | `/finance/accounts`, journals, ledger, trial-balance, opening-balances, period-locks, tax, series |
| Setup | `/finance/settings`, `/finance/items` |
| Reports | `/finance/reports` |

---

### 3.6 Inventory — stock and QR

| Route | Purpose |
|---|---|
| `/inventory` | Overview |
| `/inventory/scan` | Staff scanner |
| `/inventory/receive` | New material / chemical / solvent / reagent lot |
| `/inventory/lots` | On-hand lots and labels |
| `/inventory/prep` | Mix a session; completing it creates a lot |
| `/inventory/plastic` | Boxes |
| `/inventory/stations` | Station QR labels |
| `/inventory/locations` | Locations |
| `/inventory/categories` | Categories |
| `/inventory/catalog` | Catalog |
| `/inventory/authorizations` | Who may issue |
| `/inventory/alerts` | Alerts |
| `/inventory/reports` | Reports |

**Public scan** does not use the shell. `/scan` and `/scan/[token]` open the lot or station card for a phone camera. Issuing from that card still goes through the API’s public scan route.

---

### 3.7 Super Admin — accounts

| Route | Purpose |
|---|---|
| `/super-admin` | Overview |
| `/super-admin/employees` | Create the person and the login (Employee only) |
| `/super-admin/employees/:id` | Assign HR / GM / CSO / Finance / Inventory later |
| `/super-admin/edit-requests` | Unlock one person so HR can change personal fields |
| `/super-admin/roles` | Role catalog (assignment happens on the profile) |
| `/super-admin/hr-policies` | Policy files |
| `/super-admin/inventory` | Inventory oversight |
| `/super-admin/settings` | Settings |
| `/super-admin/audit` | Audit |
| `/super-admin/profile` | Profile |

---

## 4. End-to-end flows

### 4.1 Sign in

```
/login
  email + password
        │
        ▼
Supabase signInWithPassword
        │
        ▼
token saved in the auth slice
        │
        ▼
GET /api/v1/me
        │
        ▼
homePathForRoles → that portal’s overview
```

Forgot password sends the API reset mail. `/reset-password` sets the new password through Supabase, then returns to `/login`.

---

### 4.2 Leave

```
/leave  →  type, dates, reason
        │
        ├── type wants a handover colleague → pick one
        ├── type wants a project lead and they belong to a led project → pick the project
        └── attachment when the type requires it
        │
        ▼
Waiting row shows the current step
  colleague  →  project lead (/work/team-permissions or /leave/lead)
             →  HR (/hr/leaves)
        │
        ▼
Approved or rejected, with the reviewer’s comment
```

---

### 4.3 Permission, shift change, comp-off

```
Permission                         Shift change                      Comp-off
/permission                        /shift-change                     /leave  (comp-off section)
date + start or end of shift       dates + shift + project           holiday / week-off work date
        │                                  │                                  │
        ▼                                  ▼                                  ▼
HR /hr/permissions                 Project lead, then HR             Project lead, then HR,
                                   /hr/shift-changes                 then work-day confirm
        │                                  │                                  │
        ▼                                  ▼                                  ▼
Hour covers that attendance day    Those dates use the new shift     COMP balance credited
```

---

### 4.4 Attendance and payroll

```
GM  /gm/attendance
   upload Excel  →  unmatched names and flags  →  confirm month
        │
        ├─ Employee /attendance?period=YYYY-MM   in, out, status
        │
        ▼
GM  /gm/payroll
   calculate  →  adjust a line if needed  →  publish
        │
        ├─ Employee /payslips          own slip, print
        └─ HR /hr/salary-slips         published slips
```

The employee attendance page stays empty until that month is confirmed. A published payroll month cannot be imported again.

---

### 4.5 Weekly work

```
/work/priorities
   one or more work goals (skill lines are optional)
        │
        ▼
Project lead  /work/priorities/review
   approve or send back
        │
        ▼
/work
   daily note each working day
        │
        ▼
/work/weekly-update
   PPT between Saturday 14:00 IST and Sunday 23:59 IST
   on time · last hour (Sunday 23:00) · late (Monday of that Tue–Mon week)
        │
        ▼
GM /gm/weekly-updates
   inbox for the week

/work/jc  →  GM /gm/jc
   download or email removes the file from the inbox
```

Monday 16:00 IST is a reminder only. Someone on leave that Monday submits after they are back.

---

### 4.6 Purchase indent and expense claim

```
Employee /indents                         Employee /expense-claims
        │                                          │
        ▼                                          ▼
Finance /finance/indents                  Finance /finance/expense-claims
   approve → RFQ → PO → receipt → bill      approve → reimbursement
```

---

### 4.7 Inventory issue

```
/inventory/receive  or  /inventory/plastic/receive
        │
        ▼
Print QR
        │
        ├── /inventory/scan     signed-in issue
        └── /scan/[token]       phone camera, no shell
                │
                ▼
        remaining quantity on the lot or station
```

---

## 5. Repository layout

| Area | Path |
|---|---|
| Route groups | `src/app/(employee\|hr\|gm\|cso\|finance\|inventory\|super-admin\|auth\|scan)/` |
| Feature UI | `src/features/<segment>/` |
| All HTTP calls | `src/store/api/api.ts` |
| Shell, sidebar, mobile nav | `src/components/layout/` |
| Nav tables | `src/constants/nav.ts` |
| Role gates | `src/features/auth/role-access.ts` |
| Browser env | `src/lib/env.ts` |
| Supabase browser client | `src/lib/supabase.ts` |

Shared widgets (buttons, dialogs, tables) sit in `src/components/`. A feature folder owns the page behaviour for one segment and is reused by every portal that shows that segment.

---

## 6. Local setup

```bash
cd "HR Portal/Client"
cp .env.example .env.local
npm install
npm run dev          # http://localhost:3000
```

The API must already be running. See [`../Backend/README.md`](../Backend/README.md).

---

## 7. Environment variables

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# optional, for Web Push
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
```

Do **not** put `SUPABASE_SERVICE_ROLE_KEY` or other server secrets here.

---

## 8. Verify

```bash
npm run typecheck
npm run lint
npm run test:e2e
```

---

## 9. Boundaries

| This app does | This app does not |
|---|---|
| Render screens, forms, queues | Password checks, leave balances, LOP, payroll math |
| Call `/api/v1` with the access token | Hold the service-role key |
| Route by role / hat | Own QR stock movement rules (API) |

A new field belongs in `src/store/api/api.ts` and the feature folder together, matching the `/api/v1` contract in the Backend.
