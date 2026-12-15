import { Card } from "@/components/ui/card";
import { getDashboardSummary } from "@/features/reports/report-data";

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export async function DashboardSummary() {
  const summary = await getDashboardSummary();

  return (
    <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <p className="text-sm text-foreground/65">Pelanggan</p>
        <p className="mt-2 text-3xl font-semibold text-text-primary">
          {summary.customerCount}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Hewan aktif</p>
        <p className="mt-2 text-3xl font-semibold text-text-primary">
          {summary.petCount}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Appointment hari ini</p>
        <p className="mt-2 text-3xl font-semibold text-text-primary">
          {summary.todayAppointmentCount}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Appointment terbuka</p>
        <p className="mt-2 text-3xl font-semibold text-text-primary">
          {summary.openAppointmentCount}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Rekam medis</p>
        <p className="mt-2 text-3xl font-semibold text-text-primary">
          {summary.medicalRecordCount}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Stok minimum</p>
        <p className="mt-2 text-3xl font-semibold text-text-primary">
          {summary.lowStockCount}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Pendapatan bersih</p>
        <p className="mt-2 text-xl font-semibold text-text-primary">
          {idr.format(Number(summary.netRevenue))}
        </p>
      </Card>
      <Card>
        <p className="text-sm text-foreground/65">Pengeluaran tercatat</p>
        <p className="mt-2 text-xl font-semibold text-text-primary">
          {idr.format(Number(summary.expenseTotal))}
        </p>
      </Card>
    </section>
  );
}
