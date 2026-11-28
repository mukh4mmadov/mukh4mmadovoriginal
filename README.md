# IELTS Practice

IELTS reading, listening and writing practice in an exam-style screen, with a timer and saved progress.

Live: https://mukh4mmadovoriginal.vercel.app

## Features

- Reading passages and listening tests in a test-like screen, marked at once
- Full mock tests and writing practice
- Answers saved on the device first, then synced to the account; guest attempts merge after sign-in
- Statistics and progress
- Admin pages with analytics, feedback and support chat
- Push reminders

All passages and recordings are unofficial practice content.

## Stack

Next.js, React, Supabase, Tailwind CSS, Web Push

## Structure

```
src/app/               pages and API routes
src/components/        interface parts
src/lib/               reading data, sync, AI helpers
supabase/migrations/   database schema
scripts/               checks and tests
```

## Run

Copy `.env.example` to `.env.local` and fill in the values. Without the Supabase values the site runs in guest mode.

```
npm install
npm run dev
```

Open http://localhost:3000

## Checks

```
npm run lint
npm test
npm run build
```
