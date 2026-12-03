# GATE DA 2027 — Mission Control

“One mission. Every day counts.”

A responsive, local-first study command center for the GATE 2027 Data Science & Artificial Intelligence preparation plan.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). In VS Code, open this folder, open **Terminal → New Terminal**, and run the same commands. `npm run build` creates the production bundle in `dist/`; `npm run preview` serves that build locally.

## Multi-user account and database setup

The app uses Supabase Auth for email/password accounts and Supabase Postgres for private per-account progress. Each account has one cloud study snapshot protected by database row-level security (RLS).

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). It creates `public.user_study_data`, grants access to authenticated users, and restricts every row to its owner.
3. Copy `.env.example` to `.env.local` and fill in the project URL and **publishable** key from the Supabase project’s Connect/API settings.
4. In Supabase Auth settings, enable email/password sign-up and allow `http://localhost:5173/login` as a redirect URL. After deploying, set the Site URL to the Vercel URL and allow its `/login` URL too.
5. Restart Vite with `npm run dev`, create an account, and sign in.

The login form shows example email and password placeholders only; they are not demo credentials. Signup confirmation and an unconfirmed-login error both tell the student to verify their email.

## Branded confirmation email

Supabase Auth creates the confirmation link. To have the message arrive with **GATE DA 2027** as the sender instead of Supabase's default sender, configure a custom SMTP provider such as [Resend](https://resend.com/docs/send-with-smtp). This requires a domain you control and verify with the email provider; use a sender address on that domain, such as `no-reply@yourdomain.com`.

1. Add and verify your sending domain with the SMTP provider, and publish its SPF/DKIM DNS records.
2. In the Supabase dashboard, open **Authentication → SMTP Settings**, enable custom SMTP, and enter the provider's SMTP host, port, username, and password. Set the sender name to `GATE DA 2027` and the sender email to your verified address.
3. Under **Authentication → Email Templates → Confirm signup**, set the subject to `Verify your email for GATE DA 2027` and customize the content while keeping Supabase's `{{ .ConfirmationURL }}` variable in the verification link.

Supabase still manages the user account and creates the verification link; the custom SMTP provider delivers the email using your branded sender. Keep SMTP credentials private in Supabase settings; they do not belong in `.env.local` or browser code.

The browser publishable key is designed for client apps; never put a Supabase `service_role` or secret key in `VITE_*` variables or frontend code. The SQL policies are the access boundary: each signed-in account can read and write only the row whose `user_id` matches its authenticated ID. On first sign-in, the app offers to copy progress already in that browser to the new account or start with a clean roadmap. Later sign-ins load that account’s cloud data. A cloud status indicator appears in the top bar, and sign-out waits for pending changes to sync.

**Recommended host: Vercel.** This app is a Vite single-page app, and Vercel supports Vite builds and route rewrites. From the project folder, run `npx vercel`, follow the prompts to sign in and create a project, and use `npm run build` as the build command with `dist` as the output directory. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Vercel project environment settings, then deploy with `npx vercel --prod`. The included `vercel.json` sends app routes such as `/calendar` and `/login` back to `index.html` on refresh.

After the first deploy, set the Supabase Auth Site URL to the Vercel production URL and add that URL (plus its `/login` redirect) to the allowed redirect URLs. Each friend creates their own account; no service-role key is needed in the site.

## Pages and features

