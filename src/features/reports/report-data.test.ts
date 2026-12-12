import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { summarizeSales } from "./report-data";

describe("summarizeSales", () => {
  it("calculates completed revenue and refunded totals", () => {
    const summary = summarizeSales([
      { status: "COMPLETED", total: new Prisma.Decimal("120000") },
      { status: "COMPLETED", total: new Prisma.Decimal("30000") },
      { status: "REFUNDED", total: new Prisma.Decimal("20000") },
      { status: "CANCELLED", total: new Prisma.Decimal("50000") },
    ]);

    expect(summary.revenue.toString()).toBe("150000");
    expect(summary.refunds.toString()).toBe("20000");
    expect(summary.netRevenue.toString()).toBe("130000");
    expect(summary.saleCount).toBe(2);
  });
});
