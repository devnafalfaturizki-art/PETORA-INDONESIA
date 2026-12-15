import { describe, expect, it } from "vitest";
import {
  canCustomerCancelAppointment,
  canRescheduleAppointment,
  canTransitionAppointment,
} from "./state";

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

  it("allows cancellation only for future requested or confirmed appointments", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    const future = new Date("2026-12-15T13:00:00Z");

    expect(canCustomerCancelAppointment("REQUESTED", future, now)).toBe(true);
    expect(canCustomerCancelAppointment("CONFIRMED", future, now)).toBe(true);
    expect(canCustomerCancelAppointment("CHECKED_IN", future, now)).toBe(false);
    expect(canCustomerCancelAppointment("REQUESTED", now, now)).toBe(false);
  });

  it("allows rescheduling only before clinical processing", () => {
    expect(canRescheduleAppointment("REQUESTED")).toBe(true);
    expect(canRescheduleAppointment("CONFIRMED")).toBe(true);
    expect(canRescheduleAppointment("CHECKED_IN")).toBe(false);
    expect(canRescheduleAppointment("COMPLETED")).toBe(false);
  });
});
