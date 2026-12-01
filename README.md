# DojoDesk

Studio management for martial arts, dance and other class-based studios: schedule, attendance, a check-in kiosk,
students and families, and belt/rank progress.

Built with Next.js 15 (App Router, server actions), TypeScript, Prisma, PostgreSQL and Tailwind CSS 4.

![Dashboard](docs/dashboard.png)

## What's in phase 1

| Area | What it does |
| --- | --- |
| **Sign up / sign in** | Create a studio and its owner account. Sessions are signed, http-only cookies. |
| **Home** | Active students, check-ins this week, who's ready to test, today's classes, a 4-week check-in chart, students who haven't been in for 14+ days, recent activity. |
| **Today / Schedule** | Week view of every class, filterable by program. Click a class to take attendance (tap names, or "mark everyone present"). |
| **Kiosk** | Full-screen keypad for a tablet at the door. Students type their 4-digit code and are checked into the right class. |
| **Students** | Search, filter by status/program, sort by name, rank or longest absent. Add/edit with family, programs, rank, notes. |
| **Families** | Parents/guardians with contact details and all their children. Add guardians, set the primary contact. |
| **Ranks & progress** | Classes since the last promotion make a student eligible; an instructor marks them *Ready* or *Not yet* (with a note), then *Promote* after the test. |
| **Programs & classes** | Programs with age ranges, colours and an editable rank ladder; weekly class slots with days, time, length, capacity, instructor and room. |
| **Team** | Add staff with roles: Owner, Admin, Instructor, Front desk. Role changes and removals. |
| **Activity log / Settings** | Who did what and when; studio details, timezone, rooms. |

Sidebar items marked **Soon** (leads, waivers, messages, memberships, payments, shop, reports) are planned for later phases.

### Roles

| | Owner | Admin | Instructor | Front desk |
| --- | :-: | :-: | :-: | :-: |
| Students, families, attendance, kiosk | ✓ | ✓ | ✓ | ✓ |
| Rank sign-off and promotion | ✓ | ✓ | ✓ | |
| Programs, classes, team, settings, activity log | ✓ | ✓ | | |
| Add or change admins | ✓ | | | |

Every query is scoped to the signed-in user's studio, so studios can't see each other's data.

## Run it locally

You need Node.js 20+ and PostgreSQL.

```bash
npm install
cp .env.example .env    # then set DATABASE_URL and AUTH_SECRET
npx prisma migrate deploy
npm run db:seed         # optional: a demo studio with ~40 students and 10 weeks of attendance
npm run dev
```

Open http://localhost:3000. Demo logins after seeding (password `demo12345` for all):

- `owner@demo.dojodesk.app`: owner
- `admin@demo.dojodesk.app`: admin
- `coach@demo.dojodesk.app`: instructor
- `frontdesk@demo.dojodesk.app`: front desk

Set `NEXT_PUBLIC_SHOW_DEMO=1` to show these on the sign-in page.

## Deploy

Works on any Node host. A simple setup is **Vercel** plus a hosted Postgres such as **Neon** or **Supabase**:

1. Create the database and copy its connection string.
2. Import this repo in Vercel and set `DATABASE_URL` and `AUTH_SECRET` (`openssl rand -base64 32`).
3. Set the build command to `npx prisma migrate deploy && next build`.

## Project layout

```
prisma/schema.prisma      data model
prisma/seed.ts            demo studio
src/app/actions/          server actions (all writes; each checks the user's studio and role)
src/app/app/              signed-in app pages
src/app/kiosk/            check-in kiosk
src/lib/                  auth, sessions, dates, shared queries
src/components/           sidebar, shared UI
```

## Roadmap

- **Phase 2: Money.** Membership plans and class packs, Stripe billing, invoices and overdue tracking, point-of-sale shop.
- **Phase 3: Growth.** Leads and trial bookings with a public booking page, online waivers with signatures, email/SMS messages and automations.
- **Phase 4: Insight & families.** Reports (revenue, churn, attendance heatmap), a parent portal, events and belt-test sign-ups, password reset and email invites.
