# Neon Postgres Architecture Amendment

This amendment overrides every Supabase-specific instruction in [the platform foundations and Discord implementation plan](2026-07-10-platform-foundations-discord.md). The task sequence, product scope, Discord model, test-first workflow, and security requirements remain unchanged.

## Approved Architecture

- Use **Neon Postgres** as the only durable relational datastore.
- Use **Drizzle ORM** and `@neondatabase/serverless` for database access.
- Use `drizzle-orm/neon-serverless` with `Pool`, `ws`, and `bufferutil` for services that require interactive transactions. Set `export const runtime = "nodejs"` on mutating Next.js route handlers that use those transactions.
- Use `drizzle-orm/neon-http` and `neon(DATABASE_URL)` only for independent, read-only queries where a transaction is not required.
- Keep NextAuth as the session/authentication layer. NextAuth sessions are not Neon database identities; all user authorization remains in server-side route guards and services.
- Do not expose a Neon connection string or a direct Neon data API to the browser. Database access is server-only, so Supabase RLS requirements are replaced with database-role least privilege plus application-level authorization.
- Use **Vercel Blob private storage** for message attachments because the plan already targets Vercel cron jobs. Store only attachment metadata and Blob pathname in Neon. A future non-Vercel deployment must replace this one adapter with an S3-compatible implementation; it must not alter message authorization.

