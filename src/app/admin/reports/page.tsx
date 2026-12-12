import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/current-session";
import { prisma } from "@/lib/db";
import { getOperationalReport } from "@/features/reports/report-data";
import { createExpenseAction } from "@/features/finance/actions";
import { redirect } from "next/navigation";
import { formatDateOnly, getLocalDateRange } from "@/lib/date";

export const instant = false;

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function getDefaultRange() {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 30);
  return { from, to };
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    expenseError?: string;
    expenseCreated?: string;
  }>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "OWNER" && session.role !== "ADMIN") {
    redirect("/login?error=forbidden");
  }

  const params = await searchParams;
  const defaults = getDefaultRange();
  const businessProfile = await prisma.businessProfile.findFirst({
    select: { timezone: true },
  });
  const timeZone = businessProfile?.timezone ?? "Asia/Jakarta";
  const fromValue = params.from ?? formatDateOnly(defaults.from, timeZone);
  const toValue = params.to ?? formatDateOnly(defaults.to, timeZone);
  const range = getLocalDateRange(timeZone, fromValue, toValue);

  if (!range) {
    redirect("/admin/reports?expenseError=invalid");
  }

  const [report, expenses] = await Promise.all([
    getOperationalReport({ from: range.start, to: range.end }),
    prisma.expense.findMany({
      where: {
        occurredAt: { gte: range.start, lte: range.end },
      },
      orderBy: { occurredAt: "desc" },
      take: 50,
    }),
  ]);

  const exportUrl = `/api/reports/sales.csv?from=${fromValue}&to=${toValue}`;

  return (
    <PortalShell role="OWNER">
      <section>
        <p className="text-sm font-semibold text-forest/60">Laporan</p>
        <h2 className="mt-2 text-3xl font-semibold text-forest">
          Ringkasan operasional dan finance
        </h2>

        {params.expenseError && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {params.expenseError === "invalid"
              ? "Periksa rentang tanggal dan input pengeluaran."
              : "Pengeluaran gagal disimpan."}
          </p>
        )}
        {params.expenseCreated && (
          <p role="status" className="mt-6 text-sm font-medium text-forest">
            Pengeluaran berhasil dicatat.
          </p>
        )}

        <Card className="mt-8">
          <form className="grid gap-5 sm:grid-cols-3">
            <label className="text-sm font-medium text-forest">
              Dari
              <input
                name="from"
                type="date"
                defaultValue={fromValue}
                className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
              />
            </label>
            <label className="text-sm font-medium text-forest">
              Sampai
              <input
                name="to"
                type="date"
                defaultValue={toValue}
                className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
              />
            </label>
            <Button className="self-end">Terapkan rentang</Button>
          </form>
        </Card>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card>
            <p className="text-sm text-foreground/65">Pendapatan penjualan</p>
            <p className="mt-2 text-xl font-semibold text-forest">
              {idr.format(Number(report.salesSummary.revenue))}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-foreground/65">Refund</p>
            <p className="mt-2 text-xl font-semibold text-forest">
              {idr.format(Number(report.salesSummary.refunds))}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-foreground/65">Pengeluaran</p>
            <p className="mt-2 text-xl font-semibold text-forest">
              {idr.format(Number(report.expenseTotal))}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-foreground/65">Appointment</p>
            <p className="mt-2 text-3xl font-semibold text-forest">
              {report.appointmentCount}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-foreground/65">Rekam medis</p>
            <p className="mt-2 text-3xl font-semibold text-forest">
              {report.medicalRecordCount}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-foreground/65">Grooming / rawat inap</p>
            <p className="mt-2 text-3xl font-semibold text-forest">
              {report.groomingJobCount} / {report.inpatientStayCount}
            </p>
          </Card>
        </section>

        <div className="mt-8">
          <a
            href={exportUrl}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border bg-white px-5 text-sm font-semibold text-forest hover:bg-sage/15"
          >
            Unduh laporan penjualan CSV
          </a>
        </div>

        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-forest">
              Catat pengeluaran
            </h3>
            <form
              action={createExpenseAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-forest">
                Kategori
                <input
                  name="category"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Jumlah
                <input
                  name="amount"
                  type="number"
                  min="1"
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <label className="text-sm font-medium text-forest sm:col-span-2">
                Deskripsi
                <textarea
                  name="description"
                  required
                  className="mt-2 min-h-24 w-full rounded-xl border bg-white px-4 py-3"
                />
              </label>
              <label className="text-sm font-medium text-forest">
                Tanggal
                <input
                  name="occurredAt"
                  type="date"
                  defaultValue={toValue}
                  required
                  className="mt-2 min-h-11 w-full rounded-xl border bg-white px-4"
                />
              </label>
              <Button className="self-end">Simpan pengeluaran</Button>
            </form>
          </Card>
        </section>

        <section className="mt-8">
          <h3 className="text-xl font-semibold text-forest">
            Pengeluaran periode
          </h3>
          {expenses.length === 0 ? (
            <Card className="mt-4">
              <p className="font-semibold text-forest">Belum ada pengeluaran</p>
            </Card>
          ) : (
            <div className="mt-4 grid gap-4">
              {expenses.map((expense) => (
                <Card key={expense.id}>
                  <p className="font-semibold text-forest">
                    {expense.category} · {idr.format(Number(expense.amount))}
                  </p>
                  <p className="mt-2 text-sm text-foreground/65">
                    {expense.description}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      </section>
    </PortalShell>
  );
}
