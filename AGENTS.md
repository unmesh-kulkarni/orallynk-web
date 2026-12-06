# Oralynk

Multi-clinic dental product. A person can belong to more than one clinic, so never assume one user maps to one clinic.

This file is the only agent-instruction source for the repo. Cursor loads it in every Agent chat, including the Agents window. Claude Code loads it when the repo has no `CLAUDE.md` or `CLAUDE.local.md` (Claude Code 2.1.277+). Do not add a second copy under `CLAUDE.md` or `.cursor/rules/`.

## Scope

- Change only the files and lines the task needs.
- Leave unrelated code as it is: no drive-by reformatting, renames, or moves.
- Add an npm package only when asked. Prefer the platform and libraries already in the repo.
- Keep each module small and single-purpose.
- Import in-repo modules through the `@/` alias.

## Next.js

`reactCompiler` and `cacheComponents` are on in `next.config.ts`.

- Fetch data in Server Components. Add `'use client'` only on a leaf that needs browser APIs, event handlers, or local state.
- Leave memoization to the React Compiler. Add `useMemo`, `useCallback`, or `React.memo` only for a verified third-party library edge case.
- Add `'use cache'` only to shared, non-sensitive reference data, and always with an explicit `cacheLife` and `cacheTag`. Keep user-specific, session, and clinical data uncached.

## TypeScript

- `strict` is on. Do not use `any`, `@ts-ignore`, or `@ts-expect-error`.
- Validate every Server Action and Route Handler payload on the server before business logic or a database call. A TypeScript type is erased at runtime and is not a check.
- Add a schema library only when the project chooses one. After that, infer types from the schema instead of maintaining a second hand-written type.

## Errors

Expected failures go through two shared modules, used by every Server Action and Route Handler. Do not throw a plain `Error` for a case the UI should handle, and do not invent a local `{ error: string }` shape.

- `src/lib/errors/app-error.ts` defines `AppError` and the subclasses `ValidationError`, `NotFoundError`, and `ConflictError`. Each has a stable `code` and a message that is safe to show. Throw these for expected failures.
- `src/lib/errors/handle-error.ts` exports `handleError`. It maps an `AppError` to `{ ok: false, code, message }` and rethrows anything else. Success from these actions is `{ ok: true, data }`.
- `handleError` must not send stack traces or internal error text to the client. Error messages and logs must not include patient names, phone numbers, diagnoses, or clinical notes.

## Layout

- `src/app/` — routing files only (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`).
- `src/features/<domain>/` — that domain's UI, actions, queries, and input schemas.
- `src/components/ui/` — shared UI primitives with no domain knowledge.
- `src/db/` — database client, schema, and migrations, added with the database. Tenant isolation and auth rules are defined there and in the auth setup.
- `src/lib/` — shared helpers, including `src/lib/errors/`.

## Before finishing

For any code change, run both and leave them clean:

1. `npx tsc --noEmit`
2. `npm run lint`

For a UI change, also exercise the changed flow in the browser.
