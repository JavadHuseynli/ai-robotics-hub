# Platform Foundations and Discord Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn IHRG into a secure, persistent academic-collaboration platform whose verified members and research-group events are integrated with one primary Discord community, without recreating Discord chat in the website.

**Architecture:** Replace file-backed JSON and browser-owned identity with Supabase Postgres, private Supabase Storage, and server-authorized route handlers. Keep NextAuth as the browser session layer with Google and ORCID OAuth providers; persist the platform user and linked provider identities in application tables. Link Discord through a separate authorization-code flow, then use the bot's REST API to synchronize only IHRG-managed roles and send events through a transactional outbox worker.

**Tech Stack:** Next.js 14.2, React 18, TypeScript (strict), NextAuth v4, Supabase Postgres and Storage, `@supabase/supabase-js`, Zod, Vitest, Playwright, Discord OAuth2/REST API, Nodemailer.

## Global Constraints

- Preserve all existing locales: `az`, `en`, `it`, `es`, `pl`, `uz`, `kk`, `zh`, and `hi`; add keys to every locale before exposing new UI copy.
- Discord is the primary communication surface. Do not mirror, ingest, or display Discord chat messages in the web app.
- Use exactly one configured IHRG Discord guild. The bot must grant and remove only roles listed in `discord_role_mappings`.
- Use Discord OAuth2 authorization-code flow with `state`; request only `identify` for account linking. Do not persist Discord OAuth tokens after the callback succeeds.
- Never trust `orcid`, `email`, `userId`, role, or membership values sent by the browser. Derive the acting user from the server session.
- Use Supabase Postgres for all durable application data and private Supabase Storage for attachments. Do not create or write `data/*.json` files.
- Do not ship fallback credentials or fallback signing secrets. Fail startup in production when required environment variables are missing.
- Do not implement home-grown 2FA. Remove the plaintext profile PIN flow; OAuth provider security is the current authentication boundary.
- Validate every mutation request with Zod, return a stable `{ error: { code, message } }` shape, and write a row to `audit_logs` for privileged changes.
- Preserve existing `research_papers`, newsletter, and contact SQL only as a separately documented legacy schema; it is not part of this migration because no runtime code uses it.
- Use UTC timestamps, UUID primary keys, and snake_case database fields. Keep TypeScript domain objects camelCase at the service boundary.
- Every task is test-first, has a focused passing test command, and ends in its own commit. Do not batch unrelated tasks into one commit.

---

## Current-State Findings and Target Decisions

| Finding | Evidence | Required change |
|---|---|---|
| Durable records are read from `data/*.json`; the `data/` directory is absent and serverless filesystem writes are non-durable. | `src/app/api/register/route.ts`, `profile/route.ts`, `messages/route.ts`, `topics/*`, `meetings/route.ts` | Move all records to Postgres and all attachments to private object storage. |
| ORCID identity is a local-storage value and can be supplied in mutation bodies. | `src/app/[locale]/contact/page.tsx`, `groups/page.tsx`, all topic routes | Use a signed session and server-derived actor in every handler. |
| The profile stores and compares a plaintext PIN called 2FA. | `src/app/api/profile/route.ts`, `src/app/[locale]/profile/page.tsx` | Delete it; do not expose a false security claim. |
| Admin login has committed fallback credentials and a token whose timestamp is never checked. | `src/app/api/admin/login/route.ts`, `src/lib/adminAuth.ts` | Replace it with role-based authenticated platform users. |
| Uploads are public files and MIME type alone decides acceptance. | `src/app/api/upload/route.ts` | Use private Storage, signatures, explicit size/type limits, and signed download URLs. |
| `schema.sql` describes an unused AI-paper product and the Supabase client is not used in `src/`. | `schema.sql`, `package.json` | Add application schema migrations and client modules; archive the old schema. |
| Current group/topic/meeting and message features are meaningful MVP workflows that must not regress. | `src/app/[locale]/groups/page.tsx`, `research/page.tsx`, `messages/page.tsx` | Migrate their behaviour behind repositories and protected APIs. |
| The site already uses Google OAuth but only for supporter flows. | `src/app/api/auth/[...nextauth]/route.ts` | Keep Google for supporters; add ORCID OAuth as the researcher sign-in provider. |

## Scope and Delivery Order

1. **Foundation and safety:** test harness, environment validation, database schema, server data access, authenticated session, authorization, and JSON migration.
2. **Core collaboration:** migrate registration, profile, groups, topics, meetings, messages, and attachments while preserving product behaviour.
3. **Discord integration:** link accounts, synchronize managed roles, map research areas to Discord channels, and reliably announce changes through an outbox.
4. **Operations and quality:** admin controls, observability, rate limiting, full E2E coverage, deployment runbook, and staged launch.

The accepted Discord model deliberately excludes website chat, automatic private-channel creation, Discord DMs, and general-message ingestion. Those would create a second communication system and should be proposed later only after the core integration has adoption data.

## File Structure

### New Files

- `supabase/migrations/202607100001_platform_foundation.sql` - enums, application user identity tables, research data, Discord configuration, outbox, audit log, RLS, indexes, and helper functions.
- `supabase/seed.sql` - the twelve existing Azerbaijani research areas and their stable slugs.
- `src/lib/env.ts` - typed server/public environment validation with no development credential fallbacks.
- `src/lib/supabase/admin.ts` - singleton service-role Supabase client for server-only repository code.
- `src/lib/supabase/browser.ts` - anonymous browser client used only for signed-upload flows if needed.
- `src/lib/auth/options.ts` - NextAuth options, Google provider, ORCID provider, JWT/session callbacks, and login audit hook.
- `src/lib/auth/require-user.ts` - `requireUser`, `requireRole`, and `requireResearcher` route guards.
- `src/lib/domain/types.ts` - shared roles, actor, API error, pagination, and domain DTO types.
- `src/lib/domain/errors.ts` - typed `AppError` and route error serializer.
- `src/lib/validation/*.ts` - Zod schemas for registration, profile, topics, meetings, messages, uploads, and Discord admin configuration.
- `src/lib/repositories/*.ts` - focused repositories for users, research areas, memberships, topics, meetings, messages, attachments, Discord configuration, and audit logs.
- `src/lib/services/*.ts` - transaction-owning use cases: onboarding, membership, topic, meeting, message, attachment, and Discord synchronization.
- `src/lib/discord/oauth.ts` - state creation, Discord code exchange, identity fetch, and account link/unlink operations.
- `src/lib/discord/rest.ts` - Discord REST client with role and channel operations plus retryable error normalization.
- `src/lib/discord/outbox.ts` - event enqueueing and idempotent delivery processing.
- `src/lib/rate-limit.ts` - request-key rate-limit interface and Supabase-backed implementation.
- `src/app/api/auth/discord/link/route.ts` - authenticated redirect into Discord OAuth.
- `src/app/api/auth/discord/callback/route.ts` - authenticated, state-validated Discord account-link callback.
- `src/app/api/account/discord/route.ts` - current Discord link status and unlink endpoint.
- `src/app/api/cron/discord-outbox/route.ts` - cron-secret protected outbox worker.
- `src/app/api/admin/discord-config/route.ts` - admin-only guild, role, and channel mapping management.
- `src/app/[locale]/account/integrations/page.tsx` - account integrations screen with link/unlink status.
- `src/components/account/DiscordConnectionCard.tsx` - localized client component that performs link/unlink actions.
- `scripts/migrate-local-json.ts` - one-time, dry-run-first importer of optional legacy JSON files.
- `scripts/verify-env.ts` - CI/runtime environment validation command.
- `vitest.config.ts`, `tests/setup.ts`, `tests/helpers/*.ts` - unit/integration test setup.
- `e2e/auth.spec.ts`, `e2e/collaboration.spec.ts`, `e2e/discord.spec.ts` - browser-level critical-path coverage with mocked external providers.
- `vercel.json` - daily outbox retry schedule; use the hosting platform equivalent if Vercel is not selected.
- `docs/discord-setup.md`, `docs/operations.md`, `docs/migration-runbook.md` - operator setup and release documentation.

