import { describe, expect, it } from "vitest";
import { canTransitionAppointment } from "./state";

describe("canTransitionAppointment", () => {
  it("allows the clinical workflow", () => {
    expect(canTransitionAppointment("REQUESTED", "CONFIRMED")).toBe(true);
    expect(canTransitionAppointment("CONFIRMED", "CHECKED_IN")).toBe(true);
    expect(canTransitionAppointment("CHECKED_IN", "IN_PROGRESS")).toBe(true);
    expect(canTransitionAppointment("IN_PROGRESS", "COMPLETED")).toBe(true);
  });

  it("rejects backward and terminal transitions", () => {
    expect(canTransitionAppointment("CONFIRMED", "REQUESTED")).toBe(false);
    expect(canTransitionAppointment("COMPLETED", "CANCELLED")).toBe(false);
  });
});
