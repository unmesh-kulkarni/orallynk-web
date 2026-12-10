import type { ReactNode } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  type Edge,
  type Node,
} from '@xyflow/react';
import { areas, functions, groups, relations, roleDefaults, tables } from '../data/model';

type Box = { label: string; sub: string; color: string };

const box = (id: string, x: number, y: number, label: string, sub: string, color: string): Node<Box> => ({
  id,
  position: { x, y },
  data: { label, sub, color },
  type: 'box',
});

const archNodes: Node<Box>[] = [
  box('phone', 0, 0, 'Mobile (Capacitor)', 'apps/mobile · Android / iOS shell loading orallynk.online', '#64748b'),
  box('browser', 0, 170, 'Browser', 'Desktop and phone browsers', '#64748b'),
  box(
    'web',
    340,
    80,
    'OralLynk ID + home',
    'apps/web · Next.js · Azure Static Web App\n/signin, /account, /clinic/:id, /auth/email-hook, /dental/api/files',
    '#2563eb'
  ),
  box(
    'dental',
    340,
    300,
    'dentalOS',
    'apps/dentalos · Next.js static export under /dental\nPatient chart, calendar, money, staff, inventory',
    '#dc2626'
  ),
  box(
    'platform',
    340,
    500,
    'packages/platform',
    'One Supabase client config, session key orallynk-auth, safe redirects, tracking',
    '#7c3aed'
  ),
  box(
    'auth',
    720,
    0,
    'Supabase Auth',
    'Email + password, email code, Google · TOTP second check\nauth.users → people (trigger)',
    '#16a34a'
  ),
  box(
    'db',
    720,
    190,
    'Supabase Postgres 17',
    '56 tables, all with RLS · authz_allow() permission grid\nsecurity-definer RPCs write audit_log',
    '#16a34a'
  ),
  box(
    'storage',
    720,
    400,
    'Supabase Storage',
    'Private bucket clinic-files · <org>/<branch>/<kind>/<file>\ncan_file(path) follows the owning row',
    '#16a34a'
  ),
  box('mail', 1100, 0, 'Resend → Azure Email', 'Sign-in codes and links via the Send Email hook', '#ea580c'),
  box('blob', 1100, 310, 'Azure Blob (optional)', 'orallynkfiles · signed 10-min put / 60-min get links', '#ea580c'),
  box(
    'backup',
    1100,
    190,
    'GitHub Actions',
    'CI: migrations + RLS / isolation / role-matrix tests\nNightly backup → restore drill → Azure standby PG',
    '#0891b2'
  ),
];

type Side = 'l' | 'r' | 't' | 'b';
const e = (source: string, target: string, sides: `${Side}${Side}`, label?: string, dashed?: boolean): Edge => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle: `s${sides[0]}`,
  targetHandle: `t${sides[1]}`,
  label,
  markerEnd: { type: MarkerType.ArrowClosed },
  style: dashed ? { strokeDasharray: '6 4' } : undefined,
  labelBgPadding: [4, 2],
  labelStyle: { fontSize: 11 },
});

const archEdges: Edge[] = [
  e('phone', 'browser', 'bt', 'WebView'),
  e('browser', 'web', 'rl', 'orallynk.online'),
  e('web', 'dental', 'bt', 'rewrite /dental/*'),
  e('web', 'platform', 'll'),
  e('dental', 'platform', 'bt'),
  e('web', 'auth', 'rl', 'sign-in'),
  e('auth', 'mail', 'rl', 'email hook'),
  e('web', 'db', 'rl', 'RPC + rows as the user'),
  e('dental', 'db', 'rl', 'rows, RLS on every request'),
  e('dental', 'storage', 'rl', 'X-rays, bills'),
  e('dental', 'blob', 'rl', 'signed links via /dental/api/files', true),
  e('backup', 'db', 'lr', 'pg_dump nightly', true),
  e('auth', 'db', 'bt', 'JWT → auth.uid()'),
];

