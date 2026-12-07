# Hissa: Tutor Lesson Manager

حِصّة (Hissa) is a small app for a private tutor to run the day-to-day: students, attendance and monthly payments. Plain HTML, CSS and JavaScript, no frameworks and no build step. Everything is saved in the browser with `localStorage`.

![Hissa dashboard](screenshot.png)

**Demo video:** [demo.mp4](demo.mp4)

## What it does

- **Dashboard:** number of students, groups, monthly income and attendance rate, plus a canvas bar chart of attendance over the last 6 weeks.
- **Students:** searchable table (name or phone), and a form to add a student with name, phone, group and monthly fee.
- **Attendance:** pick a group, tap the students who attended, save. The session goes into the log, each student's attendance percentage updates, and the group's present/absent counts update as you tap.
- **Payments:** who paid this month and who is late, with a collect button that adds the fee to the month's income.
- Data lives in the browser only (`localStorage`), so the app works offline and nothing is sent to a server.

The app ships with a few sample students and sessions so it is not empty on first open.

## Run it

No build step, no dependencies:

```bash
git clone https://github.com/abdo-alhadad/hissa.git
cd hissa
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly in the browser works too.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page layout: sidebar, the four pages, the add-student dialog |
| `style.css` | All styles (RTL Arabic layout) |
| `app.js` | State, rendering, localStorage, the attendance chart |
| `screenshot.png` | Screenshot of the dashboard |
| `demo.mp4` | 42-second screen recording of the app in use |

## Notes

- The UI is in Arabic and laid out right-to-left, since it is meant for tutors in Egypt.
- Money is stored as a number of Egyptian pounds; there is no payment integration.
- Clearing the browser storage resets the app to the sample data.
