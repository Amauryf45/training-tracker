# Training Tracker

A phone-first web app for planning and logging training: bodyweight strength skills (front lever, handstand push-ups) and running.

It is built to be used during a session. You open today's planned session, log each set as you go, and the rest timer starts on its own. Sessions are stored in Redis and can be read through an API, which makes them easy to hand to a coach or an AI assistant for review.

This is a personal project. The program it ships with is mine; fork it and replace the program files with your own.

<p>
  <img src="docs/screenshots/calendar.png" alt="Weekly calendar: saved sessions with a check mark and their RPE, today's planned session highlighted in yellow" width="200">
  <img src="docs/screenshots/session.png" alt="Session in progress: front lever sets logged in seconds with RPE, rest timer counting down at the bottom" width="200">
  <img src="docs/screenshots/run.png" alt="Run session: numbered steps with target pace, recovery between repetitions and total duration" width="200">
  <img src="docs/screenshots/history.png" alt="History: past sessions with their sets, duration, notes and RPE" width="200">
</p>

<sub>Calendar, session in progress, run briefing, history. Screenshots use demo data.</sub>

## What it does

- **Weekly calendar.** Each day shows the sessions you saved and the session planned for that day. Today's planned session is the one highlighted block. The "+" on any day starts any session type.
- **Session logging.** Sets are logged as reps and kilos, hold seconds, or minutes and kilometres for runs (the pace is worked out for you). Warm-up items are ticked off.
- **Timers.** A rest timer starts when you add a set, using that exercise's rest time. A full-screen hold timer writes the seconds into the set. There is also a standalone stopwatch and countdown.
- **Run briefings.** Every run opens with numbered steps: warm-up, target pace, recovery between repetitions, cool-down, total duration.
- **Drafts.** An unsaved session is kept on the phone for 7 days, per session and per date.
- **History.** Every saved session with its sets, notes and session RPE. Saved sessions keep their own copy of the routine, so changing the program never rewrites the past.
- **Programme page.** Goals, block rules, each session's content and the running plan, rendered from the same data as the calendar.
- **Installable.** Add it to the home screen for an app-like, full-screen experience.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router) and TypeScript
- [Tailwind CSS](https://tailwindcss.com/) v4
- [Upstash Redis](https://upstash.com/) through [Vercel KV](https://vercel.com/docs/storage/vercel-kv)

## Setup

### 1. Clone and install

```bash
git clone https://github.com/Amauryf45/training-tracker.git
cd training-tracker
npm install
```

### 2. Storage

1. Create a project on [Vercel](https://vercel.com).
2. Go to **Storage**, then **Upstash for Redis**. Create a database and link it to the project.
3. Vercel adds the `KV_*` environment variables to the project.

### 3. Write key

Saving and deleting require a secret. Reading does not.

1. Generate one: `openssl rand -hex 16`
2. In Vercel, under **Settings → Environment Variables**, add `APP_WRITE_KEY` with that value.

The first time you save on a device, the app asks for the key and remembers it. If `APP_WRITE_KEY` is not set, the server refuses all writes.

### 4. Run locally

Copy the `KV_*` values and `APP_WRITE_KEY` from Vercel into `.env.local`, then:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Deploy

Import the repository into Vercel. Every push to `main` deploys.

## API

| Endpoint | Method | Write key | Description |
| --- | --- | --- | --- |
| `/api/sessions` | GET | No | All sessions, newest first. `?count=10` limits the list. |
| `/api/sessions?id=<id>` | GET | No | One session. |
| `/api/sessions/latest?count=5` | GET | No | Compact recent sessions without warm-ups, meant for coaching reviews. |
| `/api/sessions` | POST | Yes | Save or update a session (`SessionLog`). |
| `/api/sessions?id=<id>` | DELETE | Yes | Soft delete: the session is hidden, not erased. Saving it again restores it. |

Send the key in the `x-write-key` header.

Reads are public: anyone with the URL can read your sessions, including your notes. Add your own authentication if that matters to you.

## Making it yours

The program lives in three files under `lib/`.

| File | What it holds |
| --- | --- |
| `templates.ts` | The sessions you can start: sections, exercises, prescriptions, rest times, notes. |
| `program.ts` | The calendar: blocks with start and end dates, and which session is planned on which weekday or date. |
| `run-plan.ts` | The running plan: target paces, and the weekly quality and long runs generated from them. |

Each exercise has a `type` that decides how a set is logged:

| Type | A set records |
| --- | --- |
| `reps` | Reps, kilos, RPE |
| `hold` | Seconds (with the hold timer), kilos, RPE |
| `run` | Minutes, kilometres, RPE |
| `time` | Used for timed warm-up items, which are ticked off (see below) |

Exercises tagged `prehab` are shown as tick-off warm-up items. Tips shown behind the info button come from `exercise-info.ts`, matched by exercise name.

## Design

The palette comes from the app icon: black `#121212`, warm white `#F2F0EA` and yellow `#FFC233`. Colours and fonts are defined as tokens in `app/globals.css`. Depth is shown with lighter surfaces, not shadows, and yellow marks the one thing to do next.

## Credits

- Lightning glyph in the app icon: [Phosphor Icons](https://phosphoricons.com/) (MIT)
- Typefaces: [Big Shoulders](https://fonts.google.com/specimen/Big+Shoulders) and [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) (SIL Open Font License)

## License

MIT
