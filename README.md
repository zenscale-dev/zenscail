# Zenscail

![Status: early development](https://img.shields.io/badge/status-early%20development-orange)
![Node.js 20.19+ or 22.12+](https://img.shields.io/badge/Node.js-20.19%2B%20%7C%2022.12%2B-339933?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

An email and calendar assistant designed to read on its own and act only with your approval. The language model can search your Gmail and look through your Google Calendar, but it cannot send an email or write to your calendar until you approve that exact action. Every change is then checked with Google.

Capstone project (CSE339) for the B.Tech in Computer Science and Engineering at Lovely Professional University, 2026–27.

> [!NOTE]
> ZenScail is in early development. What runs today is the foundation: an Express API that connects to MongoDB and defines the user model, plus a React app shell. The agent, the Google connection and the approval flow are designed but not built yet. [What is built so far](#what-is-built-so-far) lists exactly what works.

## Contents

- [Why ZenScail](#why-zenscail)
- [How it will work](#how-it-will-work)
- [What is built so far](#what-is-built-so-far)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Planned API](#planned-api)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Team](#team)
- [Project documents](#project-documents)
- [References](#references)
- [Licence](#licence)

## Why ZenScail

A language model on its own can't read an inbox or book a meeting. To do either it needs tools, and teams often end up writing the same Gmail or Calendar tool code again for each model, since every model provider expects tools in its own format. ZenScail began as a plan for one shared integration layer that agents could plug into; the first sketch is in [`Reviseddocument.pdf`](Reviseddocument.pdf).

Giving a model those tools brings a second problem. Whatever the agent reads lands in its context, including text that strangers wrote, and that text can carry instructions. Greshake et al. described this attack in 2023 and called it indirect prompt injection [[1]](#references). Email and calendars are open to it by design, because anyone can send you a message or an invitation. In 2025, researchers took over Google's Gemini assistant with a single calendar invite [[2]](#references). Trying to detect or resist the injected text has not settled the matter either: adaptive attacks got through 12 recently published defences against jailbreaks and prompt injection, pushing attack success above 90% for most of them, although the majority had reported rates near zero in their original papers [[3]](#references).

So ZenScail assumes the model will sometimes be fooled and limits what a fooled model can do. Reading stays open. Anything that would change your mailbox or calendar waits until you approve the exact request, and ZenScail then asks Google what actually happened. The first version covers Gmail and Google Calendar.

## How it will work

This is the design the team is building towards. None of it runs yet.

1. Tools that only read (search mail, open a message, list events, find free slots) run straight away. Their output reaches the model wrapped and marked as untrusted data.
2. A tool that would change something never runs from model output. The backend stores the request as a proposal, bound to a hash of its exact payload.
3. The user sees the proposal as a card in the web app and approves or rejects it. Editing it creates a new proposal with a new hash.
4. Only an approved, unchanged payload runs. A retry needs a fresh approval.
5. The backend reads the message or event back from Google and records the outcome as verified, partial or failed.

```mermaid
sequenceDiagram
    actor User
    participant Web as Web app
    participant API as Backend
    participant LLM
    participant Google as Gmail and Calendar

    User->>Web: Find a free slot tomorrow and invite Bob
    Web->>API: POST /api/agent/tasks
    API->>LLM: instruction and tool list
    LLM->>API: read call (find free slots)
    API->>Google: read
    Google-->>API: results
    API->>LLM: results, marked as untrusted
    LLM->>API: write call (create the event)
    API-->>Web: proposal with payload hash
    Web-->>User: approval card
    User->>Web: approve
    Web->>API: approve (id and payload hash)
    API->>Google: run the approved payload, unchanged
    API->>Google: read the event back
    API-->>Web: verified, partial or failed
```

### Threat model

The design plans for three threats: an outsider who controls the text of an email or calendar invitation; model output that is malicious or simply wrong; and another ZenScail user who tries to reach someone else's proposals. A compromised server, a compromised Google account and a user acting against their own data are out of scope.

### Security decisions

These are settled in the design. None of them is implemented yet.

- Passwords are hashed with bcrypt at cost 12.
- The session lives in an httpOnly, SameSite=Lax cookie.
- The OAuth `state` value is a signed token that expires after 10 minutes.
- Google tokens are encrypted at rest with AES-256-GCM.
- The auth and agent routes are rate limited.
- Approval is atomic and tied to the payload hash, so a proposal runs once, and only in the form the user saw.
- Messages and events stay in Google and are fetched when needed. ZenScail keeps no copy of the mailbox, and its logs never contain message bodies.

Before any production use, the plan adds HTTPS, a CSRF review if SameSite is ever relaxed, revocation of refresh tokens when a user disconnects Google, and size limits on data coming back from Google.

## What is built so far

Everything below is on `main` as of December 2026.

### Backend (`backend/`)

- An Express 5 server written in TypeScript as ES modules, run in development with `tsx watch`.
- `src/config.ts` loads `.env` through dotenv and stops the server at start-up if `MONGO_URI` is missing.
- `src/db/mongo.ts` connects to MongoDB through Mongoose 9 and gives up after 8 seconds if no server answers. `src/index.ts` starts listening only once that connection succeeds, and exits if it fails.
- One route so far: `GET /` returns `{"msg":"hello welcome"}`.
- `src/models/user.models.ts` defines the User model: a unique, lower-cased email; an optional password hash, so an account can exist without a password; an email-verified flag; name, avatar URL and time zone (UTC by default); and a list of linked identities, each a provider (`google` or `github`) with that provider's user ID. A unique index on the provider and ID pair stops two accounts from claiming the same external identity. The index skips users with no linked identity, so those users never collide.
- `src/scripts/checkUserModel.ts` tests those rules against a real database. It syncs the indexes, checks that a duplicate Google ID is rejected and that two users without identities can coexist, then deletes its test users.
- `src/types/express.d.ts` adds an optional `req.userId` for the auth middleware to fill in.
- bcryptjs, jsonwebtoken, cookie-parser, cors and zod are already installed but not used yet.

### Frontend (`frontend/`)

- Vite 8, React 19 and TypeScript in strict mode, with `noUncheckedIndexedAccess` on.
- TanStack Router with file-based routes in `src/routes/`. The generated `routeTree.gen.ts` is committed so type checks pass without a build. There are two routes so far: the root layout and a home page that shows the product name.
- TanStack Query with one shared client in `src/app/queryClient.ts`.
- Tailwind CSS 4 through its Vite plugin. `src/styles/index.css` holds placeholder colour tokens until the visual design is settled.
- The product name is one constant in `src/app/brand.ts`, which also fills in the page title, so renaming the product in the app is a one-line change.
- `@/` resolves to `src/`.
- In development, Vite forwards `/api` to the backend on port 4000. The browser sees a single origin, so the session cookie will work without any CORS setup.

## Tech stack

| Part | In use now | Planned |
| --- | --- | --- |
| Web app | React 19, Vite 8, TypeScript, TanStack Router and Query, Tailwind CSS 4 | Inbox, calendar, chat panel and approval cards |
| API | Node.js, Express 5, TypeScript, tsx | Zod checks on every tool call; JWT sessions in an httpOnly cookie; bcrypt password hashes |
| Database | MongoDB with Mongoose 9 | Proposal and approval records |
| Google | Not connected yet | Gmail API and Google Calendar API over OAuth 2.0 |
| Model | Not connected yet | A hosted LLM, called through its API |

## Repository layout

```text
zenscail/
├── backend/                   Express API (TypeScript)
│   ├── src/
│   │   ├── config.ts          loads and checks environment variables
│   │   ├── index.ts           entry point: connects to MongoDB, then starts the server
│   │   ├── db/mongo.ts        MongoDB connection
│   │   ├── models/            Mongoose models (User)
│   │   ├── scripts/           checkUserModel.ts
│   │   └── types/             Express request typing
│   ├── package.json
│   └── tsconfig.json
├── frontend/                  React web app (Vite)
│   ├── src/
│   │   ├── app/               product name and query client
│   │   ├── routes/            file-based routes (TanStack Router)
│   │   ├── styles/index.css   Tailwind entry and theme tokens
│   │   ├── main.tsx           app entry
│   │   └── routeTree.gen.ts   generated by the router plugin; do not edit
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json          app; tsconfig.node.json covers vite.config.ts
│   └── vite.config.ts         plugins, @ alias, /api proxy to port 4000
├── Reviseddocument.pdf        first concept sketch (November 2026)
├── workflow.md                early setup notes
├── package.json               npm workspaces: backend, frontend
└── package-lock.json
```

## Getting started

### Prerequisites

- Node.js 22.12 or newer, or 20.19 or newer on the 20.x line. Vite 8 and Mongoose 9 need one of these.
- npm, which comes with Node.js.
- A MongoDB server: a local install, a Docker container or a free MongoDB Atlas cluster.

### Install

```bash
git clone https://github.com/zenscale-dev/zenscail.git
cd zenscail
npm install
```

The root `package.json` declares npm workspaces, so one `npm install` sets up both the backend and the frontend.

### Run the backend

1. Start MongoDB. With Docker:

   ```bash
   docker run -d --name zenscail-mongo -p 27017:27017 mongo:8
   ```

2. Create `backend/.env` (it is git-ignored):

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/zenscail
   ```

   For Atlas, paste the connection string from your cluster's Connect dialog instead.

3. Start the API from the repository root:

   ```bash
   npm run dev -w backend
   ```

   You should see:

   ```text
   MongoDB connected (database: zenscail)
   Server is running at port 4000
   ```

   `curl http://localhost:4000/` then returns `{"msg":"hello welcome"}`. The API listens on port 4000 by default, which is the port the frontend's dev proxy expects.

If `MONGO_URI` is missing, the server stops at start-up with `env is missing MONGO_URI`. If MongoDB can't be reached, it prints `Could not connect to MongoDB:` followed by the driver's error, and stops.

To check the user model against your database (it reads the same `backend/.env`):

```bash
cd backend
npx tsx src/scripts/checkUserModel.ts
```

### Run the frontend

```bash
npm run dev -w frontend
```

Then open http://localhost:5173. For now the page shows the app layout with the product name. Requests to `/api` go to the backend on port 4000.

### Scripts

Run these from the repository root.

| Command | What it does |
| --- | --- |
| `npm run dev -w backend` | Starts the API with tsx in watch mode |
| `npm run dev -w frontend` | Starts the Vite dev server on port 5173 |
| `npm run typecheck -w frontend` | Type-checks the app and the Vite config |
| `npm run build -w frontend` | Type-checks, then builds into `frontend/dist` |
| `npm run preview -w frontend` | Serves the production build locally |

The backend has no build script yet, and its `npm test` is still npm's placeholder.

## Planned API

These routes come from the design and do not exist yet. Their request and response shapes may still change.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account with email and password and start a cookie session |
| `GET` | `/api/auth/google` | Start connecting a Google account (needs a logged-in session) |
| `GET` | `/api/auth/google/callback` | Google's OAuth redirect target |
| `POST` | `/api/agent/tasks` | Give the agent an instruction; any write it wants comes back as a proposal with an `id` and a `payloadHash` |
| `POST` | `/api/agent/proposals/:id/approve` | Approve a proposal; the body carries the `payloadHash` the user saw |

Routes for the current user, logging out, rejecting a proposal and reading the inbox and calendar are still being designed.

Once the Google connection lands, local setup will also need a Google Cloud project with the Gmail API and Google Calendar API enabled, an OAuth client of type Web application with `http://localhost:4000/api/auth/google/callback` as a redirect URI, and your own account added as a test user. An ordinary Gmail account is enough; Google Workspace is not required. While the OAuth app is in testing mode, Google expires refresh tokens after 7 days. `backend/.env` will then also need the OAuth client's ID and secret, plus `JWT_SECRET` and `TOKEN_ENC_KEY` (generate each with `openssl rand -hex 32`).

## Roadmap

- [x] npm workspaces with `backend` and `frontend`
- [x] Express server with an environment check and the MongoDB connection
- [x] User model with linked identities, and a script that checks its indexes
- [x] Frontend shell: Vite, React 19, TanStack Router and Query, Tailwind CSS 4
- [ ] Accounts: register, log in and log out with a cookie session
- [ ] Connecting Google over OAuth, with tokens encrypted at rest
- [ ] Gmail and Calendar read tools, with their output marked as untrusted
- [ ] Agent loop with schema-checked tool calls
- [ ] Proposals, hash-bound approval and execution
- [ ] Read-back verification after every write
- [ ] Web app screens: inbox, calendar, chat panel and approval cards
- [ ] Unit tests and the benchmark runner
- [ ] Evaluation runs for the final capstone review in May 2027

### Testing plan

Unit tests will cover the tool-call schemas, payload-hash binding, retries, encryption, token handling and the wrapping of untrusted text. A benchmark runner will read cases from `bench/benchmark.json`, run each case three times against a seeded test Gmail account, check the resulting mailbox and calendar state, and write the results to `bench/results.csv`. It is meant for test accounts only, never a personal mailbox.

## Contributing

Work happens on branches cut from `develop`, such as `shashank/frontend`. Pull requests target `develop`, and `develop` reaches `main` through a pull request of its own. The repository and team lead [shash-hq](https://github.com/shash-hq) reviews and merges every pull request. Keep secrets out of commits; `.env` files are git-ignored.

## Team

| Name | GitHub |
| --- | --- |
| Shashank | [shash-hq](https://github.com/shash-hq) |
| Harshit Kumar | [Harshit1224556](https://github.com/Harshit1224556) |
| Ayush Raj | [ayushajeet](https://github.com/ayushajeet) |
| Yoga Nand Roy | [Yoganand2004](https://github.com/Yoganand2004) |
| Ravi | [Ravijha12321663](https://github.com/Ravijha12321663) |
| Somasree | [soma-sree](https://github.com/soma-sree) |

## Project documents

- [`Reviseddocument.pdf`](Reviseddocument.pdf) is the first concept sketch, from November 2026. It pitches one integration layer for GitHub, email, calendar and Slack; the build starts with Gmail and Google Calendar.
- [`workflow.md`](workflow.md) holds early backend setup notes.

## References

1. K. Greshake, S. Abdelnabi, S. Mishra, C. Endres, T. Holz and M. Fritz. "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection." 2023. [arXiv:2302.12173](https://arxiv.org/abs/2302.12173)
2. B. Nassi, S. Cohen and O. Yair. "Invitation Is All You Need! Promptware Attacks Against LLM-Powered Assistants in Production Are Practical and Dangerous." 2025. [arXiv:2508.12175](https://arxiv.org/abs/2508.12175)
3. M. Nasr, N. Carlini, C. Sitawarin, et al. "The Attacker Moves Second: Stronger Adaptive Attacks Bypass Defenses Against LLM Jailbreaks and Prompt Injections." USENIX Security 2026. [arXiv:2510.09023](https://arxiv.org/abs/2510.09023)

## Licence

The repository has no licence yet. Until one is added, the code is not licensed for reuse.
work on the track -- reveiwed by Ayush Raj
