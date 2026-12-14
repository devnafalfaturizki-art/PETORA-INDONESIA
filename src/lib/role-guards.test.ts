import { describe, expect, it } from "vitest";
import { canAssignRole, canManageRole, isSystemRole } from "./role-guards";

describe("isSystemRole", () => {
  it("identifies system roles", () => {
    expect(isSystemRole("OWNER")).toBe(true);
    expect(isSystemRole("GROOMER")).toBe(true);
    expect(isSystemRole("CUSTOM_ROLE")).toBe(false);
  });
});

describe("canManageRole", () => {
  it("only OWNER can manage system roles", () => {
    expect(canManageRole("OWNER")).toBe(true);
    expect(canManageRole("ADMIN")).toBe(false);
    expect(canManageRole(null)).toBe(false);
  });
});

describe("canAssignRole", () => {
  it("blocks assigning system roles to non-OWNER", () => {
    expect(canAssignRole("ADMIN", "OWNER")).toBe(false);
    expect(canAssignRole("OWNER", "OWNER")).toBe(true);
    expect(canAssignRole("ADMIN", "RECEPTIONIST")).toBe(false);
    expect(canAssignRole("ADMIN", "CUSTOM")).toBe(true);
  });
});
