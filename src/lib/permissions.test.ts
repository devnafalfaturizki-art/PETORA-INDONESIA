import { describe, expect, it } from "vitest";
import { canAccessPortal, getHomeForRole } from "./permissions";

describe("canAccessPortal", () => {
  it("allows only owner/admin to admin portal", () => {
    expect(canAccessPortal("OWNER", "admin")).toBe(true);
    expect(canAccessPortal("ADMIN", "admin")).toBe(true);
    expect(canAccessPortal("VETERINARIAN", "admin")).toBe(false);
  });

  it("allows clinical staff to staff portal", () => {
    expect(canAccessPortal("VETERINARIAN", "staff")).toBe(true);
    expect(canAccessPortal("GROOMER", "staff")).toBe(true);
    expect(canAccessPortal("CUSTOMER", "staff")).toBe(false);
  });

  it("routes roles to their portal", () => {
    expect(getHomeForRole("OWNER")).toBe("/admin");
    expect(getHomeForRole("VETERINARIAN")).toBe("/staff");
    expect(getHomeForRole("CUSTOMER")).toBe("/customer");
  });
});
