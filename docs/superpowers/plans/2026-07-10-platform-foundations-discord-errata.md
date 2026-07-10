# Platform Foundations and Discord Integration Plan Errata

This errata is part of [the implementation plan](2026-07-10-platform-foundations-discord.md). Apply these corrections before executing any task.

## Domain Contract Additions

Append the following declarations to the `src/lib/domain/types.ts` contract in the plan:

```ts
export type IdentityProvider = "orcid" | "google" | "discord";

export interface RegisterResearcherInput {
  countryCode: string;
  academicStatus: string;
  areaSlug: string;
  note?: string;
}

export interface CreateTopicInput {
  areaSlug: string;
  title: string;
  description: string;
}

export type DiscordOutboxEvent = {
  eventType: "role.sync" | "topic.created" | "meeting.created";
  aggregateId: string | null;
  idempotencyKey: string;
  payload: Record<string, unknown>;
};

export interface OutboxResult {
  claimed: number;
  delivered: number;
  deferred: number;
  failed: number;
}
```

## Task 2 Corrections

Add `src/lib/supabase/database.ts` to the task's Create list. After applying the migration to the development project, generate it with:

```powershell
supabase gen types typescript --linked --schema public | Set-Content src/lib/supabase/database.ts
```

Use this commit command instead:

```powershell
git add supabase/migrations/202607100001_platform_foundation.sql supabase/seed.sql schema.sql tests/migration-schema.spec.ts src/lib/supabase/database.ts
git commit -m "feat: add persistent IHRG platform schema"
```

## Task 3 Test Correction

The fake Supabase query chain must implement `maybeSingle`, matching the repository implementation:

```ts
const maybeSingle = vi.fn().mockResolvedValue({ data: { user_id: "user-1" }, error: null });
const eq = vi.fn(() => ({ maybeSingle }));
const client = { from: vi.fn(() => ({ select: vi.fn(() => ({ eq })) })) } as never;
```

## Task 6 Test Fixture Correction

Place this fixture before the topic tests:

```ts
const technologyResearcher = {
  userId: "00000000-0000-0000-0000-000000000001",
  role: "researcher" as const,
  email: "researcher@example.test",
  researcherProfileId: "00000000-0000-0000-0000-000000000011",
};
const nonCreator = {
  ...technologyResearcher,
  userId: "00000000-0000-0000-0000-000000000002",
};
const topicId = "00000000-0000-0000-0000-000000000101";
const applicantId = "00000000-0000-0000-0000-000000000003";
```

Replace `researcherIn("technology-ai")` with `technologyResearcher`.

## Task 8 Test Fixture Correction

Place this fixture before the importer test and use the test helper named `createLegacyImportTestDb`:

```ts
const registration = {
  id: "legacy-1",
  name: "Example Researcher",
  email: "researcher@example.test",
  orcid: "0000-0000-0000-0001",
  country: "AZ",
  status: "PhD Candidate",
  area: "Texnologiya və Suni Intellekt",
  type: "researcher" as const,
};

it("reports duplicate ORCIDs without creating a second researcher", async () => {
  const fakeDb = createLegacyImportTestDb();
  const result = await importRegistrations(fakeDb, [registration, registration], { dryRun: true });
  expect(result.duplicates).toBe(1);
  expect(result.createdResearchers).toBe(1);
});
```

## Task 9 and Task 10 Contract Corrections

Add this class to `src/lib/discord/rest.ts`:

```ts
export class DiscordRateLimitError extends Error {
  constructor(public readonly retryAfterSeconds: number) {
    super("Discord API rate limited the request");
  }
}
```

Task 9 test fixtures are:

```ts
const actorA = {
  userId: "00000000-0000-0000-0000-000000000001",
  role: "researcher" as const,
  email: "a@example.test",
  researcherProfileId: "00000000-0000-0000-0000-000000000011",
};
const stateForActorB = "state-created-for-user-b";
const userIdWithoutAreaMapping = "00000000-0000-0000-0000-000000000004";
const verifiedRoleId = "123456789012345678";
```

Call `linkDiscordAccount(actorA, "authorization-code", stateForActorB)` in the ownership-rejection test.

Task 10 must initialize the Discord mock and time before the outbox tests:

```ts
const discord = {
  sendChannelMessage: vi.fn().mockResolvedValue({ id: "discord-message-1" }),
};
const now = new Date("2026-07-10T10:00:00.000Z");
```

## Task 13 File List Correction

Add `tests/operations.spec.ts` to Task 13's Create list.

## Review Result

The primary plan plus this errata now defines every shared DTO referenced by later tasks, includes the generated database type artifact, and supplies the omitted test fixtures/file declaration. No product scope, delivery order, or security requirement changes.
