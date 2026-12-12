import { describe, expect, it } from "vitest";
import { canAccessPortal, getHomeForRole } from "./permissions";

describe("canAccessPortal", () => {
  it("allows only owner/admin to admin portal", () => {
    expect(canAccessPortal(["business.manage"], "admin")).toBe(true);
    expect(canAccessPortal(["users.manage"], "admin")).toBe(true);
    expect(canAccessPortal(["clinical.manage"], "admin")).toBe(false);
  });

  it("allows clinical staff to staff portal", () => {
    expect(canAccessPortal(["clinical.manage"], "staff")).toBe(true);
    expect(canAccessPortal(["grooming.manage"], "staff")).toBe(true);
    expect(canAccessPortal(["customer.portal"], "staff")).toBe(false);
  });

  it("routes roles to their portal", () => {
    expect(getHomeForRole("OWNER")).toBe("/admin");
    expect(getHomeForRole("VETERINARIAN")).toBe("/staff");
    expect(getHomeForRole("CUSTOMER")).toBe("/customer");
  });
});
