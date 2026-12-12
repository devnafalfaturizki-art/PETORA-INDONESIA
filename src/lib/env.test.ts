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
      NODE_ENV: "test",
    });
  });

  it("rejects an invalid origin", () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "not-a-url";

    expect(() => getEnv()).toThrow();
  });
});