### Existing Files to Modify

- `package.json` - runtime/test dependencies and scripts.
- `.env.local.example` - complete safe environment-variable inventory.
- `schema.sql` - mark as legacy rather than the production schema.
- `src/app/api/auth/[...nextauth]/route.ts` - delegate to `authOptions`.
- `src/app/[locale]/layout.tsx` and `src/components/layout/AuthProvider.tsx` - expose authenticated session state only; remove local identity assumptions.
- `src/app/[locale]/contact/page.tsx` - authenticated ORCID/Google onboarding and no localStorage identity writes.
- `src/app/[locale]/groups/page.tsx`, `research/page.tsx`, `messages/page.tsx`, and `profile/page.tsx` - use protected server APIs; remove ORCID/PIN fields that impersonate users.
- `src/app/admin/*` and `src/app/api/admin/*` - convert to role-gated, session-based admin routes.
- `src/app/api/register/route.ts`, `profile/route.ts`, `stats/route.ts`, `messages/route.ts`, `meetings/route.ts`, `upload/route.ts`, `change-group/route.ts`, and `src/app/api/topics/**` - replace filesystem logic with service calls and authorization.
- `messages/*.json` - add the keys used by integrations, security errors, role states, and Discord status in every locale.

## Domain Contracts

All application routes use the following contract. Keep this type in `src/lib/domain/types.ts` and do not import database-row types into React components.

```ts
export type UserRole = "researcher" | "supporter" | "admin";

export interface Actor {
  userId: string;
  role: UserRole;
  email: string | null;
  researcherProfileId: string | null;
}

export interface ApiErrorBody {
  error: {
    code:
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "VALIDATION_ERROR"
      | "RATE_LIMITED"
      | "EXTERNAL_SERVICE_ERROR";
    message: string;
  };
}

export interface DiscordLink {
  discordUserId: string;
  username: string;
  avatarUrl: string | null;
  linkedAt: string;
}
```

Use these service signatures throughout the migration:

```ts
export async function requireUser(): Promise<Actor>;
export async function requireRole(...roles: UserRole[]): Promise<Actor>;
export async function registerResearcher(
  input: RegisterResearcherInput,
  actor: Actor,
): Promise<{ profileId: string; membershipId: string }>;
export async function createTopic(
  actor: Actor,
  input: CreateTopicInput,
): Promise<TopicDto>;
export async function linkDiscordAccount(
  actor: Actor,
  code: string,
  state: string,
): Promise<DiscordLink>;
export async function enqueueDiscordEvent(
  event: DiscordOutboxEvent,
): Promise<void>;
export async function processDiscordOutbox(now: Date): Promise<OutboxResult>;
```

## Tasks

### Task 1: Establish a reproducible test and environment baseline

**Files:**
- Modify: `package.json`
- Modify: `.env.local.example`
- Create: `vitest.config.ts`
- Create: `tests/setup.ts`
- Create: `tests/env.spec.ts`
- Create: `scripts/verify-env.ts`

**Interfaces:**
- Produces `npm run test`, `npm run test:watch`, `npm run test:e2e`, `npm run check`, and `npm run verify-env`.
- Produces `getServerEnv(): ServerEnv` for all server-only code.

- [ ] **Step 1: Add the failing environment contract test**

```ts
// tests/env.spec.ts
import { describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/env";

describe("getServerEnv", () => {
  it("rejects missing production secrets", () => {
    expect(() => getServerEnv({ NODE_ENV: "production" })).toThrow(
      "Missing required environment variable: NEXTAUTH_SECRET",
    );
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- tests/env.spec.ts`

Expected: FAIL because `@/lib/env` does not exist.

- [ ] **Step 3: Add the minimum test tooling and scripts**

Install exact dependencies:

```powershell
npm install zod
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom
```

Replace the scripts section with:

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "check": "npm run lint && npm run test && npm run build",
  "verify-env": "tsx scripts/verify-env.ts"
}
```

Create `vitest.config.ts`:

```ts
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "jsdom", setupFiles: ["./tests/setup.ts"] },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
});
```

- [ ] **Step 4: Implement strict environment parsing**

Create `src/lib/env.ts` with Zod validation. `NEXTAUTH_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, and `CRON_SECRET` are required in production. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are public browser values. The function must accept an optional environment map for tests and throw exactly `Missing required environment variable: <NAME>` for absent required values.

Add each variable with an explanatory placeholder to `.env.local.example`; do not add a credential value or a default password.

- [ ] **Step 5: Verify the baseline**

Run: `npm run test -- tests/env.spec.ts`

Expected: PASS with one test.

Run: `npm run verify-env`

Expected locally: a concise list of intentionally missing development variables; in CI/production it exits non-zero for missing required variables.

- [ ] **Step 6: Commit**

```powershell
git add package.json package-lock.json .env.local.example vitest.config.ts tests/setup.ts tests/env.spec.ts scripts/verify-env.ts src/lib/env.ts
git commit -m "test: add environment and unit-test baseline"
```

### Task 2: Define the production data model and row-level access controls

**Files:**
- Create: `supabase/migrations/202607100001_platform_foundation.sql`
- Create: `supabase/seed.sql`
- Modify: `schema.sql`
- Create: `tests/migration-schema.spec.ts`

**Interfaces:**
- Produces `public.app_users`, `auth_identities`, `researcher_profiles`, `research_areas`, `research_memberships`, `topics`, `topic_members`, `topic_applications`, `meetings`, `direct_messages`, `message_attachments`, `discord_*`, `outbox_events`, and `audit_logs`.
- Produces `public.current_app_user_id()` for RLS policies that require the authenticated user mapping.

- [ ] **Step 1: Write migration assertions before writing SQL**

```ts
// tests/migration-schema.spec.ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/migrations/202607100001_platform_foundation.sql", "utf8");

describe("platform foundation migration", () => {
  it("defines durable data and denies anonymous writes", () => {
    expect(sql).toContain("create table public.app_users");
    expect(sql).toContain("create table public.discord_outbox_events");
    expect(sql).toContain("enable row level security");
    expect(sql).not.toContain("policy \"Anyone can manage");
  });
});
```

- [ ] **Step 2: Run the schema test to verify it fails**

Run: `npm run test -- tests/migration-schema.spec.ts`

