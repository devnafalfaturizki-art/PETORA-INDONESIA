import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  prisma: {
    systemSetting: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
  },
}));

import { MODULES, isModuleEnabled } from "./modules";

describe("modules", () => {
  it("exposes the default module registry", () => {
    expect(MODULES).toEqual(["clinic", "petshop", "grooming", "inpatient"]);
  });

  it("defaults to all modules enabled when no setting exists", async () => {
    expect(await isModuleEnabled("clinic")).toBe(true);
  });
});
