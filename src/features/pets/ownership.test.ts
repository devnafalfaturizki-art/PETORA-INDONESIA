import { describe, expect, it } from "vitest";
import { assertPetOwnership, PetOwnershipError } from "./ownership";

describe("assertPetOwnership", () => {
  it("allows the owning customer profile", () => {
    expect(() => assertPetOwnership("profile-a", "profile-a")).not.toThrow();
  });

  it("rejects another customer profile", () => {
    expect(() => assertPetOwnership("profile-b", "profile-a")).toThrow(
      PetOwnershipError,
    );
  });
});
