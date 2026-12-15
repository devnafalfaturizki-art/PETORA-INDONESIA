import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const REMINDER_SETTINGS_KEY = "notification_reminders";

export type ReminderSettings = {
  appointmentEnabled: boolean;
  vaccinationEnabled: boolean;
  appointmentLeadHours: number;
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  appointmentEnabled: true,
  vaccinationEnabled: true,
  appointmentLeadHours: 24,
};

const reminderSettingsSchema = z.object({
  appointmentEnabled: z.boolean(),
  vaccinationEnabled: z.boolean(),
  appointmentLeadHours: z.number().int().min(1).max(168),
});

export function parseReminderSettings(value: unknown): ReminderSettings {
  const parsed = reminderSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_REMINDER_SETTINGS;
}

export async function getReminderSettings(
  tx?: Prisma.TransactionClient,
): Promise<ReminderSettings> {
  const client = tx ?? prisma;
  const setting = await client.systemSetting.findUnique({
    where: { key: REMINDER_SETTINGS_KEY },
    select: { value: true },
  });
  return parseReminderSettings(setting?.value);
}
