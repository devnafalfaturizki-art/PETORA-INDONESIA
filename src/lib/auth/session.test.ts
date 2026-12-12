import { describe, expect, it } from "vitest";
import { createSessionToken, verifySessionToken } from "./session";

describe("session tokens", () => {
  it("creates and verifies a signed session", async () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.SESSION_SECRET =
      "test-session-secret-with-at-least-32-characters";

    const token = await createSessionToken("user-1", "OWNER", [
      "business.manage",
    ]);
    await expect(verifySessionToken(token)).resolves.toMatchObject({
      sub: "user-1",
      role: "OWNER",
    });
  });

  it("rejects a tampered token", async () => {
    process.env.DATABASE_URL = "postgresql://petora:test@127.0.0.1:5432/petora";
    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.SESSION_SECRET =
      "test-session-secret-with-at-least-32-characters";

    const token = await createSessionToken("user-1", "OWNER", [
      "business.manage",
    ]);
    await expect(verifySessionToken(`${token}tampered`)).rejects.toThrow();
  });
});
