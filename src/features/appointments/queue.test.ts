import { describe, expect, it } from "vitest";
import { summarizeAppointmentQueue } from "./queue";

describe("summarizeAppointmentQueue", () => {
  it("groups requested and confirmed appointments as waiting", () => {
    expect(
      summarizeAppointmentQueue([
        { status: "REQUESTED", _count: { _all: 3 } },
        { status: "CONFIRMED", _count: { _all: 2 } },
        { status: "CHECKED_IN", _count: { _all: 4 } },
        { status: "IN_PROGRESS", _count: { _all: 1 } },
        { status: "COMPLETED", _count: { _all: 6 } },
      ]),
    ).toEqual({
      waiting: 5,
      checkedIn: 4,
      inProgress: 1,
      completed: 6,
    });
  });

  it("uses zero for status without appointments", () => {
    expect(summarizeAppointmentQueue([])).toEqual({
      waiting: 0,
      checkedIn: 0,
      inProgress: 0,
      completed: 0,
    });
  });
});