Expected: FAIL because the migration file does not exist.

- [ ] **Step 3: Create the migration with these non-negotiable structures**

Use UUIDs generated by `gen_random_uuid()`. Create:

```sql
create type public.user_role as enum ('researcher', 'supporter', 'admin');
create type public.account_status as enum ('active', 'suspended');
create type public.identity_provider as enum ('orcid', 'google', 'discord');
create type public.outbox_status as enum ('pending', 'processing', 'delivered', 'failed');

create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  role public.user_role not null,
  status public.account_status not null default 'active',
  display_name text not null check (char_length(display_name) between 1 and 120),
  primary_email text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.auth_identities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users(id) on delete cascade,
  provider public.identity_provider not null,
  provider_account_id text not null,
  provider_login text,
  linked_at timestamptz not null default now(),
  unique (provider, provider_account_id),
  unique (user_id, provider)
);

create table public.discord_outbox_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('role.sync', 'topic.created', 'meeting.created')),
  aggregate_id uuid,
  payload jsonb not null,
  idempotency_key text not null unique,
  status public.outbox_status not null default 'pending',
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  delivered_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
```

Add child tables and constraints listed in the task interface. `research_areas.slug` is unique; `research_memberships` is unique by `(researcher_profile_id, research_area_id)`; the creator is inserted into `topic_members` in the same transaction that creates a topic; messages have distinct sender and recipient user IDs; each attachment references one message and has a private storage path.

Enable RLS on every application table. The anonymous role has no mutation policy. The authenticated user can read only its own profile, memberships, messages, and attachment metadata; group/topic read visibility follows active membership. Service-role operations run only from server code.

- [ ] **Step 4: Seed stable research-area slugs**

Create `supabase/seed.sql` with `insert ... on conflict (slug) do update` for these slugs: `technology-ai`, `data-analytics`, `cybersecurity`, `education-pedagogy`, `healthcare-medicine`, `social-sciences`, `economics-management`, `engineering`, `ecology`, `humanities`, `innovation-startups`, and `digital-transformation`. Preserve the current Azerbaijani labels as the canonical stored names; UI translations supply localized labels.

- [ ] **Step 5: Mark the old schema as legacy**

Add this header to `schema.sql`:

```sql
-- LEGACY ONLY: This AI-paper schema is not used by the IHRG runtime.
-- Apply supabase/migrations/202607100001_platform_foundation.sql for new deployments.
```

Do not drop legacy tables in this release.

- [ ] **Step 6: Verify the migration**

Run: `npm run test -- tests/migration-schema.spec.ts`

Expected: PASS.

Apply the migration to an empty non-production Supabase project and confirm `supabase db lint` reports no policy or SQL errors.

- [ ] **Step 7: Commit**

```powershell
git add supabase/migrations/202607100001_platform_foundation.sql supabase/seed.sql schema.sql tests/migration-schema.spec.ts
git commit -m "feat: add persistent IHRG platform schema"
```

### Task 3: Add server-only data access, domain errors, and repository boundaries

**Files:**
- Create: `src/lib/supabase/admin.ts`
- Create: `src/lib/domain/types.ts`
- Create: `src/lib/domain/errors.ts`
- Create: `src/lib/repositories/users.ts`
- Create: `src/lib/repositories/areas.ts`
- Create: `src/lib/repositories/audit.ts`
- Create: `tests/repositories/users.spec.ts`

**Interfaces:**
- Produces `getSupabaseAdmin()`, `findUserByIdentity`, `createUserWithIdentity`, `findResearchAreaBySlug`, and `writeAuditLog`.
- Repositories accept a Supabase client parameter in tests and never read `NextRequest`, cookies, or environment variables.

- [ ] **Step 1: Write a failing repository test against a fake client**

```ts
import { describe, expect, it, vi } from "vitest";
import { findUserByIdentity } from "@/lib/repositories/users";

it("looks up a user by provider and provider account ID", async () => {
  const single = vi.fn().mockResolvedValue({ data: { user_id: "user-1" }, error: null });
  const eq = vi.fn(() => ({ single }));
  const client = { from: vi.fn(() => ({ select: vi.fn(() => ({ eq })) })) } as never;

  await expect(findUserByIdentity(client, "orcid", "0000-0000-0000-0001"))
    .resolves.toEqual({ userId: "user-1" });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- tests/repositories/users.spec.ts`

Expected: FAIL because the repository does not exist.

- [ ] **Step 3: Implement the minimal data boundary**

Use this exact repository shape:

```ts
export async function findUserByIdentity(
  db: SupabaseClient<Database>,
  provider: IdentityProvider,
  providerAccountId: string,
): Promise<{ userId: string } | null> {
  const { data, error } = await db
    .from("auth_identities")
    .select("user_id")
    .eq("provider", provider)
    .eq("provider_account_id", providerAccountId)
    .maybeSingle();
  if (error) throw new AppError("EXTERNAL_SERVICE_ERROR", "Identity lookup failed", 500, error);
  return data ? { userId: data.user_id } : null;
}
```

`src/lib/supabase/admin.ts` must contain `import "server-only"` and create one client from `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role client out of browser bundles.

`AppError` must carry `code`, `message`, `status`, and optional `cause`; the route serializer must never return a stack trace or provider error body.

- [ ] **Step 4: Verify repository behaviour and type safety**

Run: `npm run test -- tests/repositories/users.spec.ts`

Expected: PASS.

Run: `npx tsc --noEmit`

Expected: exit code 0.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/supabase/admin.ts src/lib/domain src/lib/repositories tests/repositories/users.spec.ts
git commit -m "feat: add server data-access boundaries"
```

### Task 4: Replace impersonable browser identity with authenticated platform sessions

**Files:**
- Modify: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/lib/auth/options.ts`
- Create: `src/lib/auth/orcid-provider.ts`
- Create: `src/lib/auth/require-user.ts`
- Modify: `src/components/layout/AuthProvider.tsx`
- Modify: `src/app/[locale]/layout.tsx`
- Create: `tests/auth/require-user.spec.ts`
- Create: `tests/auth/orcid-provider.spec.ts`

**Interfaces:**
- Produces `authOptions`, `OrcidProvider()`, `requireUser()`, `requireRole(...roles)`, and `requireResearcher()`.
- `session.user` contains `{ id: string; role: UserRole; email: string | null; name: string }` where `id` is `app_users.id`.

- [ ] **Step 1: Write failing authorization tests**

```ts
import { describe, expect, it, vi } from "vitest";
import { requireRole } from "@/lib/auth/require-user";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

