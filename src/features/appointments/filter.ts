import type { AppointmentStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { getLocalDateRange } from "@/lib/date";

export const appointmentStatusOptions = [
  "REQUESTED",
  "CONFIRMED",
  "CHECKED_IN",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const satisfies readonly AppointmentStatus[];

const optionalStatus = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.enum(appointmentStatusOptions).optional(),
);
const optionalDate = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(
      (date) => Boolean(getLocalDateRange("UTC", date, date)),
      "Invalid calendar date",
    )
    .optional(),
);
const optionalCuid = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().cuid().optional(),
);
const optionalQuery = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().trim().max(100).optional(),
);

const filterSchema = z.object({
  status: optionalStatus,
  date: optionalDate,
  doctorId: optionalCuid,
  q: optionalQuery,
});

export type AppointmentFilters = z.infer<typeof filterSchema>;

export function parseAppointmentFilters(
  input: Record<string, string | undefined>,
) {
  const parsed = filterSchema.safeParse(input);
  if (!parsed.success) return { filters: {}, valid: false } as const;
  return { filters: parsed.data, valid: true } as const;
}

export function buildAppointmentWhere(
  filters: AppointmentFilters,
  baseWhere: Prisma.AppointmentWhereInput,
  timeZone: string,
): Prisma.AppointmentWhereInput {
  const where: Prisma.AppointmentWhereInput = { ...baseWhere };

  if (filters.status) where.status = filters.status;
  if (filters.doctorId) {
    where.veterinarianProfileId = filters.doctorId;
  }

  if (filters.date) {
    const range = getLocalDateRange(timeZone, filters.date, filters.date);
    if (range) {
      where.scheduledAt = { gte: range.start, lt: range.end };
    }
  }

  if (filters.q) {
    where.AND = [
      {
        OR: [
          {
            pet: {
              name: { contains: filters.q, mode: "insensitive" },
            },
          },
          {
            customerProfile: {
              user: {
                name: { contains: filters.q, mode: "insensitive" },
              },
            },
          },
          {
            customerProfile: {
              user: {
                email: { contains: filters.q, mode: "insensitive" },
              },
            },
          },
        ],
      },
    ];
  }

  return where;
}
