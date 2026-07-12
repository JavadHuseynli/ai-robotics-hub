import { z } from "zod";

type EnvironmentMap = Record<string, string | undefined>;

const productionRequiredVariables = [
  "NEXTAUTH_SECRET",
  "NEXTAUTH_URL",
  "DATABASE_URL",
  "DATABASE_DIRECT_URL",
  "BLOB_READ_WRITE_TOKEN",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "ORCID_CLIENT_ID",
  "ORCID_CLIENT_SECRET",
  "DISCORD_CLIENT_ID",
  "DISCORD_CLIENT_SECRET",
  "DISCORD_BOT_TOKEN",
  "DISCORD_GUILD_ID",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "CRON_SECRET",
] as const;

const optionalString = z.string().trim().min(1).optional();

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXTAUTH_URL: z.url().optional(),
  NEXTAUTH_SECRET: optionalString,
  NEXT_PUBLIC_BASE_URL: z.url().optional(),
  GOOGLE_CLIENT_ID: optionalString,
  GOOGLE_CLIENT_SECRET: optionalString,
  ORCID_CLIENT_ID: optionalString,
  ORCID_CLIENT_SECRET: optionalString,
  ORCID_BASE_URL: z.url().optional(),
  DATABASE_URL: z.url().optional(),
  DATABASE_DIRECT_URL: z.url().optional(),
  BLOB_READ_WRITE_TOKEN: optionalString,
  DISCORD_CLIENT_ID: optionalString,
  DISCORD_CLIENT_SECRET: optionalString,
  DISCORD_BOT_TOKEN: optionalString,
  DISCORD_GUILD_ID: z.string().regex(/^\d{17,20}$/).optional(),
  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  SMTP_FROM: optionalString,
  CRON_SECRET: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function isMissing(value: string | undefined): boolean {
  return value === undefined || value.trim().length === 0;
}

export function getServerEnv(input: EnvironmentMap = process.env): ServerEnv {
  const nodeEnv = input.NODE_ENV ?? "development";

  if (nodeEnv === "production") {
    for (const name of productionRequiredVariables) {
      if (isMissing(input[name])) {
        throw new Error(`Missing required environment variable: ${name}`);
      }
    }
  }

  return serverEnvSchema.parse(input);
}

export const env = getServerEnv();
