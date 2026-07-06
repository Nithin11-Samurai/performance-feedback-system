# Performance Feedback System

An internal, enterprise Performance Feedback System built for HR teams to reduce manual review-cycle overhead. Employees manage their own skills, certifications, and self-reviews; managers submit ratings and 1:1 context stays private to HR; peers give 360° feedback; and HR gets AI-assisted summaries plus one-click PDF/Excel exports per employee.

## Tech stack

- **Backend:** Node.js, Express, PostgreSQL, JWT auth, Multer (file uploads), Nodemailer, PDFKit, ExcelJS, Anthropic SDK (Claude)
- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Recharts, Axios

## Features by role

| Feature | Employee | Manager | Admin / HR |
|---|---|---|---|
| Self-review | own | - | view all |
| Manager review | - | direct reports only | view all |
| Peer (360) review | if assigned | if assigned | assigns reviewers |
| Skills & certifications | own (edit) | view reports' (read-only) | view + export all |
| 1:1 meeting notes | never visible | never visible | HR/Admin only |
| AI performance summary | view own (once generated) | generate + view for reports | generate + view for anyone |
| PDF / Excel export | no | direct reports (no notes) | anyone (includes notes) |
| Review cycle management | - | - | create/activate/close |
| User management | - | - | create/deactivate/reassign |

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ (running locally or reachable via connection string)
- (Optional) An Anthropic API key, for AI summary generation
- (Optional) SMTP credentials, for email notifications -- without these, notifications are still created in-app and emails are just logged instead of sent

## Project structure

```
performance-feedback-system/
├── backend/           # Express API
│   ├── src/
│   │   ├── config/    # env, db pool, constants, schema.sql, migrate/seed scripts
│   │   ├── controllers/
│   │   ├── middleware/  # auth, validation, upload, error handling
│   │   ├── models/    # raw SQL per table
│   │   ├── routes/
│   │   ├── services/  # business logic
│   │   ├── utils/     # jwt, password hashing, PDF/Excel generators, logger
│   │   └── validators/
│   └── uploads/       # certificates/ (served) and internal-notes/ (never served statically)
└── frontend/          # React + Vite app
    └── src/
        ├── components/
        ├── context/    # auth, theme, page title, toast
        ├── layouts/
        ├── pages/
        └── services/   # one file per backend feature, wraps Axios calls
```

## Setup

### 1. Database

Create a PostgreSQL database:

```bash
createdb performance_feedback
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env -- at minimum set DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET
npm install
npm run migrate     # applies schema.sql (idempotent -- safe to re-run)
npm run seed        # creates the first Admin/HR login
npm run dev         # starts the API on http://localhost:5000
```

The seed script prints the admin credentials it creates. By default:
- Email: `admin@company.com`
- Password: `ChangeMe123!` (change this immediately after first login)

You can override these via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars before running `npm run seed`.

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # points VITE_API_URL at your backend
npm install
npm run dev             # starts the app on http://localhost:3000
```

### 4. Or run both together

From the repository root:

```bash
npm run install:all
npm run migrate
npm run seed
npm run dev
```

This uses `concurrently` to boot both servers with labeled, color-coded output.

## Enabling optional features

**AI summaries (Claude):** set `ANTHROPIC_API_KEY` in `backend/.env`. Without it, the "Generate" button in the UI returns a clear message explaining the feature isn't configured yet -- it won't crash anything.

**Email notifications:** set the `SMTP_*` variables in `backend/.env`. Without them, notifications still appear in-app (the bell icon); emails are logged to the server console instead of sent.

## Typical first-run walkthrough

1. Log in as the seeded Admin.
2. Go to **Employees** -> create a Manager, then an Employee reporting to that Manager.
3. Go to **Review Cycles** -> create a cycle, then click **Activate**.
4. Optionally assign a peer reviewer under the cycle's **360 peer assignments** panel.
5. Log in as the Employee -> **My Skills** / **Certifications** to add some data, then **Reviews** to submit a self-review.
6. Log in as the Manager -> **Reviews** -> **Review your team** to submit manager feedback, then **Submit final** to lock it.
7. Back as Admin -> **Review Cycles** to watch the completion summary update, or open the employee's profile under **Employees** to generate an AI summary and export a PDF/Excel report.
8. Try **1:1 Notes** as Admin -- log a note for the employee, and confirm (by logging in as that employee or their manager) that it never appears to them anywhere in the app.

## Security notes

- Refresh tokens are stored server-side as SHA-256 hashes and rotate on every use.
- 1:1 notes are enforced Admin/HR-only at the route level, the service level, and have no static file route -- there's no way to reach them as anything but an authenticated Admin.
- Uploaded files are renamed to random UUIDs on disk; the original filename is preserved only as metadata.
- Peer feedback reviewer identity is anonymized to everyone except Admin/HR, in both the UI and exported reports.

## Known limitations / next steps

- No automated test suite yet (manual end-to-end verification was done during development).
- Large employee directories (1000+) would benefit from server-side pagination in the frontend directory view; currently the UI requests up to 200 at a time.
- The production JS bundle is a single chunk (~200KB gzipped); code-splitting by route would improve initial load time at larger scale.