- **Dashboard:** live countdown to the configured exam date, actual progress, the next scheduled mission, 12-week activity heatmap, subject coverage, upcoming tests, and weekly performance.
- **Study Roadmap:** timeline and grid views. The **Calendar** page is available directly from desktop and mobile navigation, with monthly/weekly/daily views of planned tasks, recorded study, tests, and due revision reminders. Select a date to open its daily planner.
- **Today’s Mission:** weekday and weekend blocks, actual-minute logging, task completion, edit/reschedule, custom blocks, question counts, and a direct focus-session action.
- **Syllabus Explorer:** 136 topic records across all seven syllabus sections, searchable filters, status, confidence, difficulty, notes, question counts, accuracy, and revision dates.
- **Focus Mode:** persistent 25/5, 50/10, custom countdown and stopwatch modes. Sessions continue across route changes and page refreshes; completed focus sessions are recorded with optional notes.
- **Tests & Analytics:** test history, score and accuracy charts, actual study-hour charts, subject comparisons, and editable weekly reflections.
- **Error Notebook:** mistake categories, solution notes, due/overdue filters, and Day 1/3/7/14 spaced review scheduling.
- **Achievements:** XP, levels, streaks, and badges calculated from saved task, session, syllabus, and test records.
- **Settings:** profile and exam dates, study routines, XP values, theme, motion, sounds, JSON backup import/export, CSV exports, and confirmed reset. Switch between light and dark themes from the top bar or here; the selected theme is saved with your local preferences.

## Roadmap source notes

`src/data/roadmap.ts` contains the PDF’s Dec 1, 2026–Feb 5, 2027 weekly dates, subject order, daily focus prompts, weekly question targets, and the Feb 2/4 full mock dates. The PDF does not assign subtopics to specific days or exact lengths to its flexible weekend blocks. Topic summaries and time splits for those flexible blocks are labeled as generated in the app.

The PDF lists GATE exam weekends on Feb 6–7 and Feb 13–14. The official IIT Madras dates page currently lists another weekend on Feb 20–21 as well. The study roadmap dates remain as in the PDF; the default exam window reflects the current official dates. Check the official page and your admit card because exam dates and individual paper slots can change: [GATE 2027 important dates](https://gate2027.iitm.ac.in/important_dates).

The brief also named `GATE_DA_2027_Daily_Progress_Tracker.xlsx`, but that workbook was not present in the workspace. The UI uses the requested tracker sections as inspiration without reading or importing workbook data.

## Data and backup

While signed in, the app syncs each account’s study snapshot to Supabase Postgres and also keeps a browser cache in `localStorage`. The database row is keyed by the authenticated user ID and guarded by RLS. Use **Settings → Export JSON backup** for a portable backup; error and test records can also be downloaded as CSV. Reset deletes the current account’s study progress after confirmation. Cloud sync sends full snapshots, so avoid editing the same account on multiple devices at the same time; the latest completed save wins.

The countdown defaults to Feb 6, 2027 (the first official exam day) and can be set to your individual paper date in Settings. It is a real date calculation, not a static day count.

## Structure

```text
src/
  app/App.tsx
  auth/
    AuthContext.tsx
    RequireAuth.tsx
    StudyCloudProvider.tsx
  components/
    common/UI.tsx
    layout/AppLayout.tsx
    layout/Navigation.tsx
  data/
    roadmap.ts
    syllabus.ts
  pages/
    AchievementsPage.tsx
    AnalyticsPage.tsx
    CalendarPage.tsx
    DashboardPage.tsx
    ErrorsPage.tsx
    FocusPage.tsx
    RoadmapPage.tsx
    SettingsPage.tsx
    SyllabusPage.tsx
    TodayPage.tsx
  lib/
    studySnapshot.ts
    supabase.ts
  supabase/schema.sql
  store/useStudyStore.ts
  styles/globals.css
  types/index.ts
  utils/stats.ts
  utils/ui.ts
```

## Deployment

Run `npm run build` and publish the `dist/` folder to a static host such as Netlify, Vercel, or Cloudflare Pages. Configure the host to serve `index.html` for unknown routes so React Router URLs (for example `/roadmap`, `/calendar`, and `/login`) work after refresh. Add the Supabase URL and publishable key as build environment variables. The static site never needs the database service-role key.

## Known limits

- Email confirmation and password recovery depend on the Supabase Auth settings configured by the project owner.
- Cloud saves replace the user’s full study snapshot; simultaneous edits from multiple devices are last-write-wins.
- The app has no app-operated server, reminders outside the app, or AI features.
- Weekly subtopics are not specified in the roadmap PDF; detailed topic sequencing remains your choice.
- The exact paper date/slot is personal and should come from the admit card.
- Browser storage can be cleared by the browser or device; export backups to preserve progress.
