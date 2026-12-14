import { Prisma, type SaleStatus } from "@prisma/client";
import { prisma } from "../../lib/db";
import { getLocalDayRange } from "../../lib/date";

export type ReportRange = {
  from: Date;
  to: Date;
};

export type SalesSummary = {
  revenue: Prisma.Decimal;
  refunds: Prisma.Decimal;
  netRevenue: Prisma.Decimal;
  saleCount: number;
};

export function summarizeSales(
  sales: Array<{
    status: SaleStatus;
    total: Prisma.Decimal;
  }>,
): SalesSummary {
  let revenue = new Prisma.Decimal(0);
  let refunds = new Prisma.Decimal(0);
  let saleCount = 0;

  for (const sale of sales) {
    if (sale.status === "COMPLETED") {
      revenue = revenue.plus(sale.total);
      saleCount += 1;
    } else if (sale.status === "REFUNDED") {
      refunds = refunds.plus(sale.total);
    }
  }

  return {
    revenue,
    refunds,
    netRevenue: revenue.minus(refunds),
    saleCount,
  };
}

export async function getDashboardSummary() {
  const [
    customerCount,
    petCount,
    appointmentCount,
    medicalRecordCount,
    businessProfile,
  ] = await Promise.all([
    prisma.customerProfile.count(),
    prisma.pet.count({ where: { active: true } }),
    prisma.appointment.count({
      where: {
        status: {
          in: ["REQUESTED", "CONFIRMED", "CHECKED_IN", "IN_PROGRESS"],
        },
      },
    }),
    prisma.medicalRecord.count(),
    prisma.businessProfile.findFirst({
      select: { timezone: true },
    }),
  ]);

  const today = getLocalDayRange(businessProfile?.timezone ?? "Asia/Jakarta");

  const [todayAppointments, sales, products, expenses] = await Promise.all([
    prisma.appointment.count({
      where: { scheduledAt: { gte: today.start, lt: today.end } },
    }),
    prisma.sale.findMany({
      where: {
        status: { in: ["COMPLETED", "REFUNDED"] },
        payments: { some: { status: "VERIFIED" } },
      },
      select: { status: true, total: true },
    }),
    prisma.product.findMany({
      where: { active: true },
      select: { stockQuantity: true, minimumStock: true },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
    }),
  ]);

  const salesSummary = summarizeSales(sales);
  const lowStockCount = products.filter(
    (product) => product.stockQuantity <= product.minimumStock,
  ).length;

  return {
    customerCount,
    petCount,
    openAppointmentCount: appointmentCount,
    todayAppointmentCount: todayAppointments,
    medicalRecordCount,
    lowStockCount,
    revenue: salesSummary.revenue,
    refunds: salesSummary.refunds,
    netRevenue: salesSummary.netRevenue,
    expenseTotal: expenses._sum.amount ?? new Prisma.Decimal(0),
    saleCount: salesSummary.saleCount,
  };
}

export async function getOperationalReport({ from, to }: ReportRange) {
  const [
    sales,
    appointments,
    medicalRecords,
    groomingJobs,
    inpatientStays,
    expenses,
  ] = await Promise.all([
    prisma.sale.findMany({
      where: {
        createdAt: { gte: from, lte: to },
        status: { in: ["COMPLETED", "REFUNDED"] },
        payments: { some: { status: "VERIFIED" } },
      },
      select: { status: true, total: true },
    }),
    prisma.appointment.count({
      where: { createdAt: { gte: from, lte: to } },
    }),
    prisma.medicalRecord.count({
      where: { createdAt: { gte: from, lte: to } },
    }),
    prisma.groomingJob.count({
      where: { createdAt: { gte: from, lte: to } },
    }),
    prisma.inpatientStay.count({
      where: { createdAt: { gte: from, lte: to } },
    }),
    prisma.expense.aggregate({
      where: { occurredAt: { gte: from, lte: to } },
      _sum: { amount: true },
    }),
  ]);

  const salesSummary = summarizeSales(sales);

  return {
    salesSummary,
    appointmentCount: appointments,
    medicalRecordCount: medicalRecords,
    groomingJobCount: groomingJobs,
    inpatientStayCount: inpatientStays,
    expenseTotal: expenses._sum.amount ?? new Prisma.Decimal(0),
  };
}

export async function getSalesExportRows({ from, to }: ReportRange) {
  return prisma.sale.findMany({
    where: {
      createdAt: { gte: from, lte: to },
      status: { in: ["COMPLETED", "REFUNDED"] },
      payments: { some: { status: "VERIFIED" } },
    },
    include: {
      items: { include: { product: { select: { name: true } } } },
      payments: true,
    },
    orderBy: { createdAt: "asc" },
  });
}
