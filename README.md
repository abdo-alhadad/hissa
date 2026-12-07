# Hissa: Tutor Lesson Manager (full stack)

Hissa is a small app for a private tutor to run the day-to-day: students, attendance and monthly payments. The interface is in Arabic and laid out right-to-left.

This is the full-stack version. The front end is React (Vite), the API is JavaScript on a Cloudflare Worker, and the data lives in a real Cloudflare D1 (SQLite) database, so it survives a reload and shows up on any device.

- **Live demo:** <https://hissa.maracana-coffee.workers.dev>
- **Demo video:** [demo.mp4](demo.mp4) (48 seconds, no audio, Arabic captions)

![Hissa dashboard](screenshot.png)

## What it does

- **Dashboard:** number of students and groups, this month's income, the attendance rate, and a bar chart of the last 6 sessions. Everything is computed by the API from the database.
- **Students:** searchable table (name or phone) with each student's attendance percentage and this month's payment status. The add-student dialog writes a new row to D1.
- **Attendance:** pick a group, tap the students who attended, save. The API writes a session plus one attendance row per student, and the log and the percentages update.
- **Payments:** who paid this month and who is late, with a collect button that records the payment in the database and updates the month's income.

## Stack

| Layer | What it is |
| --- | --- |
| Front end | React 18 + Vite, plain CSS, Arabic RTL |
| API | JavaScript Cloudflare Worker (`api/index.js`), hand-written routes |
| Database | Cloudflare D1 (SQLite): `students`, `sessions`, `attendance`, `payments` |
| Hosting | One Worker serves both `/api/*` and the built front end, on one origin |

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/students` | Students with attendance counts and this month's paid flag |
| POST | `/api/students` | Add a student |
| DELETE | `/api/students/:id` | Remove a student and their rows |
| GET | `/api/groups` | Distinct group names |
| POST | `/api/attendance` | Save a session and one attendance row per student |
| GET | `/api/sessions` | Last sessions |
| GET | `/api/payments` | Payment status for a month |
| POST | `/api/payments/collect` | Mark a student paid for a month |
| GET | `/api/summary` | Dashboard totals plus the last 6 sessions |
| GET | `/api/health` | Database check |

## Run it locally

You need Node 18+ and a Cloudflare account only for deploying; local development runs on the built-in local database.

```bash
npm install
npm run db:local      # create the tables and sample data in the local D1
npm run build         # build the React app into dist/
npm run worker        # wrangler dev -> http://localhost:8787
```

The Worker serves the built `dist/` folder and the API together, so open <http://localhost:8787> and not the Vite dev server. If you want hot reload while working on the UI, run `npm run dev` (Vite on port 5173) next to `npm run worker`; Vite proxies `/api` to the Worker on port 8787.

## Deploy it yourself

```bash
npx wrangler login
npx wrangler d1 create hissa          # copy the database_id into wrangler.toml
npm run db:remote                     # create the tables in the remote database
npm run deploy                        # vite build + wrangler deploy
```

## Files

| Path | What it is |
| --- | --- |
| `src/App.jsx` | The React app: sidebar, dashboard, students, attendance, payments, add-student dialog |
| `src/styles.css` | All styles (RTL Arabic layout) |
| `api/index.js` | The Worker: API routes, D1 queries, and serving the built front end |
| `schema.sql` | Tables, indexes and the sample data |
| `wrangler.toml` | Worker name, static assets binding and the D1 binding |
| `screenshot.png` | Screenshot of the dashboard |
| `demo.mp4` | 48-second screen recording, including a reload that proves the data is on the server |

## Notes

- There is no login. This is a single-tutor demo app, so every visitor shares the same data; add authentication before using it for more than a demo.
- Money is stored as a number of Egyptian pounds; there is no payment integration.
- `npm run db:remote` drops and recreates the tables, so it resets the demo data.
