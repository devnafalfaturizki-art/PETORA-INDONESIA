import { describe, expect, it } from "vitest";
import {
  appointmentDurationMinutes,
  canStaffManageAppointment,
  intervalsOverlap,
} from "./assignment";

describe("intervalsOverlap", () => {
  it("detects overlap", () => {
    expect(
      intervalsOverlap(
        new Date("2026-01-01T10:00:00Z"),
        new Date("2026-01-01T11:00:00Z"),
        new Date("2026-01-01T10:30:00Z"),
        new Date("2026-01-01T11:30:00Z"),
      ),
    ).toBe(true);
    expect(
      intervalsOverlap(
        new Date("2026-01-01T11:00:00Z"),
        new Date("2026-01-01T12:00:00Z"),
        new Date("2026-01-01T10:00:00Z"),
        new Date("2026-01-01T11:00:00Z"),
      ),
    ).toBe(false);
  });
});

describe("appointmentDurationMinutes", () => {
  it("sums service duration times quantity", () => {
    const appointment = {
      id: "a",
      veterinarianProfileId: null,
      status: "REQUESTED",
      scheduledAt: new Date(),
      services: [
        { quantity: 2, service: { durationMinutes: 30 } },
        { quantity: 1, service: { durationMinutes: 45 } },
      ],
    };
    expect(appointmentDurationMinutes(appointment)).toBe(105);
  });
});

describe("canStaffManageAppointment", () => {
  it("allows anyone with the appointments.manage permission", () => {
    expect(
      canStaffManageAppointment(
        { role: "ADMIN", permissions: ["appointments.manage"] },
        { veterinarianProfileId: null },
      ),
    ).toBe(true);
  });

  it("restricts veterinarians to their own appointments", () => {
    expect(
      canStaffManageAppointment(
        { role: "VETERINARIAN", permissions: [] },
        { veterinarianProfileId: null },
      ),
    ).toBe(false);
    expect(
      canStaffManageAppointment(
        {
          role: "VETERINARIAN",
          permissions: [],
          veterinarianProfileId: "vet-1",
        },
        { veterinarianProfileId: "vet-1" },
      ),
    ).toBe(true);
  });
});
