import { describe, expect, it } from "vitest";
import { buildAppointmentWhere, parseAppointmentFilters } from "./filter";

describe("appointment filters", () => {
  it("parses empty and valid filter values", () => {
    expect(
      parseAppointmentFilters({
        status: "",
        date: "",
        doctorId: "",
        q: "",
      }),
    ).toEqual({
      filters: {
        status: undefined,
        date: undefined,
        doctorId: undefined,
        q: undefined,
      },
      valid: true,
    });

    expect(
      parseAppointmentFilters({
        status: "CONFIRMED",
        date: "2026-12-15",
        doctorId: "c123456789012345678901234",
        q: "Bella",
      }).valid,
    ).toBe(true);
  });

  it("rejects invalid filter values", () => {
    expect(parseAppointmentFilters({ status: "UNKNOWN" }).valid).toBe(false);
    expect(parseAppointmentFilters({ date: "2026-02-31" }).valid).toBe(false);
  });

  it("builds a server-side appointment query", () => {
    const where = buildAppointmentWhere(
      {
        status: "CONFIRMED",
        date: "2026-12-15",
        doctorId: "c123456789012345678901234",
        q: "Bella",
      },
      { veterinarianProfileId: "vet-own" },
      "Asia/Jakarta",
    );

    expect(where.status).toBe("CONFIRMED");
    expect(where.veterinarianProfileId).toBe("c123456789012345678901234");
    expect(where.scheduledAt).toEqual({
      gte: new Date("2026-12-14T17:00:00.000Z"),
      lt: new Date("2026-12-15T17:00:00.000Z"),
    });
    expect(where.AND).toHaveLength(1);
  });
});
