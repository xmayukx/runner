# Runner

**A new file lands in Google Drive. Runner tells the right people, in Slack, Discord or Notion.**

You draw a workflow once (trigger, rules, messages), turn it on, and every new file goes
through it. Each run is recorded step by step, so you can see what was sent, what was
skipped and why something failed.

**Live app:** https://runner-khaki.vercel.app

[![Watch the 48 second demo](public/media/runner-demo-poster.jpg)](public/media/runner-demo.mp4)

<sub>Click the picture for the 48 second demo (no sound).</sub>

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [System design](#system-design)
- [How a file becomes a message](#how-a-file-becomes-a-message)
- [The run engine](#the-run-engine)
- [Data model](#data-model)
- [Connecting apps](#connecting-apps)
- [Security](#security)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Tests](#tests)
- [Deployment](#deployment)
- [Project layout](#project-layout)
- [Current limits](#current-limits)

## What it does

```mermaid
flowchart LR
    A([Sign in with Google]) --> B[Connect Slack,<br/>Discord or Notion]
    B --> C[Build a workflow<br/>or start from a template]
    C --> D[Test run]
    D --> E[Turn it on]
    E --> F([A file is added to Drive])
    F --> G[Watch it on the<br/>Runs page]
```

### Blocks

| Block | Kind | What it does |
|---|---|---|
| Google Drive | Trigger | Starts on a new file, anywhere in Drive or in one folder |
| Condition | Flow | Lets through only files whose name contains or does not contain some text, or that are a certain type |
| Wait | Flow | Pauses for 1 minute up to 1 day |
| Daily Digest | Flow | Holds files and sends them together once a day |
| Slack | Action | Posts to the channels you pick |
| Discord | Action | Posts to a channel webhook |
| Notion | Action | Adds a page to a database |
| Custom Webhook | Action | Posts the file's name, link and date to your own `https` address |

Messages can use `{file_name}`, `{file_link}` and `{date}`.

A workflow can also be started by another app, with a secret link
(`POST /api/hooks/<workflowId>?key=...`, up to 60 calls an hour).

**Also included:** six ready-made templates, test runs, rename, duplicate and delete,
failure alerts to Slack or Discord, a dashboard with charts, a live activity view,
and a layout that works on phones.

### Credits

Each message sent costs one credit. New accounts get 10. If a send still fails after all
retries, the credit is returned. Failure alerts are free. Paid plans are bought through
Stripe Checkout (100 credits, or unlimited).

## Screenshots

All screenshots use made-up sample data.

### Dashboard

![Dashboard with totals, live workflows, recent files and a failed file at the top](docs/images/dashboard.png)

### Workflow editor

![Editor with a Drive trigger, a PDF condition and a Slack block](docs/images/editor.png)

### Runs

![Run history, with one failed run opened to show each step](docs/images/runs.png)

### Phone

<img src="docs/images/phone.png" alt="The dashboard on a phone" width="300">

## System design

```mermaid
flowchart TB
    UI["Browser<br/>pages and editor"]
    GD["Google Drive"]

    subgraph Vercel
        APP["Next.js app<br/>pages, actions, API routes"]
        ENG["Run engine<br/>Inngest functions"]
    end

    Q["Inngest<br/>queue, retries,<br/>sleeps, schedules"]
    DB[("PostgreSQL<br/>with Prisma")]
    OUT["Slack, Discord, Notion,<br/>your webhook"]

    UI --> APP
    GD -- "change notice" --> APP
    APP -- "events" --> Q
    Q -- "runs" --> ENG
    APP --> DB
    ENG --> DB
    ENG -- "send" --> OUT
```

Also: **Clerk** handles accounts and holds your Google token, **Stripe** handles payments, the
app starts and renews the Drive watch, and the run engine reads the changed files from Drive.

### Why it is built this way

| Problem | How Runner handles it |
|---|---|
| Google expects a quick answer to a notification | The route only checks the sender and queues an event. The work happens in the background. |
| Google can notify many times for one change | A unique key on `(workflowId, triggerKey)` means one run per file per workflow. |
| Two notifications arriving together | Drive changes are processed one at a time per user. |
| A send fails | The job is retried 3 times. Steps that already succeeded are never sent again. |
| A retry must not charge twice | Taking the credit and marking the step happen in one database transaction. |
| Parallel runs must not overspend | A credit is taken with a single conditional update. |
| A workflow has to wait hours | The function sleeps in Inngest, using no server time. |
| Drive watches expire after at most 7 days | A daily job renews those about to lapse. Opening the app renews them too. |
| A crash while reading changes | The page token moves forward only after the runs are saved. |

## How a file becomes a message

```mermaid
sequenceDiagram
    autonumber
    participant D as Google Drive
    participant R as Notification route
    participant I as Inngest
    participant E as Run engine
    participant P as PostgreSQL
    participant A as Slack / Discord / Notion

    D->>R: POST (something changed)
    R->>P: find the user for this watch
    R->>R: check the channel token
    R->>I: drive/changed
    R-->>D: 200 OK
    I->>E: drive-changed
    E->>D: list changes since the saved page token
    E->>P: create one run per new file per live workflow
    E->>I: run/requested for each run
    I->>E: run-workflow
    loop each block, parents first
        E->>P: take a credit (send blocks only)
        E->>A: send the message
        E->>P: record done, failed or skipped
    end
    opt the run failed and alerts are on
        E->>A: send the failure alert
    end
```

### Scheduled jobs

| Function | When | What it does |
|---|---|---|
| `renew-drive-watches` | Daily, 03:00 UTC | Renews Drive watches that expire within 48 hours |
| `send-daily-digests` | Every 30 minutes | Sends the files held by any Daily Digest block that is due |

## The run engine

The code is in [`lib/engine/`](lib/engine).

### From drawing to plan

The editor saves blocks and lines. Before a run, `planSteps` walks the graph from the
trigger and returns the reachable blocks with parents always before children. Blocks that
are not connected, or that form a loop, are left out.

### What happens to each block

```mermaid
flowchart TD
    S([Next block in the plan]) --> P{Did a parent<br/>fail or stop?}
    P -- yes --> SK[Skip and record why]
    P -- no --> T{What kind?}
    T -- Condition --> C{File matches?}
    C -- yes --> OK[Done]
    C -- no --> SK
    T -- Wait --> W[Sleep, then carry on]
    T -- Daily Digest --> H[Hold the file<br/>for the digest]
    T -- "Send block" --> CF{Set up?}
    CF -- no --> SK
    CF -- yes --> CR{Credit left?}
    CR -- no --> F[Failed]
    CR -- yes --> SEND{Send worked?}
    SEND -- yes --> OK
    SEND -- no --> RT{Retries left?}
    RT -- yes --> AGAIN[Retry later]
    RT -- no --> REF[Failed,<br/>credit returned]
```

### Life of a run

```mermaid
stateDiagram-v2
    direction LR
    [*] --> queued
    queued --> running
    running --> sleeping: reached a Wait block
    sleeping --> running: time is up
    running --> retrying: a send failed
    retrying --> running
    running --> succeeded
    running --> failed
    succeeded --> [*]
    failed --> [*]
```

A step is one of: `waiting`, `sleeping`, `sending`, `succeeded`, `failed`, `skipped` or `held`.

### Live activity

The browser asks `/api/activity` every 4 seconds, every 1.5 seconds while something is
running, and pauses while the tab is hidden.

## Data model

```mermaid
erDiagram
    User ||--o{ Workflows : owns
    User ||--o{ DiscordWebhook : connects
    User ||--o{ Slack : connects
    User ||--o{ Notion : connects
    User ||--o{ Connections : has
    Workflows ||--o{ Run : "has"
    Run ||--o{ RunStep : "made of"

    User {
        string clerkId UK
        string email UK
        string tier
        int creditBalance
        string drivePageToken
        datetime driveWatchExpires
    }
    Workflows {
        string id PK
        string name
        string nodes "blocks as JSON"
        string edges "lines as JSON"
        boolean publish "on or off"
        string alertApp
    }
    Run {
        string id PK
        string triggerKey "unique per workflow"
        string fileName
        string status
    }
    RunStep {
        string id PK
        string nodeId
        string type
        string status
        boolean charged
        int durationMs
    }
```

`ProcessedCheckout` records each Stripe session already applied. The full schema is in
[`prisma/schema.prisma`](prisma/schema.prisma).

## Connecting apps

Google is connected by signing in (Clerk keeps the token). Slack, Discord and Notion use
OAuth:

```mermaid
sequenceDiagram
    autonumber
    participant U as You
    participant R as Runner
    participant A as Slack / Discord / Notion

    U->>R: Connect
    R->>R: make a random state, store it in a cookie
    R->>A: redirect with state and callback address
    U->>A: Approve
    A->>R: callback with code and state
    R->>R: check you are signed in and the state matches
    R->>A: exchange the code for a token
    R->>R: save the connection to your account
    R-->>U: back to Connections
```

## Security

- Every page and action checks the signed-in user, and only touches that user's records.
- Drive notifications must carry a token signed with a server secret.
- OAuth callbacks require a matching one-time `state` value.
- Clerk webhooks are verified by signature.
- Custom Webhook addresses must be `https` and public. Private network addresses are
  refused when the connection is made, and redirects are not followed.
- File names are cleaned before sending, so a file cannot ping a whole channel.
- Incoming webhook links are compared in constant time and rate limited.
- A Stripe checkout upgrades only the account that paid, and only once.

## Tech stack

| Area | Used |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling and UI | Tailwind CSS, Radix / shadcn components, Framer Motion |
| Editor | React Flow (`@xyflow/react`), Zustand |
| Charts | Components adapted from [beUI](https://beui.dev) ([license](components/charts/LICENSE-beUI.txt)) |
| Database | PostgreSQL with Prisma |
| Background jobs | Inngest |
| Accounts | Clerk |
| Payments | Stripe |
| Hosting | Vercel |
| Tests | Vitest |

## Run it locally

You need Node 22, a PostgreSQL database, and accounts for Clerk and Inngest. Slack,
Discord, Notion and Stripe are only needed for those features.

```bash
git clone https://github.com/xmayukx/runner.git
cd runner
npm install
# create a .env file (see below), then:
npx prisma migrate deploy
npm run dev            # https://localhost:3000
```

For background jobs, set `INNGEST_DEV=1` and run the
[Inngest dev server](https://www.inngest.com/docs/local-development) pointed at
`/api/inngest`.

> Use a separate local database in `.env`. Never point development at your live one.

### Environment variables

| Variable | For |
|---|---|
| `DATABASE_URL` | PostgreSQL connection |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Accounts |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in` and `/sign-up` |
| `CLERK_WEBHOOK_SECRET` | Optional, keeps profiles in sync |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | Background jobs in production |
| `NEXT_PUBLIC_SLACK_REDIRECT`, `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET` | Slack |
| `NEXT_PUBLIC_DISCORD_REDIRECT`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Discord |
| `NEXT_PUBLIC_NOTION_AUTH_URL`, `NOTION_CLIENT_ID`, `NOTION_API_SECRET` | Notion |
| `STRIPE_SECRET`, `NEXT_PUBLIC_URL` | Payments |
| `NGROK_URI` | Development only: a public address so Google can reach your machine |

The three `NEXT_PUBLIC_..._REDIRECT` / `AUTH_URL` values are each provider's authorization
link.

### Provider setup

- **Google (in Clerk):** turn on Google sign-in with your own OAuth client, add a Drive
  read scope, and enable the Drive API in Google Cloud.
- **Callback addresses:** add `<your address>/api/auth/callback/slack` (and `discord`,
  `notion`) in each provider's settings.
- **Slack:** the bot posts messages and lists channels. Invite it to a channel before
  picking that channel.
- **Notion:** share a database with the integration when you connect.

## Tests

The tests cover the run engine, credits, ownership, conditions, waits, digests, webhooks
and templates. They **wipe tables**, so they only run against a database on your machine:

```bash
DATABASE_URL=postgresql://localhost:5432/runner_test npx prisma migrate deploy
TEST_DATABASE_URL=postgresql://localhost:5432/runner_test npm test
```

## Deployment

The app runs on Vercel with a hosted PostgreSQL database.

1. Set the environment variables in Vercel.
2. Apply migrations to the database: `npx prisma migrate deploy` (the build does not do this).
3. Connect the app in Inngest, so it finds `/api/inngest`.

## Project layout

```text
app/
  (auth)/             sign in and sign up
  (main)/(pages)/     dashboard, workflows, editor, templates, runs, connections, billing
  api/                OAuth callbacks, Drive notifications, webhooks, activity, Inngest
components/           landing page, charts, sidebar, activity feed, UI pieces
lib/
  engine/             planning, running, credits, rules, digests, alerts
  drive.ts            Drive changes and watches
  integrations.ts     Slack, Discord, Notion and webhook senders
prisma/               schema and migrations
tests/                engine tests
```

## Current limits

- Email, AI and Google Calendar blocks do nothing yet.
- Each account uses one Discord channel, one Slack workspace and one Notion database.
- A workflow has one message per app, so two Slack blocks send the same text.
- Test runs really send messages, and use credits.
