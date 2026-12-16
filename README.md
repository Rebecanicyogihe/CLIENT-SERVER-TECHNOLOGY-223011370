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
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

The backend uses SQLite automatically when no `DATABASE_URL` / `DB_HOST` is configured.

### 3. Supabase

Copy environment values into `frontend/.env.local` (from `frontend/.env.example`):

```text
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-KEY
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Backend env (local) should follow `backend/.env.example`.

Run the SQL files in Supabase SQL Editor:

1. `supabase/001_staff_attendance.sql`
2. `supabase/002_complete_project_schema.sql`

Public signup creates Employee accounts. HR accounts must be created or promoted by an authorized administrator and should have the HR role in Supabase user metadata and the Django employee record.

## Deployment (Render backend + Vercel frontend)

### Backend on Render

This repo includes a `render.yaml` blueprint and `backend/build.sh`.

1. Push the repo to GitHub.
2. In Render, create a new **Blueprint** service from the repo (or create a Python web service manually with root directory `backend`).
3. Set the Render service commands (manual setup):
   - Build command: `bash build.sh`
   - Start command: `gunicorn config.wsgi:application`
4. Configure backend environment variables in Render:
   - `DJANGO_SECRET_KEY` (generate a strong secret)
   - `DJANGO_DEBUG=False`
   - `ALLOWED_HOSTS=<your-render-service>.onrender.com`
   - `DATABASE_URL=<your Supabase/Postgres connection string>` (or `DB_*` vars)
   - `DB_SSLMODE=require`
   - `SUPABASE_URL=https://<project>.supabase.co`
   - `SUPABASE_ANON_KEY=<anon key>`
   - `CORS_ALLOWED_ORIGINS=https://<your-vercel-app>.vercel.app`
   - `CSRF_TRUSTED_ORIGINS=https://<your-vercel-app>.vercel.app`
   - `FRONTEND_URL=https://<your-vercel-app>.vercel.app`
   - `SECURE_SSL_REDIRECT=True`
5. Deploy and verify:
   - `https://<your-render-service>.onrender.com/api/health/` should return `{"status":"ok"...}`

### Frontend on Vercel

1. In Vercel, import the same GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>`
   - `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy.

### After both are deployed

- Confirm login works (Supabase auth) and API calls succeed from the Vercel domain.
- If CORS fails, double-check `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` on Render match the exact Vercel URL (including `https://`).
- For preview deployments on Vercel, `render.yaml` sets `CORS_ALLOWED_ORIGIN_REGEXES=^https://.*\\.vercel\\.app$`.
- If login succeeds but the dashboard shows `Supabase access token is invalid or expired`, the Render backend is not validating against the same Supabase project as Vercel. Confirm these pairs match exactly:
  - Vercel `NEXT_PUBLIC_SUPABASE_URL` = Render `SUPABASE_URL`
  - Vercel `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Render `SUPABASE_ANON_KEY`
  - Then redeploy/restart the Render service so new env values take effect.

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