Neon’s serverless driver supports HTTP queries and WebSocket/Pool-backed transactions, while connection pooling is recommended for serverless workloads. Neon branches are isolated copies and should be used for development and preview migration validation. [Neon serverless driver](https://neon.com/docs/serverless/serverless-driver), [Neon connection pooling](https://neon.com/docs/connect/connection-pooling), and [Neon branching workflow](https://neon.com/docs/get-started-with-neon/workflow-primer) support these choices.

## Global Constraint Replacements

Replace these global constraints in the primary plan:

| Original | Replacement |
|---|---|
| “Use Supabase Postgres for all durable application data and private Supabase Storage for attachments.” | “Use Neon Postgres for all durable application data and private Vercel Blob storage for attachments.” |
| “Use Supabase Postgres, Supabase Storage, and server-authorized route handlers.” | “Use Neon Postgres through a server-only Drizzle data layer, private Vercel Blob storage, and server-authorized route handlers.” |
| “RLS on every application table…” | “Create a dedicated runtime database role with only the schema/table privileges required by the app; keep `DATABASE_URL` server-only; enforce per-user and role authorization in `requireUser`, service methods, and repository predicates.” |

## File and Dependency Replacements

Remove these planned files:

```text
supabase/migrations/202607100001_platform_foundation.sql
supabase/seed.sql
src/lib/supabase/admin.ts
src/lib/supabase/browser.ts
src/lib/supabase/database.ts
```

Create these instead:

```text
drizzle.config.ts
drizzle/0000_platform_foundation.sql
src/db/client.ts
src/db/schema.ts
src/db/migrate.ts
src/db/seed-research-areas.ts
src/lib/storage/blob.ts
```

Install these dependencies in Task 1 instead of retaining `@supabase/supabase-js`:

```powershell
npm uninstall @supabase/supabase-js
npm install @neondatabase/serverless drizzle-orm @vercel/blob ws bufferutil zod
npm install -D drizzle-kit dotenv tsx vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @types/ws
```

Add these scripts to `package.json`:

```json
"db:generate": "drizzle-kit generate",
"db:migrate": "tsx src/db/migrate.ts",
"db:seed": "tsx src/db/seed-research-areas.ts",
"db:studio": "drizzle-kit studio"
```

Replace the Supabase environment variables with:

```dotenv
# Pooled Neon connection string for runtime serverless traffic.
DATABASE_URL=postgresql://<role>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require
# Direct Neon connection string used only by Drizzle migration tooling.
DATABASE_DIRECT_URL=postgresql://<role>:<password>@<endpoint>.<region>.aws.neon.tech/neondb?sslmode=require
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_<token>
```

Retain `NEXTAUTH_SECRET`, Google, ORCID, Discord, SMTP, and `CRON_SECRET` variables from the primary plan. Do not add a Neon secret to a `NEXT_PUBLIC_*` variable.

## Task-Specific Replacements

### Task 1: Test and Environment Baseline

`getServerEnv` requires `DATABASE_URL`, `DATABASE_DIRECT_URL`, and `BLOB_READ_WRITE_TOKEN` in production instead of any Supabase variable. Add a test that rejects a missing `DATABASE_URL`.

### Task 2: Schema and Database Security

Use Drizzle schema definitions in `src/db/schema.ts`; generate SQL with `npm run db:generate`; commit the generated `drizzle/0000_platform_foundation.sql`. Use `src/db/migrate.ts` to apply migrations with `DATABASE_DIRECT_URL`.

`src/db/schema.ts` owns the `app_users`, `auth_identities`, `researcher_profiles`, `research_areas`, `research_memberships`, `topics`, `topic_members`, `topic_applications`, `meetings`, `direct_messages`, `message_attachments`, `discord_*`, `oauth_link_states`, `legacy_imports`, and `audit_logs` definitions. Keep the primary plan’s UUIDs, constraints, enums, unique indexes, foreign keys, and outbox columns verbatim.

The generated SQL must create a non-superuser `ihrg_app` runtime role, grant it only `USAGE` on the `public` schema and the required table/sequence privileges, and revoke public access. Migration execution uses the owner role through `DATABASE_DIRECT_URL`; web runtime uses the least-privilege `ihrg_app` pooled URL. There is no browser database connection and no RLS policy based on a NextAuth cookie.

Seed the twelve research areas with `src/db/seed-research-areas.ts` using `insert(...).onConflictDoUpdate` against `researchAreas.slug`.

### Task 3: Database Client and Repositories

`src/db/client.ts` exports the two typed clients below:

```ts
import "server-only";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleTransaction } from "drizzle-orm/neon-serverless";
import { neon } from "@neondatabase/serverless";
import ws from "ws";
import * as schema from "@/db/schema";
import { env } from "@/lib/env";

neonConfig.webSocketConstructor = ws;

const http = neon(env.DATABASE_URL);
export const readDb = drizzleHttp(http, { schema });

const pool = new Pool({ connectionString: env.DATABASE_URL });
export const transactionDb = drizzleTransaction(pool, { schema });
export type AppDatabase = typeof transactionDb;
```

Repositories receive `AppDatabase` or a transaction typed from it. They use Drizzle query builders and never receive `NextRequest`, cookies, or environment variables. Replace every `SupabaseClient<Database>` reference with `AppDatabase`.

### Tasks 5-7: Transaction and Attachment Changes

Use `transactionDb.transaction(async (tx) => { ... })` for registration, research-area change, topic application approval, message attachment transfer, and outbox enqueueing. The transaction owns the primary record, audit row, and outbox event so they either all commit or all roll back.

Replace private Supabase Storage upload/download logic with `src/lib/storage/blob.ts`:

```ts
export async function createPrivateUploadUrl(input: {
  pathname: string;
  contentType: string;
  maximumSizeInBytes: number;
}): Promise<{ url: string; token: string }>;

export async function createPrivateDownloadUrl(pathname: string): Promise<string>;
```

The service authorizes the message sender/recipient before calling `createPrivateDownloadUrl`. The client never receives `BLOB_READ_WRITE_TOKEN`.

### Task 8: Legacy Import

The importer uses `transactionDb` and Drizzle transactions. The dry run operates against a transaction that is always rolled back after reporting results; `--apply` commits only with `CONFIRM_LEGACY_IMPORT=1`.

### Task 13: Neon Operations

Replace `supabase db push` with:

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

The operations guide must prescribe a Neon `development` branch for developer work and a `preview/pr-<number>-<branch>` Neon branch for each preview deployment. Apply migrations to a preview branch before production; use Neon’s point-in-time restore/branching rather than manual database snapshots for rollback rehearsal. CI does not run a production migration; an environment-protected deployment job runs `npm run db:migrate` with the appropriate branch’s direct connection string.

## Acceptance Criteria Additions

1. `rg -n "supabase" src package.json .env.local.example` has no runtime matches after migration, excluding explicit legacy documentation.
2. No `DATABASE_URL`, `DATABASE_DIRECT_URL`, or `BLOB_READ_WRITE_TOKEN` is exposed to client components or `NEXT_PUBLIC_*` variables.
3. Mutating service tests run against a dedicated Neon development/test branch and prove that the record, audit log, and outbox event commit atomically.
4. Staging deployment uses the pooled Neon runtime URL and has no more than the expected connection count during an outbox run.
5. A private Blob attachment remains inaccessible without a server-authorized signed download URL.