function BoxNode({ data }: { data: Box }) {
  return (
    <div
      className="w-72 rounded-xl border-2 bg-white p-3 shadow-sm dark:bg-slate-900"
      style={{ borderColor: data.color }}
    >
      <div className="font-semibold" style={{ color: data.color }}>
        {data.label}
      </div>
      <div className="mt-1 whitespace-pre-line text-[11px] leading-snug text-slate-600 dark:text-slate-300">
        {data.sub}
      </div>
      <HandleSet />
    </div>
  );
}

function HandleSet() {
  const s = { opacity: 0 };
  return (
    <>
      {(['l', 'r', 't', 'b'] as const).map((side) => {
        const position = { l: Position.Left, r: Position.Right, t: Position.Top, b: Position.Bottom }[side];
        return [
          <Handle key={`s${side}`} id={`s${side}`} type="source" position={position} style={s} />,
          <Handle key={`t${side}`} id={`t${side}`} type="target" position={position} style={s} />,
        ];
      })}
    </>
  );
}

function Diagram() {
  const [nodes, , onNodesChange] = useNodesState(archNodes);
  return (
    <ReactFlow
      nodes={nodes}
      edges={archEdges}
      nodeTypes={{ box: BoxNode }}
      onNodesChange={onNodesChange}
      nodesConnectable={false}
      fitView
      proOptions={{ hideAttribution: true }}
    >
      <Background gap={24} />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}

const levels = ['none', 'view', 'draft', 'own', 'assigned', 'edit', 'full'];
const levelColor: Record<string, string> = {
  none: 'bg-slate-100 text-slate-400 dark:bg-slate-800',
  view: 'bg-sky-100 text-sky-800',
  draft: 'bg-indigo-100 text-indigo-800',
  own: 'bg-violet-100 text-violet-800',
  assigned: 'bg-fuchsia-100 text-fuchsia-800',
  edit: 'bg-emerald-100 text-emerald-800',
  full: 'bg-emerald-600 text-white',
};

export function Architecture() {
  const roles = [...new Set(roleDefaults.map((r) => r.role))];
  const level = (role: string, area: string) =>
    roleDefaults.find((r) => r.role === role && r.area === area)?.level ?? 'none';
  const fk = relations.filter((r) => r.kind === 'fk').length;
  const stats = [
    ['Tables', tables.filter((t) => !t.external).length],
    ['Columns', tables.reduce((n, t) => n + t.columns.length, 0)],
    ['Foreign keys', fk],
    ['App-enforced links', relations.length - fk],
    ['RLS policies', tables.reduce((n, t) => n + t.policies.length, 0)],
    ['Functions (RPC + triggers)', functions.length],
  ];
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl space-y-10 px-6 py-10 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
        <header>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">System design</h1>
          <p className="mt-3 max-w-3xl">
            OralLynk is a multi-clinic dental platform: one OralLynk ID signs a person into every clinic they work at,
            and dentalOS runs the clinic. There is no separate API server. Both web apps talk to Supabase directly with
            the signed-in user's token, so the database itself enforces who may read or write each row (row level
            security plus security-definer functions).
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="text-2xl font-bold text-slate-900 dark:text-white">{v}</div>
              <div className="text-xs text-slate-500">{k}</div>
            </div>
          ))}
        </div>

        <section>
          <h2 className="mb-3 text-xl font-bold text-slate-900 dark:text-white">How the pieces fit</h2>
          <div className="h-[560px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <ReactFlowProvider>
              <Diagram />
            </ReactFlowProvider>
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-2">
          <Card title="Request path">
            The browser (or the Capacitor shell) loads https://orallynk.online. apps/web serves OralLynk ID and home and
            rewrites <code>/dental/*</code> to dentalOS, so both apps share one origin and one Supabase session in
            localStorage. Every read and write goes to Supabase PostgREST or an RPC with the user's JWT; Postgres
            evaluates RLS on each request.
          </Card>
          <Card title="Authentication">
            Supabase Auth handles email + password, email codes (sent by apps/web's <code>/auth/email-hook</code>{' '}
            through Resend, then Azure Email) and Google. The <code>on_auth_user_created</code> trigger creates the{' '}
            <code>people</code> row. Account-holder steps (hand over, add an Admin, export, close) also need an
            authenticator (TOTP) code: <code>is_account_holder_of()</code> refuses until the session is aal2.
          </Card>
          <Card title="Authorization in the database">
            <code>affiliations</code> decide which clinics and branches a person reaches. Inside a clinic,{' '}
            <code>my_permissions()</code> combines <code>role_permission_defaults</code> and{' '}
            <code>affiliation_permissions</code> into a level per area, and <code>authz_allow()</code> checks it on
            every policy, including per-patient (<code>patient_assignees</code>) and per-creator (
            <code>created_by</code>) scopes. Pausing or ending an affiliation cuts access on the next request; nothing
            is cached in the token.
          </Card>
          <Card title="Files">
            X-rays, photos and bill photos live in the private Supabase Storage bucket <code>clinic-files</code> (or
            Azure Blob when enabled). Rows store <code>sb:</code>/<code>az:</code> references;{' '}
            <code>can_file(path)</code> follows the row that points at the path to decide access, and the files route
            signs short-lived links.
          </Card>
          <Card title="Operations">
            CI applies every migration to a fresh Postgres and runs the RLS, two-clinic isolation, conventions and
            480-probe role-matrix tests. A nightly workflow backs up schema <code>public</code>, restores it into an
            empty database to compare row counts, and copies it to an Azure standby.
          </Card>
          <Card title="Hosting">
            Frontends on Azure Static Web Apps (Central India). Database, Auth and default file storage on Supabase
            (Mumbai). A move of Postgres to Azure (Q-013) is planned; the migrations are plain Postgres, so it is a dump
            and restore.
          </Card>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-bold text-slate-900 dark:text-white">Domains</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {groups.map((g) => (
              <div
                key={g.id}
                className="rounded-lg border-l-4 bg-slate-50 p-3 text-sm dark:bg-slate-900"
                style={{ borderColor: g.color }}
              >
                <div className="font-semibold text-slate-900 dark:text-white">
                  {g.label} <span className="font-normal text-slate-500">· {g.tables.length}</span>
                </div>
                <p className="mt-1">{g.summary}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-xl font-bold text-slate-900 dark:text-white">Permission grid defaults</h2>
          <p className="mb-3 text-sm">
            Default level of each starting role per area (<code>role_permission_defaults</code>). Admins are{' '}
            <code>full</code> everywhere. Levels, lowest to highest: {levels.join(' → ')}.
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="p-2 text-left">Area</th>
                  {roles.map((r) => (
                    <th key={r} className="p-2 text-left font-semibold">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.area} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="p-2">
                      <div className="font-mono font-semibold">{a.area}</div>
                      <div className="text-[11px] text-slate-500">{a.label}</div>
                    </td>
                    {roles.map((r) => {
                      const l = level(r, a.area);
                      return (
                        <td key={r} className="p-1">
                          <span className={`inline-block rounded px-1.5 py-0.5 ${levelColor[l]}`}>{l}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-xl font-bold text-slate-900 dark:text-white">
            Database functions ({functions.length})
          </h2>
          <p className="mb-3 text-sm">
            The API surface beyond plain table reads.{' '}
            <span className="rounded bg-rose-100 px-1 text-rose-800">definer</span> functions run with the owner's
            rights and check permissions themselves; the rest run as the caller.
          </p>
          <div className="grid gap-1 font-mono text-[11px] sm:grid-cols-2 lg:grid-cols-3">
            {functions.map((f) => (
              <div
                key={`${f.name}(${f.args})`}
                className="truncate rounded bg-slate-50 px-2 py-1 dark:bg-slate-900"
                title={`${f.name}(${f.args}) → ${f.returns}`}
              >
                {f.security_definer && <span className="mr-1 rounded bg-rose-100 px-1 text-rose-800">definer</span>}
                <span className="font-semibold">{f.name}</span>
                <span className="text-slate-500">({f.args})</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
      <h3 className="mb-1 font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-sm">{children}</p>
    </div>
  );
}
