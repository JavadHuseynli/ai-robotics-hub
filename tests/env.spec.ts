import { describe, expect, it } from "vitest";

import { getServerEnv } from "@/lib/env";

describe("getServerEnv", () => {
  it("rejects a missing production NextAuth secret", () => {
    expect(() => getServerEnv({ NODE_ENV: "production" })).toThrow(
      "Missing required environment variable: NEXTAUTH_SECRET",
    );
  });

  it("rejects a missing production Neon runtime URL", () => {
    expect(() =>
      getServerEnv({
        NODE_ENV: "production",
        NEXTAUTH_SECRET: "test-nextauth-secret",
      }),
    ).toThrow("Missing required environment variable: DATABASE_URL");
  });

  it("allows absent optional development settings", () => {
    expect(getServerEnv({ NODE_ENV: "development" })).toMatchObject({
      NODE_ENV: "development",
    });
  });
});