it("rejects a supporter when a researcher role is required", async () => {
  await expect(requireRole("researcher")).rejects.toMatchObject({
    code: "FORBIDDEN",
    status: 403,
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- tests/auth/require-user.spec.ts`

Expected: FAIL because the guard does not exist.

- [ ] **Step 3: Implement unified NextAuth-backed identity**

Configure NextAuth with JWT sessions of eight hours, Google provider for supporter sign-in, and a custom ORCID OAuth authorization-code provider for researcher sign-in. The ORCID provider must request `/authenticate`, use `ORCID_BASE_URL` (production defaults to `https://orcid.org`), and map the verified ORCID response to a provider account ID.

In the `signIn` callback, call `resolveOrCreatePlatformUser`:

```ts
export async function resolveOrCreatePlatformUser(input: {
  provider: "orcid" | "google";
  providerAccountId: string;
  displayName: string;
  email: string | null;
}): Promise<{ userId: string; role: UserRole }>;
```

`orcid` creates or resolves a `researcher` user; `google` creates or resolves a `supporter` user. Do not automatically merge Google and ORCID records by email. Provide an authenticated account-link operation later for voluntary linking.

Store only `platformUserId` and `role` in the NextAuth JWT. On every protected route, `requireUser` must retrieve the current `app_users` row and reject `suspended` users; this prevents stale JWT roles from authorizing requests.

Update the route to:

```ts
import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth/options";

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
```

- [ ] **Step 4: Remove the false second-factor implementation from the session design**

Delete `twoFactor.pin` from the database contract and do not read it in server guards. The later UI migration removes its profile controls and group sign-in prompt. Add an audit event with action `auth.login` after a successful account resolution, not before it.

- [ ] **Step 5: Verify session protection**

Run: `npm run test -- tests/auth/require-user.spec.ts tests/auth/orcid-provider.spec.ts`

Expected: PASS.

Manual check: start `npm run dev`, sign in with a non-production ORCID account, then call a protected route without the session cookie. It returns `401` with `{ "error": { "code": "UNAUTHENTICATED" } }`.

- [ ] **Step 6: Commit**

```powershell
git add src/app/api/auth src/lib/auth src/components/layout/AuthProvider.tsx src/app/[locale]/layout.tsx tests/auth
git commit -m "feat: secure platform identity and sessions"
```

### Task 5: Migrate onboarding, profiles, groups, and membership changes to services

**Files:**
- Create: `src/lib/validation/onboarding.ts`
- Create: `src/lib/services/onboarding.ts`
- Create: `src/lib/services/membership.ts`
- Modify: `src/app/api/register/route.ts`
- Modify: `src/app/api/profile/route.ts`
- Modify: `src/app/api/stats/route.ts`
- Modify: `src/app/api/change-group/route.ts`
- Modify: `src/app/[locale]/contact/page.tsx`
- Modify: `src/app/[locale]/profile/page.tsx`
- Modify: `src/app/[locale]/groups/page.tsx`
- Create: `tests/services/onboarding.spec.ts`
- Create: `tests/api/membership.spec.ts`

**Interfaces:**
- Produces `registerResearcher(actor, input)`, `registerSupporter(actor, input)`, `updateProfile(actor, input)`, and `changeResearchArea(actor, areaSlug)`.
- `POST /api/register` becomes authenticated onboarding only; it does not accept `orcid` as the acting identity.

- [ ] **Step 1: Write failing onboarding validation and authorization tests**

```ts
import { describe, expect, it } from "vitest";
import { registerResearcherSchema } from "@/lib/validation/onboarding";

it("rejects a client-supplied ORCID that does not equal the signed-in researcher", () => {
  const result = registerResearcherSchema.safeParse({
    countryCode: "AZ",
    areaSlug: "technology-ai",
    orcid: "0000-0000-0000-0001",
  });
  expect(result.success).toBe(false);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/services/onboarding.spec.ts tests/api/membership.spec.ts`

Expected: FAIL because the validation and service files do not exist.

- [ ] **Step 3: Implement server-derived onboarding and profile updates**

`registerResearcherSchema` accepts only profile fields: `countryCode`, `academicStatus`, `areaSlug`, and optional `note`. ORCID, name, and email come from the ORCID identity and its verified provider profile. `registerSupporterSchema` accepts no role field; Google session determines the supporter role.

Within one database transaction, `registerResearcher` must create/update the researcher profile, upsert exactly one active research-area membership, add an `audit_logs` row, and enqueue this outbox payload:

```ts
{
  eventType: "role.sync",
  idempotencyKey: `role.sync:${actor.userId}:${membership.id}:${membership.updatedAt}`,
  payload: { userId: actor.userId, areaSlug: input.areaSlug }
}
```

`changeResearchArea` accepts no ORCID. It may change only the current researcher's membership; it must enqueue a new role-sync event. `updateProfile` accepts `bio`, `location`, `website`, and `scopusId`; validate `website` as `https?` URL and `scopusId` as `^[0-9]{10,16}$` when non-empty. Do not call this a Scopus sync because no Scopus API is integrated.

- [ ] **Step 4: Replace client identity state and PIN UI**

In the contact, groups, and profile pages:

- replace reads/writes of `localStorage.userOrcid`, `userGoogle`, and `userName` with `useSession()` and authenticated `/api/me` data;
- replace the ORCID text-field “sign in” with a `signIn("orcid")` action;
- remove the 2FA enable/change/PIN dialog and its status badges;
- show a signed-in user’s group using server data;
- retain the current accessible loading, error, and empty states.

- [ ] **Step 5: Verify migrated membership behaviour**

Run: `npm run test -- tests/services/onboarding.spec.ts tests/api/membership.spec.ts`

Expected: PASS.

Manual check: a user with a valid session changes from `technology-ai` to `data-analytics`; a fresh `GET /api/stats` reports the new group and `discord_outbox_events` contains one pending `role.sync` event.

- [ ] **Step 6: Commit**

```powershell
git add src/lib/validation/onboarding.ts src/lib/services/onboarding.ts src/lib/services/membership.ts src/app/api/register src/app/api/profile src/app/api/stats src/app/api/change-group src/app/[locale]/contact src/app/[locale]/profile src/app/[locale]/groups tests/services/onboarding.spec.ts tests/api/membership.spec.ts
git commit -m "feat: migrate researcher onboarding and membership"
```

### Task 6: Migrate topics and meetings with membership-aware authorization

**Files:**
- Create: `src/lib/validation/topics.ts`
- Create: `src/lib/services/topics.ts`
- Create: `src/lib/services/meetings.ts`
- Modify: `src/app/api/topics/route.ts`
- Modify: `src/app/api/topics/apply/route.ts`
- Modify: `src/app/api/topics/approve/route.ts`
- Modify: `src/app/api/topics/join/route.ts`
- Modify: `src/app/api/topics/leave/route.ts`
- Modify: `src/app/api/topics/meeting/route.ts`
- Modify: `src/app/api/meetings/route.ts`
- Modify: `src/app/[locale]/research/page.tsx`
- Modify: `src/app/[locale]/groups/page.tsx`
- Create: `tests/services/topics.spec.ts`
- Create: `tests/services/meetings.spec.ts`

**Interfaces:**
- Produces `createTopic`, `applyToTopic`, `reviewTopicApplication`, `leaveTopic`, `createTopicMeeting`, `deleteTopicMeeting`, and `createGroupMeeting`.
- The actor comes only from `requireResearcher()`.

- [ ] **Step 1: Write failing authorization tests**

```ts
it("does not let a researcher create a topic outside their research area", async () => {
  await expect(createTopic(researcherIn("technology-ai"), {
    areaSlug: "cybersecurity",
    title: "Secure agents",
    description: "",
  })).rejects.toMatchObject({ code: "FORBIDDEN" });
});

it("does not let a non-creator approve a topic application", async () => {
  await expect(reviewTopicApplication(nonCreator, topicId, applicantId, "approved"))
    .rejects.toMatchObject({ code: "FORBIDDEN" });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/services/topics.spec.ts tests/services/meetings.spec.ts`

Expected: FAIL because the service functions do not exist.

- [ ] **Step 3: Implement each mutation in a transaction**

Enforce these rules on the server:

- only an active researcher membership in `areaSlug` may create a topic;
- a topic creator automatically becomes the first `topic_members` row;
- a researcher may apply only once while pending and cannot apply to their own topic;
- only the topic creator can approve/reject an application;
- an approved application creates the topic-member row atomically;
- the creator cannot leave the topic; only the creator can delete it;
- only topic members can create a topic meeting; only the meeting creator can delete it;
- valid meeting `type` is exactly `discord` or `googlemeet`; `link` must be an HTTPS URL when supplied;
- topics with only their creator may still expire after seven days, implemented by a scheduled cleanup query rather than a GET side effect.

When a topic or meeting is created, write one outbox event (`topic.created` or `meeting.created`) in the same transaction. The event contains IDs and display fields needed to build the Discord announcement, not a full serialized database row.

- [ ] **Step 4: Remove client-supplied creator identifiers**

Remove `createdBy`, `createdByName`, `creatorOrcid`, and `orcid` from topic/meeting POST bodies. Update fetch calls to send only validated domain input. On `403`, show a localized “You are not permitted to perform this action” message; do not silently refresh.

- [ ] **Step 5: Verify service and API behaviour**

Run: `npm run test -- tests/services/topics.spec.ts tests/services/meetings.spec.ts`

Expected: PASS.

Manual check: changing the request body’s `areaSlug` or any removed creator ID cannot create a record in another group.

- [ ] **Step 6: Commit**

```powershell
git add src/lib/validation/topics.ts src/lib/services/topics.ts src/lib/services/meetings.ts src/app/api/topics src/app/api/meetings src/app/[locale]/research src/app/[locale]/groups tests/services/topics.spec.ts tests/services/meetings.spec.ts
git commit -m "feat: secure topic and meeting collaboration"
```

### Task 7: Migrate direct messages and attachments to private storage

**Files:**
- Create: `src/lib/validation/messages.ts`
- Create: `src/lib/services/messages.ts`
- Create: `src/lib/services/attachments.ts`
- Modify: `src/app/api/messages/route.ts`
- Modify: `src/app/api/upload/route.ts`
- Create: `src/app/api/attachments/[id]/route.ts`
- Modify: `src/app/[locale]/messages/page.tsx`
- Modify: `src/components/ui/MessageModal.tsx`
- Create: `tests/services/messages.spec.ts`
- Create: `tests/services/attachments.spec.ts`

**Interfaces:**
- Produces `sendMessage(actor, input)`, `listConversations(actor)`, `getConversation(actor, partnerUserId)`, `createAttachmentUpload(actor, input)`, and `createAttachmentDownloadUrl(actor, attachmentId)`.

- [ ] **Step 1: Write failing privacy tests**

```ts
it("does not return a message attachment to an uninvolved user", async () => {
  await expect(createAttachmentDownloadUrl(uninvolvedActor, attachmentId))
    .rejects.toMatchObject({ code: "FORBIDDEN" });
});

it("uses the session actor as the sender", async () => {
  const message = await sendMessage(senderActor, { recipientUserId, text: "Draft attached" });
  expect(message.senderUserId).toBe(senderActor.userId);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/services/messages.spec.ts tests/services/attachments.spec.ts`

Expected: FAIL because the service implementations do not exist.

- [ ] **Step 3: Implement private attachment and message ownership rules**

Create a private Supabase Storage bucket named `message-attachments`. Accept only PDF, DOCX, XLSX, PPTX, TXT, JPEG, PNG, GIF, WEBP, and ZIP files up to 10 MiB. Store at `messages/<message-id>/<attachment-id>.<extension>`. Do not use a public `uploads/` URL.

The upload flow is two-step:

1. authenticated `POST /api/upload` validates `{ fileName, contentType, size }`, creates an attachment metadata row owned by the actor, and returns a short-lived signed upload URL;
2. authenticated `POST /api/messages` attaches only attachment IDs owned by the actor, creates the message, then transfers attachment ownership to the message in one transaction.

`GET /api/attachments/:id` authorizes sender or recipient and issues a five-minute signed download URL. Escape all dynamic text in the Nodemailer HTML template. Email is a notification only; it must not contain a private attachment URL or unescaped message text.

- [ ] **Step 4: Update the client conversation APIs**

Replace every ORCID/email query selector in the messages page with server-derived current user data. Conversation endpoints accept a platform `partnerUserId`, not ORCID. Allow researcher-to-researcher messages and supporter-to-researcher messages only when the recipient profile is visible to the sender; prevent self-messaging.

- [ ] **Step 5: Verify privacy and notification behaviour**

Run: `npm run test -- tests/services/messages.spec.ts tests/services/attachments.spec.ts`

Expected: PASS.

Manual check: log in as a third account and request another conversation’s attachment ID. It returns `403` and does not issue a signed URL.

- [ ] **Step 6: Commit**

```powershell
git add src/lib/validation/messages.ts src/lib/services/messages.ts src/lib/services/attachments.ts src/app/api/messages src/app/api/upload src/app/api/attachments src/app/[locale]/messages src/components/ui/MessageModal.tsx tests/services/messages.spec.ts tests/services/attachments.spec.ts
git commit -m "feat: secure messages and private attachments"
```

### Task 8: Add a one-time, idempotent local JSON migration

**Files:**
- Create: `scripts/migrate-local-json.ts`
- Create: `tests/scripts/migrate-local-json.spec.ts`
- Create: `docs/migration-runbook.md`

**Interfaces:**
- Produces `npm run migrate:legacy -- --dry-run` and `npm run migrate:legacy -- --apply`.
- Produces a `legacy_imports` audit record for each source record and never imports the same source record twice.

- [ ] **Step 1: Write a failing importer test**

```ts
it("reports duplicate ORCIDs without creating a second researcher", async () => {
  const result = await importRegistrations(fakeDb, [registration, registration], { dryRun: true });
  expect(result.duplicates).toBe(1);
  expect(result.createdResearchers).toBe(1);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- tests/scripts/migrate-local-json.spec.ts`

Expected: FAIL because the importer does not exist.

- [ ] **Step 3: Implement a dry-run-first importer**

Read only these optional source files when they exist: `data/registrations.json`, `data/profiles.json`, `data/topics.json`, `data/meetings.json`, and `data/messages.json`. Missing files produce a report line and are not errors.

Map old registrations by normalized ORCID for researchers and normalized email for supporters. Preserve source `createdAt` as `legacy_created_at` in the import audit metadata, but use current timestamps for durable row creation. Write a deterministic source key such as `registrations:<old-id-or-normalized-email>` to `legacy_imports` with a unique constraint. In `--dry-run`, perform no writes and print created/skipped/invalid counts. In `--apply`, require `CONFIRM_LEGACY_IMPORT=1`.

- [ ] **Step 4: Document the exact operator sequence**

`docs/migration-runbook.md` must specify:

```powershell
supabase db push
$env:CONFIRM_LEGACY_IMPORT = "0"; npm run migrate:legacy -- --dry-run
# Review the generated report and database backup.
$env:CONFIRM_LEGACY_IMPORT = "1"; npm run migrate:legacy -- --apply
npm run check
```

It must also document rollback: restore the pre-import database snapshot, not delete rows manually.

- [ ] **Step 5: Verify import safety**

Run: `npm run test -- tests/scripts/migrate-local-json.spec.ts`

Expected: PASS.

Run: `npm run migrate:legacy -- --dry-run`

Expected in this repository: a successful zero-record report because `data/` is currently absent.

- [ ] **Step 6: Commit**

```powershell
git add scripts/migrate-local-json.ts tests/scripts/migrate-local-json.spec.ts docs/migration-runbook.md package.json package-lock.json
git commit -m "feat: add safe legacy data importer"
```

### Task 9: Implement Discord account linking and managed-role synchronization

**Files:**
- Create: `src/lib/discord/oauth.ts`
- Create: `src/lib/discord/rest.ts`
- Create: `src/lib/services/discord-account.ts`
- Create: `src/app/api/auth/discord/link/route.ts`
- Create: `src/app/api/auth/discord/callback/route.ts`
- Create: `src/app/api/account/discord/route.ts`
- Create: `src/app/[locale]/account/integrations/page.tsx`
- Create: `src/components/account/DiscordConnectionCard.tsx`
- Modify: `src/app/[locale]/profile/page.tsx`
- Modify: `messages/*.json`
- Create: `tests/discord/oauth.spec.ts`
- Create: `tests/services/discord-account.spec.ts`

**Interfaces:**
- Produces `createDiscordLinkUrl(actor)`, `linkDiscordAccount(actor, code, state)`, `unlinkDiscordAccount(actor)`, and `syncDiscordRoles(userId)`.
- `GET /api/account/discord` returns `{ link: DiscordLink | null, guildMembership: "member" | "not_member" | "unknown" }`.

- [ ] **Step 1: Write failing OAuth state and role-sync tests**

```ts
it("rejects a Discord callback whose state is not owned by the signed-in user", async () => {
  await expect(linkDiscordAccount(actorA, "code", stateForActorB))
    .rejects.toMatchObject({ code: "FORBIDDEN" });
});

it("never attempts to assign an unmapped Discord role", async () => {
  await expect(syncDiscordRoles(userIdWithoutAreaMapping)).resolves.toMatchObject({
    assignedRoleIds: [verifiedRoleId],
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/discord/oauth.spec.ts tests/services/discord-account.spec.ts`

Expected: FAIL because the Discord modules do not exist.

- [ ] **Step 3: Implement the OAuth account-link flow**

`GET /api/auth/discord/link` requires a signed-in user. Generate 32 random bytes, base64url encode them, hash the raw value with SHA-256, and store the hash plus `{ userId, expiresAt: now + 10 minutes }` in `oauth_link_states`. Redirect to:

```text
https://discord.com/oauth2/authorize?response_type=code&client_id=<id>&scope=identify&state=<raw-state>&redirect_uri=<encoded callback URL>
```

The callback requires the signed-in user, looks up and consumes the state atomically, exchanges the code with `application/x-www-form-urlencoded`, calls `GET /users/@me`, then upserts `auth_identities` with `provider = 'discord'`. Do not retain the returned access or refresh token. Reject a Discord user already linked to another platform account with `409 CONFLICT`.

`DELETE /api/account/discord` removes the Discord identity, records `discord.unlinked`, and enqueues `role.sync` so the bot removes all managed roles. It must not revoke a user’s unrelated Discord session.

- [ ] **Step 4: Implement least-privilege role synchronization**

Create a `DiscordRestClient` with only:

```ts
addGuildMemberRole(guildId: string, discordUserId: string, roleId: string): Promise<void>;
removeGuildMemberRole(guildId: string, discordUserId: string, roleId: string): Promise<void>;
getGuildMember(guildId: string, discordUserId: string): Promise<{ roleIds: string[] } | null>;
```

Use `Authorization: Bot <DISCORD_BOT_TOKEN>` only in server-only code. Desired roles are the configured verified role plus the role mapped to the member’s active research area. Compute `managedRoleIds` exclusively from database configuration, remove only managed roles that are no longer desired, and never alter any other community role. A Discord `404` member result must return `not_member`, not retry forever; the UI displays the configured community invite link.

- [ ] **Step 5: Add the localized member UI**

The integrations page and profile card show one of: `Not linked`, `Linked as <username>`, `Link expired; try again`, or `Join the IHRG Discord server to receive roles`. The link button uses a normal navigation to the OAuth endpoint; unlink requires a confirmation dialog. Add equivalent keys to every `messages/<locale>.json` file.

- [ ] **Step 6: Verify the flow**

Run: `npm run test -- tests/discord/oauth.spec.ts tests/services/discord-account.spec.ts`

Expected: PASS.

Manual check against a Discord test guild: link a test account, verify exactly the IHRG verified role and one mapped research-area role are assigned, change its research area, run one outbox cycle, and verify the old area role is removed without changing any unrelated role.

- [ ] **Step 7: Commit**

```powershell
git add src/lib/discord src/lib/services/discord-account.ts src/app/api/auth/discord src/app/api/account/discord src/app/[locale]/account src/components/account src/app/[locale]/profile messages tests/discord tests/services/discord-account.spec.ts
git commit -m "feat: link Discord accounts and sync managed roles"
```

### Task 10: Deliver Discord announcements through an idempotent outbox

**Files:**
- Create: `src/lib/discord/outbox.ts`
- Create: `src/lib/services/discord-config.ts`
- Create: `src/app/api/cron/discord-outbox/route.ts`
- Create: `src/app/api/admin/discord-config/route.ts`
- Modify: `src/app/admin/page.tsx`
- Create: `vercel.json`
- Create: `tests/discord/outbox.spec.ts`
- Create: `tests/api/cron-discord-outbox.spec.ts`
- Create: `docs/discord-setup.md`

**Interfaces:**
- Produces `enqueueDiscordEvent(event)`, `processDiscordOutbox(now)`, and `saveDiscordAreaMapping(actor, input)`.
- Produces an admin-configured mapping of area slug to Discord role ID and announcement channel ID.

- [ ] **Step 1: Write failing idempotency and retry tests**

```ts
it("delivers a topic announcement once even when the worker is run twice", async () => {
  await processDiscordOutbox(now);
  await processDiscordOutbox(now);
  expect(discord.sendChannelMessage).toHaveBeenCalledTimes(1);
});

it("defers a rate-limited event instead of marking it delivered", async () => {
  discord.sendChannelMessage.mockRejectedValue(new DiscordRateLimitError(30));
  const result = await processDiscordOutbox(now);
  expect(result.deferred).toBe(1);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/discord/outbox.spec.ts tests/api/cron-discord-outbox.spec.ts`

Expected: FAIL because no outbox worker exists.

- [ ] **Step 3: Implement reliable event delivery**

Claim pending events with a database transaction and `for update skip locked`. For each claimed event:

- `role.sync` calls the managed-role service;
- `topic.created` posts a compact embed to the channel mapped to its research area with topic title, description, creator display name, and canonical website URL;
- `meeting.created` posts a compact embed with title, UTC datetime rendered by Discord timestamp syntax, meeting type, and safe HTTPS link.

On success, set `status = 'delivered'` and `delivered_at`. On a Discord 429, increment attempts, set `available_at` from the `retry_after` value, and return status to `pending`. On other retryable 5xx/network errors, use exponential delay of `min(2 ** attempts * 60, 86400)` seconds. After five failures, set `failed` and create an admin-visible audit/error entry. Never retry Discord 400/403 configuration errors; fail them immediately.

Protect `POST /api/cron/discord-outbox` with `Authorization: Bearer <CRON_SECRET>` using constant-time comparison. It returns only aggregate counts: `{ claimed, delivered, deferred, failed }`.

- [ ] **Step 4: Add an admin-only Discord configuration screen**

Remove the current username/password admin login flow. Admin access is `app_users.role = 'admin'` and `requireRole('admin')` on both page and route.

The configuration form validates Discord IDs as `^\\d{17,20}$` and stores: guild ID, community invite URL, verified role ID, and for each seeded area, a managed role ID plus an announcement channel ID. Add a “test announcement” action that queues an event to a selected mapped channel; it does not send directly from the browser.

- [ ] **Step 5: Schedule and document the worker**

Create this `vercel.json`:

```json
{
  "crons": [
    { "path": "/api/cron/discord-outbox", "schedule": "*/5 * * * *" }
  ]
}
```

`docs/discord-setup.md` must cover creating the application, registering the exact callback URL, installing the bot in the one IHRG guild, assigning the bot role above only IHRG-managed roles, setting required environment variables, configuring mappings, and validating an announcement in a test channel. Do not request Administrator permission for the bot.

- [ ] **Step 6: Verify delivery safety**

Run: `npm run test -- tests/discord/outbox.spec.ts tests/api/cron-discord-outbox.spec.ts`

Expected: PASS.

Manual check: invoke the cron endpoint without a bearer token (401), with a bad token (401), then with the correct secret in a test environment (200 and one announced event).

- [ ] **Step 7: Commit**

```powershell
git add src/lib/discord/outbox.ts src/lib/services/discord-config.ts src/app/api/cron/discord-outbox src/app/api/admin/discord-config src/app/admin vercel.json tests/discord/outbox.spec.ts tests/api/cron-discord-outbox.spec.ts docs/discord-setup.md
git commit -m "feat: announce platform activity to Discord"
```

### Task 11: Harden all route handlers, inputs, and admin operations

**Files:**
- Create: `src/lib/http/route.ts`
- Create: `src/lib/rate-limit.ts`
- Create: `src/lib/validation/admin.ts`
- Modify: every file under `src/app/api/**/route.ts`
- Delete: `src/lib/adminAuth.ts`
- Delete: `src/app/api/admin/login/route.ts`
- Delete: `src/app/api/admin/logout/route.ts`
- Modify: `src/app/admin/login/page.tsx`
- Create: `tests/api/authorization-contract.spec.ts`
- Create: `tests/api/rate-limit.spec.ts`

**Interfaces:**
- Produces `withRoute(handler)`, `parseJson(request, schema)`, `apiError(error)`, and `enforceRateLimit({ key, limit, windowSeconds })`.

- [ ] **Step 1: Write failing cross-route contract tests**

```ts
it.each([
  ["POST", "/api/topics"],
  ["POST", "/api/messages"],
  ["POST", "/api/change-group"],
])("returns the standard unauthenticated error for %s %s", async (method, path) => {
  const response = await requestWithoutSession(method, path);
  expect(response.status).toBe(401);
  await expect(response.json()).resolves.toEqual({
    error: { code: "UNAUTHENTICATED", message: "Authentication is required" },
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/api/authorization-contract.spec.ts tests/api/rate-limit.spec.ts`

Expected: FAIL because routes have inconsistent responses and bypass guards.

- [ ] **Step 3: Apply the shared route wrapper**

Every mutating route must call a service whose first parameter is `Actor`; no request body can contain an actor identifier. Use `withRoute` to:

1. parse a Zod schema;
2. apply IP plus user-based limits where applicable;
3. serialize `AppError` into the shared API error shape;
4. log unexpected errors server-side with a request ID;
5. set `Cache-Control: no-store` for identity and mutation responses.

Apply limits: auth start/callback 10 per IP per 10 minutes; registration 5 per IP per hour; message creation 30 per user per hour; upload intent 20 per user per hour; admin/cron endpoints require credentials before checking body details. Return `429` with code `RATE_LIMITED` and a `Retry-After` header.

- [ ] **Step 4: Retire unsafe admin and profile controls**

Delete default admin credentials, custom HMAC cookie logic, the public admin login route, and the profile PIN storage/UI. The `/admin/login` page redirects signed-in admins to `/admin` and everyone else to localized sign-in; it cannot authenticate a password directly.

- [ ] **Step 5: Verify the security contract**

Run: `npm run test -- tests/api/authorization-contract.spec.ts tests/api/rate-limit.spec.ts`

Expected: PASS.

Run: `rg -n "fallback-secret|ihrg-admin-2025|ADMIN_PASSWORD|localStorage\\.(getItem|setItem)\\(\"user(Orcid|Google|Name)" src`

Expected: no matches.

- [ ] **Step 6: Commit**

```powershell
git add src/lib/http src/lib/rate-limit.ts src/lib/validation/admin.ts src/app/api src/app/admin tests/api
git rm src/lib/adminAuth.ts src/app/api/admin/login/route.ts src/app/api/admin/logout/route.ts
git commit -m "fix: enforce route authorization and remove unsafe admin auth"
```

### Task 12: Add localized UI, accessibility, and browser-level critical-path tests

**Files:**
- Modify: `messages/az.json`, `messages/en.json`, `messages/it.json`, `messages/es.json`, `messages/pl.json`, `messages/uz.json`, `messages/kk.json`, `messages/zh.json`, `messages/hi.json`
- Modify: `src/components/layout/Navbar.tsx`
- Modify: `src/components/layout/Footer.tsx`
- Modify: migrated page components from Tasks 5-10
- Create: `playwright.config.ts`
- Create: `e2e/auth.spec.ts`
- Create: `e2e/collaboration.spec.ts`
- Create: `e2e/discord.spec.ts`
- Create: `tests/i18n-keys.spec.ts`

**Interfaces:**
- Produces localized strings for all new labels/errors and an accessible Discord connection control.
- Produces an automated protected-flow regression suite.

- [ ] **Step 1: Write failing locale-completeness and E2E tests**

```ts
it("keeps the integrations namespace identical in every locale", () => {
  const englishKeys = flatten(loadMessages("en").integrations).sort();
  for (const locale of ["az", "it", "es", "pl", "uz", "kk", "zh", "hi"]) {
    expect(flatten(loadMessages(locale).integrations).sort()).toEqual(englishKeys);
  }
});
```

```ts
// e2e/discord.spec.ts
import { expect, test } from "@playwright/test";

test("a signed-in researcher can start Discord linking", async ({ page }) => {
  await page.goto("/en/account/integrations");
  await page.getByRole("link", { name: "Link Discord account" }).click();
  await expect(page).toHaveURL(/discord\.com\/oauth2\/authorize/);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -- tests/i18n-keys.spec.ts`

Expected: FAIL because the integrations namespace is absent.

Run: `npm run test:e2e -- e2e/discord.spec.ts`

Expected: FAIL until test authentication and the integrations route exist.

- [ ] **Step 3: Add complete locale and accessibility coverage**

Add these `integrations` keys, translated for each locale: `title`, `discordTitle`, `discordDescription`, `link`, `unlink`, `linkedAs`, `notLinked`, `notInGuild`, `joinCommunity`, `linkFailed`, `unlinkConfirmTitle`, `unlinkConfirmDescription`, and `roleSyncPending`.

Use native buttons for actions, links for OAuth redirects, visible focus styles, `aria-live="polite"` for async status changes, and a confirmation dialog with focus trapping for unlink. Ensure no control relies on colour alone and the keyboard Escape action closes dialogs.

- [ ] **Step 4: Build deterministic E2E fixtures**

In Playwright, intercept ORCID, Google, Discord, SMTP, Supabase Storage, and Discord REST calls. Cover:

1. unauthenticated mutation rejection;
2. researcher onboarding and group assignment;
3. topic creation and creator-only approval;
4. private attachment download denial for a third party;
5. Discord link state rejection, successful link, and role-sync event;
6. outbox retry after a mocked 429;
7. admin denial for a non-admin session.

- [ ] **Step 5: Verify quality gates**

Run: `npm run test`

Expected: all unit/integration tests pass.

Run: `npm run test:e2e`

Expected: all critical-path browser tests pass.

Run: `npm run check`

Expected: lint, tests, and production build pass.

- [ ] **Step 6: Commit**

```powershell
git add messages src/components/layout src/app playwright.config.ts e2e tests/i18n-keys.spec.ts
git commit -m "test: cover localized platform and Discord workflows"
```

### Task 13: Prepare deployment, monitoring, and staged community rollout

**Files:**
- Create: `docs/operations.md`
- Modify: `.env.local.example`
- Modify: `README.md` (create it if absent)
- Modify: `vercel.json`
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Produces a reproducible production deployment process, a five-minute Discord outbox job, and CI that blocks failing type, test, and build checks.

- [ ] **Step 1: Write a failing deployment configuration test**

```ts
it("does not allow public attachment storage or an unprotected cron job", () => {
  const operations = readFileSync("docs/operations.md", "utf8");
  expect(operations).toContain("message-attachments: private");
  expect(operations).toContain("CRON_SECRET");
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- tests/operations.spec.ts`

Expected: FAIL because the operations guide does not exist.

- [ ] **Step 3: Create the release controls**

`docs/operations.md` must include:

- Supabase migration and private Storage bucket creation;
- production secrets, their owner, and rotation procedure;
- Discord bot least-privilege role hierarchy and OAuth callback URL;
- cron failure inspection and replaying failed outbox rows after correcting configuration;
- daily database backup, attachment retention, and GDPR-style account deletion procedure;
- on-call response for Discord API outage; platform writes continue and outbox retries later;
- a staged rollout: internal admins, 10 invited researchers, one research-area pilot, then all areas;
- success metrics: linked Discord account rate, role-sync success rate, announcement delivery within five minutes, failed-event count, and unauthorized-route rejection rate.

Create CI that runs these commands on pull requests:

```yaml
- run: npm ci
- run: npm run lint
- run: npm run test
- run: npm run build
```

Use an environment-protected deployment job for `supabase db push`; never apply migrations from an unreviewed pull request.

- [ ] **Step 4: Perform a release rehearsal in non-production**

1. Create a fresh Supabase project and Discord test guild.
2. Set non-production secrets in the host.
3. Apply the migration and seed.
4. Import a copied/sanitized legacy dataset using dry-run then apply mode.
5. Complete researcher sign-in, Discord link, role sync, topic announcement, meeting announcement, attachment authorization, and admin mapping tests.
6. Force a Discord 429 and a 500; verify retry/dead-letter behaviour.
7. Restore a database backup into a separate project and verify row counts and attachment references.

- [ ] **Step 5: Verify the final release gate**

Run: `npm run check`

Expected: exit code 0.

Run: `npm run test:e2e`

Expected: exit code 0 against the staging deployment.

Confirm the operator checklist in `docs/operations.md` is complete and all production secrets are present without fallback values.

- [ ] **Step 6: Commit**

```powershell
git add docs/operations.md README.md .env.local.example vercel.json .github/workflows/ci.yml tests/operations.spec.ts
git commit -m "docs: add production rollout and Discord operations guide"
```

## Deferred Improvements After the Foundation Release

These are intentionally excluded from the first implementation cycle. They should be separately designed and planned only after the staged rollout succeeds.

1. **Research delivery workflow:** project milestones, shared document links, contribution tracking, and publication submission checklist. Start with external links to existing tools rather than building document collaboration.
2. **Discord bot commands:** `/ihrg profile`, `/ihrg topic`, and `/ihrg help`, using signed deep links back to the site. Add only after account linking and role sync are stable.
3. **Community moderation:** reporting, admin review queue, member suspension, and Discord role removal audit trail.
4. **Actual external integrations:** Scopus/ORCID publication refresh only after API terms, privacy basis, and rate limits are agreed. Until then keep Scopus as a profile identifier/link.
5. **Research discovery:** search, filters, recommended collaborators, and notifications based on the durable database.
6. **Newsletter/contact/paper catalogue:** decide whether the legacy `schema.sql` product is still desired; then build it as a separate bounded project rather than reviving unused tables.

## Plan Self-Review

### Spec Coverage

- Persistence and missing `data/` directory: Tasks 2, 3, and 8.
- Authentication, role authorization, and plaintext PIN/admin defects: Tasks 4, 5, and 11.
- Researcher registration, groups, topics, meetings, profiles, messages, and uploads: Tasks 5, 6, and 7.
- Discord-primary account linking, role management, and announcements: Tasks 9 and 10.
- Localization, accessibility, tests, CI, operations, migration, and staged launch: Tasks 1, 12, and 13.
- Future product ideas are explicitly deferred so they do not dilute the security/migration release.

### Placeholder Scan

No task uses an unspecified implementation, generic validation instruction, or an undefined cross-task interface. Every task identifies concrete files, service contracts, test commands, expected outcomes, and commit content.

### Type Consistency

All protected service methods receive `Actor`; Discord account data uses `DiscordLink`; durable delivery uses `DiscordOutboxEvent` and `processDiscordOutbox`; route error responses use `ApiErrorBody`. Browser components never receive a trusted actor ID from local storage.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-10-platform-foundations-discord.md`. Two execution options:

1. **Subagent-Driven (recommended)** - Dispatch a fresh subagent per task, review between tasks, and iterate quickly.
2. **Inline Execution** - Execute tasks in this session using `executing-plans`, batching work with review checkpoints.

Which approach?
