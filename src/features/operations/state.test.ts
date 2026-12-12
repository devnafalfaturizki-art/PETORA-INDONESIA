import { describe, expect, it } from "vitest";
import { canTransitionGrooming, canTransitionInpatient } from "./state";

describe("operations status transitions", () => {
  it("allows valid grooming workflow", () => {
    expect(canTransitionGrooming("REQUESTED", "CHECKED_IN")).toBe(true);
    expect(canTransitionGrooming("CHECKED_IN", "IN_PROGRESS")).toBe(true);
    expect(canTransitionGrooming("IN_PROGRESS", "COMPLETED")).toBe(true);
  });

  it("rejects invalid grooming workflow", () => {
    expect(canTransitionGrooming("COMPLETED", "IN_PROGRESS")).toBe(false);
    expect(canTransitionGrooming("REQUESTED", "COMPLETED")).toBe(false);
  });

  it("allows valid inpatient workflow", () => {
    expect(canTransitionInpatient("ADMITTED", "MONITORING")).toBe(true);
    expect(canTransitionInpatient("MONITORING", "DISCHARGED")).toBe(true);
  });

  it("rejects terminal inpatient transitions", () => {
    expect(canTransitionInpatient("DISCHARGED", "MONITORING")).toBe(false);
  });
});
