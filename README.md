# Staff Attendance and Timesheet System

Modern full-stack staff attendance, timesheet, leave, notification, reporting and HR administration system.

## Stack

- Frontend: Next.js 15, React 19, TypeScript
- Backend: Django 6, Django REST Framework
- Authentication: Supabase Auth
- Database: PostgreSQL through Supabase or local SQLite for development
- UI: Responsive custom CSS

## Features

- Public landing page
- Supabase employee signup and secure sign-in
- Employee/HR role-based routing
- Live clock-in timer and server-enforced clock-out
- Duplicate clock-in prevention and server-calculated hours/overtime
- Attendance history and CSV export
- Timesheet submission and HR approval/rejection
- Leave requests and HR approval/rejection
- Employee profile editing and password changes
- Forgot-password and reset-password flows
- Notifications and unread state
- Staff directory and activation/deactivation
- HR dashboard and real database metrics
- HR attendance correction with audit logging
- Weekly reports and CSV export
- System settings and audit log

## Run locally

### 1. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

### 2. Django backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install django djangorestframework django-cors-headers python-dotenv requests psycopg[binary]
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

The backend uses SQLite automatically when `DB_HOST` is not configured.

### 3. Supabase

Copy environment values into `frontend/.env.local`:

```text
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-KEY
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Run the SQL files in Supabase SQL Editor:

1. `supabase/001_staff_attendance.sql`
2. `supabase/002_complete_project_schema.sql`

Public signup creates Employee accounts. HR accounts must be created or promoted by an authorized administrator and should have the HR role in Supabase user metadata and the Django employee record.

## Test accounts

Create test users through the login page:

- Employee: choose Employee signup, then sign in.
- HR: create the account through Supabase Auth, then have an authorized administrator add/link the employee and set its Django role to `HR`.

For classroom demonstrations, use separate Employee and HR Supabase accounts.

## API routes

- `POST /api/attendance/clock-in/`
- `POST /api/attendance/{id}/clock-out/`
- `POST /api/attendance/{id}/correct/`
- `POST /api/timesheets/{id}/review/`
- `POST /api/leaves/{id}/review/`
- `GET /api/dashboard/hr/`
- `GET /api/analytics/weekly-hours/`
- CRUD routes for employees, attendance, timesheets, departments, leave requests and notifications
- `GET/PATCH /api/settings/`
- `GET /api/audit-logs/`
