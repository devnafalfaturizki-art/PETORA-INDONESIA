import {
  CalendarDays,
  CircleDollarSign,
  ClipboardPlus,
  PackageX,
  PawPrint,
  ReceiptText,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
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
      <StatCard
        label="Pelanggan"
        value={summary.customerCount}
        icon={UsersRound}
      />
      <StatCard label="Hewan aktif" value={summary.petCount} icon={PawPrint} />
      <StatCard
        label="Appointment hari ini"
        value={summary.todayAppointmentCount}
        icon={CalendarDays}
      />
      <StatCard
        label="Appointment terbuka"
        value={summary.openAppointmentCount}
        icon={ClipboardPlus}
      />
      <StatCard
        label="Rekam medis"
        value={summary.medicalRecordCount}
        icon={Stethoscope}
      />
      <StatCard
        label="Stok minimum"
        value={summary.lowStockCount}
        icon={PackageX}
      />
      <StatCard
        label="Pendapatan bersih"
        value={idr.format(Number(summary.netRevenue))}
        icon={CircleDollarSign}
      />
      <StatCard
        label="Pengeluaran tercatat"
        value={idr.format(Number(summary.expenseTotal))}
        icon={ReceiptText}
      />
    </section>
  );
}
