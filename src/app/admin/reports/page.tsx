import { PortalShell } from "@/components/layout/portal-shell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { getOperationalReport } from "@/features/reports/report-data";
import { createExpenseAction } from "@/features/finance/actions";
import { redirect } from "next/navigation";
import { formatDateOnly, getLocalDateRange } from "@/lib/date";
import { requirePermission } from "@/lib/auth/require-permission";
import { PERMISSIONS } from "@/lib/permissions";
import { Alert } from "@/components/ui/alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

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
  const session = await requirePermission(PERMISSIONS.REPORTS_VIEW);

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
    <PortalShell role="OWNER" permissions={session.permissions}>
      <section>
        <PageHeader
          eyebrow="Laporan"
          title="Ringkasan operasional dan finance"
          description="Tinjau pendapatan, pengeluaran, kunjungan, dan aktivitas klinik."
        />

        {params.expenseError && (
          <Alert variant="danger" className="mt-6">
            {params.expenseError === "invalid"
              ? "Periksa rentang tanggal dan input pengeluaran."
              : "Pengeluaran gagal disimpan."}
          </Alert>
        )}
        {params.expenseCreated && (
          <Alert variant="success" className="mt-6">
            Pengeluaran berhasil dicatat.
          </Alert>
        )}

        <Card className="mt-8">
          <form className="grid gap-5 sm:grid-cols-3">
            <FormField label="Dari" htmlFor="report-from">
              <Input
                id="report-from"
                name="from"
                type="date"
                defaultValue={fromValue}
              />
            </FormField>
            <FormField label="Sampai" htmlFor="report-to">
              <Input
                id="report-to"
                name="to"
                type="date"
                defaultValue={toValue}
              />
            </FormField>
            <Button className="self-end">Terapkan rentang</Button>
          </form>
        </Card>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card>
            <p className="text-sm text-text-secondary">Pendapatan penjualan</p>
            <p className="mt-2 text-xl font-semibold text-text-primary">
              {idr.format(Number(report.salesSummary.revenue))}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-text-secondary">Refund</p>
            <p className="mt-2 text-xl font-semibold text-text-primary">
              {idr.format(Number(report.salesSummary.refunds))}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-text-secondary">Pengeluaran</p>
            <p className="mt-2 text-xl font-semibold text-text-primary">
              {idr.format(Number(report.expenseTotal))}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-text-secondary">Appointment</p>
            <p className="mt-2 text-3xl font-semibold text-text-primary">
              {report.appointmentCount}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-text-secondary">Rekam medis</p>
            <p className="mt-2 text-3xl font-semibold text-text-primary">
              {report.medicalRecordCount}
            </p>
          </Card>
          <Card>
            <p className="text-sm text-text-secondary">Grooming / rawat inap</p>
            <p className="mt-2 text-3xl font-semibold text-text-primary">
              {report.groomingJobCount} / {report.inpatientStayCount}
            </p>
          </Card>
        </section>

        <div className="mt-8">
          <a
            href={exportUrl}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border-subtle bg-white px-5 text-sm font-semibold text-text-primary shadow-sm transition-colors hover:bg-secondary-bg"
          >
            Unduh laporan penjualan CSV
          </a>
        </div>

        <section className="mt-8">
          <Card>
            <h3 className="text-xl font-semibold text-text-primary">
              Catat pengeluaran
            </h3>
            <form
              action={createExpenseAction}
              className="mt-6 grid gap-5 sm:grid-cols-2"
            >
              <FormField label="Kategori" htmlFor="expense-category" required>
                <Input id="expense-category" name="category" required />
              </FormField>
              <FormField label="Jumlah" htmlFor="expense-amount" required>
                <Input
                  id="expense-amount"
                  name="amount"
                  type="number"
                  min="1"
                  required
                />
              </FormField>
              <FormField
                label="Deskripsi"
                htmlFor="expense-description"
                required
                className="sm:col-span-2"
              >
                <Textarea
                  id="expense-description"
                  name="description"
                  required
                />
              </FormField>
              <FormField label="Tanggal" htmlFor="expense-date" required>
                <Input
                  id="expense-date"
                  name="occurredAt"
                  type="date"
                  defaultValue={toValue}
                  required
                />
              </FormField>
              <Button className="self-end">Simpan pengeluaran</Button>
            </form>
          </Card>
        </section>

        <section className="mt-8">
          <h3 className="text-xl font-semibold text-text-primary">
            Pengeluaran periode
          </h3>
          {expenses.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="Belum ada pengeluaran"
              description="Pengeluaran pada rentang tanggal yang dipilih akan tampil di sini."
            />
          ) : (
            <div className="mt-4 grid gap-4">
              {expenses.map((expense) => (
                <Card key={expense.id}>
                  <p className="font-semibold text-text-primary">
                    {expense.category} · {idr.format(Number(expense.amount))}
                  </p>
                  <p className="mt-2 text-sm text-text-secondary">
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
