import { describe, expect, it } from "vitest";
import { getEnv } from "./env";

describe("getEnv", () => {
  it("accepts valid runtime settings", () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.SESSION_SECRET =
      "test-session-secret-with-at-least-32-characters";
    expect(getEnv()).toEqual({
      DATABASE_URL: "postgresql://petora:test@127.0.0.1:5432/petora",
      APP_ORIGIN: "http://localhost:3000",
      SESSION_SECRET: "test-session-secret-with-at-least-32-characters",
      CRON_SECRET: undefined,
      NODE_ENV: "test",
    });
  });

  it("rejects an invalid origin", () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "not-a-url";

    expect(() => getEnv()).toThrow();
  });

  it("accepts a valid cron secret", () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.SESSION_SECRET =
      "test-session-secret-with-at-least-32-characters";
    process.env.CRON_SECRET = "test-cron-secret-with-at-least-32-characters";

    expect(getEnv().CRON_SECRET).toBe(
      "test-cron-secret-with-at-least-32-characters",
    );
  });

  it("treats an empty cron secret as unavailable", () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.SESSION_SECRET =
      "test-session-secret-with-at-least-32-characters";
    process.env.CRON_SECRET = "";

    expect(getEnv().CRON_SECRET).toBeUndefined();
  });
});
