import { describe, expect, it, vi } from "vitest";

const findUnique = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    systemSetting: {
      findUnique: (...args: unknown[]) => findUnique(...args),
    },
  },
}));

import {
  MODULES,
  getEnabledModules,
  isModuleEnabled,
  requireModule,
} from "./modules";

describe("modules", () => {
  it("exposes the default module registry", () => {
    expect(MODULES).toEqual(["clinic", "petshop", "grooming", "inpatient"]);
  });

  it("defaults to all modules enabled when no setting exists", async () => {
    findUnique.mockResolvedValueOnce(null);
    expect(await isModuleEnabled("clinic")).toBe(true);
  });

  it("returns a single module set for portal gating", async () => {
    findUnique.mockResolvedValueOnce({
      key: "enabled_modules",
      value: ["clinic", "unknown"],
    });
    expect([...(await getEnabledModules())]).toEqual(["clinic"]);
  });

  it("rejects a disabled module", async () => {
    findUnique.mockResolvedValueOnce({
      key: "enabled_modules",
      value: ["petshop"],
    });
    await expect(requireModule("clinic")).rejects.toThrow("MODULE_DISABLED");
  });

  it("rejects malformed module settings", async () => {
    findUnique.mockResolvedValueOnce({
      key: "enabled_modules",
      value: "clinic",
    });
    expect(await isModuleEnabled("clinic")).toBe(false);
  });
});
