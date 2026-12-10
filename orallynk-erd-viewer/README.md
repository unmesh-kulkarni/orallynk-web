# OralLynk ERD viewer

An interactive ERD and schema guide for the OralLynk Supabase database (`vijaywnirmal/orallynk`, `supabase/migrations`).

- **ERD & tables**: React Flow diagram of all 56 `public` tables plus `auth.users`, grouped by domain. Crow's-foot ends show 1:1 / 1:N; dashed lines are links the app enforces without a foreign key (`opd_no` → `patients.id`, `doc.plan_id`, …). Search and click a table to frame it with its neighbours and open its columns, keys, indexes, checks, RLS policies and triggers.
- **Relationship guide**: every relationship in plain English, with ON DELETE / ON UPDATE behaviour and the M:N junction tables.
- **System design**: how the apps, Supabase (Auth, Postgres, Storage), email, Azure Blob and CI fit together, the permission grid defaults, and the database functions.

Vite + React 19 + TypeScript + Tailwind CSS 4 + `@xyflow/react`. Static site, no backend.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build to dist/
npm run lint
```

## Deploy to Vercel

Vercel detects Vite: build command `npm run build`, output directory `dist`.

```bash
npx vercel --prod          # or: npx vercel --prod --token "$VERCEL_TOKEN"
```

## Regenerate the schema data

`src/data/schema.json` is read from a real Postgres with every migration applied, not parsed from SQL. Descriptions, domain groups and the
app-enforced links are hand-written in `src/data/meta.ts`.

```bash
docker run -d --name pg -e POSTGRES_PASSWORD=pw -p 5432:5432 postgres:17
export PGHOST=localhost PGUSER=postgres PGPASSWORD=pw
cd path/to/orallynk
for f in supabase/tests/stub_supabase.sql supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null || break; done
psql -Atf path/to/orallynk-erd-viewer/scripts/extract.sql > /tmp/schema-full.json
python3 path/to/orallynk-erd-viewer/scripts/trim.py /tmp/schema-full.json path/to/orallynk-erd-viewer/src/data/schema.json
```
