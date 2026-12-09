# CLAUDE.md

OralLynk web: one OralLynk ID (sign-in) for dentalOS and other OralLynk apps. Multi-clinic dental product, so a person can belong to several clinics. Never assume one user maps to one clinic.

One Next.js app is both frontend and backend (Server Components, Server Actions, Route Handlers), deployed on Vercel. There is no separate API server.

## Ground rule: keep it simple

- Write the minimum code the requested feature needs to work. No extra options, abstractions, config, fallbacks, or "for later" code.
- Change only the files and lines the task needs. No drive-by reformatting, renames, or moves.
- Add an npm package only when asked. Prefer the platform and libraries already in the repo.
- Keep each module small and single-purpose. Extract shared code only when it is used in a second place.
- No dead or commented-out code. Comments explain why, not what.
- Import in-repo modules through the `@/` alias.

## Stack

- Next.js 16.5 (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS 4, Supabase (`@supabase/ssr`) for auth and Postgres.
- `reactCompiler`, `cacheComponents` and `partialPrefetching` are on in `next.config.ts`.
- Design tokens are CSS variables in `src/app/globals.css` (light default, dark via `prefers-color-scheme`), used as `bg-bg`, `text-text-2`, `border-border`. Use tokens, not raw hex.
- Prettier (single quotes, semicolons, es5 trailing commas) and ESLint. No test runner yet.
- This Next.js version has breaking changes from older releases. Read the relevant guide in `node_modules/next/dist/docs/` before using an API you are not sure of, and heed deprecation notices. Upgrade reminders printed by `next dev` or `next build` are part of that workflow unless the user declines an upgrade.

## Commands

- `npm run dev`, `npm run build`, `npm start`, `npm run lint`, `npx tsc --noEmit`
- Setup: copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_ANON_KEY`. In Supabase, allow `/auth/callback` on localhost and the Vercel URLs, and enable the Email and Google providers.

## Layout

- `src/app/` routing files only (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`).
- `src/features/<domain>/` that domain's UI, actions, queries, and input validation.
- `src/components/ui/` shared UI primitives with no domain knowledge.
- `src/db/` database client, session refresh, and later schema and migrations. Tenant isolation and auth rules live here and in the auth setup.
- `src/lib/` shared helpers, including `src/lib/errors/`.
- `src/proxy.ts` is the Next 16 proxy (formerly middleware). It calls `db/update-session.ts`, which refreshes the auth cookie, sends signed-out users to `/signin` (keeping `?next=`), and signed-in users away from it.

Auth flow: proxy gates every route except `/signin` and `/auth/*`, Server Actions in `features/auth/actions.ts` call Supabase, email and OAuth links return to `/auth/callback`, then redirect to `safeNext(next)` from `lib/auth/redirect.ts`.

Login methods are Supabase Auth email+password and Google only. Login data lives in Supabase's `auth.users`; the home page reads name and email from the session claims. Not built yet: any app tables, schema and migrations in `src/db/`, clinic membership, tenant isolation.

## Backend architecture: portable to standalone Node.js

All API endpoints must be modular and decoupled so the core backend can move to a standalone Node.js app later with minimal friction.

- Put all business logic, validation, and data-access code in pure, framework-agnostic service modules in a dedicated `services/` directory (for example `src/features/<domain>/services/`, or `src/services/` for cross-domain code).
- Server Actions and Route Handlers are thin adapters. They read the request, call a service, and map the result to a response. They contain no business logic.
- Never pass framework-specific objects into a service: no `NextRequest`, `NextResponse`, Express `req`/`res`, and no `cookies()`, `headers()`, `redirect()` or other `next/*` imports. Pass plain TypeScript objects in, and return plain data or typed errors (`AppError` subclasses) out.
- Services receive what they need (for example a Supabase client or a user id) as arguments instead of reaching for request context themselves.
- Redirects, cookies, and response shaping stay in the adapter.

## Next.js rules

- Fetch data in Server Components. Add `'use client'` only on a leaf that needs browser APIs, event handlers, or local state.
- Cookies, headers and auth are dynamic, so render them under `<Suspense>` (see `src/app/page.tsx`).
- Leave memoization to the React Compiler. Use `useMemo`, `useCallback`, or `React.memo` only for a verified third-party library edge case.
- Use `'use cache'` only for shared, non-sensitive reference data, always with an explicit `cacheLife` and `cacheTag`. Keep user-specific, session, and clinical data uncached.

## TypeScript

- Never use `any`, `@ts-ignore`, or `@ts-expect-error`.
- Validate every Server Action and Route Handler payload on the server before business logic or a database call. A TypeScript type is erased at runtime and is not a check.
- Add a schema library only when the project chooses one. After that, infer types from the schema.

## Errors

Expected failures go through two shared modules used by every Server Action and Route Handler. Do not throw a plain `Error` for a case the UI should handle, and do not invent a local `{ error: string }` shape.

- `src/lib/errors/app-error.ts`: `AppError` and `ValidationError`, `NotFoundError`, `ConflictError`. Each has a stable `code` and a message safe to show.
- `src/lib/errors/handle-error.ts`: `handleError` maps an `AppError` to `{ ok: false, code, message }` and rethrows anything else. Success is `{ ok: true, data }`.
- Never send stack traces or internal error text to the client. Messages and logs must not include patient names, phone numbers, diagnoses, or clinical notes.

## Security

- Treat all client input as hostile. Allow-list redirects with `safeNext`.
- Only the Supabase URL and anon key are `NEXT_PUBLIC_*`. Any service-role key is server-only.
- Enforce tenant isolation in the database (RLS keyed on clinic membership), not only in app code. Never trust a client-supplied user or clinic id.
- Handle every Supabase `{ error }`.

## Vercel

- Stateless serverless: no custom server, no in-memory state between requests, no filesystem writes.
- Env vars are set per environment in Vercel. Never hardcode a domain; `requestOrigin()` in `features/auth/actions.ts` derives it from request headers.
- Run `npm run build` before shipping changes to caching, `proxy.ts`, or route structure.

## Before finishing

For any code change run both and leave them clean:

1. `npx tsc --noEmit`
2. `npm run lint`

For a UI change, also exercise the changed flow in the browser.

## Git

Default branch is `develop`. Work on `feat/*` branches and open PRs. Never commit `.env.local` or real keys.
