import { getServerEnv } from "../src/lib/env";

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

function isMissing(value: string | undefined): boolean {
  return value === undefined || value.trim().length === 0;
}

try {
  getServerEnv();

  const missing = productionRequiredVariables.filter((name) =>
    isMissing(process.env[name]),
  );

  if (missing.length > 0) {
    console.log(`Development environment is missing: ${missing.join(", ")}`);
  } else {
    console.log("Environment configuration is valid.");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Invalid environment configuration.");
  process.exitCode = 1;
}
