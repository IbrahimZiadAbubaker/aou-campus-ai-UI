# AOU AI Campus Assistant — Defence Build

A bilingual campus assistant for Arab Open University Kuwait, built around
three role-specific portals and a protected admin/HITL workspace.

> **Code tour for the defence:** see [`CODE-TOUR.md`](CODE-TOUR.md).

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS 4
- Supabase Auth, Postgres, Row-Level Security and RPC functions
- n8n webhooks for agent orchestration
- Google Gemini for generation and 768-dimensional embeddings

## Prerequisites

- Node.js 20 or newer
- npm
- A Supabase project with the schema from `aou-campus-db/sql`
- An active n8n instance with the AOU workflows

## Setup

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create `.env` from `.env.example`:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Fill in the Supabase URL, anon/publishable key and n8n base URL.

4. Start the development server:

   ```powershell
   npm run dev
   ```

5. Open `http://127.0.0.1:3000`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server on port 3000 |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Preview the production build on port 4173 |
| `npm run lint` | TypeScript type-check |

## Project structure

```text
src/
  App.tsx                  Application shell, routing and data loading
  components/              Portal views, chat, HITL and admin views
  data/aouData.ts          Bilingual UI copy and shared types
  lib/api.ts               n8n chat and log-chat clients
  lib/auth.tsx             Supabase session/profile context
  lib/history.ts           Remote conversation history
  lib/portalData.ts        Student, staff and admin data access
  lib/supabase.ts          Supabase browser client
scripts/
  link-demo-auth-users.mjs Local-only demo auth linking utility
design/
  Static HTML prototypes — reference only, not part of the build
```

> `dist/` and `node_modules/` are generated and must not be included in the
> submitted source archive.

## Security notes

- Only the Supabase **anon/publishable** key belongs in the browser.
- Never put the Supabase service-role key in `VITE_*` variables.
- Never commit `.env`; it is ignored by `.gitignore`.
- Admin account creation goes through the `admin-create-user` Edge Function.
- Personal data access is enforced by Supabase RLS, not by prompts.

## Demo accounts

Test credentials are intentionally not stored in this repository. Use the
`scripts/link-demo-auth-users.mjs` utility locally with your own
`DEMO_PASSWORD` and `SUPABASE_SERVICE_ROLE_KEY`.
