import { describe, expect, it } from "vitest";
import { DEFAULT_REMINDER_SETTINGS, parseReminderSettings } from "./settings";

describe("reminder settings", () => {
  it("uses safe defaults for missing or malformed settings", () => {
    expect(parseReminderSettings(undefined)).toEqual(DEFAULT_REMINDER_SETTINGS);
    expect(parseReminderSettings({ appointmentLeadHours: 0 })).toEqual(
      DEFAULT_REMINDER_SETTINGS,
    );
  });

  it("accepts valid configurable reminder settings", () => {
    expect(
      parseReminderSettings({
        appointmentEnabled: false,
        vaccinationEnabled: true,
        appointmentLeadHours: 48,
      }),
    ).toEqual({
      appointmentEnabled: false,
      vaccinationEnabled: true,
      appointmentLeadHours: 48,
    });
  });
});
