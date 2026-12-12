import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/current-session";
import { getSalesExportRows } from "@/features/reports/report-data";
import { toCsv } from "@/features/reports/csv";

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = request.nextUrl;
  const from = new Date(`${searchParams.get("from") ?? ""}T00:00:00`);
  const to = new Date(`${searchParams.get("to") ?? ""}T23:59:59`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }

  let sales;
  try {
    sales = await getSalesExportRows({ from, to });
  } catch (error) {
    console.error("Sales export failed", {
      error: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Report unavailable" }, { status: 503 });
  }
  const rows = [
    [
      "Tanggal",
      "Referensi",
      "Status",
      "Produk",
      "Jumlah",
      "Subtotal",
      "Diskon",
      "Pajak",
      "Total",
      "Pembayaran",
    ],
    ...sales.flatMap((sale) =>
      sale.items.map((item) => [
        sale.createdAt.toISOString(),
        sale.reference,
        sale.status,
        item.product.name,
        item.quantity.toString(),
        item.subtotal.toString(),
        sale.discount.toString(),
        sale.tax.toString(),
        sale.total.toString(),
        sale.payments.map((payment) => payment.method).join("|"),
      ]),
    ),
  ];

  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="laporan-penjualan.csv"',
      "Cache-Control": "no-store",
    },
  });
}
